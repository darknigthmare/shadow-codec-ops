/* Local combat lights, sampled from the current simulation tick in screen space. */
(function(root){
  'use strict';
  const amber=[1,.64,.24],ember=[1,.34,.09],red=[1,.16,.09],blue=[.22,.71,1];
  const projectile={
    ballistic:amber,precision:[.79,.92,1],tranq:[.39,.95,.72],rocket:ember,explosive:amber,
    fire:ember,laser:red,rail:blue,electric:blue,emp:blue,cold:[.56,.86,1],psychic:[.76,.36,1]
  };
  const firearm=tag=>tag==='ballistic'||tag==='precision'||tag==='tranq';
  const ramp=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
  const pulse=(age,duration)=>ramp((age+1)/3)*ramp(1-age/duration);

  function muzzle(p,m,frame,combat,spatial,age){
    // Use the same reviewed socket as drawMuzzle. A missing reviewed socket
    // means the weapon is no longer visible in this pose.
    const native=root.CQC_PASS46_NATIVE_ORIGINS;
    if(native?.owns?.(p))return native.presentationOrigin(p,m,{frame});
    if(age!=null&&!root.VeilbreakSpace){
      const mounted=root.CQC_PROJECTILE_FLIGHT?.displayMuzzle?.(p,m,age,frame);
      if(mounted)return mounted.dark?null:mounted;
    }
    const body=combat?.box?.(p);
    if(root.VeilbreakSpace&&spatial?.projectilePoint&&body){
      const pt=spatial.projectilePoint(p,m,body);
      return pt&&{forward:(pt.x-p.x)*p.face,height:p.y-pt.y};
    }
    return spatial?.projectileOrigin?.(p,m,{h:(body?.h||230)/(spatial.ratio?.(p)||1)},{frame})
      ||m.projectileOrigin?.[p.face]||{forward:52,height:m.height||140};
  }

  function bladeTint(p,m){
    if(m.tag==='electric'||m.tag==='fire')return projectile[m.tag];
    if(!['blade','knife','machete','spear'].includes(m.tag))return null;
    const uid=p.f?.uid||'';
    if(uid==='core__sam')return red;
    if(/raiden.*(mgr|r00)|blade_wolf|wolf_robot/.test(uid)||p.f?.combat?.passive?.bladeEnergy)return blue;
    return null;
  }

  function collect(s,{toX,toY,zoom=1,noFlash,reducedMotion}){
    const lights=[];
    if(noFlash||reducedMotion||!(zoom>0))return lights;
    const combat=root.CQCCombat048Pass8,spatial=root.CQC_PASS19_VERSUS_SPATIAL;
    const shots=s.projectiles||[],effects=s.fx||[];
    function add(x,y,size,color,intensity){
      const radius=size*Math.min(1.3,Math.max(.4,zoom));
      if(!Number.isFinite(x+y+radius+intensity)||intensity<=0||x< -radius||x>1280+radius||y< -radius||y>720+radius)return;
      // Co-located rounds must not multiply the brightness of one impact.
      if(lights.some(l=>Math.hypot(l.x-x,l.y-y)<.2*Math.min(radius,l.radius)))return;
      lights.push({x,y,radius,color,intensity});
    }
    const actors=combat?.onField?.(s)||[s.a,s.b];
    for(const p of actors){
      if(lights.length>=6)break;
      const a=p?.attack,m=a?.def;
      if(!m||p.life<=0||p.hit>0||a.t<m.startup)continue;
      let age=a.t-m.startup;
      const tube=root.CQC_PASS35_PW_BOX_ARTICULATION;
      if(tube?.ownsProjectile?.(p,m)){
        const shot=tube.fireAge(p);
        if(shot==null)continue;
        const origin=muzzle(p,m,s.frame,combat,spatial);
        if(origin?.reviewKind!=='source-native-pw-cardboard-tube-shared-render-emission')continue;
        const tint=m.tag==='smoke'?[.77,.87,.94]:projectile[m.tag]||amber;
        add(toX(p.x)+p.face*origin.forward*zoom,toY(p.y)-origin.height*zoom,81,tint,.5*pulse(shot,9));
      }else if(m.kind==='projectile'&&firearm(m.tag)){
        if(root.CQC_PROJECTILE_FLIGHT?.armed(p,m)===false)continue;
        // A delayed round leaves its barrel on the first step with age 1.
        if(a.id!=null&&m.count>1)for(const q of shots){
          if(!q.dead&&!q.delay&&q.age>0&&q.burstId===a.id&&q.owner===p.slot&&!q.reflections&&(!q.ownerActorId||q.ownerActorId===p.actorId))
            age=Math.min(age,q.age-1);
        }
        if(age>8)continue;
        const origin=muzzle(p,m,s.frame,combat,spatial,age);
        if(!origin)continue;
        add(toX(p.x)+p.face*origin.forward*zoom,toY(p.y)-origin.height*zoom,103,
          m.tag==='tranq'?projectile.tranq:amber,.66*pulse(age,9));
      }else if(m.kind==='melee'&&age<m.active&&m.level!=='throw'){
        const tint=bladeTint(p,m);
        if(!tint)continue;
        const box=combat?.hitbox?.(p),scale=zoom*(spatial?.ratio?.(p)||1);
        const reach=m.reach*Math.min(1.25,Math.max(.85,p.f?.reach||1));
        const line=!root.VeilbreakSpace&&box&&root.CQC_IMPACTS?.line;
        const y=box?toY(line?line(box,m):box.y+box.h/2):toY(p.y)-(m.height||130)*scale;
        const start=line?(p.face>0?box.x:box.x+box.w):p.x;
        const x=root.VeilbreakSpace&&box?toX(box.x+box.w*.5):toX(start)+p.face*reach*.45*scale;
        add(x,y,118,tint,.55*ramp((age+1)/2)*ramp((m.active-age)/2));
      }
    }
    for(let i=effects.length-1;i>=0&&lights.length<6;i--){
      const f=effects[i],age=f.max-f.t;
      if(f.t<=0||age<0)continue;
      const point=(f.kind==='blast'||f.kind==='hit')&&root.CQC_IMPACTS?.point(f);
      if(f.kind==='blast'||point?.detonation){
        if(point?.secondary)continue;
        // A direct blast owns a 26-step burst within a longer hit label.
        const life=point?.detonation?Math.min(f.max,point.duration):f.max;
        const tint=Object.hasOwn(projectile,f.tag)?projectile[f.tag]:ember;
        add(toX(point?.x??f.x),toY(point?.y??f.y),175+45*age/life,tint,.88*pulse(age,life));
      }else if(f.kind==='guard'||f.kind==='ring'&&f.tag==='counter'){
        const point=root.CQC_IMPACTS?.point(f);
        if(point)add(toX(point.x),toY(point.y),80,point.kind==='break'?ember:blue,.32*pulse(age,11));
      }else if(f.kind==='hit'&&(firearm(f.tag)||['fire','electric','rail','laser'].includes(f.tag))){
        add(toX(point?.x??f.x),toY(point?.y??f.y),72,projectile[f.tag],.42*pulse(age,12));
      }
    }
    for(let i=shots.length-1;i>=0&&lights.length<6;i--){
      const q=shots[i],tag=q.def?.tag;
      if(q.dead||q.delay>0||q.age===0||q.life<=0||!Object.hasOwn(projectile,tag))continue;
      const small=firearm(tag);
      const fade=ramp((q.age??3)/3)*ramp((q.life??5)/5);
      add(toX(q.x),toY(q.y),small?45:85,projectile[tag],(small ? .32 : .54)*fade);
    }
    return lights;
  }

  function draw(ctx,lights){
    if(!lights.length)return;
    ctx.save();
    try{
      ctx.globalCompositeOperation='lighter';
      const opacity=ctx.globalAlpha;
      for(const {x,y,radius,color,intensity} of lights){
        const light=ctx.createRadialGradient(x,y,0,x,y,radius);
        const rgb=color.map(ch=>Math.round(ch*255)).join(',');
        light.addColorStop(0,'rgba('+rgb+',.30)');
        light.addColorStop(.28,'rgba('+rgb+',.15)');
        light.addColorStop(.65,'rgba('+rgb+',.035)');
        light.addColorStop(1,'rgba('+rgb+',0)');
        ctx.globalAlpha=opacity*intensity;
        ctx.fillStyle=light;
        ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
    }finally{ctx.restore();}
  }

  root.CQC_OPTIQUE_LUMIERES=Object.freeze({collect,draw});
})(globalThis);
