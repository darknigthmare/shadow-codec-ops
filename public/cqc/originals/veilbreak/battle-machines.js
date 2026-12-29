/* VEILBREAK machines only. Motion is sampled at the simulation tick, never from
 * elapsed wall time or the other player's coordinates. Loading a new team is atomic. */
(function(root){
  'use strict';
  const registrations = new Map([
    ['vb_boss_stilt_04', ['VeilbreakStilt', .22]],
    ['vb_boss_drydock_goliath', ['VeilbreakGoliath', .18]],
    ['vb_boss_custodian_k8', ['VeilbreakCustodian', .29]]
  ]);
  for(const name of ['aerie_09','bellwether_vt6','rail_warden','rime_cask']){
    registrations.set('vb_boss_'+name,['VeilbreakTransit',.8]);
  }
  for(const name of ['umbra_r1','cinder_pump','counterweight','spanbreaker']){
    registrations.set('vb_boss_'+name,['VeilbreakIndustrial',.16]);
  }
  for(const name of ['tripod_tug','ceiling_crawler','hover_lens','tracked_shield','countermine_beetle','harpoon_drone','fixed_sentry','courier_scanner']){
    registrations.set('vb_enemy_'+name,['VeilbreakSmall',.8]);
  }
  const motion = new WeakMap();
  const tau = 2*Math.PI;
  const unit = n => Math.min(1,Math.max(0,n));
  async function load(ids,loadImage){
    const packs=new Map();
    for(const id of new Set(ids)){
      const reg=registrations.get(id);
      if(!reg)continue;
      const module=root[reg[0]];
      if(!module)continue;
      const sources=Object.entries(module.assets||{});
      try{
        const images=await Promise.all(sources.map(async ([name,path])=>{
          const {image}=await loadImage(path);
          return [name,image];
        }));
        packs.set(id,{module,images:Object.fromEntries(images),paths:sources.map(([,path])=>path)});
      }catch{
        // Lose only the affected rig. The admitted full-body pose is preloaded.
      }
    }
    return packs;
  }
  function advance(state,actors){
    for(const p of actors){
      const id=p.f.id, reg=registrations.get(id);
      if(!reg)continue;
      let m=motion.get(p);
      if(!m||m.round!==state.round||m.frame+1<state.frame||m.face!==p.face){
        m={x:p.x,face:p.face,frame:state.frame,round:state.round,direction:1,
           angle:0,distance:0,rest:16,kick:0,hit:false,collapse:0,brace:0};
        motion.set(p,m);
      }
      const dx=(p.x-m.x)*p.face;
      const stride=root.VeilbreakSpace.shape(p).h*reg[1];
      if(state.phase==='fight'&&Math.abs(dx)>.001&&Math.abs(dx)<stride*.5&&!p.hit){
        const nextDirection=Math.sign(dx);
        if(m.rest>=16)m.angle=0;
        else if(m.direction!==nextDirection)m.angle=-m.angle;
        m.direction=nextDirection;
        m.angle+=tau*Math.abs(dx)/stride;
        m.distance+=dx;
        m.rest=0;
      }else{
        m.rest=Math.min(16,m.rest+1);
      }
      const contact=p.hit>0;
      m.kick=contact&&!m.hit?1:Math.max(0,m.kick-.085);
      m.hit=contact;
      m.brace=unit(m.brace+(p.block||p.blockstun ? .18 : -.12));
      m.collapse=p.life<=0?unit(m.collapse+1/27):0;
      m.x=p.x;m.frame=state.frame;
    }
  }
  function pose(p,width,height,frame,phase,still){
    const m=motion.get(p);
    const attack=p.attack, t=attack?.t||0, def=attack?.def;
    const a=def?.startup||1, b=def?.active||1;
    const delay=m?.rest??16,settles=registrations.get(p.f.id)?.[1]<.8;
    const walking=!still&&m&&delay<(settles?16:1);
    return {
      actor:p,id:p.f.id,width,height,frame,phase:phase??0,still,
      stroke:root.VeilbreakPosture?.machine(p,phase,still),
      damage:p.max>0&&Number.isFinite(p.life)?unit(1-p.life/p.max):0,
      walk:walking?m.angle:null,direction:m?.direction??1,
      distance:still?0:m?.distance??0,settle:still?1:delay/16,
      windup:attack&&t<a?unit(t/a):0,
      strike:attack&&t>=a&&t<a+b?unit((t-a+1)/b):0,
      recover:attack&&t>=a+b?unit((t-a-b+1)/Math.max(1,def.recovery)):0,
      guard:!!(p.block||p.blockstun),hit:p.hit>0,dead:p.life<=0,
      kick:still?0:m?.kick??0,brace:still?0:m?.brace??0,collapse:still?Number(p.life<=0):m?.collapse??0
    };
  }
  // Capture the same transforms that actually painted the part. Removing
  // the camera and facing once keeps mounts in the right-facing art space
  // used by both the armour pass and the damage pass. Never tick motion here.
  const rendered=new WeakMap();
  function mounts(p,frame){
    const r=rendered.get(p);
    return r&&r.pose.frame===frame&&r.pose.id===p.f.id&&r.face===p.face?r:null;
  }
  function draw(ctx,packs,p,art,width,height,frame,phase,still){
    const pack=packs?.get(p.f.id);
    rendered.delete(p);
    if(!pack)return false;
    const state=pose(p,width,height,frame,phase,still),pins=[];
    if(pack.paths.length)pack.module.draw(ctx,pack.images,state);
    else {
      const base=ctx&&'getTransform' in ctx&&ctx.getTransform?.()?.inverse?.();
      if(base?.multiply&&width>0&&height>0)state.pin=(i,x,y,angle=0)=>{
        const m=base.multiply(ctx.getTransform());
        const u=(m.a*x+m.c*y+m.e)/width,v=1-(m.b*x+m.d*y+m.f)/height;
        if(Number.isFinite(u+v+angle))pins[i]=[u,v,Math.atan2(m.b,m.a)+angle];
      };
      pack.module.draw(ctx,art.image,art.bounds,state);
      delete state.pin;
    }
    rendered.set(p,{pose:state,pins,face:p.face});
    return true;
  }
  root.VeilbreakMachinery=Object.freeze({load,advance,draw,pose,mounts,ids:Object.freeze([...registrations.keys()])});
})(globalThis);
