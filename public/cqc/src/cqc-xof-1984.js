/* The P50 Cyprus illustration belongs to a separate 1984 roster entry.
 * Load the original PNG before the renderer takes its catalog snapshot.
 * It is never mounted on the Ground Zeroes fighter. */
(function(root){
  'use strict';
  if (root.CQC_XOF_1984) return;
  const uid='archive__xof_hospital_1984', name='XOF — HÔPITAL 1984';
  const episode='THE PHANTOM PAIN · 1984', titleId='tpp';
  const basis='Chypre, 1984. Unité XOF de l’hôpital, casque sombre, visière ambrée, masque et tenue grise.';
  const sources=[
    'https://www.creativeuncut.com/gallery-27/art/mgs5-xof-soldiers.jpg',
    'https://archive.org/download/PS4_Longplay_051_Metal_Gear_Solid_V_The_Phantom_Pain/PS4_Longplay_051_Metal_Gear_Solid_V_The_Phantom_Pain_Part_1.mp4'
  ];
  const frame = {
    file:'assets/combat-sprites-xof-1984/right.png',
    sha256:'325d1f22246b7ca211762b413fac0196bf40be9bd463de523e2238eba4f56e8f',
    rect:[268,43,567,1459], pivot:[216/567,1458/1459],
    previewDatumX:222.5, previewStatureBounds:{left:0,top:0,right:567,bottom:1459}
  };
  const limits=['Illustration du projet P50. Pose unique à droite, reflet à gauche.',
    'Échelle de présentation standard. Taille réelle et conformité exacte au jeu source non attestées.'];
  const entry = {
    uid,name,game:'Metal Gear Solid V: The Phantom Pain',incarnation:basis,
    coverage:'static-pose',facing:1,mirror:true,displayHeight:220,baseFrameHeight:1459,
    canonicalBodyAppearanceAttested:false,renderStyle:'painted',fallbackMissingActions:false,
    actions:{idle:{fps:0,loop:true,frames:[frame]}},actionMap:{},
    review:{status:'approved',reviewer:'CQC · contrôle visuel de la pose P50 et de sa transparence',
      reviewedAt:'2026-12-13',limits,sourceKind:'official-game-reference',
      sources:sources.map(url=>({url})),checks:{identity:true,costume:true,equipment:true,
        anatomicalSides:true,singleFigure:true,transparentBackground:true}}
  };
  const library=root.CQC_COMBAT_SPRITE_CATALOG;
  if (!library?.entries || library.entries[uid]) return;
  root.CQC_COMBAT_SPRITE_CATALOG={...library,entries:{...library.entries,[uid]:entry}};

  const clone=value=>JSON.parse(JSON.stringify(value));
  // Share the game's standard soldier timings. Identity, visual metadata,
  // effect IDs, finishers and saved slots always belong to the new UID.
  const templateId='npc53__mosquito_tpp';
  const commands={light:'Contact bref',heavy:'Choc de garde',low:'Balayage',throw:'Saisie',
    special:'Interception',specialDown:'Rupture de ligne',specialForward:'Percée du couloir',
    specialBack:'Décrochage',super:'Bouclage du pavillon',utility:'Reprise'};
  function presentation(base){
    const color='#45494a',accent='#d49a49';
    const visual={...clone(base.visual),primary:color,secondary:'#323736',accent,
      headgear:'helmet',hair:'none',outfit:'armor',signatureLabel:name,variant:uid};
    delete visual.npcPass;
    return {uid,id:'xof_hospital_1984',name,source:'ARCHIVE',ep:episode,titleId,
      role:'UNITÉ XOF · CHYPRE',color,accent,archetype:base.archetype,
      power:base.power,speed:base.speed,reach:base.reach,visual,combat:{key:base.combat?.key||'soldier'},bonus:true,
      playableAdaptation:true,pass19Reference:{episode,appearanceKind:'human',kit:'soldier'}};
  }
  function profile(base){
    const model=base.combat;
    const moves=clone(model.moves);
    for(const [slot,move] of Object.entries(moves)){
      Object.assign(move,{id:uid+'::'+slot,slot,name:commands[slot],lore:'adaptation'});
    }
    const combat={uid,fighterName:name,incarnation:episode,key:model.key,role:'Intervention XOF',
      resource:clone(model.resource),passive:clone(model.passive),moves,weapon:'xof-cyprus',
      links:clone(model.links),counterplay:clone(model.counterplay),evidence:'adaptation',
      basis,sources:sources.slice(),limitations:limits.slice(),
      scope:'Profil de duel CQC inspiré de la séquence de Chypre.'};
    return {...presentation(base),combat};
  }
  function install(fighters){
    if (fighters.some(f=>f.uid===uid) || root.CQC_COMBAT_SPRITES?.getEntry(uid)!==entry) return false;
    const base=fighters.find(f=>f.uid===templateId);
    if (!base?.combat?.moves) return false;
    const fighter=profile(base), wardrobe=root.CQC_PASS19_COSTUMES;
    if (wardrobe?.addRoster && root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries &&
        !root.CQC_PASS19_COSTUME_REQUEST_DATA.entries[uid]){
      wardrobe.addRoster([wardrobe.createRosterRecord({uid,name,game:episode,
        basePresentation:'nextgen',nativeBody:'sprite',referenceStatus:'p50-static-pose'})]);
    }
    fighters.push(fighter);
    // Reuse effect resources only, under separate move IDs.
    const vfx=root.CQC_PASS18_VFX_CATALOG;
    if(vfx?.versusMoveEffects && vfx.versusFighterEffects?.[templateId]){
      vfx.versusFighterEffects[uid]=clone(vfx.versusFighterEffects[templateId]);
      for(const slot of Object.keys(fighter.combat.moves)){
        const source=vfx.versusMoveEffects[templateId+'::'+slot];
        if(source)vfx.versusMoveEffects[uid+'::'+slot]={...clone(source),uid,episode,slot,
          moveName:fighter.combat.moves[slot].name};
      }
      if(vfx.counts){
        vfx.counts.versusProjectileMoves=Object.keys(vfx.versusMoveEffects).length;
        vfx.counts.projectileFighters=Object.keys(vfx.versusFighterEffects).length;
      }
    }
    return true;
  }
  // Parent menus can carry a compact profile without a local duel engine.
  // The embedded Versus still requires install() and the exact approved PNG.
  function modeFighter(fighters){
    if (fighters.some(f=>f.uid===uid) || root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[uid]!==entry ||
        (root.CQC_COMBAT_SPRITES && root.CQC_COMBAT_SPRITES.getEntry(uid)!==entry)) return null;
    const base=fighters.find(f=>f.uid===templateId);
    if (!base?.visual) return null;
    return base.combat?.moves ? profile(base) : presentation(base);
  }
  function dossier(audit,fighters){
    const title=audit.titles.find(t=>t.id===titleId);
    if (!title || !install(fighters))return false;
    if(!title.roster.includes(uid))title.roster.push(uid);
    title.fighterCount=title.roster.length;
    title.nativeLinkedCount=(title.nativeLinkedCount||0)+1;
    audit.fighterCount=fighters.length;
    audit.nativeLinkedCount=(audit.nativeLinkedCount||0)+1;
    return true;
  }
  function finishers(catalog,fighters){
    const fighter=fighters.find(f=>f.uid===uid),model=catalog.profiles[templateId];
    if (!fighter || !model || catalog.profiles[uid])return;
    const labels=['Sortie du pavillon','Coupure du relais','Corridor fermé','Fin de transmission'];
    const finishers=model.finishers.map((m,i)=>({
      ...clone(m),id:uid+'::finisher'+(i+1),name:labels[i],loreBasis:basis,
      description:'Conclusion de duel créée pour la simulation de Chypre.',
      sourceMoves:[commands[['super','specialDown','specialForward','throw'][i]]],
      canonical:false,evidence:'adaptation'
    }));
    catalog.profiles[uid]={uid,fighterName:name,source:fighter.source,episode,visual:fighter.visual,
      family:model.family,tone:model.tone,basis,evidence:'adaptation',color:fighter.color,accent:fighter.accent,
      power:fighter.power,speed:fighter.speed,reach:fighter.reach,finishers};
    root.CQC_PASS19_ROSTER_NATIVE.recountFinishers(catalog);
  }
  root.CQC_XOF_1984=Object.freeze({uid,install,dossier,finishers,modeFighter});
})(globalThis);
