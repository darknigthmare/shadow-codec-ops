/* Optional match rule. Combat owns the contacts. Rendering only reads their
 * consequences, even when the image settings are completely disabled. */
(function(root){
  'use strict';
  const workshop=new WeakMap(),original=new WeakMap(),adapters=new WeakMap();
  const specs={
    weapon:{name:'Armement',percent:24,effect:'Tirs et spéciaux −30 %'},
    drive:{name:'Propulsion',percent:22,effect:'Vitesse au sol −30 %'},
    core:{name:'Noyau',percent:26,effect:'Dégâts reçus +12 points'}
  };
  const keys=Object.keys(specs);
  const roster=s=>s.teams?s.teams.flatMap(t=>t.members):[s.a,s.b];
  const eligible=f=>f?.visual?.kind==='machine'||f?.combat?.passive?.machine===true||
    Object.hasOwn(root.CQC_PASS18_MACHINE_DATA?.playable||{},f?.uid);
  const enabled=s=>s?.options?.machineDamage===true;
  const fixed=p=>!!p.f.controllerRequirements?.stationary;
  function reset(s,p){
    if(original.has(p.f))p.f=original.get(p.f);
    if(!eligible(p.f)){workshop.delete(p);return;}
    const parts={};
    for(const key of keys){
      const max=Math.max(1,Math.round(p.max*specs[key].percent/100));
      parts[key]={max,hp:max};
    }
    const record={owner:s,round:s.round,frame:s.frame,parts,view:null};
    workshop.set(p,record);
    return record;
  }
  // Each fighter owns a derived moveset after a break. Existing attacks and
  // rounds already in flight retain the exact definition they started with.
  function refit(p,r){
    const gun=!r.parts.weapon.hp,stall=fixed(p)&&!r.parts.drive.hp;
    if(!gun&&!stall)return;
    const mask=Number(gun)+2*Number(stall);
    if(r.fit===p.f&&r.mask===mask)return;
    const base=original.get(p.f)||p.f;
    const moves={...base.combat.moves};
    for(const [slot,m] of Object.entries(moves)){
      if(!(m.damage>0)||!(m.kind==='projectile'||slot.startsWith('special')||slot==='super'))continue;
      moves[slot]={...m};
      if(gun)moves[slot].damage=Math.max(1,Math.round(m.damage*70/100));
      if(stall)moves[slot].startup=m.startup+6;
    }
    r.fit={...base,combat:{...base.combat,moves}};
    original.set(r.fit,base);
    r.mask=mask;
    p.f=r.fit;
  }
  function prepare(s){
    if(!enabled(s))return;
    for(const p of roster(s)){
      if(!p||!eligible(p.f))continue;
      let r=workshop.get(p);
      if(!r||r.owner!==s||r.round!==s.round||r.frame>s.frame||
        (s.options.training&&p.life===p.max&&r.damaged))r=reset(s,p);
      r.frame=s.frame;
      refit(p,r);
    }
  }
  function target(move){
    if(move.level==='low'||move.slot==='low'||move.slot==='specialDown')return 'drive';
    if(move.level==='high'||move.level==='overhead'||move.slot==='heavy')return 'weapon';
    return 'core';
  }
  function recordDamage(s,p,move,n){
    if(!enabled(s)||!eligible(p.f)||!(n>0))return;
    const r=workshop.get(p)||reset(s,p);
    const key=target(move),part=r.parts[key];
    if(!part.hp)return;
    part.hp=Math.max(0,part.hp-n);
    r.view=null;r.damaged=true;
    if(part.hp)return;
    part.loss={frame:s.frame,x:p.x,y:p.y,face:p.face};
    const effect=key==='drive'&&fixed(p)?'Armement ralenti de 6 images':specs[key].effect;
    p.feedback=specs[key].name.toUpperCase()+' HORS SERVICE · '+effect;
    p.feedbackT=95;
    const counter='machine'+key[0].toUpperCase()+key.slice(1)+'Lost';
    s.metrics[counter]=(s.metrics[counter]||0)+1;
  }
  function condition(p){
    const r=workshop.get(p);
    if(!r||!enabled(r.owner))return null;
    if(!r.view){
      const view={};
      for(const key of keys){
        const {name,effect}=specs[key],{hp,max}=r.parts[key];
        const immobile=key==='drive'&&fixed(p);
        view[key]=Object.freeze({name:immobile?'Servomoteur':name,
          integrity:Math.ceil(hp*100/max),broken:!hp,effect:immobile?'Armement ralenti de 6 images':effect});
      }
      r.view=Object.freeze(view);
    }
    return r.view;
  }

  // Existing arena hooks remain authoritative, including Veilbreak's three
  // breakaway rigs. A lost lower skirt and a stalled drive never stack slows.
  function install(base){
    if(!base)return;
    if(adapters.has(base))return adapters.get(base);
    const {recordDamage:record,contactScale:contact,movementScale:pace,placeRound:place}=base;
    const adapter=Object.isFrozen(base)?{...base}:base;
    Object.assign(adapter,{
      placeRound(s,...args){
        if(enabled(s))for(const p of roster(s))if(p)reset(s,p);
        return place?.call(base,s,...args);
      },
      recordDamage(s,p,move,n){
        record?.call(base,s,p,move,n);
        recordDamage(s,p,move,n);
      },
      contactScale(p,move){
        const scale=contact?.call(base,p,move)??1;
        return condition(p)?.core.broken?Math.round(scale*100+12)/100:scale;
      },
      movementScale(p){
        const scale=pace?.call(base,p)??1;
        return condition(p)?.drive.broken?Math.min(scale,.7):scale;
      }
    });
    if(adapter!==base){
      Object.freeze(adapter);
      if(root.CQC_PASS19_VERSUS_SPATIAL===base)root.CQC_PASS19_VERSUS_SPATIAL=adapter;
    }
    adapters.set(base,adapter);
    adapters.set(adapter,adapter);
    return adapter;
  }

  // The cut-out follows the actor. A lost panel travels from its contact
  // position in world space, independently of any later steps or turns.
  // Positions relative to the trimmed right-facing source. For each rig:
  // weapon mount, transmission or servo, then hull. Rotors and feet outside
  // the combat silhouette are intentionally avoided.
  const layouts={
    vb_boss_stilt_04:        [[.68,.64],[.34,.27],[.48,.65]],
    vb_boss_umbra_r1:        [[.80,.59],[.55,.36],[.45,.56]],
    vb_boss_cinder_pump:     [[.81,.76],[.47,.24],[.31,.58]],
    vb_boss_rail_warden:     [[.81,.48],[.35,.17],[.46,.49]],
    vb_boss_aerie_09:        [[.77,.29],[.22,.69],[.45,.37]],
    vb_boss_counterweight:   [[.74,.70],[.20,.40],[.48,.74]],
    vb_boss_rime_cask:       [[.81,.33],[.38,.14],[.47,.25]],
    vb_boss_drydock_goliath: [[.81,.80],[.66,.35],[.46,.56]],
    vb_boss_spanbreaker:     [[.77,.62],[.55,.48],[.20,.74]],
    vb_boss_bellwether_vt6:  [[.78,.26],[.32,.46],[.55,.33]],
    vb_boss_custodian_k8:    [[.72,.59],[.26,.24],[.42,.61]],
    vb_enemy_tripod_tug:     [[.77,.72],[.23,.47],[.53,.61]],
    vb_enemy_ceiling_crawler:[[.72,.62],[.57,.48],[.39,.69]],
    vb_enemy_hover_lens:     [[.69,.40],[.24,.82],[.52,.47]],
    vb_enemy_tracked_shield: [[.72,.64],[.33,.18],[.24,.52]],
    vb_enemy_countermine_beetle:[[.63,.80],[.48,.33],[.30,.43]],
    vb_enemy_harpoon_drone:  [[.64,.77],[.40,.17],[.30,.40]],
    vb_enemy_fixed_sentry:   [[.72,.68],[.46,.43],[.34,.76]],
    vb_enemy_courier_scanner:[[.66,.87],[.61,.14],[.29,.49]]
  };
  const defaults=[[.68,.61],[.41,.29],[.43,.57]];
  const fragments=new WeakMap();
  const clip=(n,a,b)=>Math.max(a,Math.min(n,b));
  // Restrict each plate to a solid patch of this actual pose. The matcher
  // reads no simulation values and never feeds its result back into combat.
  function socket(ctx,a,i,radius){
    const [u,v]=(layouts[a.fighter?.id]||defaults)[i];
    const x=a.x+a.face*(u-(a.pivot??.5))*a.width,y=a.y-v*a.height;
    const dx=Math.round(clip(a.width*.22,10,110)),dy=Math.round(clip(a.height*.22,10,90));
    const l=Math.max(0,Math.floor(x-dx)),t=Math.max(0,Math.floor(y-dy));
    const w=Math.min(ctx.canvas.width,Math.ceil(x+dx))-l,h=Math.min(ctx.canvas.height,Math.ceil(y+dy))-t;
    if(w<3||h<3)return null;
    let data;
    try{data=ctx.getImageData(l,t,w,h).data;}catch{return null;}
    const step=Math.max(1,Math.ceil(radius*.4));
    let best=Infinity,at=null;
    for(let j=step;j<h-step;j+=step)for(let k=step;k<w-step;k+=step){
      const p=4*(j*w+k)+3;
      if(data[p]<175)continue;
      let score=(j+t-y)**2+(k+l-x)**2;
      if(score>=best)continue;
      for(const off of [step,-step,w*step,-w*step])if(data[p+4*off]<175)score+=radius*radius*4;
      if(score>=best)continue;
      best=score;at={x:l+k+.5,y:t+j+.5};
    }
    return at;
  }
  function shape(c,r){
    c.beginPath();c.moveTo(-r,-.44*r);c.lineTo(-.71*r,-.73*r);
    c.lineTo(.9*r,-.73*r);c.lineTo(r,.42*r);c.lineTo(.57*r,.73*r);
    c.lineTo(-r,.73*r);c.closePath();
  }
  function exposed(c,r,index){
    c.save();c.globalCompositeOperation='source-atop';
    shape(c,r);c.strokeStyle='#281e13';c.lineWidth=.25*r;c.stroke();
    c.strokeStyle='#bba074';c.lineWidth=.08*r;c.stroke();c.clip();
    c.fillStyle='#101618';c.fillRect(-r,-r,2*r,2*r);
    for(let j=-2;j<=2;j++){
      c.fillStyle=j%2?'#6c6857':'#4b4945';c.fillRect(-r,j*.24*r,2*r,.08*r);
    }
    c.fillStyle='#181818';c.fillRect(-.46*r,-r,.38*r,2*r);
    c.fillStyle=['#b26f37','#918472','#9d3829'][index];c.fillRect(-.35*r,-r,.15*r,2*r);
    c.fillStyle='#e99c55';c.fillRect(.18*r,-.47*r,.48*r,.16*r);
    c.restore();
  }
  function draw(ctx,a){
    const p=a.actor,r=workshop.get(p);
    if(!r||!enabled(r.owner)||p.buffs?.cloak||!r.damaged||!(a.height>0&&a.width>0))return;
    const {view={},state}=a;
    const radius=clip(Math.min(a.height,a.width)*.085,4,36);
    for(let i=0;i<keys.length;i++){
      const part=r.parts[keys[i]],loss=part.loss;
      if(!loss)continue;
      let fragment=fragments.get(loss);
      if(!fragment){
        const at=socket(ctx,a,i,radius);
        if(!at)continue;
        fragment={u:(at.x-a.x)/a.width*a.face,v:(at.y-a.y)/a.height};
        fragments.set(loss,fragment);
      }
      const dx=fragment.u*a.width,dy=fragment.v*a.height;
      const x=a.x+dx*a.face,y=a.y+dy;
      const age=state.frame-loss.frame;
      if(!view.reducedMotion&&age>=0&&age<48&&view.toX&&view.toY){
        if(!fragment.art){
          const art=root.document.createElement('canvas');
          art.width=art.height=2*Math.ceil(radius);
          art.getContext('2d').drawImage(ctx.canvas,x-radius,y-radius,2*radius,2*radius,0,0,art.width,art.height);
          fragment.art=art;
        }
        const sign=loss.face*(i===0?1:-1),scale=clip(radius/20,.36,1.55);
        const px=view.toX(loss.x)+dx*loss.face+sign*age*3.1*scale;
        const py=view.toY(loss.y)+(a.y-view.toY(p.y))+dy+age*(age*.24-5.8)*scale;
        ctx.save();
        ctx.translate(px,Math.min(py,568-radius*.7));ctx.rotate(age*sign*.143);
        ctx.globalAlpha=clip((48-age)/15,0,1);
        shape(ctx,radius);ctx.strokeStyle='#241e15';ctx.lineWidth=2;ctx.stroke();ctx.clip();
        ctx.drawImage(fragment.art,-radius,-radius,2*radius,2*radius);
        ctx.restore();
      }
      ctx.save();ctx.translate(x,y);exposed(ctx,radius,i);ctx.restore();
    }
  }
  root.CQC_MACHINES_DEGATS=Object.freeze({install,prepare,condition,draw});
})(globalThis);
