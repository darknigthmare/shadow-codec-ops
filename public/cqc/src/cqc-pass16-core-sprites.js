/* Core uses every reviewed native Core entry through the decoded sprite loader. */
(function(root,factory){
  'use strict';
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.CQC_PASS16_CORE_SPRITES=api;
})(globalThis,function(root){
  'use strict';
  const portraits=new WeakMap();
  let serial=0,pending=null,dialog=null,focusBefore=null;
  const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
  const clamp=value=>Math.max(0,Math.min(1,value));
  const loader=()=>root.CQC_COMBAT_SPRITES;
  function uidFor(id){
    const uid='core__'+id;
    return loader()?.has(uid)===true?uid:null;
  }
  function metadata(uid){return root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[uid]||null;}
  function imported(id,hooks){return hooks?.manualImported?.(id)===true;}
  function eligible(id,hooks){return !imported(id,hooks)&&uidFor(id);}
  function ready(uid,options={}){return loader()?.has(uid)===true&&loader()?.status(uid,options)?.ready===true;}
  function slotFor(f,move){
    const name=f.attack?.name;
    if(name===f.special)return 'special';
    if(name===f.secondary)return 'specialDown';
    if(name===f.backSpecial)return 'specialBack';
    if(name===f.forwardSpecial)return 'specialForward';
    if(name==='super')return 'super';
    if(['throw','cqcLock'].includes(name)||move?.level==='throw')return 'throw';
    if(['sweep','low'].includes(name)||move?.level==='low')return 'low';
    if(['light','airLight'].includes(name))return 'light';
    if(['medium','heavy','airHeavy','launcher','rush'].includes(name))return 'heavy';
    return null;
  }
  function matchingSlot(entry,action){return Object.keys(entry?.actionMap||{}).find(key=>entry.actionMap[key]===action)||null;}
  // Core uses named moves. Its specials can differ from the corresponding
  // Versus slot even on the same outfit (notably Viper's two supers).
  const coreOutfitActions=new Map([
    ['core__snake_pw:oc-tuxedo-archive',{x22_snake_pw_D:'attack',x22_snake_pw_Down:'attack',x22_snake_pw_Back:'guard'}],
    ['core__crying_wolf:mgs4-nextgen',{lg_crying_wolf_D:'attack',lg_crying_wolf_Down:'attack',lg_crying_wolf_Back:'guard'}],
    ['core__laughing_octopus:mgs4-nextgen',{lg_laughing_octopus_D:'attack',lg_laughing_octopus_Down:'crouch',lg_laughing_octopus_Back:'guard'}],
    ['core__raging_raven:mgs4-nextgen',{lg_raging_raven_D:'attack',lg_raging_raven_Down:'attack',lg_raging_raven_Back:'guard'}],
    ['core__screaming_mantis:mgs4-nextgen',{lg_screaming_mantis_D:'attack',lg_screaming_mantis_Down:'attack',lg_screaming_mantis_Back:'guard'}],
    ['core__venus:oc-nextgen-collection',{
      acCycle:'guard',acReplan:'guard',
      acPlay:{shuriken2:'attack',blade:'attack',precision:'attack',roll:'crouch',guard:'guard',decoy:'guard'}
    }]
  ]);
  // Share a command only across the listed costumes of the same incarnation.
  // For example, Core's Snake MGS2 rolls on Down and reloads on Back.
  function bindOutfits(uid,ids,commands){
    for(const id of ids)coreOutfitActions.set(uid+':'+id,commands);
  }
  bindOutfits('core__meryl_mgs1',['official--deguisement-genome','official--sneaking-suit-integral','official--veste-fin'],
    {lg_meryl_mgs1_D:'attack',lg_meryl_mgs1_Down:'attack',lg_meryl_mgs1_Back:'guard'});
  bindOutfits('core__solid',['oc-metalgear-collection','zombie','official--smoking','furry'],
    {socom:'attack',reload:'guard'});
  bindOutfits('core__snake_mgs2',['official--lunettes-bonus','official--poncho-intro','retro','official--smoking-substance'],
    {lg_snake_mgs2_D:'attack',lg_snake_mgs2_Down:'crouch',lg_snake_mgs2_Back:'guard'});
  bindOutfits('core__sundowner',['oc-furry-archive','oc-metalgear-archive','zombie-archive'],
    {bloodlust:'attack',reactiveShield:'guard'});
  bindOutfits('core__snake',[
    'oc-tuxedo-archive','mgs3-camo-barracuda','cyborg','mgs3-crocodile-cap','mgs3-us-ceremony-uniform',
    'zombie','mgs3-camo-ga-ko','mgs3-maintenance-uniform','official--naked-tiger-stripe',
    'mgs3-officer-raikov-mask','mgs3-officer-unmasked','mgs3-camo-olive-drab','official--prisoner-bandaged',
    'mgs3-scientist-uniform','mgs3-sneaking-suit-post-injury','mgs3-camo-snow','mgs3-camo-soviet-woodland',
    'furry','mgs3-tuxedo','metalgear','official--halo-equipment'
  ],{rush:'attack',grenade:'attack'});
  bindOutfits('core__ocelot_mgs2',['survive','furry','metalgear'],
    {lg_ocelot_mgs2_D:'attack',lg_ocelot_mgs2_Down:'walk',lg_ocelot_mgs2_Back:'guard'});
  bindOutfits('core__armstrong',[
    'oc-survive-archive','official--shirtless-nanomachines','official--senator-suit','oc-furry-archive','oc-metalgear-archive'
  ],{fissure:'crouch',nanoHarden:'guard',nanoRepair:'crouch'});
  bindOutfits('core__vamp',['oc-survive-archive','cyborg','oc-furry-archive','oc-metalgear-archive'],
    {knifeVolley:'attack',vampVault:'attack'});
  bindOutfits('core__raiden_mgs2',[
    'oc-survive-archive','official--deguisement-bdu','oc-furry-archive','oc-metalgear-archive',
    'official--ninja-substance','official--ninja-substance-archives'
  ],{hfThrust:'attack',weaponSwitch:'guard',socom:'attack',reload:'guard'});
  bindOutfits('core__olga_mgs2',['zombie','survive','furry','official--uniforme-plant'],
    {lg_olga_mgs2_D:'attack',lg_olga_mgs2_Down:'attack',lg_olga_mgs2_Back:'guard'});
  bindOutfits('core__mantis',['metalgear','survive','zombie','furry'],
    {psychic:'attack',teleport:'walk'});
  bindOutfits('core__ocelot_mgs1',['dite-archive','oc-furry-archive','official--sans-manteau','zombie-archive'],
    {bankShot:'attack',cylinder:'guard'});
  bindOutfits('core__wolf',['oc-survive-collection','metalgear','survive','zombie','furry'],
    {snipe:'attack',reload:'guard'});
  bindOutfits('core__pain',['oc-survive-archive','oc-metalgear-archive','oc-metalgear-collection','zombie-archive'],
    {hornets:'attack',hornetGuard:'guard'});
  bindOutfits('core__viper',[
    'oc-survive-archive','cyborg','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],
    {gbViperBurst:'attack',gbWire:'crouch',gbViperReload:'crouch',super:'attack'});
  bindOutfits('core__mistral',[
    'oc-tuxedo-archive','official--two-arm-configuration','oc-survive-archive',
    'oc-furry-archive','zombie-archive'
  ],
    {etranger:'attack',poleVault:'attack',dwarfGekko:'crouch'});
  bindOutfits('core__ocelot',[
    'oc-furry-archive','oc-metalgear-archive','oc-retro-archive',
    'zombie-archive'
  ],
    {revolver:'attack',reload:'guard'});
  bindOutfits('core__ocelot_mgsv',['zombie','retro','furry','metalgear'],
    {lg_ocelot_mgsv_D:'attack',lg_ocelot_mgsv_Down:'guard',lg_ocelot_mgsv_Back:'guard'});
  bindOutfits('core__end',['cyborg','oc-survive-archive','oc-furry-archive','oc-metalgear-archive'],
    {tranqSnipe:'attack',photosynthesis:'crouch'});
  bindOutfits('core__volgin',['cyborg','oc-survive-archive','oc-furry-archive','oc-metalgear-archive'],
    {electric:'attack',charge:'guard'});
  bindOutfits('core__kaz_pw',[
    'oc-cyborg-collection','dite-archive','oc-furry-archive',
    'official--swimsuit','oc-metalgear-archive','zombie-archive'
  ],
    {x22_kaz_pw_D:'attack',x22_kaz_pw_Down:'attack',x22_kaz_pw_Back:'guard'});
  bindOutfits('core__liquid',['metalgear','survive','zombie','official--manteau-ouvert','furry'],
    {liquidRush:'attack',liquidGrab:'attack'});
  bindOutfits('core__meryl_mgs4',['survive','official--wedding-dress','retro','furry','metalgear'],
    {lg_meryl_mgs4_D:'attack',lg_meryl_mgs4_Down:'attack',lg_meryl_mgs4_Back:'guard'});
  bindOutfits('core__teliko',[
    'official--link-battle-red-camo','oc-furry-archive','oc-metalgear-archive',
    'official--original-archives','zombie-archive'
  ],
    {
      acCycle:'guard',acReplan:'guard',
      acPlay:{precision:'attack',burst:'attack',blade:'attack',roll:'crouch',guard:'guard',ration:'guard'}
    });
  bindOutfits('core__boss',[
    'oc-tuxedo-collection','cyborg','zombie',
    'survive','mgs3-boss-poncho-rokovoj','furry'
  ],
    {counter:'guard',cqcLock:'attack'});
  bindOutfits('core__sam',[
    'oc-tuxedo-collection','cyborg','metalgear',
    'zombie','survive','official--dlc-original-right-arm',
    'furry'
  ],{iai:'attack',taunt:'guard'});
  bindOutfits('core__eva_mgs3',[
    'cyborg','zombie','metalgear',
    'furry','survive'
  ],{lg_eva_mgs3_D:'attack',lg_eva_mgs3_Down:'crouch',lg_eva_mgs3_Back:'guard'});
  bindOutfits('core__fortune',[
    'oc-cyborg-collection','survive','zombie',
    'retro','furry','metalgear'
  ],{railgun:'attack',magneticField:'guard'});
  bindOutfits('core__liquid_ocelot',[
    'official--final-duel','oc-survive-archive','oc-furry-archive',
    'oc-retro-archive','zombie-archive'
  ],{patriotHook:'attack',patriotHold:'attack',ocelotCatch:'guard'});
  bindOutfits('core__vamp_mgs4',[
    'official--long-coat','survive','retro',
    'furry','metalgear'
  ],{lg_vamp_mgs4_D:'attack',lg_vamp_mgs4_Down:'attack',lg_vamp_mgs4_Back:'crouch'});
  bindOutfits('core__monsoon',[
    'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-tuxedo-archive','zombie-archive'
  ],{dystopia:'attack',magneticSplit:'guard',magneticDebris:'attack'});
  bindOutfits('core__raiden',[
    'official--business-suit','mgr-custom-body-blue','mgr-custom-body-desperado',
    'mgr-custom-body-red','zombie','survive',
    'official--infinite-wig-a','official--infinite-wig-b','mgr-mariachi-uniform',
    'official--blade-mode-wig','furry','metalgear',
    'official--epilogue-suit'
  ],{bladeRush:'attack',ripper:'guard',bladeParry:'guard',super:'attack'});
  bindOutfits('core__johnny_mgs4',[
    'official--wedding-suit','survive','zombie',
    'official--unmasked','furry','metalgear'
  ],{lg_johnny_mgs4_D:'attack',lg_johnny_mgs4_Down:'crouch',lg_johnny_mgs4_Back:'guard'});
  bindOutfits('core__raiden_mgs4',[
    'zombie','furry','official--outer-haven-damaged',
    'metalgear','official--closed-visor','official--epilogue-human-shell'
  ],{lg_raiden_mgs4_D:'attack',lg_raiden_mgs4_Down:'attack',lg_raiden_mgs4_Back:'guard'});
  bindOutfits('core__snake_acid',[
    'furry','survive','zombie',
    'official--link-battle-red','official--original-archives','metalgear'
  ],{
    acCycle:'guard',acReplan:'guard',
    acPlay:{pistol:'attack',tranq:'attack',grenade:'crouch',rush:'attack',guard:'guard',ration:'guard'}
  });
  bindOutfits('core__solidus',[
    'oc-cyborg-archive','official--cape-avant-blessure','dite-archive',
    'oc-furry-archive','oc-metalgear-archive','official--duel-sans-tentacules',
    'zombie-archive'
  ],{snakeArm:'attack',solidusBoost:'attack'});
  bindOutfits('core__quiet',[
    'official--arrival-cloak','official--hospital-assassin','zombie',
    'official--gray-xof','official--blood','official--gold',
    'official--silver','official--sniper-wolf','metalgear'
  ],{quietShot:'attack',quietDash:'walk',quietReload:'guard'});
  bindOutfits('core__chris_jenner',[
    'oc-cyborg-archive','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],{lg_chris_jenner_D:'attack',lg_chris_jenner_Down:'crouch',lg_chris_jenner_Back:'guard'});
  bindOutfits('core__ed_mgs4',[
    'oc-cyborg-archive','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],{ed_mgs4_aim:'attack',ed_mgs4_close:'attack',ed_mgs4_reload:'guard'});
  bindOutfits('core__gene',[
    'dite-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],{poGeneKnives:'attack',poVoice:'guard',poGeneRush:'attack'});
  bindOutfits('core__fox_mg2',[
    'oc-cyborg-archive','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],{zgFoxHook:'attack',zgFoxHold:'attack',zgFoxParry:'guard'});
  bindOutfits('core__raikov_mgs3',[
    'cyborg','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],{x22_raikov_mgs3_D:'attack',x22_raikov_mgs3_Down:'attack',x22_raikov_mgs3_Back:'guard'});
  bindOutfits('core__leone',[
    'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],{
    acCycle:'guard',acReplan:'guard',
    acPlay:{shotgun:'attack',burst:'attack',grenade:'crouch',rush:'attack',guard:'guard',ration:'guard'}
  });
  bindOutfits('core__null_mpo',[
    'dite-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],{poMachete:'attack',poNullBurst:'attack',poNullReload:'guard'});
  bindOutfits('core__olga_ninja',[
    'oc-cyborg-archive','dite-archive','oc-furry-archive',
    'oc-retro-archive','zombie-archive'
  ],{lg_olga_ninja_D:'attack',lg_olga_ninja_Down:'attack',lg_olga_ninja_Back:'guard'});
  bindOutfits('core__pyro',[
    'cyborg','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],{gbPyroStream:'attack',gbFirePatch:'crouch',gbPyroVent:'guard',super:'crouch'});
  bindOutfits('core__python_mpo',[
    'dite-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],{poNitrogen:'attack',poColdField:'crouch',poCoolant:'guard',super:'crouch'});
  bindOutfits('core__campbell_mpo',[
    'cyborg','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],{lg_campbell_mpo_D:'attack',lg_campbell_mpo_Down:'attack',lg_campbell_mpo_Back:'guard'});
  bindOutfits('core__hawk',[
    'cyborg','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],{gbBoomerang:'attack',gbLowBoomerang:'crouch',gbHawkDive:'attack'});
  bindOutfits('core__fury',[
    'cyborg','oc-survive-archive','oc-furry-archive',
    'oc-retro-archive','zombie-archive'
  ],{flameStream:'attack',jetAssault:'attack',refuel:'guard',super:'crouch'});
  bindOutfits('core__venus',[
    'cyborg','dite-archive','oc-furry-archive',
    'official--link-battle-white','official--link-battle-color-b','oc-metalgear-archive',
    'zombie-archive'
  ],coreOutfitActions.get('core__venus:oc-nextgen-collection'));
  bindOutfits('core__amanda_pw',[
    'cyborg','official--injured-recovery','dite-archive',
    'oc-furry-archive','oc-metalgear-archive','zombie-archive'
  ],{x22_amanda_pw_D:'attack',x22_amanda_pw_Down:'crouch',x22_amanda_pw_Back:'guard'});
  bindOutfits('core__snake_mpo',[
    'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-tuxedo-archive','official--epilogue-uniform','zombie-archive'
  ],{poMk22:'attack',poRestrain:'attack',poReload:'guard'});
  bindOutfits('core__raging_raven',[
    'cyborg','survive','zombie',
    'retro','furry','metalgear'
  ],coreOutfitActions.get('core__raging_raven:mgs4-nextgen'));
  bindOutfits('core__screaming_mantis',[
    'cyborg','survive','zombie',
    'retro','furry','metalgear'
  ],{lg_screaming_mantis_D:'attack',lg_screaming_mantis_Down:'guard',lg_screaming_mantis_Back:'guard'});
  bindOutfits('core__snake_gb',[
    'oc-retro-collection','cyborg','dite-archive',
    'oc-furry-archive','oc-metalgear-archive','zombie-archive'
  ],{gbPistol:'attack',gbRoll:'crouch',gbReload:'guard'});
  bindOutfits('core__fear',[
    'oc-survive-collection','cyborg','oc-survive-archive',
    'oc-furry-archive','oc-metalgear-archive','zombie-archive'
  ],{poisonBolt:'attack',stealthCamo:'guard'});
  bindOutfits('core__cunningham',[
    'oc-cyborg-archive','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive','oc-metalgear-collection','oc-retro-archive',
    'zombie-archive'
  ],{lg_cunningham_D:'attack',lg_cunningham_Down:'attack',lg_cunningham_Back:'guard'});
  bindOutfits('core__fox',[
    'official--canon-bras','zombie','survive',
    'furry','official--palette-rouge-bleu','metalgear',
    'official--visiere-ouverte'
  ],{deflect:'guard',ninjaRush:'attack'});
  bindOutfits('core__bloody_brad',[
    'oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive'
  ],{lg_bloody_brad_D:'attack',lg_bloody_brad_Down:'attack',lg_bloody_brad_Back:'guard'});
  bindOutfits('core__venom',[
    'battle-dress','official--blast-arm','leather-jacket',
    'official--chicken-hat','parasite-suit','survive',
    'official--naked-snake-fatigues','official--naked-snake-fatigues-naked','official--scarf-fatigues',
    'golden-tiger','official--hand-of-jehuty','official--lil-chick-hat',
    'olive-drab-scarf','official--hospital-patient','official--rocket-arm',
    'official--naked-snake-sneaking-suit','sneaking-suit','splitter',
    'official--stun-arm','sv-sneaking-suit','furry',
    'official--tuxedo','metalgear','wetwork'
  ],{bionicStun:'attack',rocketArm:'attack',armCharge:'guard'});
  function coreOutfitSlot(actor,slot,move){
    if(!actor.costume||actor.costume==='original')return slot;
    const uid='core__'+actor.id, actions=coreOutfitActions.get(uid+':'+actor.costume);
    if(!actions||!Object.hasOwn(actions,actor.attack.name))return slot;
    // Resolve the equipped option first. The local zombie and the archive
    // variants can have different sources and independently drawn left idles.
    const renderer=loader();
    const sprite=renderer?.getPlayableEntry?.(uid,actor)||renderer?.getEntry?.(uid,actor)||
      root.CQC_ZOMBIE_ARCHIVE?.optionFor(uid,actor.costume)?.sprite;
    if(!sprite?.archiveActionFrame)return slot;
    let action=actions[actor.attack.name];
    if(actor.attack.name==='acPlay'){
      // Resolve the committed card even after the hand advances.
      const card=actor.attack.cardKey||move?.acidCard;
      if(!Object.hasOwn(action,card))return slot;
      action=action[card];
    }
    if(!sprite.actions[action]||sprite.actionMap[slot]===action)return slot;
    return matchingSlot(sprite,action)||slot;
  }
  function attackPhase(t,move){
    const startup=Math.max(0,finite(move?.startup)),active=Math.max(0,finite(move?.active)),recovery=Math.max(0,finite(move?.recovery));
    if(t<startup)return {attackPhase:'startup',phaseProgress:clamp(t/Math.max(1,startup))};
    if(t<startup+active)return {attackPhase:'active',phaseProgress:clamp((t-startup)/Math.max(1,active))};
    return {attackPhase:'recovery',phaseProgress:clamp((t-startup-active)/Math.max(1,recovery))};
  }
  // On a one-tick command Core first paints t=1. A reload would skip
  // the drawing of the loose magazine and aim for the whole command.
  // Time the three authored phases over this non-damaging action only.
  function serviceTiming(f,pose,move,entry){
    if(move.startup!==1||move.active!==1||move.recovery<20||move.damage||
       move.projectile||(f.costume&&f.costume!=='original'))return null;
    const action=entry?.actionMap?.[pose.moveSlot];
    if(!(move.utility==='reload'&&action==='reload')&&
       !(move.utility==='legacyCharge'&&action==='recover'))return null;
    const phases=entry.phaseMap?.[action];
    if(!phases?.startup?.length||!phases.active?.length||!phases.recovery?.length||
       phases.startup[0]===phases.active[0]||loader()?.strideEnabled?.()===false)return null;
    const total=move.startup+move.active+move.recovery;
    const startup=Math.round(total*(phases.active[0]===phases.recovery[0] ? .52 : .29));
    const recovery=Math.round(total*.28);
    return {startup,active:total-startup-recovery,recovery};
  }
  // Core advances the burst inside its active window. Leave the muzzle
  // on the source cell for the release and the preceding tick. Knives,
  // thrown explosives, beams and continuous jets have no firearm recoil.
  const recoil=[1,.42,.16,.05];
  function burstPulse(age,p){
    if(!['bullet','ohBuckshot','tranq'].includes(p?.kind)||!Number.isInteger(p.count)||p.count<2||
       !Number.isInteger(p.interval)||p.interval<3)return null;
    const t=age%p.interval;
    if(!t||t===p.interval-1||age>=(p.count-1)*p.interval)return 0;
    return recoil[Math.floor((t-1)/2)]||0;
  }
  // Only the Core renderer supplies renderOptions. Physics also calls poseFor
  // to locate a weapon at release, without a renderer or a secondary clock.
  function combatMotion(pose,f,move,entry,state,options){
    if(!options||options.preview||pose.reducedMotion||state.phase!=='fight'||state.finale?.transition>0)return;
    if(pose.ko||pose.getup||pose.walk||f.animKey==='getup')return;
    if(root.CQC_GARDE?.core(state,f,pose))return;
    if(!pose.animationActive&&!pose.hit&&!pose.guard&&!pose.crouch){
      if(pose.jump&&!f.blockstun&&Number.isFinite(f.vy)){
        // Core measures ascent as positive. Versus and Canvas use positive y down.
        pose.airVelocity=-f.vy;
        pose.airSpeed=15;
        pose.nativeSpriteMotion={worldX:f.x,velocityX:f.vx,source:'engine-core-owner'};
      }
      if(!pose.jump&&!f.blockstun&&(!f.animKey||f.animKey==='idle')&&Number.isFinite(f.animFrame)){
        pose.restFrame=f.animFrame;
        pose.nativeSpriteMotion={worldX:f.x,velocityX:f.vx,source:'engine-core-owner'};
      }
      return;
    }
    pose.cadenceCore=true;
    if(pose.hit){
      root.CQC_CHOC?.core(state,f,pose);
      if(f.stunKind!=='recovery'){
        // Keep the first eight ticks of the reaction sharp. Ease the
        // remaining ten animation ticks over the rest of a longer stun.
        const t=finite(f.animFrame),tail=Math.max(10,t+finite(f.hitstun)-8);
        pose.hitTime=(t<=8?t:8+(t-8)*10/tail)/60;
      }
      return;
    }
    if(!pose.animationActive){
      if((pose.guard||pose.crouch)&&!pose.jump&&!f.blockstun){
        // Costume and original layers share the actor's local clock. It
        // stops during hitstop even if the global frame counter advances.
        pose.frame=finite(f.animFrame);
        pose.nativeSpriteMotion={worldX:f.x,velocityX:f.vx,source:'engine-core-owner'};
      }
      return;
    }
    // Scripted boss weapons, the contact interval of a blow and the entire
    // sight line stay on the original drawing. Some bursts extend beyond
    // the active window. Keep their source through the last release too.
    if(state.boss||!move||!pose.moveSlot)return;
    const service=serviceTiming(f,pose,move,entry);
    if(service)Object.assign(pose,attackPhase(Math.max(0,f.attack.t-1),service));
    else if(pose.attackPhase==='active'){
      const pulse=burstPulse(f.attack.t-move.startup,move.projectile);
      if(pulse===null)return;
      pose.cadencePulse=pulse;
    }else if(pose.attackPhase==='startup'){
      if(f.attack.t===move.startup-1&&burstPulse(0,move.projectile)===0){
        pose.cadencePulse=0;
        return;
      }
      if(move.telegraph)return;
    }
    const {startup,active,recovery}=service||move;
    const {projectile,utility}=move;
    if(projectile&&pose.attackPhase==='recovery'&&
       f.attack.t<=startup+((projectile.count||1)-1)*(projectile.interval||1))return;
    const kind=projectile?'projectile':
      move.parry||/parry|deflect|guard|shield/i.test(utility)?'parry':
      /roll|dash|retreat|sprint|teleport|blink/i.test(utility)?'mobility':
      /reload|cylinder|outerShells/i.test(utility)?'reload':
      utility?'recover':'melee';
    const tag=projectile?.kind||(move.level==='throw'||move.grapple?'grapple':move.blade?'blade':'strike');
    // Supply phase lengths to the articulation only. Core's slot aliases,
    // reviewed costume actions and frame map still select the native cell.
    pose.versusMove={startup,active,recovery,kind,tag,lowProfile:!!move.lowProfile};
  }
  function poseFor(f,t,state={},hooks={}){
    const uid=uidFor(f.id),entry=metadata(uid),key=f.animKey||'idle',attack=f.attack;
    const move=attack?hooks.getMove?.(f,attack.name):null,clock=Math.max(0,finite(f.animFrame));
    const pose={inMatch:true,time:Math.max(0,finite(t)),actionTime:clock/60,entityKey:'core-pass16:'+f.id+':'+finite(f.slot),
      ko:['down','defeat','sleep'].includes(key)||f.health<=0||f.vigilance<=0,
      hit:['hurt','hurtLow','launched','grabbed','thrown'].includes(key)||finite(f.hitstun)>0,
      jump:['jumpRise','jumpFall'].includes(key),guard:!!(f.blocking||f.blockstun)||['guard','guardLow'].includes(key),
      crouch:!!f.crouch||key==='crouch',walk:['walkForward','walkBackward','dash'].includes(key)};
    const options=hooks.renderOptions;
    if(options&&(options.reducedMotion||root.document?.body?.classList?.contains?.('reduced-motion')))pose.reducedMotion=true;
    if(state.grapple){
      const g=state.grapple;
      if(f.slot===g.owner){
        pose.ko=false;pose.hit=false;pose.attack=true;pose.animationActive=true;pose.moveSlot='throw';pose.actionTime=finite(g.t)/60;
        pose.attackPhase=g.t<8?'startup':g.t<g.impact?'active':'recovery';
        pose.phaseProgress=pose.attackPhase==='startup'?clamp(g.t/8):pose.attackPhase==='active'?clamp((g.t-8)/Math.max(1,g.impact-8)):clamp((g.t-g.impact)/Math.max(1,(g.duration||g.impact+28)-g.impact));
      }else if(f.slot===g.target){pose.ko=g.t>=g.impact;pose.hit=!pose.ko;}
      return pose;
    }
    // A recovering native actor uses its reviewed roll/get-up image; legacy sheets keep their existing mapping.
    if(key==='getup'&&!pose.ko&&entry?.actions?.roll&&entry.actions.idle.frames[0].file.startsWith('assets/combat-sprites-pass18/')){
      pose.getup=true;pose.hit=false;pose.crouch=false;pose.walk=false;
    }
    if(attack&&!pose.ko&&!pose.hit&&!pose.getup){
      pose.attack=true;pose.animationActive=true;pose.moveSlot=slotFor(f,move);pose.actionTime=Math.max(0,finite(attack.t))/60;
      Object.assign(pose,attackPhase(Math.max(0,finite(attack.t)),move));
      // Card decks and reload commands resolve their actual existing move, rather than a guessed slot.
      let action=null;
      if(move?.acidCard){action=move.projectile?(/grenade|mine|smoke/i.test(move.projectile.kind||'')?'deploy':'shoot'):move.level==='low'?'low':move.level==='throw'?'throw':move.blade?'blade':move.utility?'recover':'punch';}
      else if(/reload|cylinder/i.test(move?.utility||''))action='reload';
      else if(move?.utility==='legacyCharge')action='recover';
      else if(/puppet/i.test(move?.projectile?.kind||''))action='deploy';
      else if(!pose.moveSlot&&move?.projectile)action=/grenade|mine/i.test(move.projectile.kind||'')?'deploy':'shoot';
      if(action)pose.moveSlot=matchingSlot(entry,action)||pose.moveSlot;
      pose.moveSlot=coreOutfitSlot(f,pose.moveSlot,move);
    }
    combatMotion(pose,f,move,entry,state,options);
    return pose;
  }
  // Core advances a walk directly from held input. vx belongs to attacks,
  // dashes or knockback and can remain non-zero after recovery. Intent
  // enables the rig, but only the painted world coordinate moves its feet.
  function strideMotion(f,pose,state,nativeWorldScale,source){
    if(!pose.walk||pose.reducedMotion||state?.phase!=='fight'||state.grapple||
       (f.animKey!=='walkForward'&&f.animKey!=='walkBackward')||
       f.attack||f.dash||f.blocking||f.blockstun||f.hitstun||f.knockdown||f.crouch||
       pose.hit||pose.jump||pose.guard||pose.attack||pose.ko||pose.getup||
       !Number.isFinite(f.x)||!Number.isFinite(f.speed)||f.speed<=0)return;
    const input=f.input,direction=Number(!!input?.right)-Number(!!input?.left);
    if(!direction||input.down||input.guard)return;
    // The duel paints rounded coordinates. Boss cameras use the full
    // world coordinate before applying their own pan and zoom.
    const worldX=state.boss?f.x:Math.round(f.x);
    return {worldX,velocityX:direction*f.speed,nativeWorldScale,source};
  }
  function drawActor(c,f,t,state={},hooks={}){
    const uid=eligible(f.id,hooks);if(!uid)return false;
    const pose=poseFor(f,t,state,hooks),face=f.facing===-1?-1:1;
    const nativeMetadata=metadata(uid),nativePixels=finite(nativeMetadata?.displayHeight,265),
      corePixels=finite(nativeMetadata?.coreDisplayHeight,nativePixels),
      worldRatio=root.CQC_PASS19_WORLD_SCALE?.height?.({uid,costume:f.costume||'original'})?.ratio||1;
    const nativeWorldScale=corePixels/nativePixels*worldRatio;
    if(f.animKey==='dash')pose.dash=true;
    if(pose.walk&&f.animKey!=='dash'){
      pose.nativeSpriteMotion=strideMotion(f,pose,state,nativeWorldScale,'engine-core-owner');
    }else if(Number.isFinite(f.x)&&Number.isFinite(f.vx)){
      pose.nativeSpriteMotion={worldX:f.x,velocityX:f.vx,nativeWorldScale,source:'engine-core-owner'};
    }
    c.save();
    try{
      if(f.cloak>0)c.globalAlpha*=.42;
      const hovering=f.id==='cunningham';
      const hoverTime=hovering&&(pose.reducedMotion||loader()?.strideEnabled?.()===false)?0:t;
      const floatY=hovering?-(root.CQC_PASS18_MACHINES?.accessoryHeight?.()||34)+Math.sin(finite(hoverTime)*3)*3:0;
      if(hovering){c.translate(f.hitstun?-8:0,floatY);hooks.accessory?.(c,f,hoverTime,'under');}
      const nativeHeight=finite(metadata(uid)?.displayHeight,265);
      const targetHeight=finite(metadata(uid)?.coreDisplayHeight,nativeHeight);
      const visual=root.CQC_INTERVALLES_CORE?.pose(f,pose,state,hooks)||pose;
      const heel=targetHeight*(visual.coreHeelX||0);
      loader()?.draw(c,{uid},heel,0,face,targetHeight/(nativeHeight>0?nativeHeight:265),visual);
      if(pose.walk)root.CQC_BRUITAGES?.coreFoot?.(state,f,pose.nativeSpriteMotion);
      if(hovering)hooks.accessory?.(c,f,hoverTime,'over');
    }finally{c.restore();}
    // Decoded readiness is required before launch. A mapped native fighter never flashes a procedural fallback.
    return true;
  }
  function cancelPortrait(target){const token=portraits.get(target);if(token)token.cancelled=true;portraits.delete(target);}
  function portraitMessage(target,message){
    const c=target.getContext('2d');c.clearRect(0,0,target.width,target.height);c.save();c.fillStyle='#101f22';c.fillRect(0,0,target.width,target.height);c.fillStyle='#d7cc95';c.font='11px Arial,sans-serif';c.textAlign='center';c.fillText(message,target.width/2,target.height/2);c.restore();
  }
  function drawPortrait(target,id,hooks={}){
    cancelPortrait(target);root.CQC_PASS18_MACHINES?.cancelPortrait(target);
    if(!imported(id,hooks)&&root.CQC_PASS18_MACHINES?.hasComposite('core__'+id))return root.CQC_PASS18_MACHINES.drawPortrait(target,'core__'+id,()=>drawPortrait(target,id,hooks));
    const uid=eligible(id,hooks);if(!uid)return false;
    cancelPortrait(target);
    const token={uid,cancelled:false,number:++serial};portraits.set(target,token);
    const options={action:'idle',face:1};
    function paint(){
      if(token.cancelled||portraits.get(target)!==token)return false;
      const c=target.getContext('2d');c.clearRect(0,0,target.width,target.height);
      if(id==='cunningham'&&hooks.portraitAccessory){
        // Include the full original platform beneath the independently authored body.
        c.save();c.translate(target.width/2,target.height-24);c.scale(.48,.48);hooks.portraitAccessory(c,id,'under');loader()?.draw(c,{uid},0,0,1,265/(finite(metadata(uid)?.displayHeight,265)||265),{actionTime:0,time:0,entityKey:'core-pass16-portrait:'+token.number});hooks.portraitAccessory(c,id,'over');c.restore();
      }else loader()?.drawFitted(c,{uid},{x:0,y:0,width:target.width,height:target.height,padding:5},1,{actionTime:0,time:0,entityKey:'core-pass16-portrait:'+token.number});
      return true;
    }
    if(ready(uid,options)){paint();return true;}
    portraitMessage(target,'Liaison tactique…');
    Promise.resolve(loader()?.whenReady(uid,options)??false).then(ok=>{
      if(token.cancelled||portraits.get(target)!==token)return;
      if(ok===true&&ready(uid,options))paint();else portraitMessage(target,'Dossier inaccessible.');
    }).catch(()=>{if(!token.cancelled&&portraits.get(target)===token)portraitMessage(target,'Dossier inaccessible.');});
    return true;
  }
  function ensureDialog(){
    if(dialog||!root.document)return dialog;
    const d=root.document.createElement('div');d.hidden=true;d.className='cqc-pass16-link';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','cqc-pass16-link-message');
    d.style.cssText='position:fixed;inset:0;z-index:9990;display:grid;place-items:center;background:#061013e8;padding:24px';
    const box=root.document.createElement('div');box.style.cssText='width:min(420px,100%);background:#102327;border:1px solid #849684;padding:24px;color:#ecebdc';
    const message=root.document.createElement('p');message.id='cqc-pass16-link-message';message.setAttribute('role','status');message.setAttribute('aria-live','polite');
    const retry=root.document.createElement('button');retry.type='button';retry.textContent='Réessayer';retry.hidden=true;retry.style.marginRight='12px';
    const cancel=root.document.createElement('button');cancel.type='button';cancel.textContent='Annuler';
    retry.addEventListener('click',()=>{if(pending)beginReadiness(pending,true);});cancel.addEventListener('click',()=>cancelPendingLaunch());
    d.addEventListener('keydown',event=>{
      event.stopPropagation();
      if(event.key==='Escape'){event.preventDefault();cancelPendingLaunch();}
      if(event.key==='Tab'){
        const buttons=retry.hidden?[cancel]:[retry,cancel],first=buttons[0],last=buttons[buttons.length-1];
        if(!buttons.includes(root.document.activeElement)){event.preventDefault();(event.shiftKey?last:first).focus();}
        else if(event.shiftKey&&root.document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&root.document.activeElement===last){event.preventDefault();first.focus();}
      }
    });box.append(message,retry,cancel);d.append(box);root.document.body.append(d);dialog={node:d,message,retry,cancel};return dialog;
  }
  function showDialog(error=false){const d=ensureDialog();if(!d)return;d.node.hidden=false;d.node.style.display='grid';d.message.textContent=error?'Dossier inaccessible. Réessayez.':'Liaison tactique…';d.retry.hidden=!error;(error?d.retry:d.cancel).focus();}
  function hideDialog(restore=false){if(dialog){dialog.node.hidden=true;dialog.node.style.display='none';}if(restore&&focusBefore?.isConnected)focusBefore.focus?.();focusBefore=null;}
  function cancelPendingLaunch(){if(pending)pending.cancelled=true;pending=null;++serial;hideDialog(true);}
  function machineJobs(options,hooks={}){const ids=hooks.actorIDs?.(options)||[options.player,options.opponent];return [...new Set(ids.map((id,slot)=>({id,uid:'core__'+id,costume:options.costumes?.[slot]||'original'})).filter(f=>!imported(f.id,hooks)&&root.CQC_PASS18_MACHINES?.hasComposite(f)).map(f=>f.uid))];}
  function machineReady(uid){const api=root.CQC_PASS18_MACHINES;if(uid==='core__cunningham')return api?.ready(uid);return api?.ready(api.physical(uid,1))&&api?.ready(api.physical(uid,-1));}
  function launchUIDs(options,hooks={}){
    return [...new Set(launchJobs(options,hooks).map(job=>job.uid))];
  }
  function launchJobs(options,hooks={}){
    const ids=hooks.actorIDs?.(options)||[options.player,options.opponent];
    const jobs=new Map();
    ids.forEach((id,slot)=>{const uid=eligible(id,hooks);if(uid){
      const costume=root.CQC_COSTUMES_PASS17?.normalize(uid,options.costumes?.[slot])||'original';
      jobs.set(uid+':'+costume,{uid,costume});
    }});
    return [...jobs.values()];
  }
  async function beginReadiness(ticket,retry=false){
    if(ticket.cancelled||pending!==ticket)return;
    ticket.attempt++;const attempt=ticket.attempt;showDialog(false);
    let results;
    try{results=await Promise.all([...ticket.jobs.map(job=>loader()?.whenReady(job.uid,{costume:job.costume,...retry?{retry:true}: {}})??Promise.resolve(false)),...ticket.machineJobs.map(uid=>root.CQC_PASS18_MACHINES.whenReadyComposite(uid,{retry}))]);}
    catch{results=[];}
    if(ticket.cancelled||pending!==ticket||attempt!==ticket.attempt)return;
    if(results.length===ticket.jobs.length+ticket.machineJobs.length&&results.every(ok=>ok===true)&&ticket.jobs.every(job=>ready(job.uid,{costume:job.costume}))&&ticket.machineJobs.every(machineReady)){
      const resume=ticket.resume,options=ticket.options;pending=null;hideDialog(false);resume(options);
    }else showDialog(true);
  }
  function deferCoreLaunch(options,resume,hooks={}){
    const jobs=launchJobs(options,hooks),machineUIDs=machineJobs(options,hooks),uids=[...new Set([...jobs.map(job=>job.uid),...machineUIDs])],key=JSON.stringify(options);
    loader()?.retainFighters(jobs);
    if(pending){if(pending.key===key)return true;cancelPendingLaunch();}
    if(jobs.every(job=>ready(job.uid,{costume:job.costume}))&&machineUIDs.every(machineReady))return false;
    focusBefore=root.document?.activeElement||null;
    const ticket={number:++serial,key,uids,jobs,machineJobs:machineUIDs,options:{...options},resume,cancelled:false,attempt:0};pending=ticket;beginReadiness(ticket,false);return true;
  }
  function cancelOnNewIntent(options){if(pending&&pending.key!==JSON.stringify(options))cancelPendingLaunch();}
  root.addEventListener?.('pagehide',cancelPendingLaunch);
  root.document?.addEventListener('change',event=>{if(pending&&['SELECT','INPUT'].includes(event.target?.tagName))cancelPendingLaunch();},true);
  return {version:'pass18-core-sprites/1',uidFor,poseFor,strideMotion,drawActor,drawFighter:drawActor,cancelPortrait,drawPortrait,deferCoreLaunch,cancelPendingLaunch,cancelOnNewIntent,launchUIDs,launchJobs,pendingState:()=>pending?{uids:[...pending.uids],jobs:pending.jobs.map(job=>({...job})),attempt:pending.attempt}:null};
});
