/* Motions local to the Arsenal and its five stand-alone challenges.
 * Timers belong to the simulation. These clips never write to the actor. */
(function(root){
  'use strict';
  const unit=Math.PI/180,clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const pulse=(t,start,peak,end)=>ease((t-start)/(peak-start))*ease((end-t)/(end-peak));
  const media=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  function reduced(){
    return media?.matches||root.document?.documentElement?.classList.contains('cqc-reduced-motion')||
      root.document?.body?.classList.contains('reduced-motion');
  }

  // Rib or belt joint in the facing direction, breath period in ticks and
  // weight of the stance. The lower crop, including both soles, stays put.
  const bodies={
    core__snake_mg1:[49,46,142,1],core__snake_mg2:[47,46,153,.92],
    core__solid:[47,47,126,1.04],archive__snake_tts:[49,38,151,.91],
    core__raiden_mgs2:[46,40,107,1.08],core__snake:[46,47,133,.94],
    core__snake_mpo:[49,39,131,.96],core__snake_pw:[42,32,158,.89],
    core__snake_gb:[46,40,118,1.05],core__venom:[46,37,165,.85],
    core__old_snake:[47,39,111,.93],core__raiden:[48,32,101,1],
    mgr_r00_standard:[49,34,115,.94],
    core__snake_acid:[48,40,133,.99],core__snake_acid2:[47,42,128,.94]
  };
  // Neck sockets for the upright sheets, plus the lower gear poses where
  // the head remains clear. Long raised barrels keep the original silhouette.
  const necks={
    core__snake_mg1:[60,18],core__snake_mg2:[56,17],core__snake_gb:[57,18],
    core__solid:[57,16],archive__snake_tts:[57,17],core__snake:[54,16],
    core__snake_mpo:[58,17],core__snake_pw:[44,15],core__venom:[52,17],
    core__raiden_mgs2:[57,17],core__old_snake:[53,16],core__raiden:[58,17],
    mgr_r00_standard:[53,16],core__snake_acid:[53,16],core__snake_acid2:[55,16]
  };
  const gearNecks={
    core__snake_mg1:[55,19],core__snake_mg2:[52,18],archive__snake_tts:[58,25],
    core__raiden_mgs2:[57,17],core__old_snake:[53,16],core__raiden:[53,17],
    mgr_r00_standard:[50,18],core__snake_acid:[52,16],core__snake_acid2:[52,17]
  };
  // Only free weapon tips get a second pivot. Values start outside the
  // leading shoulder. The frame containing a baked flash is kept whole.
  const tips={
    core__snake_gb:[[70,23]],core__solid:[[67,24]],core__snake:[[72,26],[73,26]],
    core__snake_mg1:[null,[75,25],[74,28]],core__snake_mg2:[null,[74,23],[74,25]],
    archive__snake_tts:[null,[69,25]],core__snake_acid:[null,[65,25]],
    core__snake_acid2:[null,[68,25]],core__old_snake:[null,[68,24]],
    core__raiden_mgs2:[null,[72,22],[72,22]],core__venom:[null,[77,25]],
    core__snake_mpo:[null,[73,21]],core__snake_pw:[[65,23],[66,22]],
    core__raiden:[null,[52,32]],mgr_r00_standard:[null,[55,31]]
  };
  const observations=new WeakMap();
  function observe(s,p,action,t){
    const shots=s.stats?.shots||0;
    let q=observations.get(s);
    if(!q||t<q.t){
      q={shots,shot:-Infinity,rations:p.rations,ration:-Infinity,device:-Infinity,emp:p.emp,action,start:t};
      observations.set(s,q);
    }
    if(shots>q.shots)q.shot=t;
    if(p.rations<q.rations)q.ration=t;
    if(p.emp<q.emp)q.device=t;
    if(q.action!==action){q.action=action;q.start=t;}
    q.t=t;q.shots=shots;q.rations=p.rations;q.emp=p.emp;
    return q;
  }
  function motion(s,p,action,t,age,q,period,walkRate){
    const breath=Math.sin(t*2*Math.PI/period);
    switch(action){
      case 'walk':{
        const stride=age*Math.PI*walkRate/60;
        return (p.dash?6*pulse(12-p.dash,-2,5,12):1.6)+Math.sin(stride)*2.1;
      }
      case 'jump':{
        const speed=s.def?(s.boss?13:620):680;
        const arc=clamp((1+p.vy/speed)*.5);
        return -4*pulse(arc,-.12,.15,.46)+6*pulse(arc,.18,.56,.97)-2*pulse(arc,.69,.9,1.07);
      }
      case 'hit':{
        const q=s.def?age:age*16/9;
        return -6.8*pulse(q,-1,3,10)+3.6*pulse(q,6,10,16);
      }
      case 'parry':case 'guard':{
        const u=p.parryT>0?1-p.parryT/.34:1-p.parry/15;
        return -3.4*pulse(u,-.04,.12,.34)+6*pulse(u,.1,.4,.91)-1.9*pulse(u,.66,.82,1);
      }
      case 'reload':{
        const u=p.card==='reload'?1-p.cd/63:1-p.reload/95;
        // Bring in the magazine, seat, check, shoulder the weapon.
        return 6*pulse(u,0,.24,.59)-2*pulse(u,.32,.49,.61)+
          4.7*pulse(u,.51,.66,.87)-2.4*pulse(u,.72,.83,1);
      }
      case 'recover':{
        const u=p.healT>0?1-p.healT/.72:1-p.cd/42;
        return 7*pulse(u,0,.22,.59)-3.4*pulse(u,.29,.55,.81)+2.5*pulse(u,.68,.83,1);
      }
      case 'deploy':return -3*pulse(age,-1,3,8)+6*pulse(age,3,8,17);
      case 'crouch':return 4.1*pulse(age,-1,4,13)+1.4*breath;
    }
    if(s.terminal>0)return 5*ease(s.terminal/6)+1.6*Math.sin(s.terminal*.45);
    const device=s.def?.id==='chrysalis'?240-s.boss?.radar:s.def?.id==='grad'?390-s.boss?.actionCd:t-q.device;
    if(device<30)return -3*pulse(device,0,6,13)+5*pulse(device,5,13,28);
    if(t-q.ration<30)return 5.5*pulse(t-q.ration,0,8,17)-4*pulse(t-q.ration,9,17,29);
    return 1.65*breath;
  }

  function finishFace(s,selected){
    // After the last cut the original walking direction returns. Preserve
    // the attack side and its corresponding calibration through the stroke.
    if(selected.action==='idle'&&s?.slashes?.at(-1)?.life>.27&&!reduced())
      return observations.get(s)?.bladeFace;
  }
  function pilot(c,s,fighter,x,y,face,scale,pose,action){
    const L=root.CQC_COMBAT_SPRITES,p=s?.player,id=fighter.costume==='mgr_r00_standard'?fighter.costume:fighter.uid;
    const profile=bodies[id];
    if(!p||!profile||action==='ko'||!L?.selectFrame||!c?.clip||!c.rect||!c.rotate)return;
    const t=pose.time*60,q=observe(s,p,action,t),age=t-q.start;
    const arsenal=!!s.def,shot=t-q.shot;
    // Do not move any source cell, even on a repeated volley, at emission.
    if(reduced()||pose.reducedMotion||arsenal&&shot===0)return;
    const entry=L.getEntry(fighter.uid,fighter),opposite=face!==entry?.facing&&entry?.oppositeActions;
    if(!entry)return;
    const view=opposite?{...entry,actions:opposite}:entry;
    let [cx,cy,period,weight]=profile,angle=0,wrist=0,neck=null,nod=0;
    const slash=!arsenal&&s.slashes?.at(-1);
    // The successful last cut closes blade mode immediately. Its visible
    // stroke still has a lifetime, even after the command has returned.
    const finishing=slash&&!p.bladeModeT&&action==='idle'&&slash.life>.27;
    if(!arsenal&&action==='blade')q.bladeFace=face;
    if(finishing){
      action='blade';
      pose={...pose,attack:true,animationActive:true,moveSlot:'arsenal_blade'};
    }
    if(action==='shoot'||action==='blade'){
      const melee=action==='blade',cut=(finishing||p.bladeModeT>0)&&slash;
      const n=arsenal&&Number.isFinite(shot)?shot:age;
      if(cut){
        // Each timed cut has its own authored thrust, then its raised guard.
        const k=(.45-cut.life)*60;
        const rate=view.actions.blade?.fps;
        if(!rate)return;
        pose={...pose,actionTime:(k<=5?1:2)/rate};
        angle=(p.bladeCuts%2?1:-1)*(6*pulse(k,-1,2.4,6)-2*pulse(k,4,7,12))+
          (finishing?0:1.9*Math.sin(n*.13)*ease((k-9)/4));
        wrist=angle*1.35;
      }else if(!arsenal&&p.bladeModeT>0){
        angle=-4*pulse(n,-1,6,15)+1.9*Math.sin(n*.13);
      }else if(melee){
        // The real hit resolver flips attackHit inside the .28 s command.
        // Show the extension on that tick, even if a paint was skipped.
        if(!arsenal&&p.attackT>0&&view.actions.blade?.fps){
          const index=!p.attackHit?0:p.attackT>.08?1:2;
          pose={...pose,actionTime:index/view.actions.blade.fps};
        }
        angle=-4.5*pulse(n,0,4,7)+5.5*pulse(n,arsenal?6:5,arsenal?9:8,14)-2*pulse(n,12,14,17);
        wrist=angle*1.7;
      }else{
        const heavy=p.cd>18;
        angle=-(heavy?6:4.3)*pulse(n,0,2.4,9)+2*pulse(n,5,10,17);
        wrist=-(heavy?7:4)*pulse(n,0,3,11)+2.5*pulse(n,8,12,17);
      }
    }else{
      angle=motion(s,p,action,t,age,q,period,view.actions.walk?.fps||8);
      if(action==='walk'||action==='idle'){
        neck=necks[id];
        nod=action==='walk'?-angle*.68:t-q.ration<30?angle*.85:-angle*.52;
      }else if(action==='reload'||action==='recover'||action==='deploy'){
        // On these left-facing cells the loose knot crosses the collar.
        // Leave the entire scarf on its original shoulder.
        if(face===1||id!=='core__snake_mg2'&&id!=='core__snake_acid')neck=gearNecks[id];
        nod=angle*1.16;
      }
    }
    angle*=weight;
    if(!Number.isFinite(angle)||!Number.isFinite(wrist))return;
    const {frame,index}=L.selectFrame(view,pose);
    let joint=null;
    if(action==='shoot'||action==='blade'){
      if(action==='shoot'){cy=id==='core__snake_pw'&&index===2?32:47;cx=index===1?41:46;}
      else if(index===1){cx=35;cy=52;}
      else if(index===2){cx=50;cy=49;}
      joint=tips[id]?.[index];
      if(id==='core__raiden'&&face<0&&index===0)cy=52;
    }else if(action==='hit'){cx=48;cy=id==='core__raiden'?34:41;}
    else if(action==='parry'||action==='guard'){cx=48;cy=id==='core__snake_pw'?34:47;}
    else if(action==='jump'&&['core__snake_mpo','core__snake_pw','core__venom','core__old_snake','core__snake_acid'].includes(id))cy=33;
    else if(action==='crouch'||action==='recover'||action==='reload'&&['mgr_r00_standard','archive__snake_tts','core__snake_acid2'].includes(id))cy=30;
    if(!angle&&(!wrist||!joint))return;
    const [, ,sw,sh]=frame.rect,factor=scale*entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||sh);
    const w=sw*factor,h=sh*factor;
    const reflect=face!==entry.facing&&(!opposite||frame.reflected);
    const X=u=>x+w*(face*u*.01+(reflect?frame.pivot[0]:face===1?-frame.pivot[0]:1-frame.pivot[0]));
    const Y=v=>y+h*(v*.01-frame.pivot[1]);
    const hip=X(cx),seam=Y(cy),span=2*(w+h);
    const draw=()=>L.draw(c,fighter,x,y,face,scale,pose);
    const mask=(a,b,width,height)=>{
      c.beginPath();c.rect(a,b,width,height);c.clip();c.beginPath();
    };
    const turn=(u,v,degrees)=>{
      c.translate(u,v);c.rotate(degrees*face*unit);c.translate(-u,-v);
    };
    // Two rigid crops meet in actor space. A narrow overlap closes their
    // antialiased edge even under the small independent AC!D camera.
    c.save();
    try{
      mask(x-span,seam-.55,2*span,span);
      if(!draw())return false;
    }finally{c.restore();}
    c.save();
    try{
      mask(x-span,seam-span,2*span,span+.55);
      turn(hip,seam,angle);
      if(neck&&nod){
        const chin=Y(neck[1]);
        c.save();
        try{
          mask(x-span,chin-.55,2*span,span);
          if(!draw())return false;
        }finally{c.restore();}
        mask(x-span,chin-span,2*span,span+.55);
        turn(X(neck[0]),chin,nod);
        return draw();
      }
      if(!joint||!wrist)return draw();
      const hand=X(joint[0]),grip=Y(joint[1]);
      c.save();
      try{
        mask(hand-(face===1?span:.55),y-span,span+.55,2*span);
        if(!draw())return false;
      }finally{c.restore();}
      mask(hand-(face===1 ? .55 : span),y-span,span+.55,2*span);
      turn(hand,grip,wrist);
      return draw();
    }finally{c.restore();}
  }

  // Convert from native sheet coordinates inside the existing rigid part.
  // Never clear the stage underneath or paint a second copy of a silhouette.
  function surface(c,p,image,r,dy=0){
    const scale=p.imageScale;
    c.drawImage(image,...r,-p.pivot[0]*scale,(dy-p.pivot[1])*scale,r[2]*scale,r[3]*scale);
  }
  function socket(p,r,x,y){
    return [(x-r[0]-p.pivot[0])*p.imageScale,(y-r[1]-p.pivot[1])*p.imageScale];
  }
  function outline(c,p,r,path){
    const first=path[0];
    c.moveTo(...socket(p,r,...first));
    for(let i=1;i<path.length;i++)c.lineTo(...socket(p,r,...path[i]));
    c.closePath();
  }
  // Opposite cooling vanes run in their original guides. Only opaque
  // material inside each grille travels, leaving the rim and chassis fixed.
  const vents=[
    [[55,169],[70,163],[95,170],[94,172],[66,189],[53,189]],
    [[283,204],[329,194],[353,203],[351,220],[287,231],[287,219],[282,212]]
  ];
  const slats=[
    [[170,223],[209,223],[209,285],[170,285]],
    [[259,223],[312,223],[312,279],[259,279]]
  ];
  function cooling(c,p,image,r,masks,travel){
    for(let i=0;i<masks.length;i++){
      const path=masks[i];
      c.save();
      try{
        c.beginPath();
        outline(c,p,r,path);c.clip();c.beginPath();
        surface(c,p,image,r,travel[i]);
      }finally{c.restore();}
    }
  }
  // The roof sight and its short tube pivot on the same trunnion. A
  // narrow lip stays over the seat. The railgun remains on its own axis.
  const sightBase=[[550,72],[640,72],[640,90],[591,90],[591,102],[550,102]];
  const sight=[[550,72],[640,72],[640,95],[594,95],[594,102],[550,102]];
  function lookout(angle){
    return function(c,id,p,image,r){
      if(id!=='turret'||!c.rect||!c.clip||!c.lineTo)return;
      const scale=p.imageScale,[u,v]=socket(p,r,615,94);
      c.save();
      try{
        c.beginPath();
        c.rect(-p.pivot[0]*scale,-p.pivot[1]*scale,r[2]*scale,r[3]*scale);
        outline(c,p,r,sightBase);
        c.clip('evenodd');c.beginPath();
        surface(c,p,image,r);
      }finally{c.restore();}
      c.translate(u,v);c.rotate(angle*unit);c.translate(-u,-v);
      c.beginPath();outline(c,p,r,sight);c.clip();c.beginPath();
      surface(c,p,image,r);
      return true;
    };
  }
  function receive(angle){
    return function(c,id,p,image,r){
      if(id!=='radome')return;
      // The sensor's own lock point stays at the center of the turn.
      const [x,y]=socket(p,r,1110,780);
      c.translate(x,y);c.rotate(angle*unit);c.translate(-x,-y);
      surface(c,p,image,r);
      return true;
    };
  }
  function coolingCycle(t,free,offset,period,travel){
    const phase=(t+offset)%period;
    return free*travel*pulse(phase,0,period*.43,period);
  }
  // Leave the active firing poses unchanged. Stomps and sweeps have no
  // separate recovery, so release over the final ticks of the planted hold.
  function standby(event){
    if(!event)return 1;
    const end=event.warn+event.active+(event.recovery||0);
    return 1-ease(Math.min(event.age,end-event.age)/11);
  }

  // The bevel, tyre and teeth are part of the track silhouette. Only the
  // round hubs inside it turn. Both tracks come from the supplied MG1 plate.
  const rollers=[[161,627,39],[289,675,22],[358,675,22],[425,675,22],[489,675,22],[489,612,27]];
  function suspension(travel,hp,vent){
    return function(c,id,p,image,r){
      if(id==='hull'&&vent&&c.lineTo){
        surface(c,p,image,r);
        cooling(c,p,image,r,slats,vent);
        return true;
      }
      const far=id==='far_track';
      if(!travel||!far&&id!=='near_track'||hp[far?1:0]===0||!c.arc)return;
      surface(c,p,image,r);
      const scale=p.imageScale;
      for(const [x,y,radius] of rollers){
        const center=far?1253-x:x;
        const u=(center-r[0]-p.pivot[0])*scale,v=(y-r[1]-p.pivot[1])*scale;
        c.save();
        try{
          c.translate(u,v);c.beginPath();c.arc(0,0,radius*scale,0,Math.PI*2);c.clip();c.beginPath();
          c.rotate(travel/radius);
          c.drawImage(image,...r,(r[0]-center)*scale,(r[1]-y)*scale,r[2]*scale,r[3]*scale);
        }finally{c.restore();}
      }
      return true;
    };
  }
  function cycle(s,pose){
    let event=pose.motionEvent||s.machineEvents?.[0];
    const h=s.hazards?.[0];
    // AC!D zone and ground hazards have their own clocks and no bore.
    if(!event&&h&&Number.isFinite(h.t)){
      const times={zones:[.9,.55],sweep:[.7,.5],plasma:[.85,.55],wave:[.75,.65]}[s.attackKind];
      if(times)event={kind:s.attackKind,age:(times[0]-h.t)*60,warn:times[0]*60,active:times[1]*60};
    }
    if(!event)return {brace:0,jolt:0};
    const {age,warn,active,kind}=event;
    // Some ground attacks vanish at the end of contact. Ease off before
    // this cut. Ranged attacks keep their independently timed recovery.
    const end=warn+active+(event.recovery||0);
    const brace=pulse(age,0,Math.max(3,warn*.93),end);
    const jolt=pulse(age,warn-1,warn+2,Math.min(end,warn+12));
    return {brace,jolt,kind};
  }
  function machine(id,pose,s){
    if(!s||!pose||pose.reducedMotion||pose.defeated||s.won||s.body===0||reduced())return pose;
    const t=pose.frame||0,scan=Math.sin(t*.034),swell=Math.sin(t*.023);
    const {brace:b,jolt:k,kind}=cycle(s,pose);
    const free=standby(pose.motionEvent||s.machineEvents?.[0]);
    const joints={};
    function hinge(name,rotation){
      const original=pose.support?.joints?.[name];
      if(rotation)joints[name]={...original,rotation:(original?.rotation||0)+rotation};
    }
    // Only independent source parts enter this pass. It runs after solving
    // supports and sights and is never called by target or muzzle queries.
    switch(id){
      case 'tx55_mg1_msx1987':
        // Planted sabotage chassis, free viewfinder and apron plates.
        hinge('sight',3.3*scan-5*b+1.5*k);
        if(kind==='stomp'){hinge('near_tasset',-4*b+1.6*k);hinge('far_tasset',2*b);}
        break;
      case 'mgd_mg2_msx2':hinge('sensor_top',3.4*swell-3.6*b+.8*k);break;
      case 'ray_mgs2_arsenal':
        hinge('nearWing',1.25*swell+1.9*b);hinge('farWing',-1.1*swell-1.5*b);break;
      case 'shagohod_mgs3_ps2_2004':
        hinge('roof_sensor',4*scan+4*b-2*k);
        if(kind==='stomp'){hinge('near_exhaust',-1.6*b+1.3*k);hinge('far_exhaust',-1.3*b+k);}
        break;
      case 'raxa_mpo_psp2006':{
        const spread=.58*swell+(kind==='volley'?3:1.75)*b-.72*k;
        hinge('left_silo',-spread);hinge('right_silo',spread);break;
      }
      case 'icbmg_mpo_psp2006':{
        // Synchronous nozzle gimbals. The cage, rings and axial body remain rigid.
        const tilt=1.65*scan+(kind==='beam'?-2.8:2.8)*b-1.8*k;
        for(const side of ['left','center','right'])hinge(side+'_exhaust_bell',tilt);
        break;
      }
      case 'pupa_pw_psp2010':hinge('deck_sensor',3.8*scan-4*b);break;
      case 'peacewalker_pw_psp2010':
        hinge('launcher_backpack',.45*swell+(kind==='volley'?2.8:1.5)*b-.8*k);break;
      case 'zeke_pw_psp2010':
        // Jet nozzles vector under load. The rail cradle and the yellow
        // power unit keep their solved emission and lock positions.
        hinge('jet_nozzles',1.8*scan+(kind==='volley'?3.4:1.4)*b-1.2*k);
        hinge('near_shoulder_hinge',-3.5*b+1.6*k);
        break;
      case 'cocoon_pw_psp2010':{
        // Compensate both boom links to keep the end level under travel.
        const tilt=free*(3.6*swell-.7*scan);
        hinge('gantry_upper',.4*tilt);hinge('gantry_fore',.25*tilt);
        hinge('gantry_barrel',-.65*tilt);
        // Independent deck sights keep watch while the main barrel is held.
        hinge('near_deck_turret1_barrel',free*(4.4*scan-1.6*swell));
        hinge('near_deck_turret2_barrel',free*(-3.6*swell+1.4*scan));
        hinge('far_deck_turret_barrel',free*3.1*scan);
        break;
      }
      case 'battle_gear_mgsv2015':
        return free?{...pose,paintPiece:lookout(free*(4.8*scan+1.6*swell))}:pose;
      case 'rex_tts_gc_2004':
        return free&&s.hp?.[0]!==0&&!pose.flags?.radomeDestroyed
          ?{...pose,paintPiece:receive(free*(4.5*swell+1.4*scan))}:pose;
      case 'excelsus_mgr2013':{
        if(!free)return pose;
        const pressure=[coolingCycle(t,free,4,153,5),coolingCycle(t,free,0,145,7)];
        return {...pose,paintPiece(c,id,p,image,r){
          if(id!=='hull'||!c.lineTo)return;
          surface(c,p,image,r);
          cooling(c,p,image,r,vents,pressure);
          return true;
        }};
      }
      case 'gander_ghost_gbc2000':
        hinge('near_front_turret',free*2.9*scan);
        hinge('far_front_turret',-free*2.6*swell);
        // The two pods pivot under the weight of the landing.
        if(kind==='stomp'){
          const damp=3.1*b-4*k;
          hinge('near_pod',damp);hinge('far_pod',-damp);
        }
        break;
      case 'arsenal_gear_mgs2_ps2_2001':
        // Outer shoulder plates open as the broadside charges.
        if(kind==='beam'){
          const spread=1.6*b-.9*k;
          hinge('near_shoulder',-spread);hinge('far_shoulder',spread);
        }
        break;
      case 'ray_unmanned_mgr2013':{
        const spread=1.45*swell+(kind==='volley'?3.5:1.7)*b-1.4*k;
        hinge('near_wing',spread);hinge('far_wing',-spread);break;
      }
      case 'kodoque_acid_psp2004':{
        const guard=1.2*swell+(kind==='sweep'?6:4.2)*b-2*k;
        hinge('near_shield',guard);hinge('far_shield',-guard);break;
      }
      case 'chaioth_acid2_psp2005':
        hinge('far_forearm_gripper',2.2*scan+(kind==='plasma'?-5:4)*b-2.2*k);break;
      case 'outer_haven_mgs4_ps3_2008':{
        const pitch=1.6*swell+(kind==='beam'?2.7:-2.7)*b-1.6*k;
        hinge('near_hydroplane_elevator_native',pitch);
        hinge('far_hydroplane_elevator_native',pitch*.8);break;
      }
      case 'gekko_mgs4_ps3_2008':hinge('optic',3*scan-4*b);break;
      case 'm1_mgs1_ps1_1998':
        // The cannon retains its original recoil and firing line.
        hinge('machine_gun',2.4*scan+(kind==='stomp'?4*b-1.3*k:0));break;
      case 'bulldozer_mg1_msx1987':{
        const travel=-(kind==='sweep'?85:54)*b+9*k;
        const vent=free&&[coolingCycle(t,free,0,128,4),coolingCycle(t,free,9,142,4)];
        return travel||vent?{...pose,paintPiece:suspension(travel,s.hp,vent)}:pose;
      }
      case 'peacewalker_biped_pw_psp2010':hinge('sensor_sphere',3.7*swell+3*b);break;
      default:return pose;
    }
    if(!Object.keys(joints).length)return pose;
    return {...pose,support:{...pose.support,id,joints:{...pose.support?.joints,...joints}}};
  }

  root.CQC_ARSENAL_GESTES=Object.freeze({pilot,machine,finishFace});
})(globalThis);
