/* Arsenal uses the reviewed VFX sources without changing simulation or target areas.
 * Shared weapon families and beam timing remain CQC presentation adaptations.
 */
(function(root){'use strict';
 const api=()=>root.CQC_PASS18_VFX;
 const projectileEffects={bullet:'rifle-tracer',rocket:'stinger-missile',missile:'stinger-missile',card:'acid-card',slash:'hf-blue-slash',shell:'launcher-grenade'};
 const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
 let prefs={};
 function sync(){
  try{prefs=JSON.parse(root.localStorage?.getItem('cqc-v044-profile')||'{}')?.settings||{};}
  catch{prefs={};}
 }
 sync();
 root.addEventListener?.('storage',e=>{if(!e.key||e.key==='cqc-v044-profile')sync();});
 const reduced=()=>motion?.matches===true||prefs.motion===false||prefs.reducedMotion===true;
 const opts=()=>({noFlash:true,reducedMotion:reduced()});
 const sites=new WeakMap(),floor=598;
 function site(def){
  if(sites.has(def))return sites.get(def);
  const binding=root.CQC_PASS27_ARSENAL_NATIVE_SCENES?.bindings().find(b=>b.id===def.id);
  const stage=binding&&root.CQC_STAGE_REGISTRY?.resolve(binding.stageID,{titleID:binding.titleID});
  if(!stage)return {stage:{id:''},weather:'none'};
  const art=root.CQC_STAGE_LAYER_DATA?.stages?.find(row=>row.id===stage.id);
  const scene={stage,weather:root.CQC_OPTIQUE_METEO?.climate(stage,art)||'none'};
  sites.set(def,scene);return scene;
 }
 function prepare(c,s,settings){
  if(!settings)return null;
  const view={reducedMotion:reduced(),noFlash:!!prefs.noFlash||prefs.flash===false};
  const scene=site(s.def);
  if(settings.weather)root.CQC_OPTIQUE_METEO?.atmosphere(c,scene,{state:{frame:s.tick},view},settings,scene.stage);
  return {settings,view,scene};
 }

 // Evaluate both flights from the destruction tick. Repainting a paused frame
 // or resuming on a slower device must never integrate the fragment twice.
 function shard(hit,i,age){
  const a=hit.part*1.1+hit.unit*.37+i*2.4,g=.55;
  const xSpeed=Math.cos(a)*(2.1+i*.7),lift=3+Math.sin(a*3)*2+i*.6;
  const h=Math.max(0,floor-hit.y),down=Math.sqrt(lift*lift+2*g*h);
  const first=(lift+down)/g,bounce=.23*down,second=2*bounce/g;
  const t=Math.max(0,age),u=Math.max(0,t-first),b=Math.min(second,u);
  const slide=Math.min(10,Math.max(0,u-second));
  const x=hit.x+xSpeed*(Math.min(t,first)+.52*b+.28*slide*(1-slide/20));
  const y=t<first?floor-h-lift*t+g*t*t/2:floor-bounce*b+g*b*b/2;
  return {x,y:Math.min(floor,y),angle:u>=second?.12*Math.cos(a):a+.17*t*Math.sin(a),landed:u>=second};
 }
 function ellipse(c,x,y,rx,ry,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
 }
 function ground(c,s,frame,camera){
  if(!frame)return;
  const {settings,view}=frame;
  c.save();
  if(settings.shadows){
   const {bounds}=camera.geometry||{};
   if(bounds){
    const gap=Math.max(0,floor-bounds.bottom);
    c.globalAlpha=.6/(1+gap/120);
    const x=(bounds.left+bounds.right)/2,r=Math.min(660,bounds.width*.46);
    ellipse(c,x,floor,r,Math.min(22,r*.13),'#03121e88');
    ellipse(c,x,floor,r*.76,Math.min(12,r*.07),'#020913b8');
   }
   c.globalAlpha=.8/(1+Math.max(0,floor-s.player.y)/100);
   ellipse(c,s.player.x,floor,53,8,'#020913a8');
   c.globalAlpha=1;
  }
  if(settings.sceneryDamage)for(const hit of s.wreckage){
   const age=view.reducedMotion?Infinity:s.tick-hit.tick;
   for(let i=0;i<6;i++){
    const {x,y,angle,landed}=shard(hit,i,age),r=4+i*1.6;
    if(landed)ellipse(c,x,floor+1,2.4*r,r*.4,'#100d0ec2');
    c.save();c.translate(x,y);c.rotate(angle);
    c.fillStyle=i%2?'#2a3030':'#3e4242';c.beginPath();c.moveTo(-r,0);
    c.lineTo(-r*.37,-r*.68);c.lineTo(r*.62,-r*.45);c.lineTo(r,0);c.fill();
    c.strokeStyle=i%2?'#a69981':'#879894';c.lineWidth=1.5;
    c.beginPath();c.moveTo(-r*.37,-r*.68);c.lineTo(r*.62,-r*.45);c.stroke();c.restore();
   }
  }
  c.restore();
 }
 function emission(c,s,frame){
  if(!frame||frame.view.reducedMotion)return;
  const {settings,view,scene}=frame;
  if(settings.volumes&&s.wreckage.length){
   const wind=settings.weather&&root.CQC_OPTIQUE_METEO?.flow(scene.stage,scene.weather,s.tick);
   for(const hit of s.wreckage){
    const age=s.tick-hit.tick;
    if(age>=180)continue;
    c.save();c.translate(hit.x,hit.y);
    root.CQC_DEGATS_DECOR?.plume(c,age,Math.max(0,floor-hit.y),hit.part+hit.unit*3,wind||null,view,settings);
    c.restore();
   }
  }
  if(!settings.lights||view.noFlash)return;
  c.save();c.globalCompositeOperation='lighter';
  for(const b of s.bullets){
   const r=b.kind==='rocket'||b.kind==='missile'?83:42;
   const glow=c.createRadialGradient(b.x,b.y,1,b.x,b.y,r);
   glow.addColorStop(0,b.owner==='enemy'?'#ff8b405e':'#ffe6b14a');
   glow.addColorStop(1,'#ffb94500');
   c.fillStyle=glow;c.fillRect(b.x-r,b.y-r,r*2,r*2);
  }
  c.restore();
 }
 const durations={destroy:55,parry:30,shield:13,hit:18,player:17};
 function sparks(c,s,frame,camera){
  if(!frame?.settings.spray||!s.fx.length||frame.view.reducedMotion)return 0;
  const fx=s.fx.map(f=>({...f,tag:'armor',max:durations[f.kind],
   kind:f.kind==='destroy'?'blast':f.kind==='shield'||f.kind==='parry'?'guard':'hit'}));
  const {tx,ty,zoom}=camera;
  return root.CQC_OPTIQUE_PARTICULES?.draw(c,{fx,frame:s.tick},{...frame.view,zoom,
   toX:x=>tx+x*zoom,toY:y=>ty+y*zoom,instancing:frame.settings.instancing})||0;
 }
 // The lifetime can be extended in large arenas and reset by a parry.
 // Keep it off the gameplay object and capture it before any render skips.
 const launches=new WeakMap();
 function launch(b){if(b&&Number.isFinite(b.t))launches.set(b,b.t);}
 function projectile(c,b,tick){
  const effect=projectileEffects[b?.kind];
  if(!effect||![b.x,b.y,b.vx,b.vy,b.t].every(Number.isFinite)||b.t<=0)return false;
  const vehicle=b.owner==='enemy'&&b.vehicleWeapon&&Number.isFinite(tick)&&Number.isFinite(b.releaseTick);
  const start=launches.get(b)??(b.owner==='enemy'?160:125);
  const phase=Math.max(0,vehicle?tick-b.releaseTick:start-b.t),options=opts();
  if(!options.reducedMotion){
   c.save();c.translate(b.x,b.y);
   root.CQC_PROJECTILE_FLIGHT?.draw(c,effect,b,phase,1,options);
   c.restore();
  }
  return api()?.drawAt(c,effect,b.x,b.y,phase,1,{...options,angle:Math.atan2(b.vy,b.vx)})===true;
 }
 const events={shield:'block',parry:'parry',destroy:'explosion',hit:'armor',player:'hit'};
 const facings=new WeakMap();
 function impact(c,f,s){
  if(!f||![f.x,f.y,f.t].every(Number.isFinite)||!Object.hasOwn(durations,f.kind))return false;
  const effect={...f,max:durations[f.kind],type:events[f.kind]};
  // Some machines fire from the left. Retain the struck side through a
  // subsequent turn or a target change. Stand-alone rooms keep their default.
  let facing=facings.get(f);
  if(!facing){
   const guard=f.kind==='parry',onPilot=guard||f.kind==='player';
   const from=onPilot?s?.boss?.x:s?.player?.x;
   const dir=Math.sign(f.x-from)||(onPilot?-1:1);
   facing=f.kind==='player'?dir:-dir;
   facings.set(f,facing);
  }
  root.CQC_IMPACTS?.core(effect,{facing});
  return api()?.drawFX(c,effect,f.x,f.y,1,opts())===true;
 }
 function event(c,e,state){if(!e||e.age<e.warn)return false;const age=e.age-e.warn;if(e.kind==='beam'){const id=['raymass','ray_mgR'].includes(state?.def?.id)?'fire-projectile':'heavy-rail';return api()?.drawBeam(c,e.from,{x:e.x,y:e.y},id,age,{...opts(),width:10})===true;}if(e.kind==='stomp'||e.kind==='sweep')return api()?.drawAt(c,e.kind==='sweep'?'steel-slash':'dust-plume',e.x,590,age,1,opts())===true;return false;}
 root.CQC_PASS18_ARSENAL_VFX={launch,projectile,impact,event,prepare,ground,emission,sparks,projectileEffects:Object.freeze({...projectileEffects}),sourceLimits:'Native shared projectile and impact families; Arsenal attack clocks, hit areas and original warnings are retained. Individual beam weapon geometry is not certified 1:1.'};
})(globalThis);
