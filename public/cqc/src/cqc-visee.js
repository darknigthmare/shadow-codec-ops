/* A warning lives on the attack clock. Read the firing pose once, without
 * sampling the opponent, spawning a shot, or advancing either actor. */
(function(root){
  'use strict';
  const lines=new WeakMap(),clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  function verrou(startup){
    return startup-Math.min(11,Math.max(6,Math.round(startup*.2)));
  }
  function blade(s,p,actor,m,combat,spatial){
    // First and last active reach. Travel is applied before the engine
    // tests the hit. Include the arena clamp in both projections.
    function sample(t){
      const x=p.x+p.face*(m.travel||0)*(1+t);
      actor.x=spatial?.clampActor(s,p,x)??x;
      actor.attack.t=m.startup+t;
      return combat.hitbox(actor);
    }
    const a=sample(0),b=sample(m.active-1);
    if(!a||!b)return null;
    const edge=box=>p.face>0?box.x+box.w:box.x;
    return {start:p.x,end:edge(b),first:edge(a),y:(a.y+b.y)*.5+(a.h+b.h)*.25,slope:0};
  }
  function ballistic(s,p,actor,m,combat,spatial,frame){
    const aim=root.CQC_PASS19_NATIVE_AIM?.solve?.(actor,m,{frame});
    const h=combat.box(actor).h/(spatial?.ratio(actor)||1);
    const origin=spatial?.projectilePoint(actor,m,{h},{frame});
    const start=origin?.x??p.x+p.face*(m.projectileOrigin?.[p.face]?.forward??52);
    const y=origin?.y??p.y-(m.projectileOrigin?.[p.face]?.height||m.height||Math.min(145,h*.75));
    const {vx,vy}=aim?.valid?aim.velocity:{vx:p.face*(m.speed||15),vy:m.vy||0};
    if(!(vx*p.face>0)||!Number.isFinite(vy))return null;
    const area=spatial?.arena(s);
    const wall=p.face===1?(area?.right??1215)+35:(area?.left??65)-35;
    // A guided missile can turn after the first step. Only show its
    // launch bearing, never a promise of contact across the full stage.
    const horizon=m.homing?Math.min(m.life||80,22):m.life||80;
    const end=start+p.face*Math.min((wall-start)*p.face,Math.abs(vx)*horizon);
    return {start,end,y,slope:vy/vx};
  }
  function path(s,p,combat){
    const a=p?.attack,m=a?.def;
    if(!m?.telegraph||a.activated||p.hit||p.life<=0||!(a.t>=0&&a.t<m.startup))return null;
    const ranged=m.kind==='projectile';
    if(!ranged&&!(m.kind==='melee'&&m.tag==='blade'))return null;
    const frame=s.frame+m.startup-a.t;
    const old=lines.get(a);
    if(old&&old.frame===frame&&old.ranged===ranged&&old.x===p.x&&old.y===p.y&&old.face===p.face&&old.costume===p.f.costume&&
       old.def===m&&old.actor===p.f&&old.target===a.pass19BodyAimTarget)return old.line;
    const actor=root.CQC_PASS19_NATIVE_AIM?.releaseActor?.(p,m)||{...p,attack:{...a,t:m.startup}};
    const spatial=root.CQC_PASS19_VERSUS_SPATIAL;
    const line=ranged?ballistic(s,p,actor,m,combat,spatial,frame):blade(s,p,actor,m,combat,spatial);
    if(!line||!Number.isFinite(line.start+line.end+line.slope+line.y)||(line.end-line.start)*p.face<=0)return null;
    lines.set(a,{frame,ranged,x:p.x,y:p.y,face:p.face,costume:p.f.costume,def:m,actor:p.f,target:a.pass19BodyAimTarget,line});
    return line;
  }

  const dashes={
    ballistic:[5,9],precision:[14,8],laser:[22,5],rail:[7,7],
    electric:[3,5,12,5],rocket:[20,6,6,6],blade:[10,5]
  };
  // Contrast on both pale snowfields and night scenes, with no shadows,
  // full-screen flash, through-wall marker or simulated target tracking.
  function ink(c,color,width=1.6){
    c.strokeStyle='#071113cd';c.lineWidth=width+2.2;c.stroke();
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function segment(c,x,y,u,v){c.moveTo(x,y);c.lineTo(u,v);}
  function sight(c,tag,x,t,color){
    c.save();
    c.translate(x,0);
    const r=7+9*(1-t);
    c.beginPath();
    if(tag==='precision'||tag==='laser'){
      for(let j=0;j<4;j++){
        const a=Math.PI*j/2;
        c.moveTo(r*Math.cos(a+.2),r*Math.sin(a+.2));
        c.arc(0,0,r,a+.2,a+1.37);
      }
      segment(c,0,-r-6,0,-r+4);segment(c,0,r+6,0,r-4);
    }else if(tag==='rail'){
      for(const sign of [-1,1]){
        segment(c,-r,sign*12,-r,sign*4);c.lineTo(-r+6,sign*4);
        segment(c,r,sign*12,r,sign*4);c.lineTo(r-6,sign*4);
        segment(c,-r*1.4,sign*8,-r*1.4,sign*4);
      }
    }else if(tag==='electric'){
      c.moveTo(6,-r-3);c.lineTo(-6,1);c.lineTo(3,-1);c.lineTo(-5,r+3);
      segment(c,-r-2,0,-6,0);segment(c,4,0,r+2,0);
    }else if(tag==='blade'){
      segment(c,-r-4,9,-r+4,-8);segment(c,-3,9,5,-8);
      segment(c,3,7,9,-6);
    }else{
      const n=tag==='rocket'?3:2;
      for(let i=0;i<n;i++){
        const h=-r*i;
        c.moveTo(h-6,-8);c.lineTo(h,0);c.lineTo(h-6,8);
      }
    }
    ink(c,color,2);
    c.restore();
  }
  function draw(c,s,p,combat,view,color){
    const line=path(s,p,combat);
    if(!line)return false;
    const a=p.attack,m=a.def;
    const {start,end,y,slope}=line;
    const dx=view.toX(end)-view.toX(start),dy=view.toY(y+(end-start)*slope)-view.toY(y);
    const len=Math.hypot(dx,dy);
    if(!(len>1))return false;
    const lock=verrou(m.startup);
    const calm=view.reducedMotion;
    const u=calm?1:clamp(a.t/lock,0,1);
    const settle=u*u*(3-2*u);
    const charge=calm?0:Math.max(0,(a.t-lock)/(m.startup-lock));
    c.save();
    try{
      c.translate(view.toX(start),view.toY(y));c.rotate(Math.atan2(dy,dx));
      c.lineCap='butt';c.lineJoin='round';
      const tint=color||'#e4c583';
      c.globalAlpha*=(calm||view.noFlash) ? .8 : .66+.19*settle+.1*charge;
      c.setLineDash(dashes[m.tag]||dashes.ballistic);
      c.lineDashOffset=calm?0:-20*settle;
      c.beginPath();segment(c,0,0,len,0);
      if(m.tag==='rail'||m.tag==='laser'){
        const distance=(m.tag==='rail'?4:2)+3*(1-settle);
        segment(c,0,distance,len,distance);segment(c,0,-distance,len,-distance);
      }
      ink(c,tint,m.tag==='rail'?1.1:1.55);
      c.setLineDash([]);c.lineDashOffset=0;
      if(len<(m.tag==='rocket'?58:52))return true;
      // The gate moves along the projected axis, independently of the
      // opponent. A blade marks the furthest edge of its own short sweep.
      const offset=m.kind==='melee'?Math.abs(view.toX(line.first)-view.toX(start)):Math.min(len*.62,178*view.zoom+22);
      const x=clamp(offset,m.tag==='rocket'?40:34,len-17);
      if(m.kind==='melee'||(!calm&&a.t>=lock)){
        c.beginPath();
        const first=m.kind==='melee'?offset:0;
        const last=m.kind==='melee'?len:Math.min(len,x*charge);
        segment(c,first,0,last,0);ink(c,tint,2);
      }
      sight(c,m.tag,x,settle,tint);
      return true;
    }finally{c.restore();}
  }
  root.CQC_VISEE=Object.freeze({path,draw,verrou});
})(globalThis);
