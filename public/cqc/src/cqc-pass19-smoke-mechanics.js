/* Non-damaging smoke and conditional cover; clocks use existing deterministic Versus FX ticks. */
(function(root){'use strict';
 const LIMIT=8,QUIET=24,isMove=m=>m?.tag==='smoke'&&['projectile','trap','stationaryMine'].includes(m.kind);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=Number.isFinite;
 function actor(s,owner){return owner===0?s.a:owner===1?s.b:null;}
 function emit(hooks,s,type,p,extra={}){hooks?.event?.(s,type,p,extra);}
 function radiusFor(m){return clamp(m.smokeRadius||m.radius||m.reach||106,55,180);}
 function cloud(s,source,hooks={}){
  const p=actor(s,source.owner),m=source.def;if(!p||!isMove(m)||![source.x,source.y].every(finite))return null;
  const duration=clamp(Math.round(m.smokeFrames||240),90,360),radius=radiusFor(m),id=s.nextId++;
  const f={id,kind:'smoke-cloud',tag:'smoke',x:source.x,y:source.kind==='trap'?source.y-65:source.y,owner:source.owner,radius,verticalRadius:radius*1.15,t:duration,max:duration,sourceMoveID:m.id,nonDamaging:true};
  const previous=s.fx.filter(fx=>fx.kind==='smoke-cloud');while(previous.length>=LIMIT){const old=previous.shift(),index=s.fx.indexOf(old);if(index>=0)s.fx.splice(index,1);}
  s.fx.push(f);if(s.fx.length>100)s.fx.shift();emit(hooks,s,'smokeCloud',p,{id,source:source.id,moveID:m.id,radius,duration});return f;
 }
 function explode(s,q,hooks={}){if(!isMove(q?.def))return false;if(q.dead)return true;q.dead=true;cloud(s,q,hooks);return true;}
 function trap(s,tr,a,d,hooks={}){if(!isMove(tr?.def))return false;if(!tr.dead&&!tr.def.remoteOnly&&Math.abs(tr.x-d.x)<(tr.def.reach||90)&&d.y>568-95){tr.dead=true;cloud(s,{...tr,kind:'trap'},hooks);emit(hooks,s,'smokeTrapTrigger',a,{id:tr.id});}return true;}
 function contains(cloud,p,box){const body=box?.(p),centreY=body?body.y+body.h*.55:p.y-105,dx=(p.x-cloud.x)/cloud.radius,dy=(centreY-cloud.y)/cloud.verticalRadius;return dx*dx+dy*dy<=1;}
 function step(s,hooks={}){const clouds=s.fx.filter(f=>f.kind==='smoke-cloud'&&f.t>0);for(const p of [s.a,s.b]){
   const own=clouds.find(f=>f.owner===p.slot&&contains(f,p,hooks.box)),eligible=!!own&&p.life>0&&p.onGround&&!p.attack&&!p.hit&&!p.blockstun&&!p.statuses.marked&&s.frame-p.lastOffense>QUIET;
   const current=p.buffs.cloak;
   if(eligible){if(!current||current.smokeOnly){if(!current)emit(hooks,s,'smokeCover',p,{cloud:own.id});p.buffs.cloak={t:2,hits:1,smokeOnly:true,cloudID:own.id};}}
   else if(current?.smokeOnly){delete p.buffs.cloak;emit(hooks,s,'smokeRevealed',p,{cloud:current.cloudID,reason:!own?'outside-or-expired':p.attack?'action':p.hit||p.blockstun?'hit':p.statuses.marked?'marked':'revealed'});}
  }
 }
 function drawCloud(c,f,x,y,zoom,options={},vfx=root.CQC_PASS18_VFX){
  if(f?.kind!=='smoke-cloud')return false;
  if(!vfx?.drawAt||![x,y,zoom,f.radius,f.t,f.max].every(finite)||zoom<=0||f.t<=0||f.radius<=0)return true;
  const age=f.max-f.t,fade=Math.min(1,(age+3)/12,f.t/24);
  if(age<0)return true;
  const reference=root.CQC_PASS18_VFX_CATALOG?.effects?.['smoke-cloud']?.displayWidth||180;
  const radius=f.radius*zoom,top=-(f.verticalRadius||f.radius*1.15)*zoom;
  // The cover test is an ellipse in world space. Keep the lower wisps
  // on the deck even when several shells detonate near a fighter's boots.
  const ground=finite(f.y)?(568-f.y)*zoom:-top;
  const bottom=Math.min(-top,ground+3*zoom);
  if(bottom<=top)return true;
  const phase=options.reducedMotion?0:age;
  const base=c.globalAlpha;
  c.save();
  c.beginPath();c.rect(x-radius,y+top,2*radius,bottom-top);c.clip();
  const swell=options.reducedMotion?1:.84+.16*Math.min(1,age/12);
  for(let i=0;i<4;i++){
   const lift=(i+.52)/4;
   const a=phase*.025+i*2.39+(f.id||0);
   const shift=options.reducedMotion?0:Math.sin(a)*.06;
   const unit=(i===0||i===3?.65:.98)*swell;
   const scale=clamp(2*radius*unit/reference,.1,6);
   const px=x+(shift+(i%2?.055:-.055))*radius;
   const py=y+bottom-(bottom-top)*(lift+shift*.16);
   c.globalAlpha=base*fade*(i===0?.37:i===3?.45:.64);
   vfx.drawAt(c,'smoke-cloud',px,py,phase+i*5,scale,options);
  }
  c.restore();return true;
 }
 root.CQC_PASS19_SMOKE={version:'pass19-non-damaging-smoke-v1',isMove,cloud,explode,trap,step,contains,radiusFor,drawCloud,limits:{maxClouds:LIMIT,quietFrames:QUIET,defaultFrames:240,maxFrames:360},scope:'Source-game smoke equipment; bounded cover/clock/radius and native cloud rendering are CQC adaptations. Smoke never deals damage, chip, hitstun, drowsy, or destroys traps.'};
 if(typeof module==='object'&&module.exports)module.exports=root.CQC_PASS19_SMOKE;
})(globalThis);
