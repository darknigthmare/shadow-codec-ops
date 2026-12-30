/* Envol · follow the vertical speed of the simulated body. No secondary
 * clock. Pausing, skipping a frame, or seeking in reverse gives the same
 * posture. Only the free portion of a jump owns these joints. */
(function(root){
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  function smooth(t){const u=clamp(t,0,1);return u*u*(3-2*u);}
  // A push, a long fold at the crest and an earlier reach of the landing
  // leg. Hold the main accents for two ticks, three around the apex.
  const exposures=[0,1,2,3,4,6,8,10,12,14,16,19,21,23,25,27,29,31,32,33];
  function sample(uid,pose,face){
    if(!pose?.jump||!Number.isFinite(pose.airVelocity)||!Number.isFinite(pose.airSpeed)||pose.airSpeed<=0||
      pose.attack||pose.animationActive||pose.moveSlot||pose.hit||pose.ko||pose.getup||pose.guard||
      pose.crouch||pose.ritual||pose.reducedMotion||pose.motion===false)return null;
    const frame=clamp(Math.round(17.5*(1+pose.airVelocity/pose.airSpeed)),1,34);
    let at=exposures.length-1;
    while(exposures[at]>frame)at--;
    const u=exposures[at]/35;
    const a=root.CQC_CADENCE?.actor?.(uid)||{lean:1,hand:1,eyes:1,sink:1,hold:.6,finish:1};
    const speed=pose.nativeSpriteMotion?.velocityX;
    const travel=Number.isFinite(speed)?clamp(face*speed/6,-1,1):0;
    const load=clamp(a.sink,.72,1.35);
    const release=.32+.11*(load-.76),open=.46+.22*(a.hold-.5);
    const fold=smooth(u/release)*(1-smooth((u-open)/(1-open)));
    const toe=smooth(u/.25)*(1-smooth((u-.61)/.39));
    const trail=smooth(u/.39)*(1-smooth((u-.64)/.36));
    const land=smooth((u-.55)/.27)*(1-smooth((u-.82)/.2));
    const drive=Math.sin(Math.PI*u);
    const lean=clamp((.078*fold+.055*land-.034*Math.sin(2*Math.PI*u)+.057*travel*drive)*a.lean,-.07,.15);
    const phase=clamp(.27*toe+.1*fold*a.hand+.074*land,0,.49);
    const arm=clamp(.7*trail+.28*fold+.15*drive*a.hand,0,1);
    // Anatomical directions use the source's forward basis. A reversed
    // sheet changes the projection once, never the identity of a joint.
    return {u,at,phase,fold,trail,toe,lean,travel,land,arm,load,
      push:clamp(.55+.16*a.hand+.14*travel,.34,.92),
      delta:clamp(.20*drive-.12*land+.22*travel*toe,-.3,.47),
      upper:{tilt:clamp(lean*50-2.4*Math.cos(Math.PI*u)*drive,-4,7),
        drop:clamp((.32*toe+2*land)*load,0,3.8),
        arm:clamp((9.7*arm-3*land)*a.hand,-3,13),
        nod:clamp((-3.2*fold+4.1*land)*a.eyes,-4,5)}};
  }
  function tuck(rig,neutral,m){
    const profile=rig[6]||{},legs=neutral.joints;
    const lead=legs[0].hx>legs[1].hx?0:1;
    const span=profile.gown ? .38:profile.staff||profile.cane ? .68:profile.skates ? .74:1;
    // Start and finish on the painted stance. A walk contact with the feet
    // directly under the hips would pull wide stances together in one tick.
    const carry=smooth(m.u/.26)*(1-smooth((m.u-.72)/.28));
    const body=neutral.body*carry-1.6*m.trail+.76*m.land;
    for(let i=0;i<legs.length;i++){
      const leg=legs[i];
      if(leg.partial)continue;
      const front=lead===i;
      const {hx,hy,jx,jy,tx,ty,a,b}=leg;
      // Forward kinematics with a free ankle. The far heel follows later
      // and the near knee rises first. Never shorten either bone.
      const alpha=Math.atan2(jy-hy,jx-hx),beta=Math.atan2(ty-jy,tx-jx);
      const opening=1-carry;
      const relax=a=>Math.atan2(Math.sin(a),Math.cos(a))*opening;
      const thigh=front?(.92-.51*m.push+.28*(m.load-1)):(1.61-.15*m.travel);
      const shin=front?2.06-.18*m.travel:2.56-.09*m.load;
      const lift=front?m.fold:m.trail;
      const upper=-relax(leg.upper)+span*((thigh-alpha)*lift+.105*m.land*(front?-1:1));
      const lower=-relax(leg.lower)+span*((shin-beta)*(front?m.toe:m.trail)+(front?-.11:.14)*m.land);
      leg.jx=hx+Math.cos(alpha+upper)*a;leg.jy=hy+Math.sin(alpha+upper)*a;
      leg.tx=leg.jx+Math.cos(beta+lower)*b;leg.ty=leg.jy+Math.sin(beta+lower)*b;
      leg.upper+=upper;leg.lower+=lower;
      leg.dx=leg.tx-hx;leg.dy=leg.ty-hy+body;leg.lift=lift;
      leg.pitch=leg.pitch*carry+span*((front ? .29:.56)*m.toe-.18*m.land);
    }
    return {body,joints:legs};
  }
  // Opposed hinges keep their own handedness. Rollers float on the
  // suspension while a knee or hock can wrap back against the body.
  function chain(points,signs,m,fold,angle,turn){
    const out=[points[0]];
    const last=points.length-1;
    for(let i=1;i<=last;i++){
      const sign=i===1?-signs[0]:signs[i-2];
      const amt=(i===1 ? .37:i===last ? .43:.26)*sign;
      const tilt=angle+fold*(amt*m.fold+.12*m.travel*m.toe+(i===last ? .10:-.065)*m.land);
      out.push(turn(points[i-1],points[i],out[i-1],tilt));
    }
    return out;
  }
  // In the air the supports are unconstrained. Fold directly from each
  // drawing's joint centres rather than solving a foot planted on a plane.
  function metal(model,m,turn){
    const axis=model.mount.slice(0,2);
    const lean=m.lean*.38-.025*m.toe;
    const center=[axis[0]+1.6*m.travel*m.trail,axis[1]-1.3*m.fold];
    const legs=model.legs.map(leg=>{
      const s=leg.axles ? .24:leg.sign.length>1 ? .68:.76;
      const h=turn(axis,leg.p[0],center,lean);
      const moved=chain(leg.p,leg.sign,m,s,lean,turn),[x,y]=moved[0];
      const joints=moved.map(([a,b])=>[a+h[0]-x,b+h[1]-y]);
      const tilt=lean+s*(.24*m.toe-.12*m.land);
      return {joints,tilt,spin:leg.axles ? Math.PI*2*m.u*m.travel:0};
    });
    return {axis,center,lean,legs,turn:m.phase*Math.PI*2};
  }
  function fauna(model,m,turn,ground=196){
    const pitch=clamp(.073*(m.trail-m.fold)+.08*(2*m.u-1)*m.toe,-.1,.1);
    const y=-1.05*m.trail+.67*m.land;
    const chains=model[5].map(leg=>{
      const points=leg[0],front=points[0]>100;
      const pts=[];
      for(let j=0;j<points.length;j+=3)pts.push([points[j],points[j+1]]);
      // The far pair can reuse the same cut as the near leg. Its own
      // socket and a shallower fold keep the four paws distinct.
      const far=leg[12]!==undefined;
      const start=[pts[0][0]+(leg[12]||0),pts[0][1]+(leg[13]||0)];
      const spread=(front?-.26:.21)*(far ? .69:1);
      const moved=chain(pts,[leg[8],Math.sign(leg[9])],m,.73,pitch+spread*m.toe,turn);
      const h=turn([100,100],start,[100,100+y],pitch);
      // Some copies sit lower under the body. Roll the complete chain
      // about its own socket before a trailing toe would emerge below
      // the contact plane, without changing any link length.
      if(far){
        const toe=pts[pts.length-1],dx=toe[0]-pts[0][0],dy=toe[1]-pts[0][1];
        const available=ground-leg[5]-1.4-start[1];
        if(dy>available&&dy>0){
          const a=Math.acos(clamp(available/Math.hypot(dx,dy),-1,1));
          const angle=(Math.atan2(dx,dy)-(dx<0?-a:a))*(1-m.trail);
          for(let j=1;j<moved.length;j++)moved[j]=turn(pts[0],moved[j],pts[0],angle);
        }
      }
      const joints=moved.flatMap(([x,y])=>[x+h[0]-pts[0][0],y+h[1]-pts[0][1]]);
      return {joints,paw:pitch+(front ? .36:-.18)*m.toe};
    });
    return {y,pitch,chains};
  }
  function staff(rig,lean,m,turn){
    const l=rig[5],[ex,ey,gx,gy,fx,fy]=rig[6].staff;
    const axis=[(l[0][0]+l[1][0])*.5,(l[0][1]+l[1][1])*.5];
    const start=turn(axis,[ex,ey],axis,lean);
    const elbow=lean-.22*m.arm,handle=.24*m.trail-.14*m.land;
    const [hx,hy]=turn([ex,ey],[gx,gy],start,elbow);
    const [tx,ty]=turn([gx,gy],[fx,fy],[hx,hy],handle);
    return {x:start[0],y:start[1],hx,hy,tx,ty,elbow,handle};
  }
  function walker(leg,m,t){
    const [hx,hy,ax,ay,z]=leg;
    const d=leg[0]<100?1:-1;
    const angle=(.25*d-.12*m.travel)*m.trail;
    const retract=1-.12*m.toe;
    const [tx,ty]=t([hx,hy],[hx+(ax-hx)*retract,hy+(ay-hy)*retract],[hx,hy],angle);
    const pitch=(leg[7]*Math.PI/180)+.2*m.fold+.06*Math.sin((m.u+z)*Math.PI*2);
    return {hx,hy,tx,ty,jx:(hx+tx)*.5,jy:(hy+ty)*.5,ax,ay,pitch,angle,planted:false};
  }
  function talon(step,m,front,turn){
    const {hx,hy,kx,ky,mx,my,tx,ty}=step;
    const hip=-.43*(front?m.fold:m.trail),knee=.41*m.toe,foot=.16*m.trail;
    const k=turn([hx,hy],[kx,ky],[hx,hy],hip);
    const mid=turn([kx,ky],[mx,my],k,knee);
    const end=turn([mx,my],[tx,ty],mid,foot);
    return {...step,kx:k[0],ky:k[1],mx:mid[0],my:mid[1],tx:end[0],ty:end[1],
      upper:step.upper+hip,shin:step.shin+knee,angle:step.angle+foot,planted:false};
  }
  // A body on a single drawing gathers at the start of the tuck.
  // Let the collar uncoil through the three-tick apex hold.
  function support(m,pose){
    const source=pose?.nativeSpriteMotion?.source;
    if((source!=='codex'&&source!=='engine-versus-owner')||!Number.isFinite(m.load*m.toe*m.u))return m.upper;
    const load=.9*m.load*m.toe*(1+Math.sin(2*Math.PI*m.u));
    return {...m.upper,drop:Math.min(3.8,m.upper.drop+load)};
  }
  function paint(c,frame,image,factor,pose,m){
    const cadence=root.CQC_CADENCE,model=cadence?.lookup?.(frame);
    if(!model||frame.clipPolygon&&!model.mask)return false;
    const load=support(m,pose);
    const source=pose.nativeSpriteMotion?.source;
    const native=source==='engine-versus-owner'||source==='codex';
    // Short, single-piece necks have only 24% travel at the shoulder.
    // Lead a forward jump with the head, then let the chest catch up.
    if(native&&load!==m.upper&&model.kind==='fauna'&&!model.neck&&!model.arm&&model.body[4]===24&&
       frame.rect[3]*factor<150&&m.travel>0){
      const reach=Math.min(1,m.travel/.58);
      const lead=.54*load.tilt-2.7*Math.sin(2*Math.PI*m.u+.9)*m.toe;
      load.tilt=clamp(mix(load.tilt,lead,reach),-4,7);
    }
    // Only the new age sheets also have knee cuts for Core. Keep the
    // motion profile of older costumes when both modes load the same file.
    const extra=source==='engine-core-owner'&&frame.file?.startsWith('assets/ages/');
    const flight=(native||extra)&&root.CQC_RETOMBEES?.prepare(frame,model,m);
    return cadence.paint(c,frame,image,factor,model,load,pose.nativeSpriteMotion,pose,undefined,flight);
  }
  root.CQC_ENVOL=Object.freeze({sample,tuck,metal,fauna,staff,walker,talon,support,paint});
})(globalThis);
