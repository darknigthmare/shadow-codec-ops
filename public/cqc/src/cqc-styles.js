/* Each dossier describes an incarnation, not a skin. Existing specials keep
 * their animation bindings, requirements and balance. L/H/B = light/heavy/low. */
(function(root) {
  'use strict';
  const entries = new Map();
  const slots = ['light','heavy','low','throw','utility','special','specialDown','specialForward','specialBack','super'];
  const inputs = {L:'light',H:'heavy',B:'low'};
  const effects = {
    elan:'Avance de 24 unités, sans traverser la cible.',
    retrait:'Recul de 42 unités, limité par le bord.',
    garde:'Restaure 18 points de garde.',
    jauge:'Rend 10 points de jauge tactique.',
    reserve:'Récupère un cinquième de la réserve ou dissipe autant de charge.',
    soin:'Restaure jusqu’à 160 points de vie grise dans la limite du round.',
    lecture:'Dissipe le camouflage et marque la cible pour 2 s. Le prochain impact à distance ou au contact gagne 12 %.',
    pression:'Retire 16 points de garde sans provoquer de rupture directe.',
    rupture:'Augmente le recul de la cible.',
    ralentir:'Ralentit la marche pendant 1,5 s.',
    rebond:'Soulève brièvement la cible avant la quatrième touche.',
    purge:'Dissipe le marquage, la somnolence et la lenteur.',
    ouverture:'Termine ce coup 6 images plus tôt et réduit de 45 images les délais des spéciaux.',
    abri:'Protège contre un impact ordinaire pendant 1 s.'
  };
  for (const group of ['CORE','ARCHIVES','RENFORTS','NPC','EXTRA']) {
    for (const [uid,row] of Object.entries(root['CQC_STYLE_'+group] || {})) {
      const [name,,,,,,route,bonus,style] = row;
      if (entries.has(uid) || ![9,14].includes(row.length) || !effects[bonus] ||
          !/^(LH|LB|HL|HB|BL|BH)$/.test(route)) throw Error('Invalid style '+uid);
      const names = Object.fromEntries([...row.slice(1,6),...row.slice(9)].map((n,i)=>[slots[i],n]));
      const signature = {name,from:inputs[route[0]],to:inputs[route[1]],style,bonus,effect:effects[bonus]};
      entries.set(uid,{names:Object.freeze(names),signature:Object.freeze(signature)});
    }
  }
  const names = uid=>entries.get(uid)?.names || null;
  const signature = uid=>entries.get(uid)?.signature || null;

  // Incarnations inheriting the same kit and signature rhythm. A fast move
  // gives up damage, a wide arc needs more recovery, a hard hit takes longer.
  const tuning = {
    feinte:    ['light',{startup:-1,damage:-30}],
    allonge:   ['light',{reach:12,recovery:2}],
    impulsion: ['light',{active:2,recovery:2}],
    replis:    ['light',{damage:-20,recovery:-2}],
    choc:      ['heavy',{startup:2,damage:65}],
    revers:    ['heavy',{startup:-2,damage:-55}],
    onde:      ['heavy',{reach:16,recovery:3}],
    pression:  ['heavy',{active:2,recovery:2}],
    traverse:  ['low',{reach:15,recovery:3}],
    crochet:   ['low',{startup:-2,damage:-45}],
    esquive:   ['low',{recovery:-4,damage:-40}],
    barrage:   ['low',{active:3,recovery:3}],
    pivot:     ['throw',{recovery:-4,damage:-50}],
    emport:    ['throw',{reach:10,recovery:3}],
    verrou:    ['throw',{startup:2,damage:65}]
  };
  const preference = {
    completion__gary_murray:'traverse',
    core__jonathan_mpo:'choc',
    roster50__johnny_sr_mgs3:'verrou',
    roster50__mccoy_acid:'revers',
    archive__fox_plus:'feinte',
    roster50__campbell_mg2:'barrage',
    roster51__zero_delta:'allonge',
    npc53__kaz_gz:'pression',
    archive__snake_mobile:'replis',
    roster50__kasler_mg2:'choc',
    roster50__ames_mgs2:'pivot',
    roster50__kevin_mgr:'allonge',
    core__snake_sr:'revers',
    archive__gray_fox_mg1:'verrou',
    roster50__zero_mgs3:'emport',
    roster51__ocelot_delta:'pivot',
    archive__snake_vr:'feinte',
    roster50__alice_acid:'barrage',
    roster51__mantis_tts:'onde',
    completion44__fox_trooper_mpo_44:'pression',
    roster50__takiyama_acid2:'crochet',
    archive__scott_dolph:'revers',
    completion44__zanzibar_mercenary_44:'choc',
    roster50__schneider_mg1:'traverse',
    roster50__steve_mg1:'crochet',
    npc53__mosquito_tpp:'choc',
    npc53__teliko_mpo:'pivot',
    roster50__baker_mgs1:'replis',
    npc53__zero_2014_mgs4:'impulsion',
    npc53__lena_arrow_acid:'allonge',
    npc53__adam_prototype_mgs4:'pression',
    npc53__venus_mpo:'esquive',
    npc53__adam_mgs3:'feinte',
    npc53__roddy_louiz_acid2:'barrage',
    npc53__end_parrot_mgs3:'onde',
    completion__wiseman_acid2:'verrou',
    npc53__victoria_reed_mobile:'impulsion',
    roster50__diane_mg1:'traverse',
    completion44__black_chamber_soldier_44:'verrou',
    roster50__houseman_mgs1:'choc',
    npc53__raiden_mpo_plus:'feinte',
    npc53__rodzinski_acid2:'barrage',
    roster50__george_mgr:'traverse',
    npc53__chico_gz:'esquive',
    npc53__dr_clark_mgs1:'verrou',
    roster50__codetalker_mgsv:'barrage',
    completion__mk2_mgs4:'allonge',
    roster51__meryl_tts:'pivot',
    roster50__harks_gb:'barrage',
    npc53__sigint_mpo:'choc',
    roster50__sokolov_mgs3:'traverse',
    npc53__minette_acid:'feinte',
    roster50__strangelove_pw:'pivot',
    roster50__courtney_mgr:'replis',
    npc53__paramedic_mpo:'pivot',
    npc53__dead_cell_mystic_mgs2:'feinte',
    npc53__reptile_pod_pw:'onde',
    npc53__elsie_frances_acid:'pivot',
    roster50__naomi_mgs4:'replis',
    npc53__sokolov_mpo:'emport',
    roster50__mcbride_gb:'revers',
    npc53__consuela_acid2:'crochet',
    npc53__avian_pod_pw:'traverse',
    npc53__viscount_tpp:'feinte',
    npc53__vr_otacon_mobile:'traverse'
  };

  // These machines share a combat template, but their menu descriptions
  // belong to the individual chassis. Preserve all resource mechanics.
  const machineRoles={
    pass19__fenrir_mgr:'Quadrupède de poursuite',
    pass19__raptor_mgr:'Bipède agile à pinces',
    pass19__mastiff_mgr:'Colosse simiesque aux bras lourds',
    pass19__slider_mgr:'Aile volante de reconnaissance',
    pass19__hammerhead_mgr:'Appareil à décollage vertical'
  };
  function install(fighters) {
    for (const f of fighters) {
      const c=f.combat, row=entries.get(f.uid);
      if (!row || !c || c.signature===row.signature) continue;
      const {from,to}=row.signature;
      // Keep the original descriptors intact for any mode sharing the base roster.
      const moves={...c.moves};
      for (const [slot,name] of Object.entries(row.names)) moves[slot]={...moves[slot],name};
      if (preference[f.uid]) {
        const [slot,delta]=tuning[preference[f.uid]];
        for (const [stat,value] of Object.entries(delta)) moves[slot][stat]+=value;
      }
      // Long bodies must be able to reach beyond their own collision box.
      if (f.uid==='pass19__gekko_suicide_mgs4') {
        const reach={light:118,heavy:142,low:132,throw:112,specialDown:128,specialForward:148,specialBack:128};
        for (const [slot,r] of Object.entries(reach)) moves[slot]={...moves[slot],reach:r};
      }
      if (f.uid==='pass19__fenrir_mgr') moves.light.reach=114;
      if (f.uid==='pass19__hammerhead_mgr') Object.assign(moves.utility,{
        kind:'recover',restore:28,tag:'recovery',reach:0,counterplay:'La carlingue reste exposée durant le refroidissement.'
      });
      const links=[[from,to]];
      // A close-range follow-up must not overshoot the opponent. Keep the
      // ranged specials available as standalone moves at their useful distance.
      const closeFollow={
        core__skull_mist:'light',
        pass19__mortar_survive:'low',
        pass19__frostbite_survive:'specialForward'
      }[f.uid];
      for (const [a,prior] of c.links || []) {
        const b=closeFollow && a==='heavy' && prior==='special' ? closeFollow : prior;
        if (moves[a]?.kind==='mobility' || !moves[a] || !moves[b]) continue;
        if (!links.some(l=>l[0]===a && l[1]===b)) links.push([a,b]);
      }
      const resource={...c.resource}, passive={...c.passive};
      if (f.uid.startsWith('npc53__')) {
        if (resource.label==='CARTOUCHES DE QUIET') resource.label='RÉSERVE DE PRÉCISION';
        if (resource.label==='TEMPÉRATURE VULCAN') resource.label='SURCHAUFFE';
        if (f.uid==='npc53__end_parrot_mgs3') {
          resource.label='SOUFFLE';
          passive.desc='Le guet révèle le camouflage. Le prochain contact sur la cible marquée gagne 12 % et consomme le repère.';
        }
      }
      const role=machineRoles[f.uid]||c.role;
      if(machineRoles[f.uid]&&resource.label==='PRESSION BIO-MÉCANIQUE')
        resource.label=/hammerhead|slider/.test(f.uid)?'CHALEUR DES TURBINES':'SURCHAUFFE';
      f.combat={...c,role,resource,passive,moves,links,signature:row.signature};
    }
  }

  // Some native weapon sockets predate signatures. Project their pinned
  // profile through the very same installer, then compare the entire result.
  // Never infer the expected values from the fighter currently on screen.
  const projected=new Map();
  function matchesReview(uid,combat,expected,canonical,slot,expectedMove,...moves) {
    if (!entries.has(uid) || !combat?.signature || !expected) return false;
    let snapshot=projected.get(expected);
    if (!snapshot || snapshot.uid!==uid) {
      const base=JSON.parse(expected),fighter={uid,combat:JSON.parse(expected)};
      install([fighter]);
      snapshot={uid,base,styled:fighter.combat,profile:canonical(fighter.combat)};
      projected.set(expected,snapshot);
    }
    if (canonical(combat)!==snapshot.profile) return false;
    if (!slot) return !moves.length;
    return !!expectedMove && canonical(snapshot.base.moves[slot])===expectedMove &&
      moves.every(move=>canonical(move)===canonical(snapshot.styled.moves[slot]));
  }

  // The engine calls this only on clean melee contacts. No timer or bonus is
  // held by the shared fighter definition. Team members keep separate cooldowns.
  function contact(s,p,d,attack,hooks) {
    const sig=p.f.combat.signature;
    if (!sig || p.life<=0 || d.life<=0 || p.cooldowns.signature>0) return;
    const id=hooks.actorKey(d);
    if (attack.name===sig.from) attack.signatureTarget=id;
    if (attack.name!==sig.to || attack.followTarget!==id || attack.signatureDone) return;
    attack.signatureDone=true;
    const extend=(target,key,t)=>{if(!target[key] || target[key].t<t) target[key]={t};};
    const r=p.f.combat.resource;
    const facing=d.x>=p.x ? 1 : -1;
    switch(sig.bonus) {
      case 'elan':
        p.x=hooks.actorX(s,p,p.x+facing*Math.min(24,Math.max(0,Math.abs(d.x-p.x)-52)));
        break;
      case 'retrait': p.x=hooks.actorX(s,p,p.x-facing*42);break;
      case 'garde': p.guard=Math.min(100,p.guard+18);break;
      case 'jauge': p.meter=Math.min(100,p.meter+10);break;
      case 'reserve': {
        const amount=Math.ceil(r.max/5);
        p.r=['heat','cost'].includes(r.kind)?Math.max(0,p.r-amount):Math.min(r.max,p.r+amount);
        break;
      }
      case 'soin': hooks.heal(s,p,160);break;
      case 'lecture':
        delete d.buffs.cloak;
        extend(d.statuses,'marked',120);
        d.statuses.marked.contactUntil=s.frame+120;
        break;
      case 'pression': d.guard=Math.min(d.guard,Math.max(1,d.guard-16));break;
      case 'rupture': d.vx=facing*11;break;
      case 'ralentir': extend(d.statuses,'slow',90);break;
      case 'rebond':
        if (d.comboHits<4) {d.vy=-6;d.onGround=false;}
        break;
      case 'purge':
        delete p.statuses.slow;delete p.statuses.drowsy;delete p.statuses.marked;p.drowsy=0;break;
      case 'ouverture':
        attack.def={...attack.def,recovery:Math.max(0,attack.def.recovery-6)};
        for (const k of ['special','specialDown','specialForward','specialBack'])
          p.cooldowns[k]=Math.max(0,(p.cooldowns[k]||0)-45);
        break;
      case 'abri':
        if (!p.buffs.armor) p.buffs.armor={t:60,hits:1};
        else p.buffs.armor.t=Math.max(p.buffs.armor.t,60);
        break;
    }
    p.cooldowns.signature=180;
    hooks.fx(s,p.x,hooks.bodyY(p,230),'text','tactical',sig.name);
    hooks.event(s,'signature',p,{uid:p.f.uid,from:sig.from,to:sig.to,bonus:sig.bonus,name:sig.name,target:d.slot});
  }
  root.CQC_STYLES=Object.freeze({names,signature,install,contact,matchesReview});
})(globalThis);
