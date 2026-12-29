/* Preparation and weight transfer for Core's own command clock. */
(function(root){
  'use strict';
  function same(a,b){
    return a===b||a.file===b.file&&a.rect?.every((v,i)=>v===b.rect?.[i]);
  }
  function offset(entry,actions,frame){
    const sign=actions===entry.oppositeActions&&frame.reflected?-1:1;
    return sign*(.5-frame.pivot[0])*frame.rect[2]/
      (entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||frame.rect[3]);
  }
  // These actors carry their firearm at rest and holster it in guard.
  // The weight transfer still carries the weapon on the firing side.
  const armed=new Set(['shotmaker','machinegun_kid','skull_mist','skull_sniper']);
  const carryLow=new Set(['johnny_mgs4','meryl_mgs4']);
  const otherFoot=new Set(['campbell_mpo','teliko','leone','bigboss_mg1','amanda_pw','raikov_mgs3']);
  const stationary=new Set(['cunningham','raging_raven','fatman','fortune','raven']);
  // These sheets rest with the fists or the weapon up. Taking a long
  // stride after the blow would drop the hands and raise them again.
  const raised=new Set(['meryl_mgs1','boss','solid','snake','raiden_mgs2','raiden_mgs4','viper','wolf']);
  const kneeling=new Set(['pyroVent','nanoRepair','nanoHarden','charge','armCharge','legacyCharge','focus','ripper']);

  // Keep the registered face, pivot, crop and scale. Never borrow an
  // attack from another slot, or expose a second name for the same cell.
  function stance(entry,actions,clip,name,phase,index,original){
    const from=actions[name],idle=actions.idle;
    if(!from?.frames?.length||!idle?.frames?.length||
       entry.actionMap?.[name]&&entry.actionMap[name]!==name)return;
    const mapped=entry.phaseMap?.[name]?.[phase];
    if(mapped?.length>1)return;
    const i=mapped?.[0]??Math.min(index,from.frames.length-1);
    const frame=from.frames[i],rest=idle.frames[0];
    if(!frame?.rect||!frame.pivot||!rest?.rect||!rest.pivot||
       i>0&&!(from.fps>0)&&!mapped||clip.frames.some(f=>same(frame,f))||
       idle.frames.some(f=>same(frame,f)))return;
    // Some original drawings are anchored under only one shoe. A
    // large change of crop centre would skate between neutral poses.
    const edge=phase==='startup'?clip.frames[0]:clip.frames.at(-1);
    if(!edge?.rect||!edge.pivot)return;
    const x=offset(entry,actions,frame),a=offset(entry,actions,rest),b=offset(entry,actions,edge);
    // A long whip or a lowered rifle changes the crop around a
    // centred torso. The extra allowance follows those two sheets only.
    const extra=original&&(entry.uid==='core__mistral'||
      entry.uid==='core__jonathan_mpo'&&name==='crouch');
    const reach=extra ? .19 : .115;
    // A hand on the ground anchors two low drawings very far off
    // centre. On those exact sheets the standing step reduces the
    // jump back to neutral without re-centring either source.
    const bridge=original&&(entry.uid==='core__ed_mgs4'&&name==='walk'&&
      (clip===actions.crouch||clip===actions.reload)||
      entry.uid==='core__bigboss_sr'&&name==='guard'&&clip===actions.deploy);
    if(Math.abs(x-a)>(bridge ? .225 : .195)||Math.max(Math.abs(x-a),Math.abs(x-b))>
       Math.max(reach,Math.abs(a-b)+(bridge ? .08 : .034)))return;
    return {frame,name,time:i&&!mapped?(i+.25)/from.fps:0};
  }

  function bare(f){
    return f.id==='snake_mg2'&&f.zgLoadout==='fists'&&
      (f.attack.name==='zgBareHook'||f.attack.name==='zgBareGuard');
  }

  // Three commands from secondary loadouts have no normal slot. Give the existing
  // attack drawing its own clock again, keeping the live contact intact.
  function secondary(f,p,entry,live,actions){
    const command=f.attack.name;
    const pistol=f.id==='raiden_mgs2'&&f.stance==='gun'&&command==='reload'&&live.utility==='reload';
    const fists=bare(f);
    if(!pistol&&!fists||live.projectile||live.telegraph||entry.actionMap?.attack||
       !actions?.attack?.frames?.length)return p;
    const {startup,active,recovery}=live;
    const kind=pistol?'reload':command==='zgBareGuard'?'parry':'melee';
    const m={startup,active,recovery,kind,tag:'strike',lowProfile:false};
    // The usual guard on the MG2 sheet is a gun at eye level. Retract
    // through the actual bare-knuckle stance, then lower the hands to the
    // hip as in this sheet's idle. The full active interval stays untouched.
    const map=entry.phaseMap?.attack;
    if(fists&&p.attackPhase==='recovery'&&recovery>10&&map?.startup?.length===1&&map.startup[0]===0&&
       map.recovery?.length===1&&map.recovery[0]===2&&actions.walk?.frames?.[0]&&
       actions.guard?.frames?.[0]&&actions.attack.frames[2]&&same(actions.attack.frames[2],actions.guard.frames[0])){
      const age=f.attack.t-startup-active,reach=recovery+1-4;
      if(age>=reach)return {...p,moveSlot:'walk',attack:false,walk:true,actionTime:0,versusMove:m};
      // Wind-up and impact have different source pivots. On the way
      // back, keep the planted heel of impact while the lead foot lifts.
      const lifted=actions.attack.frames[0],height=entry.sourceFrameHeights?.[lifted.file];
      const coreHeelX=height===322&&lifted.pivot?.[0]===.099567?-74/322:
        height===298&&lifted.pivot?.[0]===.911628?95/298:0;
      return {...p,moveSlot:'attack',coreHeelX,attackPhase:'startup',phaseProgress:(reach-1-age)/reach,
        versusMove:{...m,startup:reach}};
    }
    // These are the hand at the belt and the closed hands of the
    // pistol sheet. The firing drawings never enter a reload.
    if(pistol&&p.attackPhase==='recovery'&&actions.shoot?.frames?.[3]&&
       actions.recover?.frames?.[1]&&entry.actionMap?.special==='shoot'&&
       entry.actionMap.utility==='recover'&&entry.phaseMap?.shoot?.recovery?.length===1&&
       entry.phaseMap.shoot.recovery[0]===3&&entry.phaseMap.recover?.recovery?.[0]===1){
      const age=f.attack.t-startup-active,belt=Math.ceil(.14*recovery),close=Math.ceil(.62*recovery);
      if(age>=belt){
        // Finish the reach before recoiling the hands to the chest.
        const lifted=age>=close,from=lifted?close:belt;
        const span=lifted?recovery-close+1:close-belt;
        return {...p,moveSlot:lifted?'utility':'special',phaseProgress:(age-from)/span,
          versusMove:{...m,recovery:span}};
      }
    }
    return {...p,moveSlot:'attack',versusMove:m};
  }

  // On the rear knife salvo the guardian's whole guard is a single
  // rig. Preload the hips and counterturn the tail before the lock.
  function knife(f,p,m,live,t,prep){
    if(f.attack.name!=='lg_blade_wolf_Back'||p.moveSlot!=='specialBack'||p.crouch||
       m.kind!=='projectile'||m.tag!=='knife'||live.projectile?.kind!=='knife'||
       !root.CQC_PASS35_BLADEWOLF_ARTICULATION)return p;
    const {startup,active,recovery}=live,{count=1,interval=1}=live.projectile;
    const free=startup+Math.max(active,(count-1)*interval+1)+2;
    const age=prep?t-1:t-free,span=prep?startup-3:startup+active+recovery-free+1;
    if(age<0||age>=span||span<4)return p;
    const u=(Math.floor(age/2)+1)/(Math.ceil(span/2)+(prep?1:0));
    const s=u*u*(3-2*u),pressure=Math.sin(Math.PI*u)**2;
    const level=prep?s:1-s,face=f.facing===-1?-1:1;
    const sway=face*(prep?4.8:-3.7)*pressure;
    const coreKnifeLoad={bodyY:5*level+(prep?5.25:2.2)*pressure,
      headAngle:face*(-1.5*level+(prep?-1.9:1.2)*pressure),
      tail_rootAngle:sway,tail_upperAngle:-1.2*sway,tail_gripperAngle:.38*sway};
    return {...p,coreKnifeLoad};
  }

  // A single painted cell can cover up to 108 ticks of servicing.
  // After the trigger, lower the hands to the gear and lift them back
  // with the native joints, without introducing a second trigger.
  const sustained=new Set(['reload','legacyCharge','nanoRepair','acRation','photosynthesis',
    'pyroVent','outerRefuel','refuel','zgRecover','breath']);
  function pressure(f,p,entry,actions,live,t){
    const action=entry.actionMap?.[p.moveSlot],clip=actions?.[action];
    if(f.id==='cunningham'||p.versusAttack||live.damage!==0||live.projectile||live.telegraph||
       !sustained.has(live.utility)||live.startup!==1||live.active!==1||live.recovery<60||
       !['reload','recover','guard','optic','parry','deploy'].includes(action)||!clip?.frames?.length)return p;
    // Some raised guards have a separate active drawing between
    // two identical resting cells. Never expose that drawing here.
    if(clip.frames.length!==1){
      const map=entry.phaseMap?.[action];
      if(map?.startup?.length!==1||map.recovery?.length!==1||map.startup[0]!==map.recovery[0])return p;
    }
    const age=t-4,span=live.recovery-1,startup=Math.round(span*.45),recovery=span-startup;
    const load=age<startup;
    return {...p,attackPhase:load?'startup':'recovery',
      phaseProgress:load?age/startup:(age-startup)/recovery,
      versusMove:{...p.versusMove,startup,recovery}};
  }

  // Twelve original Back commands use the walking clip while
  // servicing gear. After the real one-tick trigger, time the outfit's
  // reserve drawings over the remaining visual interval. The command
  // and its phase from poseFor remain available to every game observer.
  function service(f,p,entry,actions,live,t){
    if(f.attack.name!==f.backSpecial||live.startup!==1||live.active!==1||live.recovery<36||
       live.damage!==0||live.projectile||live.telegraph||p.versusAttack||
       !['reload','acReplan','cloak','coolant'].includes(live.utility))return;
    const reserve=entry.actionMap?.utility;
    const walking=p.moveSlot==='specialBack'&&entry.actionMap?.specialBack==='walk'&&reserve==='recover';
    const held=p.moveSlot==='utility'&&carryLow.has(f.id)&&reserve==='reload';
    const clip=actions?.[reserve];
    if(!walking&&!held||!clip?.frames?.length||held&&clip.frames.length!==1)return;
    const phases=entry.phaseMap?.[reserve];
    if(clip.frames.length>1&&(!phases?.startup||!phases.active||!phases.recovery))return;
    const age=t-4,span=live.recovery-1;
    const startup=Math.round(span*.4),active=Math.min(phases?.active?.length>1?12:14,Math.round(span*.2));
    const recovery=span-startup-active;
    const attackPhase=age<startup?'startup':age<startup+active?'active':'recovery';
    const local=age-(age<startup?0:age<startup+active?startup:startup+active);
    const versusMove={...p.versusMove,startup,active,recovery};
    const phaseProgress=local/versusMove[attackPhase];
    // On these two left sheets the lead foot of the step and that of
    // the reserve drawing are a full stride apart. Set down the free foot.
    if(walking&&f.facing===-1){
      if(f.id==='raging_raven'&&attackPhase==='startup'&&age<6&&actions.crouch?.frames?.[0])
        return {...p,moveSlot:'crouch',attack:false,crouch:true,actionTime:0,attackPhase,phaseProgress,versusMove};
      const cell=clip.frames[0];
      if(f.id==='snake_acid2'&&live.utility==='acReplan'&&clip.frames.length===1&&
         cell.file==='assets/combat-sprites-pass18/core__snake_acid2/left-v1.png'&&
         entry.sourceFrameHeights?.[cell.file]===326&&cell.pivot?.[0]===.911504&&
         entry.actionMap.light==='punch'&&entry.phaseMap?.punch?.startup?.[0]===0&&
         actions.punch?.frames?.[0]&&actions.shoot?.frames?.[0]&&same(actions.punch.frames[0],actions.shoot.frames[0])){
        // The shared reach keeps the rear heel of the step, then the
        // radio stance meets that of idle. Distances from each pivot
        // were measured on each sole relative to a standing height of 326 px.
        const reach=age<4,coreHeelX=(reach?40.5:76)/326;
        return {...p,moveSlot:reach?'light':'utility',coreHeelX,attackPhase,phaseProgress,versusMove};
      }
    }
    // Meryl and Johnny keep the gun low for the entire reload. A
    // return through either neutral guard would remove it from the hand.
    if(walking&&age>=span-4){
      const close=armed.has(f.id)||f.id==='eva_mgs3'||f.id==='quiet'?'walk':'guard';
      const step=stance(entry,actions,clip,close,'recovery',0,true);
      if(step)return {...p,attack:false,moveSlot:close,walk:close==='walk',
        guard:close==='guard',actionTime:step.time,attackPhase,phaseProgress,versusMove};
    }
    return {...p,moveSlot:'utility',attackPhase,phaseProgress,versusMove};
  }

  function pose(f,p,state,hooks,owner,move){
    const m=p.versusMove,phase=p.attackPhase,command=f.attack,options=hooks?.renderOptions;
    if(!p.cadenceCore||!command||!p.animationActive||!p.attack||
       phase!=='startup'&&phase!=='recovery'||!options||options.preview||
       options.reducedMotion||options.motion===false||p.motion===false||p.reducedMotion||
       state?.phase!=='fight'||state.boss||state.grapple||state.finale?.transition>0||
       f.hitstun||f.blockstun||f.knockdown||p.ko||p.hit||p.getup||p.walk||p.jump||
       f.y>0||command.name==='airLight'||command.name==='airHeavy')return p;
    const prep=phase==='startup',t=command.t;
    const original=!f.costume||f.costume==='original',wolf=original&&f.id==='blade_wolf';
    const alias=original&&!p.moveSlot&&!m;
    if(!Number.isInteger(t)||t<1||!original&&!owner||!alias&&(!m||!p.moveSlot))return p;
    const remaining=m&&m.startup+m.active+m.recovery-t;
    const restock=original&&!prep&&m?.startup===1&&m.active===1&&
      (m.kind==='reload'||m.kind==='recover');
    if(!alias&&!wolf&&!restock&&(remaining<0||(prep?t>4||t>=m.startup-2:remaining>=8)))return p;

    // poseFor can stretch the three drawings of a one-tick service.
    // Always use the actual move to protect the release and the sight.
    const live=move||hooks.getMove?.(f,command.name);
    const settle=alias&&!prep&&bare(f)?0:2;
    if(!live||t>live.startup+live.active+live.recovery||
       t>=live.startup-2&&t<live.startup+live.active+settle||prep&&live.telegraph)return p;
    const sprites=root.CQC_COMBAT_SPRITES;
    if(!sprites?.actionName||!root.CQC_CADENCE||sprites.strideEnabled?.()===false)return p;
    if(wolf)return m?knife(f,p,m,live,t,prep):p;
    const uid='core__'+f.id,entry=owner||sprites.getPlayableEntry?.(uid);
    if(entry?.uid!==uid)return p;
    const actions=(f.facing===-1?-1:1)!==entry.facing&&entry.oppositeActions||entry.actions;
    if(alias)return secondary(f,p,entry,live,actions);
    if(restock){
      const ready=service(f,p,entry,actions,live,t);
      if(ready)return ready;
      p=pressure(f,p,entry,actions,live,t);
      if(remaining>=8)return p;
    }
    let available=m.recovery;
    if(!prep){
      const shot=live.projectile;
      if(shot)available=Math.min(available,t+remaining-
        (live.startup+((shot.count||1)-1)*(shot.interval||1)+2));
      const click=live.utility==='cylinder'?14:live.utility==='outerShells'?22:0;
      if(click)available=Math.min(available,(t+remaining)%click);
      if(available<2||remaining>=available)return p;
    }
    const action=sprites.actionName(p,entry),clip=actions?.[action];
    if(!clip?.frames?.length)return p;
    const phases=entry.phaseMap?.[action];
    if(clip.frames.length>1&&!phases?.[phase]?.length&&
       (prep||!clip.loop||!(clip.fps>0)||m.recovery-8<Math.ceil(60*clip.frames.length/clip.fps)))return p;

    // Leave at least two ticks of each outer source drawing. At most
    // four ticks load the legs, even for an unusually long preparation.
    const first=Math.ceil(live.startup/(phases?.startup?.length||1));
    const lead=live.telegraph?0:Math.min(4,first-3,Math.round((live.startup-1)*.39));
    const early=lead>=2;
    const last=Math.floor(m.recovery/(phases?.recovery?.length||1))+1;
    const pair=!early&&clip.frames.length===1&&m.recovery>=18;
    const unit=Math.min(4,Math.round((m.recovery+1)*.24));
    const tail=Math.min(pair?unit*2:unit,last-2,available);
    if(prep?!early||t>lead:tail<2||remaining>=tail)return p;

    const gun=original&&(m.kind==='projectile'||m.kind==='reload');
    const stanceFor=(name,index=0)=>stance(entry,actions,clip,name,phase,index,original);
    const carry=gun&&action==='shoot'&&carryLow.has(f.id),rifle=gun&&armed.has(f.id);
    // The magazine check on these two sheets is also the only
    // standing low-ready stance between the shoulder and the hip.
    if(carry&&entry.actionMap?.utility==='reload'&&actions.reload?.frames.length===1&&
       stanceFor('reload'))return {...p,moveSlot:'utility'};
    if(gun&&f.id==='mistral'&&m.tag==='dwarf'&&entry.actionMap?.utility==='recover'&&
       actions.recover?.frames.length===1&&stanceFor('recover'))return {...p,moveSlot:'utility'};
    const sling=gun&&f.id==='jonathan_mpo';
    const brace=!carry&&!sling&&!rifle&&!(original&&(f.id==='sundowner'&&m.kind!=='parry'||
      f.id==='raiden'&&m.kind!=='melee'));
    const low=live.utility==='ghostRoll'||live.lowProfile||m.kind==='mobility';
    const dip=original&&pair&&(kneeling.has(live.utility)||m.kind==='reload'&&rifle);
    const crouchedThrow=original&&f.id==='nick_sr'&&action==='deploy';
    const hover=original&&f.id==='screaming_mantis',up=original&&raised.has(f.id);
    const guardIndex=!prep&&up?(actions.guard?.frames?.length||1)-1:0;
    const level=gun&&f.id==='raven'&&f.facing===-1;
    const stepIn=original&&f.id==='bigboss_sr'&&f.facing===1&&action==='deploy';
    const hold=hover||rifle||stepIn?stanceFor('walk',1):level?stanceFor('walk'):brace&&stanceFor('guard',guardIndex);
    const sink=(low||dip||sling||crouchedThrow||original&&live.projectile?.kind==='flamePatch')&&stanceFor('crouch');
    // Keep an archived costume's own reviewed lead foot on shared
    // unarmed commands when that foot belongs to this outfit.
    const basic=!original&&entry.archiveActionFrame&&m.kind==='melee'&&
      ['light','heavy','low','throw'].includes(p.moveSlot)&&entry.versusBeats?.[p.moveSlot]?.[phase];
    const authored=(basic==='walk'||basic==='guard'||basic==='crouch'&&low)&&stanceFor(basic);
    let pick;
    if(prep)pick=authored||sink||hold;
    else{
      // One weight-bearing cell, never a running walk cycle. A long
      // tool change may have no startup, so the hands lower first.
      const foot=original&&otherFoot.has(f.id)?1:0;
      const plant=hover?stanceFor('walk',2):!carry&&!sling&&!(original&&stationary.has(f.id))&&
        (stanceFor('walk',foot)||(actions.walk?.frames?.length===2&&stanceFor('walk',1-foot)));
      const close=authored||crouchedThrow&&sink||(low||up)&&hold||plant||hold||sink;
      if(pair&&remaining>=unit){
        const lift=sink||hold;
        if(tail-unit<2||!close||!lift||same(lift.frame,close.frame))return p;
        pick=lift;
      }else pick=close;
    }
    if(!pick)return p;
    // Keep Core's attack phase and articulation. The original pose is
    // still used by the weapon observer, step sounds and actor clock.
    return {...p,attack:false,moveSlot:pick.name,walk:pick.name==='walk',
      guard:pick.name==='guard',crouch:pick.name==='crouch',actionTime:pick.time};
  }
  root.CQC_INTERVALLES_CORE={pose};
})(globalThis);
