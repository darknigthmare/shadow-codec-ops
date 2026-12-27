/* Verified combat PNGs, decoded readiness and uniformly fitted native previews. */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CQC_COMBAT_SPRITES = api;
  if (root.CQC_COMBAT_SPRITE_CATALOG) api.configure(root.CQC_COMBAT_SPRITE_CATALOG);
  if (root.CQC_COMBAT_COSTUME_CATALOG) api.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG);
})(globalThis, function (root) {
  'use strict';
  const entries = new Map(), images = new Map(), clocks = new Map(), entryFiles = new Map();
  const costumeEntries = new Map(), costumeFiles = new WeakMap();
  const retainedFiles = new Set();
  let previewMeasurements = new WeakMap();
  let previewDatumMeasurements = new WeakMap();
  const previewEnvelopes = new Map();
  // Both native directions of all four immutable lazy presentations are measured
  // from their pinned metadata at build time, before any remote costume is loaded.
  const previewEnvelopeSeeds = {"core__campbell_mpo":{"metadataSHA256":"67fbd7ef9645ebed6d280462b883fae4ca2a338b003594b9adcc1be4d0bb30b9","radius":0.4034782608695653,"above":1.0538191399999999,"below":0.015,"idleFrameCount":2},"core__chris_jenner":{"metadataSHA256":"f859951ae3b29f9a68029dd88d2dcd6615057c70874532ed76b1b5d32344e3d9","radius":0.4,"above":1.05359548,"below":0.015,"idleFrameCount":2},"core__cunningham":{"metadataSHA256":"4a6c03ddfa486fd8ab4a8eafa296d828666930d86f7716596703686890a023a8","radius":0.4446568434626867,"above":1.0537279800000001,"below":0.015,"idleFrameCount":2},"core__snake_gb":{"metadataSHA256":"341aaad75b9ee2e235802f239c35af76b301b896d6d293d721c8398197b9b8b0","radius":0.4,"above":1.05353612,"below":0.015,"idleFrameCount":2},"archive__golab":{"metadataSHA256":"2483105eede87b040674ac6bf3f6726d96168bb951ee748dd8674eb977d54742","radius":0.6048945147679325,"above":1.2561233480176213,"below":0.015,"idleFrameCount":2}};
  // Visually reviewed lower-chassis axes; source SHA and exact idle rect prevent
  // accidental reuse if this separately authored mechanical costume changes.
  const reviewedPreviewDatums = {
    'ce7e7c09f4b1b06e4a13a85ab6e481556eff1fac7441f5b7dd45719e7799f77d:76,8,211,299': { x: 100, band: [202, 236] },
    'c434a81adf145c0b6d8f6e43feff59b4db1993a98afd99628c271be1de6d3fec:72,5,200,313': { x: 100, band: [217, 241] }
  };
  const decodedByteLimit = 256 * 1024 * 1024, readyImageLimit = 40, clockLimit = 512;
  let imageUse = 0, activeImageLoads = 0;
  const imageLoadLimit = 4, imageQueue = [];
  // Capture while this script executes: later album/iframe configuration has no currentScript.
  const ownScriptURL = root.document?.currentScript?.src || null;
  const checks = ['identity', 'costume', 'equipment', 'anatomicalSides', 'singleFigure', 'transparentBackground'];
  const actions = ['idle', 'guard', 'walk', 'crouch', 'attack', 'hit', 'ko', 'punch', 'low', 'throw', 'deploy', 'shoot', 'reload', 'optic', 'recover', 'blade', 'roll', 'heavy', 'charge', 'parry', 'jump'];
  let baseURL = null;
  const knownRosterUIDs = new Set(["archive__arcade_operator","archive__big_mama","archive__captain","archive__carter_survive","archive__chaigidiel","archive__chico_pw","archive__chris_survive","archive__coldman","archive__crying_beauty","archive__dan_survive","archive__dd_mgo3","archive__ddog","archive__decoy","archive__dhorse","archive__drebin","archive__dwalker","archive__eli","archive__elisa","archive__fox_plus","archive__genome_mgo1","archive__golab","archive__goodluck","archive__gray_fox_mg1","archive__gustava_heffner","archive__harab","archive__haven_trooper","archive__holly_white","archive__ishmael","archive__jennifer_sr","archive__johnny_mgs1","archive__koppelthorn","archive__laughing_beauty","archive__lucy_acid2","archive__man_on_fire","archive__miranda_survive","archive__naked_delta","archive__nicholas_survive","archive__old_snake_touch","archive__paz","archive__pmc_mgo2","archive__raging_beauty","archive__raiden_rising_proto","archive__raiden_vr","archive__reeve","archive__scott_dolph","archive__screaming_beauty","archive__sergei_gurlukovich","archive__seth","archive__skowronski_mpo","archive__skull_face","archive__snake_acid_mobile","archive__snake_mobile","archive__snake_nes","archive__snake_tts","archive__snake_vr","archive__social_agent","archive__tretij","archive__venus_acid2_mobile","archive__vince","archive__virgil_at9","archive__walker_gear","archive__weasel_gb","archive__zadornov","completion44__armored_wanderer_44","completion44__black_chamber_soldier_44","completion44__diamond_dogs_scout_44","completion44__fox_trooper_mpo_44","completion44__genome_soldier_44","completion44__gru_heavy_44","completion44__gurlukovich_merc_44","completion44__msf_soldier_44","completion44__navy_seal_44","completion44__ocelot_unit_soldier_44","completion44__parasite_camo_44","completion44__pieuvre_armement_pmc_44","completion44__praying_mantis_pmc_44","completion44__raven_sword_pmc_44","completion44__saintlogic_guard_44","completion44__tengu_soldier_44","completion44__wanderer_bomber_44","completion44__werewolf_pmc_44","completion44__xof_trooper_44","completion44__zanzibar_mercenary_44","completion__augustine_eguabon","completion__big_boss_epilogue","completion__dalton_acid2","completion__dwarf_gekko_mgs4","completion__eva_mpo","completion__flemming_acid","completion__gary_murray","completion__gekko_mgs4","completion__little_gray_mgs4","completion__mk2_mgs4","completion__mk3_mgs4","completion__ocelot_mpo","completion__raikov_mpo","completion__ronald_lensen","completion__sophie_ndram","completion__wiseman_acid2","core__amanda_pw","core__armstrong","core__bigboss_mg1","core__bigboss_mg2","core__bigboss_sr","core__blade_wolf","core__bloody_brad","core__boss","core__campbell_mpo","core__chris_jenner","core__clown","core__crying_wolf","core__cunningham","core__dirtyduck","core__ed_mgs4","core__end","core__eva_mgs3","core__fatman","core__fear","core__firetrooper","core__fortune","core__fox","core__fox_mg2","core__fury","core__gene","core__hawk","core__john_sr","core__johnny_mgs4","core__jonathan_mgs4","core__jonathan_mpo","core__jungle_evil","core__kaz_pw","core__khamsin","core__laughing_octopus","core__leone","core__liquid","core__liquid_ocelot","core__machinegun_kid","core__mantis","core__meryl_mgs1","core__meryl_mgs4","core__mistral","core__monsoon","core__nick_sr","core__night_fright","core__ninja_mg2","core__null_mpo","core__ocelot","core__ocelot_mgs1","core__ocelot_mgs2","core__ocelot_mgsv","core__old_snake","core__olga_mgs2","core__olga_ninja","core__owl","core__pain","core__pyro","core__python_mpo","core__quiet","core__raging_raven","core__raiden","core__raiden_mgs2","core__raiden_mgs4","core__raikov_mgs3","core__raven","core__redblaster_mg2","core__runner_mg2","core__sam","core__screaming_mantis","core__shotmaker","core__skull_armor","core__skull_mist","core__skull_sniper","core__snake","core__snake_acid","core__snake_acid2","core__snake_gb","core__snake_gz","core__snake_mg1","core__snake_mg2","core__snake_mgs2","core__snake_mpo","core__snake_pw","core__snake_sr","core__solid","core__solidus","core__sundowner","core__teliko","core__vamp","core__vamp_mgs4","core__venom","core__venus","core__viper","core__volgin","core__wolf","npc53__adam_mgs3","npc53__adam_prototype_mgs4","npc53__al_ai_mgs4","npc53__arthropod_pod_pw","npc53__avian_pod_pw","npc53__bb_acid2","npc53__boss_horse_mgs3","npc53__carlos_esmeralda_mgs1","npc53__chico_gz","npc53__chloe_dubois_survive","npc53__consuela_acid2","npc53__daniel_quinn_mgs2","npc53__dave_copeland_acid2","npc53__dead_cell_mystic_mgs2","npc53__delgado_acid2","npc53__doc_wilson_mgs2","npc53__dr_clark_mgs1","npc53__elsie_frances_acid","npc53__end_parrot_mgs3","npc53__enrique_survive","npc53__escobar_acid2","npc53__glaz_gz","npc53__gw_ai_mgs4","npc53__hans_davis_acid","npc53__jd_ai_mgs4","npc53__jeff_jones_acid","npc53__joseph_gruen_survive","npc53__kaz_gz","npc53__lena_arrow_acid","npc53__lucinda_acid2","npc53__malak_tpp","npc53__mammal_pod_pw","npc53__max_wark_mgs2","npc53__minette_acid","npc53__morpho_gz","npc53__mosquito_tpp","npc53__msf_medic_gz","npc53__old_boy_mgs2","npc53__old_snake_mpo_plus","npc53__palitz_gz","npc53__paramedic_mpo","npc53__paz_gz","npc53__paz_phantom_tpp","npc53__raiden_mpo_plus","npc53__reptile_pod_pw","npc53__roddy_louiz_acid2","npc53__rodzinski_acid2","npc53__schmeiser_acid","npc53__shabani_tpp","npc53__sigint_mpo","npc53__skull_face_gz","npc53__sokolov_mpo","npc53__tatyana_mgs3","npc53__teliko_mpo","npc53__tj_ai_mgs4","npc53__tr_ai_mgs4","npc53__venus_mpo","npc53__victoria_reed_mobile","npc53__viggo_hach_acid","npc53__viscount_tpp","npc53__vr_otacon_mobile","npc53__zero_2014_mgs4","npc53__zero_cipher_tpp","npc53__zero_mpo","oc__parallaxe","roster50__alice_acid","roster50__ames_mgs2","roster50__anderson_mgs1","roster50__baker_mgs1","roster50__boris_mgr","roster50__campbell_gb","roster50__campbell_mg2","roster50__campbell_mgs1","roster50__campbell_mgs4","roster50__cecile_pw","roster50__codetalker_mgsv","roster50__colonel_ai_mgs2","roster50__commander_mobile","roster50__courtney_mgr","roster50__diane_mg1","roster50__doktor_mgr","roster50__ellen_mg1","roster50__emma_mgs2","roster50__four_horsemen_mg2","roster50__george_mgr","roster50__granin_mgs3","roster50__harks_gb","roster50__houseman_mgs1","roster50__huey_mgsv","roster50__huey_pw","roster50__jacobsen_mg2","roster50__jennifer_mg1","roster50__johnny_sr_mgs3","roster50__johnson_mgs2","roster50__kasler_mg2","roster50__kaz_mgsv","roster50__kevin_mgr","roster50__madnar_mg1","roster50__madnar_mg2","roster50__marv_mg2","roster50__mcbride_gb","roster50__mccoy_acid","roster50__mei_mgs1","roster50__meiling_gb","roster50__meiling_mgs4","roster50__miller_mg2","roster50__naomi_mgs1","roster50__naomi_mgs4","roster50__nastasha_mgs1","roster50__nmani_mgr","roster50__otacon_mgs1","roster50__otacon_mgs2","roster50__otacon_mgs4","roster50__otacon_mobile","roster50__paramedic_mgs3","roster50__rose_mgs2","roster50__rose_mgs4","roster50__schneider_mg1","roster50__sigint_mgs3","roster50__sokolov_mgs3","roster50__steve_mg1","roster50__stillman_mgs2","roster50__strangelove_pw","roster50__sunny_mgr","roster50__sunny_mgs4","roster50__takiyama_acid2","roster50__zero_mgs3","roster51__boss_delta","roster51__decoy_tts","roster51__dolzaev_mgr","roster51__end_delta","roster51__eva_delta","roster51__fear_delta","roster51__fury_delta","roster51__galvez_pw","roster51__general_gb","roster51__ghost_mpo","roster51__granin_delta","roster51__grayfox_tts","roster51__guy_savage_delta","roster51__johnny_delta","roster51__johnny_tts","roster51__liquid_tts","roster51__mantis_tts","roster51__meryl_tts","roster51__miller_mgs1","roster51__ocelot_delta","roster51__ocelot_tts","roster51__otacon_tts","roster51__pain_delta","roster51__paramedic_delta","roster51__pliskin_mgs2","roster51__raikov_delta","roster51__raven_tts","roster51__sigint_delta","roster51__sokolov_delta","roster51__sorrow_delta","roster51__sorrow_mgs3","roster51__volgin_delta","roster51__wolf_tts","roster51__zero_delta"]);
  const finite = (v) => Number.isFinite(v);
  const safeFile = (f) => typeof f === 'string' && /^[a-zA-Z0-9_./-]+\.png$/.test(f) && !f.split('/').some(p => p === '..' || p === '.') && !f.startsWith('/');
  function validateEntry(uid, entry, options = {}) {
    // These two authored groups belong only to the original MG1 android incarnation.
    const allowedActions = uid === 'core__bloody_brad' ? actions.concat(['brace', 'stomp']) : actions;
    if (!entry || entry.uid !== uid || typeof entry.name !== 'string' || typeof entry.game !== 'string' || typeof entry.incarnation !== 'string' || !entry.incarnation.trim()) return false;
    const review = entry.review;
    if (!review || review.status !== 'approved' || !review.reviewer || !review.reviewedAt || !Array.isArray(review.limits)) return false;
    if (!checks.every(k => review.checks && review.checks[k] === true)) return false;
    if (!['official-game-reference', 'original-game-capture', 'original-game-model', 'official-art-reference', 'original-character'].includes(review.sourceKind)) return false;
    if (review.sourceKind !== 'original-character' && (!Array.isArray(review.sources) || !review.sources.length || !review.sources.every(s => /^https:\/\//.test(s.url || '')))) return false;
    const concept=entry.costumeConcept;
    const originalCostume=options.costume===true && concept?.schema==='cqc.costume-design/1'
      && concept.sourceUID===uid && ['retro','nextgen','cyborg','survive','metalgear','tuxedo','zombie','furry','alternate'].includes(concept.family)
      && concept.originalDesign===true && concept.canonicalAppearanceAttested===false;
    if (review.sourceKind === 'original-character' && !uid.startsWith('oc__') && !originalCostume) {
      const historicalOriginal=uid==='archive__carter_survive'
        && entry.referenceStatus==='historical-project-design-unattested-canon'
        && entry.historicalProjectSourceSHA256==='acaa14d4f52449727feef99bd14036fc2bb5da1306cae7d5410f2d3310b8f81d'
        && Array.isArray(review.sources) && review.sources.length>0
        && review.sources.every(source=>/^https:\/\//.test(source.url||''))
        && review.sources.some(source=>(source.url||'').startsWith('https://github.com/darknigthmare/shadow-codec-ops/'));
      const qualifiedReconstruction=uid!=='archive__carter_survive' && knownRosterUIDs.has(uid)
        && entry.referenceStatus==='unattested-body-presentation-reconstruction'
        && entry.presentationReconstruction===true
        && entry.canonicalBodyAppearanceAttested===false
        && Array.isArray(review.sources) && review.sources.length>0
        && review.sources.every(source=>/^https:\/\//.test(source.url||''));
      if(!historicalOriginal && !qualifiedReconstruction)return false;
    }
    if (!['static-pose', 'action-frames'].includes(entry.coverage) || !finite(entry.displayHeight) || entry.displayHeight <= 0 || ![1, -1].includes(entry.facing)) return false;
    if (entry.baseFrameHeight !== undefined && (!finite(entry.baseFrameHeight) || entry.baseFrameHeight <= 0)) return false;
    if (entry.sourceFrameHeights && (typeof entry.sourceFrameHeights !== 'object' || Object.entries(entry.sourceFrameHeights).some(([file, height]) => !safeFile(file) || !finite(height) || height <= 0))) return false;
    if (!entry.actions || !entry.actions.idle || Object.keys(entry.actions).some(k => !allowedActions.includes(k))) return false;
    if (entry.actionMap && (typeof entry.actionMap !== 'object' || Object.values(entry.actionMap).some(k => !allowedActions.includes(k)))) return false;
    if (entry.phaseMap && (typeof entry.phaseMap !== 'object' || Object.entries(entry.phaseMap).some(([name, phases]) => !allowedActions.includes(name) || !phases || Object.entries(phases).some(([phase, indices]) => !['startup', 'active', 'recovery'].includes(phase) || !Array.isArray(indices) || !indices.length || indices.some(i => !Number.isInteger(i) || i < 0 || i >= (entry.actions[name]?.frames.length || 0) || entry.oppositeActions && i >= (entry.oppositeActions[name]?.frames.length || 0)))))) return false;
    if (entry.oppositeActions && (!entry.oppositeActions.idle || Object.keys(entry.oppositeActions).some(k => !allowedActions.includes(k)))) return false;
    for (const action of [...Object.values(entry.actions), ...Object.values(entry.oppositeActions || {})]) {
      if (!Array.isArray(action.frames) || !action.frames.length || !finite(action.fps) || action.fps < 0 || typeof action.loop !== 'boolean') return false;
      if (action.frames.length > 1 && action.fps === 0) return false;
      for (const frame of action.frames) {
        if (!safeFile(frame.file) || !/^[a-f0-9]{64}$/.test(frame.sha256 || '') || !Array.isArray(frame.rect) || frame.rect.length !== 4 || !frame.rect.every(finite) || frame.rect[0] < 0 || frame.rect[1] < 0 || frame.rect[2] <= 0 || frame.rect[3] <= 0) return false;
        if (!Array.isArray(frame.pivot) || frame.pivot.length !== 2 || !frame.pivot.every(v => finite(v) && v >= 0 && v <= 1)) return false;
        // Preview-only body anchor in source pixels, independent of combat pivots.
        if (frame.previewDatumX !== undefined && (!finite(frame.previewDatumX) || frame.previewDatumX < 0 || frame.previewDatumX > frame.rect[2])) return false;
        const body = frame.previewStatureBounds;
        if (body && (!['left','top','right','bottom'].every(key => finite(body[key])) || body.left < 0 || body.top < 0 || body.right > frame.rect[2] || body.bottom > frame.rect[3] || body.right <= body.left || body.bottom <= body.top)) return false;
        if (frame.clipPolygon && (!Array.isArray(frame.clipPolygon) || frame.clipPolygon.length < 3 || !frame.clipPolygon.every(p => Array.isArray(p) && p.length === 2 && p.every(v => finite(v) && v >= 0 && v <= 1)))) return false;
      }
    }
    return true;
  }
  // Original costume concepts are user-authorized adaptations, separate from canonical base bodies.
  function validateCostumeEntry(uid,entry) {
    if(!validateEntry(uid,entry,{costume:true}))return false;
    const rigWithoutAtlas=!entries.has(uid)&&root.CQC_PASS18_MACHINES?.has?.(uid)===true
      &&['cyborg','metalgear','survive','zombie','furry'].includes(entry.costumeConcept?.family);
    if((entry.pass46OriginalRig||rigWithoutAtlas)&&!reviewedRigNativeActions(entry))return false;
    if(entry.costumeParts && (!root.CQC_PASS19_COSTUME_PARTS?.validate || !root.CQC_PASS19_COSTUME_PARTS.validate(entry)))return false;
    if(entry.pixelArt && (!root.CQC_PASS19_PIXEL_STYLE?.validate || !root.CQC_PASS19_PIXEL_STYLE.validate(entry)))return false;
    return true;
  }
  function resolveBase(options) {
    if (options.baseURL) return options.baseURL;
    if (ownScriptURL) return new URL('../', ownScriptURL).href;
    if (root.document && root.document.baseURI) return new URL('../', root.document.baseURI).href;
    return 'http://localhost/';
  }
  function configure(catalog, options = {}) {
    entries.clear(); images.clear(); clocks.clear(); entryFiles.clear(); retainedFiles.clear(); previewMeasurements = new WeakMap(); previewDatumMeasurements = new WeakMap(); previewEnvelopes.clear(); baseURL = resolveBase(options);
    if (!catalog || catalog.schema !== 'cqc.combat-sprites/1' || !catalog.entries || typeof catalog.entries !== 'object') return { accepted: 0, rejected: [] };
    const rejected = [];
    for (const [uid, entry] of Object.entries(catalog.entries)) {
      if (validateEntry(uid, entry)) {
        entries.set(uid, entry);
        const files = new Map();
        for (const action of [...Object.values(entry.actions), ...Object.values(entry.oppositeActions || {})])
          for (const frame of action.frames) files.set(frame.file, frame);
        entryFiles.set(uid, [...files.values()]);
      } else rejected.push(uid);
    }
    return { accepted: entries.size, rejected };
  }
  // Costumes stay private to the renderer. Original catalogue entries and UIDs never change.
  function entryFor(uid, options = {}) {
    const costume = typeof options.costume === 'string' ? options.costume : 'original';
    return costume !== 'original' ? costumeEntries.get(uid)?.get(costume) || root.CQC_ZOMBIE_ARCHIVE?.optionFor(uid,costume)?.sprite || null : entries.get(uid);
  }
  function getPlayableEntry(uid, options = {}) {
    const entry=entryFor(uid,options);
    const playable=root.CQC_ZOMBIE_ARCHIVE?.supplement?.(entry,options.costume || 'original') || entry;
    // P17 restores cells from the registered sheets. Keep their two source
    // files for preloading instead of falling back to the base fighter.
    if (playable!==entry && !playable.archiveActionFrame && costumeFiles.has(entry))
      costumeFiles.set(playable,costumeFiles.get(entry));
    return playable;
  }
  function configureCostumes(catalog) {
    costumeEntries.clear(); previewMeasurements = new WeakMap(); previewDatumMeasurements = new WeakMap();
    if (!catalog || catalog.schema !== 'cqc.combat-costumes/1' || !catalog.entries) return { accepted: 0, rejected: [] };
    let accepted = 0; const rejected = [];
    for (const [uid, record] of Object.entries(catalog.entries)) {
      if (!record || record.default !== 'original' || !Array.isArray(record.options)) { rejected.push(uid); continue; }
      const variants = new Map();
      for (const option of record.options) {
        if (option?.id === 'original') continue;
        if(option?.machineParts){if(!root.CQC_PASS21_MACHINE_COSTUME_RUNTIME?.ownsOption(uid,option))rejected.push(uid+':'+option.id);else accepted++;continue;}
        if(option?.machinePresentation){if(!root.CQC_PASS19_MACHINE_PIXEL_STYLE?.validate(uid,option))rejected.push(uid+':'+option.id);continue;}
        if (!option || !/^[a-z0-9_-]+$/.test(option.id || '') || !validateCostumeEntry(uid, option.sprite) || !option.sprite.oppositeActions || option.sprite.mirror === true || variants.has(option.id)) { rejected.push(uid + ':' + (option?.id || '?')); continue; }
        const entry = option.sprite, files = new Map();
        for (const action of [...Object.values(entry.actions), ...Object.values(entry.oppositeActions)])
          for (const frame of action.frames) files.set(frame.file, frame);
        for(const source of root.CQC_PASS19_COSTUME_PARTS?.sources?.(entry)||[])files.set(source.file,source);
        costumeFiles.set(entry, [...files.values()]); variants.set(option.id, entry); accepted++;
      }
      if (variants.size) costumeEntries.set(uid, variants);
    }
    return { accepted, rejected };
  }
  function cacheInfo() {
    const ready = [...images.values()].filter(record => record.state === 'ready');
    const bytes = ready.reduce((sum, record) => sum + record.bytes, 0);
    return {readyImages:ready.length, decodedBytes:bytes, decodedByteLimit, readyImageLimit,
      retainedFiles:retainedFiles.size, animationClocks:clocks.size,
      activeImageLoads, queuedImages:imageQueue.length, imageLoadLimit,
      estimate:'Native decoded width × height × 4; active fighters may exceed the soft limit.'};
  }
  function trimImages(protectedRecord) {
    const ready = [...images.entries()].filter(([,record]) => record.state === 'ready');
    let bytes = ready.reduce((sum, [,record]) => sum + record.bytes, 0), count = ready.length;
    const victims = ready.filter(([file,record]) => !retainedFiles.has(file) && record !== protectedRecord)
      .sort((a,b) => a[1].lastUse - b[1].lastUse);
    for (const [file,record] of victims) {
      if (bytes <= decodedByteLimit && count <= readyImageLimit) break;
      images.delete(file); bytes -= record.bytes; count--;
      record.image.onload = record.image.onerror = null;
      try { record.image.src = ''; } catch (_) { /* Host cancellation may be unavailable. */ }
    }
  }
  function retainFighters(fighters) {
    retainedFiles.clear();
    for (const fighter of fighters || []) {
      const value = typeof fighter === 'string' ? {uid:fighter} : fighter;
      const entry = getPlayableEntry(value?.uid, value || {});
      if (entry) for (const frame of framesFor(entry)) retainedFiles.add(frame.file);
    }
    trimImages();
    return retainedFiles.size;
  }
  function pumpImageQueue() {
    while (activeImageLoads < imageLoadLimit && imageQueue.length) {
      const priority = imageQueue.findIndex(job => retainedFiles.has(job.frame.file));
      const job = imageQueue.splice(priority < 0 ? 0 : priority, 1)[0];
      activeImageLoads++; job.start();
    }
  }
  function getImage(frame) {
    const key = frame.file;
    if (images.has(key)) { const record=images.get(key);record.lastUse=++imageUse;return record; }
    const record = { image: null, state: 'loading', promise: null, bytes:0, lastUse:++imageUse };
    let settle;
    record.promise = new Promise(resolve => { settle = resolve; });
    images.set(key, record);
    if (typeof root.Image !== 'function') { record.state = 'unavailable'; settle(false); return record; }
    imageQueue.push({frame, start() {
      let image, settled = false;
      const finish = (ready) => {
        if (settled) return;
        settled = true; record.state = ready ? 'ready' : 'failed';
        record.bytes = ready ? image.naturalWidth * image.naturalHeight * 4 : 0;
        record.lastUse = ++imageUse; activeImageLoads--; settle(ready);
        if (ready) trimImages(record);
        pumpImageQueue();
      };
      try {
        image = new root.Image(); record.image = image; image.decoding = 'async';
        image.onload = () => {
          if (!(image.naturalWidth > 0 && image.naturalHeight > 0)) { finish(false); return; }
          // Publish readiness after decoding, with bounded simultaneous allocations.
          if (typeof image.decode !== 'function') { finish(true); return; }
          try { Promise.resolve(image.decode()).then(() => finish(true), () => finish(false)); }
          catch (_) { finish(false); }
        };
        image.onerror = () => finish(false);
        image.src = new URL(frame.file, baseURL).href;
      } catch (_) { finish(false); }
    }});
    pumpImageQueue();
    return record;
  }
  // A Root-reviewed P40 costume can own its roll without a matching historical base atlas.
  // This guard admits only role15; combat move dispatch retains its existing source-map checks.
  function hasReviewedPass40Roll(entry) {
    const concept=entry?.costumeConcept;
    if(concept?.schema!=='cqc.costume-design/1'||concept.sourceUID!==entry.uid
      || !['canonical','retro','nextgen','tuxedo','cyborg','survive','metalgear','zombie','furry'].includes(concept.family))return false;
    const owned=[...(costumeEntries.get(entry.uid)?.values()||[])].find(value=>
      value.costumeConcept===concept && value.uid===entry.uid && value.pass21Revision===entry.pass21Revision
      && value.pass40Revision==='native-batch40-v2' && value.pass40Revision===entry.pass40Revision
      && (concept.family==='canonical'?value.pass21Revision===undefined:value.pass21Revision==='native-'+(concept.family==='cyborg'?'cyborg-mgr':concept.family)+'-v1')
      && value.mirror===false && value.fallbackMissingActions===false && entry.mirror===false && entry.fallbackMissingActions===false
      && value.review===entry.review && value.review?.status==='approved'
      && typeof value.review.reviewer==='string' && value.review.reviewer.startsWith('Root')
      && /^[a-f0-9]{64}$/.test(value.review.artAuditSHA256||'')
      && value.actionMap===entry.actionMap && (value.actions===entry.actions||value.oppositeActions===entry.actions)
      && value.nativeDirectionRegions===entry.nativeDirectionRegions && value.nativeDirectionRegions?.schema==='cqc.native-direction-regions/1'
      && value.nativeDirectionRegions.uid===value.uid && value.nativeDirectionRegions.regions?.length===32
      && new Set(value.nativeDirectionRegions.regions.map(region=>JSON.stringify([region.face,region.file,region.sha256,region.rect]))).size===32
      && [1,-1].every(face=>value.nativeDirectionRegions.regions?.filter(region=>region.face===face&&/^[a-f0-9]{64}$/.test(region.sha256||'')&&region.file?.startsWith('assets/combat-costumes-pass40/'+value.uid+'/')&&Array.isArray(region.rect)&&region.rect.length===4&&region.rect.every(Number.isFinite)&&region.rect[2]>0&&region.rect[3]>0).length===16)
      && [value.actions,value.oppositeActions].every(actions=>actions?.roll?.frames?.length>0&&actions.roll.frames.every(frame=>frame.physicalPoseIndex===15)));
    return !!owned;
  }
  // A complete, separately drawn native body can belong to a real rig-backed
  // roster UID. The Original stays a rig; no synthetic Original atlas is added.
  function reviewedRigNativeActions(entry) {
    const proof=entry?.pass46OriginalRig,concept=entry?.costumeConcept,review=entry?.review;
    if(!proof||proof.schema!=='cqc.p46.rig-derived-native-actions/1'||proof.uid!==entry.uid
      ||proof.originalSpriteAbsent!==true||proof.mode!=='versus'||entries.has(entry.uid)
      ||concept?.sourceUID!==entry.uid||!['cyborg','metalgear','survive','zombie','furry'].includes(concept.family)
      ||entry.pass40Revision!=='native-batch40-v2'||entry.pass21Revision!=='native-'+(concept.family==='cyborg'?'cyborg-mgr':concept.family)+'-v1'
      ||entry.mirror!==false||entry.fallbackMissingActions!==false||review?.status!=='approved'
      ||typeof review.reviewer!=='string'||!review.reviewer.startsWith('Root')||!/^[a-f0-9]{64}$/.test(review.artAuditSHA256||''))return false;
    let pathname=root.location?.pathname;
    try{pathname||=new URL(root.document?.baseURI||'http://invalid/').pathname;}catch{}
    if(!/(^|\/)modules\/unified-versus-v055\.html$/.test(pathname||''))return false;
    const fighters=root.__CQC055Versus?.fighters||root.__CQC053Versus?.fighters;
    const fighter=Array.isArray(fighters)&&fighters.find(value=>value.uid===entry.uid);
    const snapshot=root.CQC_PASS18_MACHINES?.originalRigSnapshot?.(entry.uid);
    const originalHeight=root.CQC_PASS19_WORLD_SCALE?.height?.({uid:entry.uid,costume:'original'})?.originalPixels;
    const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
    if(!fighter?.combat||proof.sourceCombat?.uid!==entry.uid||canonical(fighter.combat)!==canonical(proof.sourceCombat)
      ||snapshot?.schema!=='cqc.p46.original-rig-snapshot/1'||snapshot.uid!==entry.uid
      ||canonical(snapshot)!==canonical(proof.sourceSnapshot)
      ||!finite(originalHeight)||originalHeight<=0||proof.sourceDisplayHeight!==originalHeight||entry.displayHeight!==originalHeight
      ||canonical(proof.authoredActionMap)!==canonical(entry.actionMap)
      ||canonical(Object.keys(entry.actionMap||{}).sort())!==canonical(Object.keys(fighter.combat.moves||{}).sort()))return false;
    if(!Array.isArray(snapshot.cameras)||snapshot.cameras.length!==2||new Set(snapshot.cameras.map(value=>value.face)).size!==2)return false;
    return snapshot.cameras.every(camera=>[1,-1].includes(camera.face)&&typeof camera.sourceRigID==='string'
      &&Array.isArray(camera.definition?.parts)&&camera.definition.parts.length>0
      &&Array.isArray(camera.definition?.sources)&&camera.definition.sources.length>0
      &&camera.definition.sources.every(source=>/^[a-f0-9]{64}$/.test(source.sha256||'')&&source.bytes>0&&source.width>0&&source.height>0))
      &&Object.values(entry.actionMap).every(action=>entry.actions?.[action]?.frames?.length>0&&entry.oppositeActions?.[action]?.frames?.length>0);
  }
  function hasNativeActionSemantics(entry) {
    const nativeFile=value=>value?.actions?.idle?.frames?.[0]?.file?.startsWith('assets/combat-sprites-pass18/')===true;
    if(nativeFile(entry))return true;
    const concept=entry?.costumeConcept;
    if(concept?.schema!=='cqc.costume-design/1'||concept.sourceUID!==entry.uid)return false;
    const source=entries.get(concept.sourceUID);
    if(!source)return reviewedRigNativeActions(entry);
    if(source===entry)return false;
    if(!nativeFile(source)) {
      // A reviewed native costume may have an older original atlas directory.
      // Only an entry owned by configureCostumes can gain these physical semantics;
      // directional copies retain its same concept, maps and actual action objects.
      const reviewedPass40Family=value=>value.pass40Revision==='native-batch40-v2' && value.pass40Revision===entry.pass40Revision
        && /^native-(survive|metalgear|zombie|furry)-v1$/.test(value.pass21Revision||'')
        && value.costumeConcept?.family===value.pass21Revision.slice(7,-3)
        && value.mirror===false && value.fallbackMissingActions===false
        && entry.mirror===false && entry.fallbackMissingActions===false && value.review===entry.review
        && value.review?.status==='approved' && typeof value.review.reviewer==='string' && value.review.reviewer.startsWith('Root')
        && /^[a-f0-9]{64}$/.test(value.review.artAuditSHA256||'');
      const owned=[...(costumeEntries.get(entry.uid)?.values()||[])].find(value=>
        value.costumeConcept===concept && value.uid===entry.uid
        && value.pass21Revision===entry.pass21Revision
        && (/^native-(retro|nextgen|tuxedo|cyborg(?:-mgr)?)-v[1-9]\d*$/.test(value.pass21Revision||'') || reviewedPass40Family(value))
        && value.actionMap===entry.actionMap
        && (value.actions===entry.actions||value.oppositeActions===entry.actions));
      if(!owned)return false;
    }
    // The original UID still owns every move mapping and complete physical actions.
    return Object.entries(source.actionMap||{}).every(([key,value])=>entry.actionMap?.[key]===value)
      &&Object.keys(source.actions||{}).every(action=>entry.actions?.[action]?.frames?.length>0);
  }

  // Nine utility clips alias the rest pose. Resolve them only after the actual
  // sheet is registered, so the signed lazy options keep their original maps.
  const kneelingReserves=new Set(['archive__skowronski_mpo','archive__fox_plus',
    'completion44__fox_trooper_mpo_44','npc53__old_snake_mpo_plus','npc53__zero_cipher_tpp']);
  const raidenReserves=new Set(['white-armor','commando-armor','inferno-armor','cyborg-ninja']);
  function reservePose(entry,kind) {
    const {uid,actions}=entry,raiden=uid==='core__raiden';
    if (raiden ? kind && kind!=='recover' : kind!=='reload' || !kneelingReserves.has(uid)) return;
    const idle=actions?.idle?.frames?.[0];
    if (!idle || entry.review?.status!=='approved') return;
    const id=raiden && idle.file.split('/')[3];
    if (raiden && (!raidenReserves.has(id) || entry.pass39Revision!=='native-canonical-mgr-dlc-v1' ||
        entry.pass39PoseRevision!=='canister-free-hf-staging-v2')) return;
    const owner=raiden ? costumeEntries.get(uid)?.get(id) : entries.get(uid);
    if (!owner || owner.actionMap!==entry.actionMap) return;
    const side=actions===owner.actions ? 'right' : actions===owner.oppositeActions ? 'left' : null;
    const source=raiden ? 'assets/combat-costumes-pass39/'+uid+'/'+id : 'assets/combat-sprites-pass18/'+uid;
    if (!side || idle.file!==source+'/'+side+'-v1.png') return;
    const old=actions[raiden?'recover':'reload']?.frames;
    const next=raiden?'reload':'recover',frames=actions[next]?.frames;
    if (old?.length!==1 || frames?.length!==1) return;
    const sameSheet=f=>f.file===idle.file && f.sha256===idle.sha256;
    const atRest=f=>f.rect.every((v,i)=>v===idle.rect[i]);
    if (!sameSheet(old[0]) || !atRest(old[0]) || !sameSheet(frames[0]) || atRest(frames[0])) return;
    if (raiden && (old[0].physicalPoseIndex!==0 || frames[0].physicalPoseIndex!==12)) return;
    return next;
  }
  const cutBeats={
    light:{startup:'guard',recovery:'walk'},
    heavy:{startup:'crouch',recovery:'guard'}
  };
  function techniqueFor(entry,pose) {
    const slot=pose.moveSlot;
    if (!entry?.techniqueFrames || !Object.hasOwn(entry.techniqueFrames,slot)) return;
    const matches=slot==='specialBack' ? pose.moveKind==='parry' && pose.moveTag==='counter'
      : pose.moveKind==='melee' && pose.moveTag==='blade';
    if (matches && pose.animationActive && !pose.hit && !pose.ko && !pose.getup) return entry.techniqueFrames[slot];
  }
  function actionName(pose = {}, entry = null) {
    if (pose.ko) return 'ko';
    if (pose.hit) return 'hit';
    if (pose.getup && entry?.actions?.roll && (hasNativeActionSemantics(entry) || hasReviewedPass40Roll(entry))) return 'roll';
    if (pose.moveSlot && (pose.animationActive || pose.attack) && entry?.actionMap?.[pose.moveSlot]) {
      const mapped=entry.actionMap[pose.moveSlot];
      // Core has its own command timings and does not send a Versus move kind.
      if (typeof pose.moveKind==='string' && (pose.attackPhase==='startup'||pose.attackPhase==='recovery')) {
        const cut=cutBeats[pose.moveSlot];
        if (cut && techniqueFor(entry,pose)) return cut[pose.attackPhase];
        const beat=entry.versusBeats?.[pose.moveSlot]?.[pose.attackPhase];
        if (beat && entry.actions[beat]?.frames?.length) return beat;
      }
      if (pose.moveSlot==='utility' && mapped==='recover') {
        const reserve=reservePose(entry,pose.moveKind);
        if (reserve) return reserve;
      }
      // New native sheets expose physical action groups. Match the actual VS
      // move type instead of treating every special as a firearm animation.
      const native=hasNativeActionSemantics(entry);
      if(native && typeof pose.moveKind==='string') {
        const kind=pose.moveKind,tag=pose.moveTag||'',slot=pose.moveSlot;let action;
        // Ocelot MGS3's exact original low ricochet is a crouched SAA deploy, not the standing shoot group.
        if(kind==='projectile' && entry.uid==='core__ocelot' && slot==='specialDown' && tag==='ballistic' && mapped==='deploy' && entry.actions.deploy) action='deploy';
        else if(kind==='projectile') action=['ballistic','precision','tranq','fire'].includes(tag)?'shoot':['blade','knife','boomerang'].includes(tag)?'blade':'deploy';
        else if(kind==='melee' && entry.uid==='core__liquid' && slot==='specialDown' && tag==='strike' && mapped==='low' && entry.actions.low) action='low';
        // Only Root-owned, complete P40 Liquid nextgen art may use its authored unarmed charge.
        else if(kind==='melee' && entry.uid==='core__liquid' && ['special','super'].includes(slot) && tag==='strike' && mapped==='charge'
          && entry.costumeConcept?.family==='nextgen' && hasReviewedPass40Roll(entry)
          && entry.phaseMap?.charge?.active?.length>0 && entry.phaseMap.charge.active.every(index=>entry.actions?.charge?.frames?.[index]?.physicalPoseIndex===11)) action='charge';
        else if(kind==='melee') action=tag==='grapple'||slot==='throw'?'throw':['blade','knife','machete','spear','tentacle'].includes(tag)?'blade':slot==='low'?'low':slot==='heavy'?'heavy':'punch';
        else if(kind==='reload') action='reload';
        else if(kind==='recover') action='recover';
        else if(kind==='parry') action='parry';
        if(action && entry.actions[action])return action;
      }
      return mapped;
    }
    if (pose.jump && entry?.actions?.jump) return 'jump';
    return pose.attack ? 'attack' : pose.crouch ? 'crouch' : pose.walk ? 'walk' : pose.guard ? 'guard' : 'idle';
  }
  // Versus uses the actual move clock. A clip may alias an idle tile, repeat a
  // drawing under another action name, or show different cells on the left.
  const transitions = new WeakMap(), cellKeys = new WeakMap();
  function cellKey(frame) {
    if (!cellKeys.has(frame)) cellKeys.set(frame, JSON.stringify([frame.file,frame.rect,frame.clipPolygon]));
    return cellKeys.get(frame);
  }
  function frameIndex(entry, requested, clip, phase, progress, time) {
    const mapped=entry.phaseMap?.[requested]?.[phase];
    if (mapped) return mapped[Math.min(mapped.length-1,Math.floor(progress*mapped.length))];
    const raw=Math.floor(time*clip.fps);
    return clip.loop ? raw%clip.frames.length : Math.min(raw,clip.frames.length-1);
  }

  // The first stance sets the weight before contact. The second catches it.
  // Leave the weapon, projectile socket and damage window to the authored clip.
  const personalSteps={
    core__firetrooper:{specialBack:'gc'},       // brace, then sink under the suit
    core__redblaster_mg2:{specialDown:'cg'},    // rise to check the wires
    core__runner_mg2:{specialBack:'cw'},       // step out of the feint
    core__screaming_mantis:{specialForward:'gc'},
    core__wolf:{specialDown:'co'},              // return to the scope
    core__solidus:{specialBack:'gw'},
    core__sam:{specialForward:'wg'},
    core__vamp:{specialForward:'cg'},           // compress before the leap
    core__venom:{utility:'cw'},
    roster50__kaz_mgsv:{specialBack:'rc'},
    // Set the decoy, crouch to recall it, step out after a scan and watch
    // both lines after crossing them. The decoy itself stays on deploy.
    oc__parallaxe:{special:'cg',specialDown:'gc',utility:'ow',super:'co'}
  };
  const stances={w:'walk',c:'crouch',g:'guard',o:'optic',r:'roll'};
  function footwork(uid,slot,move) {
    const custom=personalSteps[uid]?.[slot];
    if (custom) return custom;
    // Keep the stance of this incarnation's opening animation for techniques
    // without a more specific cue. No random assignment or costume-based seed.
    const score=root.CQC_GESTES?.[uid]?.[3]?.toLowerCase().split(' ');
    const opening=score?.[2]?.match(/[wcg]/)?.[0]||'g';
    const parting=score?.[1]?.match(/[wcg]/)?.[0]||'g';
    const {kind,tag}=move;
    if (kind==='projectile') {
      if (['precision','tranq','rail'].includes(tag)) return 'cg';
      if (['explosive','rocket','fire'].includes(tag)) return 'gc';
      if (['knife','blade','boomerang','shuriken'].includes(tag)) return 'wc';
      return opening+parting;
    }
    if (kind==='parry') return opening+'w';
    if (kind==='trap'||kind==='stationaryMine') return 'cg';
    if (kind==='reload'||kind==='heal') return 'cg';
    if (kind==='observe'||kind==='mark') return 'og';
    if (kind==='recover'||kind==='buff') return 'c'+parting;
    if (kind==='mobility') return slot==='specialBack'?'gw':'cg';
    if (slot==='throw'||tag==='grapple') return 'wc';
    if (slot==='heavy'||slot==='low') return 'cg';
    return opening+parting;
  }
  function nativeTransitions(entry,requested,pose,presentation) {
    const {actions,uid}=entry, {versusMove:move,moveSlot:slot}=pose;
    const {startup,active,recovery}=move;
    let cache=transitions.get(actions);
    if (!cache) { cache=new Map(); transitions.set(actions,cache); }
    const key=[uid,slot,requested,move.kind,move.tag,startup,active,recovery,presentation].join('/');
    if (cache.has(key)) return cache.get(key);
    const clip=actions[requested],plan={};
    const idle=new Set(actions.idle.frames.map(cellKey));
    const cells=clip.frames.map(cellKey);
    // Only ticks actually shown by the simulation count. In particular t=0
    // is never presented, and a one-tick active phase uses only its first cell.
    function sample(phase,start,length) {
      const shown=new Set();
      for (let t=Math.max(1,start);t<start+length;t++) {
        // P44 pins an unmapped phase to index zero even for walking.
        const pinned=presentation==='reviewed-pass44-exact-visual-slot' && !entry.phaseMap?.[requested]?.[phase];
        const cell=cells[pinned?0:frameIndex(entry,requested,clip,phase,(t-start)/length,t/60)];
        if (!idle.has(cell)) shown.add(cell);
      }
      return shown;
    }
    const prep=sample('startup',0,startup),hit=sample('active',startup,active);
    const end=sample('recovery',startup+active,recovery);
    const used=new Set([...prep,...hit,...end]);
    if (used.size<3) {
      // A few long utility clips ended on their idle before the effect fired.
      // Bring the clip's own first working frame back for that single tick.
      if (!hit.size && slot==='utility' && active===1) {
        const index=cells.findIndex(cell=>used.has(cell));
        if (index>=0) {
          plan.active={frame:clip.frames[index],action:requested,requested,index,phase:'active'};
          hit.add(cells[index]);
        }
      }
      const steps=footwork(uid,slot,move);
      function add(phase,preferred) {
        // A short phase can skip a hand-drawn intermediate cell (e.g. the
        // four-frame retro deploy clip). Use that cell before borrowing a stance.
        for (const action of [requested,...[...preferred+'gcwro'].map(code=>stances[code])]) {
          const frames=actions[action]?.frames;
          if (!frames) continue;
          const index=frames.findIndex(f=>!idle.has(cellKey(f))&&!used.has(cellKey(f)));
          if (index<0) continue;
          const frame=frames[index];
          used.add(cellKey(frame));
          plan[phase]={frame,action,requested,index,phase};
          return;
        }
      }
      // Preserve unique outer drawings. When both sides repeat the same
      // preparation, change the recovery and keep the original wind-up.
      if ([...prep].every(c=>hit.has(c))) add('startup',steps[0]);
      if (used.size<3 && [...end].every(c=>hit.has(c)||prep.has(c))) add('recovery',steps[1]);
    }
    cache.set(key,plan);
    return plan;
  }
  function selectFrame(entry, pose = {}) {
    const reviewedBurst=root.CQC_PASS40_VS_DELAYED_BURSTS?.selectFrame?.(entry,pose);
    // Keep timed bursts on their reviewed source. An exact visual slot also
    // validates its clip upstream, but may need a stance outside contact.
    const focus=reviewedBurst?.presentation==='reviewed-pass43-sam-focus-source-frame';
    if (reviewedBurst && ((!reviewedBurst.presentation?.endsWith('-exact-visual-slot') && !focus) ||
        !pose.versusMove || pose.attackPhase==='active')) return reviewedBurst;
    const requested = reviewedBurst?.requested || actionName(pose, entry), action = entry.actions[requested] || entry.actions.idle;
    if (pose.attackPhase==='active' && (requested==='attack'||requested==='guard')) {
      const frame=techniqueFor(entry,pose);
      if (frame) return {frame,requested,action:requested,technique:pose.moveSlot,index:0,phase:'active'};
    }
    if (requested==='idle' && entry.combatRest && (pose.inMatch || pose.nativeSpriteMotion)) {
      return {frame:entry.combatRest,requested,action:'idle',index:0};
    }
    const move=pose.versusMove;
    let changedPrep=false;
    if (move && !entry.archiveActionFrame && !entry.versusBeats && pose.animationActive===true &&
        !pose.hit && !pose.ko && !pose.getup && move.kind===pose.moveKind && move.tag===pose.moveTag &&
        entry.actionMap?.[pose.moveSlot] && entry.actions[requested] && move.startup>1 && move.active>0 && move.recovery>0) {
      const plan=nativeTransitions(entry,requested,pose,reviewedBurst?.presentation);
      const beat=plan[pose.attackPhase];
      changedPrep=!!plan.startup && pose.attackPhase==='recovery';
      // A telegraphed shot raises the weapon as soon as Versus enters its
      // aiming pose. The first part of the wind-up is still free to brace.
      const aiming=move.telegraph===true && move.kind==='projectile' && pose.attackPhase==='startup'
        && pose.phaseProgress>0.6 && requested==='shoot';
      // A short step into Sam's taunt preserves the approved charge for
      // most of the wind-up. The focus is never replaced with a sword hit.
      if (beat && !aiming && (!focus || pose.phaseProgress<0.35)) return {...beat,transition:true};
    }
    if (reviewedBurst) return changedPrep?{...reviewedBurst,transition:true}:reviewedBurst;
    const time = Math.max(0, finite(pose.actionTime) ? pose.actionTime : pose.animationActive && finite(pose.attackTime) ? pose.attackTime : pose.hit && finite(pose.hitTime) ? pose.hitTime : finite(pose.time) ? pose.time : 0);
    const phase=pose.attackPhase;
    const progress=Math.max(0,Math.min(1,finite(pose.phaseProgress)?pose.phaseProgress:0));
    const index=frameIndex(entry,requested,action,phase,progress,time);
    const result={frame:action.frames[index],requested,action:entry.actions[requested]?requested:'idle',index};
    if (entry.phaseMap?.[requested]?.[phase]) result.phase=phase;
    if (changedPrep) result.transition=true;
    return result;
  }
  function has(uid, options = {}) { return !!entryFor(uid, options); }
  function framesFor(entry, options = {}) {
    // Both authored action directions must be ready before a match starts.
    // Portrait-only requests still load just their historical idle view.
    if (entry.techniqueFrames && options.action !== 'idle') {
      return [...entry.actions.idle.frames,...(entry.oppositeActions?.idle.frames || []),
        entry.archiveActionFrame,entry.techniqueFrames.light];
    }
    if (entry.combatRest && options.action !== 'idle') {
      return [...entry.actions.idle.frames,entry.archiveActionFrame,entry.combatRest];
    }
    if (entry.archiveActionFrame && entry.archiveOppositeActionFrame && options.action !== 'idle') {
      return [...entry.actions.idle.frames,...(entry.oppositeActions?.idle.frames || []),
        entry.archiveActionFrame,entry.archiveOppositeActionFrame];
    }
    if (entry.archiveActionFrame && entry.review?.status!=='archive' && !options.action) {
      return [...entry.actions.idle.frames,...(entry.oppositeActions?.idle.frames || []),entry.archiveActionFrame];
    }
    // Archive poses are outside the verified native catalogue. Preload and
    // retain their own page even for requests referring to another action.
    if (entry.review?.status === 'archive') {
      const front = entry.actions.idle.frames, back = entry.oppositeActions?.idle.frames;
      // Explicit idle requests are portrait-only. A match also needs the action sheet.
      if (entry.archiveActionFrame && options.action !== 'idle') return [...front, entry.archiveActionFrame];
      if (!back) return front;
      if (!options.action) return [...front, ...back];
      return options.face === -1 ? back : front;
    }
    if (!options.action) return costumeFiles.get(entry) || entryFiles.get(entry.uid) || [];
    const face = options.face === -1 || options.face === 1 ? options.face : entry.facing;
    const directional = face !== entry.facing && entry.oppositeActions ? entry.oppositeActions : entry.actions;
    return [...(directional[options.action]?.frames || []),...(root.CQC_PASS19_COSTUME_PARTS?.sources?.(entry)||[])];
  }
  function recordsFor(entry, options = {}) {
    const frames = framesFor(entry, options), records = new Set();
    if (options.retry === true) {
      for (const frame of frames) {
        const state = images.get(frame.file)?.state;
        if (state === 'failed' || state === 'unavailable') images.delete(frame.file);
      }
    }
    for (const frame of frames) records.add(getImage(frame));
    return [...records];
  }
  function preload(uid, options = {}) {
    const entry = getPlayableEntry(uid, options); if (!entry) return false;
    return recordsFor(entry, options).length > 0;
  }
  function whenReady(uid, options = {}) {
    const entry = getPlayableEntry(uid, options);
    if (!entry) return Promise.resolve(false);
    const records = recordsFor(entry, options);
    return Promise.all(records.map(record => record.promise)).then(results => results.length > 0 && results.every(Boolean));
  }
  function status(uid, options = {}) {
    const entry = getPlayableEntry(uid, options);
    if (!entry) return { uid, renderer: 'procedural-canvas', coverage: 'pending-art-review', ready: false };
    const states = [...new Set(framesFor(entry, options).map(f => images.get(f.file)?.state || 'not-requested'))];
    return { uid, renderer: 'png', coverage: entry.coverage, actions: Object.keys(entry.actions), oppositeActions: Object.keys(entry.oppositeActions || {}), states, ready: states.length === 1 && states[0] === 'ready', limits: entry.review.limits };
  }
  function sourceStandingHeight(entry, frame) {
    return entry.sourceFrameHeights?.[frame.file] || entry.baseFrameHeight || frame.rect[3];
  }
  function previewStature(fighter, entry) {
    const physical = root.CQC_PASS19_WORLD_SCALE?.height?.(fighter);
    const pixels = finite(physical?.pixels) && physical.pixels > 0 ? physical.pixels : entry.displayHeight;
    // A mechanical reinterpretation is a separately sized body, not an enlarged coat.
    const transformed = entry.costumeConcept?.family === 'metalgear';
    return { pixels, statureUID: transformed ? `${entry.uid}:${fighter?.costume || 'metalgear'}` : entry.uid,
      evidence: physical?.evidence || 'preserved-display-height' };
  }
  function previewBody(entry, face) {
    const directional = face !== entry.facing && entry.oppositeActions ? entry.oppositeActions : entry.actions;
    const frame = directional?.idle?.frames?.[0];
    if (!frame) return null;
    const reviewed = frame.previewStatureBounds;
    const bounds = reviewed && { frame, height: reviewed.bottom - reviewed.top, bottom: reviewed.bottom, top: reviewed.top, measurement: 'reviewed-native-stature-bounds' };
    const stored = previewMeasurements.get(entry)?.get(face);
    if (stored) return stored;
    const fallback = bounds || { frame, height: sourceStandingHeight(entry, frame),
      bottom: frame.rect[3] * frame.pivot[1], measurement: 'source-standing-height' };
    const loaded = images.get(frame.file);
    if (loaded?.state !== 'ready' || !root.document?.createElement) return fallback;
    const [sx, sy, sw, sh] = frame.rect;
    if (!Number.isInteger(sw) || !Number.isInteger(sh) || sw * sh > 2097152) return fallback;
    // Read the approved idle silhouette only. No atlas is cropped, edited or re-encoded.
    const canvas = root.document.createElement('canvas'); canvas.width = sw; canvas.height = sh;
    let measured = fallback;
    try {
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return fallback;
      if (frame.clipPolygon) {
        context.beginPath(); frame.clipPolygon.forEach((point, i) => {
          if (i) context.lineTo(point[0] * sw, point[1] * sh);
          else context.moveTo(point[0] * sw, point[1] * sh);
        }); context.closePath(); context.clip();
      }
      context.drawImage(loaded.image, sx, sy, sw, sh, 0, 0, sw, sh);
      const data = context.getImageData(0, 0, sw, sh).data;
      let top = sh, bottom = -1, left = sw, right = -1;
      for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
        if (data[(y * sw + x) * 4 + 3] < 16) continue;
        top = Math.min(top, y); bottom = Math.max(bottom, y);
        left = Math.min(left, x); right = Math.max(right, x);
      }
      if (bottom >= top) measured = { frame, height: bottom + 1 - top, bottom: bottom + 1,
        top, measurement: 'native-alpha-idle', ...bounds, left, right: right + 1, inkTop: top, inkBottom: bottom + 1 };
    } catch (_) { /* Restricted canvas readback retains explicit standing-height metadata. */ }
    finally { canvas.width = canvas.height = 1; }
    if (measured !== fallback) {
      let directions = previewMeasurements.get(entry);
      if (!directions) { directions = new Map(); previewMeasurements.set(entry, directions); }
      directions.set(face, measured);
    }
    return measured;
  }
  function previewEntry(fighter) {
    const direct = entryFor(fighter?.uid, fighter || {});
    return direct || (fighter?.uid === 'pass19__dwarf_gekko_humanoid_mgr'
      && (!fighter.costume || fighter.costume === 'original')
      ? costumeEntries.get(fighter.uid)?.get('trenchcoat') : null);
  }
  function previewDatum(fighter, face = -1) {
    const entry = previewEntry(fighter);
    if (!entry || ![1, -1].includes(face)) return null;
    const body = previewBody(entry, face), frame = body?.frame;
    if (!frame || (face !== entry.facing && !entry.oppositeActions && entry.mirror !== true)) return null;
    const pivotX = frame.rect[2] * frame.pivot[0];
    const result = (sourceX, measurement, band) => Object.freeze({ sourceX, pivotX,
      measurement, ...(band ? { band } : {}), file: frame.file, sha256: frame.sha256,
      rect: [...frame.rect], previewOnly: true });
    // Art can supply a reviewed waist/chassis axis on each independently drawn face.
    // This datum never replaces frame.pivot, collision geometry or world coordinates.
    if (finite(frame.previewDatumX)) return result(frame.previewDatumX, 'reviewed-source-body-datum');
    const reviewed = reviewedPreviewDatums[frame.sha256 + ':' + frame.rect.join(',')];
    if (reviewed) return result(reviewed.x, 'reviewed-source-chassis-datum', reviewed.band);
    const cached = previewDatumMeasurements.get(entry)?.get(face);
    if (cached) return cached;
    const top = finite(body.top) ? body.top : body.bottom - body.height;
    const axis = measureBodyAxis(frame, top, body.height);
    if (!axis) return result(pivotX, 'preserved-source-pivot');
    const measured = result(axis.x, 'native-alpha-body-band', axis.band);
    let directions = previewDatumMeasurements.get(entry);
    if (!directions) { directions = new Map(); previewDatumMeasurements.set(entry, directions); }
    directions.set(face, measured); return measured;
  }
  // Read only the lower torso band. Both an idle and a separately drawn
  // gesture use this landmark, without changing either frame's combat pivot.
  function measureBodyAxis(frame, top, height) {
    const loaded = images.get(frame.file), [sx, sy, sw, sh] = frame.rect;
    if (loaded?.state !== 'ready' || !root.document?.createElement ||
      !Number.isInteger(sw) || !Number.isInteger(sh) || sw * sh > 2097152) return null;
    const first = Math.max(0, Math.round(top + height * .47));
    const last = Math.min(sh - 1, Math.round(top + height * .65));
    const rows = last - first + 1;
    if (rows < 3) return null;
    const canvas = root.document.createElement('canvas'); canvas.width = sw; canvas.height = rows;
    try {
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return null;
      if (frame.clipPolygon) {
        context.beginPath(); frame.clipPolygon.forEach((point, i) => {
          if (i) context.lineTo(point[0] * sw, point[1] * sh - first);
          else context.moveTo(point[0] * sw, point[1] * sh - first);
        }); context.closePath(); context.clip();
      }
      context.drawImage(loaded.image, sx, sy + first, sw, rows, 0, 0, sw, rows);
      const data = context.getImageData(0, 0, sw, rows).data;
      const centres = [];
      for (let y = 0; y < rows; y++) {
        const occupied = [];
        for (let x = 0; x < sw; x++) if (data[(y * sw + x) * 4 + 3] >= 16) occupied.push(x + .5);
        if (occupied.length >= 3) centres.push(occupied[Math.floor(occupied.length / 2)]);
      }
      if (centres.length < 3) return null;
      centres.sort((a, b) => a - b);
      return { x: centres[Math.floor(centres.length / 2)], band: [first, last] };
    } catch (_) { return null; }
    finally { canvas.width = canvas.height = 1; }
  }
  // Source pixels are independent of side, portrait size and display density.
  // Cache even a denied read for this decoded image. A retry may replace it.
  const gestureAxes = new WeakMap();
  function selectionGestureAxis(frame, measureInk = false) {
    if (!measureInk && finite(frame.previewDatumX)) return frame.previewDatumX;
    const source = images.get(frame.file);
    if (source?.state !== 'ready') return null;
    let axes = gestureAxes.get(source);
    if (!axes) { axes = new WeakMap(); gestureAxes.set(source, axes); }
    if (axes.has(frame)) return axes.get(frame);
    const x = measureBodyAxis(frame, 0, frame.rect[3])?.x ?? null;
    axes.set(frame, x);
    return x;
  }
  // The two large Versus portraits share a camera. A 220-unit fighter (1.82 m)
  // occupies up to 76% of the panel. Very narrow panels constrain both sides.
  // Never let an unused costume set the magnification for the whole wardrobe.
  function selectionFrame(box, pixels, aspect, posture = 1, above = 1, below = 0) {
    const { x, y, width, height } = box;
    const inset = Math.min(width, height) * .025;
    const floor = y + height * .944;
    // Keep the compact camera through the original 270px card (two borders).
    // On wider cards reserve lateral space for gestures at the same scale as idle.
    const compact = Math.min(width, 268) * 1.035;
    const unit = Math.min(height * .76, Math.max(compact, width * .92)) / 220;
    const target = pixels * unit;
    const limit = Math.min((width - 2 * inset) / aspect, (floor - y - inset) / above,
      below > 0 ? (y + height - inset - floor) / below : Infinity);
    const standingHeight = Math.min(target, limit / posture);
    return { floor, inset, unit, target, standingHeight, height: standingHeight * posture };
  }
  // Maximum of both native idle ink spans (width / height), for original
  // silhouettes wider than the common camera. The other facing can be on
  // a separate, unloaded page. These values avoid a zoom after it decodes.
  const pairedIdleSpans = {
    core__raging_raven: 1.12085,
    core__crying_wolf: 1.54425,
    core__screaming_mantis: 1.22986,
    core__fury: 1.03881,
    core__solidus: 1.01802,
    core__raiden: 0.95334,
    core__raven: 0.98102,
    core__bigboss_sr: 0.65124,
    archive__harab: 0.8127,
    archive__captain: 0.9547,
    archive__dhorse: 1.15854,
    npc53__boss_horse_mgs3: 1.30865,
    pass19__crawler_survive: 2.6356,
    pass19__big_mouth_survive: 1.8702,
    pass19__frostbite_survive: 2.07767,
    pass19__raptor_mgr: 1.0584,
    pass19__mastiff_mgr: 0.91576,
    pass19__slider_mgr: 4.71429,
  };
  // Independent left/right drawings with a span wide enough to affect
  // magnification. Scope each measurement to that exact garment.
  const pairedCostumeSpans = {
    // Wide limbs on the Essor sheets need room on both sides from the
    // first draw. Each span is relative to that sheet's standing height.
    completion44__armored_wanderer_44: {
      'oc-metalgear-archive': 479 / 421
    },
    pass19__big_mouth_survive: {
      'oc-cyborg-archive': 495 / 275,
      'oc-furry-archive': 537 / 279,
      'oc-retro-archive': 492 / 272,
      'oc-tuxedo-archive': 499 / 283
    },
    pass19__wanderer_survive: {
      'oc-metalgear-archive': 609 / 440
    },
    pass19__tracker_survive: {
      'oc-metalgear-archive': 499 / 426
    },
    pass19__frostbite_survive: {
      'oc-metalgear-archive': 509 / 340
    },
    archive__captain: {
      'survive-eva-jumpsuit-closed': 1.1579,
      'survive-naked-snake-fatigues': 1.18618,
      'survive-naked-snake-sneaking-suit': 1.14779,
      'survive-the-boss-sneaking-suit-closed': 1.15803,
      'survive-haven-trooper': 1.05926,
      'oc-cyborg-archive': 1.25175,
      'oc-furry-archive': 1.01083,
      'oc-metalgear-archive': 1.52695,
      'oc-tuxedo-archive': 1.13423,
      'zombie-archive': 1.27778
    },
    archive__golab: {
      'retro-msx': 0.94937
    },
    core__crying_wolf: {
      retro: 2.13127,
      cyborg: 2.0476,
      survive: 1.9969,
      metalgear: 1.9922,
      tuxedo: 1.77075,
      zombie: 2.11845,
      furry: 2.04676,
      'mgs4-nextgen': 1.54098
    },
    core__fury: {
      metalgear: 1.23044
    },
    core__leone: {
      tuxedo: 0.88966
    },
    core__mistral: {
      metalgear: 0.98796
    },
    core__ocelot_mgs1: {
      metalgear: 1.21225
    },
    core__olga_mgs2: {
      metalgear: 0.8866
    },
    core__pyro: {
      cyborg: 0.91592,
      tuxedo: 0.90667
    },
    core__raging_raven: {
      'mgs4-nextgen': 0.83751,
      tuxedo: 0.9547
    },
    core__raiden: {
      metalgear: 0.9372,
      'white-armor': 0.9604,
      'inferno-armor': 0.9604,
      'commando-armor': 0.94737
    },
    core__owl: {
      // The folded wing in guard reaches 269 px from the torso on sheet 739.
      // Keep that space on either side from the first idle draw.
      'oc-metalgear-archive': 538 / 451
    },
    core__raven: {
      cyborg: 1.33612,
      furry: 1.25156,
      survive: 1.13662,
      metalgear: 1.29116,
      retro: 1.25931,
      tuxedo: 0.87623,
      'zombie': 1.18651
    },
    core__redblaster_mg2: {
      // Sheet 685 extends both arms in guard. Reserve its full width from
      // the first idle draw, before the gesture sheet has finished loading.
      'oc-metalgear-archive': 492 / 452
    },
    core__screaming_mantis: {
      'mgs4-nextgen': 0.92017,
      tuxedo: 1.04373
    },
    core__snake_mgs2: {
      metalgear: 0.88236
    },
    core__solid: {
      metalgear: 1.39407
    },
    core__solidus: {
      'retro-msx': 1.02621,
      tuxedo: 0.91799
    },
    core__sundowner: {
      'mgr-six-reactive-shields': 1.0924,
      'mgr-phase2-closed-visor': 1,
      survive: 0.92721
    },
    // Reserve room for the widest step or guard before the first idle draw.
    core__ninja_mg2: { 'oc-metalgear-archive': 1.14461 },
    archive__gustava_heffner: { 'oc-metalgear-archive': 1.07192 },
    archive__ishmael: { 'oc-metalgear-archive': 1.11634 },
    archive__laughing_beauty: { 'oc-metalgear-archive': 1.13083 },
    core__laughing_octopus: { 'cyborg': 0.94077, 'zombie': 0.9544, 'retro': 0.93997, 'metalgear': 1.25577 },
    archive__man_on_fire: { 'oc-survive-archive': 0.87905, 'oc-furry-archive': 0.87057, 'oc-metalgear-archive': 1.33781, 'zombie-archive': 0.86445 },
    roster50__otacon_mgs1: { 'oc-metalgear-archive': 1.00221 },
    archive__raging_beauty: { 'oc-metalgear-archive': 1.22378 },
    // Reserve room for the widest step or guard before the first idle draw.
    completion44__gurlukovich_merc_44: { 'oc-survive-archive': 1.00636, 'oc-furry-archive': 0.95464, 'oc-metalgear-archive': 1.39992, 'zombie-archive': 0.92191 },
    archive__raiden_vr: { 'oc-cyborg-archive': 0.96645, 'oc-survive-archive': 0.92779, 'oc-furry-archive': 1.01743, 'oc-metalgear-archive': 1.34856, 'zombie-archive': 0.94659 },
    completion44__saintlogic_guard_44: { 'oc-survive-archive': 0.94542, 'oc-metalgear-archive': 1.16264 },
    core__snake_mg2: { 'oc-metalgear-archive': 1.24655 },
    // Reserve room for the widest step or guard before the first idle draw.
    archive__ddog: { 'official--battle-dress': 1.3162, 'oc-cyborg-archive': 1.36915, 'oc-survive-archive': 1.38859, 'oc-furry-archive': 1.37106, 'oc-metalgear-archive': 1.17318, 'official--sneaking-suit-stun': 1.39848, 'official--tactical-fulton': 1.28644, 'oc-tuxedo-archive': 1.30629, 'zombie-archive': 1.31714 },
    archive__snake_tts: { 'oc-furry-archive': 0.98077, 'oc-metalgear-archive': 1.11456 },
    // Reserve room for the widest step or guard before the first idle draw.
    archive__chris_survive: { 'oc-cyborg-archive': 1.0088, 'oc-furry-archive': 0.93433, 'oc-metalgear-archive': 1.20048, 'oc-tuxedo-archive': 0.96211, 'zombie-archive': 0.97199 },
    archive__dan_survive: { 'oc-metalgear-archive': 0.96637 },
    archive__miranda_survive: { 'oc-cyborg-archive': 0.96163, 'oc-furry-archive': 1.05794, 'oc-metalgear-archive': 1.00935, 'oc-retro-archive': 0.93585 },
    archive__goodluck: { 'oc-metalgear-archive': 0.92576 },
    npc53__joseph_gruen_survive: { 'oc-furry-archive': 0.92485, 'oc-metalgear-archive': 1.19003 },
    npc53__chloe_dubois_survive: { 'oc-metalgear-archive': 1.02928 },
    // Reserve room for the widest step or guard before the first idle draw.
    pass19__gekko_mgr: { 'oc-survive-archive': 0.80883, 'oc-furry-archive': 0.81858, 'oc-metalgear-archive': 1.10384, 'oc-retro-archive': 0.836, 'oc-tuxedo-archive': 0.85746, 'zombie-archive': 0.9141 },
    pass19__gekko_missile_mgs4: { 'oc-survive-archive': 0.97917, 'oc-furry-archive': 1.00444, 'oc-metalgear-archive': 1.02278, 'oc-retro-archive': 0.91396, 'oc-tuxedo-archive': 0.88572, 'zombie-archive': 0.96437 },
    pass19__gekko_suicide_mgs4: { 'oc-survive-archive': 0.75693, 'oc-furry-archive': 0.76201, 'oc-metalgear-archive': 0.76806, 'oc-retro-archive': 0.67756, 'oc-tuxedo-archive': 0.75372, 'zombie-archive': 0.76459 },
    pass19__dwarf_gekko_trenchcoat_mgs4: { 'oc-survive-archive': 0.96272, 'oc-furry-archive': 0.96399, 'oc-metalgear-archive': 0.84362, 'oc-retro-archive': 0.82183, 'oc-tuxedo-archive': 0.94081, 'zombie-archive': 0.83756 },
    completion__mk3_mgs4: { 'oc-survive-archive': 0.77755, 'oc-furry-archive': 0.86821, 'oc-metalgear-archive': 0.88337, 'oc-retro-archive': 0.77106, 'oc-tuxedo-archive': 0.82213, 'zombie-archive': 0.77828 },
    pass19__mastiff_mgr: { 'oc-survive-archive': 0.88506, 'oc-furry-archive': 0.91096, 'oc-metalgear-archive': 0.88915, 'oc-retro-archive': 0.90488, 'oc-tuxedo-archive': 0.99064, 'zombie-archive': 0.97177 },
    pass19__raptor_mgr: { 'oc-survive-archive': 1.08707, 'oc-furry-archive': 1.12562, 'oc-metalgear-archive': 1.14394, 'oc-retro-archive': 1.0642, 'oc-tuxedo-archive': 1.04196, 'zombie-archive': 1.02673 },
    pass19__fenrir_mgr: { 'oc-survive-archive': 1.61825, 'oc-furry-archive': 1.71097, 'oc-metalgear-archive': 1.5095, 'oc-retro-archive': 1.5627, 'oc-tuxedo-archive': 1.55219, 'zombie-archive': 1.53243 },
    pass19__hammerhead_mgr: { 'oc-survive-archive': 2.00396, 'oc-furry-archive': 1.53871, 'oc-metalgear-archive': 1.54192, 'oc-retro-archive': 2.27953, 'oc-tuxedo-archive': 1.89531, 'zombie-archive': 1.94056 },
    pass19__slider_mgr: { 'oc-survive-archive': 2.49351, 'oc-furry-archive': 1.99582, 'oc-metalgear-archive': 1.33242, 'oc-retro-archive': 2.56123, 'oc-tuxedo-archive': 2.42728, 'zombie-archive': 2.20536 },
    core__khamsin: { 'dite-archive': 1.46814, 'oc-furry-archive': 1.49743, 'oc-metalgear-archive': 1.66125, 'oc-retro-archive': 1.49351, 'oc-tuxedo-archive': 1.47118, 'zombie-archive': 1.39163 },
    npc53__arthropod_pod_pw: { 'oc-survive-archive': 0.76552, 'oc-furry-archive': 0.78139, 'oc-metalgear-archive': 0.87634, 'oc-retro-archive': 0.69932, 'oc-tuxedo-archive': 0.80139, 'zombie-archive': 0.72384 },
    npc53__avian_pod_pw: { 'oc-survive-archive': 0.77075, 'oc-furry-archive': 1.02814, 'oc-metalgear-archive': 0.88076, 'oc-retro-archive': 0.66443, 'oc-tuxedo-archive': 0.67473, 'zombie-archive': 0.86929 },
    npc53__mammal_pod_pw: { 'oc-survive-archive': 1.05708, 'oc-furry-archive': 1.17932, 'oc-metalgear-archive': 1.01069, 'oc-retro-archive': 1.05812, 'oc-tuxedo-archive': 1.09286, 'zombie-archive': 1.05275 },
    npc53__reptile_pod_pw: { 'oc-survive-archive': 0.69824, 'oc-furry-archive': 0.77305, 'oc-metalgear-archive': 0.83259, 'oc-retro-archive': 0.62827, 'oc-tuxedo-archive': 0.6088, 'zombie-archive': 0.59534 },
    npc53__al_ai_mgs4: { 'oc-survive-archive': 0.77556, 'oc-furry-archive': 1.08201, 'oc-metalgear-archive': 0.96484, 'oc-retro-archive': 0.82202, 'oc-tuxedo-archive': 0.77427, 'zombie-archive': 0.78086 },
    npc53__gw_ai_mgs4: { 'oc-survive-archive': 0.86606, 'oc-furry-archive': 0.82506, 'oc-metalgear-archive': 0.83489, 'oc-retro-archive': 0.81599, 'oc-tuxedo-archive': 0.79033, 'zombie-archive': 0.86543 },
    npc53__jd_ai_mgs4: { 'oc-survive-archive': 1.05073, 'oc-furry-archive': 1.02084, 'oc-metalgear-archive': 1.02798, 'oc-retro-archive': 1.04196, 'oc-tuxedo-archive': 1.02583, 'zombie-archive': 1.05204 },
    npc53__tj_ai_mgs4: { 'oc-survive-archive': 0.96484, 'oc-furry-archive': 1.05148, 'oc-metalgear-archive': 0.82183, 'oc-retro-archive': 1.10142, 'oc-tuxedo-archive': 0.95824, 'zombie-archive': 1.03645 },
    npc53__tr_ai_mgs4: { 'oc-survive-archive': 0.99532, 'oc-furry-archive': 1.00456, 'oc-metalgear-archive': 0.879, 'oc-retro-archive': 1.04051, 'oc-tuxedo-archive': 1.00465, 'zombie-archive': 1.0595 },
    pass40__raiden_r00: { 'zombie': 0.76552, 'survive': 0.98101, 'oc-furry-archive': 0.98904, 'oc-retro-archive': 0.89451, 'metalgear': 0.9199, 'oc-tuxedo-archive': 1.01542 },
    core__snake_pw: { 'zombie': 0.73183, 'pw-jungle-fatigues-auscam': 0.80063, 'pw-jungle-fatigues-black': 0.80519, 'official--jungle-fatigues-choco-chip': 0.75372, 'pw-jungle-fatigues-comrade': 1.01567, 'pw-jungle-fatigues-dpm': 0.90615, 'official--jungle-fatigues-gear-rex': 0.8071, 'pw-jungle-fatigues-green': 1.00387, 'pw-jungle-fatigues-g-and-j': 0.85831, 'pw-jungle-fatigues-khaki': 0.83123, 'official--jungle-fatigues-leaf': 0.83032, 'pw-jungle-fatigues-navy-blue': 0.8413, 'official--jungle-fatigues-neo-moss': 0.8344, 'official--jungle-fatigues-rathalos': 0.84616, 'pw-jungle-fatigues-red': 0.82857, 'official--jungle-fatigues-snake-camo': 0.84293, 'official--jungle-fatigues-splitter': 0.71992, 'official--jungle-fatigues-squares': 0.76345, 'official--jungle-fatigues-stench': 0.78385, 'official--jungle-fatigues-tiger-stripe': 0.78427, 'official--jungle-fatigues-tigrex': 0.75263, 'pw-jungle-fatigues-tree-bark': 0.74713, 'pw-jungle-fatigues-water': 0.85297, 'pw-jungle-fatigues-white': 0.81258, 'pw-jungle-fatigues-yellow': 0.70316, 'official--miller-uniform': 0.7, 'pw-naked': 0.72643, 'pw-sneaking-suit': 0.82138, 'pw-swim-trunks': 0.77851, 'official--plain-tshirt': 0.67634, 'pw-tuxedo': 0.74726, 'official--ut-n425l': 0.70233, 'official--ut-big-boss-tshirt': 0.70679, 'metalgear': 1.15715, 'oc-furry-archive': 0.97669, 'survive': 0.69813, 'cyborg': 0.86329 },
    npc53__adam_mgs3: { 'zombie-archive': 0.86481, 'oc-metalgear-archive': 1.18549, 'oc-tuxedo-archive': 0.83594, 'oc-furry-archive': 1.00001, 'oc-retro-archive': 0.85225, 'oc-survive-archive': 0.77955, 'oc-cyborg-archive': 0.77186 },
    npc53__adam_prototype_mgs4: { 'zombie-archive': 0.71303, 'oc-metalgear-archive': 1.21945, 'oc-tuxedo-archive': 0.71159, 'oc-furry-archive': 0.86417, 'oc-retro-archive': 0.74533, 'oc-survive-archive': 0.72384, 'oc-cyborg-archive': 0.87821 },
    roster51__granin_delta: { 'zombie-archive': 0.87955, 'oc-metalgear-archive': 1.37461, 'oc-tuxedo-archive': 0.83253, 'oc-furry-archive': 0.93601, 'oc-retro-archive': 0.73902, 'oc-survive-archive': 0.80578, 'oc-cyborg-archive': 0.91277 },
    roster50__alice_acid: { 'zombie-archive': 0.77881, 'oc-metalgear-archive': 1.12399, 'oc-tuxedo-archive': 0.86241, 'oc-furry-archive': 0.8412, 'oc-retro-archive': 0.89136, 'oc-survive-archive': 0.86468, 'oc-cyborg-archive': 0.73761 },
    archive__arcade_operator: { 'zombie-archive': 0.7663, 'oc-metalgear-archive': 1.06831, 'oc-tuxedo-archive': 0.80836, 'oc-furry-archive': 0.82767, 'oc-retro-archive': 0.71567, 'oc-survive-archive': 0.69758, 'oc-cyborg-archive': 0.72822 },
    pass19__assassin_box_pw: { 'zombie-archive': 1.01733, 'oc-metalgear-archive': 1.07268, 'oc-tuxedo-archive': 0.94639, 'oc-furry-archive': 1.03694, 'oc-retro-archive': 0.95363, 'oc-survive-archive': 0.95014, 'oc-cyborg-archive': 1.08374 },
    completion__augustine_eguabon: { 'zombie-archive': 0.7591, 'oc-metalgear-archive': 1.21727, 'oc-tuxedo-archive': 0.72565, 'oc-furry-archive': 0.86364, 'oc-retro-archive': 0.73984, 'oc-survive-archive': 0.77084, 'oc-cyborg-archive': 0.82901 },
    // On compact cards the idle leans right. Reserve both sides of its
    // torso axis so the guard stays anchored through the entrance.
    npc53__bb_acid2: { 'zombie-archive': 379 / 314, 'oc-metalgear-archive': 1.52813, 'oc-tuxedo-archive': 1.03022, 'oc-furry-archive': 1.18837, 'oc-retro-archive': 1.10424, 'oc-survive-archive': 1.13106, 'oc-cyborg-archive': 1.04177 },
    core__bigboss_sr: { 'zombie-archive': 0.89579, 'official--pre-transformation': 0.68102, 'oc-metalgear-archive': 1.01523, 'oc-tuxedo-archive': 1.01024, 'oc-furry-archive': 1.06046, 'oc-retro-archive': 0.919, 'dite-archive': 0.94102 },
    core__snake_gz: { 'zombie-archive': 0.75511, 'oc-metalgear-archive': 1.23854, 'oc-tuxedo-archive': 0.72917, 'oc-furry-archive': 0.93132, 'oc-retro-archive': 0.63225, 'dite-archive': 0.62858, 'cyborg': 0.77691 },
    core__bigboss_mg1: { 'zombie-archive': 0.80953, 'oc-metalgear-archive': 1.09764, 'oc-tuxedo-archive': 0.82921, 'oc-furry-archive': 0.83738, 'oc-retro-archive': 0.68815, 'oc-survive-archive': 0.74648, 'oc-cyborg-archive': 0.82052 },
    core__bigboss_mg2: { 'zombie-archive': 0.80225, 'oc-metalgear-archive': 1.141, 'oc-tuxedo-archive': 0.82599, 'oc-furry-archive': 0.81378, 'oc-retro-archive': 0.76667, 'dite-archive': 0.73243, 'oc-cyborg-archive': 0.84792 },
    completion__big_boss_epilogue: { 'zombie-archive': 0.82706, 'oc-metalgear-archive': 1.3811, 'oc-tuxedo-archive': 0.8063, 'oc-furry-archive': 1, 'oc-retro-archive': 0.73757, 'oc-survive-archive': 0.87067, 'oc-cyborg-archive': 0.95958 },
    completion44__black_chamber_soldier_44: { 'zombie-archive': 0.72748, 'oc-metalgear-archive': 1.5246, 'oc-tuxedo-archive': 0.70803, 'oc-furry-archive': 0.81191, 'oc-retro-archive': 0.77394, 'oc-survive-archive': 0.81222, 'oc-cyborg-archive': 0.7532 },
    roster50__boris_mgr: { 'zombie-archive': 0.7618, 'oc-metalgear-archive': 1.12369, 'oc-tuxedo-archive': 0.84504, 'oc-furry-archive': 0.93767, 'oc-retro-archive': 0.73066, 'oc-survive-archive': 0.76272, 'oc-cyborg-archive': 0.83261 },
    pass19__bomb_box_pw: { 'zombie-archive': 1.14246, 'oc-metalgear-archive': 1.23324, 'oc-tuxedo-archive': 1.22007, 'oc-furry-archive': 1.317, 'oc-retro-archive': 0.93389, 'oc-survive-archive': 0.9149, 'oc-cyborg-archive': 1.13462 },
    pass19__smoke_box_pw: { 'zombie-archive': 1.2297, 'oc-metalgear-archive': 1.37651, 'oc-tuxedo-archive': 1.13006, 'oc-furry-archive': 1.20724, 'oc-retro-archive': 1.04805, 'oc-survive-archive': 0.98612, 'oc-cyborg-archive': 1.10305 },
    pass19__stun_box_pw: { 'zombie-archive': 1.15562, 'oc-metalgear-archive': 1.10765, 'oc-tuxedo-archive': 1.12538, 'oc-furry-archive': 0.92416, 'oc-retro-archive': 0.94051, 'oc-survive-archive': 1.06966, 'oc-cyborg-archive': 1.17129 },
    pass19__box_tank_pw: { 'zombie-archive': 1.12975, 'oc-metalgear-archive': 1.45152, 'oc-tuxedo-archive': 1.12608, 'oc-furry-archive': 1.32143, 'oc-retro-archive': 1.18628, 'oc-survive-archive': 1.37097, 'oc-cyborg-archive': 1.08216 },
    pass19__box_tank_smoke_pw: { 'zombie-archive': 1.2397, 'oc-metalgear-archive': 1.38339, 'oc-tuxedo-archive': 1.29393, 'oc-furry-archive': 1.58194, 'oc-retro-archive': 1.27541, 'oc-survive-archive': 1.34783, 'oc-cyborg-archive': 1.18545 },
    pass19__box_tank_stun_pw: { 'zombie-archive': 1.1883, 'oc-metalgear-archive': 1.24716, 'oc-tuxedo-archive': 1.2574, 'oc-furry-archive': 1.43479, 'oc-retro-archive': 1.29352, 'oc-survive-archive': 1.4127, 'oc-cyborg-archive': 1.264 },
    roster50__mcbride_gb: { 'zombie-archive': 0.74023, 'oc-metalgear-archive': 0.97381, 'oc-tuxedo-archive': 0.78327, 'oc-furry-archive': 0.90499, 'oc-retro-archive': 0.87734, 'oc-survive-archive': 0.81948, 'oc-cyborg-archive': 0.87345 },
    npc53__carlos_esmeralda_mgs1: { 'zombie-archive': 0.84106, 'oc-metalgear-archive': 0.97466, 'oc-tuxedo-archive': 0.78847, 'oc-furry-archive': 0.95139, 'oc-retro-archive': 0.90466, 'oc-survive-archive': 0.92254, 'oc-cyborg-archive': 0.87111 },
    archive__carter_survive: { 'zombie-archive': 0.76806, 'oc-metalgear-archive': 1.18582, 'oc-tuxedo-archive': 0.69754, 'oc-furry-archive': 0.72912, 'oc-retro-archive': 0.65991, 'oc-survive-collection': 0.79311, 'oc-cyborg-archive': 0.83265 },
    archive__chaigidiel: { 'zombie-archive': 0.96189, 'oc-metalgear-archive': 1.0175, 'oc-tuxedo-archive': 0.83954, 'oc-furry-archive': 0.94725, 'oc-retro-archive': 0.87858, 'oc-survive-archive': 0.84085, 'oc-cyborg-archive': 0.97363 },
    npc53__schmeiser_acid: { 'zombie-archive': 0.70872, 'oc-metalgear-archive': 0.92787, 'oc-tuxedo-archive': 0.67171, 'oc-furry-archive': 0.88117, 'oc-retro-archive': 0.76298, 'oc-survive-archive': 0.75059, 'oc-cyborg-archive': 0.77084 },
    npc53__chico_gz: { 'zombie-archive': 0.69518, 'oc-metalgear-archive': 0.85889, 'oc-tuxedo-archive': 0.76356, 'oc-furry-archive': 1.03096, 'oc-retro-archive': 0.6775, 'oc-survive-archive': 0.75349, 'oc-cyborg-archive': 0.82068 },
    roster50__codetalker_mgsv: { 'zombie-archive': 0.93883, 'oc-metalgear-archive': 1.1161, 'oc-tuxedo-archive': 0.86445, 'oc-furry-archive': 0.82506, 'oc-retro-archive': 0.8125, 'oc-survive-archive': 0.81885, 'oc-cyborg-archive': 0.94385 },
    roster50__colonel_ai_mgs2: { 'zombie-archive': 0.68202, 'oc-metalgear-archive': 0.78473, 'oc-tuxedo-archive': 0.7055, 'oc-furry-archive': 0.81265, 'oc-retro-archive': 0.64824, 'oc-survive-archive': 0.75297, 'oc-cyborg-archive': 0.87369 },
    npc53__daniel_quinn_mgs2: { 'zombie-archive': 0.69955, 'oc-metalgear-archive': 1.20059, 'oc-tuxedo-archive': 0.66881, 'oc-furry-archive': 0.66593, 'oc-retro-archive': 0.66151, 'oc-survive-archive': 0.71652, 'oc-cyborg-archive': 0.74201 },
    archive__skowronski_mpo: { 'zombie-archive': 0.85747, 'oc-metalgear-archive': 1.50474, 'oc-tuxedo-archive': 0.79677, 'oc-furry-archive': 0.75, 'oc-retro-archive': 0.65376, 'oc-survive-archive': 0.7399, 'oc-cyborg-archive': 0.88413 },
    npc53__consuela_acid2: { 'zombie-archive': 0.78212, 'oc-metalgear-archive': 1.15065, 'oc-tuxedo-archive': 0.66745, 'oc-furry-archive': 0.92858, 'oc-retro-archive': 0.65973, 'oc-survive-archive': 0.7005, 'oc-cyborg-archive': 0.77355 },
    roster50__courtney_mgr: { 'zombie-archive': 0.59368, 'oc-metalgear-archive': 1.19438, 'oc-tuxedo-archive': 0.61135, 'oc-furry-archive': 0.7295, 'oc-retro-archive': 0.62005, 'oc-survive-archive': 0.84361, 'oc-cyborg-archive': 0.37988 },
    completion__dalton_acid2: { 'zombie-archive': 0.80132, 'oc-metalgear-archive': 1.12565, 'oc-tuxedo-archive': 0.74829, 'oc-furry-archive': 0.73171, 'oc-retro-archive': 0.77673, 'oc-survive-archive': 0.75616, 'oc-cyborg-archive': 0.75914 },
    npc53__dave_copeland_acid2: { 'zombie-archive': 0.86151, 'oc-metalgear-archive': 1.07796, 'oc-tuxedo-archive': 0.75228, 'oc-furry-archive': 0.83748, 'oc-retro-archive': 0.70492, 'oc-survive-archive': 0.79053, 'oc-cyborg-archive': 0.75287 },
    npc53__dead_cell_mystic_mgs2: { 'zombie-archive': 0.79412, 'oc-metalgear-archive': 0.94391, 'oc-tuxedo-archive': 0.73914, 'oc-furry-archive': 0.92701, 'oc-retro-archive': 0.73114, 'oc-survive-archive': 0.91612, 'oc-cyborg-archive': 0.78145 },
    archive__decoy: { 'zombie-archive': 0.86758, 'oc-metalgear-archive': 1.4133, 'oc-tuxedo-archive': 0.78588, 'oc-furry-archive': 0.93955, 'oc-retro-archive': 0.72749, 'oc-survive-archive': 0.85349, 'oc-cyborg-archive': 0.82693 },
    roster51__decoy_tts: { 'zombie-archive': 0.74611, 'oc-metalgear-archive': 0.99243, 'oc-tuxedo-archive': 0.68641, 'oc-furry-archive': 1.00754, 'oc-retro-archive': 0.61798, 'oc-survive-archive': 0.86667, 'oc-cyborg-archive': 0.74681 },
    npc53__delgado_acid2: { 'zombie-archive': 0.80706, 'oc-metalgear-archive': 1.08479, 'oc-tuxedo-archive': 0.80213, 'oc-furry-archive': 0.87693, 'oc-retro-archive': 0.7602, 'oc-survive-archive': 0.81337, 'oc-cyborg-archive': 0.81568 },
    roster50__diane_mg1: { 'zombie-archive': 0.72545, 'oc-metalgear-archive': 0.91396, 'oc-tuxedo-archive': 0.65689, 'oc-furry-archive': 0.65257, 'oc-retro-archive': 0.71789, 'oc-survive-archive': 0.58087, 'oc-cyborg-archive': 0.77359 },
    roster51__dolzaev_mgr: { 'zombie-archive': 0.78971, 'oc-metalgear-archive': 0.83059, 'oc-tuxedo-archive': 0.7797, 'oc-furry-archive': 0.96029, 'oc-retro-archive': 0.67199, 'oc-survive-archive': 0.78781, 'oc-cyborg-archive': 0.85808 },
    roster50__anderson_mgs1: { 'zombie-archive': 0.68375, 'oc-metalgear-archive': 1.05898, 'oc-tuxedo-archive': 0.65169, 'oc-furry-archive': 0.56985, 'oc-retro-archive': 0.89126, 'oc-survive-archive': 0.70344, 'oc-cyborg-archive': 0.78309 },
    npc53__dr_clark_mgs1: { 'zombie-archive': 0.77384, 'oc-metalgear-archive': 1.05899, 'oc-tuxedo-archive': 0.85746, 'oc-furry-archive': 0.72308, 'oc-retro-archive': 0.7534, 'oc-survive-archive': 0.87156, 'oc-cyborg-archive': 0.74531 },
    roster50__marv_mg2: { 'zombie-archive': 0.70195, 'oc-metalgear-archive': 0.91963, 'oc-tuxedo-archive': 0.73155, 'oc-furry-archive': 0.92858, 'oc-retro-archive': 0.74868, 'oc-survive-archive': 0.74631, 'oc-cyborg-archive': 0.76497 },
    roster50__madnar_mg1: { 'zombie-archive': 0.77412, 'oc-metalgear-archive': 1.017, 'oc-tuxedo-archive': 0.8709, 'oc-furry-archive': 0.97965, 'oc-retro-archive': 0.6721, 'oc-survive-archive': 0.87147, 'oc-cyborg-archive': 0.71975 },
    roster50__ellen_mg1: { 'zombie-archive': 0.741, 'oc-metalgear-archive': 1.16038, 'oc-tuxedo-archive': 0.61248, 'oc-furry-archive': 0.74587, 'oc-retro-archive': 0.64029, 'oc-survive-archive': 0.55757, 'oc-cyborg-archive': 0.79698 },
    npc53__escobar_acid2: { 'zombie-archive': 0.82851, 'oc-metalgear-archive': 1.4784, 'oc-tuxedo-archive': 0.80822, 'oc-furry-archive': 0.8427, 'oc-retro-archive': 0.74939, 'oc-survive-archive': 0.75922, 'oc-cyborg-archive': 0.803 },
    completion__eva_mpo: { 'zombie-archive': 0.67433, 'oc-metalgear-archive': 1.125, 'oc-tuxedo-archive': 0.77851, 'oc-furry-archive': 0.83808, 'oc-retro-archive': 0.70184, 'oc-survive-archive': 0.79177, 'oc-cyborg-archive': 0.67292 },
    core__fatman: { 'zombie-archive': 0.7956, 'oc-metalgear-archive': 0.86299, 'oc-tuxedo-archive': 0.9058, 'oc-furry-archive': 0.91305, 'oc-retro-archive': 0.73602, 'dite-archive': 1.03368, 'cyborg': 1.10085 },
    completion__flemming_acid: { 'zombie-archive': 0.83081, 'oc-metalgear-archive': 1.01938, 'oc-tuxedo-archive': 0.74424, 'oc-furry-archive': 0.93161, 'oc-retro-archive': 0.77231, 'oc-survive-archive': 0.84988, 'oc-cyborg-archive': 0.83011 },
    roster50__four_horsemen_mg2: { 'zombie-archive': 0.66385, 'oc-metalgear-archive': 1.20681, 'oc-tuxedo-archive': 0.73319, 'oc-furry-archive': 0.84754, 'oc-retro-archive': 0.66257, 'oc-survive-archive': 0.77315, 'oc-cyborg-archive': 0.84211 },
    archive__fox_plus: { 'zombie-archive': 0.77468, 'oc-metalgear-archive': 1.125, 'oc-tuxedo-archive': 0.79681, 'oc-furry-archive': 0.89902, 'oc-retro-archive': 0.7355, 'oc-survive-archive': 0.82223, 'oc-cyborg-archive': 0.78775 },
    completion44__fox_trooper_mpo_44: { 'zombie-archive': 0.66595, 'oc-metalgear-archive': 1.26421, 'oc-tuxedo-archive': 0.79167, 'oc-furry-archive': 0.78936, 'oc-retro-archive': 0.76795, 'oc-survive-archive': 0.81412, 'oc-cyborg-archive': 0.78572 },
    completion__gekko_mgs4: { 'zombie-archive': 1.04475, 'official--original-archives': 1.16544, 'oc-metalgear-archive': 1.31363, 'oc-tuxedo-archive': 1.03907, 'oc-furry-archive': 0.93148, 'oc-retro-archive': 0.86685, 'oc-survive-archive': 1.03471 },
    archive__genome_mgo1: { 'zombie-archive': 0.7353, 'oc-metalgear-archive': 1.15687, 'oc-tuxedo-archive': 0.75493, 'oc-furry-archive': 0.7904, 'oc-retro-archive': 0.72749, 'oc-survive-archive': 0.77129, 'oc-cyborg-archive': 0.84914 },
    roster50__kasler_mg2: { 'zombie-archive': 0.65919, 'oc-metalgear-archive': 0.99258, 'oc-tuxedo-archive': 0.76667, 'oc-furry-archive': 0.74371, 'oc-retro-archive': 0.70901, 'oc-survive-archive': 0.71609, 'oc-cyborg-archive': 0.78289 },
    npc53__glaz_gz: { 'zombie-archive': 0.63712, 'oc-metalgear-archive': 1.33049, 'oc-tuxedo-archive': 0.7146, 'oc-furry-archive': 0.72788, 'oc-retro-archive': 0.69231, 'oc-survive-archive': 0.87295, 'oc-cyborg-archive': 0.75214 },
    archive__gray_fox_mg1: { 'zombie-archive': 0.72632, 'oc-metalgear-archive': 1.05168, 'oc-tuxedo-archive': 0.73364, 'oc-furry-archive': 0.83957, 'oc-retro-archive': 0.68239, 'oc-survive-archive': 0.73489, 'oc-cyborg-archive': 0.88748 },
    roster51__guy_savage_delta: { 'zombie-archive': 0.91101, 'oc-metalgear-archive': 1.04774, 'oc-tuxedo-archive': 0.8427, 'oc-furry-archive': 0.95062, 'oc-retro-archive': 0.92858, 'oc-survive-archive': 1.02683, 'oc-cyborg-archive': 0.94861 },
    npc53__hans_davis_acid: { 'zombie-archive': 0.65632, 'oc-metalgear-archive': 0.99018, 'oc-tuxedo-archive': 0.69914, 'oc-furry-archive': 0.86534, 'oc-retro-archive': 0.69139, 'oc-survive-archive': 0.79076, 'oc-cyborg-archive': 0.73334 },
    archive__harab: { 'zombie-archive': 1.00227, 'oc-metalgear-archive': 1.31872, 'oc-tuxedo-archive': 0.93504, 'oc-furry-archive': 1.12802, 'oc-retro-archive': 0.92806, 'oc-survive-archive': 1.09308, 'oc-cyborg-archive': 1.0177 },
    roster50__huey_pw: { 'zombie-archive': 1.02074, 'oc-metalgear-archive': 0.95298, 'oc-tuxedo-archive': 1.03425, 'oc-furry-archive': 1.02445, 'oc-retro-archive': 0.89243, 'oc-survive-archive': 0.93973, 'oc-cyborg-archive': 1.02198 },
    roster51__raikov_delta: { 'zombie-archive': 0.66806, 'oc-metalgear-archive': 1.19941, 'oc-tuxedo-archive': 0.73349, 'oc-furry-archive': 0.9067, 'oc-retro-archive': 0.65541, 'oc-survive-archive': 0.74881, 'oc-cyborg-archive': 0.77067 },
    roster50__harks_gb: { 'zombie-archive': 0.61028, 'oc-metalgear-archive': 0.77602, 'oc-tuxedo-archive': 0.73602, 'oc-furry-archive': 0.65832, 'oc-retro-archive': 0.67682, 'oc-survive-archive': 0.84842, 'oc-cyborg-archive': 0.77709 },
    npc53__jeff_jones_acid: { 'zombie-archive': 0.75165, 'oc-metalgear-archive': 1.28126, 'oc-tuxedo-archive': 0.81759, 'oc-furry-archive': 0.95813, 'oc-retro-archive': 0.76795, 'oc-survive-archive': 0.76335, 'oc-cyborg-archive': 0.90659 },
    roster50__jennifer_mg1: { 'zombie-archive': 0.59792, 'oc-metalgear-archive': 1.01795, 'oc-tuxedo-archive': 0.69804, 'oc-furry-archive': 0.6941, 'oc-retro-archive': 0.72298, 'oc-survive-archive': 0.72326, 'oc-cyborg-archive': 0.92843 },
    archive__jennifer_sr: { 'zombie-archive': 0.70277, 'oc-metalgear-archive': 1.17251, 'oc-tuxedo-archive': 0.67778, 'oc-furry-archive': 0.77009, 'oc-retro-archive': 0.65796, 'oc-survive-archive': 0.73821, 'oc-cyborg-archive': 0.83298 },
    roster50__houseman_mgs1: { 'zombie-archive': 0.6073, 'oc-metalgear-archive': 0.81972, 'oc-tuxedo-archive': 0.62611, 'oc-furry-archive': 0.79568, 'oc-retro-archive': 0.72707, 'oc-survive-archive': 0.78766, 'oc-cyborg-archive': 0.77706 },
    roster50__jacobsen_mg2: { 'zombie-archive': 0.69422, 'oc-metalgear-archive': 0.95834, 'oc-tuxedo-archive': 0.7236, 'oc-furry-archive': 0.73182, 'oc-retro-archive': 0.70239, 'oc-survive-archive': 0.75839, 'oc-cyborg-archive': 0.85922 },
    core__john_sr: { 'zombie-archive': 0.72787, 'oc-metalgear-archive': 0.83515, 'oc-tuxedo-archive': 0.80713, 'oc-furry-archive': 0.80397, 'oc-retro-archive': 0.80761, 'oc-survive-archive': 0.84247, 'oc-cyborg-archive': 0.83437 },
    roster50__johnny_sr_mgs3: { 'zombie-archive': 0.73569, 'oc-metalgear-archive': 1.12968, 'oc-tuxedo-archive': 0.71558, 'oc-furry-archive': 0.74621, 'oc-retro-archive': 0.75241, 'oc-survive-archive': 0.82858, 'oc-cyborg-archive': 0.76294 },
    roster51__johnny_delta: { 'zombie-archive': 0.81685, 'oc-metalgear-archive': 1.14048, 'oc-tuxedo-archive': 0.6796, 'oc-furry-archive': 0.83586, 'oc-retro-archive': 0.68113, 'oc-survive-archive': 0.90244, 'oc-cyborg-archive': 0.91351 },
    roster51__johnny_tts: { 'zombie-archive': 0.80639, 'oc-metalgear-archive': 0.89602, 'oc-tuxedo-archive': 0.69058, 'oc-furry-archive': 0.80923, 'oc-retro-archive': 0.63091, 'oc-survive-archive': 0.76536, 'oc-cyborg-archive': 0.97187 },
    core__jonathan_mpo: { 'zombie-archive': 0.72728, 'oc-metalgear-archive': 1.161, 'oc-tuxedo-archive': 0.85325, 'oc-furry-archive': 0.79711, 'oc-retro-archive': 0.7467, 'dite-archive': 0.91725, 'cyborg': 0.67065 },
    core__jonathan_mgs4: { 'zombie-archive': 0.91045, 'oc-metalgear-archive': 1.13119, 'oc-tuxedo-archive': 0.7065, 'oc-furry-archive': 0.96017, 'oc-retro-archive': 0.90001, 'dite-archive': 0.78971, 'oc-cyborg-archive': 0.93134 },
    npc53__kaz_gz: { 'zombie-archive': 0.61996, 'oc-metalgear-archive': 1.26053, 'oc-tuxedo-archive': 0.75, 'oc-furry-archive': 0.83405, 'oc-retro-archive': 0.71556, 'oc-survive-archive': 0.72223, 'oc-cyborg-archive': 0.95653 },
    roster50__baker_mgs1: { 'zombie-archive': 0.69359, 'oc-metalgear-archive': 1.25898, 'oc-tuxedo-archive': 0.80721, 'oc-furry-archive': 0.93465, 'oc-retro-archive': 0.91204, 'oc-survive-archive': 0.89449, 'oc-cyborg-archive': 0.96376 },
    roster50__kevin_mgr: { 'zombie-archive': 0.6859, 'oc-metalgear-archive': 1.03486, 'oc-tuxedo-archive': 0.82113, 'oc-furry-archive': 0.78664, 'oc-retro-archive': 0.79095, 'oc-survive-archive': 0.74267, 'oc-cyborg-archive': 0.69048 },
    npc53__lena_arrow_acid: { 'zombie-archive': 0.66005, 'oc-metalgear-archive': 1.16748, 'oc-tuxedo-archive': 0.71429, 'oc-furry-archive': 0.75428, 'oc-retro-archive': 0.7418, 'oc-survive-archive': 0.7671, 'oc-cyborg-archive': 0.72845 },
    completion__little_gray_mgs4: { 'zombie-archive': 0.96218, 'oc-metalgear-archive': 1.18, 'oc-tuxedo-archive': 1.00001, 'oc-furry-archive': 0.96767, 'oc-retro-archive': 1.02673, 'oc-survive-archive': 0.99274, 'oc-cyborg-archive': 1.29757 },
    pass19__love_box_pw: { 'zombie-archive': 1.12802, 'oc-metalgear-archive': 1.06683, 'oc-tuxedo-archive': 1.06545, 'oc-furry-archive': 1.47448, 'oc-retro-archive': 0.99748, 'oc-survive-archive': 0.99239, 'oc-cyborg-archive': 1.24318 },
    npc53__lucinda_acid2: { 'zombie-archive': 0.70128, 'oc-metalgear-archive': 1.00456, 'oc-tuxedo-archive': 0.74354, 'oc-furry-archive': 0.84293, 'oc-retro-archive': 0.74497, 'oc-survive-archive': 0.73767, 'oc-cyborg-archive': 0.84469 },
    npc53__zero_2014_mgs4: { 'zombie-archive': 1.13134, 'oc-metalgear-archive': 1.29793, 'oc-tuxedo-archive': 1.03696, 'oc-furry-archive': 1.12346, 'oc-retro-archive': 1.00935, 'oc-survive-archive': 1, 'oc-cyborg-archive': 1.02697 },
    roster51__zero_delta: { 'zombie-archive': 0.66312, 'oc-metalgear-archive': 1.11299, 'oc-tuxedo-archive': 0.72479, 'oc-furry-archive': 0.84566, 'oc-retro-archive': 0.66596, 'oc-survive-archive': 0.68062, 'oc-cyborg-archive': 0.71398 },
    npc53__zero_mpo: { 'zombie-archive': 0.65337, 'oc-metalgear-archive': 0.98265, 'oc-tuxedo-archive': 0.71923, 'oc-furry-archive': 0.71758, 'oc-retro-archive': 0.72271, 'oc-survive-archive': 0.70164, 'oc-cyborg-archive': 0.64894 },
    roster51__miller_mgs1: { 'zombie-archive': 0.6392, 'oc-metalgear-archive': 0.9814, 'oc-tuxedo-archive': 0.68673, 'oc-furry-archive': 0.7526, 'oc-retro-archive': 0.69613, 'oc-survive-archive': 0.77681, 'oc-cyborg-archive': 0.67992 },
    npc53__max_wark_mgs2: { 'zombie-archive': 0.59705, 'oc-metalgear-archive': 0.82379, 'oc-tuxedo-archive': 0.70499, 'oc-furry-archive': 0.73976, 'oc-retro-archive': 0.73718, 'oc-survive-archive': 0.7612, 'oc-cyborg-archive': 0.70287 },
    roster50__meiling_gb: { 'zombie-archive': 0.60639, 'oc-metalgear-archive': 1.07014, 'oc-tuxedo-archive': 0.70727, 'oc-furry-archive': 0.90108, 'oc-retro-archive': 0.71398, 'oc-survive-archive': 0.7854, 'oc-cyborg-archive': 0.74138 },
    roster50__takiyama_acid2: { 'zombie-archive': 0.55908, 'oc-metalgear-archive': 1.00926, 'oc-tuxedo-archive': 0.66316, 'oc-furry-archive': 0.88866, 'oc-retro-archive': 0.70022, 'oc-survive-archive': 0.68654, 'oc-cyborg-archive': 0.60378 },
    npc53__minette_acid: { 'zombie-archive': 0.78233, 'oc-metalgear-archive': 1.15672, 'oc-tuxedo-archive': 0.76191, 'oc-furry-archive': 0.92728, 'oc-retro-archive': 0.94896, 'oc-survive-archive': 0.7476, 'oc-cyborg-archive': 0.89831 },
    npc53__morpho_gz: { 'zombie-archive': 0.67217, 'oc-metalgear-archive': 1.07005, 'oc-tuxedo-archive': 0.72728, 'oc-furry-archive': 0.88504, 'oc-retro-archive': 0.74354, 'oc-survive-archive': 0.74885, 'oc-cyborg-archive': 0.70172 },
    npc53__msf_medic_gz: { 'zombie-archive': 0.6327, 'oc-metalgear-archive': 1.01546, 'oc-tuxedo-archive': 0.7302, 'oc-furry-archive': 0.76596, 'oc-retro-archive': 0.78493, 'oc-survive-archive': 0.75001, 'oc-cyborg-archive': 0.91933 },
    core__nick_sr: { 'zombie-archive': 0.76181, 'oc-metalgear-archive': 1.03812, 'oc-tuxedo-archive': 0.76638, 'oc-furry-archive': 0.94607, 'oc-retro-archive': 0.80401, 'dite-archive': 0.72832, 'oc-cyborg-archive': 0.98923 },
    core__night_fright: { 'zombie-archive': 0.69685, 'oc-metalgear-archive': 1.03945, 'oc-tuxedo-archive': 0.75372, 'oc-furry-archive': 0.90812, 'oc-retro-archive': 0.77875, 'dite-archive': 0.81799, 'oc-cyborg-archive': 1.02537 },
    roster51__sokolov_delta: { 'zombie-archive': 0.69068, 'oc-metalgear-archive': 1.17421, 'oc-tuxedo-archive': 0.77871, 'oc-furry-archive': 0.80211, 'oc-retro-archive': 0.81278, 'oc-survive-archive': 0.85177, 'oc-cyborg-archive': 0.93927 },
    npc53__sokolov_mpo: { 'zombie-archive': 0.87422, 'oc-metalgear-archive': 1.03612, 'oc-tuxedo-archive': 0.79258, 'oc-furry-archive': 0.98894, 'oc-retro-archive': 0.82752, 'oc-survive-archive': 0.74293, 'oc-cyborg-archive': 0.98094 },
    completion44__ocelot_unit_soldier_44: { 'zombie-archive': 0.95169, 'oc-metalgear-archive': 1.12838, 'oc-tuxedo-archive': 0.80632, 'oc-furry-archive': 0.8431, 'oc-retro-archive': 0.72634, 'oc-survive-archive': 0.79499, 'oc-cyborg-archive': 0.93488 },
    roster51__ocelot_delta: { 'zombie-archive': 0.87316, 'oc-metalgear-archive': 1.25543, 'oc-tuxedo-archive': 0.71272, 'oc-furry-archive': 0.79282, 'oc-retro-archive': 0.75765, 'oc-survive-archive': 0.93527, 'oc-cyborg-archive': 0.71671 },
    npc53__old_boy_mgs2: { 'zombie-archive': 0.80912, 'oc-metalgear-archive': 0.89895, 'oc-tuxedo-archive': 0.7797, 'oc-furry-archive': 0.81459, 'oc-retro-archive': 0.82189, 'oc-survive-archive': 0.84498, 'oc-cyborg-archive': 0.85931 },
    npc53__old_snake_mpo_plus: { 'zombie-archive': 0.84305, 'oc-metalgear-archive': 1.18158, 'oc-tuxedo-archive': 0.83334, 'oc-furry-archive': 0.97609, 'oc-retro-archive': 0.80273, 'oc-survive-archive': 0.72312, 'oc-cyborg-archive': 1.04613 },
    archive__old_snake_touch: { 'zombie-archive': 0.94014, 'oc-metalgear-archive': 1.02626, 'oc-tuxedo-archive': 0.72904, 'oc-furry-archive': 0.98696, 'oc-retro-archive': 0.76242, 'oc-survive-archive': 0.70843, 'oc-cyborg-archive': 0.98114 },
    npc53__vr_otacon_mobile: { 'zombie-archive': 0.76573, 'oc-metalgear-archive': 1.07744, 'oc-tuxedo-archive': 0.71856, 'oc-furry-archive': 0.70231, 'oc-retro-archive': 0.81878, 'oc-survive-archive': 0.71856, 'oc-cyborg-archive': 0.63299 },
    roster50__otacon_mobile: { 'zombie-archive': 1.01516, 'oc-metalgear-archive': 1.06745, 'oc-tuxedo-archive': 0.71277, 'oc-furry-archive': 0.84882, 'oc-retro-archive': 0.8042, 'oc-survive-archive': 0.8562, 'oc-cyborg-archive': 1.01238 },
    roster51__otacon_tts: { 'zombie-archive': 0.88717, 'oc-metalgear-archive': 1.31193, 'oc-tuxedo-archive': 0.73364, 'oc-furry-archive': 0.89112, 'oc-retro-archive': 0.72686, 'oc-survive-archive': 0.75, 'oc-cyborg-archive': 1.08875 },
    npc53__palitz_gz: { 'zombie-archive': 0.79221, 'oc-metalgear-archive': 1.08675, 'oc-tuxedo-archive': 0.73291, 'oc-furry-archive': 0.84189, 'oc-retro-archive': 0.66451, 'oc-survive-archive': 0.85035, 'oc-cyborg-archive': 0.69763 },
    roster51__paramedic_delta: { 'zombie-archive': 0.94131, 'oc-metalgear-archive': 1.19104, 'oc-tuxedo-archive': 0.67092, 'oc-furry-archive': 0.88248, 'oc-retro-archive': 0.86423, 'oc-survive-archive': 0.87364, 'oc-cyborg-archive': 0.84435 },
    npc53__paramedic_mpo: { 'zombie-archive': 0.79698, 'oc-metalgear-archive': 1.0341, 'oc-tuxedo-archive': 0.70323, 'oc-furry-archive': 0.85984, 'oc-retro-archive': 0.82782, 'oc-survive-archive': 0.76871, 'oc-cyborg-archive': 0.69743 },
    completion44__parasite_camo_44: { 'zombie-archive': 0.98265, 'oc-metalgear-archive': 1.30805, 'oc-tuxedo-archive': 0.71735, 'oc-furry-archive': 0.72533, 'oc-retro-archive': 0.76139, 'oc-survive-archive': 0.87445, 'oc-cyborg-archive': 1.11364 },
    roster50__stillman_mgs2: { 'zombie-archive': 1.05459, 'oc-metalgear-archive': 0.9841, 'oc-tuxedo-archive': 0.89011, 'oc-furry-archive': 0.86985, 'oc-retro-archive': 0.77978, 'oc-survive-archive': 0.80384, 'oc-cyborg-archive': 0.74256 },
    completion44__praying_mantis_pmc_44: { 'zombie-archive': 0.78436, 'oc-metalgear-archive': 1.03637, 'oc-tuxedo-archive': 0.78618, 'oc-furry-archive': 0.85996, 'oc-retro-archive': 0.79956, 'oc-survive-archive': 0.82751, 'oc-cyborg-archive': 0.97614 },
    roster50__nmani_mgr: { 'zombie-archive': 0.80667, 'oc-metalgear-archive': 1.11548, 'oc-tuxedo-archive': 0.78402, 'oc-furry-archive': 0.80963, 'oc-retro-archive': 0.75054, 'oc-survive-archive': 0.84683, 'oc-cyborg-archive': 0.70676 },
    roster51__ghost_mpo: { 'zombie-archive': 0.81585, 'oc-metalgear-archive': 0.92827, 'oc-tuxedo-archive': 0.74618, 'oc-furry-archive': 0.97773, 'oc-retro-archive': 0.81442, 'oc-survive-archive': 0.81005, 'oc-cyborg-archive': 0.88236 },
    npc53__raiden_mpo_plus: { 'zombie-archive': 0.92577, 'oc-metalgear-archive': 1.30199, 'oc-tuxedo-archive': 1.28914, 'oc-furry-archive': 1.36112, 'oc-retro-archive': 1.23845, 'oc-survive-archive': 0.94957, 'oc-cyborg-archive': 1.16809 },
    completion__raikov_mpo: { 'zombie-archive': 0.84268, 'oc-metalgear-archive': 1.2401, 'oc-tuxedo-archive': 0.87025, 'oc-furry-archive': 0.92648, 'oc-retro-archive': 0.83334, 'oc-survive-archive': 0.87471, 'oc-cyborg-archive': 0.84179 },
    completion44__raven_sword_pmc_44: { 'zombie-archive': 0.92211, 'oc-metalgear-archive': 1.44792, 'oc-tuxedo-archive': 0.67976, 'oc-furry-archive': 0.97645, 'oc-retro-archive': 0.7865, 'oc-survive-archive': 0.94664, 'oc-cyborg-archive': 0.94469 },
    archive__reeve: { 'zombie-archive': 0.83625, 'oc-metalgear-archive': 1.22483, 'oc-tuxedo-collection': 0.68698, 'oc-tuxedo-archive': 0.75914, 'oc-furry-archive': 0.98548, 'oc-retro-archive': 0.75597, 'oc-cyborg-archive': 0.87581 },
    pass19__rescue_box_pw: { 'zombie-archive': 1.2029, 'oc-metalgear-archive': 1.26579, 'oc-tuxedo-archive': 1, 'oc-furry-archive': 1.05708, 'oc-retro-archive': 1.00479, 'oc-survive-archive': 0.9876, 'oc-cyborg-archive': 1.08797 },
    npc53__roddy_louiz_acid2: { 'zombie-archive': 0.89248, 'oc-metalgear-archive': 1.15285, 'oc-tuxedo-archive': 0.60168, 'oc-furry-archive': 1.00887, 'oc-retro-archive': 0.79745, 'oc-survive-archive': 0.81996, 'oc-cyborg-archive': 0.69557 },
    npc53__rodzinski_acid2: { 'zombie-archive': 0.79185, 'oc-metalgear-archive': 0.93161, 'oc-tuxedo-archive': 1.00221, 'oc-furry-archive': 1.0391, 'oc-retro-archive': 0.85747, 'oc-survive-archive': 0.74146, 'oc-cyborg-archive': 0.93604 },
    roster50__mccoy_acid: { 'zombie-archive': 0.80223, 'oc-metalgear-archive': 0.65228, 'oc-tuxedo-archive': 0.80297, 'oc-furry-archive': 0.76139, 'oc-retro-archive': 0.89417, 'oc-survive-archive': 0.79866, 'oc-cyborg-archive': 0.64593 },
    completion__ronald_lensen: { 'zombie-archive': 0.80307, 'oc-metalgear-archive': 0.91595, 'oc-tuxedo-archive': 1.19445, 'oc-furry-archive': 0.95388, 'oc-retro-archive': 0.80435, 'oc-survive-archive': 0.73933, 'oc-cyborg-archive': 1.06022 },
    roster50__campbell_gb: { 'zombie-archive': 0.94005, 'oc-metalgear-archive': 0.8613, 'oc-tuxedo-archive': 0.66667, 'oc-furry-archive': 0.84244, 'oc-retro-archive': 0.67736, 'oc-survive-archive': 0.78415, 'oc-cyborg-archive': 0.7013 },
    roster50__schneider_mg1: { 'zombie-archive': 0.75542, 'oc-metalgear-archive': 1.21465, 'oc-tuxedo-archive': 1.13187, 'oc-furry-archive': 0.93119, 'oc-retro-archive': 0.68363, 'oc-survive-archive': 0.66967, 'oc-cyborg-archive': 0.93142 },
    archive__sergei_gurlukovich: { 'zombie-archive': 1.0041, 'oc-metalgear-archive': 1, 'oc-tuxedo-archive': 0.76181, 'oc-furry-archive': 0.81467, 'oc-retro-archive': 0.64616, 'oc-survive-archive': 0.81597, 'oc-cyborg-archive': 0.69439 },
    npc53__shabani_tpp: { 'zombie-archive': 0.69666, 'oc-metalgear-archive': 0.83848, 'oc-tuxedo-archive': 1.15532, 'oc-furry-archive': 1.07219, 'oc-retro-archive': 0.62084, 'oc-survive-archive': 0.65814, 'oc-cyborg-archive': 0.93068 },
    roster51__sigint_delta: { 'zombie-archive': 0.85257, 'oc-metalgear-archive': 0.9055, 'oc-tuxedo-archive': 1.00001, 'oc-furry-archive': 1.07113, 'oc-retro-archive': 0.86253, 'oc-survive-archive': 0.80574, 'oc-cyborg-archive': 0.82912 },
    npc53__sigint_mpo: { 'zombie-archive': 0.83084, 'oc-metalgear-archive': 1.06191, 'oc-tuxedo-archive': 1.02992, 'oc-furry-archive': 0.97292, 'oc-retro-archive': 0.79688, 'oc-survive-archive': 0.76567, 'oc-cyborg-archive': 1.04193 },
    npc53__skull_face_gz: { 'zombie-archive': 0.73581, 'oc-metalgear-archive': 0.84028, 'oc-tuxedo-archive': 1.0361, 'oc-furry-archive': 0.93738, 'oc-retro-archive': 0.73685, 'oc-survive-archive': 0.79583, 'oc-cyborg-archive': 0.91183 },
    core__skull_mist: { 'zombie': 0.92495, 'metalgear': 0.92085, 'tuxedo': 0.89342, 'furry': 1.12113, 'retro': 0.94809, 'survive': 0.79762, 'cyborg': 1.04195 },
    core__skull_sniper: { 'zombie': 0.80781, 'metalgear': 0.9325, 'tuxedo': 0.98273, 'furry': 1.1402, 'oc-retro-archive': 0.8243, 'survive': 0.73676, 'cyborg': 0.95655 },
    roster51__wolf_tts: { 'zombie-archive': 0.91579, 'oc-metalgear-archive': 1.25867, 'oc-tuxedo-archive': 1.05162, 'oc-furry-archive': 1.1766, 'oc-retro-archive': 1.02889, 'oc-survive-archive': 0.91537, 'oc-cyborg-archive': 1.11803 },
    archive__social_agent: { 'zombie-archive': 0.74005, 'oc-metalgear-archive': 0.99319, 'oc-tuxedo-archive': 0.77468, 'oc-furry-archive': 0.80376, 'oc-retro-archive': 0.6785, 'oc-survive-archive': 0.69337, 'oc-cyborg-archive': 0.67968 },
    archive__snake_mobile: { 'zombie-archive': 0.85194, 'oc-metalgear-archive': 1.12924, 'oc-tuxedo-archive': 1.13405, 'oc-furry-archive': 1.10001, 'oc-retro-archive': 0.77802, 'oc-survive-archive': 0.79601, 'oc-cyborg-archive': 1.00001 },
    core__snake_sr: { 'zombie-archive': 0.92949, 'oc-metalgear-archive': 1.07257, 'oc-tuxedo-archive': 0.89331, 'oc-furry-archive': 0.85387, 'oc-retro-archive': 0.89036, 'oc-survive-archive': 0.75855, 'oc-cyborg-archive': 0.8498 },
    archive__snake_vr: { 'zombie-archive': 0.83473, 'oc-metalgear-archive': 1.07751, 'oc-tuxedo-archive': 0.68323, 'oc-furry-archive': 0.88161, 'oc-retro-archive': 0.65011, 'oc-survive-archive': 0.78914, 'oc-cyborg-archive': 0.66449 },
    completion__sophie_ndram: { 'zombie-archive': 0.73418, 'oc-metalgear-archive': 0.91461, 'oc-tuxedo-archive': 0.76261, 'oc-furry-archive': 0.95574, 'oc-retro-archive': 0.86374, 'oc-survive-archive': 0.69537, 'oc-cyborg-archive': 0.89407 },
    roster50__steve_mg1: { 'zombie-archive': 0.90659, 'oc-metalgear-archive': 1.0045, 'oc-tuxedo-archive': 0.63169, 'oc-furry-archive': 0.84552, 'oc-retro-archive': 0.61221, 'oc-survive-archive': 0.75001, 'oc-cyborg-archive': 0.71126 },
    npc53__teliko_mpo: { 'zombie-archive': 0.86423, 'oc-metalgear-archive': 0.78868, 'oc-tuxedo-archive': 0.70878, 'oc-furry-archive': 1.10789, 'oc-retro-archive': 0.56872, 'oc-survive-archive': 0.80587, 'oc-cyborg-archive': 0.69312 },
    completion44__tengu_soldier_44: { 'zombie-archive': 1.08115, 'oc-metalgear-archive': 1.09795, 'oc-tuxedo-archive': 0.87345, 'oc-furry-archive': 1.11065, 'oc-retro-archive': 0.92408, 'oc-survive-archive': 0.7418, 'oc-cyborg-archive': 0.8674 },
    npc53__boss_horse_mgs3: { 'zombie-archive': 1.35923, 'oc-metalgear-archive': 1.22275, 'oc-tuxedo-archive': 1.1499, 'oc-furry-archive': 0.74783, 'oc-retro-archive': 1.02146, 'oc-survive-archive': 1.25491, 'oc-cyborg-archive': 1.40823 },
    roster50__commander_mobile: { 'zombie-archive': 0.97583, 'oc-metalgear-archive': 1.32172, 'oc-tuxedo-archive': 0.84043, 'oc-furry-archive': 1.0157, 'oc-retro-archive': 0.75731, 'oc-survive-archive': 0.96544, 'oc-cyborg-archive': 0.95888 },
    roster51__end_delta: { 'zombie-archive': 0.96715, 'oc-metalgear-atelier': 1.14796, 'oc-tuxedo-archive': 1.18634, 'oc-furry-archive': 1.21287, 'oc-retro-archive': 1.19533, 'oc-survive-archive': 1.07573, 'oc-cyborg-archive': 0.83477 },
    npc53__end_parrot_mgs3: { 'zombie-archive': 1.16592, 'oc-metalgear-archive': 1.28713, 'oc-tuxedo-archive': 1.06697, 'oc-furry-archive': 1.25975, 'oc-retro-archive': 1.51945, 'oc-survive-archive': 1.31594, 'oc-cyborg-archive': 1.313 },
    roster51__fear_delta: { 'zombie-archive': 0.8149, 'oc-metalgear-archive': 1.43168, 'oc-tuxedo-archive': 0.83015, 'oc-furry-archive': 1.00872, 'oc-retro-archive': 0.9978, 'oc-survive-archive': 0.75731, 'oc-cyborg-atelier': 0.95949 },
    roster51__fury_delta: { 'zombie-archive': 1.00215, 'oc-metalgear-archive': 1.04029, 'oc-tuxedo-archive': 0.94861, 'oc-furry-archive': 0.90323, 'oc-retro-archive': 0.9148, 'oc-survive-archive': 0.85582, 'oc-cyborg-archive': 0.86882 },
    roster51__general_gb: { 'zombie-archive': 0.71309, 'oc-metalgear-archive': 1.01319, 'oc-tuxedo-archive': 0.80043, 'oc-furry-archive': 0.82766, 'oc-retro-archive': 0.65702, 'oc-survive-archive': 0.76974, 'oc-cyborg-archive': 0.68737 },
    roster51__pain_delta: { 'zombie-archive': 0.89543, 'oc-metalgear-archive': 1.10515, 'oc-tuxedo-archive': 0.88397, 'oc-furry-archive': 1.21957, 'oc-retro-archive': 0.75167, 'oc-survive-archive': 0.78808, 'oc-cyborg-archive': 0.86948 },
    roster51__sorrow_mgs3: { 'zombie-archive': 0.67949, 'oc-metalgear-archive': 1.0801, 'oc-tuxedo-archive': 0.70271, 'oc-furry-archive': 0.71608, 'oc-retro-archive': 0.66234, 'oc-survive-archive': 0.66975, 'oc-cyborg-archive': 0.69198 },
    roster51__sorrow_delta: { 'zombie-archive': 0.8433, 'oc-metalgear-archive': 0.83878, 'oc-tuxedo-archive': 1.01034, 'oc-furry-archive': 1.00846, 'oc-retro-archive': 0.87899, 'oc-survive-archive': 1.00001, 'oc-cyborg-archive': 0.81762 },
    npc53__viscount_tpp: { 'zombie-archive': 0.64645, 'oc-metalgear-archive': 0.97793, 'oc-tuxedo-archive': 0.74841, 'oc-furry-archive': 0.62243, 'oc-retro-archive': 0.63123, 'oc-survive-archive': 0.73349, 'oc-cyborg-archive': 0.65727 },
    archive__koppelthorn: { 'zombie-archive': 0.67017, 'oc-metalgear-archive': 0.77754, 'oc-tuxedo-archive': 0.67015, 'oc-furry-archive': 0.78604, 'oc-retro-archive': 0.74891, 'oc-survive-archive': 0.73673, 'oc-cyborg-archive': 0.69763 },
    archive__venus_acid2_mobile: { 'zombie-archive': 0.88035, 'oc-metalgear-archive': 1.3702, 'oc-tuxedo-archive': 1.22804, 'oc-furry-archive': 0.98511, 'oc-retro-archive': 1.03664, 'oc-survive-archive': 0.79158, 'oc-cyborg-archive': 0.9314 },
    npc53__venus_mpo: { 'zombie-archive': 0.92182, 'oc-metalgear-archive': 1.17032, 'oc-tuxedo-archive': 0.70066, 'oc-furry-archive': 1.07099, 'oc-retro-archive': 1.02626, 'oc-survive-archive': 0.78539, 'oc-cyborg-archive': 0.77709 },
    npc53__victoria_reed_mobile: { 'zombie-archive': 0.60335, 'oc-metalgear-archive': 1.12437, 'oc-tuxedo-archive': 0.69754, 'oc-furry-archive': 0.85775, 'oc-retro-archive': 0.59579, 'oc-survive-archive': 0.73009, 'oc-cyborg-archive': 0.64619 },
    npc53__viggo_hach_acid: { 'zombie-archive': 0.69743, 'oc-metalgear-archive': 0.94406, 'oc-tuxedo-archive': 0.72363, 'oc-furry-archive': 0.83158, 'oc-retro-archive': 0.76392, 'oc-survive-archive': 0.82736, 'oc-cyborg-archive': 0.71042 },
    archive__vince: { 'zombie-archive': 0.8152, 'oc-metalgear-archive': 1.40772, 'oc-tuxedo-archive': 0.78216, 'oc-furry-archive': 0.89566, 'oc-retro-archive': 0.67022, 'oc-survive-archive': 0.89221, 'oc-cyborg-archive': 0.77731 },
    roster51__raven_tts: { 'zombie-archive': 0.96297, 'oc-metalgear-archive': 1.11916, 'oc-tuxedo-archive': 0.93542, 'oc-furry-archive': 1.09298, 'oc-retro-archive': 0.88521, 'oc-survive-archive': 0.89792, 'oc-cyborg-archive': 0.88086 },
    archive__weasel_gb: { 'zombie-archive': 0.69869, 'oc-metalgear-archive': 1.27632, 'oc-tuxedo-archive': 0.72709, 'oc-furry-archive': 0.8919, 'oc-retro-archive': 0.58466, 'oc-survive-archive': 0.76368, 'oc-cyborg-archive': 0.67146 },
    completion44__werewolf_pmc_44: { 'zombie-archive': 0.96009, 'oc-metalgear-archive': 1.32559, 'oc-tuxedo-archive': 0.90477, 'oc-furry-archive': 1.03362, 'oc-retro-archive': 0.94393, 'oc-survive-archive': 0.89022, 'oc-cyborg-archive': 0.89302 },
    npc53__doc_wilson_mgs2: { 'zombie-archive': 0.83858, 'oc-metalgear-archive': 1.06459, 'oc-tuxedo-archive': 1.02709, 'oc-furry-archive': 0.98472, 'oc-retro-archive': 0.67457, 'oc-survive-archive': 0.70575, 'oc-cyborg-archive': 0.96079 },
    archive__xof_hospital_1984: { 'oc-zombie-atelier': 0.91976, 'oc-metalgear-atelier': 0.80247, 'oc-tuxedo-atelier': 0.77709, 'oc-furry-atelier': 0.91057, 'oc-retro-atelier': 0.67468, 'oc-survive-atelier': 0.98652, 'oc-cyborg-atelier': 1.18337 },
    completion44__zanzibar_mercenary_44: { 'zombie-archive': 1.01695, 'oc-metalgear-archive': 1.07941, 'oc-tuxedo-archive': 0.98302, 'oc-furry-archive': 1.05945, 'oc-retro-archive': 0.96065, 'oc-survive-archive': 0.88864, 'oc-cyborg-archive': 1.27766 },
    npc53__zero_cipher_tpp: { 'zombie-archive': 0.83015, 'oc-metalgear-archive': 1.15751, 'oc-tuxedo-archive': 0.64375, 'oc-furry-archive': 0.7921, 'oc-retro-archive': 0.56985, 'oc-survive-archive': 0.70499, 'oc-cyborg-archive': 0.63715 },
    core__old_snake: { 'zombie-archive': 0.846, 'mgs4-altair': 0.67451, 'mgs4-civilian-disguise': 0.77546, 'official--formal-suit': 0.69145, 'official--microwave-damaged-octocamo': 0.66596, 'official--facecamo-big-boss': 0.72083, 'official--facecamo-crying-beauty': 0.74488, 'official--facecamo-drebin': 0.62584, 'official--facecamo-blank': 0.68398, 'official--facecamo-young-snake': 0.66076, 'official--facecamo-young-snake-bandana': 0.7739, 'official--facecamo-laughing-beauty': 0.63753, 'official--facecamo-otacon': 0.6652, 'official--facecamo-raging-beauty': 0.58316, 'official--facecamo-raiden-a': 0.64883, 'official--facecamo-raiden-b': 0.66144, 'official--facecamo-campbell': 0.71659, 'official--facecamo-screaming-beauty': 0.66885, 'official--facecamo-mgs1': 0.63271, 'mgs4-middle-east-militia': 0.62227, 'official--octocamo-digital-red': 0.69935, 'official--octocamo-digital-red-archives': 0.65409, 'official--octocamo-laughing': 0.72511, 'official--octocamo-laughing-archives': 0.74947, 'official--octocamo-snake': 0.66158, 'official--octocamo-snake-archives': 0.69463, 'official--octocamo-three-color-desert': 0.70289, 'official--octocamo-beauty': 0.72666, 'official--octocamo-crying': 0.75476, 'official--octocamo-digital-blue': 0.72199, 'official--octocamo-fly': 0.70231, 'official--octocamo-gear': 0.73774, 'official--octocamo-haven': 0.70379, 'official--octocamo-metal': 0.68737, 'official--octocamo-olive-drab': 0.72886, 'official--octocamo-raging': 0.73291, 'official--octocamo-screaming': 0.68603, 'official--octocamo-tiger-stripe': 0.72787, 'official--octocamo-urban-marpat': 0.72747, 'official--octocamo-woodland': 0.69594, 'mgs4-south-american-rebel': 0.72601, 'official--nomad-briefing': 0.64843, 'oc-metalgear-archive': 1.45368 },
    core__blade_wolf: { 'zombie-archive': 1.32477, 'official--rebuilt-by-doktor': 1.25485, 'oc-metalgear-archive': 1.54381, 'oc-tuxedo-archive': 1.16102, 'oc-furry-archive': 0.92513, 'oc-retro-archive': 1.33631, 'oc-survive-archive': 1.31086, 'oc-survive-collection': 1.29762 },
    archive__dwalker: { 'zombie-archive': 1.10245, 'official--fulton-ballista': 1.416, 'official--flamethrower': 1.07096, 'oc-metalgear-archive': 1.16138, 'oc-tuxedo-archive': 1.02204, 'oc-furry-archive': 1.06085, 'oc-retro-archive': 1.07916, 'oc-survive-archive': 1.18618 },
    roster51__eva_delta: { 'zombie-archive': 0.79455, 'official--tatyana-disguise': 0.6519, 'oc-metalgear-archive': 1.01316, 'oc-tuxedo-archive': 0.71328, 'oc-furry-archive': 0.93974, 'oc-retro-archive': 0.78455, 'oc-survive-archive': 0.69977, 'oc-cyborg-atelier': 0.97162 },
    roster50__george_mgr: { 'zombie-archive': 0.67292, 'official--epilogue-cybernetic': 0.76011, 'oc-metalgear-archive': 1.45313, 'oc-tuxedo-archive': 0.6266, 'oc-furry-archive': 0.92613, 'oc-retro-archive': 0.71201, 'oc-survive-archive': 0.69807, 'oc-cyborg-archive': 0.79541 },
    roster51__grayfox_tts: { 'zombie-archive': 1.1979, 'official--canon-bras': 0.82965, 'official--visiere-ouverte': 0.72962, 'oc-metalgear-archive': 1.37686, 'oc-tuxedo-archive': 1.04524, 'oc-furry-archive': 0.95834, 'oc-retro-archive': 0.89148, 'oc-survive-archive': 0.88389 },
    roster50__huey_mgsv: { 'zombie-archive': 0.79412, 'official--without-exoskeleton': 0.73597, 'oc-metalgear-archive': 1.45368, 'oc-tuxedo-archive': 0.73673, 'oc-furry-archive': 1.02957, 'oc-retro-archive': 0.69104, 'oc-survive-archive': 0.76526, 'oc-cyborg-archive': 0.8693 },
    roster51__liquid_tts: { 'zombie-archive': 0.73674, 'official--torse-nu-duel': 0.70289, 'oc-metalgear-archive': 1.60345, 'oc-tuxedo-archive': 0.8505, 'oc-furry-archive': 0.83459, 'oc-retro-archive': 0.66396, 'oc-survive-archive': 0.76556, 'oc-cyborg-archive': 0.94261 },
    npc53__malak_tpp: { 'zombie-archive': 0.94215, 'official--captive': 0.71283, 'oc-metalgear-archive': 1.04245, 'oc-tuxedo-archive': 0.878, 'oc-furry-archive': 0.80623, 'oc-retro-archive': 0.85523, 'oc-survive-archive': 0.81864, 'oc-cyborg-archive': 0.86837 },
    npc53__mosquito_tpp: { 'zombie-archive': 0.64108, 'official--msf-mutineer': 0.62099, 'oc-metalgear-archive': 1.09218, 'oc-tuxedo-archive': 0.7891, 'oc-furry-archive': 0.76245, 'oc-retro-archive': 0.73397, 'oc-survive-archive': 0.7552, 'oc-cyborg-archive': 0.68268 },
    completion__ocelot_mpo: { 'zombie-archive': 0.68542, 'official--epilogue-civilian-coat': 0.67888, 'oc-metalgear-archive': 1.30883, 'oc-tuxedo-archive': 0.59453, 'oc-furry-archive': 0.91072, 'oc-retro-archive': 0.78718, 'oc-survive-archive': 0.86924, 'oc-cyborg-archive': 0.66046 },
    archive__pmc_mgo2: { 'zombie-archive': 0.83796, 'official--white-beret': 0.60213, 'oc-metalgear-archive': 1.11205, 'oc-tuxedo-archive': 0.72111, 'oc-furry-archive': 0.86025, 'oc-retro-archive': 0.79428, 'oc-survive-archive': 0.84262, 'oc-cyborg-archive': 0.8998 },
    roster51__ocelot_tts: { 'zombie-archive': 0.76716, 'official--sans-manteau': 0.68375, 'oc-metalgear-archive': 1.5842, 'oc-tuxedo-archive': 0.85752, 'oc-furry-archive': 1.0288, 'oc-retro-archive': 0.87606, 'oc-survive-archive': 0.84674, 'oc-cyborg-archive': 0.72305 },
    archive__snake_nes: { 'zombie-archive': 1.12661, 'official--infrared-goggles': 0.76009, 'oc-metalgear-archive': 1.50794, 'oc-tuxedo-archive': 0.72152, 'oc-furry-archive': 0.81061, 'oc-retro-archive': 0.72094, 'oc-survive-archive': 0.82559, 'oc-cyborg-archive': 0.75884 },
    roster51__boss_delta: { 'zombie-archive': 0.62687, 'official--poncho': 0.84882, 'oc-metalgear-archive': 1.28841, 'oc-tuxedo-archive': 0.70115, 'oc-furry-archive': 0.90524, 'oc-retro-archive': 0.79428, 'oc-survive-archive': 0.86806, 'oc-cyborg-archive': 0.68908 },
    archive__virgil_at9: { 'zombie-archive': 0.70128, 'official--deployed-archives': 0.69666, 'official--deployed': 0.61221, 'oc-metalgear-archive': 0.88379, 'oc-tuxedo-collection': 0.74155, 'oc-tuxedo-archive': 0.69157, 'oc-furry-archive': 0.75562, 'oc-retro-archive': 0.75134 },
    archive__walker_gear: { 'zombie-archive': 1.02179, 'official--pf-slate-rocket': 0.93407, 'official--pf-tan-rocket': 1.01303, 'oc-metalgear-archive': 1.18088, 'oc-tuxedo-archive': 1.01, 'oc-furry-archive': 0.97644, 'oc-retro-archive': 1.04229, 'oc-survive-archive': 1.02262 },
    archive__dd_mgo3: { 'zombie-archive': 1.19869, 'official--scout-ghillie': 0.71461, 'official--patrol-cap': 0.66106, 'oc-metalgear-archive': 1.28081, 'oc-tuxedo-archive': 0.82944, 'oc-furry-archive': 0.94859, 'oc-retro-archive': 0.84794, 'oc-survive-archive': 0.85546, 'oc-cyborg-archive': 0.90664 },
    roster50__kaz_mgsv: { 'zombie': 0.93374, 'official--rescued-captive': 0.5879, 'metalgear': 1.22111, 'oc-tuxedo-collection': 0.95435, 'oc-tuxedo-archive': 0.90862, 'furry': 1.1412, 'oc-retro-archive': 1.12788, 'survive': 0.95861, 'oc-cyborg-archive': 0.94244 },
    completion44__genome_soldier_44: { 'zombie-archive': 1.02465, 'official--combinaison-masque-gaz': 0.65556, 'official--light-radio': 0.76069, 'official--tenue-hiver': 0.76418, 'oc-metalgear-archive': 1.02433, 'oc-tuxedo-archive': 0.71875, 'oc-furry-archive': 1, 'oc-retro-archive': 0.76613, 'oc-survive-archive': 0.71497, 'oc-cyborg-archive': 0.87609 },
    roster51__meryl_tts: { 'zombie-archive': 0.61815, 'official--deguisement-genome': 0.65666, 'official--sneaking-suit': 0.67406, 'official--veste-fin': 0.71882, 'oc-metalgear-archive': 1.14089, 'oc-tuxedo-archive': 0.73005, 'oc-furry-archive': 0.82034, 'oc-retro-archive': 0.69171, 'oc-survive-archive': 0.67221, 'oc-cyborg-archive': 0.72864 },
    roster51__volgin_delta: { 'zombie-archive': 0.84266, 'official--shirtless-battle': 0.66293, 'official--red-combat-suit-archives': 0.64496, 'official--red-combat-suit': 0.66523, 'oc-metalgear-archive': 1.21699, 'oc-tuxedo-archive': 0.72927, 'oc-furry-archive': 0.8554, 'oc-retro-archive': 0.79311, 'oc-survive-archive': 0.89387, 'oc-cyborg-archive': 0.87873 },
    archive__dhorse: { 'zombie-archive': 1.26151, 'official--battle-dress': 1.49718, 'official--furicorn': 1.74567, 'official--parade-tack': 1.25446, 'official--western-tack': 1.47139, 'oc-metalgear-archive': 1.44689, 'oc-tuxedo-archive': 1.0599, 'oc-furry-archive': 0.79657, 'oc-retro-archive': 1.31563, 'oc-survive-archive': 1.40174, 'oc-cyborg-archive': 1.15269 },
    core__snake_acid2: { 'zombie-archive': 0.94601, 'official--epilogue-bandages': 0.71813, 'official--epilogue-bandages-archives': 0.75091, 'official--link-battle-color-b': 0.77373, 'official--link-battle-white': 0.79158, 'oc-metalgear-archive': 1.23053, 'oc-tuxedo-archive': 0.75303, 'oc-furry-archive': 0.80052, 'oc-retro-archive': 0.75926, 'oc-survive-archive': 0.78922, 'cyborg': 0.90469 },
    completion44__msf_soldier_44: { 'zombie-archive': 0.87747, 'official--battle-dress': 0.69893, 'official--battle-dress-helmet': 0.74893, 'official--commando-versus': 0.73053, 'official--escort-versus': 0.76368, 'official--guard-versus': 0.76674, 'official--guard-versus-archives': 0.69518, 'official--mechanic-versus': 0.68298, 'official--miller-uniform': 0.70355, 'official--naked-leaf': 0.79626, 'official--patrolman-versus': 0.66026, 'official--pow-versus': 0.72632, 'official--russian-commando': 0.73231, 'official--russian-soldier': 0.69763, 'official--sneaking-suit': 0.78106, 'official--swim-trunks': 0.79614, 'official--plain-tshirt': 0.7581, 'official--tuxedo': 0.74146, 'official--scout-versus': 0.74236, 'official--scout-versus-archives': 0.72808, 'oc-metalgear-archive': 1.39465, 'oc-tuxedo-archive': 0.74448, 'oc-furry-archive': 0.99446, 'oc-retro-archive': 0.76339, 'oc-survive-archive': 0.89433, 'oc-cyborg-archive': 0.75594 },
    archive__naked_delta: { 'zombie-archive': 0.87501, 'official--animals': 0.71768, 'official--anubis': 0.75658, 'official--auscam': 0.75841, 'official--banana': 0.79781, 'official--barracuda': 0.75594, 'official--battle-dress-pw': 0.76973, 'official--black': 0.78511, 'official--chameleon': 0.6859, 'official--choco-chip': 0.70176, 'official--cold-war': 0.69118, 'official--one-eyed-crocodile-cap': 0.79455, 'official--one-eyed-crocodile-cap-archives': 0.69043, 'official--crocodile-cap': 0.7031, 'official--crocodile-suit': 0.84935, 'official--desert-tiger': 0.72474, 'official--dododo': 0.75432, 'official--dpm': 0.72648, 'official--festival': 0.90085, 'official--fire': 0.90185, 'official--flecktarn': 0.69231, 'official--flower': 0.92516, 'official--fly': 0.89835, 'official--former-east-germany': 0.65353, 'official--former-west-germany': 0.74587, 'official--ga-ko': 0.78959, 'official--ga-ko-mask': 0.81723, 'official--gold': 0.88818, 'official--grenade': 0.81596, 'official--hornet-stripe': 0.71107, 'official--kerotan-mask': 0.92387, 'official--klmk': 0.7694, 'official--leaf': 0.69666, 'official--moss': 0.82582, 'official--mummy': 0.93604, 'official--naked-ammunition-belt': 0.68673, 'official--naked-woodland': 0.79304, 'official--naked': 0.78145, 'official--night-desert': 0.72968, 'official--virtuous-mission-medical': 0.68238, 'official--prisoner-bandaged': 0.98323, 'official--prisoner-bandaged-archives': 0.88042, 'official--rainbow': 0.94704, 'official--raindrop': 0.85094, 'official--rock': 0.78344, 'official--santa-claus': 0.85505, 'official--scientist-disguise': 0.73166, 'official--white-tuxedo': 0.9477, 'official--tuxedo': 0.96517, 'official--snake': 0.76375, 'official--sneaking-suit': 1.02675, 'official--sneaking-suit-pw': 0.82479, 'official--snow': 0.7792, 'official--soviet-woodland': 1.05649, 'official--spider': 0.83368, 'official--spirit': 0.81276, 'official--splitter': 0.76907, 'official--squares': 0.71162, 'official--st-valentine': 0.94927, 'official--sunglasses': 1.21549, 'official--swamp': 0.79959, 'official--tiger-stripe': 0.72634, 'official--tree-bark': 0.84266, 'official--maintenance-uniform': 0.96335, 'official--officer-disguise': 0.74234, 'official--urban-tiger': 0.76531, 'official--water': 0.7624, 'official--watersnake': 0.67843, 'official--halo-equipment': 0.77891, 'oc-metalgear-archive': 1.41598, 'oc-tuxedo-archive': 0.72158, 'oc-furry-archive': 0.95477, 'oc-survive-archive': 0.88627, 'oc-cyborg-archive': 0.74113 },
  };
  // In short panels the highest attachment can limit the scale before
  // width does. Share the larger sole-to-tip / body ratio across both
  // drawings, including when only the first one has decoded.
  const pairedCostumeUpperExtents = {
    pass19__hammerhead_mgr: { 'oc-tuxedo-archive': 1.04694 },
    pass19__slider_mgr: { 'zombie-archive': 1.02679 },
    pass40__raiden_r00: { 'metalgear': 1.04232 },
    archive__golab: { 'retro-msx': 269 / 227 },
    core__raven: { metalgear: 767 / 656 },
    core__screaming_mantis: { tuxedo: 575 / 526 },
    core__solidus: { 'retro-msx': 261 / 229 },
    core__snake_pw: { 'metalgear': 1.04886 },
    roster50__kaz_mgsv: { 'metalgear': 1.05173 },
    core__skull_sniper: { 'metalgear': 1.02698, 'furry': 1.04642 },
    core__skull_mist: { 'furry': 1.06799 },
  };
  function selectionGeometry(fighter, box, face, entry, stature, body) {
    const frame = body.frame, datum = previewDatum(fighter, face);
    const left = body.left ?? 0, right = body.right ?? frame.rect[2];
    // Dalton's mechanical shell has a faint shadow to row 340, but the
    // feet end on row 325 (inclusive). Scope the reviewed foot line to
    // this exact cell, keeping the rest of the atlas and battle pivots intact.
    const sole = frame.sha256 === 'a9c87cb05fb5fc8d365d4a909077b372ab280ab7e298b2c1c940a77255cce524' &&
      frame.rect.join() === '1036,349,512,341' ? 326 : body.bottom;
    const pairedAbove = pairedCostumeUpperExtents[entry.uid]?.[fighter.costume];
    const above = Math.max(pairedAbove || 1, (sole - (body.inkTop ?? body.top ?? 0)) / body.height);
    const below = Math.max(0, ((body.inkBottom ?? body.bottom) - sole) / body.height);
    const paired = !fighter.costume || fighter.costume === 'original' ? pairedIdleSpans[entry.uid]
      : pairedCostumeSpans[entry.uid]?.[fighter.costume];
    const aspect = Math.max((right - left) / body.height, paired || 0);
    const fit = selectionFrame(box, stature.pixels, aspect, entry.archivePosture || 1, above, below);
    const ratio = fit.height / body.height;
    const sign = face !== entry.facing && !entry.oppositeActions ? -1 : 1;
    const offset = (datum.sourceX - datum.pivotX) * ratio * sign;
    // Keep the pelvis on the same axis. Shift only by the minimum needed to
    // retain a long accessory or an asymmetric stance at the common scale.
    const min = box.x + fit.inset + (sign > 0 ? datum.sourceX - left : right - datum.sourceX) * ratio;
    const max = box.x + box.width - fit.inset - (sign > 0 ? right - datum.sourceX : datum.sourceX - left) * ratio;
    const bodyX = Math.max(min, Math.min(max, box.x + box.width / 2));
    return { uid: entry.uid, costume: fighter?.costume || 'original', face, statureUID: stature.statureUID,
      staturePixels: stature.pixels, statureEvidence: stature.evidence, measurement: body.measurement,
      x: bodyX - offset, bodyX, datum, y: fit.floor - (sole - frame.rect[3] * frame.pivot[1]) * ratio,
      floor: fit.floor, standingHeight: fit.standingHeight, targetHeight: fit.target,
      scale: ratio * sourceStandingHeight(entry, frame) / entry.displayHeight,
      envelope: { radius: aspect / 2, above, below }, previewOnly: true };
  }
  function previewGeometry(fighter, box, face = -1) {
    const directEntry = entryFor(fighter?.uid, fighter || {});
    // Only this reviewed machine has a native cloth counterpart of the same stature.
    const machineDatum = !directEntry && fighter?.uid === 'pass19__dwarf_gekko_humanoid_mgr'
      && (!fighter.costume || fighter.costume === 'original');
    const entry = directEntry || previewEntry(fighter);
    if (!entry || !box || ![box.x, box.y, box.width, box.height].every(finite) || box.width <= 0 || box.height <= 0 || ![1, -1].includes(face)) return null;
    const opposite = face !== entry.facing && entry.oppositeActions;
    if (face !== entry.facing && !opposite && entry.mirror !== true) return null;
    const padding = finite(box.padding) ? Math.max(0, box.padding) : 0;
    const innerWidth = box.width - padding * 2, innerHeight = box.height - padding * 2;
    if (innerWidth <= 0 || innerHeight <= 0) return null;
    const stature = previewStature(fighter, entry), body = previewBody(entry, face);
    if (!body) return null;
    if (box.selection && !machineDatum) return selectionGeometry(fighter, box, face, entry, stature, body);
    const envelopeKey = stature.statureUID + ":" + stature.pixels;
    let envelope = previewEnvelopes.get(envelopeKey);
    if (!envelope) {
      const variants = [['original', entries.get(entry.uid)],
        ...(costumeEntries.get(entry.uid)?.entries() || [])].filter(([, value]) => value);
      for (const archive of root.CQC_ZOMBIE_ARCHIVE?.optionsFor(entry.uid)||[]) {
        variants.push([archive.id, archive.sprite]);
      }
      // The selection screen displays the first native idle, not later leaning poses.
      // Static variants load before the first portrait; lazy variants contribute their
      // compiled metadata above. Later registration never changes this shared frame.
      const seed = stature.statureUID === entry.uid ? previewEnvelopeSeeds[entry.uid] : null;
      let radius = seed?.radius || .4, above = seed?.above || 1.04, below = seed?.below || .015;
      for (const [costume, variant] of variants) {
        const candidate = previewStature({ uid: entry.uid, costume }, variant);
        if (candidate.statureUID !== stature.statureUID || Math.abs(candidate.pixels / stature.pixels - 1) > .01) continue;
        for (const actions of [variant.actions, variant.oppositeActions]) for (const frame of actions?.idle?.frames?.slice(0, 1) || []) {
          const standing = sourceStandingHeight(variant, frame), [,, width, height] = frame.rect;
          const axis = finite(frame.previewDatumX) ? frame.previewDatumX : width * frame.pivot[0];
          radius = Math.max(radius, Math.max(axis, width - axis) / standing * 1.12);
          above = Math.max(above, height * frame.pivot[1] / standing * 1.06);
          below = Math.max(below, height * (1 - frame.pivot[1]) / standing * 1.06);
        }
      }
      if (entry.uid === 'pass19__dwarf_gekko_humanoid_mgr') for (const side of [1, -1]) {
        const id = root.CQC_PASS18_MACHINES?.physical?.(entry.uid, side);
        const bounds = id && root.CQC_PASS19_WORLD_SCALE?.neutralBounds?.(id);
        if (bounds?.height > 0) radius = Math.max(radius, bounds.width / bounds.height * .56);
      }
      envelope = Object.freeze({ radius, above, below });
      previewEnvelopes.set(envelopeKey, envelope);
    }
    const { radius, above, below } = envelope;
    const fit = Math.min(innerWidth / (radius * 2 * stature.pixels), innerHeight / ((above + below) * stature.pixels));
    const referenceFactor = entry.displayHeight / sourceStandingHeight(entry, body.frame);
    // Preserve a seated or kneeling silhouette relative to standing height.
    const scale = fit * stature.pixels * (entry.archivePosture || 1) / (body.height * referenceFactor);
    const floor = box.y + box.height - padding - below * stature.pixels * fit;
    const datum = previewDatum(fighter, face), bodyX = box.x + box.width / 2;
    const mirror = face !== entry.facing && !entry.oppositeActions && entry.mirror === true ? -1 : 1;
    const datumOffset = datum ? (datum.sourceX - datum.pivotX) * referenceFactor * scale * mirror : 0;
    return { uid: entry.uid, costume: fighter?.costume || 'original', face, statureUID: stature.statureUID,
      staturePixels: stature.pixels, statureEvidence: stature.evidence, measurement: body.measurement,
      x: bodyX - datumOffset, bodyX, datum, y: floor - (body.bottom - body.frame.rect[3] * body.frame.pivot[1]) * referenceFactor * scale,
      floor, scale, standingHeight: stature.pixels * fit,
      envelope, previewOnly: true, ...(machineDatum ? { renderer: 'machine-stature-datum', referenceCostume: 'trenchcoat' } : {}) };
  }
  function drawFitted(c, fighter, box, face = -1, pose = {}) {
    const geometry = previewGeometry(fighter, box, face);
    if (!geometry) return false;
    return draw(c, fighter, geometry.x, geometry.y, face, geometry.scale,
      { ...pose, actionTime: finite(pose.actionTime) ? pose.actionTime : 0,
        entityKey: pose.entityKey || `portrait:${fighter.uid}:${face}` });
  }
  // Convert only engine-owned displacement; camera zoom is deliberately absent.
  // A helper which draws a different admitted source may request its own factor.
  function nativeFramePose(pose = {}, factor = 1) {
    const motion = pose.nativeSpriteMotion;
    if (!motion || ![motion.worldX, motion.velocityX, motion.nativeWorldScale, factor].every(finite)
      || motion.nativeWorldScale <= 0 || factor <= 0) return pose;
    const nativeWorldScale = motion.nativeWorldScale * factor;
    const actual = {travelX: motion.worldX / nativeWorldScale,
      velocityX: motion.velocityX / nativeWorldScale, direction: 1,
      worldX: motion.worldX, nativeWorldScale, source: 'engine-native-sprite-world-x'};
    return {...pose, machineMotion: actual,
      boxMotion: {...motion, worldTravelX: actual.travelX, source: actual.source}};
  }
  // Calibrated against the supplied, right-facing step cells. A reflection
  // is the same rig. Refuse an updated drawing until its joints are checked.
  // At 383 units high each cell is centred at x=141. Rows store the belt,
  // leg seam, hand margins, hand depth, half-step and the two leg chains.
  // Per leg: hip, knee, ankle, pitch of the sole in degrees, contact depth.
  const strides = new Map([
    ['core__snake_pw:official--miller-uniform', '7399df592200c20505ef0df6e55a4abc9e60e2afb9aceda72abc42ca78d6379d', [111,45,299,440],
      [205,136,82,196,217,44,[121,216,99,269,46,325,-56,33],[152,213,181,267,208,349,13,31]]],
    ['archive__elisa:official--elisa-playable-trousers', 'ce15d89d81b06d97d70967e02971bf680ab66c8652697229dd53f7272743e170', [129,7,273,495],
      [182,136,96,183,220,48,[123,192,109,263,66,341,-22,33],[147,192,160,262,193,344,25,33]]],
    ['archive__crying_beauty:oc-tuxedo-archive', 'b4da6902198e45d1acc60164d01c2aa5a95b04289feeb6ff3ed0eb48389f6ef2', [123,12,298,485],
      [185,131,96,178,225,50,[120,196,106,261,53,343,-30,27],[134,196,163,256,198,350,15,29]]],
    ['archive__elisa:oc-tuxedo-archive', '4d01a0e6b3ca2c46281ee2a8a20f74a022e37886cebc1668351567c24d43e793', [118,6,279,487],
      [200,138,94,189,228,45,[122,208,115,262,58,324,-57,23],[144,208,163,265,190,355,2,24]]],
    ['archive__jennifer_sr:oc-tuxedo-archive', 'dcec378d6940499db18e65a43366e2a5e297b87851af7e63f40bdf05d38a79c9', [130,20,289,460],
      [197,135,86,188,234,48,[119,205,97,262,50,341,-29,26],[148,205,167,256,196,330,33,47]]],
    ['archive__raging_beauty:oc-tuxedo-archive', '8710c45ce9062bd848c4dd6b725e3cd4224730215db7ed2fed93fb000d622905', [106,16,336,472],
      [185,127,81,192,228,62,[122,197,93,260,39,338,-37,31],[135,197,174,265,209,347,23,35]]],
    ['npc53__chloe_dubois_survive:oc-tuxedo-archive', '6a46e679df257eb610caf6a97471259c52ec26d0fb8e9bbec68f10b496ccdaff', [85,9,355,489],
      [194,139,92,196,224,53,[123,201,97,262,37,327,-57,30],[150,202,178,260,222,347,25,30]]],
    ['roster50__ellen_mg1:oc-tuxedo-archive', '38d6fbf3ff7d35e4d1c5f20c8d0071011278efae334b242ed5257800054943f3', [146,29,262,460],
      [194,131,94,203,230,46,[122,205,100,266,61,350,-12,24],[146,205,166,267,191,345,35,33]]]
  ].map(([id,sha,rect,rig])=>[id,{sha,rect,rig}]));
  const strideBounds = new WeakMap();
  function strideProfile(fighter,frame) {
    const profile=strides.get(fighter.uid+':'+fighter.costume);
    if (!profile || profile.sha!==frame?.sha256 ||
        !profile.rect.every((n,i)=>n===frame.rect[i])) return null;
    return profile.rig;
  }
  function hasStride(fighter,frame) { return !!strideProfile(fighter,frame); }
  function walkEnabled() {
    if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
    try {
      const settings=JSON.parse(root.localStorage?.getItem('cqc-v044-profile')||'{}').settings;
      return settings?.motion!==false&&!settings?.reducedMotion;
    } catch {return true;}
  }

  // Solve the two rigid links to the ankle. During stance, world travel
  // cancels out at the planted sole. The other foot swings past it and
  // matches the same horizontal velocity at touchdown. A common pelvis
  // keeps both feet in reach without stretching either painted segment.
  function walkBones(rig,phase,ground){
    const span=rig[5],legs=rig.slice(6);
    const u=phase-Math.floor(phase);
    let body=-12;
    const joints=legs.map(([hx,hy,kx,ky,ax,ay,shoe,sole],i)=>{
      const a=Math.hypot(kx-hx,ky-hy),b=Math.hypot(ax-kx,ay-ky);
      const p=(u+(i?0:.5))%1;
      const lift=p<.5?0:Math.sin((p-.5)*Math.PI*2);
      const dx=(p<.5?span*(1-4*p):span*(4*p-3)-2*span/Math.PI*Math.sin((p-.5)*Math.PI*4))+(legs[1-i][0]-hx)*.24;
      const dy=ground-sole-hy-34*lift*lift;
      body=Math.max(body,dy-Math.sqrt((a+b-1)**2-dx**2));
      return {a,b,hx,hy,kx,ky,ax,ay,dx,dy,pitch:shoe*Math.PI/180+.18*lift};
    });
    for(const leg of joints){
      const {hx,hy,kx,ky,ax,ay,dx,a,b}=leg,dy=leg.dy-body;
      const d=Math.hypot(dx,dy);
      const alpha=Math.atan2(dy,dx)-Math.acos(Math.min(1,(a*a+d*d-b*b)/(2*a*d)));
      const qx=Math.cos(alpha)*a,qy=Math.sin(alpha)*a;
      leg.upper=alpha-Math.atan2(ky-hy,kx-hx);
      leg.lower=Math.atan2(dy-qy,dx-qx)-Math.atan2(ay-ky,ax-kx);
      leg.tx=hx+dx;leg.ty=hy+dy;leg.jx=hx+qx;leg.jy=hy+qy;
    }
    return {body,joints};
  }
  function walkDraw(c,img,frame,rig,phase,factor,motion){
    const [x,y,w,h]=frame.rect,scale=h/383,width=w/scale,left=(282-width)*.5;
    const [cut,split,hand,lead,reach]=rig;
    const [px,py]=frame.pivot;
    const {body,joints}=walkBones(rig,phase,383*py);
    c.save();
    c.scale(scale*factor,scale*factor);c.translate(-left-px*width,body-383*py);
    if(motion&&c.getTransform){
      const m=c.getTransform();
      // The accessory anchors refer to the unbent cell, not to the changing
      // width of a passing stride. Carry the original datum with the torso.
      strideBounds.set(motion,{left:m.e+m.a*left,right:m.e+m.a*(left+width),
        top:m.f,height:383*m.d});
    }
    const piece=()=>c.drawImage(img,x,y,w,h,left,0,width,383);
    for(let i=0;i<2;i++){
      const {hx,hy,kx,ky,ax,ay,upper,lower,pitch,tx,ty,jx,jy}=joints[i];
      function segment(name,dx,dy,angle,rx,ry,top,bottom){
        c.save();c.translate(dx,dy);c.rotate(angle);c.translate(-rx,-ry);
        c.beginPath();
        c.rect(i?split:0,top,i?282-split:split,bottom-top);
        c.clip();
        if(top<reach){
          c.beginPath();
          c.rect(hand,0,lead-hand,reach);
          c.rect(0,reach,282,383-reach);
          c.clip();
        }
        function limb(x1,y1,r1,x2,y2,r2){
          const q=Math.atan2(y2-y1,x2-x1)-Math.PI/2;
          c.beginPath();c.arc(x2,y2,r2,q,q+Math.PI);c.arc(x1,y1,r1,q+Math.PI,q+Math.PI*2);c.closePath();c.clip();
        }
        if(name==='thigh')limb(hx,hy,19,kx,ky,19);
        else if(name==='shin')limb(kx,ky,20,ax,ay,17);
        else{
          const q=-rig[6+i][6]*Math.PI/180;
          limb(ax,ay,16,ax+55*Math.cos(q)+17*Math.sin(-q),ay+55*Math.sin(q)+17*Math.cos(q),48);
          c.translate(ax,ay);c.rotate(q);c.beginPath();c.rect(-31,-2,109,80);c.clip();c.rotate(-q);c.translate(-ax,-ay);
        }
        piece();c.restore();
      }
      segment('foot',tx,ty,pitch,ax,ay,ay-19,383);
      segment('shin',jx,jy,lower,kx,ky,ky-20,ay+17);
      segment('thigh',hx,hy,upper,hx,hy,cut-2,ky+19);
    }
    // Lay the jacket and hands over the rotating hips, never over the floor.
    const [rear,front]=joints,x1=rear.hx-24,x2=front.hx+22;
    c.beginPath();c.moveTo(0,0);c.lineTo(282,0);c.lineTo(282,reach);
    c.lineTo(lead,reach);c.lineTo(lead,cut);c.lineTo(x2,cut);
    c.bezierCurveTo(x2,cut+28,x1,cut+28,x1,cut);
    c.lineTo(hand,cut);c.lineTo(hand,reach);c.lineTo(0,reach);c.closePath();
    c.clip();piece();c.restore();
  }
  function drawStride(c,image,fighter,frame,pose,face,factor) {
    if(!pose.walk || pose.attack || pose.animationActive || pose.moveSlot ||
      pose.ko || pose.hit || pose.jump || pose.crouch || pose.getup || pose.reducedMotion)return false;
    const rig=strideProfile(fighter,frame),motion=pose.nativeSpriteMotion;
    if(!rig||!walkEnabled())return false;
    let phase=pose.stridePhase;
    if(motion){
      if(!finite(motion.worldX)||!finite(motion.velocityX)||!finite(motion.nativeWorldScale)||
        motion.nativeWorldScale<=0||Math.abs(motion.velocityX)<.01)return false;
      const units=motion.nativeWorldScale*factor*frame.rect[3]/383;
      phase=face*motion.worldX/(4*rig[5]*units);
    }
    if(!finite(phase))return false;
    walkDraw(c,image,frame,rig,phase,factor,motion);
    return true;
  }

  // At 30 Hz a paint can jump straight over a one-tick effect. Only delay a
  // new recovery stance, never a reviewed burst, hit reaction or existing beat.
  const paintedContacts=new WeakSet();
  function draw(c, fighter, x, y, face = 1, scale = 1, pose = {}) {
    const entry = getPlayableEntry(fighter && fighter.uid, fighter || {});
    if (!entry || !c || ![x, y, scale].every(finite) || scale <= 0 || ![1, -1].includes(face)) return false;
    const opposite = face !== entry.facing && entry.oppositeActions;
    if (face !== entry.facing && !opposite && entry.mirror !== true) return false;
    const directionalEntry = opposite ? { ...entry, actions: entry.oppositeActions } : entry;
    if (entry.fallbackMissingActions === true && !directionalEntry.actions[actionName(pose, entry)]) return false;
    const requested = actionName(pose, entry), time = Math.max(0, finite(pose.time) ? pose.time : 0);
    const clockKey = pose.entityKey || `${entry.uid}:${face}`;
    let clock = clocks.get(clockKey);
    if (!clock || clock.action !== requested || time < clock.lastTime) {
      clock = { action: requested, start: time, lastTime: time }; clocks.set(clockKey, clock);
    }
    clocks.delete(clockKey); clocks.set(clockKey, clock);
    while (clocks.size > clockLimit) clocks.delete(clocks.keys().next().value);
    clock.lastTime = time;
    const relative = finite(pose.actionTime) ? pose.actionTime : requested === 'hit' && finite(pose.hitTime) ? pose.hitTime : requested !== 'ko' && pose.animationActive && finite(pose.attackTime) ? pose.attackTime : time - clock.start;
    let selected = selectFrame(directionalEntry, { ...pose, actionTime: relative });
    const attack=pose.versusAttack,move=pose.versusMove;
    const single=attack && attack.def===move && move?.active===1 && attack.name===pose.moveSlot;
    if (single) {
      if (pose.hit || pose.ko || pose.getup) paintedContacts.add(attack);
      else if (attack.activated===true && attack.t>move.startup && pose.attackPhase==='recovery' &&
               selected.transition && !paintedContacts.has(attack)) {
        const time=move.startup/60;
        pose={...pose,attack:true,attackPhase:'active',phaseProgress:0,attackTime:time,actionTime:time};
        selected=selectFrame(directionalEntry,pose);
      }
    }
    const frame = selected.frame, loaded = getImage(frame);
    if (loaded.state !== 'ready') return false;
    if(entry.costumeParts && (root.CQC_PASS19_COSTUME_PARTS?.sources?.(entry)||[]).some(source=>{const loadedSource=getImage(source);return loadedSource.state!=='ready'||loadedSource.image.naturalWidth!==source.width||loadedSource.image.naturalHeight!==source.height;}))return false;
    const image = loaded.image, [sx, sy, sw, sh] = frame.rect;
    if (sx + sw > image.naturalWidth || sy + sh > image.naturalHeight) return false;
    if (single && (pose.attackPhase==='active' || selected.presentation?.endsWith('-delayed-burst-source-frame'))) {
      paintedContacts.add(attack);
    }
    // Independently authored sheets can use different native pixel scales. Keep every pose
    // in one source at its observed upright scale; crouch/roll/KO never stretch to full height.
    const factor = entry.displayHeight / (entry.sourceFrameHeights?.[frame.file] || entry.baseFrameHeight || sh), w = sw * factor, h = sh * factor;
    c.save();
    try {
      c.translate(x, y);
      const reflect=face!==entry.facing && (!opposite || frame.reflected===true);
      c.scale(reflect ? -scale : scale, scale);
      c.imageSmoothingEnabled = entry.renderStyle === 'painted';
      if(requested==='walk' && drawStride(c,image,fighter,frame,pose,face,factor))return true;
      const sourceArgs={entry,frame,image,factor,pose:nativeFramePose(pose,factor),face,requested,
        resolveSource:getImage,poseForNativeFactor:sourceFactor=>nativeFramePose(pose,sourceFactor)};
      if(root.CQC_PASS35_BLADEWOLF_ARTICULATION?.drawSourceParts(c,sourceArgs)
        ||root.CQC_PASS35_PW_BOX_ARTICULATION?.drawSourceParts(c,sourceArgs))return true;
      if (frame.clipPolygon) {
        c.beginPath();
        frame.clipPolygon.forEach((p, i) => {
          const dx = (p[0] - frame.pivot[0]) * w, dy = (p[1] - frame.pivot[1]) * h;
          if (i) c.lineTo(dx, dy); else c.moveTo(dx, dy);
        });
        c.closePath(); c.clip();
      }
      if(!root.CQC_PASS19_PIXEL_STYLE?.drawSource(c,sourceArgs) && !root.CQC_PASS19_COSTUME_PARTS?.drawSourceParts(c,sourceArgs) && !root.CQC_PASS18_ARTICULATED_IDLES?.drawSourceParts(c,sourceArgs))c.drawImage(image, sx, sy, sw, sh, -w * frame.pivot[0], -h * frame.pivot[1], w, h);
    } finally { c.restore(); }
    return true;
  }
  return { nativeFramePose, hasStride, strideBounds: motion=>strideBounds.get(motion),
    configure, configureCostumes, getEntry: entryFor, getPlayableEntry, draw, drawFitted, selectionFrame, selectionGestureAxis, previewGeometry, previewDatum, has, preload, whenReady, status, validateEntry, validateCostumeEntry, actionName, selectFrame, retainFighters, cacheInfo };
});
