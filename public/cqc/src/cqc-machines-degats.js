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
  // Each mount only supplies the actions listed here. A damaged autocannon
  // must not weaken a separate leg, missile pod or grappling arm.
  const inputs={H:'heavy',S:'special',F:'specialForward',B:'specialBack',D:'specialDown',X:'super'};
  const faults={
    reach:n=>'Portée −'+n+' %',
    speed:n=>'Vitesse du tir −'+n+' %',
    power:n=>'Puissance −'+n+' %',
    burst:n=>'Salve −'+n+(n===1?' tir':' tirs'),
    delay:n=>'Amorce +'+n+' images',
    guidance:()=>'Guidage perdu'
  };
  function mount(name,actions,fault,n,drive,slow,core,exposure,layout){
    const labels={
      weapon:{name,effect:faults[fault](n)},
      drive:{name:drive,effect:slow?(drive==='Relais'?'Pas et transfert':'Déplacement')+' −'+slow+' %':'Armement ralenti de 6 images'},
      core:{name:core,effect:'Dégâts reçus +'+exposure+' points'}
    };
    return {labels,slots:[...actions].map(a=>inputs[a]),fault,n,slow,exposure,layout};
  }
  // Authored for the actual combat kits. Last three pairs are attachment
  // points in percent of the right-facing body (left to right, feet to top).
  // Veilbreak uses its separate normalized rig points below.
  const rigs={
    vb_enemy_tripod_tug:mount('Treuil','SX','reach',26,'Trépied',28,'Attelage',11),
    vb_enemy_ceiling_crawler:mount('Sonde','SX','reach',21,'Crochets',34,'Carapace',10),
    vb_enemy_hover_lens:mount('Optique','SX','delay',8,'Turbines',35,'Capteur',14),
    vb_enemy_tracked_shield:mount('Lame','SX','power',35,'Chenilles',40,'Pavois',9),
    vb_enemy_countermine_beetle:mount('Éjecteur','SX','speed',25,'Pattes',25,'Magasin',16),
    vb_enemy_harpoon_drone:mount('Harpon','SX','speed',32,'Rotors',32,'Bobine',13),
    vb_enemy_fixed_sentry:mount('Chargeur','SX','burst',1,'Servomoteur',0,'Affût',15),
    vb_enemy_courier_scanner:mount('Balise','SX','delay',6,'Propulseur',38,'Cache',12),
    vb_boss_stilt_04:mount('Portique','SX','reach',20,'Vérins',27,'Tablier',10),
    vb_boss_umbra_r1:mount('Purgeur','SX','speed',24,'Transmission',26,'Réservoir',11),
    vb_boss_cinder_pump:mount('Pompe','SX','burst',1,'Pistons',28,'Chaudière',15),
    vb_boss_rail_warden:mount('Canon','SX','delay',10,'Bogies',35,'Culasse',11),
    vb_boss_aerie_09:mount('Tourelle','SX','burst',1,'Rotors',33,'Cellule',13),
    vb_boss_counterweight:mount('Pince','SFX','reach',24,'Palan',26,'Suspente',12),
    vb_boss_rime_cask:mount('Injecteur','SX','speed',28,'Train',32,'Cuve',15),
    vb_boss_drydock_goliath:mount('Détonateur','SX','delay',12,'Jambes',30,'Cabine',14),
    vb_boss_spanbreaker:mount('Cisailles','SX','reach',23,'Axes',25,'Traverse',9),
    vb_boss_bellwether_vt6:mount('Râtelier','SX','burst',1,'Nacelles',38,'Soute',13),
    vb_boss_custodian_k8:mount('Percuteur','SX','speed',30,'Genoux',30,'Châssis',12),

    core__crying_wolf:mount('Rail dorsal','SX','delay',11,'Pattes',39,'Dos',13,[70,91,20,34,41,69]),
    core__cunningham:mount('Laser','SX','delay',8,'Sustentation',31,'Plateforme',12,[51,66,34,17,50,42]),
    core__blade_wolf:mount('Scie','HDX','reach',25,'Jarrets',35,'Échine',14,[62,91,21,31,43,78]),
    core__khamsin:mount('Hache','S','reach',31,'Hanches',33,'Habitacle',10,[78,65,21,32,36,81]),
    core__bloody_brad:mount('Pistons','HSBX','power',32,'Genoux',28,'Plastron',11,[87,74,25,25,45,63]),
    core__bigboss_sr:mount('Poing','HSBX','power',29,'Vérins',31,'Cuirasse',12,[83,57,51,31,66,71]),
    archive__dwalker:mount('Tourelle','SX','delay',9,'Jambes',35,'Poste',14,[80,82,28,34,32,72]),
    archive__walker_gear:mount('Chargeur','SX','burst',2,'Genoux',30,'Châssis',13,[75,82,51,23,37,62]),
    archive__virgil_at9:mount('Émetteur','SX','delay',7,'Socle',24,'Processeur',14,[55,81,48,13,51,55]),
    completion__mk2_mgs4:mount('Sonde','SX','reach',28,'Pattes',32,'Batterie',15,[57,85,27,32,43,57]),
    completion__mk3_mgs4:mount('Électrode','SX','reach',24,'Moteurs',37,'Cellule',16,[66,87,37,29,60,55]),
    completion__gekko_mgs4:mount('Mitrailleuse','S','burst',2,'Tendons',37,'Coque',12,[82,84,21,36,46,80]),
    completion__dwarf_gekko_mgs4:mount('Électrode','SX','power',37,'Articulations',40,'Optique',16,[64,85,28,21,49,39]),

    npc53__jd_ai_mgs4:mount('Émission','X','burst',2,'Relais',37,'Concentrateur',15,[89,59,76,12,50,49]),
    npc53__gw_ai_mgs4:mount('Filtre','SDX','delay',7,'Relais',34,'Mémoire',12,[57,74,47,24,44,48]),
    npc53__tj_ai_mgs4:mount('Liaison','SX','speed',25,'Relais',30,'Matrice',14,[89,70,12,32,51,49]),
    npc53__tr_ai_mgs4:mount('Impulsion','SX','delay',10,'Relais',41,'Anneau',10,[79,78,27,26,50,50]),
    npc53__al_ai_mgs4:mount('Faisceau','SDX','speed',32,'Relais',36,'Collecteur',13,[91,54,49,17,51,56]),
    npc53__reptile_pod_pw:mount('Salve','X','burst',1,'Relais',30,'Capsule',14,[25,80,54,18,55,49]),
    npc53__avian_pod_pw:mount('Onde','SX','speed',28,'Relais',39,'Capsule',11,[71,36,35,15,34,69]),
    npc53__arthropod_pod_pw:mount('Liaison','SDX','delay',9,'Relais',35,'Capsule',12,[27,82,61,17,59,52]),
    npc53__mammal_pod_pw:mount('Signal','SDX','power',28,'Relais',28,'Capsule',13,[28,44,56,19,58,66]),

    pass19__gekko_suicide_mgs4:mount('Charge','SX','power',35,'Tendons',32,'Amorce',16,[74,78,25,32,40,78]),
    pass19__gekko_missile_mgs4:mount('Lanceur','S','delay',12,'Jambes',28,'Ogives',15,[79,86,26,34,43,80]),
    pass19__gekko_mgr:mount('Chargeur','F','burst',1,'Tendons',34,'Coque',10,[79,84,43,26,37,77]),
    pass19__dwarf_gekko_trenchcoat_mgs4:mount('Contact','S','reach',25,'Appuis',34,'Colonne',14,[73,57,45,21,45,73]),
    pass19__dwarf_gekko_humanoid_mgr:mount('Contact','S','reach',29,'Appuis',37,'Jonction',15,[86,70,43,25,48,53]),
    pass19__fenrir_mgr:mount('Rail','SX','delay',9,'Jarrets',38,'Échine',13,[61,43,39,13,52,30]),
    pass19__raptor_mgr:mount('Lanceur','SX','speed',30,'Hanches',33,'Capteur',13,[55,91,32,30,51,66]),
    pass19__mastiff_mgr:mount('Grenadier','SX','delay',11,'Genoux',29,'Thorax',11,[26,63,29,24,49,67]),
    pass19__slider_mgr:mount('Râtelier','FX','burst',1,'Ailes',42,'Turbine',14,[68,48,33,51,51,39]),
    pass19__hammerhead_mgr:mount('Viseur','D','guidance',0,'Rotor',36,'Moteur',12,[65,25,49,79,41,55]),
    pass40__raiden_r00:mount('Lame','HSX','reach',20,'Vérins',28,'Plastron',12,[36,43,38,25,49,71])
  };
  // Surface responses are art direction, not extra hit-point modifiers.
  // Weapon cover, drive housing and hull in that order. Steel folds, alloy
  // tears, composite layers split, lenses craze, projection nodes lose sync.
  const surfaces={S:'steel',A:'alloy',C:'composite',L:'lens',P:'projection'};
  const skins={
    vb_enemy_tripod_tug:'SSA',vb_enemy_ceiling_crawler:'ASC',vb_enemy_hover_lens:'LAL',
    vb_enemy_tracked_shield:'SSS',vb_enemy_countermine_beetle:'SCA',vb_enemy_harpoon_drone:'SAA',
    vb_enemy_fixed_sentry:'SAS',vb_enemy_courier_scanner:'LAC',
    vb_boss_stilt_04:'SSS',vb_boss_umbra_r1:'ASC',vb_boss_cinder_pump:'SSA',
    vb_boss_rail_warden:'SSS',vb_boss_aerie_09:'SCA',vb_boss_counterweight:'SSA',
    vb_boss_rime_cask:'ASS',vb_boss_drydock_goliath:'ASS',vb_boss_spanbreaker:'SSS',
    vb_boss_bellwether_vt6:'ACA',vb_boss_custodian_k8:'SCS',
    core__crying_wolf:'SCC',core__cunningham:'LAA',core__blade_wolf:'SCA',
    core__khamsin:'SSL',core__bloody_brad:'SCC',core__bigboss_sr:'SAS',
    archive__dwalker:'SAA',archive__walker_gear:'SSA',archive__virgil_at9:'LAS',
    completion__mk2_mgs4:'LAC',completion__mk3_mgs4:'AAC',completion__gekko_mgs4:'SCS',
    completion__dwarf_gekko_mgs4:'ACL',
    npc53__jd_ai_mgs4:'PPP',npc53__gw_ai_mgs4:'PPP',npc53__tj_ai_mgs4:'PPP',
    npc53__tr_ai_mgs4:'PPP',npc53__al_ai_mgs4:'PPP',npc53__reptile_pod_pw:'LAS',
    npc53__avian_pod_pw:'LAC',npc53__arthropod_pod_pw:'LAS',npc53__mammal_pod_pw:'LAA',
    pass19__gekko_suicide_mgs4:'ACA',pass19__gekko_missile_mgs4:'SCS',pass19__gekko_mgr:'SCS',
    pass19__dwarf_gekko_trenchcoat_mgs4:'ACC',pass19__dwarf_gekko_humanoid_mgr:'ACA',
    pass19__fenrir_mgr:'SCA',pass19__raptor_mgr:'SCL',pass19__mastiff_mgr:'SCC',
    pass19__slider_mgr:'ACA',pass19__hammerhead_mgr:'LCA',pass40__raiden_r00:'SCC'
  };
  // Also available for cosmetic wear in a match without subsystem failures.
  // Returning snapshots keeps the stored contacts private to the solver.
  function coating(id,f){
    return skins[id]==='PPP'&&f.costume==='oc-metalgear-archive'?'LAS':skins[id];
  }
  // A beam, a wheel, a sensor and a hatch on one chassis have different
  // cross-sections. A full-size plate on the thin Stilt boom used to jump
  // to the nearest counterweight or the shoulder instead of riding the arm.
  const plateFit={
    vb_boss_stilt_04:[.24,.39,.78],vb_boss_aerie_09:[.42,.82,1],
    vb_enemy_countermine_beetle:[.65,.85,1],vb_enemy_harpoon_drone:[.64,1,.95],
    vb_enemy_courier_scanner:[.65,1,1],completion__dwarf_gekko_mgs4:[.58,.63,.94],
    core__blade_wolf:[.7,.86,1],core__khamsin:[.72,1,1],
    pass19__slider_mgr:[.68,.74,.85],pass19__hammerhead_mgr:[.61,.64,1]
  };
  function hull(a){
    const p=a.actor,f=p?.f;
    if(!f)return null;
    const id=Object.hasOwn(skins,f.uid)?f.uid:f.id;
    if(!Object.hasOwn(skins,id))return null;
    const record=workshop.get(p);
    const active=record&&record.owner===a.state&&enabled(record.owner)&&record.round===a.state.round;
    const locations=anchors(a,rigs[id]);
    return keys.map((key,i)=>{
      const [u,v,angle=0]=locations[i],part=active&&record.parts[key];
      const hit=part?.impact;
      const segment=part?.loss&&fragments.get(part.loss);
      const latest=segment?.latest,flight=segment?.flight;
      const at=latest&&latest.frame===a.state.frame&&latest.key===poseKey(a)&&latest.offset;
      const socket=at?{x:a.x+(a.face*(u-(a.pivot??.5))+at.dx)*a.width,
        y:a.y+(at.dy-v)*a.height}:null;
      return {key,u,v,angle,socket,fit:plateFit[id]?.[i]??1,material:surfaces[coating(id,f)[i]],name:rigs[id].labels[key].name,
        wear:part?1-part.hp/part.max:null,broken:!!part?.loss,loss:part?.loss?{...part.loss,
          origin:flight?{x:flight.x,y:flight.y,angle:flight.angle}:null}:null,
        hit:hit?{...hit}:null};
    });
  }
  function profile(s,p){
    // v1 and unversioned replays retain the old, uniform rules.
    if((s.options.machineDamageVersion??(s.options.replay?1:2))!==2)return null;
    return rigs[p.f.uid]||rigs[p.f.id]||null;
  }
  function disable(m,rig){
    switch(rig.fault){
      case 'reach':return {reach:Math.max(1,Math.round((m.reach||100)*(100-rig.n)/100))};
      case 'speed':return {speed:(m.speed||15)*(100-rig.n)/100};
      case 'power':return {damage:Math.max(1,Math.round(m.damage*(100-rig.n)/100))};
      case 'burst':return {count:Math.max(1,(m.count||1)-rig.n)};
      case 'delay':return {startup:m.startup+rig.n};
      case 'guidance':return {homing:0};
    }
  }
  function reset(s,p){
    if(original.has(p.f))p.f=original.get(p.f);
    if(!eligible(p.f)){workshop.delete(p);return;}
    const parts={};
    for(const key of keys){
      const max=Math.max(1,Math.round(p.max*specs[key].percent/100));
      parts[key]={max,hp:max};
    }
    const record={rig:profile(s,p),owner:s,round:s.round,frame:s.frame,parts,view:null};
    workshop.set(p,record);
    return record;
  }
  // Each fighter owns a derived moveset after a break. Existing attacks and
  // rounds already in flight retain the exact definition they started with.
  function refit(p,r){
    const {rig}=r,gun=!r.parts.weapon.hp,slow=!r.parts.drive.hp&&(rig||fixed(p));
    if(!gun&&!slow)return;
    const mask=Number(gun)+2*Number(!!slow);
    if(r.fit===p.f&&r.mask===mask)return;
    const base=original.get(p.f)||p.f;
    const moves={...base.combat.moves};
    for(const [slot,m] of Object.entries(moves)){
      const armed=m.damage>0&&(m.kind==='projectile'||slot.startsWith('special')||slot==='super');
      if(gun&&(rig?rig.slots.includes(slot)&&m.damage>0:armed)){
        const fault=rig?disable(m,rig):{damage:Math.max(1,Math.round(m.damage*70/100))};
        moves[slot]={...m,...fault};
      }
      if(!slow)continue;
      if(fixed(p)){
        if(armed)moves[slot]={...moves[slot],startup:moves[slot].startup+6};
      }else if(m.travel||m.blink){
        // Keep retreat direction. Pushback and jumping never use this path.
        const action=moves[slot]={...moves[slot]};
        if(m.travel)action.travel=m.travel*(100-rig.slow)/100;
        if(m.blink)action.blink=Math.round(m.blink*(100-rig.slow)/100);
      }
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
    part.impact={frame:s.frame,tag:move.tag,amount:n,face:p.face,x:p.x,y:p.y};
    if(!part.hp)return;
    part.hp=Math.max(0,part.hp-n);
    r.view=null;r.damaged=true;
    if(part.hp)return;
    part.loss={frame:s.frame,x:p.x,y:p.y,face:p.face,vx:p.vx||0,vy:p.vy||0};
    const {name,effect}=condition(p)[key];
    p.feedback=name.toUpperCase()+' HORS SERVICE · '+effect;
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
        const {name,effect}=(r.rig?.labels||specs)[key],{hp,max}=r.parts[key];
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
        return condition(p)?.core.broken?Math.round(scale*100+(workshop.get(p).rig?.exposure??12))/100:scale;
      },
      movementScale(p){
        const scale=pace?.call(base,p)??1;
        return condition(p)?.drive.broken?Math.min(scale,(100-(workshop.get(p).rig?.slow??30))/100):scale;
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
  // Follow the same joint matrices and native camera used to paint a rig.
  // Source pixels are never edited. The remaining actors use pose silhouettes.
  const mounts={
    archive__dwalker:['gun','near_lower','hull'],
    archive__walker_gear:['gun','near_lower','hull'],
    archive__virgil_at9:['top_cap','pedestal','body'],
    completion__mk2_mgs4:['camera','near_lower','hull'],
    completion__mk3_mgs4:['camera','near_lower','hull'],
    completion__gekko_mgs4:['gun','near_upper','hull'],
    // The first two arms support the sphere. The raised electrode is on
    // arm 2, not the forearm that is rotated 62 degrees to meet the floor.
    completion__dwarf_gekko_mgs4:['arm2_forearm','arm1_forearm','sphere'],
    core__khamsin:['chainsaw_axe_head','near_upper','hull'],
    pass19__gekko_suicide_mgs4:['optic','near_upper','hull'],
    pass19__gekko_missile_mgs4:['paired_missile_pod','near_upper','hull'],
    pass19__gekko_mgr:['machinegun','near_upper','hull'],
    pass19__dwarf_gekko_trenchcoat_mgs4:['near_forearm','near_lower','coat'],
    pass19__dwarf_gekko_humanoid_mgr:['near_forearm','near_lower','upper_unit'],
    pass19__hammerhead_mgr:['gun','rotor','fuselage']
  };
  const relay=['network_projection','network_projection','network_projection'];
  const capsule=['casing','lower_cap','casing'];
  const bones=new Map(),placed=new WeakMap(),drawn=new WeakMap();
  // The quadrupeds have their own solvers. Consume the joints of this draw,
  // never resample their owner-dependent gait from the effects pass.
  function capture(motion,height,points){
    if(motion&&height>0)drawn.set(motion,{height,points});
  }
  // The chosen cell may have a different pivot from the standing source.
  // Cache only the metadata on this draw's motion object. In particular do
  // not restart a walk clock or resample a one-tick transition for a decal.
  const cells=new WeakMap();
  function captureFrame(motion,entry,selected,mirror,scale){
    if(motion&&selected?.frame&&scale>0&&Object.hasOwn(skins,entry.uid)){
      cells.set(motion,{entry,frame:selected.frame,action:selected.action,index:selected.index,mirror,scale});
    }
  }
  // Coordinates in percent of the trimmed, right-facing painted cell.
  // These follow the re-drawn assemblies, including the raised/stowed axe,
  // the tilted capsules, the folded wing and the deployed telescopic camera.
  // A missing value retains the corresponding neutral mount.
  const stalk={
    idle:[69,93],walk:[72,89],guard:[80,91],crouch:[78,81],
    attack:[80,84,29,25,42,60],hit:[31,89],ko:[84,21,24,23,54,46]
  };
  const biped={
    attack:[65,87,22,32,40,78],hit:[57,91,36,33,32,64],ko:[77,42,25,24,51,55]
  };
  const contact={
    idle:[77,47,38,19,51,64],guard:[73,62],crouch:[53,20],
    attack:[77,76,34,26,47,65],ko:[34,17,68,64,28,43]
  };
  // In the non-articulated cuts of the original quadruped, the tail can
  // occupy half the cell. The saw hinge, rear knee and back are three
  // different bearings. The last number is the rail angle in degrees.
  // Each camera is hand painted. Both sets use forward-facing coordinates.
  const wolfLeft={
    jump:[[56,70,25,29,47,48,35],[61,70,28,33,50,48,24],[40,61,20,30,42,42,30]],
    hit:[[54,84,15,40,45,60,35]],
    throw:[[54,67,17,37,40,48,42],[50,77,19,29,39,52,19],[52,75,21,35,46,44,37]],
    shoot:[[58,58,18,29,44,40,31],[54,69,25,24,46,46,-14],[46,72,15,39,40,50,41]],
    ko:[[50,76,13,28,49,40,22]]
  };
  wolfLeft.recover=[wolfLeft.hit[0],wolfLeft.ko[0],wolfLeft.throw[2]];
  const wolfRight={
    jump:[[37,64,33,35,59,48,-10],[50,69,25,30,58,55,-21],[46,58,16,26,58,42,0]],
    hit:[[42,77,19,26,50,51,36]],
    throw:[[38,66,22,30,55,56,-29],[41,70,17,27,55,56,-21],[51,75,20,32,55,51,31]],
    shoot:[[48,78,17,31,52,49,16],[53,66,22,25,54,45,-8],[54,79,16,35,56,53,28]],
    ko:[[42,68,17,27,55,54,-23]]
  };
  wolfRight.recover=[wolfRight.hit[0],wolfRight.ko[0],wolfRight.throw[0]];
  // A low kick extends the shoe beyond the forward piston. The exposed
  // wrist remains above the knee, including in the tailored outfit.
  const pistons={
    guard:[[77,77]],crouch:[[79,62]],jump:[[83,63,38,24,50,64]],walk:[[68,63]],
    punch:[[80,70],[91,78],[76,75]],heavy:[[80,69],[91,78],[68,70]],
    low:[[81,67],[53,58,24,25,33,67],[78,64]],throw:[[76,62],[82,61],[76,66]],
    charge:[[81,58],[89,76],[74,63]],brace:[[74,68],[62,76]],
    stomp:[[61,76],[78,53]],recover:[[65,70],[78,46]]
  };
  const formalPistons={
    idle:[[81,46]],jump:[[83,46]],walk:[[88,52]],
    low:[[84,64],[52,61,22,19,31,63],[81,75]],
    brace:[[82,73],[82,21,24,25,52,59]],recover:[[54,12,23,20,50,61],[79,70]],
    ko:[[88,23,25,39,63,67]]
  };
  const dorsalRight={
    guard:[[61,78]],low:[[65,73],[71,77],[65,74]],throw:[[66,78],[68,73]],
    recover:[[69,86],[65,75]],ko:[[65,67,17,31,40,63]]
  };
  function originalSeat(uid,face,action,index){
    if(uid==='core__blade_wolf')return (face===1?wolfRight:wolfLeft)[action]?.[index];
    if(uid==='core__crying_wolf'&&face===1)return dorsalRight[action]?.[index];
    if(uid==='core__bloody_brad'){
      if(action==='hit')return face===1?[80,71]:[53,71];
      if(action==='ko')return face===1?[60,77,66,42,26,59]:[54,76,63,52,25,32];
      if(action==='low'&&index===1&&face===1)return [46,73,27,30,21,59];
      return pistons[action]?.[index];
    }
  }
  const seats={
    core__khamsin:{
      idle:[78,54],walk:[79,54],guard:[81,84],crouch:[80,21],
      attack:[79,23,25,29,43,69],hit:[78,82],ko:[80,14,24,23,44,55]
    },
    core__blade_wolf:{
      idle:[66,74,21,26,49,42],walk:[65,72,19,29,48,42],guard:[70,78],
      crouch:[65,64],attack:[67,67,20,27,51,46],hit:[56,81],ko:[59,69,21,24,47,42]
    },
    core__bigboss_sr:{attack:[86,73,43,32,49,64],ko:[67,16,24,25,52,55]},
    core__bloody_brad:{attack:[83,79,22,25,45,68],ko:[46,18,68,51,24,59]},
    archive__dwalker:{hit:[61,85],ko:[83,25,22,31,42,66]},
    archive__walker_gear:{attack:[78,69],ko:[81,26,23,29,35,59]},
    archive__virgil_at9:{
      walk:[62,80,40,15],attack:[74,81,31,15],hit:[32,81,68,18],ko:[85,54,18,52,50,53]
    },
    completion__mk2_mgs4:stalk,completion__mk3_mgs4:stalk,
    completion__gekko_mgs4:biped,
    // The launcher, charge and machine gun fold towards different parts of
    // the hull on collapse. None is carried by the outstretched front foot.
    pass19__gekko_suicide_mgs4:{ko:[32,77,54,26,20,42]},
    pass19__gekko_missile_mgs4:{ko:[51,80,54,24,27,42]},
    pass19__gekko_mgr:{...biped,ko:[41,71,65,28,24,46]},
    completion__dwarf_gekko_mgs4:{
      crouch:[64,77,26,21,50,48],attack:[70,86,24,25,45,52],hit:[21,74],ko:[78,29,18,23,49,47]
    },
    pass19__dwarf_gekko_trenchcoat_mgs4:contact,pass19__dwarf_gekko_humanoid_mgr:contact,
    pass19__fenrir_mgr:{idle:[62,87,20,20,42,60],attack:[63,88,22,29,42,57],ko:[71,66,21,23,39,45]},
    pass19__raptor_mgr:{hit:[35,82],ko:[65,72,30,18,47,41]},
    pass19__mastiff_mgr:{attack:[22,79,42,21,57,58],ko:[17,43,72,56,39,65]},
    pass19__hammerhead_mgr:{attack:[76,25,62,70,43,50],hit:[82,68,50,80],ko:[74,18,43,58]},
    pass19__slider_mgr:{
      idle:[76,46,26,47,51,39],walk:[76,43,26,69],guard:[26,31,72,58],attack:[69,36,26,58,51,45],
      hit:[78,43,23,42],ko:[71,44,26,40]
    },
    pass40__raiden_r00:{attack:[67,72,33,22,49,58],ko:[51,31,75,48,25,43]},
    npc53__reptile_pod_pw:{attack:[55,76,32,21],hit:[28,73,73,23],ko:[13,21,82,52]},
    npc53__avian_pod_pw:{attack:[54,42,32,19,51,70],ko:[31,60,14,35,61,49]},
    npc53__arthropod_pod_pw:{attack:[49,79,32,22],hit:[29,75,71,24],ko:[20,28,81,52]}
  };
  function painted(a,layout){
    const p=a.actor,f=p.f,cell=cells.get(a.nativePose?.nativeSpriteMotion);
    const source=cell||root.CQC_PASS19_VERSUS_SPATIAL?.selectedSource?.(p,a.state.frame,true);
    if(!source)return layout;
    const {entry,frame,action}=source;
    const mirror=cell?.mirror??(a.face!==entry.facing&&(!entry.oppositeActions||frame.reflected===true));
    const pivot=mirror?1-frame.pivot[0]:frame.pivot[0];
    const scale=cell?.scale??a.height/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||frame.rect[3]);
    const w=frame.rect[2]*scale/a.width,h=frame.rect[3]*scale/a.height;
    const alternative=f.costume&&f.costume!=='original';
    const index=source.index??0;
    const override=!alternative?originalSeat(f.uid,a.face,action,index):
      f.uid==='core__bloody_brad'&&f.costume==='tuxedo'?formalPistons[action]?.[index]:seats[f.uid]?.[action];
    return layout.map(([u,v],i)=>{
      if(override?.length>i*2){u=override[i*2]/100;v=override[i*2+1]/100;}
      if(i===1&&f.costume==='oc-metalgear-archive'&&f.uid.startsWith('npc53__')){u=.25;v=.20;}
      const xy=[.5+(u-.5+a.face*(.5-pivot))*w,(v+frame.pivot[1]-1)*h];
      if(i===0&&override?.length===7)xy.push(override[6]*Math.PI/180);
      return xy;
    });
  }
  function articulated(a,layout){
    const api=root.CQC_PASS18_MACHINES,solver=root.CQC_MACHINE_PARTS;
    const f=a.actor.f,uid=f.uid,face=a.face;
    if(!a.nativePose||!a.height||!a.width)return layout;
    const prior=placed.get(a);
    if(prior?.pose===a.nativePose&&prior.frame===a.state.frame&&prior.face===face&&prior.costume===f.costume)return prior.points;
    const remember=points=>{
      placed.set(a,{pose:a.nativePose,frame:a.state.frame,face,costume:f.costume,points});
      return points;
    };
    const native=drawn.get(a.nativePose.nativeSpriteMotion);
    if(native)return remember(native.points.map(([x,y,angle=0])=>
      [.5+face*x*a.height/(native.height*a.width),-y/native.height,face*angle]));
    // An alternate sheet keeps the original physical identity for combat.
    // Its painted cells have their own pivots and cannot follow the old bones.
    if(root.CQC_PASS19_MACHINE_COSTUME_ROUTING?.native?.(f))return remember(painted(a,layout));
    const names=mounts[uid]||(skins[uid]==='PPP'?relay:uid?.endsWith('_pod_pw')?capsule:null);
    if(!names)return uid==='core__cunningham'?layout:remember(painted(a,layout));
    if(!api?.inspectPlayablePose||!solver?.pose)return layout;
    const id=api.physical(a.actor.f,face),box=id&&api.bounds(id);
    if(!box?.height)return layout;
    // Keep only the reference pose, once per authored camera. No image handles.
    let reference=bones.get(id);
    if(!reference){
      const camera=api.originalRigSnapshot(uid)?.cameras.find(cam=>cam.sourceRigID===id);
      if(!camera)return layout;
      const def=camera.definition,byId=new Map(def.parts.map(part=>[part.id,part]));
      const rig={...def,order:def.order.map(name=>byId.get(name))};
      reference={rig,rest:solver.pose(rig,{origin:[0,0]})};
      bones.set(id,reference);
    }
    const pose=api.inspectPlayablePose(a.actor.f,face,1,a.nativePose);
    if(!pose)return layout;
    const live=solver.pose(reference.rig,pose),size=a.height/box.height;
    // A single, unreflected camera is shared by the radial and projection
    // rigs. Changing sides must not teleport the plate to another limb.
    const facing=api.physical(f,1)===api.physical(f,-1)?1:face;
    const points=layout.map(([u,v],i)=>{
      if(uid==='completion__dwarf_gekko_mgs4'){
        if(i===0){u=.67;v=.77;}else if(i===1){u=.74;v=.21;}
      }
      const key=names[i],m=reference.rest.get(key)?.matrix,n=live.get(key);
      if(!m||!n?.visible||n.opacity<.65)return [u,v];
      const det=m[0]*m[3]-m[1]*m[2];
      if(Math.abs(det)<1e-8)return [u,v];
      const x=box.left+box.width*.5+facing*(u-.5)*a.width/size-m[4];
      const y=box.top+box.height*(1-v)-m[5];
      const dx=(x*m[3]-y*m[2])/det,dy=(y*m[0]-x*m[1])/det,b=n.matrix;
      const tx=dx*b[0]+dy*b[2]+b[4],ty=dx*b[1]+dy*b[3]+b[5];
      const angle=Math.atan2(b[1]*m[0]-b[0]*m[1],b[0]*m[0]+b[1]*m[1]);
      return [.5+face*(tx-box.left-box.width*.5)*size/a.width,(box.top+box.height-ty)/box.height,face*angle];
    });
    return remember(points);
  }
  // Veilbreak publishes the local attachment points from its actual draw.
  // Three multipart rigs expose the solver itself. Reuse the rendered pose,
  // including the current boss phase, instead of sampling another pose.
  function anchors(a,rig){
    const id=a.actor.f.id;
    if(rig?.layout)return articulated(a,[0,2,4].map(i=>[rig.layout[i]/100,rig.layout[i+1]/100]));
    const fallback=layouts[id]||defaults;
    if(!root.VeilbreakMachinery?.pose||!rig)return fallback;
    let joints,w,h;
    const live=root.VeilbreakMachinery.mounts?.(a.actor,a.state.frame);
    if(live?.pins.length)return fallback.map((point,i)=>live.pins[i]||point);
    const pose=()=>live?.pose||root.VeilbreakMachinery.pose(a.actor,a.width,a.height,a.state.frame,0,a.view?.reducedMotion);
    if(id==='vb_boss_drydock_goliath'&&root.VeilbreakGoliath){
      const {tip,base,legs,y}=root.VeilbreakGoliath.layout(pose());
      w=1756;h=879;
      joints=[{x:base.x*.35+tip.x*.65,y:base.y*.35+tip.y*.65,angle:Math.atan2(tip.y-base.y,tip.x-base.x)},
        legs[3].root,{x:808,y:387+y}];
    }else if(id==='vb_boss_custodian_k8'&&root.VeilbreakCustodian){
      const {wrist,legs,y,shift,theta}=root.VeilbreakCustodian.layout(pose());
      w=1519;h=972;
      joints=[{...wrist,angle:theta},legs[1].bend,{x:640+shift,y:379+y}];
    }else if(id==='vb_boss_stilt_04'&&root.VeilbreakStilt){
      const {core,starboard,near}=root.VeilbreakStilt.layout(pose());
      w=1000*a.width/a.height;h=1000;
      const pin=(x,y)=>{
        const dx=(x-core.ox)*core.scale,dy=(y-core.oy)*core.scale;
        return {x:w*.47+core.x+dx*Math.cos(core.angle)-dy*Math.sin(core.angle),
          y:core.y+dx*Math.sin(core.angle)+dy*Math.cos(core.angle)};
      };
      const arm=pin(1044,647);
      // The centre of the painted beam is at (633,250) on starboard.png.
      // Its pin is (112,168). Rotate both local axes, not just its length.
      const along=(633-112)*.215,drop=(250-168)*.215;
      joints=[{x:arm.x+along*Math.cos(starboard)-drop*Math.sin(starboard),
        y:arm.y+along*Math.sin(starboard)+drop*Math.cos(starboard),angle:starboard},
        {x:w*.47-386+near.dx,y:880-near.lift},pin(550,961)];
    }
    return joints?joints.map(j=>[j.x/w,1-j.y/h,j.angle||0]):fallback;
  }
  // Restrict each plate to a solid patch of this actual pose. The matcher
  // reads no simulation values and never feeds its result back into combat.
  function socket(ctx,a,x,y,radius,used,broad=false){
    const dx=Math.round(broad?clip(a.width*.62,28,260):clip(a.width*.22,10,110));
    const dy=Math.round(broad?clip(a.height*.62,28,240):clip(a.height*.22,10,90));
    const l=Math.max(0,Math.floor(x-dx)),t=Math.max(0,Math.floor(y-dy));
    const w=Math.min(ctx.canvas.width,Math.ceil(x+dx))-l,h=Math.min(ctx.canvas.height,Math.ceil(y+dy))-t;
    if(w<3||h<3)return null;
    let data;
    try{data=ctx.getImageData(l,t,w,h).data;}catch{return null;}
    // Prefer a supported centre, even on a narrow moving bearing. A coarse
    // sampling grid alone could skip an entire boom between two rows.
    const ix=Math.floor(x)-l,iy=Math.floor(y)-t;
    if(ix>=0&&ix<w&&iy>=0&&iy<h&&data[4*(iy*w+ix)+3]>=175&&
      !used.some(pt=>(pt.x-x)**2+(pt.y-y)**2<radius*radius*.81))return {x,y};
    const step=Math.max(1,Math.ceil(radius*(broad?.14:.24)));
    let best=Infinity,at=null;
    for(let j=step;j<h-step;j+=step)for(let k=step;k<w-step;k+=step){
      const p=4*(j*w+k)+3;
      if(data[p]<175||used.some(pt=>(pt.x-l-k-.5)**2+(pt.y-t-j-.5)**2<radius*radius*.81))continue;
      let score=(j+t-y)**2+(k+l-x)**2;
      if(score>=best)continue;
      for(const off of [step,-step,w*step,-w*step])if(data[p+4*off]<175)score+=radius*radius*.75;
      if(score>=best)continue;
      best=score;at={x:l+k+.5,y:t+j+.5};
    }
    return at;
  }
  function shape(c,r,style){
    c.beginPath();
    if(style==='hub')c.arc(0,0,r*.86,0,Math.PI*2);
    else if(style==='rail'){
      c.moveTo(-r,-.35*r);c.lineTo(.65*r,-.5*r);c.lineTo(r,0);
      c.lineTo(.65*r,.5*r);c.lineTo(-r,.35*r);
    }else{
      c.moveTo(-r,-.44*r);c.lineTo(-.71*r,-.73*r);
      c.lineTo(.9*r,-.73*r);c.lineTo(r,.42*r);c.lineTo(.57*r,.73*r);
      c.lineTo(-r,.73*r);
    }
    c.closePath();
  }
  function exposed(c,r,style){
    c.save();c.globalCompositeOperation='source-atop';
    shape(c,r,style);c.strokeStyle='#281e13';c.lineWidth=.25*r;c.stroke();
    c.strokeStyle='#bba074';c.lineWidth=.08*r;c.stroke();c.clip();
    c.fillStyle='#101618';c.fillRect(-r,-r,2*r,2*r);
    if(style==='signal'){
      for(let j=-3;j<=3;j++){
        c.fillStyle=j%2?'#184437':'#408361';
        c.fillRect(-r*.76,j*r*.19,r*(.62+.14*(3-j)),.06*r);
      }
    }else if(style==='hub'){
      for(let j=0;j<7;j++){
        c.fillStyle='#756656';c.fillRect(-r*.1,r*.14,r*.2,r*.57);
        c.rotate(Math.PI*2/7);
      }
      c.beginPath();c.arc(0,0,.33*r,0,Math.PI*2);
      c.fillStyle='#272525';c.fill();c.strokeStyle='#c68150';c.stroke();
    }else if(style==='rail'){
      for(const j of [-1,1]){
        c.fillStyle='#887769';c.fillRect(-r,j*r*.29-.05*r,1.66*r,.1*r);
      }
      c.fillStyle='#d57540';c.fillRect(-r,-.12*r,.85*r,.24*r);
      c.fillStyle='#c39459';c.fillRect(.3*r,-.12*r,.48*r,.24*r);
    }else{
      for(let j=-2;j<=2;j++){
        c.fillStyle=j%2?'#6c6857':'#4b4945';c.fillRect(-r,j*.24*r,2*r,.08*r);
      }
      c.fillStyle='#181818';c.fillRect(-.46*r,-r,.38*r,2*r);
      c.fillStyle=style==='core'?'#9d3829':'#b26f37';c.fillRect(-.35*r,-r,.15*r,2*r);
      c.fillStyle='#e99c55';c.fillRect(.18*r,-.47*r,.48*r,.16*r);
    }
    c.restore();
  }
  // Capture the released piece once. Launch and bounce are analytic in world
  // units so frame skips, camera changes and the actor's retreat cannot drag it.
  function release(ctx,a,i,loss,x,y,radius,angle){
    const art=root.document.createElement('canvas'),z=a.view.zoom||1;
    art.width=art.height=2*Math.ceil(radius);
    art.getContext('2d').drawImage(ctx.canvas,x-radius,y-radius,2*radius,2*radius,0,0,art.width,art.height);
    const size=radius/z,weight=clip(size/20,.6,1.5);
    const sign=loss.face*(i===0?1:-1);
    const speed=[4.3,3.8,2.7][i]/weight;
    return {
      art,size,sign,weight,angle,face:loss.face,sourceFace:a.face,
      x:loss.x+(x-a.x)/z*a.face*loss.face,
      y:loss.y+(y-a.view.toY(a.actor.y))/z,
      vx:sign*speed+clip(loss.vx,-7,7)*.23,vy:-(i===1?4:6)/weight+clip(loss.vy,-8,8)*.3
    };
  }
  function fly(c,f,view,age,style){
    if(style==='signal'){
      // A projection sheds a fading copy of its interrupted scan lines. It
      // does not acquire mass, cast sparks or bounce on the deck.
      if(age>=30)return;
      const t=age/30,r=f.size*(view.zoom||1);
      c.save();c.translate(view.toX(f.x)+r*t*f.sign,view.toY(f.y)-r*2*t);
      c.scale(f.face*f.sourceFace,1);
      c.globalAlpha=(1-t)*.78;
      c.beginPath();
      for(let j=-4;j<4;j++)c.rect(-r,j*r*.25,r*2,r*.22*(1-t));
      c.clip();c.drawImage(f.art,-r,-r,r*2,r*2);c.restore();
      return;
    }
    const gravity=.68,floor=(root.CQCCombat048Pass8?.FLOOR??568)-f.size*.75;
    const y0=Math.min(floor,f.y);
    const impact=Math.sqrt(f.vy*f.vy+2*gravity*(floor-y0));
    const time=(impact-f.vy)/gravity;
    const rebound=impact*(style==='hub'?.3:.18)/f.weight;
    const roll=clip(age-time,0,2*rebound/gravity),t=Math.min(age,time);
    const x=f.x+f.vx*(t+.48*roll);
    const y=age<=time?y0+f.vy*t+.5*gravity*t*t:floor-rebound*roll+.5*gravity*roll*roll;
    const radius=f.size*(view.zoom||1);
    c.save();
    c.translate(view.toX(x),view.toY(Math.min(floor,y)));
    c.rotate((t+.6*roll)*f.sign*.15/f.weight);
    c.globalAlpha=clip((90-age)/21,0,1);
    // Match the exact outline of the exposed socket at separation. The
    // sampled paint already contains the limb angle, so rotate only the mask.
    c.scale(f.face,1);c.rotate(f.angle);
    shape(c,radius,style);c.strokeStyle='#241e15';c.lineWidth=2;c.stroke();c.clip();
    c.rotate(-f.angle);c.scale(f.sourceFace,1);
    c.drawImage(f.art,-radius,-radius,2*radius,2*radius);
    c.restore();
  }
  function poseKey(a){
    const p=a.actor,pose=p.life<=0?'ko':p.hit?'hit':p.attack?.name||
      (p.crouch?'crouch':p.block?'block':p.onGround===false?'jump':Math.abs(p.vx)>.5?'walk':'idle');
    const hit=p.attack,cell=cells.get(a.nativePose?.nativeSpriteMotion);
    const phase=a.nativePose?.attackPhase||(hit?.def&&
      (hit.t<hit.def.startup?'startup':hit.t<hit.def.startup+hit.def.active?'active':'recovery'));
    return [p.f.costume,pose,phase,cell?.action,cell?.index,a.face].join(':');
  }
  function draw(ctx,a){
    const p=a.actor,r=workshop.get(p);
    if(!r||!enabled(r.owner)||p.buffs?.cloak||!r.damaged||!(a.height>0&&a.width>0))return;
    if(!keys.some(k=>r.parts[k].loss))return;
    const {view={},state}=a;
    const base=clip(Math.min(a.height,a.width)*.085,4,36);
    const fits=plateFit[p.f.uid]||plateFit[p.f.id];
    const positions=anchors(a,r.rig||rigs[p.f.uid]||rigs[p.f.id]);
    const key=poseKey(a),used=[],pending=[];
    const digital=coating(p.f.uid,p.f)==='PPP';
    for(let i=0;i<keys.length;i++){
      const loss=r.parts[keys[i]].loss;
      if(!loss)continue;
      const style=digital?'signal':i===1?'hub':i===2?'core':r.rig?.fault==='burst'?'box':'rail';
      const [u,v,angle=0]=positions[i],radius=Math.max(3,base*(fits?.[i]??1));
      const x0=a.x+a.face*(u-(a.pivot??.5))*a.width,y0=a.y-v*a.height;
      let fragment=fragments.get(loss);
      if(!fragment){
        fragment={sockets:new Map()};
        fragments.set(loss,fragment);
      }
      let offset=fragment.sockets.get(key);
      // A cached seat can leave its plate during recoil, a step, a folding
      // weapon or a costume change. Check the actual painted pixel and keep
      // the original reference seat for when that motion reverses.
      if(offset){
        const x=x0+offset.dx*a.width,y=y0+offset.dy*a.height;
        try{
          if(ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data[3]<175||
            used.some(pt=>(pt.x-x)**2+(pt.y-y)**2<radius*radius*.81))offset=null;
        }catch{offset=null;}
      }
      if(!offset){
        const at=socket(ctx,a,x0,y0,radius,used)||socket(ctx,a,x0,y0,radius,used,true);
        if(at){
          offset={dx:(at.x-x0)/a.width,dy:(at.y-y0)/a.height};
          if(!fragment.sockets.has(key))fragment.sockets.set(key,offset);
        }
      }
      fragment.latest={frame:state.frame,key,offset};
      const x=x0+(offset?.dx||0)*a.width,y=y0+(offset?.dy||0)*a.height;
      if(offset)used.push({x,y});
      const age=state.frame-loss.frame;
      const flying=!view.reducedMotion&&age>=0&&age<(digital?30:90)&&view.toX&&view.toY;
      if(flying&&!fragment.flight&&offset)fragment.flight=release(ctx,a,i,loss,x,y,radius,angle);
      pending.push({x,y,angle,radius,offset,style,flight:flying&&fragment.flight,age});
    }
    // Read every attachment from the clean silhouette before an ejected
    // cover can overlap the next socket or contaminate its source sample.
    for(const {x,y,angle,radius,offset,style,flight,age} of pending){
      if(flight)fly(ctx,flight,view,age,style);
      if(offset){
        ctx.save();ctx.translate(x,y);ctx.scale(a.face,1);ctx.rotate(angle);exposed(ctx,radius,style);ctx.restore();
      }
    }
  }
  root.CQC_MACHINES_DEGATS=Object.freeze({install,prepare,condition,draw,hull,capture,captureFrame,poseKey});
})(globalThis);
