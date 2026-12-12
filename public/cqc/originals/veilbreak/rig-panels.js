/* VEILBREAK · removable surface plates on the three multi-image industrial rigs.
 * Silhouette coordinates are in the native images. Wear is per actor and never changes the roster.
 * The simulation owns detachments, the renderer samples their world positions. */
(function(root){
  'use strict';
  const unit=t=>Math.max(0,Math.min(1,t));
  const memory=new WeakMap(), rounds=new WeakMap();
  function plate(hp,side,points){
    const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
    const l=Math.min(...xs),t=Math.min(...ys);
    const w=Math.max(...xs)-l,h=Math.max(...ys)-t;
    return {hp,side,points,l,t,w,h,cx:l+w/2,cy:t+h/2};
  }
  // Upper and lower panels have independent wear. Lamps, cables and bearings
  // are excluded from these contours and stay on their parent assemblies.
  const rigs={
    vb_boss_stilt_04:{exposure:1.16,movement:.78,source:'core',w:0,h:1000,panels:[
      plate(.36,1,[[695,502],[908,514],[1017,664],[832,655],[774,775],[663,666]]),
      plate(.30,-1,[[310,745],[435,720],[506,728],[502,949],[430,945],[310,967]])
    ]},
    vb_boss_drydock_goliath:{exposure:1.14,movement:.82,source:'deck',w:1756,h:879,panels:[
      plate(.36,-1,[[331,287],[684,249],[638,379],[294,395]]),
      plate(.30,1,[[1126,481],[1272,481],[1272,576],[1126,576]])
    ]},
    vb_boss_custodian_k8:{exposure:1.18,movement:.80,source:'core',w:1519,h:972,panels:[
      plate(.38,-1,[[374,179],[477,185],[500,228],[411,487],[348,489],[297,378]]),
      plate(.29,1,[[1078,332],[1371,350],[1425,421],[1418,461],[1167,451],[1046,497]])
    ]}
  };
  // Each actuator is exposed only as its current manoeuvre winds down.
  // The target follows the attached assembly, including after its plate falls.
  const patterns={
    vb_boss_stilt_04:{index:1,slots:['specialForward','special','utility']},
    vb_boss_drydock_goliath:{index:1,slots:['special','specialForward','utility']},
    vb_boss_custodian_k8:{index:0,slots:['special','specialForward','utility']}
  };
  function objective(f,phase){
    const plan=patterns[f.id],note=f.phases?.[phase];
    if(!plan||!note)return null;
    const slot=plan.slots[phase],move=f.combat?.moves[slot];
    if(!move)return null;
    return {phase,slot,index:plan.index,bonus:[10,15,20][phase],
      label:note.weakPoint,action:move.name.split(' — ')[0]};
  }
  function opening(p,entry){
    const a=p.attack;
    if(!entry?.objective||!a||a===entry.used||a.name!==entry.objective.slot||
      p.hit||p.blockstun||p.life<=0)return false;
    const from=a.def.startup+a.def.active;
    return a.t>=from&&a.t<from+a.def.recovery;
  }
  // The hit which breaks a plate is still protected by it. An opening adds
  // percentage points to the existing modifier without multiplying it twice.
  function contactScale(p,move){
    const rig=rigs[p.f.id],entry=memory.get(p);
    if(!rig||!entry||move.level==='throw')return 1;
    const index=move.level==='low'||move.slot==='low'?1:0;
    const scale=!index&&entry.wear[0]===1?rig.exposure:1;
    if(entry.objective?.index!==index||!opening(p,entry))return scale;
    return (Math.round(scale*100)+entry.objective.bonus)/100;
  }
  function movementScale(p){
    const rig=rigs[p.f.id];
    return rig && memory.get(p)?.wear[1]===1 ? rig.movement : 1;
  }
  function condition(p){
    const rig=rigs[p?.f?.id];
    if(!rig)return null;
    const entry=memory.get(p),wear=entry?.wear.slice()||[0,0];
    const target=entry?.objective??objective(p.f,0);
    const weak=target?{...target,open:opening(p,entry),hits:entry?.hits||0}:null;
    const broken=wear.map(v=>v===1);
    return {wear,broken,weak,exposure:broken[0]?rig.exposure:1,movement:broken[1]?rig.movement:1,
      bonus:Math.round((rig.exposure-1)*100),penalty:Math.round((1-rig.movement)*100)};
  }
  function path(ctx,p){
    ctx.beginPath();
    for(const [x,y] of p.points)ctx.lineTo(x,y);
    ctx.closePath();
  }
  function hatch(ctx,p){
    const {l,t,w,h}=p;
    const g=ctx.createLinearGradient(l,t,l+w*.28,t+h);
    g.addColorStop(0,'#080d10');g.addColorStop(.58,'#472d20');g.addColorStop(1,'#0e1114');
    ctx.fillStyle=g;ctx.fillRect(l,t,w,h);
    const r=Math.min(w,h);
    for(let i=1;i<6;i++){
      const y=t+i*h/6;
      ctx.fillStyle='#070808';ctx.fillRect(l,y,w,r*.074);
      ctx.fillStyle='#918477';ctx.fillRect(l,y-r*.022,w,r*.023);
      ctx.fillStyle='#58534d';ctx.fillRect(l,y,w,r*.032);
    }
    for(const k of [.31,.68]){
      const x=l+w*k;
      ctx.fillStyle='#181818';ctx.fillRect(x,t,r*.129,h);
      ctx.fillStyle='#765038';ctx.fillRect(x+r*.015,t,r*.076,h);
      ctx.fillStyle='#bf8659';ctx.fillRect(x+r*.025,t,r*.019,h);
    }
    path(ctx,p);ctx.lineWidth=r*.11;ctx.strokeStyle='#191715';ctx.stroke();
    ctx.lineWidth=r*.026;ctx.strokeStyle='#d5b896';ctx.stroke();
  }
  function scuff(ctx,p,fraction){
    const {l,t,w,h,side}=p;
    const paint=unit(2*fraction-.1);
    ctx.globalAlpha*=paint;
    for(let i=0;i<4;i++){
      const x=l+w*(.18+i*.16),y=t+h*(.12+i*.141);
      ctx.lineWidth=w*.022;
      ctx.strokeStyle='#0a0703';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.13*w,y+h*.06);
      ctx.lineTo(x+w*.11,y+h*.12);ctx.lineTo(x+w*.27,y+h*.23);ctx.stroke();
      ctx.strokeStyle=side>0?'#fedba1':'#d7c6a9';ctx.lineWidth=w*.009;
      ctx.beginPath();ctx.moveTo(x,y+h*.02);ctx.lineTo(x+.13*w,y+h*.08);ctx.stroke();
    }
  }
  function piece(ctx,img,p,wear){
    ctx.save();path(ctx,p);ctx.clip();
    ctx.drawImage(img,p.l,p.t,p.w,p.h,p.l,p.t,p.w,p.h);
    scuff(ctx,p,wear);ctx.restore();
  }
  function surface(ctx,img,pose,anchor){
    const entry=memory.get(pose.actor);
    if(!entry)return;
    const rig=rigs[entry.id];
    ctx.save();ctx.translate(anchor.x,anchor.y);ctx.rotate(anchor.angle);
    ctx.scale(anchor.scale,anchor.scale);ctx.translate(-anchor.ox,-anchor.oy);
    for(let i=0;i<2;i++){
      const panel=rig.panels[i],wear=entry.wear[i];
      if(!wear)continue;
      ctx.save();path(ctx,panel);ctx.clip();
      const slack=unit((wear-.45)/.55);
      if(slack>0)hatch(ctx,panel);
      else scuff(ctx,panel,wear);
      ctx.restore();
      if(slack>0&&wear<1){
        const [x,y]=panel.points[0];
        const shake=pose.still?0:Math.sin(pose.frame*.25+i)*.021+pose.kick*.09;
        ctx.save();ctx.translate(x,y);
        ctx.rotate(panel.side*slack*(.17+shake));ctx.translate(-x,-y);
        piece(ctx,img,panel,wear);ctx.restore();
      }
    }
    ctx.restore();
  }
  // Draw at the moving joint supplied by each articulated rig, including
  // after its armour has detached. This does not participate in geometry.
  function marker(ctx,pose,point,r){
    if(!opening(pose.actor,memory.get(pose.actor)))return;
    ctx.save();ctx.translate(point.x,point.y);
    ctx.strokeStyle='#321c0c';ctx.lineWidth=r*.26;
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#ffcb59';ctx.lineWidth=r*.12;ctx.stroke();
    ctx.rotate(Math.PI/4);ctx.fillStyle='#331609';
    ctx.fillRect(-r*.53,-r*.53,r*1.06,r*1.06);
    ctx.fillStyle='#fff4bf';ctx.fillRect(-r*.36,-r*.36,r*.72,r*.72);
    ctx.restore();
  }
  // Carry the parent transform through the instant the last hinge breaks.
  // The initial throw depends on the hull alone, never on a target or camera.
  function release(state,actor,pack,rig,index,pose,shape,floor){
    const layout=pack.module.layout(pose);
    const at=pack.module.surface?pack.module.surface(layout):layout.core;
    const panel=rig.panels[index],face=actor.face;
    const sx=rig.w?shape.w/rig.w:shape.h/rig.h,sy=shape.h/rig.h;
    const origin=rig.w?-shape.pivot*shape.w:(.47-shape.pivot)*shape.w;
    const [hx,hy]=panel.points[0],hinge=.17*panel.side;
    const x0=hx+(panel.cx-hx)*Math.cos(hinge)-(panel.cy-hy)*Math.sin(hinge);
    const y0=hy+(panel.cy-hy)*Math.cos(hinge)+(panel.cx-hx)*Math.sin(hinge);
    const dx=(x0-at.ox)*at.scale,dy=(y0-at.oy)*at.scale;
    const x=actor.x+face*(origin+sx*(at.x+dx*Math.cos(at.angle)-dy*Math.sin(at.angle)));
    const y=actor.y-shape.lift-shape.h+sy*(at.y+dx*Math.sin(at.angle)+dy*Math.cos(at.angle));
    const sign=face*panel.side;
    const scale=sy*at.scale,gravity=shape.h*.00194;
    const vy=-shape.h*.008;
    const speed=shape.h*(index===0?.009:.0075);
    // Choose a supporting edge of the convex hull. Both contacts must
    // straddle the centre, with every other vertex above the floor.
    let rest=Infinity;
    for(const a of panel.points)for(const b of panel.points){
      if(a[0]>=b[0])continue;
      const theta=-Math.atan2(b[1]-a[1],b[0]-a[0]);
      const sin=Math.sin(theta),cos=Math.cos(theta);
      const project=([px,py])=>(px-panel.cx)*cos-(py-panel.cy)*sin;
      if(project(a)>0||project(b)<0)continue;
      if(panel.points.some(([px,py])=>(px-a[0])*sin+(py-a[1])*cos>1e-6))continue;
      if(Math.abs(theta)<Math.abs(rest))rest=theta;
    }
    if(!Number.isFinite(rest))rest=0;
    const drop={id:actor.f.id,index,panel,image:pack.images[rig.source],face,x,y,floor,scale,
      frame:state.frame,start:at.angle+hinge,rest:rest+panel.side*2*Math.PI,
      vx:sign*speed,vy,gravity,landed:false};
    drop.contact=duration(drop);
    // Wide decks otherwise shed their forward skirt inside the chassis.
    // Clear the front support by a fixed distance, regardless of who is nearby.
    if(panel.side===1&&Number.isFinite(shape.radius)){
      const reach=shape.radius+85-face*(x-actor.x);
      drop.vx=face*Math.max(speed,reach/drop.contact);
    }
    drop.side=actor.slot;drop.checked=state.frame;drop.touches=[];drop.touched=new Set();
    // In reduced motion the plate is placed once, with no mid-flight jumps.
    drop.staticPose=sample(drop,state.frame,true);
    return drop;
  }
  // Clip the actual moving contour against a body. The plates include concave
  // cutouts, so a rectangle enclosing a plate would report false contacts.
  function intersection(d,f,b){
    const c=Math.cos(f.angle)*d.scale,s=Math.sin(f.angle)*d.scale;
    let poly=d.panel.points.map(([x,y])=>{
      const dx=x-d.panel.cx,dy=y-d.panel.cy;
      return [f.x+d.face*(dx*c-dy*s),f.y+dx*s+dy*c];
    });
    for(const [axis,edge,sign] of [[0,b.x,1],[0,b.x+b.w,-1],[1,b.y,1],[1,b.y+b.h,-1]]){
      const out=[];
      let a=poly.at(-1),inside=(a[axis]-edge)*sign>=0;
      for(const v of poly){
        const next=(v[axis]-edge)*sign>=0;
        if(inside!==next){
          const t=(edge-a[axis])/(v[axis]-a[axis]);
          out.push([a[0]+(v[0]-a[0])*t,a[1]+(v[1]-a[1])*t]);
        }
        if(next)out.push(v);
        a=v;inside=next;
      }
      if(!out.length)return null;
      poly=out;
    }
    return poly[0];
  }
  function duration(d){
    const height=Math.max(0,d.floor-d.y-bottom(d,d.rest));
    return Math.max(1,(Math.sqrt(d.vy*d.vy+2*d.gravity*height)-d.vy)/d.gravity);
  }
  // Resolve only the fragment. The actor never loses health, guard or time.
  // A block returns it away from the contact, a graze sheds most of its speed.
  function deflect(d,f,p,point,t,frame,sound){
    const guarded=!!(p.block||p.blockstun>0);
    const away=Math.sign(f.x-p.x)||-Math.sign(d.vx);
    const vx=away*Math.max(3,Math.abs(d.vx))*(guarded?.78:.32);
    const vy=-Math.sqrt(d.gravity*(guarded?92:28));
    const [x,y]=point;
    d.touches.push({frame,actorId:p.actorId??String(p.slot),side:p.slot,guarded,x,y,vx,vy});
    d.touched.add(p);
    Object.assign(d,{x:f.x,y:f.y,start:f.angle,frame:t,vx,vy});
    d.contact=duration(d);
    sound?.debrisCue?.(d.id,d.index,guarded);
  }
  function intercept(d,frame,actors,boxOf,sound){
    if(d.landed||frame<=d.checked)return;
    const start=d.checked;
    d.checked=frame;
    const bodies=actors.filter(p=>p.slot!==d.side&&p.life>0&&!d.touched.has(p))
      .map(p=>[p,boxOf(p)]);
    if(!bodies.length)return;
    // Sweep in chronological order through the final fractional frame of flight.
    // In particular the dock carrier can cross a shoulder in less than a tick.
    const end=Math.min(frame,d.frame+d.contact);
    const n=Math.max(1,Math.ceil((end-start)*6));
    for(let i=1;i<=n;i++){
      const t=start+(end-start)*i/n;
      const f=sample(d,t,false);
      for(const [p,b] of bodies){
        const point=intersection(d,f,b);
        if(point){
          deflect(d,f,p,point,t,frame,sound);
          return;
        }
      }
    }
  }
  function bottom(drop,angle){
    const {panel:p,scale}=drop;
    let h=-Infinity;
    for(const [x,y] of p.points)h=Math.max(h,((x-p.cx)*Math.sin(angle)+(y-p.cy)*Math.cos(angle))*scale);
    return h;
  }
  function sample(drop,frame,still){
    if(still&&drop.staticPose)return drop.staticPose;
    const {x,y,start,rest,vx,vy,gravity,contact,floor}=drop;
    const age=still?contact+18:Math.max(0,frame-drop.frame);
    const t=Math.min(contact,age),after=still?18:Math.min(18,age-t);
    let angle=start+(rest-start)*(t/contact);
    const u=after/18;
    const hop=4*u*(1-u);
    angle+=hop*(1-u)*.32*drop.panel.side;
    const slide=after*(1-u*.5)*.44;
    const distance=bottom(drop,angle);
    const air=y+t*vy+gravity*t*t*.5;
    const bounce=hop*gravity*37;
    return {x:x+vx*(t+slide),y:after||age>=contact?floor-distance-bounce:Math.min(floor-distance,air),
      angle,age,contact:age>=contact,resting:u===1};
  }
  // Events in team matches only identify a side. Capture the actual recipient
  // and move here, including several contacts in the same simulation step.
  const receipts=new WeakMap();
  function recordDamage(state,p,move,amount){
    if(!rigs[p.f.id])return;
    const entry=memory.get(p);
    const index=move.level==='low'||move.slot==='low'?1:0;
    if(amount>0&&move.level!=='throw'&&entry?.objective?.index===index&&opening(p,entry)){
      entry.used=p.attack;
      entry.hits++;
      if(state.metrics)state.metrics.weakContacts=(state.metrics.weakContacts||0)+1;
    }
    let r=receipts.get(p);
    if(!r||r.frame!==state.frame||r.round!==state.round){
      r={frame:state.frame,round:state.round,upper:0,lower:0};
      receipts.set(p,r);
    }
    if(move.level==='low'||move.slot==='low')r.lower+=amount;
    else r.upper+=amount;
  }
  function route(state,actor){
    // Use the level of the game event, including team assists. Only actual
    // lost health contributes. Identical damage at different levels can
    // therefore loosen different covers first.
    for(let i=state.events.length-1;i>=0;i--){
      const e=state.events[i];
      if(e.frame<state.frame)break;
      if(e.type!=='damage'||e.target!==actor.slot)continue;
      const source=e.actor===0?state.a:state.b;
      return source?.f.combat?.moves[e.slot]?.level==='low'||e.slot==='low'?1:0;
    }
    return 0;
  }
  function advance(state,actors,packs,sound,still,phaseOf,floor,boxOf){
    let scene=rounds.get(state);
    if(!scene||scene.round!==state.round||scene.frame>state.frame){
      scene={round:state.round,frame:state.frame,drops:[]};
      rounds.set(state,scene);
    }
    scene.frame=state.frame;
    for(const actor of actors){
      const id=actor.f.id,rig=rigs[id],pack=packs.get(id);
      if(!rig||!actor.max)continue;
      let entry=memory.get(actor);
      if(!entry||entry.scene!==scene||entry.id!==id||actor.life===actor.max&&entry.life!==actor.max){
        if(entry?.scene===scene)scene.drops=scene.drops.filter(d=>d.owner!==entry);
        entry={id,scene,life:actor.max,wear:[0,0],hits:0};
        memory.set(actor,entry);
      }
      const phase=phaseOf(actor)??0;
      if(entry.phase!==phase){
        entry.phase=phase;
        entry.objective=objective(actor.f,phase);
      }
      const loss=Math.max(0,entry.life-actor.life)/actor.max;
      entry.life=actor.life;
      if(!loss||entry.wear.every(v=>v>=1))continue;
      const r=receipts.get(actor);
      const direct=r?.frame===state.frame&&r.round===state.round;
      const lower=direct?r.lower/(r.upper+r.lower):route(state,actor);
      const primary=lower>.5?1:0;
      const portion=loss*(.23+.54*Math.max(lower,1-lower));
      function apply(i,amount){
        const value=entry.wear[i],capacity=rig.panels[i].hp;
        const spent=Math.min(amount,(1-value)*capacity);
        const wear=entry.wear[i]=spent>=(1-value)*capacity?1:unit(value+spent/capacity);
        // Missing art may suppress debris, never the underlying wear.
        if(pack&&wear>=1&&value<1){
          const shape=root.VeilbreakSpace.shape(actor);
          const pose=root.VeilbreakMachinery.pose(actor,shape.w,shape.h,state.frame,phaseOf(actor),still);
          const drop=release(state,actor,pack,rig,i,pose,shape,floor);
          drop.owner=entry;scene.drops.push(drop);
          sound?.panelCue?.(id,i,'release');
        }
        return amount-spent;
      }
      const spare=apply(primary,portion);
      const left=apply(1-primary,loss-portion+spare);
      if(left>0)apply(primary,left);
    }
    for(const d of scene.drops){
      if(boxOf)intercept(d,state.frame,actors,boxOf,sound);
      if(!d.landed&&state.frame-d.frame>=d.contact){
        d.landed=true;sound?.panelCue?.(d.id,d.index,'land');
      }
    }
  }
  function debris(ctx,state,still,behind){
    const scene=rounds.get(state);
    if(!scene||scene.round!==state.round)return;
    for(const d of scene.drops){
      const f=sample(d,state.frame,still);
      if(behind!==f.contact)continue;
      ctx.save();
      const p=d.panel;
      if(f.contact){
        ctx.fillStyle='#07070688';ctx.beginPath();
        ctx.ellipse(f.x,d.floor-2,p.w*d.scale*.61,4,0,0,Math.PI*2);ctx.fill();
      }
      if(!still){
        const touch=d.touches.at(-1);
        if(touch&&state.frame-touch.frame<10){
          const u=(state.frame-touch.frame)/10;
          ctx.save();ctx.translate(touch.x,touch.y);
          ctx.globalAlpha=1-u;ctx.strokeStyle=touch.guarded?'#96fff3':'#ffb963';
          ctx.lineWidth=4*(1-u)+1;
          ctx.beginPath();ctx.arc(0,0,9+u*(touch.guarded?48:26),0,2*Math.PI);ctx.stroke();ctx.restore();
        }
        const dt=f.contact?f.age-d.contact:f.age;
        if(dt>=0&&dt<14){
          ctx.save();ctx.translate(f.x,f.contact?d.floor:f.y);
          ctx.globalCompositeOperation='lighter';
          ctx.globalAlpha=1-dt/14;
          for(let i=0;i<11;i++){
            const vx=Math.cos(i*2.39)*(2+i*.42),vy=-3-(i*7%11)*.4;
            const y=vy*dt+.21*dt*dt;
            ctx.strokeStyle=i%3?'#eda24f':'#faf2be';
            ctx.lineWidth=i%2?1.7:2.5;
            ctx.beginPath();ctx.moveTo(vx*dt,y);ctx.lineTo(vx*(dt+.95),y+vy+.42*dt);ctx.stroke();
          }
          ctx.restore();
        }
      }
      ctx.translate(f.x,f.y);ctx.scale(d.face*d.scale,d.scale);ctx.rotate(f.angle);
      ctx.translate(-p.cx,-p.cy);piece(ctx,d.image,p,1);ctx.restore();
    }
  }
  function snapshot(state,still=false){
    const scene=rounds.get(state);
    if(!scene||scene.round!==state.round)return [];
    return scene.drops.map(d=>{
      const f=sample(d,state.frame,still);
      return {id:d.id,index:d.index,touches:d.touches.map(t=>({...t})),x:f.x,y:f.y,angle:f.angle,contact:f.contact,resting:f.resting,
        clearance:d.floor-f.y-bottom(d,f.angle),supports:f.resting?d.panel.points.filter(([x,y])=>Math.abs(d.floor-f.y-((x-d.panel.cx)*Math.sin(f.angle)+(y-d.panel.cy)*Math.cos(f.angle))*d.scale)<1e-6).length:0};
    });
  }
  root.VeilbreakPanels=Object.freeze({surface,marker,advance,debris,snapshot,condition,objective,contactScale,movementScale,recordDamage});
})(globalThis);
