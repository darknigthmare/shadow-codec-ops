/* Hull damage is cosmetic. Scars belong to one actor in one round, never
 * to its roster entry, its sprite atlas, or the simulation's removable panels. */
(function(root){
  'use strict';
  const damage=new WeakMap();
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const sites=[
    // Life lost, horizontal fraction measured facing right, height above feet.
    [0,.62,.56],[.16,.33,.47],[.31,.53,.73],[.48,.72,.36],[.66,.25,.68],[.83,.43,.31]
  ];
  // Six distinct torn rims. Generate the small facets only once. The seed
  // is local to the artwork and never consumes the encounter's random stream.
  const rims=sites.map((_,n)=>Array.from({length:34},(_,i)=>{
    const angle=i*Math.PI/17;
    const r=.8+.14*Math.sin(i*19.7+n*27)+.14*Math.sin(i*3.35+n*14);
    return [r*Math.cos(angle),r*Math.sin(angle)*(.77+.09*Math.sin(n+angle*3))];
  }));
  function point(a,mark){
    return {x:a.x+a.face*(mark.u-(a.pivot??.5))*a.width,y:a.y-mark.v*a.height};
  }
  // Recover the visible hull near a candidate, avoiding windows, joint gaps
  // and empty spaces between supports. One bounded read per new scar only.
  function seat(ctx,a,u,v,marks,broad=false){
    const {x,y}=point(a,{u,v}),w=ctx.canvas.width,h=ctx.canvas.height;
    const rx=clamp(Math.round((broad?.6:.28)*a.width),12,broad?260:164);
    const ry=clamp(Math.round((broad?.6:.27)*a.height),12,broad?240:126);
    const l=Math.max(0,Math.floor(x-rx)),t=Math.max(0,Math.floor(y-ry));
    const cols=Math.min(w,Math.ceil(x+rx))-l,rows=Math.min(h,Math.ceil(y+ry))-t;
    if(cols<3||rows<3)return null;
    let data;
    try{data=ctx.getImageData(l,t,cols,rows).data;}
    catch{return null;} // Unreadable sources must not spawn effects in empty air.
    let best=Infinity,anchor=null;
    const prior=marks.map(m=>point(a,m));
    const gap=Math.min(a.width,a.height)*.17;
    const ix=Math.floor(x)-l,iy=Math.floor(y)-t;
    if(ix>=0&&ix<cols&&iy>=0&&iy<rows&&data[(iy*cols+ix)*4+3]>=170&&
      !prior.some(p=>(p.x-x)**2+(p.y-y)**2<gap*gap))return {u,v};
    const step=clamp(Math.floor(Math.min(cols,rows)/32),1,6);
    const rim=Math.min(step*2,Math.floor((Math.min(cols,rows)-1)*.25));
    for(let j=rim;j<rows-rim;j+=step)for(let i=rim;i<cols-rim;i+=step){
      const offset=4*(j*cols+i)+3;
      if(data[offset]<170)continue;
      const dx=l+i+.5-x,dy=t+j+.5-y;
      let score=dx*dx+dy*dy;
      if(score>=best)continue;
      for(const d of [4*rim,4*cols*rim]){
        if(data[offset-d]<165)score+=gap*gap;
        if(data[offset+d]<165)score+=gap*gap;
      }
      for(const p of prior)if((p.x-l-i-.5)**2+(p.y-t-j-.5)**2<gap*gap)score+=gap*gap*4;
      if(score>=best)continue;
      best=score;
      anchor={u:(a.pivot??.5)+a.face*(l+i+.5-a.x)/a.width,v:(a.y-t-j-.5)/a.height};
    }
    return anchor;
  }

  function line(c,x,y,u,v,ink,width){
    c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function scar(c,p,r,index,wear,face){
    c.save();c.translate(p.x,p.y);c.scale(r*face,r);
    const tilt=[-.1,.17,-.69,.13,.78,-.46][index];
    c.rotate(tilt);
    c.save();
    // Local soot gradient, peeled metal and branching stress lines.
    const soot=c.createRadialGradient(0,0,.37,0,0,1.66);
    soot.addColorStop(0,'#090905ed');soot.addColorStop(.4,'#1b1009c2');
    soot.addColorStop(.7,'#35200d4c');soot.addColorStop(1,'#29140a00');
    c.fillStyle=soot;c.fillRect(-1.7,-1.7,3.4,3.4);
    const rim=rims[index];
    c.lineJoin='round';
    for(let i=0;i<rim.length;i+=6){
      const [x,y]=rim[i],k=1.36+wear*.38;
      line(c,x,y,x*k-.06,y*k+.11,'#21160ce6',.054);
      line(c,x*k-.06,y*k+.11,x*k*1.25,y*k*1.23,'#0e0e0eb3',.038);
      line(c,x,y+.05,x*k-.05,y*k+.16,'#deb67a83',.026);
    }
    c.beginPath();c.moveTo(...rim[0]);
    for(const [x,y] of rim)c.lineTo(x,y);
    c.closePath();
    c.strokeStyle='#190f0aca';c.lineWidth=.21;c.stroke();
    c.strokeStyle='#755639';c.lineWidth=.078;c.stroke();
    c.clip();
    // Actuators remain aligned with the chassis, independent of the tear.
    c.rotate(-tilt);
    if((index===0&&wear>=.42)||(index===1&&wear>=.72)){
      // The first two gouges progressively reveal a louvred duct, a hydraulic
      // ram and an insulated cable. No part of the underlying rig is removed.
      c.fillStyle='#0c100f';c.fillRect(-1,-1,2,2);
      if(index===1)c.rotate(-Math.PI*.5);
      for(let j=-3;j<=3;j++){
        line(c,-1,j*.23,1,j*.23,'#4e4f49',.11);
        line(c,-1,j*.23-.04,1,j*.23-.04,'#8a9187',.023);
      }
      line(c,-.38,-1,-.28,1,'#131413',.37);
      line(c,-.38,-1,-.28,1,'#8d8a78',.23);
      line(c,-.34,-1,-.24,1,'#e1dfc4',.061);
      c.fillStyle='#384141';c.fillRect(-.53,.1,.4,.42);
      c.fillStyle='#a79675';c.fillRect(-.53,.1,.4,.057);
      c.beginPath();c.moveTo(.43,-1);c.bezierCurveTo(.83,-.08,-.06,-.31,.14,1);
      c.strokeStyle='#161513';c.lineWidth=.26;c.stroke();
      c.strokeStyle='#9f4b24';c.lineWidth=.105;c.stroke();
      c.strokeStyle='#dd9163';c.lineWidth=.027;c.stroke();
      const depth=c.createRadialGradient(.1,.18,.1,0,0,.95);
      depth.addColorStop(0,'#04040400');depth.addColorStop(.6,'#11080248');depth.addColorStop(1,'#0b0704fa');
      c.fillStyle=depth;c.fillRect(-1,-1,2,2);
      if(wear>.77)line(c,.56,-.39,.32,-.1,'#ffb962',.07);
    }else{
      const dent=c.createRadialGradient(.04,-.11,.05,0,0,.8);
      dent.addColorStop(0,'#090703fe');dent.addColorStop(.58,'#14110dde');dent.addColorStop(1,'#28190977');
      c.fillStyle=dent;c.fillRect(-1,-1,2,2);
      line(c,-.37,.19,.12,.33,'#634931',.092);
    }
    c.restore();
    // Only the bevels turned towards the light catch its highlights.
    for(let i=1;i<rim.length;i++){
      const [x,y]=rim[i-1],[u,v]=rim[i];
      if(u<x-.06)line(c,x,y,u,v,i%3?'#d6b983ac':'#f9ddad93',.036);
    }
    c.restore();
  }

  const coatings={
    steel:{lip:'#f1cf9f',cut:'#6a4328',bend:.24,chip:'#bd8c57'},
    alloy:{lip:'#fff5da',cut:'#63594f',bend:.38,chip:'#ddd9cb'},
    composite:{lip:'#a0c6c5',cut:'#172024',bend:.16,chip:'#839697'},
    lens:{lip:'#d5ffff',cut:'#244654',bend:.09,chip:'#96e2eb'},
    projection:{lip:'#affece',cut:'#184437',bend:0,chip:'#77ffb4'}
  };
  const phases=['intact','dent','pit','split','crease','peel','breach','break'];
  const phase=x=>x>=1?7:x>0?sites.filter(site=>x>=site[0]).length:0;
  let patch;
  // Split a square of the *current* painted plate into four triangles. Each
  // affine map fixes its outer edge and displaces the shared centre. Drawing
  // atop the body preserves the original alpha at thin joints and gaps.
  function buckle(c,pt,r,face,angle,dx,dy){
    if(!root.document||!c.transform||r<4||(!dx&&!dy))return;
    if(!patch){
      const canvas=root.document.createElement('canvas');
      canvas.width=canvas.height=96;
      patch=canvas.getContext('2d');
    }
    const half=Math.min(48,Math.ceil(r)),k=half/r;
    const cs=k*Math.cos(angle),sn=k*Math.sin(angle);
    // Invert the local transform so the sampled paint retains its orientation.
    patch.setTransform(1,0,0,1,0,0);patch.clearRect(0,0,96,96);
    patch.setTransform(face*cs,-face*sn,sn,cs,half,half);
    const d=r*1.44;
    patch.drawImage(c.canvas,pt.x-d,pt.y-d,2*d,2*d,-d,-d,2*d,2*d);
    for(const [x,y] of [[0,1],[1,0],[0,-1],[-1,0]]){
      c.save();
      c.transform(1-x*dx,-x*dy,-y*dx,1-y*dy,dx,dy);
      c.beginPath();c.moveTo(0,0);c.lineTo(x-y,y+x);c.lineTo(x+y,y-x);
      c.closePath();c.clip();
      c.drawImage(patch.canvas,0,0,2*half,2*half,-1,-1,2,2);
      c.restore();
    }
  }
  function faceplate(c,pt,r,part,wear,face,age,still){
    const material=part.material,metal=coatings[material],tag=part.hit?.tag;
    const blade=/^(knife|blade|sword|wire|spear)$/.test(tag);
    const heat=/^(fire|rail|rocket|explosive)$/.test(tag);
    const slot=part.key==='weapon'?0:part.key==='drive'?1:2;
    const angle=part.angle+(blade?-.68:slot===1?.83:[-.12,0,.2][slot]);
    const shock=still||age<0||age>=18?0:Math.sin(age*.7)*Math.exp(-age*.19);
    const stage=phase(wear),amount=clamp(wear*(1+shock*.25),0,1);
    const depth=metal.bend*amount*(part.broken?0:1);
    c.save();c.translate(pt.x,pt.y);c.scale(r*face,r);c.rotate(angle);
    buckle(c,pt,r,face,angle,-depth,depth*(slot===1?.82:.48));
    if(material==='projection'){
      // Projected elements drop rows of the field instead of exposing metal.
      for(let i=0;i<3+wear*10;i++){
        const y=i*.136-.76,shift=.23*Math.sin(i*12.7+shock);
        line(c,-.87+shift,y,.8+shift,y,'#071312ed',.12);
        line(c,.19+shift,y,.74+shift,y,metal.lip,.034);
      }
      c.restore();return;
    }
    const k=part.broken?1:.27+amount*.61;
    c.lineJoin='round';
    if(!part.broken){
      c.save();
      if(blade)c.scale(1.15,.42);
      const shadow=c.createRadialGradient(-.04,-.04,.03,0,0,k);
      shadow.addColorStop(0,heat?'#140803e8':'#0b1115dc');
      shadow.addColorStop(.52,heat?'#602409a5':'#16191b77');
      shadow.addColorStop(1,'#0b0d1000');
      c.fillStyle=shadow;c.fillRect(-k,-k,2*k,2*k);
      if(material==='composite'){
        for(let i=-2;i<=2;i++){
          const y=i*.093;
          line(c,-k,y,.76*k,y+i*.02,metal.cut,.07);
          line(c,-.94*k,y+.03,-.32*k+.15*Math.sin(i),y+.08,metal.lip,.019);
        }
      }else if(material!=='lens'){
        line(c,-.78*k,-.06,.53*k,.14,metal.cut,.125);
        line(c,-.82*k,.01,.46*k,.19,metal.lip,.036);
      }
      if(stage>=2){
        line(c,-k*.84,-k*.32,-k*.59,-k*.23,metal.cut,.077);
        line(c,-k*.59,-k*.23,-k*.47,-k*.31,metal.lip,.034);
      }
      if(stage>=4&&material!=='lens'){
        line(c,-.38,.29,.25,.36,metal.cut,.078);
        line(c,.25,.36,.53,.26,metal.lip,.043);
      }
      if(stage>=5&&material!=='lens'){
        // A hinged lip uncovers the backing before the cover is ejected.
        const lift=.12+(.37+shock*.07)*(wear-.66)/.34;
        c.fillStyle='#0c100f';c.fillRect(-.65,-lift,.94,lift+.07);
        for(let i=0;i<5;i++){
          const x=-.58+.18*i;
          line(c,x,-lift,x+.06,.05,metal.cut,.069);
        }
        if(stage>=6){
          c.beginPath();c.moveTo(-.64,-lift*.69);c.bezierCurveTo(-.41,.03,.01,-lift,.29,-.06);
          c.strokeStyle=heat?'#ce511f':'#a47548';c.lineWidth=.066;c.stroke();
        }
        line(c,-.65,-lift,.29,-lift,metal.lip,.041);
        line(c,-.65,-lift,-.71,.07,metal.cut,.072);
      }
      c.restore();
    }
    if(stage>=3||material==='lens'){
      const branches=material==='lens'?10:material==='composite'?6:4;
      for(let i=0;i<branches;i++){
        const a=i*2*Math.PI/branches+slot*.62,cs=Math.cos(a),sn=Math.sin(a);
        const start=part.broken?.72:material==='lens'?.04:.29;
        const end=(part.broken?1.13:k+.16)+Math.sin(i*9.15)*.15;
        const x=cs*(start+end)*.5-sn*.08,y=sn*(start+end)*.5+cs*.08;
        line(c,start*cs,start*sn,x,y,'#100d0cee',.047);
        line(c,x,y,end*cs,end*sn,'#100d0cee',.035);
        line(c,x,y+.04,end*cs,end*sn+.035,metal.lip,.019);
        if(material==='lens')line(c,x,y,end*cs+.13*sn,end*sn-.19*cs,metal.lip,.022);
      }
    }
    c.restore();
  }

  // Without the optional gameplay rule, distribute the existing six levels
  // of life loss around the most recently struck systems. Once enabled,
  // actual subsystem receipts take precedence over this cosmetic estimate.
  function route(parts,p,s,wear){
    if(parts[0].wear!=null)return;
    const hits=s.events||[];
    for(let i=hits.length-1;i>=0;i--){
      const e=hits[i];
      if(e.type!=='damage'||e.target!==p.slot||e.frame>s.frame)continue;
      const zone=e.slot==='heavy'||e.slot==='specialUp'?0:e.slot==='low'||e.slot==='specialDown'?1:2;
      if(!parts[zone].hit)parts[zone].hit=e;
    }
    for(const part of parts){
      const extra=part.hit?Math.min(.24,(part.hit.amount||0)/p.max)*.85:0;
      part.wear=clamp(wear+extra*(1-wear),0,.99);
    }
    if(parts.every(part=>!part.hit))parts[2].hit={frame:p.lastHit};
  }
  function locate(c,a,part,record,prior){
    const p=a.actor;
    const pose=root.CQC_MACHINES_DEGATS?.poseKey?.(a)||
      [p.attack?.name||(p.crouch?'crouch':p.block?'block':'idle'),a.face].join(':');
    const key=part.key+':'+pose+':'+Number(part.broken);
    let offset=record.seats.get(key);
    if(offset){
      const xy=point(a,{u:offset.u+part.u,v:offset.v+part.v});
      const gap=Math.min(a.width,a.height)*.17;
      if(!visible(c,xy)||prior.some(mark=>{
        const pt=point(a,mark);
        return (xy.x-pt.x)**2+(xy.y-pt.y)**2<gap*gap;
      }))offset=null;
    }
    if(!offset){
      const at=seat(c,a,part.u,part.v,prior)||seat(c,a,part.u,part.v,prior,true);
      if(!at)return;
      offset={u:at.u-part.u,v:at.v-part.v};
      if(!record.seats.has(key))record.seats.set(key,offset);
    }
    const mark={u:offset.u+part.u,v:offset.v+part.v};
    prior.push(mark);
    return point(a,mark);
  }
  function visible(c,pt){
    try{return c.getImageData(Math.floor(pt.x),Math.floor(pt.y),1,1).data[3]>=160;}
    catch{return false;}
  }
  // Stabilize hot chips in world space, independently of the smoking socket.
  function launch(a,record,part,pt){
    const {view={},actor:p}=a,hit=part.hit,z=view.zoom||1;
    const dir=hit.face||a.face;
    if(!view.toX||!view.toY)return pt;
    if(record.launch?.frame!==hit.frame||record.launch?.key!==part.key){
      record.launch={frame:hit.frame,key:part.key,
        x:(hit.x??p.x)+(pt.x-view.toX(p.x))/z*dir*a.face,
        y:(hit.y??p.y)+(pt.y-view.toY(p.y))/z};
    }
    return {x:view.toX(record.launch.x),y:view.toY(record.launch.y)};
  }
  // A vent, an optical fracture and a ruptured magazine have different
  // silhouettes. Retain at most one short-lived release per subsystem.
  // The permanent opening follows the limb, the ejecta stay in arena space.
  function release(a,record,part,pt,radius){
    const p=a.actor,frame=a.state.frame,view=a.view||{},zoom=view.zoom||1;
    const broken=part.loss&&frame-part.loss.frame<52;
    const final=p.life<=0&&part.hit?.frame===p.lastHit;
    const hot=/^(rocket|explosive|rail|fire)$/.test(part.hit?.tag);
    const event=broken?part.loss:part.hit;
    if(!event||(!broken&&!hot&&!final)||!(frame>=event.frame&&frame-event.frame<52))return;
    record.bursts??=new Map();
    const previous=record.bursts.get(part.key);
    if(previous?.start===event.frame)return;
    const dir=event.face||a.face;
    const world=!!(view.toX&&view.toY&&Number.isFinite(p.x)&&Number.isFinite(p.y));
    const x=world?event.origin?.x??(event.x??p.x)+(pt.x-view.toX(p.x))/zoom*dir*a.face:pt.x;
    const y=world?event.origin?.y??(event.y??p.y)+(pt.y-view.toY(p.y))/zoom:pt.y;
    record.bursts.set(part.key,{world,x,y,start:event.frame,key:part.key,material:part.material,
      radius:clamp(radius*(broken||final?1.12:.72),6,46)/(world?zoom:1),dir,
      angle:event.origin?.angle??part.angle??0,severe:!!(broken||final)});
  }
  function debris(record,frame,view){
    if(!record.bursts?.size)return;
    const bursts=[];
    for(const [key,b] of record.bursts){
      const age=frame-b.start;
      if(age<0||age>=52){record.bursts.delete(key);continue;}
      if(b.world&&(!view.toX||!view.toY))continue;
      const z=b.world?view.zoom||1:1;
      bursts.push({...b,age,x:b.world?view.toX(b.x):b.x,y:b.world?view.toY(b.y):b.y,
        floor:(b.world?view.toY(root.CQCCombat048Pass8?.FLOOR??568):568)-3*z,
        radius:b.radius*z,lit:!view.noFlash});
    }
    return bursts.length?bursts:null;
  }
  function paintHull(c,a,parts,record,wear){
    const {actor:p,state:s,view={}}=a,frame=s.frame;
    route(parts,p,s,wear);
    record.seats??=new Map();
    // Reserve already exposed sockets before placing intact plates. Mixed
    // damage otherwise let a fresh dent sit on top of a broken fitting.
    const points=parts.filter(p=>p.socket).map(({socket})=>({
      u:(a.pivot??.5)+a.face*(socket.x-a.x)/a.width,v:(a.y-socket.y)/a.height
    })),zones=[];
    const scale=clamp(Math.min(a.height,a.width)*.118,4,43);
    let origin,vent;
    c.save();c.globalCompositeOperation='source-atop';
    for(const part of parts){
      const amount=part.wear;
      if(!amount)continue;
      const pt=part.socket||locate(c,a,part,record,points);
      if(!pt)continue;
      const age=frame-(part.hit?.frame??-999);
      const radius=scale*(part.fit??1)*(part.key==='core'?1.16:part.key==='drive'?.89:1);
      faceplate(c,pt,radius,part,amount,a.face,age,view.reducedMotion);
      zones.push({key:part.key,material:part.material,phase:phases[phase(amount)],level:phase(amount),...pt,radius,amount});
      if(view.reducedMotion)continue;
      release(a,record,part,pt,radius);
      if(age>=0&&age<28&&(!origin||age<origin.age))origin={pt,part,age};
      if(amount>=.55&&part.material!=='projection'&&part.material!=='lens'&&
          (!vent||vent.amount<amount))vent={pt,amount};
    }
    c.restore();
    record.zones=zones;
    if(view.reducedMotion)return;
    const bursts=debris(record,frame,view);
    if(!vent&&!origin&&!bursts)return;
    const source=origin&&launch(a,record,origin.part,origin.pt);
    const age=origin?.age??-1,material=origin?.part.material;
    const sparks=age>=0&&age<16&&!view.noFlash?source:null;
    const chips=origin&&origin.part.wear>=.34&&material!=='projection'?source:null;
    if(vent||sparks||chips||bursts)return {frame,age,wear,face:origin?.part.hit.face||a.face,radius:scale,
      floor:view.toY?.(root.CQCCombat048Pass8?.FLOOR??568)??568,smoke:vent?.pt,sparks,chips,material,bursts};
  }

  function paint(ctx,a,settings){
    const {actor:p,state:s,view={}}=a;
    if(!settings.damage||!a.machine||!p||!s||!(p.max>0)||!Number.isFinite(p.life))return;
    if(p.life>=p.max){damage.delete(p);return;}
    if(!(a.width>0&&a.height>0)||p.buffs?.cloak)return;
    const wear=clamp(1-p.life/p.max,0,1),frame=s.frame;
    let record=damage.get(p);
    if(!record||record.round!==s.round||record.frame>frame){
      record={round:s.round,marks:[]};damage.set(p,record);
    }
    record.frame=frame;
    const hull=root.CQC_MACHINES_DEGATS?.hull?.(a);
    if(hull)return paintHull(ctx,a,hull,record,wear);
    const {marks}=record;
    const count=sites.filter(site=>wear>=site[0]).length;
    // Repairs close the newest perforations first. Existing marks remain in
    // actor space as the camera changes, sides swap or an assist returns.
    if(marks.length>count)marks.length=count;
    const age=frame-p.lastHit,recent=age>=0&&age<16;
    while(marks.length<count){
      const index=marks.length;
      let [,u,v]=sites[index];
      if(recent&&index===count-1){
        // Pass 8 locates hits at the defender's centre, not at a plate
        // socket. Use its move level to select a band on the facing side.
        const hit=s.events?.find(e=>e.type==='damage'&&e.frame===p.lastHit&&e.target===p.slot);
        if(hit){
          if(hit.slot==='low'||hit.slot==='specialDown')v=.27;
          else if(hit.slot==='specialUp')v=.7;
          u=clamp(u+.08,.28,.8);
        }
      }
      const mark=seat(ctx,a,u,v,marks);
      if(!mark)break;
      marks.push(mark);
    }
    if(!marks.length)return;
    const radius=clamp(Math.min(a.height,a.width)*(.038+.068*wear),2,35);
    ctx.save();ctx.globalCompositeOperation='source-atop';
    for(let i=0;i<marks.length;i++){
      scar(ctx,point(a,marks[i]),radius*(i===0?1:i===1?.79:.46),i,wear,a.face);
    }
    ctx.restore();
    if(view.reducedMotion)return;
    // Do not emit from an empty space when an animated plate leaves a gap.
    function visible(mark){
      const pt=point(a,mark);
      try{return ctx.getImageData(Math.floor(pt.x),Math.floor(pt.y),1,1).data[3]>=160?pt:null;}
      catch{return null;}
    }
    const sparks=recent&&!view.noFlash&&visible(marks[marks.length-1]);
    const smoke=wear>=.55&&visible(marks[0]);
    if(smoke||sparks)return {frame,age,wear,face:a.face,radius,smoke,sparks};
  }

  // Analytic flight and a single damped bounce. A fragment cannot travel
  // below the deck, even if a replay skips straight to its resting pose.
  function fall(t,vy,gravity,floor){
    const impact=Math.sqrt(vy*vy+2*gravity*Math.max(0,floor));
    const contact=(impact-vy)/gravity;
    if(t<contact)return [t,vy*t+.5*gravity*t*t];
    const v=.23*impact,bounce=Math.min(t-contact,2*v/gravity);
    return [contact+.47*bounce,floor-v*bounce+.5*gravity*bounce*bounce];
  }
  function burst(c,b){
    const {x,y,age,radius:r,dir,material,key,severe,lit}=b;
    const metal=coatings[material],lens=material==='lens',drive=key==='drive',weapon=key==='weapon';
    const delay=key==='core'?1:0,t=age+1,fade=clamp((52-age)/16,0,1);
    c.save();c.translate(x,y);c.scale(r*dir,r);
    if(material==='projection'){
      // An interrupted signal dissolves in scan lines, without physical soot.
      c.globalAlpha=clamp(1-age/30,0,1)*(lit?.78:.38);
      for(let j=0;j<9;j++){
        const dx=Math.cos(j*2.7)*(.3+.032*t),dy=(j-4)*.16-.017*t;
        line(c,dx-.21,dy,dx+.14,dy,lit?metal.lip:metal.cut,.048);
      }
      c.restore();return;
    }
    if(!lens&&age<40){
      const u=age/40;
      // Soot expands along the affected port, then rises and cools.
      for(let i=0;i<5;i++){
        const a=i*2.51+delay,k=(.14+.88*u)*(1+i*.12);
        const dx=Math.cos(a)*k+(weapon?.9*u:0),dy=Math.sin(a)*k*.52-u*(drive?.58:1.55);
        const cloud=c.createRadialGradient(dx,dy,0,dx,dy,k);
        cloud.addColorStop(0,'#262125');cloud.addColorStop(.52,'#534940d9');cloud.addColorStop(1,'#61554e00');
        c.globalAlpha=(severe?.52:.32)*(1-u);c.fillStyle=cloud;c.fillRect(dx-k,dy-k,2*k,2*k);
      }
    }
    if(lit&&age<16){
      c.save();c.rotate(b.angle);
      const u=(age+.5)/16,k=(.24+1.24*Math.sqrt(u))*(weapon?1.13:1);
      const dx=weapon?k*.42:0;
      c.scale(weapon?1.23:1,drive?.72:1);
      const glow=c.createRadialGradient(dx,0,0,dx,0,k);
      glow.addColorStop(0,lens?'#aaf4ff':'#ffdc90');
      glow.addColorStop(.34,lens?'#71d2e6':'#ff8b38');
      glow.addColorStop(.7,lens?'#3b9cbb72':'#d0391375');glow.addColorStop(1,'#92310a00');
      c.globalAlpha=Math.sin(Math.PI*Math.sqrt(u))*.83;
      c.fillStyle=glow;c.fillRect(dx-k,-k,2*k,2*k);
      for(let i=0;i<6;i++){
        const a=i*2.4+delay,dx=Math.cos(a),dy=Math.sin(a),l=(i%2?.83:1.13)*k;
        line(c,dx*l*.72,dy*l*.72,dx*l,dy*l,metal.lip,.048);
      }
      c.restore();
    }
    const floor=Math.max(0,(b.floor-y)/r-.065);
    c.globalAlpha=fade;
    for(let i=0;i<(severe?8:4);i++){
      const n=i*2.399+delay;
      const [travel,py]=fall(t,-.12-.14*(.5+.5*Math.sin(n)),.019,floor);
      const px=travel*(.13*Math.cos(n)+(weapon?.061:0));
      const size=(lens?.065:.092)*(1+.23*(i%3));
      c.save();c.translate(px,py);c.rotate(n+travel*(.16+.027*i));c.scale(size,size);
      c.fillStyle=metal.cut;c.beginPath();c.moveTo(-1,-.38);c.lineTo(.64,-.75);
      c.lineTo(1,.24);c.lineTo(-.47,.65);c.closePath();c.fill();
      line(c,-1,-.38,.64,-.75,metal.chip,.47);
      if(lit)line(c,.64,-.75,1,.24,metal.lip,.23);
      c.restore();
    }
    c.restore();
  }
  function emit(c,{frame,age,wear,face,radius,smoke,sparks,chips,material,bursts,floor=568}){
    c.save();
    const scale=clamp(radius*.085,.44,1.55);
    if(smoke){
      for(let i=0;i<7;i++){
        const f=(frame/86+i/7)%1;
        const x=smoke.x+scale*f*(17*Math.sin(f*5+i)-face*28),y=smoke.y-f*78*scale;
        const r=(7+20*f)*scale;
        const haze=c.createRadialGradient(x,y,0,x,y,r);
        haze.addColorStop(0,'#1c2021');haze.addColorStop(.53,'#49505599');haze.addColorStop(1,'#6e746e00');
        c.globalAlpha=(.28+.31*wear)*Math.sin(f*Math.PI);
        c.fillStyle=haze;c.fillRect(x-r,y-r,r*2,r*2);
      }
    }
    if(bursts)for(const plume of bursts)burst(c,plume);
    if(chips){
      c.globalAlpha=clamp((28-age)/12,0,1);
      for(let i=0;i<5;i++){
        const t=age+1,dx=face*(1.15+1.94*Math.cos(i*2.7)),dy=2.1+Math.sin(i*1.76)*2.1;
        const [travel,drop]=fall(t,-dy,.36,Math.max(0,(floor-chips.y)/scale-2));
        const x=chips.x+travel*scale*dx,y=chips.y+scale*drop;
        c.save();c.translate(x,y);c.rotate(i+face*age*.31);c.scale(scale,scale);
        c.beginPath();c.moveTo(-2.2,-1);c.lineTo(1,-1.7);c.lineTo(2,.84);c.lineTo(-1,1.3);
        c.closePath();c.fillStyle=coatings[material].chip;c.fill();
        line(c,-2.2,-1,-1,1.3,coatings[material].cut,.86);
        c.restore();
      }
    }
    if(sparks){
      c.globalAlpha=(1-age/16)**1.5;
      for(let i=0;i<8;i++){
        const t=age+1,dx=face*(2.3+3.1*Math.cos(i*2.7)),dy=2.3+Math.sin(i*1.76)*3.6;
        const x=sparks.x+t*scale*dx,y=sparks.y+scale*t*(.17*t-dy);
        line(c,x,y,x-scale*dx*1.8,y+scale*(dy-.34*t)*1.8,material==='projection'?'#86e4be':material==='lens'?'#b8edf4':i%3?'#ffc365':'#ff793d',1.45*scale);
      }
    }
    c.restore();
  }
  root.CQC_OPTIQUE_BLINDAGE=Object.freeze({paint,emit,status:p=>damage.get(p)?.zones?.map(z=>({...z}))||[]});
})(globalThis);
