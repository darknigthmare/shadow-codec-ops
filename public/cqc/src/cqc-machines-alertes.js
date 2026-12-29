/* Machine attacks only. The encounter supplies the sockets, hit dimensions,
 * clock and result. All marks are painted in its current world transform. */
(function(root){
  'use strict';
  const media=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  let profile={};
  function sync(){
    try{profile=JSON.parse(root.localStorage?.getItem('cqc-v044-profile')||'{}')?.settings||{};}
    catch{profile={};}
  }
  sync();
  root.addEventListener?.('storage',e=>{if(!e.key||e.key==='cqc-v044-profile')sync();});
  const reduced=()=>!!(media?.matches||profile.reducedMotion||profile.motion===false||
    root.document?.documentElement?.classList?.contains('cqc-reduced-motion')||
    root.document?.body?.classList?.contains('reduced-motion'));
  const quiet=()=>profile.noFlash||profile.flash===false||reduced();
  const finite=Number.isFinite,clamp=x=>Math.max(0,Math.min(1,x));
  const amber='#f4c679',hot='#ff8567',ink='#101a20';

  function stroke(c,shade,width){
    c.strokeStyle=shade;c.lineWidth=width;c.stroke();
  }
  function line(c,x,y,u,v){
    c.moveTo(x,y);c.lineTo(u,v);
  }
  // Core and AC!D intersect a segment with a box padded on both axes.
  // Sweep a square down that same segment, including the two end caps.
  // Revengeance and the Arsenal use radial distance and rounded ends.
  function band(c,x,y,u,v,r,square,warm,progress,z=1,water=false){
    const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
    if(!(len>0&&finite(len)&&r>0&&finite(r)))return;
    c.save();c.beginPath();
    if(square){
      const a=dx<0?-r:r,b=dy<0?-r:r;
      c.moveTo(x-a,y-b);c.lineTo(x+a,y-b);c.lineTo(u+a,v-b);
      c.lineTo(u+a,v+b);c.lineTo(u-a,v+b);c.lineTo(x-a,y+b);
    }else{
      const k=Math.atan2(dy,dx)-Math.PI/2;
      c.arc(u,v,r,k,k+Math.PI);c.arc(x,y,r,k+Math.PI,k+Math.PI*2);
    }
    c.closePath();
    c.fillStyle=water?'#84cbda1c':warm?'#fabe4a21':'#f2704c33';c.fill();
    c.setLineDash(warm?[8*z,6*z]:[]);
    stroke(c,water?'#ace4ec71':warm?'#ffcd719e':'#ffb48acd',1.45*z);
    if(warm&&progress!=null&&len>24*z){
      // A pair of jaws closes on the live source. Keep all motion inside
      // the band and leave the centre line free for the actual weapon.
      const d=Math.min(len*.4,15*z+(1-clamp(progress))*44*z),h=Math.min(13*z,r*.72);
      c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.setLineDash([]);c.beginPath();
      for(const sign of [-1,1]){
        c.moveTo(d,sign*h);c.lineTo(d+6*z,sign*h*.54);c.lineTo(d+14*z,sign*h*.54);
      }
      stroke(c,ink,4*z);stroke(c,amber,1.9*z);
    }
    c.restore();
  }

  function cue(c,text,x,y){
    c.save();c.font='bold 17px monospace';c.textAlign='center';c.textBaseline='middle';
    const a=c.measureText(text).width/2+15;
    c.fillStyle='#061017ef';c.fillRect(x-a,y-14,2*a,28);
    c.fillStyle=amber;c.fillRect(x-a,y-14,3,28);c.fillText(text,x,y+1);
    c.restore();
  }

  // The aim, the player collision and the illustration share one native ray.
  function beam(c,h,ray,episode){
    const from=ray?.from,to=ray?.to,r=ray?.radius;
    if(!from||!to||![from.x,from.y,to.x,to.y,r].every(finite)||r<=0)return false;
    const left=h.warn??h.t,warning=left>0;
    if(!warning&&!(h.active>0))return false;
    const motion=reduced(),progress=motion?null:1-left/(h.initialWarn||1);
    band(c,from.x,from.y,to.x,to.y,r,episode==='acid',warning,progress);
    c.save();c.beginPath();line(c,from.x,from.y,to.x,to.y);
    // Keep a continuous guide through atlas decoding and on narrow screens.
    c.setLineDash(warning?[11,8]:[]);
    stroke(c,warning?'#ffd788d1':'#ffd491ab',warning?2:3);
    // Only RAY has an unconditional crouch check. The AC!D laser tests
    // the actual crouched box, so do not promise a dodge there.
    if(warning){
      if(episode==='mgr'&&h.high)cue(c,'SE BAISSER',415,351);
      if(episode==='acid'&&h.rail)cue(c,'VISER L’ÉMETTEUR',415,351);
    }else{
      const age=((h.initialActive??h.active)-h.active)*60;
      root.CQC_PASS18_VFX?.drawBeam?.(c,from,to,h.rail?'heavy-rail':'fire-projectile',age,
        {width:r*2,noFlash:true,reducedMotion:motion});
    }
    c.restore();return true;
  }

  // A floor attack tests the operator's feet. Mark its true jump clearance
  // with corners and a low wash, keeping the operator visible.
  function deck(c,x,y,w,h,warning,progress,z=1){
    const span=Math.min(w*.21,24*z),leg=Math.min(h*.45,18*z);
    c.save();c.setLineDash([]);
    c.fillStyle=warning?'#f5c77312':'#ec785222';c.fillRect(x,y,w,h);
    c.beginPath();line(c,x,y,x+w,y);
    stroke(c,warning?'#f8cb7877':'#f68067af',1.5*z);
    c.beginPath();
    for(const dir of [-1,1]){
      const a=dir>0?x:x+w;
      c.moveTo(a,y+leg);c.lineTo(a,y);c.lineTo(a+span*dir,y);
      c.moveTo(a,y+h-leg);c.lineTo(a,y+h);
      c.lineTo(a+dir*(span+((w*.5-span)*(progress==null?0:clamp(progress)))),y+h);
    }
    stroke(c,'#131816c2',4.5*z);stroke(c,warning?amber:hot,2*z);
    c.restore();
  }
  function arsenal(c,e,camera,view){
    if(e.vehicleWeapon||e.age>=e.warn+e.active)return;
    const z=1/(camera?.zoom||1),warning=e.age<e.warn;
    const p=warning&&!view?.reducedMotion&&!reduced()?e.age/e.warn:null;
    const a=e.from;
    if(e.kind==='sweep'||e.kind==='stomp'){
      const sweep=e.kind==='sweep',h=sweep?85:90;
      deck(c,sweep?0:e.x-e.w/2,598-h,e.w,h,warning,p,z);
    }else if(e.kind==='beam'&&warning){
      // Its active material already spans 62 world units.
      band(c,a.x,a.y,e.x,e.y,31,false,true,p,z);
    }else if(e.kind==='flame'&&a.x>e.x){
      const k=Math.min(1,e.range/(Math.hypot(e.x-a.x,e.y-a.y)||1));
      band(c,a.x,a.y,a.x+(e.x-a.x)*k,a.y+(e.y-a.y)*k,e.halfWidth,false,warning,p,z);
    }else if(e.kind==='volley'&&warning){
      // The three existing lines fan out from this common muzzle.
      c.save();c.translate(a.x,a.y);c.scale(z,z);c.rotate(Math.atan2(e.y-a.y,e.x-a.x));
      c.setLineDash([]);c.beginPath();
      const d=p==null?8:8+(1-clamp(p))*13;
      for(const y of [-1,1]){c.moveTo(-8,y*d);c.lineTo(1,y*d);c.lineTo(6,y*d*.54);}
      stroke(c,ink,5);stroke(c,amber,2.1);c.restore();
    }
  }

  // In wide arenas an incoming ballistic round can occupy just a few
  // pixels. Outline its nose, with the chevron pointing along the velocity.
  function incoming(c,b,camera){
    if(b.owner!=='enemy'||!(b.t>0)||!(camera?.zoom<.78)||!(b.vx||b.vy))return;
    const z=1/camera.zoom;
    c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.scale(z,z);
    c.beginPath();c.moveTo(1,-5);c.lineTo(7,0);c.lineTo(1,5);
    stroke(c,ink,4.2);stroke(c,'#ffb486',1.9);c.restore();
  }

  function core(c,a,x,y,u,v,r,motion,water=false){
    if(!a||a.t>=a.windup+a.active)return;
    band(c,x,-y,u,-v,r,true,a.t<a.windup,motion||reduced()?null:a.t/a.windup,1,water);
  }
  function laser(c,a,motion){
    if(a.t<a.windup)deck(c,90,-97,1000,75,true,motion||reduced()?null:a.t/a.windup);
  }
  const footprints={
    rex:[68,110],mgd:[66,98],zeke:[65,120],shagohod:[58,110],harrier:[70,100],
    gander:[68,130],portable:[68,150],pw:[64,155],mortar:[74,155]
  };
  // Only rounds with a fixed landing rule have a floor indicator. The
  // marker disappears with the round, including after an interception.
  function landing(c,h,scene,motion){
    const mortar=h.kind==='mortar'&&scene==='pw';
    if((!mortar&&h.kind!=='missile')||h.warning||h.active===false||h.hit||!(h.ttl>0))return;
    const size=footprints[mortar?'mortar':scene];
    if(!size)return;
    const deckHeight=scene==='harrier'?h.floor:0;
    const end=deckHeight+(scene==='zeke'||scene==='shagohod'?12:0);
    const fall=scene==='rex'?11:-(h.vy??-12);
    if(!(fall>0&&h.y>end))return;
    const ticks=Math.ceil((h.y-end)/fall);
    if(ticks>h.ttl)return;
    const x=scene==='harrier'?h.targetX:h.x+(h.vx||0)*ticks;
    if(!finite(x))return;
    const [radius,height]=size;
    c.save();c.translate(x,-deckHeight);c.setLineDash([]);c.beginPath();
    for(const sign of [-1,1]){
      const a=radius*sign;
      c.moveTo(a,-height+16);c.lineTo(a,-height);c.lineTo(a-sign*12,-height);
      c.moveTo(a,-17);c.lineTo(a,-2);c.lineTo(a-sign*16,-2);
    }
    stroke(c,'#0b151ce6',5);stroke(c,amber,2.1);
    if(!motion&&!reduced()){
      const d=radius*(.86-.65*clamp(1-ticks/52));
      c.beginPath();
      for(const sign of [-1,1]){
        const a=sign*d;
        c.moveTo(a,-21);c.lineTo(a-sign*10,-13);c.lineTo(a,-5);
      }
      stroke(c,ink,5);stroke(c,'#ffba80',2);
    }
    c.restore();
  }

  // The embedded rooms have a different HUD. Bound the rectangular
  // attacks after their material pass, just as in the stand-alone rooms.
  function zone(c,h){
    const t=h.warn??h.t,warning=t>0;
    if(!(h.w>0&&h.h>0&&finite(h.x)&&finite(h.y)))return;
    const k=warning&&!reduced()?1-t/(h.initialWarn||1):null;
    deck(c,h.x,h.y,h.w,h.h,warning,k);
    if(!warning||h.w<340)return;
    const text=[h.low?'SAUT':h.high?'SE BAISSER':'',h.parryable?'PARADE':''].filter(Boolean).join(' / ');
    if(text)cue(c,text,h.x+h.w*.42,h.y-22);
  }

  // The launch axis can change while the cannon is still aiming.
  // Never draw a queued projectile or infer a socket from the boss bounds.
  function departures(c,s){
    let sockets,targets;
    for(const q of s.projectiles){
      if(q.side!=='boss'||!(q.life>0)||q.hit)continue;
      if(q.kind==='missile'){
        // A missile only detonates within 28 units of the designated point.
        // An offset launcher may miss it entirely before its lifetime ends.
        const x=q.targetX,y=q.targetY,dx=x-q.x,dy=y-q.y;
        const speed2=q.vx*q.vx+q.vy*q.vy;
        if(!finite(x)||!finite(y)||!speed2||targets?.has(x))continue;
        const sec=Math.min(q.life,(dx*q.vx+dy*q.vy)/speed2);
        if(sec<0||Math.hypot(dx-sec*q.vx,dy-sec*q.vy)>=28)continue;
        (targets??=new Set()).add(x);
        deck(c,x-55,505,110,80,true,reduced()?null:1-sec/1.15);
        continue;
      }
      if(q.nativePending){
        if(q.id!=='cannon'||!(q.delay>0))continue;
        const v=root.CQC_PASS18_MACHINES?.mgrWeaponVector?.(s,{kind:'shot'});
        if(!v?.axisVisible||![v.x,v.y,v.angle].every(finite))continue;
        const d=reduced()?10:7+12*clamp(q.delay/.32);
        c.save();c.translate(v.x,v.y);c.rotate(v.angle);c.beginPath();
        for(const y of [-1,1]){
          c.moveTo(-14,y*d);c.lineTo(3,y*d);c.lineTo(11,y*d*.54);
        }
        stroke(c,ink,5);stroke(c,amber,2.1);c.restore();
        continue;
      }
      if(!q.nativeOrigin||q.delay>0)continue;
      const age=root.CQC_PROJECTILE_FLIGHT?.elapsed?.(q,q.kind||q.type,{coordinateY:'down'});
      const o=q.nativeOrigin;
      if(!(age>=0&&age<9)||![o.x,o.y,q.nativeEmissionAngle].every(finite)||quiet())continue;
      // A volley may share its socket. Apply its contrast only once.
      if(sockets?.has(q.nativeSourcePart))continue;
      if(q.nativeSourcePart)(sockets??=new Set()).add(q.nativeSourcePart);
      const t=age/9;
      c.save();c.translate(o.x,o.y);c.rotate(q.nativeEmissionAngle);
      c.globalAlpha*=.78*(1-t*t);c.beginPath();
      for(const y of [-1,1]){
        const d=(5+9*t)*y;
        c.moveTo(-9-t*7,d*1.35);c.lineTo(0,d);c.lineTo(5+t*12,d*.83);
      }
      stroke(c,ink,4);stroke(c,q.id==='cannon'?amber:'#9ed2dc',1.8);
      c.restore();
    }
  }

  // Called only for a hit already admitted by the episode. Retain the
  // intersection before the source is removed, with its original ray and
  // the pilot's standing or crouching hurtbox. Never look up a later pose.
  function contact(box,source,ray){
    const x=box.x,y=box.y,u=x+box.w,v=y+box.h;
    if(!ray){
      const r=source.r||0,left=source.x-r,top=source.y-r;
      const right=left+(r?2*r:source.w),bottom=top+(r?2*r:source.h);
      const a=Math.max(x,left),b=Math.max(y,top),d=Math.min(u,right),e=Math.min(v,bottom);
      if(a<=d&&b<=e)return {x:(a+d)/2,y:(b+e)/2};
      return;
    }
    const a=ray.from,b=ray.to,r=ray.radius,dx=b.x-a.x,dy=b.y-a.y;
    // Clip the ray axis to the expanded box. The centre of this interval
    // stays local even if a beam grazes just one corner of the pilot.
    let lo=0,hi=1;
    for(const [p,d,min,max] of [[a.x,dx,x-r,u+r],[a.y,dy,y-r,v+r]]){
      if(Math.abs(d)<1e-10){
        if(p<min||p>max)return;
      }else{
        const t=(min-p)/d,z=(max-p)/d;
        lo=Math.max(lo,Math.min(t,z));hi=Math.min(hi,Math.max(t,z));
      }
    }
    if(lo>hi)return;
    const project=t=>{
      const px=a.x+dx*t,py=a.y+dy*t;
      const qx=Math.min(u,Math.max(x,px)),qy=Math.min(v,Math.max(y,py));
      if(source.nativeWeapon||Math.hypot(qx-px,qy-py)<=r+1e-7)return {x:qx,y:qy};
    };
    const middle=project((lo+hi)/2);
    if(middle)return middle;
    // RAY has round caps. A diagonal grazing an outside corner can exclude
    // the midpoint above. Its closest pair is then an endpoint or a corner.
    const n=dx*dx+dy*dy||1;
    for(const i of [x,u])for(const j of [y,v]){
      const q=project(clamp(((i-a.x)*dx+(j-a.y)*dy)/n));
      if(q)return q;
    }
    return project(0)||project(1);
  }

  // Only Core's embedded episodes need this small contact queue. The
  // stand-alone rooms already own theirs, including sounds and wreckage.
  const receipts=new WeakMap();
  const clock=s=>Math.floor(s.machineClock??(s.startedAt-s.t)*60);
  const duration={armor:18,explosion:55,hit:17,parry:30,shieldCut:22};
  function impact(s,point,type){
    if(!finite(point?.x)||!finite(point.y)||!duration[type])return;
    let queue=receipts.get(s);
    if(!queue)receipts.set(s,queue=[]);
    if(queue.length>=6)queue.shift();
    const f={type,x:point.x,y:point.y,max:duration[type],start:clock(s)};
    const side=type==='hit'||type==='parry'?-1:Math.sign(point.x-s.player.x)||1;
    root.CQC_IMPACTS?.core?.(f,{facing:type==='hit'||type==='shieldCut'?side:-side});
    queue.push(f);
  }
  function acid(s,q,point){
    const broken=q.targetPhase===1?s.parts[q.targetIndex]===0:s.body===0;
    const cut=q.targetPhase===2&&q.targetIndex===1&&s.boss==='chaioth';
    impact(s,point,cut?'shieldCut':broken?'explosion':'armor');
  }
  function operator(s,parry=false,point){
    const p=s.player;
    impact(s,point||{x:p.x+(parry?24:0),y:p.y-(parry?42:p.crouch?26:48)},parry?'parry':'hit');
  }
  function integrity(s,i){
    if(s.boss==='ray')return i===2?s.head:s.legs[i];
    if(s.boss==='grad')return i===0?s.shield:s.battery;
    return s.phase===1?s.legs[i]:s.phase===2?s.blades[i]:s.core;
  }
  // Sample the intact, visible plate before the episode can switch targets.
  function plate(s,read,cut=false){
    let i=s.target;
    if(s.boss==='grad'&&(cut||s.shield<=0))i=1;
    if(s.boss==='ray'&&cut)i=2;
    const point=i===s.target?read():root.CQC_PASS18_MACHINES?.mgrTargetPoint?.(s,i);
    if(!point)return;
    return {x:point.x,y:point.y,i,before:integrity(s,i),hits:s.stats.hits};
  }
  function resolve(s,mark){
    if(!mark)return;
    const left=integrity(s,mark.i);
    if(!(mark.before>left||mark.hits<s.stats.hits))return;
    const severed=left===0&&!(s.boss==='ray'&&mark.i<2);
    impact(s,mark,severed?'explosion':'armor');
  }
  // Read only. Audio compares receipt identity, never the draw countdown.
  function latest(s,operator){
    const queue=receipts.get(s);
    if(!queue)return;
    for(let i=queue.length-1;i>=0;i--){
      const f=queue[i];
      if((f.type==='parry'||f.type==='hit')===operator)return f;
    }
  }
  function contacts(c,s){
    const queue=receipts.get(s);
    if(!queue?.length)return;
    const now=clock(s),opts={noFlash:true,reducedMotion:reduced()};
    for(let i=0;i<queue.length;){
      const f=queue[i];
      f.t=f.max-(now-f.start);
      if(f.t<=0||f.t>f.max){queue.splice(i,1);continue;}
      root.CQC_PASS18_VFX?.drawFX?.(c,f,f.x,f.y,1,opts);
      i++;
    }
  }
  root.CQC_MACHINES_ALERTES=Object.freeze({
    reduced,beam,zone,arsenal,incoming,core,laser,landing,departures,contact,acid,operator,plate,resolve,contacts,latest
  });
})(globalThis);
