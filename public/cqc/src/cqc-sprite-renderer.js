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
  // Three reviewed body axes for the original uniform. The original catalogue
  // is signed and shared by other readers. Bind the repair to each specific
  // sheet, crop and old pivot, leaving the artist's data intact for the rest.
  const bodyAxes={
    core__raikov_mgs3:[
      ['dca12db646e0b3a96b145761be0a0138f4b41eead007345223bf2b3027038420',
        {'84,1,168,343':[0.107143,77],'393,342,217,273':[0.087558,110]}],
      ['ac9a498481dd1cd82e7a96ebc76bf2dc15843fca31405dadacd3b32bf1153cfb',
        {'665,24,222,337':[0.211712,120]}]
    ]
  };
  function alignOriginal(entry){
    const axes=bodyAxes[entry.uid];
    if(!axes)return entry;
    function frameFor(frame){
      const cuts=axes.find(([hash])=>hash===frame.sha256)?.[1];
      const rule=cuts?.[frame.rect.join(',')];
      if(!rule||frame.pivot[0]!==rule[0])return frame;
      return {...frame,pivot:[rule[1]/frame.rect[2],frame.pivot[1]]};
    }
    function side(actions){
      return actions&&Object.fromEntries(Object.entries(actions).map(([name,value])=>
        [name,{...value,frames:value.frames.map(frameFor)}]));
    }
    return {...entry,actions:side(entry.actions),oppositeActions:side(entry.oppositeActions)};
  }
  // Roster installations use object identity to check the artist's
  // catalogue. Only the playable and preview paths see corrected frames.
  const registeredAxes = new Map();
  function configure(catalog, options = {}) {
    registeredAxes.clear();
    entries.clear(); images.clear(); clocks.clear(); entryFiles.clear(); retainedFiles.clear(); previewMeasurements = new WeakMap(); previewDatumMeasurements = new WeakMap(); previewEnvelopes.clear(); baseURL = resolveBase(options);
    if (!catalog || catalog.schema !== 'cqc.combat-sprites/1' || !catalog.entries || typeof catalog.entries !== 'object') return { accepted: 0, rejected: [] };
    const rejected = [];
    for (const [uid, entry] of Object.entries(catalog.entries)) {
      if (validateEntry(uid, entry)) {
        entries.set(uid, entry);
        const aligned=alignOriginal(entry);
        if(aligned!==entry)registeredAxes.set(uid,aligned);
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
    if (registeredAxes.has(uid) && (typeof options.costume!=='string' || options.costume==='original'))
      return registeredAxes.get(uid);
    return sourceEntry(uid,options);
  }
  function sourceEntry(uid, options = {}) {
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
      if (!entry) continue;
      const gear=root.CQC_PASS17_CORE_COSTUMES&&root.CQC_AGE_PROPS?.devicePage?.(entry.uid,entry.coreLaunch?.id);
      if(gear)retainedFiles.add(gear.file);
      for (const frame of framesFor(entry)) {
        retainedFiles.add(frame.file);
        if(frame.muzzleLocal)for(const step of root.CQC_AGE_RELEASE?.follow(frame)?.poses||[])retainedFiles.add(step.file);
      }
      const extra=root.CQC_TALON?.page(entry,value);
      if(extra)retainedFiles.add(extra.file);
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
          if(frame.expectedSize&&(image.naturalWidth!==frame.expectedSize[0]||image.naturalHeight!==frame.expectedSize[1])){
            finish(false);return;
          }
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
  function launchFrame(entry,pose) {
    if (pose.animationActive!==true || pose.ko || pose.hit || pose.getup || pose.jump) return;
    if (pose.coreRelease) {
      const {uid,id,name,move,t}=pose.coreRelease;
      if (!entry.coreLaunch || uid!==entry.uid || id!==entry.coreLaunch.id || !move?.projectile) return;
      const cue=entry.coreLaunch.commands.find(c=>c.move===name &&
        c.card===(move.acidCard??null) && c.kind===move.projectile.kind);
      return cue && releaseDuring(pose,cue,move,move.projectile,t);
    }
    if (!entry.ageLaunch || pose.moveKind!=='projectile') return;
    const cue=entry.ageLaunch.slots[pose.moveSlot],move=pose.versusMove;
    if (!cue || cue.tag!==pose.moveTag || !move || move.kind!=='projectile' ||
        move.slot!==pose.moveSlot || move.tag!==cue.tag ||
        (move.id && move.id!==entry.uid+'::'+move.slot)) return;
    return releaseDuring(pose,cue,move,move,pose.attackTime*60);
  }
  function releaseDuring(pose,cue,move,burst,t) {
    // Keep a readable release for one-tick shots and for every round in
    // a burst. Preserve the command's original preparation and recovery.
    const phase=pose.attackPhase;
    if (phase!=='active') {
      if (pose.reducedMotion || pose.motion===false) return;
      if (phase==='startup') {
        if (!(pose.phaseProgress>=(move.telegraph ? .55 : .78) && pose.phaseProgress<1)) return;
      } else if (phase==='recovery') {
        const age=Number.isFinite(t) ? t-move.startup
          : pose.phaseProgress*move.recovery+move.active;
        const last=Math.max(0,(burst.count||1)-1)*(burst.interval||0);
        if (!(age>=0 && age<last+9)) return;
      } else return;
    }
    return cue.action;
  }

  function selectFrame(entry, pose = {}) {
    const source=sourceFrame(entry,pose);
    const release=launchFrame(entry,pose);
    if(release)return {...source,phase:pose.attackPhase,action:release,frame:entry.actions[release].frames[0],index:0};
    // Keep the command's original contact. Insert the drawn anticipation
    // and follow-through strictly inside its existing timing windows.
    if (entry.heightCm && pose.animationActive===true && pose.moveKind==='melee' &&
        entry.actionMap?.[pose.moveSlot]==='attack' && !pose.ko && !pose.hit &&
        !pose.getup && !pose.jump && !pose.reducedMotion && pose.motion!==false &&
        Number.isFinite(pose.phaseProgress) && pose.phaseProgress>=0 && pose.phaseProgress<1) {
      const phase=pose.attackPhase;
      const poseName=phase==='startup' && pose.phaseProgress>=.55 ? 'windup'
        : phase==='recovery' && pose.phaseProgress<.42 ? 'follow' : null;
      const frame=poseName && entry.actions[poseName]?.frames[0];
      if (frame) return {...source,phase,frame,action:poseName,index:0,transition:true};
    }
    const base=root.CQC_ENCHAINEMENT?.select(entry,pose,source,walkEnabled) || source;
    return root.CQC_TALON?.select(entry,pose,base,walkEnabled) || base;
  }
  function sourceFrame(entry, pose) {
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
    if (entry.agePages && options.action !== 'idle') {
      return entry.agePages;
    }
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
    if(root.CQC_PASS17_CORE_COSTUMES && entry.coreLaunch && options.action!=='idle'){
      const device=root.CQC_AGE_PROPS?.devicePage?.(entry.uid,entry.coreLaunch.id);
      if(device&&options.retry===true&&['failed','unavailable'].includes(images.get(device.file)?.state))images.delete(device.file);
      root.CQC_AGE_PROPS?.prepare?.(entry.uid,entry.coreLaunch.id,getImage);
    }
    // These optional pages complete a gesture. A slow or missing download
    // must not delay the match or take away the hand-drawn launch pose.
    if(!options.reducedMotion && options.motion!==false && entry.agePages) {
      for(const frame of frames)if(frame.muzzleLocal){
        for(const extra of root.CQC_AGE_RELEASE?.follow(frame)?.poses||[]){
          if(options.retry===true && ['failed','unavailable'].includes(images.get(extra.file)?.state))images.delete(extra.file);
          getImage(extra);
        }
      }
    }
    return [...records];
  }
  function preload(uid, options = {}) {
    const entry = getPlayableEntry(uid, options); if (!entry) return false;
    const ready=recordsFor(entry, options).length > 0;
    supplement(entry,options);
    return ready;
  }
  // An extra sheet is fetched with its own attack only. Keep the
  // registered frames usable if this optional request fails.
  function supplement(entry,options){
    const sheet=root.CQC_TALON?.page(entry,options);
    if(!sheet)return null;
    if(options.retry&&['failed','unavailable'].includes(images.get(sheet.file)?.state))
      images.delete(sheet.file);
    return getImage(sheet);
  }
  function whenReady(uid, options = {}) {
    const entry = getPlayableEntry(uid, options);
    if (!entry) return Promise.resolve(false);
    const records = recordsFor(entry, options);
    const required=Promise.all(records.map(record => record.promise)).then(results => results.length > 0 && results.every(Boolean));
    const extra=supplement(entry,options);
    return extra?Promise.all([required,extra.promise]).then(([ready])=>ready):required;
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
    const transformed = entry.costumeConcept?.family === 'metalgear' || ['oc-adult','oc-child','oc-elder'].includes(fighter?.costume);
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
    let above = Math.max(pairedAbove || 1, (sole - (body.inkTop ?? body.top ?? 0)) / body.height);
    const below = Math.max(0, ((body.inkBottom ?? body.bottom) - sole) / body.height);
    const paired = !fighter.costume || fighter.costume === 'original' ? pairedIdleSpans[entry.uid]
      : pairedCostumeSpans[entry.uid]?.[fighter.costume];
    let aspect = Math.max((right - left) / body.height, paired || 0);
    // Reserve the entire step when choosing the idle camera. A tall
    // gait, a staff or a rotor can leave the standing silhouette. The
    // same fit is kept on entry, rest, reversal and withdrawal.
    const playable=getPlayableEntry(fighter.uid,fighter);
    for(const actions of [playable?.actions,playable?.oppositeActions]){
      const walk=actions?.walk?.frames?.[0];
      const reach=walk&&strideProfile(fighter,walk)?.[6]?.reach;
      if(!reach?.[2])continue;
      const unit=walk.rect[3]/200*playable.displayHeight/sourceStandingHeight(playable,walk)
        *sourceStandingHeight(entry,frame)/entry.displayHeight/body.height;
      above=Math.max(above,unit*reach[2]);
      aspect=Math.max(aspect,unit*(reach[0]+reach[1]));
    }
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
    let {x,y,scale}=geometry;
    // The idle cell can have a very different pivot from the walking cell.
    // Keep the torso on its resting axis, including during transitions.
    // A long tail or swinging cane can leave the original cell. Fit its
    // entire trajectory so the scale never changes during the step.
    if(box.selection&&pose.walk&&finite(pose.stridePhase)){
      const entry=getPlayableEntry(fighter.uid,fighter);
      const opposite=face!==entry?.facing&&entry?.oppositeActions;
      const frame=(opposite||entry?.actions)?.walk?.frames[0];
      const rig=strideProfile(fighter,frame);
      if(rig){
        const w=frame.rect[2],pivot=w*frame.pivot[0],axis=selectionGestureAxis(frame)??pivot;
        const facing=face===entry.facing||(opposite&&!frame.reflected),reach=rig[6]?.reach;
        const back=reach?reach[0]*frame.rect[3]/200:pivot;
        const front=reach?reach[1]*frame.rect[3]/200:w-pivot;
        const ratio=entry.displayHeight/sourceStandingHeight(entry,frame);
        const inset=reach?.[2]?Math.min(box.width,box.height)*.025:0;
        if(reach)scale=Math.min(scale,Math.max(1,box.width-2*Math.max(1,inset))/((back+front)*ratio));
        const p=scale*ratio;
        const target=(finite(pose.strideAxis)?pose.strideAxis:geometry.bodyX)-(axis-pivot)*p*(facing?1:-1);
        const left=box.x+inset+(facing?back:front)*p,right=box.x+box.width-inset-(facing?front:back)*p;
        if(left<=right+1e-6)x=Math.max(left,Math.min(right,target));
        y=geometry.floor;
      }
    }
    return draw(c, fighter, x, y, face, scale,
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
  // Cell 200 units high, centred on x=100. Half-step, knee & ankle radii,
  // jacket/gear hem, dividing seam, back and front legs. Each leg records
  // hip, knee, ankle, sole angle in degrees, contact depth and seam colour.
  // Optional cane: grip, tip, half-width, cuff height and hidden shaft start.
  // The shaft outline excludes the cane from the legs below the hand.
  // Free forearms: elbow, radius, rotation in degrees and outline including
  // anything held. A two-handed weapon stays braced against the chest.
  // Where a long coat hid the back knee, lining locates a matching swatch
  // on the other leg of the same drawing: x, y, half-width, rise, drop.
  // Reach records rear and forward extents from the pivot over a full
  // cycle for broad silhouettes and the three moving canes.
  const strides = new Map([
    ['core__snake_pw:official--miller-uniform', '7399df592200c20505ef0df6e55a4abc9e60e2afb9aceda72abc42ca78d6379d', [111,45,299,440],
      [21,10,7,[74,119,78,100,118,105,121,97,140,118],[92,106,98,131],[[88,111,74,139,47,173,-53,13,3551005],[100,109,121,140,136,183,12,15,3814175]],{"arms":[[76,72,7,-26,61,68,84,73,79,120,40,120],[126,77,7,20,122,67,172,67,172,117,118,98]]}]],
    ['archive__old_snake_touch:oc-survive-archive', '621c06bd9d3647912e90aa155b633106ac03428e03c66584d716f6d75c686ff9', [103,22,324,472],
      [22,13,9,[73,122,77,105,85,97,101,104,118,92,146,117],[88,105,100,129],[[91,108,75,138,48,176,-23,14.5,2170651],[101,107,123,135,132,176,29,21,4209462]],{"arms":[[69,91,8,-14,59,92,76,90,79,120,49,122],[127,82,9,14,128,70,179,78,179,120,115,102]]}]],
    ['archive__snake_mobile:oc-survive-archive', 'abb46e7e5ec4ccd787533974deab2fc271eb7d8e89441714bae26689c6ac163a', [101,23,327,462],
      [23,13,9,[69,126,78,104,94,99,114,99,135,113],[85,107,96,130],[[85,108,77,139,45,178,-25,14.5,1841689],[99,108,124,134,135,179,22,18.5,3617071]],{"arms":[[65,84,8,-18,50,82,74,84,71,125,43,125],[125,82,10,16,127,66,178,75,178,119,117,98]]}]],
    ['archive__snake_acid_mobile:oc-survive-archive', '5d28de8469d97fac292f6f390a0efd2431c47c1b22bb25b040e46a5d208a42c0', [99,12,330,478],
      [24,13,9,[73,120,79,101,91,98,111,99,137,114],[84,107,98,130],[[87,108,77,139,45,180,-22,12.5,2630948],[99,108,124,135,136,181,22,16,3617844]],{"arms":[[72,91,8,-15,54,91,79,90,76,124,48,124],[124,80,10,14,130,69,174,72,173,121,115,99]]}]],
    ['archive__snake_tts:oc-survive-archive', '4bd83d94de066ea5292227988333ddee0f9df7337f68b439c5c1aba0db335838', [103,20,334,472],
      [22,13,9,[68,120,80,102,92,100,113,97,134,107],[85,107,97,127],[[88,107,75,137,47,176,-24,15,2827810],[101,108,123,132,136,176,28,22,3946032]],{"arms":[[65,90,8,-17,56,93,75,90,73,121,44,120],[135,75,8,18,135,59,171,60,171,120,120,94]]}]],
    ['archive__snake_vr:oc-survive-archive', '34f60317d73fc9100ccc4f2caf44c056a1ff077695d25ce02aeb189f8ecf2bef', [108,18,310,470],
      [23,13,9,[54,143,59,143,77,115,74,98,91,95,110,96,138,107],[82,102,99,129],[[86,109,79,136,48,178,-24,12.5,1973020],[98,106,123,130,130,174,31,22.5,3156779]],{"arms":[[68,91,7,-16,56,91,77,92,74,107,62,147,35,147],[121,80,10,16,124,70,168,70,168,116,112,102]]}]],
    ['core__snake_acid2:oc-survive-archive', '7862a534ffbe6b501b6e357e3cd9b94a1f6cd4c3e8781aa9bf11c072df831de0', [149,55,239,417],
      [22,12,8,[57,104,95,102,112,97,155,108],[97,95,99,120,97,143,91,162,89,178],[[86,110,84,144,59,181,0,16.5,3221801],[101,109,138,120,107,156,-8,18.5,3485742]]]],
    ['npc53__old_snake_mpo_plus:oc-survive-archive', '2578f30a9f5a41f8cda5b805aecc09e2a85bdd0deaa61999fb4fb380870532c8', [119,30,290,447],
      [21,14,9,[74,124,80,110,88,104,115,110,126,100,142,122],[86,108,98,134],[[89,111,73,143,51,178,-14,15,2367259],[103,111,124,134,136,176,33,18.5,4866359]],{"arms":[[67,91,9,-14,52,90,76,92,74,123,43,123],[134,88,9,12,135,74,172,81,173,123,123,106]]}]],
    ['core__liquid:official--manteau-ouvert', '53ec6fb7a894eaf870760d7a261d305506ef8767cb2a2e07c842da33afea7989', [86,6,371,482],
      [25,12,8,[40,163,49,151,73,159,99,174,117,139,99,113,104,103,122,103],[89,108,113,143],[[90,105,78,139,47,180,-29,12.5,6113587],[98,105,120,135,141,180,20,18.5,4537643]],{"lining":[121,130,7,9,13],"arms":[[65,78,7,-11,43,74,75,81,67,110,43,110],[133,74,8,14,128,48,162,48,169,89,128,88]]}]],
    ['core__snake_mgs2:official--poncho-intro', 'd064839e2dfc939b19b01674da128cc7fd46d6caba17e0a06bf3450e301478e3', [75,7,381,478],
      [24,11,8,[53,155,60,139,88,151,110,164,129,152,156,142],[95,144],[[90,107,75,147,47,179,-31,13,1908513],[105,107,134,145,144,182,16,16,2764340]]]],
    ['core__solidus:official--cape-avant-blessure', '4da7236ffa2780582fbded4bdec452d6557044a9bad19df6f9368de6168625cc', [68,6,362,491],
      [22,10,7,[46,184,58,186,69,168,85,143,101,125,120,102,139,133,147,142],[96,105,117,137],[[95,108,91,142,72,182,-26,10.5,2697005],[110,107,130,131,142,181,17,16,3157557]]]],
    ['core__vamp_mgs4:official--long-coat', '133271d8d527a8d2534b4bedb117cb55066f2eff117bc1cad5cc33d296e67b61', [95,7,327,494],
      [24,9,5,[45,179,61,171,78,184,107,193,142,187,159,181],[103,181],[[96,107,83,145,60,182,-56,7.5,2301466],[112,107,126,146,145,187,8,10,2301466]],{"arms":[[80,75,6,-21,63,72,86,79,85,115,62,119],[139,78,6,13,141,66,164,82,162,118,140,118,132,81]]}]],
    ['roster51__boss_delta:official--poncho', '5831f800f7ac4ff810d9156127b664b06c0a43f04fa6929d3659f553b477e24b', [113,21,311,473],
      [23,9,7,[41,161,59,148,78,139,94,139,109,116,111,99,129,104],[99,115,108,137],[[95,114,75,148,51,181,-25,11,3026477],[105,110,126,140,135,183,0,15,4276031]]]],
    ['completion__big_boss_epilogue:oc-survive-archive', 'd7fa3a9028b661245f44f33e2c7161d28829ab7a0669daa0274f659d90a5b8d8', [133,42,236,443],
      [22,12,9,[45,151,67,152,98,168,104,142,114,102,122,90,140,95,152,87],[93,102,111,123],[[91,109,82,147,69,181,-8,15.5,7359790],[104,108,140,109,126,147,0,14,4403747]],{"lining":[137,108,10,9,19],"arms":[[125,80,7,12,126,70,151,70,151,91,121,85]]}]],
    ['core__liquid_ocelot:oc-survive-archive', '0c873995f59f2956a63e300ecfd47eb1d36cdbf4bc55735f1c48bff5c2ebf1a0', [111,13,307,477],
      [23,11,8,[42,157,55,146,75,159,85,163,103,145,98,119,105,99,122,103,144,121],[92,114,108,136],[[90,109,74,144,52,179,-22,14.5,5389871],[103,110,124,139,134,181,24,15.5,5391155]],{"lining":[119,133,8,7,12],"arms":[[133,91,6,9,138,79,153,89,154,121,129,120,127,98]]}]],
    ['archive__old_snake_touch:oc-furry-archive', '29b9b575bcf8b3da26e10a5d459f46e60cd0b9fe81ba98f7f2efe0c553cd706a', [65,3,369,472],
      [21,11,9,[55,182,66,158,78,144,87,120,94,100,117,96,137,96,156,125],[97,103,108,138],[[91,112,87,143,69,180,-13,16,2894378],[104,110,133,138,142,179,29,18.5,4012601]],{"arms":[[141,88,10,14,142,76,151,75,205,75,205,124,130,124,130,91]]}]],
    ['archive__raiden_rising_proto:oc-furry-archive', 'edc3092775a5a88a127e9dd0b8e4a311c24d690d308e91cfa2db654028975d88', [38,29,451,453],
      [26,11,8,[23,193,28,154,47,141,66,127,72,112,81,128,90,126,92,101,118,92,153,126,187,142],[94,103,112,130],[[93,105,84,138,38,173,-5,24,2236447],[109,103,146,130,155,177,2,21.5,5262665]],{"reach":[103,87],"arms":[[155,100,11,12,156,87,166,78,205,78,205,135,141,135,141,103]]}]],
    ['archive__raiden_vr:oc-furry-archive', 'f2f6ea6f498630cf46db22ee61c1ff577761ed0ce6347dc9b228ae6499e9fbcf', [53,13,406,470],
      [22,10,7,[24,198,65,144,78,119,95,103,123,99,154,126],[99,105,108,134],[[99,112,81,143,58,176,-15,18.5,2236966],[107,109,132,140,148,181,22,21,2828841]],{"arms":[[138,94,8,15,139,84,146,80,205,80,205,122,129,122,129,97]]}]],
    ['archive__snake_acid_mobile:oc-furry-archive', '7d6fe208a9af47dddbfd27d5c2523a90288c2d983f3060d92c2f4d41c2be69b5', [94,34,338,457],
      [22,11,8,[33,166,62,142,81,125,86,100,119,101,138,110],[95,103,103,136],[[94,112,80,144,55,178,-25,16.5,2499878],[105,110,131,139,139,181,20,17,3354674]],{"arms":[[137,84,9,23,138,73,146,68,205,68,205,111,126,111,126,87]]}]],
    ['archive__snake_mobile:oc-furry-archive', 'eb2ad2d279a37090911a7b612dc71e2cb45fb417763c5bd9bcbd3ce18da6519c', [43,3,388,490],
      [22,12,8,[44,187,66,156,89,144,99,108,127,100,146,119],[99,105,119,139],[[99,114,108,140,70,170,-51,8.5,2170656],[110,108,136,136,145,183,5,15,2959915]],{"arms":[[143,89,9,17,144,78,152,75,205,75,205,118,133,118,133,92]]}]],
    ['archive__snake_nes:oc-furry-archive', '70e1a25b5982f7d3016b8f6829c2d1583614327fd316f28ff27be8411dd974f6', [114,62,305,404],
      [21,13,9,[45,185,64,148,79,137,83,105,112,98,128,110,139,115,173,121],[89,108,109,137,108,152],[[91,112,86,149,64,180,-13,16,2170899],[102,112,130,127,129,168,23,19.5,5393198]],{"arms":[[136,100,7,11,137,91,143,84,205,84,205,126,123,126,123,103]]}]],
    ['archive__snake_tts:oc-furry-archive', 'b2799ecc41aaa885809194ef59a030ae8aeadf623a211f730144f7b30f020874', [69,14,361,479],
      [22,11,8,[39,168,50,150,76,136,83,102,121,97,149,117],[97,103,107,136],[[96,114,91,142,55,174,-58,12.5,2170913],[106,108,129,136,143,182,22,18,4078652]],{"arms":[[138,84,8,18,139,74,146,71,205,71,205,116,126,116,126,87]]}]],
    ['archive__snake_vr:oc-furry-archive', '50ec992f44f34a367a336332c59fa5a62940e62d5ccf477f0625a63056353a6a', [85,8,356,483],
      [22,10,8,[44,156,64,139,80,119,92,101,118,97,146,116],[96,101,109,135],[[94,109,87,141,56,172,-53,8.5,2302762],[105,107,131,134,140,181,23,15.5,4342087]],{"arms":[[134,88,8,18,135,78,142,73,205,73,205,113,124,113,124,91]]}]],
    ['completion44__werewolf_pmc_44:oc-furry-archive', 'f07bcfec0a05fec5efe7fc662791d7f70d2445bd83431312ab81450ced9adf3a', [79,2,362,486],
      [20,14,10,[44,168,72,140,82,110,112,108,135,121,177,121],[98,110,108,130,111,156],[[100,117,101,147,68,167,-75,11.5,2039068],[112,117,130,142,134,184,0,14,3223085]]]],
    ['completion__big_boss_epilogue:oc-furry-archive', 'ccb9bb6db51a263a4e14a50c7ad10048e6b48bb56786b448ec53e9a86b7ddada', [109,50,286,403],
      [22,11,8,[52,155,79,162,106,117,118,93,141,94],[93,108,117,127,117,147],[[91,111,84,146,66,182,-9,15,5653809],[103,107,141,111,135,149,0,14.5,6509116]],{"arms":[[137,82,8,20,138,72,145,64,205,64,205,95,130,95,130,85]]}]],
    ['completion__eva_mpo:oc-furry-archive', '0f51adf62975b40f582d0cd55c9004ade9fc1663e25df7fcdedc2ba5faa865c6', [117,14,318,465],
      [21,10,7,[60,163,75,153,89,111,101,99,118,99,142,125],[96,103,104,135],[[94,113,84,143,61,177,-27,13.5,5060132],[104,110,120,137,137,181,25,17,8412217]],{"arms":[[130,88,7,13,131,79,137,75,205,75,205,120,121,120,121,91]]}]],
    ['core__bigboss_mg1:oc-furry-archive', 'b2ad4a71dabf876741fa21fadd715f92130fed77d97ef8e08ef35f095bc23e23', [92,44,320,424],
      [18,14,10,[44,175,68,145,79,137,84,101,117,100,145,98],[89,110,108,128,113,137],[[93,117,86,149,68,180,-12,14.5,599076],[108,113,137,118,139,153,28,23,1261120]],{"arms":[[139,85,10,22,140,73,149,64,205,64,205,101,130,101,130,88]]}]],
    ['core__bigboss_mg2:oc-furry-archive', '8a1c6ed34fecaf540f359490a56f333d380af83152a1f5f90e7684e512d52c0d', [120,60,295,402],
      [18,14,9,[44,170,63,154,73,146,74,119,68,116,78,99,119,98],[83,112,103,127,109,146],[[88,122,82,150,59,181,-10,16,2171934],[102,115,127,125,130,160,31,22.5,2829862]],{"arms":[[137,84,11,25,138,71,148,61,205,61,205,98,129,98,129,87]]}]],
    ['core__liquid_ocelot:oc-furry-archive', 'eddbc0618a11bd6aa14a719e174aeed78bb3e1fe844849a0e387b571bfff402f', [71,11,358,480],
      [21,11,8,[47,177,60,167,84,169,99,144,105,120,109,105,127,105,142,128],[95,112,109,139],[[89,111,82,148,61,179,-19,14,5784622],[106,112,124,144,135,184,14,14.5,5851182]],{"arms":[[139,95,8,12,140,85,147,81,205,81,205,126,132,126,132,98]]}]],
    ['core__ocelot:oc-furry-archive', '3b9fe61df5914b856d53c42dab0cf7ccc6469b72b48c47a95e6cd104796fd160', [61,6,409,487],
      [21,12,8,[31,168,39,143,66,136,80,127,91,107,118,104,131,100],[96,107,109,135],[[95,118,85,143,55,178,-28,15,1972758],[109,114,132,140,146,177,35,23.5,3287847]],{"arms":[[137,79,9,22,138,68,146,53,205,53,205,94,129,94,129,82]]}]],
    ['core__raiden_mgs2:oc-furry-archive', '0e9ce9ac33db99f070783824d3a18984e495abfedc379723da9ded64dfc2fc25', [80,6,360,477],
      [23,9,7,[43,159,50,140,76,117,82,100,115,102,145,116],[91,103,102,136],[[87,108,80,140,47,176,-15,19,1644568],[99,104,117,136,142,180,32,18,2829100]],{"arms":[[124,81,7,18,125,72,131,69,205,69,205,113,115,113,115,84]]}]],
    ['core__snake_acid2:oc-furry-archive', 'dd671b527e8d6567bc10cf8ffd272ac437fb091ddb3b59e0272eae02481980b4', [130,63,255,399],
      [20,12,9,[53,165,67,137,79,105,93,101,118,99,147,99],[98,106,108,122,104,149],[[93,114,87,146,67,179,0,18.5,3420209],[103,108,142,116,118,150,-21,8.5,3289142]]]],
    ['core__snake_gb:oc-furry-archive', '2caab320361a5edd5327b98dd2f13d4012ffa834f786e1867742ee4ed06ac8ae', [43,1,425,503],
      [22,12,8,[42,155,62,140,78,125,78,110,112,102,130,106,157,116],[98,109,105,132],[[89,117,85,143,49,177,-21,17,2431790],[104,111,128,140,145,179,31,20.5,2168365]],{"arms":[[122,90,10,15,123,78,132,76,205,76,205,112,115,112,115,93]]}]],
    ['core__snake_gz:oc-furry-archive', 'd076b648bc7e97900ad0a704ae649378c78075464f3bdb8c283884ce845ffb44', [110,74,308,374],
      [21,12,9,[32,156,58,134,72,118,76,109,106,106,128,121,152,142,168,137],[100,112,108,144],[[88,119,89,149,49,166,-74,15.5,2433827],[111,116,133,139,142,180,4,18,2302242]]]],
    ['core__snake_mg1:oc-furry-archive', '6bd435a47e499f13adf43066225bed8ef29e17cd55d65654a2e418f498db7f3a', [63,8,374,490],
      [23,12,8,[35,164,50,144,72,123,77,103,108,103,126,106,141,105],[83,106,101,140],[[86,110,69,145,49,180,-13,15.5,1451301],[96,111,122,141,139,178,31,20.5,2768189]]]],
    ['core__snake_mg2:oc-furry-archive', 'e534a3e299bfb14ce6be928e374aa37959a26112f0a8afbf38a4280ed6cdba4f', [94,24,351,465],
      [22,13,9,[37,154,53,131,71,112,86,100,112,99,126,116,137,116],[85,106,99,135],[[87,111,69,145,42,177,-31,16,6441517],[101,111,123,141,140,176,28,20.5,7295795]]]],
    ['core__snake_mpo:oc-furry-archive', '08d319cac3bb363674ca94f70a7a31fbcd19b2707956df83c3a0329fd8271ab0', [67,3,353,497],
      [21,12,9,[51,134,83,126,95,120,94,103,127,103,146,124],[98,111,111,136],[[101,115,94,141,57,170,-50,16,1709593],[110,114,131,134,132,179,3,19,2959404]],{"arms":[[140,94,8,17,141,84,148,80,205,80,205,122,130,122,130,97]]}]],
    ['core__snake_pw:oc-furry-archive', '68d93db8e0788424a810b0d39db55c410bf4abb64fea45ae3b853f537b37cba7', [95,49,355,439],
      [21,11,8,[36,165,45,144,67,125,73,110,89,108,112,106,137,102,180,109],[93,108,102,129,93,148,85,166],[[84,114,80,148,47,181,-18,15,4670521],[102,114,130,130,104,160,-47,11,3683889]]]],
    ['core__snake_sr:oc-furry-archive', 'bd8d23216fa6d0e2e891c16eb3ce45c27a7eb359c6eecd080e8b59517eb37572', [72,8,346,490],
      [18,13,9,[44,161,67,139,81,125,107,141,87,115,98,99,117,96,142,121],[98,110,106,149],[[94,118,88,147,58,165,-69,13.5,5775630],[107,113,122,142,133,181,15,17,7743758]],{"arms":[[137,90,9,15,138,79,146,72,205,72,205,117,127,117,127,93]]}]],
    ['npc53__old_snake_mpo_plus:oc-furry-archive', 'dc3a846f0465c2a7650c711bec7bcdcd85c5738f4e20259f1ae3b322f5a86637', [89,6,338,468],
      [21,11,9,[57,164,83,145,87,122,82,98,122,97,142,119],[99,106,108,137],[[94,114,89,143,63,179,-12,17.5,2236191],[107,109,128,137,138,174,32,21,3946294]],{"arms":[[140,88,10,18,141,76,150,70,205,70,205,116,130,116,130,91]]}]],
    ['roster50__miller_mg2:oc-furry-archive', '89663acbf785100f3a071ebda51a08771cbd1c5a5fd51fcef3628497c3802454', [110,2,340,498],
      [19,12,9,[53,172,64,145,73,127,79,101,114,101],[86,108,102,131],[[85,111,75,145,68,181,-5,16.5,3352606],[94,108,129,130,137,155,26,21,4206884]],{"arms":[[123,83,7,23,124,74,130,57,205,57,205,98,115,98,115,86]]}]],
    ['roster50__otacon_mgs1:oc-furry-archive', 'fe5be82ed285946144d6ce0e2104dda8abbe31e261bde2e848870b3af5f1790e', [52,15,388,454],
      [20,12,9,[42,195,48,165,49,161,72,140,94,149,113,105,130,102,153,117],[102,111,111,138],[[98,117,86,144,59,176,-37,16.5,3157306],[112,115,131,138,146,174,38,24.5,6513529]],{"lining":[130,127,7,9,16],"arms":[[147,90,9,13,148,79,156,74,205,74,205,111,139,111,139,93]]}]],
    ['roster50__otacon_mgs4:oc-furry-archive', 'f36f4ddba94e4da615c5a2e0159e73b884f697ce7f4f2a5d3b8b29463b6e1c81', [71,28,345,456],
      [20,11,8,[52,180,62,146,82,139,109,149,119,111,129,125,142,154],[103,116,111,149],[[94,117,87,147,66,179,-17,17.5,3683377],[111,115,126,143,139,179,28,21,5787725]]]],
    ['roster50__otacon_mobile:oc-furry-archive', 'c9fa30eeee9bc62d9127d5e17136e48c1cb4d57b58fa2b60e0a5e0f96f2f90e8', [53,4,363,474],
      [19,12,8,[47,187,62,155,73,148,83,159,99,132,115,104,135,107,160,122],[101,111,119,142],[[100,118,92,147,75,180,-16,14,1578004],[113,115,130,140,145,180,32,18,5326407]],{"arms":[[147,92,9,14,148,81,156,75,205,75,205,117,140,117,140,95]]}]],
    ['roster51__eva_delta:oc-furry-archive', 'b43d85643441ecad56a8ab8228ae4f80d2148eb7f4605ba20247479b95dff7a6', [101,30,299,459],
      [22,10,7,[54,171,64,138,81,130,92,97,120,90,145,90],[96,101,112,119,111,153],[[96,111,88,143,57,178,-22,17.5,5718318],[108,103,141,107,125,148,-25,15,6507318]],{"arms":[[138,73,7,18,139,64,145,49,205,49,205,90,130,90,130,76]]}]],
    ['roster51__meryl_tts:oc-furry-archive', 'b2daf503fac6f66f2baccb4dd2ca061d07d4b85cfbd2027854751210996bd93e', [105,42,250,432],
      [22,11,8,[53,162,72,144,79,137,80,96,110,95,132,103,150,102],[100,105,111,124,104,148],[[93,111,90,144,65,181,-18,15.5,3354663],[109,109,143,120,120,156,-31,10.5,3157282]]]],
    ['roster51__miller_mgs1:oc-furry-archive', 'a7368c8d91338d05b47f9534eb2473dd8cbd48f337d5631acf9ef13db6c0536c', [71,3,362,492],
      [20,12,8,[43,165,61,141,75,114,87,99,117,103,137,128],[89,106,103,145],[[93,115,82,145,59,177,-18,17.5,4013102],[103,111,119,141,137,177,29,22,4999221]],{"arms":[[128,93,7,14,129,84,135,78,205,78,205,122,118,122,118,96]]}]],
    ['roster51__ocelot_delta:oc-furry-archive', '76ff697f907f14c2657f22932c83429c6b063c962314147ee5fcb82d12527082', [65,9,345,484],
      [20,11,8,[43,165,67,131,82,110,107,110,127,114],[93,108,105,142],[[94,119,82,146,56,177,-18,14.5,2630431],[106,115,124,143,137,179,26,18.5,3946032]],{"arms":[[134,81,8,21,135,71,142,67,205,67,205,110,124,110,124,84]]}]],
    ['roster51__otacon_tts:oc-furry-archive', '612e54d1f88a49ab235253bd5eac60de9fcb317cf533e5fb98855902d2e94396', [75,13,354,460],
      [20,12,8,[46,183,61,167,72,144,91,151,106,127,120,101,134,107,165,119],[101,113,111,145],[[95,118,85,146,68,183,-11,11.5,2698037],[109,115,128,144,143,178,31,19.5,4739170]],{"arms":[[143,90,8,17,144,80,151,72,205,72,205,117,136,117,136,93]]}]],
    ['roster51__wolf_tts:oc-furry-archive', 'f1ec9b74941aa2abff945b1de472008da3f24a44068d3d93ba590e5f3b612e84', [61,10,386,479],
      [21,11,8,[40,158,54,148,72,135,86,135,111,98,140,101,180,118],[100,110,107,141],[[96,111,87,143,54,168,-69,14.5,2368033],[108,110,122,138,121,184,-1,13.5,3551792]]]],
    ['core__amanda_pw:oc-furry-archive', 'd90bd4e48333a85a8971f1368a0cef20662523419484def50f77a27e40660ac1', [41,10,410,491],
      [22,13,9,[31,164,62,136,89,118,91,103,124,98],[98,106,113,137],[[95,113,84,139,52,176,-23,16,3616031],[109,111,135,137,150,178,6,20.5,4405286]],{"arms":[[142,82,6,19,143,74,148,68,205,68,205,105,131,105,131,85]]}]],
    ['core__campbell_mpo:oc-furry-archive', 'ee700c73d5d9a8d5b53314b2881835e494c8505fe35d7ee4e4f74314a0f82bc1', [30,36,410,461],
      [22,14,9,[52,136,78,123,89,105,112,104,129,111,153,126],[100,109,111,137],[[96,114,87,143,53,174,-24,16.5,2696734],[112,112,135,135,148,179,14,20,3879974]],{"arms":[[147,96,10,12,148,84,157,81,205,81,205,121,136,121,136,99]]}]],
    ['core__ed_mgs4:oc-furry-archive', 'dd7d89bebfd558c53d959f3904e1adaabb8d52acabac910d665ce96b01fc3d99', [71,8,356,494],
      [19,11,8,[58,146,80,134,83,105,115,102,132,124,149,130],[100,108,108,143],[[96,116,84,145,65,175,-25,14,3418911],[110,112,123,137,136,178,24,19,7956562]],{"arms":[[148,87,8,15,149,77,156,73,205,73,205,111,138,111,138,90]]}]],
    ['core__firetrooper:oc-furry-archive', 'cded1a380dda61d750dcdad50a7b8085aa40bdf9008958282b7b42b430d2d01b', [53,12,394,465],
      [19,15,10,[37,174,48,137,62,126,74,112,108,107,136,113],[91,113,102,143],[[87,119,74,144,54,175,-25,18,5589049],[103,116,121,139,142,175,39,19.5,10061168]]]],
    ['core__fox_mg2:oc-furry-archive', '2a4f134259f59c177649759c59e4eb542ed2de795e14cbf1f4381f67a35d9d6d', [53,4,415,489],
      [22,13,9,[35,169,62,139,83,118,100,120,102,100,128,99,154,112],[98,109,111,133],[[96,117,85,141,49,177,-23,18,3285520],[109,112,134,136,145,180,13,17.5,5782812]],{"arms":[[137,88,8,19,138,78,145,72,205,72,205,104,129,104,129,91]]}]],
    ['core__hawk:oc-furry-archive', 'e8cef9c1c6dceab0ce7268e1ffe0d2e5ba8fa9d95b989a24b8ac6e282651dda2', [49,6,418,472],
      [22,15,9,[51,177,66,137,83,115,75,122,90,136,72,176,91,163,94,135,85,111,99,98,127,101,152,119,184,121],[97,108,105,139],[[94,118,84,145,48,177,-19,15,2167843],[109,114,136,141,148,177,20,17,4007232]],{"arms":[[133,91,8,13,134,81,141,76,205,76,205,119,125,119,125,94]]}]],
    ['core__john_sr:oc-furry-archive', 'cf1dad1b9cac7385f2be1c3ddcabba5ecd61f2100882757ece5dbc809e65664a', [111,9,326,464],
      [21,13,9,[39,166,62,140,78,129,87,104,117,99,139,120],[92,106,105,134],[[90,111,78,146,53,174,-43,13.5,5579536],[102,110,117,141,130,178,20,20,9320729]],{"arms":[[131,91,10,15,132,79,141,73,205,73,205,119,122,119,122,94]]}]],
    ['core__jonathan_mpo:oc-furry-archive', '814ccacbd3512b03567a8d19a016dee211925acb35f9aa36a1d063c0afc32417', [107,15,341,487],
      [20,12,8,[42,171,62,142,75,121,83,104,108,108,118,126,133,119,175,125],[91,111,102,144],[[91,116,84,145,55,179,-19,14.5,3944481],[102,112,116,140,132,177,26,19,7560509]]]],
    ['core__jungle_evil:oc-furry-archive', 'fbdee40e00814e1c84cd963e7258d2df82d2391219459b89b96bf1b397da2c61', [69,2,370,500],
      [21,12,8,[46,167,68,135,82,112,86,99,116,99,137,116,175,116],[92,105,101,140],[[89,111,79,142,55,179,-24,15.5,1843220],[99,108,113,140,128,177,26,20.5,2765342]]]],
    ['core__kaz_pw:oc-furry-archive', '00f2c985bf49570a4180a8e605e75af0189a0904c31e84bc8030829294e1cd28', [63,6,367,495],
      [22,12,8,[44,165,61,138,75,125,81,101,118,99,140,112],[96,108,106,136],[[97,111,84,142,51,174,-42,15,3419167],[109,110,128,136,141,180,18,17.5,5390891]],{"arms":[[132,85,7,18,133,76,139,72,205,72,205,108,122,108,122,88]]}]],
    ['core__monsoon:oc-furry-archive', 'a76f96ea3e9330da65357d3abc43a9c73f1937f4a3834b4dc80c5fba054c8705', [31,37,465,446],
      [22,10,8,[28,192,33,166,57,149,79,133,89,114,99,97,130,100],[101,109,118,138],[[94,118,96,145,54,175,-27,20,2037782],[111,111,145,126,169,180,9,19,3484201]],{"reach":[121.5,73.5]}]],
    ['core__nick_sr:oc-furry-archive', 'fb053a7e38e7827a173f9adbcff43f387cbba8b05db9538a0c4c178b203d13bf', [73,20,364,455],
      [21,13,9,[45,169,61,147,76,129,84,99,124,99,145,109],[93,108,103,136],[[96,116,79,144,54,177,-18,15.5,4923668],[109,111,127,141,143,178,23,19,9846560]],{"arms":[[135,89,8,19,136,79,143,76,205,76,205,107,126,107,126,92]]}]],
    ['core__null_mpo:oc-furry-archive', 'bc64b280385dfa8e5f1392ec510f8c3ca92c61a412f0549888f4ffb23a58b72f', [62,16,376,475],
      [22,11,8,[42,173,69,143,82,128,86,103,119,100,149,110],[98,106,108,138],[[96,115,90,145,60,179,-17,13.5,1710103],[110,110,129,138,144,177,22,20,3288877]],{"arms":[[130,85,8,16,131,75,138,70,205,70,205,110,122,110,122,88]]}]],
    ['core__olga_ninja:oc-furry-archive', '76c05a90fdd73279c07543e290c4691a4078fed9aaad6fdb886df2141e98a93f', [28,7,477,473],
      [28,11,8,[31,152,53,114,70,95,100,102,121,124,140,117,154,126,175,125],[98,103,100,132],[[84,109,74,144,25,179,-10,18,4211520],[103,104,149,137,166,179,2,18,3156777]],{"reach":[94,72.5],"arms":[[142,94,6,13,143,86,148,81,205,81,205,123,132,123,132,97]]}]],
    ['core__python_mpo:oc-furry-archive', '677cbc2f9c257c720cd91d085c52472e6a456ab6d660b8b8588de8a1bd0464cf', [34,18,408,488],
      [23,12,9,[56,182,72,148,82,131,82,110,88,99,112,94,127,99],[107,107,111,133],[[89,113,92,143,61,181,-15,15.5,2302243],[111,109,144,133,146,177,17,19,2039586]],{"arms":[[143,76,6,15,144,68,149,61,205,61,205,85,134,85,134,79]]}]],
    ['core__raikov_mgs3:oc-furry-archive', '78021a9608e53b7790d6783a1d210f7721b10cb4868f514ea3b2ff4dcdf929f6', [91,4,345,502],
      [20,10,7,[54,167,72,130,77,110,92,105,112,105,137,110],[90,108,97,137],[[93,114,78,146,58,182,-9,14,3353886],[104,112,115,139,139,173,30,20.5,4603434]],{"arms":[[129,80,7,19,130,71,136,65,205,65,205,108,119,108,119,83]]}]],
    ['core__redblaster_mg2:oc-furry-archive', 'd49fbfd88e5f657034d41b505261ba724b9558b785cc65d6f673354045606fed', [65,2,385,496],
      [20,13,10,[46,166,61,142,76,129,85,105,122,106],[93,112,102,141],[[94,118,79,146,61,183,-11,13.5,1515286],[104,115,122,143,141,176,29,22.5,2108449]],{"arms":[[132,83,8,19,133,73,140,66,205,66,205,98,121,98,121,86]]}]],
    ['core__runner_mg2:oc-furry-archive', 'da8bc71a6e8825e77ed6712674d49fc2456a8de5e5c617413d38b4e93863c377', [75,6,383,485],
      [24,11,8,[43,159,56,136,73,114,81,99,109,97],[88,105,98,133],[[88,107,71,145,45,182,-16,13,1322517],[101,107,119,139,144,178,23,18,1256468]],{"arms":[[122,77,6,17,123,69,128,64,205,64,205,102,114,102,114,80]]}]],
    ['core__teliko:oc-furry-archive', 'e6ef898a853e1ae379c58d9047639264f984788e54c8a79245d36a4369a69fca', [69,3,365,498],
      [23,10,7,[59,153,65,132,87,120,96,101,127,101],[99,106,109,137],[[98,113,88,144,55,179,-26,15.5,4800834],[111,109,129,139,145,183,15,14.5,4142645]],{"arms":[[131,77,5,16,132,70,136,42,205,42,205,94,127,94,127,80]]}]],
    ['core__venus:oc-furry-archive', 'f1144918400f39a68c04b10af92cfab0a9c405bea09b4015869c38860d9902e4', [70,3,352,508],
      [21,9,6,[65,165,77,140,93,121,96,99,128,104],[101,106,109,135],[[103,112,96,139,67,176,-23,15,2562579],[113,109,126,140,138,183,13,14.5,4075045]],{"arms":[[137,80,6,14,138,72,143,63,205,63,205,108,130,108,130,83]]}]],
    ['archive__gustava_heffner:oc-furry-archive', 'acf0139e1256ca0ebc0d2393fb0c6a2244cdd479675dfdc62aa689aa1f8e00fd', [108,5,329,487],
      [22,10,6,[45,165,67,114,77,94,113,95,120,121,152,165,164,161],[89,106,101,138],[[92,110,83,145,59,179,-19,16.5,5256733],[101,105,111,139,133,182,27,16,7556388]],{"arms":[[124,90,8,8,125,80,132,74,205,74,205,166,122,166,122,93]]}]],
    ['archive__koppelthorn:oc-furry-archive', 'cfbfdc37731ead4de1b7493d9cbca41e35f402e04f397777dbb0fc7d55c631b3', [79,29,361,452],
      [18,11,8,[41,156,49,151,74,132,105,151,127,108,149,126,172,125],[103,114,116,148],[[99,118,92,144,59,160,-74,14.5,2565657],[111,116,127,141,140,183,5,17,4209957]],{"arms":[[145,94,10,16,146,82,155,75,205,75,205,124,132,124,132,97]]}]],
    ['archive__screaming_beauty:oc-furry-archive', '50109a96835cc4baab1c6a7fdf1c0cfc95f3754007865d317813a20ab6a5df09', [79,25,379,470],
      [25,8,5,[48,174,51,149,77,130,81,110,87,101,109,98,133,111],[95,105,101,131],[[95,108,86,138,56,184,-1,13,2827291],[104,104,121,134,147,180,24,12,4077875]],{"arms":[[124,84,6,19,125,76,130,69,205,69,205,117,113,117,113,87]]}]],
    ['npc53__morpho_gz:oc-furry-archive', 'de7a10b2aba24dad5d03d027ff6af6a62f34d1eea85a9c285190cb3daa051e7e', [99,9,339,470],
      [21,12,7,[49,176,63,154,79,133,82,103,110,100,147,120],[92,106,100,142],[[82,114,77,147,61,184,-4,13,3486759],[99,111,116,140,135,178,29,16.5,4604722]],{"arms":[[132,92,8,15,133,82,140,77,205,77,205,115,121,115,121,95]]}]],
    ['npc53__rodzinski_acid2:oc-furry-archive', 'ef1e0aa6135633fec1aa6cd73a981a2375842bb9e92abb10cfee7d1539a682a8', [37,6,416,495],
      [19,12,8,[43,182,54,164,76,151,89,121,85,115,119,119,138,121],[89,115,112,146],[[91,119,100,148,67,165,-68,10,2170648],[104,117,126,140,146,182,0,15.5,4078629]],{"arms":[[142,89,9,18,143,78,151,73,205,73,205,111,134,111,134,92]]}]],
    ['npc53__skull_face_gz:oc-furry-archive', 'f38691c72dbe7bb575a6fbc766c01563b90dbad8ea10cf77fecfbf50a097d344', [18,2,443,503],
      [21,11,6,[46,181,62,155,79,144,102,121,107,100,132,102,191,119],[99,114,112,143],[[95,120,90,148,62,183,-25,9.5,1907226],[110,115,131,142,149,185,12,14,3156776]]]],
    ['npc53__sokolov_mpo:oc-furry-archive', 'a01bf435bd0854ad754f64a8bd8f2f79ac113814c326b636ce33cd1946fdfad2', [59,11,365,460],
      [21,12,7,[56,169,66,150,88,175,97,138,118,104,137,105,151,123],[98,108,112,138],[[96,114,81,149,68,184,-9,11.5,2104603],[112,110,128,140,142,178,29,17.5,3288362]],{"arms":[[141,93,9,14,142,82,150,75,205,75,205,120,132,120,132,96]]}]],
    ['npc53__zero_cipher_tpp:oc-furry-archive', '92716311c897e26da958114ae41e33836ae9ad7d5bf806b18b5ce27cfb032273', [64,13,358,489],
      [19,12,7,[48,164,66,138,84,119,122,115,139,120,170,128],[95,114,105,145],[[97,121,92,147,63,174,-24,16,2038811],[108,119,123,143,136,182,24,16,3486000]],{"arms":[[141,94,10,16,142,82,151,76,205,76,205,123,131,123,131,97]]}]],
    ['roster50__cecile_pw:oc-furry-archive', '4b210242781a55d8e6a518ac5835659988491c80419caa43da57bde5766312a6', [86,9,320,481],
      [20,9,6,[52,183,68,161,98,124,90,104,120,104,132,115,144,142,157,130],[94,116,110,132],[[97,120,86,147,75,188,-2,9,10318669],[100,113,132,133,138,164,16,13,11107412]],{"arms":[[137,90,9,9,138,79,146,72,205,72,205,133,130,133,130,93]]}]],
    ['roster50__ellen_mg1:oc-furry-archive', '2c6dee64ef2131fecb040448b4d2519f5f24261cdfc0750ba59da87d26edd06a', [131,9,296,493],
      [22,10,7,[56,160,68,138,80,119,82,102,112,99,143,123],[88,103,102,140],[[88,109,74,145,54,180,-13,15.5,3354672],[100,108,118,138,132,182,26,14,4406845]],{"arms":[[122,89,5,13,123,82,127,77,205,77,205,116,115,116,115,92]]}]],
    ['roster50__houseman_mgs1:oc-furry-archive', '4bb6406f328a4b90e8a957aae1738835b17aaf6f492cda91daaf5e86d38b5e3c', [107,39,294,427],
      [20,12,7,[49,171,64,148,77,133,81,116,118,118,143,129],[85,114,99,144],[[92,118,78,146,55,183,-11,11.5,1775905],[102,117,117,146,131,180,33,16.5,3486791]],{"arms":[[133,99,10,12,134,87,143,80,205,80,205,124,122,124,122,102]]}]],
    ['roster50__johnson_mgs2:oc-furry-archive', '2085876f0034e0dbc7173955af43233fc4d0a9992316f2ebcd86e515bb276bb8', [90,10,351,486],
      [21,12,7,[43,164,67,135,80,114,81,100,117,103,154,126],[89,108,99,138],[[91,113,76,139,44,168,-45,17,2170653],[104,110,119,135,128,186,14,11.5,4208949]],{"arms":[[138,92,10,13,139,80,148,74,205,74,205,121,127,121,127,95]]}]],
    ['roster50__madnar_mg1:oc-furry-archive', 'd4ffb3559cb9561fbf9af94ee7088fa46fff8b8fa451bc89292b497a88486d29', [80,51,341,404],
      [19,12,8,[54,181,77,146,91,135,114,105,129,118,151,158,177,147],[98,114,111,139],[[94,124,85,146,63,181,-25,14,2236188],[110,120,127,136,141,178,31,16,4866879]],{"arms":[[148,105,13,7,149,90,161,83,205,83,205,145,141,145,141,108]]}]],
    ['roster50__mcbride_gb:oc-furry-archive', '76a0cade0ba01a6b7f91f49410558a0ac5bb4fd79ed55cb4cbfa3b8db638a850', [95,38,322,430],
      [20,11,7,[54,163,75,140,84,127,80,106,108,109,123,99,145,124],[98,108,104,138],[[92,118,82,145,56,179,-27,14,3945519],[109,116,124,144,140,181,26,13,3222310]],{"arms":[[125,98,9,14,126,87,134,81,205,81,205,120,119,120,119,101]]}]],
    ['roster50__mccoy_acid:oc-furry-archive', 'a29d5bc8ccdb8612bfbdac1bb598207264d9ef6de52cde9400b060db2b7f0acb', [58,15,373,471],
      [20,11,6,[39,161,63,133,82,109,124,114,147,111],[94,113,106,143],[[97,120,94,145,55,169,-59,12.5,1315863],[109,115,121,142,134,184,4,12,2763056]],{"reach":[92,78],"cane":[153,104,174,193,3.8,108],"shaft":[173,205,183,204,162,106]}]],
    ['roster50__mei_mgs1:oc-furry-archive', 'fdaef1f61d683fc9c548a91dc7545c31814711e129710123e08b43eec1270310', [117,7,305,494],
      [17,5,4,[56,166,75,150,87,148,97,142,112,143,132,140,146,126],[97,124,98,151],[[93,122,77,154,65,187,-4,9,3485494],[105,120,111,148,137,164,-22,15,3617081]],{"arms":[[128,98,7,10,129,89,135,83,205,83,205,122,123,122,123,101]]}]],
    ['roster50__sokolov_mgs3:oc-furry-archive', '74452f807fd8588d7a3d36d5f4a31b45a93a7d79c20dcf2a9c54dfa9372a3c75', [62,39,373,449],
      [19,13,8,[42,175,60,146,75,153,94,120,112,105,131,109],[93,112,108,143],[[91,117,88,146,61,174,-35,17.5,1709329],[109,118,130,139,143,184,24,14.5,5718319]],{"arms":[[144,89,9,18,145,78,153,71,205,71,205,115,135,115,135,92]]}]],
    ['roster51__end_delta:oc-furry-archive', '357cbeeb27342baa8bee4248e6fcccbde4402e77c7f24336964972197b1371c6', [49,15,402,459],
      [15,11,10,[43,161,67,145,71,151,87,160,108,142,129,119,154,128,193,135],[98,112,100,148],[[91,126,80,153,61,168,-57,19,4930604],[109,119,117,145,135,183,0,15,7101001]]]],
    ['roster51__raven_tts:oc-furry-archive', '87c526892ab7b29639ab23d3f8ba003da9037355af483eef8396996460bcfb66', [47,35,449,438],
      [18,12,8,[27,174,27,151,58,138,76,120,97,120,131,125,174,136],[85,120,94,145],[[81,123,80,145,46,165,-70,15,2038551],[102,124,111,152,129,187,3,12,2959648]]]],
    ['roster51__sorrow_delta:oc-furry-archive', '8eda42ccdd667b46d2cd840dc98577e2f87aa9890876ac02acad320eba7d1057', [99,12,321,485],
      [20,12,8,[44,154,63,132,79,113,87,98,116,100,147,115,171,121],[89,106,105,141],[[93,115,90,140,55,167,-66,13,2762271],[103,108,119,138,127,180,-4,17,4735284]],{"arms":[[134,86,8,14,135,76,142,72,205,72,205,114,125,114,125,89]]}]],
    ['roster51__sorrow_mgs3:oc-furry-archive', '71ba477f4ad002815ab2e2fb7450d4f91c852ee6feebbef7968fdac7d86c70d6', [95,8,328,490],
      [21,12,9,[53,155,79,135,89,117,89,103,119,97,147,115,174,114],[98,106,108,135],[[95,112,101,145,65,164,-68,10,2828322],[111,108,124,137,134,182,-2,15,4538162]],{"arms":[[140,94,9,18,141,83,149,78,205,78,205,114,130,114,130,97]]}]],
    ['archive__arcade_operator:oc-furry-archive', 'ec5f6fa77289add4ae03793eb622d83f0498705291555584b882c26206f0d5b8', [95,49,295,422],
      [18,14,10,[44,176,69,162,86,136,94,105,122,102],[96,110,110,132,115,152],[[100,118,92,145,73,181,-12,16,2434074],[112,115,136,128,132,162,25,26,3289128]],{"arms":[[142,81,8,18,143,71,150,60,205,60,205,99,136,99,136,84]]}]],
    ['archive__drebin:oc-furry-archive', '5095dabf9a6aafdc5c8d21b632654ff3621a7930546195daf71a99d3e75dc0ec', [75,12,353,488],
      [18,12,8,[47,171,60,127,79,130,82,103,119,109,141,123,161,118],[94,114,106,144],[[91,120,90,146,62,168,-61,13,4077613],[107,116,125,142,135,181,20,18,6181700]],{"arms":[[139,90,8,12,140,80,147,77,205,77,205,118,126,118,126,93]]}]],
    ['archive__eli:oc-furry-archive', '97e28778a39ae6dcc7a35fddfc57a344795028b9e4db4a0822142375954ae780', [44,4,415,505],
      [19,12,9,[51,163,75,136,81,138,109,177,122,176,97,130,98,110,132,106,155,131,180,130],[97,114,107,144],[[93,124,77,147,55,178,-21,15.5,5784882],[112,121,130,141,146,179,22,19,6707266]]]],
    ['archive__golab:oc-furry-archive', '7136671c73b86472d4ad35fad6a97a17b246c7fbc6a6c9863f82ca17438eae5c', [91,3,374,498],
      [19,14,10,[39,155,61,128,76,114,121,107,148,121,171,122],[87,115,100,146],[[84,124,73,149,45,178,-18,15.5,2499871],[102,121,123,136,139,177,25,20.5,4012844]],{"arms":[[144,91,10,16,145,79,154,73,205,73,205,120,130,120,130,94]]}]],
    ['archive__haven_trooper:oc-furry-archive', 'd16107ec754f67c605f820330bddb830ddcc5a1b2aa5b53bb146bef5bca2d9db', [85,10,345,457],
      [23,11,8,[38,160,57,142,78,126,81,100,115,96,139,107],[93,108,102,136],[[90,112,87,139,50,176,-23,18.5,2499104],[104,111,126,138,143,182,16,16,3157035]],{"arms":[[124,88,6,17,125,80,130,72,205,72,205,111,118,111,118,91]]}]],
    ['archive__johnny_mgs1:oc-furry-archive', '63300f27354d9aa505543203a0fd4313e4cb0d97ae1d912fcc241cbfb242a299', [101,22,303,467],
      [22,12,8,[51,166,62,134,78,116,86,99,118,103],[91,108,104,140],[[96,111,93,144,63,174,-58,9,2696997],[107,108,120,136,128,181,6,17,4407356]]]],
    ['archive__man_on_fire:oc-furry-archive', '5519d792c4e423c2c9c60b3176723953559dc23f97986854aab02930139edf97', [74,3,371,489],
      [22,14,10,[44,161,58,139,77,123,81,103,119,98,144,119,171,117],[90,107,105,140],[[92,115,84,144,49,181,-11,15.5,1708557],[107,110,122,138,142,179,28,22,2693651]],{"arms":[[140,93,10,15,141,81,150,78,205,78,205,118,127,118,127,96]]}]],
    ['archive__naked_delta:oc-furry-archive', '51d3f75695548174a03cf6108433660676be3f9a7fc8da5ca74305310415f330', [109,34,313,429],
      [21,12,9,[39,167,60,141,72,123,77,104,112,101,145,113,165,113],[91,109,101,136],[[92,115,80,144,52,180,-13,15,3091235],[104,109,126,133,136,172,29,23,3157547]],{"arms":[[137,88,8,19,138,78,145,76,205,76,205,110,124,110,124,91]]}]],
    ['archive__pmc_mgo2:oc-furry-archive', 'ed5669aedde9ef6bf4342b088402c03e3bcab2d877e0f462545d6289b25fd579', [107,44,313,427],
      [19,13,10,[42,176,61,158,78,136,83,105,118,104,143,102],[95,111,108,133,111,147],[[95,123,89,149,66,181,-8,16.5,2827805],[109,116,137,125,130,163,21,19.5,4604217]],{"arms":[[141,88,9,20,142,77,150,65,205,65,205,104,134,104,134,91]]}]],
    ['archive__venus_acid2_mobile:oc-furry-archive', '92277efc99f3478ae0989d045b061dddcffabdeae0c25a10c7461bba725e97a8', [74,7,355,481],
      [20,9,7,[36,162,76,129,96,121,97,99,118,101,150,122],[98,106,109,131],[[101,108,89,137,60,162,-71,21,5383198],[109,106,126,136,144,182,10,16,7089189]],{"arms":[[138,94,6,12,139,86,144,77,205,77,205,121,128,121,128,97]]}]],
    ['completion44__diamond_dogs_scout_44:oc-furry-archive', '94e0514ae8debf27c413f8710940e4e10e2dc3dd5c6c67171d3109d2401f51f3', [103,25,333,462],
      [21,13,9,[44,149,55,133,68,111,78,100,112,102,137,112,177,133],[85,107,97,141],[[84,116,78,145,43,174,-37,19,2236186],[98,114,116,140,133,182,22,17,3485996]]]],
    ['completion44__msf_soldier_44:oc-furry-archive', '26415e3149082d0ce4521bbf05318fa76717a9b1c64f6e8d8850514a6128db97', [88,82,313,364],
      [18,15,11,[48,167,68,153,72,127,78,109,118,109,141,129,156,129,172,150,190,146],[94,113,107,142],[[91,120,83,152,58,178,-12,19.5,3289131],[108,118,134,140,145,166,32,22.5,3223847]]]],
    ['completion44__ocelot_unit_soldier_44:oc-furry-archive', '18f3eade4f4abe26f713db64f5bb1fcb0fd423242a51c90d960e4027604ed9f9', [80,11,339,487],
      [18,12,9,[54,170,63,137,77,127,79,114,116,113,144,121,178,112],[94,115,98,146],[[95,125,86,149,64,180,-13,16,1973018],[104,121,119,144,128,177,33,19,3090984]]]],
    ['completion44__raven_sword_pmc_44:oc-furry-archive', 'e69f096f53cd998d4ea01b9a130ce63a2da907b62a14f8de8c92b12cdc8ab293', [81,8,343,475],
      [20,13,7,[53,172,70,153,81,128,86,103,116,104,141,112,170,126],[99,114,107,145],[[94,122,85,146,65,185,-6,10,2762529],[109,114,124,142,145,180,19,14.5,5393729]]]],
    ['completion44__tengu_soldier_44:oc-furry-archive', '518f9a0bfc33ae7dd9cfa7d32b4d4335bf9dacc1bef29fdceab663b77a54f19d', [48,3,389,487],
      [18,15,9,[49,151,68,145,85,132,94,110,130,110,151,118,174,109],[104,114,111,145],[[103,123,94,148,61,167,-67,12,1774607],[118,123,136,141,143,179,5,19.5,4075045]]]],
    ['completion44__zanzibar_mercenary_44:oc-furry-archive', 'dd5032c7688c4bb534823aae07351cf7b6abcd507c374da3a75e2fab7088c30d', [69,20,393,482],
      [17,13,9,[38,158,57,131,73,120,91,118,113,118,135,115,151,116],[88,116,98,148],[[84,123,74,149,48,170,-55,11,3089691],[99,119,119,147,133,178,20,20.5,5653552]]]],
    ['completion__augustine_eguabon:oc-furry-archive', '7b87d12e7280c4f4d9516df438bb4df88620893f16507c6c1c3084154ac1796b', [89,43,319,430],
      [17,15,10,[48,158,63,139,71,111,99,105,129,95],[89,113,104,136,105,157],[[85,121,76,150,61,181,-8,15.5,2697242],[102,118,123,126,122,163,18,23.5,4078375]],{"arms":[[138,82,11,19,139,69,149,60,205,60,205,103,127,103,127,85]]}]],
    ['completion__raikov_mpo:oc-furry-archive', 'e5656e3cb77a4aa3e85144c311f71d573e8ec9fb1531ef4e74ded24549a667f2', [45,7,385,486],
      [19,12,8,[53,174,70,166,83,142,89,118,96,109,134,112,157,125],[98,111,111,142],[[99,121,93,147,73,181,-19,13,3354147],[110,116,127,143,144,181,28,16.5,4472365]],{"arms":[[141,92,8,14,142,82,149,76,205,76,205,120,134,120,134,95]]}]],
    ['completion__ronald_lensen:oc-furry-archive', 'a4708cefbbd591cd1ec24cdc4fdf97f038523c069f089ea70edbf8e0ff22600b', [55,12,349,487],
      [19,11,8,[41,175,71,150,90,132,99,111,91,102,127,101,151,118],[105,109,116,144],[[106,120,107,149,72,167,-66,9.5,1710103],[115,113,131,140,138,180,1,18,3551535]],{"trim":[88,16],"arms":[[141,88,9,17,142,77,150,72,205,72,205,116,132,116,132,91]]}]],
    ['core__viper:oc-furry-archive', '71cd783c1bb22c964dd12a892204411b0f0f0dff36870de31e5b69c9a35facdd', [49,7,412,488],
      [22,10,7,[42,183,45,174,46,170,42,165,32,159,45,147,80,142,94,124,101,98,125,98,153,114],[101,104,110,133],[[98,115,82,145,55,178,-22,15,3679539],[108,111,132,136,148,179,25,18,3745074]],{"arms":[[139,89,10,14,140,77,149,72,205,72,205,114,129,114,129,92]]}]],
    ['npc53__bb_acid2:oc-furry-archive', '07e07bb2af4f98e7c1e6cf81570039072e34ed150825818d4ce50afe69765a99', [61,68,390,373],
      [13,14,9,[53,186,63,157,77,140,87,126,116,127,129,145,181,145],[83,129,110,169],[[94,145,92,162,71,180,-13,16,3878953],[110,142,130,153,148,173,40,21.5,7430228]],{"arms":[[177,97,10,14,178,85,187,76,205,76,205,112,170,112,170,100]]}]],
    ['npc53__boss_horse_mgs3:oc-furry-archive', '36bfff9ac7c8985a5e179ae85106aeb9117a61ab0529a4611d2191d146278de6', [104,9,311,470],
      [20,9,6,[53,173,69,143,84,127,93,105,121,103],[98,113,108,138],[[97,120,86,149,64,180,-23,16,8154978],[108,115,127,144,142,183,24,16,11050125]],{"arms":[[136,89,6,16,137,81,142,77,205,77,205,103,127,103,127,92]]}]],
    ['npc53__chico_gz:oc-furry-archive', '60db87aa1bd9a3ffc6634b26635e56556d5f1c0dced2de57ff7909c00b45e104', [55,33,359,429],
      [15,13,9,[59,181,76,147,93,138,93,119,123,122,149,129,177,128],[100,122,113,153],[[103,134,99,155,79,178,-17,16.5,6176797],[115,128,133,149,149,178,31,17.5,11435571]],{"arms":[[154,102,11,11,155,89,165,84,205,84,205,127,143,127,143,105]]}]],
    ['npc53__chloe_dubois_survive:oc-furry-archive', 'dfd514ae2cb89ebf4c9b3732baed9881b0865eda8b5f5371819d73307a7e582f', [80,17,391,483],
      [22,11,8,[39,169,57,143,75,126,82,99,116,103],[91,109,102,134],[[93,115,82,142,50,176,-23,17,5390124],[104,112,131,137,147,180,24,17.5,8282437]],{"arms":[[136,83,7,19,137,74,143,66,205,66,205,101,124,101,124,86]]}]],
    ['npc53__consuela_acid2:oc-furry-archive', 'ae15290c8082b927db7b2c0a7ca6959f059ef8947e0cf3c63e0af51d4933fcb5', [100,56,318,418],
      [18,12,8,[59,177,73,155,80,140,87,118,110,115,134,123],[98,111,107,140],[[96,121,85,146,76,180,-13,14.5,5389608],[107,117,124,144,139,177,26,21,9531214]],{"arms":[[135,90,6,13,136,82,141,78,205,78,205,114,125,114,125,93]]}]],
    ['npc53__dead_cell_mystic_mgs2:oc-furry-archive', '1cf3769b167c5d8490a6e2b7ad19ce6c9483088615f7f2adbd25279a0114ec73', [82,48,360,420],
      [19,14,7,[54,181,74,144,91,127,118,100,122,113,137,116,146,125,179,118],[99,116,106,151],[[92,124,87,150,61,181,-21,12.5,4341052],[111,119,128,138,148,179,32,15,8747635]],{"arms":[[142,91,10,14,143,79,152,72,205,72,205,128,134,128,134,94]]}]],
    ['npc53__delgado_acid2:oc-furry-archive', '11bd5f982d2fdcfebc3e135ae7a58f06786ee07caf65978b83b054b7661c23ef', [84,20,329,465],
      [19,11,8,[45,158,67,138,78,129,82,112,113,110,131,115],[92,114,101,144],[[93,125,85,147,61,181,-10,14,2038292],[102,119,119,146,132,179,28,19.5,4470313]],{"arms":[[138,89,10,17,139,77,148,70,205,70,205,111,130,111,130,92]]}]],
    ['npc53__dr_clark_mgs1:oc-furry-archive', 'd56ca136923248397e41253c24266e9984350f1858a8865cf28cb534189e470e', [114,14,333,464],
      [19,9,6,[55,163,80,142,103,146,121,142,136,137,149,143],[101,121,109,151],[[97,122,85,148,64,180,-17,15.5,4665891],[109,120,127,143,138,182,22,16,6045737]]]],
    ['npc53__lena_arrow_acid:oc-furry-archive', '0e9fd1e002f8c75890f6ec5397d152b9ddcababa7326686634d9d5ee77ec63cc', [118,4,305,478],
      [22,11,8,[46,149,68,123,77,105,98,105,116,98,139,119,159,122],[87,103,96,137],[[90,112,78,144,56,179,-17,17.5,3222568],[102,108,115,138,133,178,29,17,5392195]],{"arms":[[123,91,8,15,124,81,131,77,205,77,205,122,115,122,115,94]]}]],
    ['npc53__lucinda_acid2:oc-furry-archive', '43c57d9bdcd37c88c5f1068eff9a24dde6056fd189314d4320c3460437a3f839', [87,20,333,463],
      [20,11,8,[58,184,67,149,69,143,96,151,115,102,133,102,154,116,171,116],[104,114,111,143],[[94,118,86,149,68,182,-16,14,2367263],[111,114,126,146,144,182,27,15.5,4011060]],{"arms":[[137,90,9,16,138,79,146,73,205,73,205,113,131,113,131,93]]}]],
    ['npc53__mosquito_tpp:oc-furry-archive', '740596b8c61a6c81bea75b71bf3763368df1652cb86123fb392866c27894c5ca', [110,32,292,454],
      [17,12,9,[53,155,66,137,77,128,81,140,83,134,85,155,94,150,98,123,92,116,92,108,122,107,148,116,169,117],[104,113,105,130,98,149,95,167],[[94,123,82,150,62,181,-15,14.5,3025697],[107,120,126,129,111,164,-4,17,4208939]],{"arms":[[132,95,6,14,133,87,138,81,205,81,205,107,128,107,128,98]]}]],
    ['npc53__palitz_gz:oc-furry-archive', 'ea0b5747d794f02fc53169cfbc803930e6eaeed098c43003af9fd390c69458f4', [93,21,340,467],
      [19,13,9,[47,144,61,119,70,107,112,108,135,118,173,121],[83,109,92,141],[[83,125,71,148,45,178,-22,17.5,2960674],[96,120,114,146,130,177,29,19,4144686]]]],
    ['npc53__paramedic_mpo:oc-furry-archive', '8a6f82b699872c2f59685dca15c4fae4f669999579cfe18d039340020c46f63a', [86,3,351,489],
      [20,11,8,[51,164,68,139,83,125,87,101,117,101,137,113,164,112],[91,109,102,138],[[93,118,80,144,59,181,-13,14.5,4667440],[103,116,120,142,144,180,24,16.5,5785404]],{"arms":[[132,88,6,17,133,80,138,76,205,76,205,115,123,115,123,91]]}]],
    ['npc53__teliko_mpo:oc-furry-archive', '14103a0986c2174cbbba31f88405b0d162841069d908060691575fc69a3e8cbc', [64,10,427,483],
      [19,10,8,[36,135,63,126,76,121,77,106,113,101,127,104],[93,108,104,138],[[94,117,93,141,54,154,-77,14.5,4340278],[103,110,120,137,134,176,25,20.5,4799798]]]],
    ['roster50__ames_mgs2:oc-furry-archive', '738bcd467dbbe66a707d8372b9ae7cc30af3f0d2691096b4a1dcdcca286249f8', [95,0,363,512],
      [21,10,7,[46,159,64,148,75,133,78,110,92,114,107,103,120,102,150,123],[93,106,100,134],[[92,117,79,141,45,177,-25,15.5,2762020],[106,112,121,143,136,180,24,17.5,3946035]],{"arms":[[131,92,8,14,132,82,139,76,205,76,205,112,120,112,120,95]]}]],
    ['roster50__campbell_gb:oc-furry-archive', '79c98dc74be11f7dcf87eee1305e76037b37b273013d7dba08fdd77eff288a2e', [62,8,394,485],
      [18,14,9,[44,160,72,149,86,127,83,110,119,111,143,125,168,120],[92,114,106,145],[[94,126,84,151,53,170,-68,17,2960162],[110,122,129,142,141,181,6,18.5,4802101]],{"arms":[[133,95,9,12,134,84,142,80,205,80,205,121,126,121,126,98]]}]],
    ['roster50__campbell_mg2:oc-furry-archive', 'c9a3a4a6761aa03ad0aeaa30622f481f83e866548b277afe022be4ab88410e64', [100,4,339,500],
      [19,11,8,[48,168,68,139,79,122,78,107,113,110,143,111],[84,111,95,140],[[86,119,78,147,55,177,-25,15,3025438],[97,116,111,142,132,180,23,18.5,4077352]],{"arms":[[129,88,7,19,130,79,136,74,205,74,205,107,119,107,119,91]]}]],
    ['roster50__colonel_ai_mgs2:oc-furry-archive', '1cc94ab69f49d5dcdceaeee4f1b528ae9a35a0da0ae2b6e06a65359de41b83a9', [108,37,288,438],
      [19,11,7,[46,159,65,139,78,123,87,111,124,113,150,114],[92,113,106,141],[[95,120,86,147,59,178,-24,14.5,4803911],[107,118,119,145,137,179,28,17.5,8553072]],{"arms":[[136,87,7,15,137,78,143,70,205,70,205,109,130,109,130,90]]}]],
    ['roster50__commander_mobile:oc-furry-archive', '6d7d23f61ab041af119b659ff078971ce02771fd889f5decb84ec4c41d155e37', [65,20,356,454],
      [20,14,10,[40,158,67,133,83,115,90,100,125,98,155,120,174,125],[97,108,113,140],[[99,115,93,144,58,167,-63,15,2630683],[113,109,137,135,139,177,0,20.5,3288874]],{"arms":[[141,88,10,17,142,76,151,72,205,72,205,116,131,116,131,91]]}]],
    ['roster50__doktor_mgr:oc-furry-archive', '2bc7cbd27d2728bd238910606f6c6bc5f167eae9bdfaa6de790ad52da847dbc8', [60,14,405,486],
      [22,10,7,[60,151,75,139,80,114,87,95,120,102,143,129,162,131],[89,106,102,140],[[91,113,77,142,44,175,-25,15.5,2696739],[102,110,124,136,144,184,26,15,3946806]],{"arms":[[130,89,9,16,131,78,139,74,205,74,205,129,121,129,121,92]]}]],
    ['roster50__kevin_mgr:oc-furry-archive', '5d8df334d21166abb9d602f6d1b8e706a6f9b52cddc2bad99933df9a7b920669', [78,12,357,475],
      [22,12,9,[53,167,72,133,81,118,85,101,117,98,144,121,170,120],[92,106,103,142],[[96,114,88,143,63,182,-10,14.5,2827551],[107,109,122,138,139,178,23,19.5,4669232]],{"arms":[[132,89,9,18,133,78,141,73,205,73,205,119,123,119,123,92]]}]],
    ['roster50__madnar_mg2:oc-furry-archive', '9562fe13a52d7db962e29e7527cba7e0c3947296c3c0aae8ae2ff85c76c4ea5f', [105,14,306,480],
      [19,11,8,[44,162,62,146,90,156,108,106,123,119,141,136,167,135],[99,118,101,148],[[92,120,80,147,61,179,-12,14.5,1906968],[107,118,118,143,129,180,24,16,4603708]],{"arms":[[137,101,7,13,138,92,144,86,205,86,205,137,129,137,129,104]]}]],
    ['roster50__nmani_mgr:oc-furry-archive', '10e6c1b1e11af49b5ef45eff1b99043cc669cb10edff4beedbabadb54089e980', [70,9,352,488],
      [18,12,8,[47,176,64,136,81,115,100,117,118,106,151,127,171,128],[91,113,102,145],[[91,122,78,149,64,180,-13,14.5,2432798],[104,117,120,144,133,178,21,19,3945265]],{"arms":[[139,91,9,15,140,80,148,74,205,74,205,127,130,127,130,94]]}]],
    ['roster50__sigint_mgs3:oc-furry-archive', '49d2b9c2b0703678a7765376309168bfc63f2157c019cd5cea764e46e30b0cf1', [49,12,405,477],
      [17,14,10,[35,170,57,159,68,143,81,134,101,138,112,102,133,101],[99,119,107,143],[[91,128,83,145,52,172,-44,13,3418143],[113,123,133,143,145,178,18,20,5259059]],{"arms":[[146,86,9,18,147,75,155,65,205,65,205,108,141,108,141,89]]}]],
    ['roster50__steve_mg1:oc-furry-archive', '34fe4af42a66e8ba55001d206042ec68708e305e1003bf5fb66054117d24bb9f', [72,12,387,491],
      [19,11,8,[37,168,67,134,86,120,89,101,121,102,139,115,162,116],[96,108,109,139],[[100,117,92,143,59,166,-64,14,2827296],[110,110,127,141,141,181,11,16.5,4536885]],{"arms":[[140,86,7,18,141,77,147,69,205,69,205,114,132,114,132,89]]}]],
    ['roster51__dolzaev_mgr:oc-furry-archive', '9315d66da2a8593e85aad29ab2637bb7c1805490be7b0dd59b43b522c605357e', [82,53,337,429],
      [17,14,10,[43,178,59,141,79,144,99,156,122,103,143,127,163,134],[99,113,108,145],[[99,129,89,151,66,178,-25,17.5,1249811],[112,119,129,146,143,175,32,20,2762538]],{"arms":[[148,101,11,12,149,88,159,82,205,82,205,131,141,131,141,104]]}]],
    ['roster51__fear_delta:oc-furry-archive', 'baab2c82c764ebd387ba46d67eff4dd01bc7d781691c86c6ae3327bc306e3cad', [76,12,357,463],
      [21,12,7,[41,148,72,125,82,115,89,103,119,102],[87,111,98,139],[[85,116,73,145,37,170,-34,19,3288095],[101,111,123,136,136,177,20,22,5853243]],{"arms":[[130,85,6,20,131,77,136,67,205,67,205,104,119,104,119,88]]}]],
    ['roster51__ghost_mpo:oc-furry-archive', '802d0a891e247eab69cd5879440879a0e82bd10839b80d0328f83bd1cf7dfa00', [64,14,356,461],
      [20,12,8,[46,177,57,155,84,149,117,105,130,104,146,117,165,119],[99,116,112,144],[[92,122,84,148,65,185,-6,12,1052172],[109,118,127,143,142,178,26,19,3157291]],{"arms":[[135,88,8,17,136,78,143,72,205,72,205,114,129,114,129,91]]}]],
    ['roster51__granin_delta:oc-furry-archive', '4bb22315a9e5919fb543a3d3db5e2aadd8d534bcd49711f724a935b33d8491f1', [104,69,311,387],
      [17,15,11,[46,157,56,155,61,123,94,118,121,106,145,111],[85,120,103,143,113,148],[[88,128,80,154,61,182,-6,13.5,1710106],[104,125,135,128,137,168,32,13.5,2960432]],{"arms":[[146,80,8,20,147,70,154,53,205,53,205,100,141,100,141,83]]}]],
    ['roster51__ocelot_tts:oc-furry-archive', 'b343a43ad2282fafa022cd3c0346bb1bb026088a6c43d4ffc456dddea5a626e5', [66,59,342,392],
      [21,12,8,[52,170,76,172,94,128,111,97,147,90,166,100,183,103],[94,106,124,120,125,142],[[96,114,87,141,63,179,-17,16.5,1709587],[110,107,146,110,142,154,12,24.5,3683113]],{"arms":[[151,80,10,22,152,68,161,64,205,64,205,102,140,102,140,83]]}]],
    ['roster51__pain_delta:oc-furry-archive', 'f4b7f0a3e1349e9073d43a092b84c7ff754dfe6d2f054dcc6fbe3f9112a00971', [59,24,410,469],
      [16,15,11,[35,166,48,155,67,138,89,129,104,113,128,105,165,116,189,112],[91,114,109,151],[[93,131,88,149,55,163,-72,11.5,1578261],[110,126,130,147,141,180,3,18,2828328]],{"arms":[[151,91,9,13,152,80,160,72,205,72,205,116,142,116,142,94]]}]],
    ['roster51__paramedic_delta:oc-furry-archive', '69e3e215cf7d90e3e121e06f16f285f26086d6c0dbebe10ffb1396cf1dbf1b40', [61,3,375,479],
      [19,10,7,[58,180,72,140,84,134,101,141,119,138,138,130],[100,114,110,144],[[102,121,88,146,67,179,-11,15.5,2826266],[115,119,130,147,144,178,23,19.5,4338217]],{"arms":[[138,90,7,15,139,81,145,75,205,75,205,113,131,113,131,93]]}]],
    ['roster51__pliskin_mgs2:oc-furry-archive', 'fb8944e54802f4b78307ecc71a32852957208f09ba3d4532ffecd10c8d809eea', [57,7,393,497],
      [22,12,8,[43,162,69,137,83,126,90,102,126,100,148,121,179,122],[98,106,110,140],[[98,116,92,147,51,174,-42,16.5,1973274],[110,111,136,136,140,178,14,20.5,2960168]],{"arms":[[145,94,9,14,146,83,154,76,205,76,205,124,133,124,133,97]]}]],
    ['roster51__raikov_delta:oc-furry-archive', 'c36d0e0688341cb6d14c61a54905e34d60835131d94afd428b8080428ba481ed', [83,42,343,428],
      [19,12,8,[51,171,72,146,85,120,97,116,130,119,159,120,176,122],[97,114,113,143],[[96,125,88,150,66,182,-21,16.5,3024669],[111,119,132,140,146,178,26,21,5193261]],{"arms":[[141,93,9,16,142,82,150,76,205,76,205,120,132,120,132,96]]}]],
    ['roster51__zero_delta:oc-furry-archive', 'edc68c83d8941e8da9d7fe033da570db2596d304bd2661aefc9458465c894c90', [80,8,359,470],
      [20,12,8,[43,184,58,154,71,132,80,122,90,100,120,103,151,122,169,121],[91,108,105,139],[[88,116,80,148,64,182,-15,12.5,3420203],[102,111,123,143,140,177,28,21.5,4012592]],{"arms":[[138,89,9,17,139,78,147,74,205,74,205,122,131,122,131,92]]}]],
    ['archive__big_mama:oc-furry-archive', 'ef26dc5e4b760f67563ad8dcbe6f3b8e8ac02bcc428323b798b2969f458cc4b9', [49,4,398,503],
      [22,9,6,[52,167,78,138,100,150,110,109,123,87,149,116,170,115],[101,110,118,139],[[96,111,84,144,62,180,-20,13.5,2499359],[111,105,132,140,147,183,20,16.5,4340787]],{"arms":[[137,84,7,15,138,75,144,67,205,67,205,115,130,115,130,87]]}]],
    ['archive__chico_pw:oc-furry-archive', '36e110c7c073c450365ab694ec06fac8bf3fdc2838f9e1808ad8d330d2caa086', [25,6,432,501],
      [17,13,9,[48,183,70,149,85,136,93,118,119,121,138,123],[96,118,111,152],[[103,132,93,153,68,179,-23,13.5,3485219],[113,123,134,145,146,179,27,21,6246973]],{"arms":[[148,94,11,16,149,81,159,75,205,75,205,115,140,115,140,97]]}]],
    ['archive__dhorse:oc-furry-archive', 'ffaa14243584fe741b2370a4ae9141a1d5a55f83172520831cbbb17f4c55fc17', [84,54,316,419],
      [19,11,8,[61,180,74,136,90,110,91,99,128,99],[100,106,120,125,116,147],[[101,119,92,148,77,184,-1,13.5,3353636],[115,113,142,120,132,158,-26,15,3550500]],{"arms":[[139,78,7,22,140,69,146,56,205,56,205,94,133,94,133,81]]}]],
    ['archive__elisa:oc-furry-archive', '61d239133bb9e6eca35f689532ae684c741882d59b2a2c977a63871fadd66f6c', [85,10,310,487],
      [17,11,8,[53,179,69,151,89,145,119,154,131,97,139,121,161,124],[108,115,121,154],[[103,119,95,148,72,169,-67,14,3156767],[120,113,128,147,135,183,2,15,5261365]],{"arms":[[141,96,6,14,142,88,147,79,205,79,205,121,136,121,136,99]]}]],
    ['archive__laughing_beauty:oc-furry-archive', '217f5e298378dfb95c3ebaa1c80a00d72ca27ce460bb2483eafd7fb43e091aa7', [37,1,401,488],
      [23,9,6,[55,179,86,140,101,118,103,96,128,92,155,118,172,110],[107,100,117,132],[[109,106,94,143,78,179,-17,14.5,2828837],[118,105,137,133,151,182,15,16.5,4473147]],{"arms":[[145,86,6,18,146,78,151,71,205,71,205,116,138,116,138,89]]}]],
    ['archive__lucy_acid2:oc-furry-archive', '2333f0c96a77bf453f8119b31690f3e8136b905bc8affafd361e1a29072d2697', [76,1,343,495],
      [17,10,8,[51,177,72,146,99,155,125,142,154,148],[97,127,110,164],[[98,127,85,153,72,181,-18,16,7034694],[111,126,124,148,140,178,31,19.5,9993319]],{"arms":[[136,109,7,15,137,100,143,97,205,97,205,122,132,122,132,112]]}]],
    ['archive__miranda_survive:oc-furry-archive', '180518cd312c3248ee468d477fce17722036fe7893ff94d23b2659e3bbab9471', [31,19,456,474],
      [22,12,8,[31,171,40,162,47,154,69,130,80,114,83,100,119,105],[83,106,102,132],[[87,117,76,145,43,179,-23,16,3222832],[98,112,129,130,140,183,-4,14,4670022]],{"arms":[[145,63,7,14,142,50,163,41,181,28,205,28,205,78,136,78,136,62]]}]],
    ['archive__raging_beauty:oc-furry-archive', '0845ac6088a0300c2ef350c22577d469543b55f3efc53d0d7510b33a65b6db8a', [97,17,347,462],
      [24,9,7,[39,166,57,133,75,110,90,98,116,96,142,116,163,115],[94,101,106,133],[[93,105,85,138,47,176,-23,19.5,2236448],[105,102,123,135,140,180,19,20.5,3157807]],{"arms":[[129,91,6,16,130,83,135,77,205,77,205,119,120,119,120,94]]}]],
    ['archive__tretij:oc-furry-archive', '9d637a0acf28192bc69a62a114b94cc981457dbf2492ea71919c09b72cf228c9', [56,11,399,486],
      [21,12,8,[55,163,76,146,88,126,98,129,123,120,142,117],[102,121,112,145],[[95,120,86,147,55,178,-22,12.5,2499361],[107,120,129,143,145,180,26,21,4208694]],{"arms":[[139,96,10,14,140,84,149,77,205,77,205,122,130,122,130,99]]}]],
    ['archive__weasel_gb:oc-furry-archive', 'c68ffe6d055eab8464056b33f2d35dbbc656dd04ad5bb0ac4a05c7ec57962ebb', [70,10,379,490],
      [20,12,8,[38,168,51,146,73,136,87,119,87,102,121,105,136,120,162,122],[98,108,108,139],[[96,118,86,147,55,172,-61,13,3616813],[110,112,130,144,140,181,14,16.5,2827555]],{"arms":[[124,94,8,13,125,84,132,81,205,81,205,115,114,115,114,97]]}]],
    ['completion44__black_chamber_soldier_44:oc-furry-archive', '38b3b2116d6cbaa63883f0279c9f2f67175bb961b54487ced8fa0d3aa7649992', [115,47,288,430],
      [18,10,8,[49,176,69,141,77,115,102,112,127,107,151,105,173,102],[100,112,108,131,106,151],[[90,124,85,149,64,182,-12,16,3157036],[99,117,137,124,120,153,-35,7,2696741]]]],
    ['completion44__navy_seal_44:oc-furry-archive', '75459bc58ffd6be3121406ad41be21f56fb0980acd71e2b65a3f8c84a4a247fd', [43,7,407,474],
      [21,14,9,[44,150,64,139,79,120,80,99,123,98],[91,103,102,139],[[89,113,77,142,47,179,-17,16.5,2828581],[110,111,130,138,148,174,34,22.5,5985605]],{"arms":[[137,80,7,20,138,71,144,59,205,59,205,100,130,100,130,83]]}]],
    ['completion__gary_murray:oc-furry-archive', '74b5ef615aad82800448d44d1a4d8aff554fe3fc320a32e9f60236e069f407a6', [43,3,395,489],
      [21,11,8,[43,159,56,150,78,142,92,128,119,98,126,109,137,112,147,115,176,122],[97,106,120,130],[[96,119,83,147,52,176,-31,15.5,1841689],[108,111,132,132,145,182,0,15.5,2959912]],{"arms":[[140,90,9,16,141,79,149,73,205,73,205,128,137,128,137,93]]}]],
    ['completion__ocelot_mpo:oc-furry-archive', '5936b0ae844132899158b2c7f2bbdcc20b88bdd609269b2bf02a2c8a7ad9c8df', [90,62,329,402],
      [20,12,9,[41,159,64,148,77,135,78,116,81,160,87,160,84,120,96,105,123,101],[96,108,109,139],[[92,118,90,146,65,181,-5,15,1643795],[109,110,131,137,150,167,30,18.5,3024418]],{"arms":[[137,84,9,23,138,73,146,67,205,67,205,102,126,102,126,87]]}]],
    ['npc53__adam_prototype_mgs4:oc-furry-archive', '9b743f7c6dea3363ca4732cc25b4779f3a61cd8c1d9a819e194bc63fd6340cc9', [72,41,319,438],
      [21,11,8,[48,168,75,140,86,119,89,95,126,95],[99,103,113,128,109,157],[[96,114,92,144,66,180,-13,16,1710103],[110,107,137,118,125,165,17,19.5,2631205]],{"arms":[[139,80,8,20,140,70,147,62,205,62,205,100,130,100,130,83]]}]],
    ['npc53__escobar_acid2:oc-furry-archive', 'c0b43cb08e97d006d4d2ee2e7c30369b70f3562ecae0906794e2bfa9327374d1', [66,25,358,456],
      [19,13,9,[44,155,68,137,84,118,91,112,107,107,127,103,154,116,179,122],[90,109,108,138],[[93,118,77,142,58,176,-15,17,1315348],[107,111,122,138,141,178,24,19.5,2038559]],{"arms":[[147,90,10,14,148,78,157,70,205,70,205,116,137,116,137,93]]}]],
    ['npc53__roddy_louiz_acid2:oc-furry-archive', 'de52dcfae08202af5b85c3cf1c00c27fc1af3f163bae0cd4c0117e206651f86a', [39,19,366,460],
      [21,12,8,[58,181,75,170,89,131,93,111,100,102,132,107,156,124,181,124],[98,106,108,141],[[101,117,97,147,76,184,-11,11,3617585],[110,114,128,144,147,178,33,18,5920083]],{"arms":[[150,94,9,15,151,83,159,77,205,77,205,122,138,122,138,97]]}]],
    ['npc53__schmeiser_acid:oc-furry-archive', '0ffb4630ae4542016743123c71ab300106032297790d4a65fcaa55cac80fecd2', [60,32,365,456],
      [19,12,8,[46,175,55,163,82,159,99,128,113,108,138,117,161,126,178,120],[100,112,113,141],[[96,120,83,145,59,176,-17,16.5,1052430],[111,118,129,143,144,177,30,19,3946293]],{"arms":[[146,90,10,14,147,78,156,69,205,69,205,121,137,121,137,93]]}]],
    ['npc53__tatyana_mgs3:oc-furry-archive', 'f89bfebbc5acb632cb63afbc24c9f9f5c8af13e2f11d8053131f234169975376', [78,5,361,482],
      [20,9,7,[55,177,72,150,85,138,108,144,136,136,148,126],[99,114,113,147],[[97,117,84,147,66,179,-13,16.5,6245178],[112,114,129,144,145,183,15,14.5,7626057]],{"arms":[[133,86,6,16,134,78,139,73,205,73,205,107,127,107,127,89]]}]],
    ['pass19__tracker_survive:oc-furry-archive', '6c04c82a5a713e910e173e3b8d82b38029acfa503c8efb33a6725210c225fb1a', [55,21,393,460],
      [21,11,7,[39,172,55,147,76,129,81,104,118,101,142,123,172,136,194,134],[98,109,105,141],[[89,120,88,146,52,179,-23,15,1578262],[106,113,131,138,150,182,18,16,2564643]],{"arms":[[140,92,10,17,141,80,150,79,205,79,205,133,128,133,128,95]]}]],
    ['roster50__alice_acid:oc-furry-archive', 'f60f43906bb64f0990a032e4b7db65fc5193ab65eabe0dd33cb2a4e76f4ff445', [81,50,334,414],
      [19,10,7,[60,166,81,149,92,129,116,138,142,140,159,127],[105,116,120,145],[[109,122,96,149,74,178,-33,13.5,3223602],[122,118,136,147,144,181,23,17,4209984]]]],
    ['roster50__george_mgr:oc-furry-archive', '45cf8118a770868303c44d89cdb119de351760a1ee5472b7ef822be7aed6ec5a', [87,66,295,387],
      [17,13,9,[47,170,63,165,78,143,86,118,118,122],[94,122,104,149],[[97,133,87,154,62,179,-21,13.5,6904914],[110,129,128,149,144,182,30,15,10851203]],{"arms":[[142,99,9,18,143,88,151,82,205,82,205,114,131,114,131,102]]}]],
    ['roster50__meiling_gb:oc-furry-archive', '50b95f439ac15fd9f722b9463d251003fbcd87e8917b3afc7c5cb8662e3d809c', [55,10,380,475],
      [19,12,8,[48,176,69,168,84,123,87,106,125,101,146,123,170,122],[96,109,109,141],[[94,119,91,147,68,180,-13,15.5,3353379],[105,112,124,141,144,179,26,20.5,4603188]],{"arms":[[136,95,9,14,137,84,145,81,205,81,205,120,126,120,126,98]]}]],
    ['roster50__meiling_mgs4:oc-furry-archive', 'f19e5e9fb9fbedac8032cd24a255c75acb7ce187937772b4bd229e71fa34039c', [62,5,391,490],
      [22,10,7,[49,166,71,141,88,125,87,103,124,106,161,117],[94,108,105,138],[[96,115,79,143,56,179,-31,12.5,2367774],[107,110,124,140,146,182,25,16.5,3354411]],{"arms":[[132,89,8,19,133,79,140,71,205,71,205,112,123,112,123,92]]}]],
    ['roster50__naomi_mgs1:oc-furry-archive', '60f0b3ae0f120def39848d0a246b4c717d9941228694ebde1ffb9df931272f9b', [99,3,346,499],
      [21,8,6,[54,161,75,153,94,149,116,146,144,135],[99,118,106,151],[[94,118,79,149,55,180,-30,12,6968132],[107,117,123,143,140,182,18,16,7625289]],{"arms":[[129,88,5,17,130,81,134,73,205,73,205,113,122,113,122,91]]}]],
    ['roster50__naomi_mgs4:oc-furry-archive', 'b9c59372aeb5220ffb759d7c16008e300ca0c91b0071a17606af3c3a799a7d55', [73,7,331,494],
      [20,9,6,[52,161,78,132,95,141,112,145,141,139],[100,113,115,148],[[96,114,90,147,63,174,-52,10.5,4603451],[112,112,128,144,145,184,8,15,5392966]],{"arms":[[139,82,6,21,140,74,145,64,205,64,205,102,133,102,133,85]]}]],
    ['roster50__nastasha_mgs1:oc-furry-archive', '1dcc4a1fc54598ca440fbaaca1966241b0a15bbbbe6cf03247f36b63ba780341', [83,7,357,495],
      [20,10,7,[46,159,66,138,85,120,86,103,115,100,149,112],[94,106,102,134],[[94,117,84,142,58,176,-27,16,3550000],[105,109,118,138,141,182,16,17,4404281]],{"arms":[[129,84,6,19,130,76,135,69,205,69,205,111,121,111,121,87]]}]],
    ['roster50__takiyama_acid2:oc-furry-archive', '4f3eeaccadb0634ff4adef5f0379bd71527d4a2804ab0c0697b349d60ebb74d4', [64,4,354,478],
      [19,9,6,[52,188,63,149,87,154,102,119,117,108,137,108],[100,113,114,145],[[98,118,86,146,69,178,-33,15,4931381],[111,111,126,139,145,183,15,15,8087902]]]],
    ['roster51__sigint_delta:oc-furry-archive', '1c63ea651d1765533d5677e5b95427a156c5a06e21bf5860717e9fa168afc436', [43,21,407,474],
      [16,14,10,[47,183,63,176,73,133,81,121,113,133,124,105,142,110,175,125],[99,123,112,149],[[94,128,84,150,73,179,-12,15.5,2826010],[112,119,131,145,149,176,31,21.5,4666669]],{"arms":[[148,93,9,15,149,82,157,75,205,75,205,123,139,123,139,96]]}]],
    ['roster51__sokolov_delta:oc-furry-archive', 'a89d98b2017d314de119282a1e226acbd8b16bd123904625193b76f58f6898d2', [79,8,328,486],
      [19,11,8,[48,175,61,158,93,163,109,108,126,102,142,114,163,115],[97,114,107,146],[[93,122,82,149,61,181,-10,12.5,4995890],[107,114,127,143,135,180,24,18.5,5259571]],{"arms":[[136,90,8,15,137,80,144,74,205,74,205,114,130,114,130,93]]}]],
    ['archive__crying_beauty:oc-furry-archive', '96b4165dfa7f3d7588e400e80ffa41b6fb5227ea65eafaa80087abedea668661', [46,100,414,393],
      [28,14,10,[5,168,13,154,29,145,42,130,60,126,70,87,81,70,98,72,102,101,99,146,122,146,121,126,113,109,117,81,142,81,164,112,185,149,211,149],[97,96,104,127,91,169],[[86,87,72,134,13,183,-12,15,4407616],[110,96,149,124,130,171,-8,22,3749942]],{"arms":[[155,94,8,6,156,84,163,83,205,83,205,137,148,137,148,97]]}]],
    ['archive__dan_survive:oc-furry-archive', 'f462bb4893bf2a7b04fada10d498cd7a0c5d1787a8a5f24423716d8ae3be29b8', [109,6,328,483],
      [19,12,8,[40,165,61,138,80,133,83,103,118,103],[90,111,101,143],[[88,122,79,147,51,174,-34,16.5,1841690],[101,118,121,141,132,180,22,18,3025192]],{"arms":[[129,91,9,18,130,80,138,74,205,74,205,108,119,108,119,94]]}]],
    ['archive__dd_mgo3:oc-furry-archive', '847edc6700bcfad9d52f06ba76732b77ab7a5d0a3c321d3b63410c8ad8e613bc', [140,61,281,398],
      [19,12,9,[49,164,61,144,69,136,81,109,106,106,135,114,164,138,178,134],[98,108,101,131,99,147,93,166],[[89,123,79,148,60,181,-7,15.5,3748654],[104,119,130,128,110,162,4,15,3748651]]]],
    ['archive__fox_plus:oc-furry-archive', 'b1c249ff2f382d1dbe0623e41865cdf2cca35e4c22a7f3a9cc6569ee88bf1e0f', [99,35,318,417],
      [20,12,9,[48,165,71,142,83,126,92,103,123,105,152,116,170,113],[94,107,106,140],[[96,117,85,145,57,175,-32,16,2828063],[107,113,124,140,138,176,21,21.5,4472110]],{"arms":[[139,88,8,17,140,78,147,74,205,74,205,112,130,112,130,91]]}]],
    ['archive__genome_mgo1:oc-furry-archive', 'fc36a2b4a50b1a8166dbfec041e95abd7f5f2da9d5e299c8add7ee04d50293ea', [81,10,341,462],
      [19,12,9,[53,172,64,156,78,132,83,111,123,108,148,121,166,121],[95,111,104,144],[[94,122,85,147,62,180,-13,16.5,2237211],[108,118,128,142,142,178,31,19,4145457]],{"arms":[[135,98,9,15,136,87,144,80,205,80,205,123,127,123,127,101]]}]],
    ['archive__goodluck:oc-furry-archive', '7e01895d1d2845b37f508954ff1bf3da27018b962450c8eb3da6e7c8d6a95900', [64,8,388,493],
      [21,11,8,[43,170,69,143,80,114,99,118,114,101,134,99],[93,111,103,144],[[95,120,79,149,55,180,-12,15.5,2827040],[107,115,124,142,143,179,28,18,4273200]]]],
    ['archive__gray_fox_mg1:oc-furry-archive', 'ace8b02d515d82de582cea7385c08897cdc3a20aaca2fb70124dc991eea26dd3', [96,17,334,464],
      [21,12,8,[46,159,76,139,89,123,92,103,121,106,142,128,171,130],[97,109,110,142],[[100,117,96,144,57,171,-64,9,1906969],[108,112,124,139,137,180,13,17,3682608]],{"arms":[[132,98,9,14,133,87,141,82,205,82,205,123,125,123,125,101]]}]],
    ['archive__ishmael:oc-furry-archive', 'e394f5b585dac38f5dcfd5d396b8629b25ba864cb34c193dd1e8baa31fd9a877', [50,4,378,499],
      [19,10,7,[51,177,74,144,91,145,89,163,99,164,101,144,119,141,140,128],[100,114,112,150],[[94,123,84,150,66,182,-11,14,5654330],[112,122,127,151,139,183,15,15,6903878]],{"arms":[[139,90,7,11,140,81,146,78,205,78,205,129,128,129,128,93]]}]],
    ['archive__jennifer_sr:oc-furry-archive', '99ffac09f8f38a6134e96f65e977d925f3d43a3f3cd8a19836de13bd8acbfc13', [101,31,344,456],
      [21,12,8,[52,168,58,147,74,135,86,119,91,98,123,99,152,125,171,125],[97,104,106,136],[[99,116,84,144,57,178,-13,17,2694935],[109,108,125,137,141,178,21,19,5061681]],{"arms":[[135,90,8,14,136,80,143,74,205,74,205,122,125,122,125,93]]}]],
    ['archive__seth:oc-furry-archive', 'fbf97ec245c89fb024912707cbd40a8113768f7428ec7a41860cf3dd897ae01b', [66,6,393,490],
      [22,14,9,[42,167,63,134,82,114,88,95,126,100,154,126,179,128],[89,108,106,142],[[91,110,87,142,59,176,-23,16.5,1710361],[105,112,128,140,140,182,3,16.5,2630949]],{"arms":[[146,90,10,16,147,78,156,70,205,70,205,126,131,126,131,93]]}]],
    ['archive__social_agent:oc-furry-archive', 'a03a6e72564844c7352e39ccbd394c1cb19e1133d1f4101f572530374e1cc6ae', [68,13,383,484],
      [20,12,9,[38,168,65,144,86,132,90,107,128,108,156,125],[103,109,109,142],[[100,120,90,146,55,167,-67,12,3485996],[112,117,129,143,143,181,17,16.5,4078384]],{"arms":[[123,97,9,16,124,86,132,78,205,78,205,117,116,117,116,100]]}]],
    ['completion44__fox_trooper_mpo_44:oc-furry-archive', '8ce311f5545c84aa63b6b64b95c8d1e84810dd1eb19a1d814cfba1ab0592525f', [74,19,344,463],
      [18,12,9,[50,167,72,146,85,132,88,112,130,111,153,124,173,121],[99,115,108,148],[[98,127,91,153,67,178,-17,16,2499873],[109,121,129,142,142,176,32,20.5,4078641]],{"arms":[[143,96,10,13,144,84,153,77,205,77,205,122,132,122,132,99]]}]],
    ['completion44__genome_soldier_44:oc-furry-archive', 'ff64d8c164bb06d8eaefce65f7979040426e693ded6841515ae55da90a144a8b', [122,59,293,402],
      [19,13,9,[43,165,54,144,71,124,96,120,116,104,149,105],[92,117,102,131,103,150],[[87,124,74,151,53,181,-12,15.5,5395793],[104,117,129,123,127,163,22,14.5,5263952]]]],
    ['completion44__gurlukovich_merc_44:oc-furry-archive', '8b3db4ee2d6d3a75a494c7a4385cd07962c3c4eed9c17d5bbbe6a02e7dd6246f', [82,6,354,496],
      [20,11,8,[40,158,54,141,75,119,81,110,115,109,124,109,163,126,171,123],[94,113,103,145],[[89,119,82,145,50,177,-35,12.5,2960171],[105,119,122,145,138,180,19,17,4342080]]]],
    ['completion44__xof_trooper_44:oc-furry-archive', '326202310ecaa2b8962b687d024244ebf18ef86579fb6eccba7ff91734701223', [78,7,350,461],
      [19,14,9,[39,166,62,136,77,124,85,115,115,116,138,110],[98,115,102,143],[[92,126,78,149,53,179,-31,14,4801858],[108,121,130,146,141,178,31,19.5,7300963]],{"arms":[[135,96,8,17,136,86,143,78,205,78,205,112,130,112,130,99]]}]],
    ['completion__dalton_acid2:oc-furry-archive', 'dd3918c563da08593ba971183f2d4a3bd0ea0500d295a68800b2d574c90bb29b', [101,18,315,463],
      [19,10,7,[49,169,57,149,81,164,112,102,134,99],[98,108,111,139],[[96,119,81,147,69,178,-17,18,2695196],[110,117,126,143,139,180,34,14.5,6047033]]]],
    ['completion__sophie_ndram:oc-furry-archive', '2a19aafed03b70601697c0eaa056e1b66fa42c7d73edafa70ecee2207131fca4', [93,1,350,507],
      [22,10,7,[48,160,60,136,68,112,78,113,66,134,75,137,85,112,94,99,118,100,149,112],[94,105,106,136],[[97,111,85,141,53,174,-37,14.5,2958635],[105,109,118,139,137,180,21,17,3615795]],{"arms":[[131,88,7,19,132,79,138,71,205,71,205,111,120,111,120,91]]}]],
    ['npc53__adam_mgs3:oc-furry-archive', 'cd0bf2d87ac4c0a62facd95565c82fdb2a1cee7986a4d0d8ed24bf0783202dec', [84,61,318,416],
      [19,12,9,[49,173,70,141,81,128,91,98,133,96],[99,109,110,125,110,139],[[95,114,87,144,66,183,-11,12.5,1381137],[107,110,131,114,142,154,29,22,2893861]],{"arms":[[138,80,9,23,139,69,147,54,205,54,205,100,130,100,130,83]]}]],
    ['npc53__enrique_survive:oc-furry-archive', '9109da7f2e602f4f8200ead7e647a9312b1a4057c91f6da1ff095aeec38b85d9', [103,0,364,501],
      [22,11,8,[46,159,63,139,77,125,82,100,115,101],[86,104,96,135],[[89,113,69,143,47,176,-23,16.5,2828063],[99,109,118,140,136,179,23,19,4472366]],{"arms":[[125,88,7,20,126,79,132,72,205,72,205,106,114,106,114,91]]}]],
    ['npc53__glaz_gz:oc-furry-archive', '1871ea72f87026312bd3aa4f7e3332cef7bdd2053d424c4e38b9116f19a6cf96', [114,27,313,462],
      [19,11,8,[47,166,62,147,72,127,79,116,117,115,139,129,162,139],[83,116,98,145],[[86,122,73,149,50,176,-35,13,3025694],[96,120,117,146,133,182,24,16,4209705]]]],
    ['npc53__hans_davis_acid:oc-furry-archive', 'de272ec09069db6999146ff36a01f7f4b3311ed265499ec42d393b188d9fdba4', [95,47,306,410],
      [18,11,8,[53,177,74,151,87,125,105,120,121,104,143,121,169,122],[97,114,108,142],[[95,124,85,149,69,181,-10,14,2038812],[110,116,124,142,138,179,30,18,2499621]],{"arms":[[143,96,9,17,144,85,152,76,205,76,205,121,134,121,134,99]]}]],
    ['npc53__jeff_jones_acid:oc-furry-archive', 'd33b2751ecd99ab56bbec0407bc2b6e0dec0e183c6c3205a9bd4809b622544f9', [75,45,342,414],
      [17,14,10,[44,177,61,166,88,168,120,111,127,110,146,120,176,129],[105,118,115,149],[[96,127,83,152,67,181,-10,15,3155746],[117,122,131,146,139,179,33,18.5,4208692]],{"arms":[[153,94,10,13,154,82,163,75,205,75,205,124,142,124,142,97]]}]],
    ['npc53__joseph_gruen_survive:oc-furry-archive', 'a0f9196bc82a3728bdb0ebae9366f127a0e46a157135e8896eb17e94f5ac71cb', [95,10,355,489],
      [20,11,7,[49,174,61,143,75,119,118,109,138,109],[90,113,102,143],[[87,122,76,147,44,175,-44,14,1907226],[102,118,125,145,134,184,19,11.5,3223086]],{"arms":[[126,82,8,21,127,72,134,62,205,62,205,98,117,98,117,85]]}]],
    ['npc53__kaz_gz:oc-furry-archive', '5c1a2a4aea54cb8a2a90b5848c3dc5cf73bc1cdccbc318dd3ff5f983c50bc5f7', [95,0,326,477],
      [19,12,8,[48,176,70,139,82,121,93,111,122,110,153,126,171,119],[94,113,104,143],[[95,119,82,149,67,180,-13,17.5,4799015],[104,117,122,143,141,179,32,18,7429442]],{"arms":[[133,91,8,15,134,81,141,75,205,75,205,126,121,126,121,94]]}]],
    ['npc53__minette_acid:oc-furry-archive', 'fd86cd42a10261aa1a32e2de2cba3385cb56e20c3f5971c247a528185207637d', [91,16,342,450],
      [18,9,7,[60,171,74,157,93,170,128,172,148,161,164,160],[101,121,110,174],[[94,123,82,151,64,180,-30,14.5,5844803],[113,115,131,149,143,180,29,18,5844803]]]],
    ['npc53__paz_gz:oc-furry-archive', 'de7a1dde45180b0aa7a14523261a6ecbe7a3e9925b8a1092608d20f655b7928b', [62,7,351,487],
      [19,10,7,[47,166,75,140,91,120,102,111,126,116],[96,112,108,143],[[98,118,88,146,62,174,-52,16.5,4273704],[112,116,127,141,140,183,19,15.5,6180924]],{"arms":[[134,90,6,18,135,82,140,76,205,76,205,113,126,113,126,93]]}]],
    ['npc53__raiden_mpo_plus:oc-furry-archive', 'ff3e8d4ba29e25b13aab5f5e6f9c60ca2e347477361afce5fc072507d7268d65', [76,17,345,443],
      [20,12,9,[53,172,62,145,77,126,84,124,98,128,170,173,180,175,100,120,98,104,121,107,139,126,154,126],[99,110,108,139],[[92,116,89,146,61,174,-26,19,2697514],[110,112,127,136,131,180,-9,15.5,5263954]],{"arms":[[131,99,7,12,132,90,138,85,205,85,205,122,122,122,122,102]]}]],
    ['npc53__shabani_tpp:oc-furry-archive', 'e7bd10a27f410b1ac07f476a44f449aa95b5a17dab3c55ddd1961ad98989a93a', [90,15,334,479],
      [15,10,8,[43,163,65,144,81,137,107,156,131,143,148,143],[100,132,108,163],[[96,138,88,158,61,174,-65,14.5,3222826],[114,131,127,154,135,183,9,16,7558459]],{"arms":[[137,106,7,12,138,97,144,89,205,89,205,132,129,132,129,109]]}]],
    ['npc53__victoria_reed_mobile:oc-furry-archive', '6b6e8ef5decee9158e35f247b548124589d53f524cbdb2beb7b79f09b83702be', [68,13,361,481],
      [22,10,7,[43,174,61,138,89,121,93,101,125,99,147,117,168,116],[101,104,113,139],[[100,110,98,140,58,166,-69,15,2433826],[113,106,129,139,144,183,-5,13.5,3879729]],{"arms":[[139,91,6,14,140,83,145,75,205,75,205,117,131,117,131,94]]}]],
    ['npc53__viggo_hach_acid:oc-furry-archive', 'a6f16b57e992fbc87d3f854ff36f258e65988eb18494fd7f27ce9b2fc195ebfa', [66,4,371,481],
      [17,12,8,[47,162,65,134,84,122,95,125,120,108,138,112,166,122],[98,118,108,142],[[99,126,90,147,61,172,-57,9.5,2170655],[109,118,128,144,140,184,18,15.5,3683123]],{"arms":[[148,97,9,15,149,86,157,77,205,77,205,120,138,120,138,100]]}]],
    ['npc53__zero_mpo:oc-furry-archive', '3231fccbf163d2d523abedfaa6b05c97108273c0b7721f7409bcdc6d50551a08', [87,6,347,486],
      [21,10,7,[44,168,69,132,91,118,93,101,123,105,145,121,165,118],[99,106,108,140],[[96,114,90,146,57,173,-53,11.5,2433568],[109,109,124,141,140,183,21,13,4012342]],{"arms":[[137,96,8,17,138,86,145,80,205,80,205,122,128,122,128,99]]}]],
    ['pass19__wanderer_survive:oc-furry-archive', '3aef959ff3e8511ebd9b97cac936e190c79f42bbd427769bda9497df70d542fd', [109,7,355,489],
      [21,11,8,[43,153,60,150,80,122,82,101,117,101,139,117,166,124],[90,110,99,142],[[91,122,82,148,42,178,-13,15,2038554],[104,112,118,139,136,179,16,20,3617072]],{"arms":[[130,91,8,16,131,81,138,74,205,74,205,120,117,120,117,94]]}]],
    ['roster50__campbell_mgs1:oc-furry-archive', '04b8eee4b14ae90f1ae511dbcb78e366647c380f10f8955a82d96ad442531749', [106,16,319,480],
      [20,10,7,[54,168,71,142,84,123,85,109,117,109,142,122,168,125],[92,111,101,142],[[92,120,85,146,61,180,-17,12.5,2697521],[104,113,121,143,137,180,27,16,4736856]],{"arms":[[137,95,8,15,138,85,145,78,205,78,205,122,130,122,130,98]]}]],
    ['roster50__campbell_mgs4:oc-furry-archive', 'd9b7926ff2e4210bfc5ccbd5b5ca4f9d56d1ecd7bdd3dba2b99e89307e5b1923', [97,3,312,481],
      [19,11,8,[48,166,71,147,83,126,82,113,119,112,143,115],[93,111,101,143],[[95,122,88,149,61,176,-37,14,3549729],[105,116,119,144,130,183,16,16,5850680]],{"reach":[63,85.5],"cane":[152,102,158,196,3.3,108,179],"shaft":[152,179,158,180,161,184,160,189,154,193,154,207,171,209,160,105]}]],
    ['roster50__courtney_mgr:oc-furry-archive', 'cc3600369ae42d2e02a683847c374e60932db0c7489aaf659f5adcdda7701659', [112,16,308,463],
      [19,8,6,[59,182,75,156,87,139,108,146,117,146,122,138,142,144],[105,115,115,145],[[99,118,92,147,74,178,-29,16.5,8349262],[113,118,123,149,137,182,24,16.5,12557948]]]],
    ['roster50__emma_mgs2:oc-furry-archive', 'f33f88a229e052981fe628657c536cd15cef4d0acaafc0573448c5ad25713ffb', [49,8,373,489],
      [19,11,8,[42,173,62,148,79,141,104,151,127,136,150,136],[97,123,111,146],[[95,129,75,153,56,181,-21,16,5783093],[111,123,130,147,145,179,28,18,6966593]],{"arms":[[136,89,6,22,137,81,142,72,205,72,205,106,127,106,127,92]]}]],
    ['roster50__harks_gb:oc-furry-archive', '15b8a7557a7cf36aa4493038d883946c3f1b0e5809118c9dd8f62283956e3f74', [122,30,274,450],
      [20,10,7,[54,173,71,145,84,130,83,105,117,102,139,123,167,120],[92,106,103,140],[[92,116,84,144,63,181,-12,14,2696483],[107,110,117,136,135,180,25,15.5,4669758]],{"arms":[[127,94,6,14,128,86,133,77,205,77,205,126,120,126,120,97]]}]],
    ['roster50__huey_mgsv:oc-furry-archive', '41d97f97c20ef8f7daca59757a08bfc0a62d54a91c2f5c5e6c1e1f706ef6676c', [80,78,357,385],
      [21,12,9,[30,189,44,163,61,141,84,128,81,110,115,99,134,99,149,112],[99,102,100,148,82,176],[[94,118,93,150,58,174,-28,12.5,1973017],[107,110,113,135,101,181,-2,15.5,4275512]],{"reach":[90.5,117],"cane":[182,96,174,196,6,101],"shaft":[165,205,194,207,195,104]}]],
    ['roster50__kasler_mg2:oc-furry-archive', 'd68efff8a40fb6c7b5a9c4bf1188ec40d25ab4296fa46dd91c410d7e4aa1936d', [100,27,323,448],
      [19,13,9,[51,166,65,144,82,130,85,114,126,114,151,121,165,122],[88,116,102,143],[[93,121,84,147,60,180,-13,14,2104348],[104,119,126,143,143,178,29,17,3682608]],{"arms":[[138,95,8,16,139,85,146,76,205,76,205,121,127,121,127,98]]}]],
    ['roster50__marv_mg2:oc-furry-archive', 'a90ef863c3b20a3b0ed3f8b46811e897f4c50b56e253f4905a27466d7aaa691c', [86,42,326,444],
      [18,12,8,[48,160,66,148,85,155,108,103,128,111,151,126,174,124],[98,114,105,148],[[92,125,82,151,59,176,-23,11.5,2170652],[108,118,124,146,134,179,31,18.5,4208693]],{"arms":[[141,97,9,14,142,86,150,77,205,77,205,122,129,122,129,100]]}]],
    ['roster50__paramedic_mgs3:oc-furry-archive', '9c3f71818fb890c4396de84525e6856e8d2660902dd0cb126a5b63597cf90c53', [73,2,373,506],
      [21,9,6,[43,165,62,148,84,124,103,129,126,121,147,115],[91,112,103,133],[[91,113,80,143,57,178,-23,15,2827553],[104,111,121,139,140,181,19,17.5,3156261]],{"arms":[[132,87,7,19,133,78,139,71,205,71,205,114,123,114,123,90]]}]],
    ['roster50__rose_mgs2:oc-furry-archive', '334b891badf581441d4cdc4fbfaf5810f1dd94a7f6a0abc41a1cbeb30c9fd858', [93,5,349,490],
      [24,9,6,[49,166,75,143,85,133,94,96,122,102,149,113,165,115],[97,101,108,132],[[99,103,89,138,58,173,-53,18.5,9005396],[108,104,127,137,140,180,-9,15.5,12097662]],{"arms":[[136,81,6,17,137,73,142,67,205,67,205,110,128,110,128,84]]}]],
    ['roster50__rose_mgs4:oc-furry-archive', 'ae0a33b1f93d6dcc6e98b0564bf97709430df309999161c17204f10824da8224', [122,8,288,495],
      [23,11,6,[46,166,67,136,85,111,87,89,117,89],[96,97,109,137],[[97,108,90,138,55,174,-54,9,2827556],[108,102,116,134,128,185,7,13,4077622]],{"arms":[[121,76,5,20,122,69,126,62,205,62,205,96,117,96,117,79]]}]],
    ['roster50__schneider_mg1:oc-furry-archive', 'f5bd2d2cbabf12ee7b01d2856678cff2b68e4aac90de76c0f416206b1abfb24f', [86,6,345,468],
      [19,11,9,[50,164,54,153,70,149,89,128,96,106,127,102,144,120,167,124],[100,109,111,140],[[99,120,92,147,61,168,-69,14.5,2827552],[113,113,129,142,138,180,8,19,4668466]],{"arms":[[136,92,8,17,137,82,144,76,205,76,205,118,128,118,128,95]]}]],
    ['roster51__general_gb:oc-furry-archive', 'add12542a2a76820b5d03b1736dc9dcdcfe85d755f3834b11b92acf0c8661cd9', [63,8,355,480],
      [18,14,9,[37,154,52,137,69,132,81,110,126,109,154,122,174,119],[88,114,101,144],[[92,126,78,149,52,172,-64,13.5,2499867],[106,120,120,143,129,181,18,16.5,4933170]],{"arms":[[139,93,10,18,140,81,149,78,205,78,205,118,126,118,126,96]]}]],
    ['roster51__grayfox_tts:oc-furry-archive', '2dfb9390b5d42a09ebc89449b235cef4a99f860a9bd28de1deeda4c6a95054eb', [84,52,339,420],
      [22,10,8,[45,183,57,143,78,115,93,118,130,140,151,145,116,126,82,109,87,101,105,99,112,94,127,92,171,106],[106,101,110,121,106,149],[[96,113,88,143,62,181,-11,16.5,3355184],[112,107,148,113,125,145,-39,13.5,2829099]],{"arms":[[140,82,7,15,141,73,147,68,205,68,205,101,131,101,131,85]]}]],
    ['roster51__guy_savage_delta:oc-furry-archive', '9467da7835e9728117bd072eb80f126ef104538b104037026abd2669fb0c0997', [85,53,348,413],
      [20,10,7,[48,171,65,119,45,172,76,147,111,122,127,119,143,112,177,155,190,151],[101,116,107,150],[[99,118,88,145,68,180,-12,17,1184017],[112,116,125,141,136,180,21,16.5,2894378]],{"arms":[[137,96,8,9,138,86,145,78,205,78,205,153,132,153,132,99]]}]],
    ['roster51__johnny_tts:oc-furry-archive', 'ea2728b0713e5ddc0a8eab31bcf2926f00ff42b11cecd33e7e8fe3f62e9dfefe', [85,10,321,489],
      [18,11,8,[48,168,75,140,81,113,118,110,139,110,168,115],[96,111,105,145],[[94,122,89,148,61,171,-54,13.5,2696478],[108,119,128,140,134,181,22,16,4210222]]]],
    ['roster51__liquid_tts:oc-furry-archive', '7d94b4f00c3b49740ce3c40dd9c26dc6bbabdf36dae451c9bb05576128226201', [83,62,333,407],
      [21,13,9,[54,176,69,162,89,125,105,99,137,92],[98,106,117,126,122,152],[[98,115,89,148,66,181,-14,16,2563866],[110,107,143,110,142,154,20,24.5,4601389]],{"arms":[[147,80,10,18,148,68,157,48,205,48,205,94,137,94,137,83]]}]],
    ['roster51__mantis_tts:oc-furry-archive', '02183ce12df6e56f1cf03e8f6959d9814983a110de37dd6f6482a1a5376e4f73', [54,6,346,497],
      [20,10,8,[58,164,83,136,88,111,100,101,122,99],[107,105,111,136],[[99,121,89,149,62,179,-12,19,2170399],[114,108,146,130,127,160,-39,14,2039069]],{"arms":[[139,85,7,16,140,76,146,65,205,65,205,97,130,97,130,88]]}]],
    ['archive__elisa:official--elisa-playable-trousers', 'ce15d89d81b06d97d70967e02971bf680ab66c8652697229dd53f7272743e170', [129,7,273,495],
      [24,9,6,[71,116,80,96,123,99,142,113],[91,103,97,136],[[91,101,83,137,59,178,-22,17,6639412],[103,100,111,137,130,180,25,16,7757118]],{"arms":[[81,74,5,-23,69,69,87,76,79,123,47,121],[119,77,6,14,124,67,166,75,166,120,115,95]]}]],
    ['archive__crying_beauty:oc-tuxedo-archive', 'b4da6902198e45d1acc60164d01c2aa5a95b04289feeb6ff3ed0eb48389f6ef2', [123,12,298,485],
      [24,9,6,[69,119,78,95,114,94,136,116],[90,101,100,131],[[90,102,82,136,55,179,-30,14.5,2367776],[96,102,111,134,130,183,15,14.5,3025707]],{"arms":[[73,84,5,-19,61,80,79,83,77,120,47,121],[118,80,6,13,123,71,152,76,156,112,121,114,111,86]]}]],
    ['archive__elisa:oc-tuxedo-archive', '4d01a0e6b3ca2c46281ee2a8a20f74a022e37886cebc1668351567c24d43e793', [118,6,279,487],
      [21,9,6,[70,123,75,100,102,108,121,96,139,111,159,113],[97,103,101,134],[[92,109,88,139,57,170,-57,12,2762266],[102,109,112,138,127,185,2,13,4275243]],{"arms":[[79,75,6,-16,63,71,87,76,73,124,45,124],[123,77,6,19,126,68,161,73,166,119,117,96]]}]],
    ['archive__jennifer_sr:oc-survive-archive', 'a34a7b0ca60178decc0c93fb489f44c63bc88051fe9952d3105383379f081d85', [161,42,202,432],
      [22,11,8,[69,119,85,109,112,92,126,92,130,101,141,102,143,104],[101,103,109,119,103,136,94,158],[[98,110,88,148,71,181,-13,14.5,3286813],[103,104,136,114,111,153,-28,10.5,3615520]],{"arms":[[80,80,6,-11,70,76,89,81,84,113,62,115,68,96]]}]],
    ['archive__jennifer_sr:oc-tuxedo-archive', 'dcec378d6940499db18e65a43366e2a5e297b87851af7e63f40bdf05d38a79c9', [130,20,289,460],
      [21,10,7,[70,127,79,103,116,103,132,115,148,116],[91,103,99,134],[[89,107,77,137,52,178,-20,15.5,1906964],[98,107,114,133,129,173,28,25,3485224]],{"arms":[[73,82,7,-22,55,74,82,84,74,125,46,126],[124,86,6,17,130,74,169,78,165,118,117,96]]}]],
    ['archive__raging_beauty:oc-survive-archive', '32a7db934ba5ae1d6af86118c053cc064b6dad824a796e6f4ca80923dca09312', [99,12,356,478],
      [25,9,7,[61,124,76,101,118,99,133,106],[87,103,99,139],[[84,106,75,140,41,180,-30,15,3354410],[100,105,127,135,143,182,24,16,3288619]],{"arms":[[98,83,7,11,101,73,135,89,151,87,155,108,103,104,94,91]]}]],
    ['archive__raging_beauty:oc-tuxedo-archive', '8710c45ce9062bd848c4dd6b725e3cd4224730215db7ed2fed93fb000d622905', [106,16,336,472],
      [25,9,6,[71,122,73,100,111,100,132,107,146,107],[90,100,98,132],[[91,103,76,136,47,177,-37,15.5,1776153],[98,103,117,138,136,182,23,17,2170655]],{"arms":[[73,78,6,-24,67,72,80,80,72,119,42,119],[122,79,6,20,130,70,163,75,164,112,113,92]]}]],
    ['completion__eva_mpo:oc-tuxedo-archive', '892ba1f6083469f5f2127e3cc1275c16ca597be5618ac6be91b36af9324274c1', [123,16,287,467],
      [23,9,6,[55,144,73,104,78,98,118,100,141,113,158,111],[93,103,99,132],[[90,104,83,136,51,174,-49,11,5389606],[102,104,118,137,130,183,22,15,8741694]],{"arms":[[71,78,6,-13,60,74,78,80,70,146,40,146],[125,82,7,16,132,72,161,73,163,114,116,96]]}]],
    ['completion__sophie_ndram:oc-survive-archive', '5b00ca2cb087dc18a1d646782e80170eff1e5d183a31e473ea84c41d3e8adfbf', [115,23,308,464],
      [24,10,7,[58,137,71,123,75,113,86,108,78,130,85,134,94,108,118,98,148,107],[94,107,100,134],[[90,111,80,140,47,180,-27,9,3090215],[104,104,123,134,134,180,19,16.5,4470837]],{"arms":[[137,83,7,16,142,74,172,79,173,116,120,94]]}]],
    ['completion__sophie_ndram:oc-tuxedo-archive', 'dd826405fd06996d4f1663a4cef2684e4cbf9d1d1829f2ee2520b3e46f16984d', [116,10,318,488],
      [22,9,6,[65,139,78,108,99,106,117,96,138,116,152,114],[93,103,99,135],[[90,112,82,139,48,178,-36,10,2038555],[104,108,115,137,129,182,19,15.5,2827815]],{"arms":[[137,79,6,18,143,68,166,74,164,119,119,96]]}]],
    ['npc53__chloe_dubois_survive:oc-tuxedo-archive', '6a46e679df257eb610caf6a97471259c52ec26d0fb8e9bbec68f10b496ccdaff', [85,9,355,489],
      [23,9,6,[69,119,77,98,118,101],[92,104,101,138],[[88,105,76,137,44,171,-57,14,1841432],[103,105,118,136,141,182,25,15.5,2696484]],{"arms":[[72,78,6,-25,62,70,79,80,73,121,41,122],[121,73,6,23,125,65,168,65,171,106,120,99]]}]],
    ['roster50__alice_acid:oc-survive-archive', '545f2651abbcd1df974958d92dcb650448a28e69aecc1ff7c9e3744ed93eeda9', [119,36,244,444],
      [16,11,8,[72,148,87,132,99,125,117,118,140,103,157,113],[113,115,115,132,107,145,104,154,114,173,132,182],[[102,125,96,151,92,179,0,18.5,2960170],[114,117,141,121,115,153,-33,10,2499620]]]],
    ['roster50__alice_acid:oc-tuxedo-archive', '36cba0cd068e2591b84ed7d5ee06a862d06fb720fbbde10580843cd23266165b', [81,67,341,418],
      [21,10,7,[54,156,74,143,87,126,97,108,124,110,132,120,147,123,156,108],[102,111,112,144],[[100,119,89,148,60,178,-29,13,1512985],[113,115,128,141,146,181,28,16,2828843]],{"arms":[[74,96,6,-14,59,96,81,101,81,115,49,117]]}]],
    ['roster50__ellen_mg1:oc-tuxedo-archive', '38d6fbf3ff7d35e4d1c5f20c8d0071011278efae334b242ed5257800054943f3', [146,29,262,460],
      [22,10,7,[71,121,76,100,113,100,136,112,158,116],[90,104,98,133],[[90,107,78,139,58,183,-12,12,1907226],[102,106,113,139,126,180,28,17.5,3025449]],{"arms":[[72,93,5,-15,59,88,80,94,72,120,49,120],[121,85,6,18,128,77,156,82,157,117,112,97]]}]],
    ['roster50__naomi_mgs1:oc-survive-archive', 'da2c358cee20716ab70ffaf061e67cdb21df95c4039fa4c30ed8d73669af209f', [109,11,326,487],
      [23,8,6,[54,150,66,138,88,146,117,141,134,137],[93,108,106,151],[[90,112,74,149,46,181,-32,11.5,4273711],[104,110,120,144,135,183,19,15,5718840]],{"arms":[[126,79,5,17,130,69,163,75,162,122,115,94]]}]],
    ['roster51__eva_delta:oc-tuxedo-archive', '548a9c4a712eb88a7ccd332388c2ddb780b3fe02363610fc079303195336eeaf', [140,40,250,433],
      [24,10,7,[63,119,76,100,94,99,113,86,138,86],[92,101,105,122,105,149],[[88,104,77,142,55,183,-11,12.5,2762277],[99,100,134,100,122,149,-4,12,2828069]],{"arms":[[67,72,6,-19,48,61,74,75,75,117,44,117],[125,72,6,22,124,59,161,48,164,94,119,83]]}]],
    ['archive__big_mama:oc-survive-archive', '89253af65dc90140887a81a48000a91d5bd76da355c5e919bcaf4b0df6fede5b', [95,5,331,500],
      [22,11,8,[53,151,65,139,75,151,88,146,98,133,110,108,121,101],[98,106,109,137],[[96,114,83,145,56,179,-19,15,2893855],[106,111,122,137,138,180,22,16,4471857]],{"arms":[[64,92,7,-14,48,86,73,91,69,115,45,118],[128,72,8,16,132,58,169,68,173,110,117,95]]}]],
    ['archive__raiden_rising_proto:oc-tuxedo-archive', '90e08406e8fe7de9a080fb8d2e6bab17d43d72c1bccd741c560fc061d22326d6', [99,4,307,493],
      [22,9,6,[45,159,56,143,80,136,101,111,109,96,128,100,147,120],[100,109,106,139],[[90,111,88,141,59,178,-22,16,2039325],[106,109,119,137,130,182,9,16,3618098]],{"arms":[[131,93,6,12,141,88,159,99,158,120,127,119,123,99]]}]],
    ['npc53__escobar_acid2:oc-survive-archive', 'c524aae639adc18dfbe4965b09f251a6e676a36564cd701406ac05e47d6b45a4', [141,59,247,414],
      [19,12,9,[53,159,61,136,83,137,100,104,118,92,144,97,155,111,165,114],[101,107,112,127,103,151],[[93,120,83,151,72,182,-12,13.5,2432795],[107,109,133,116,118,155,2,17,3222308]],{"arms":[[143,88,7,10,151,80,165,82,164,119,143,116,138,92]]}]],
    ['roster50__strangelove_pw:oc-survive-archive', 'b01cab79ea4fa372ebeba403622a82bbc5dd12df088ca72a906e401b3d66c303', [96,10,304,491],
      [22,10,6,[39,161,59,159,88,162,106,113,113,120,124,152,134,151,122,106,137,110,155,108],[97,114,104,145],[[89,114,76,148,54,184,-11,12.5,3549736],[104,111,118,144,130,183,22,14,3024677]],{"arms":[[65,85,8,-16,52,78,71,86,57,124,35,124],[119,82,7,15,125,71,160,72,162,113,113,95]]}]],
    ['roster50__sunny_mgs4:oc-survive-archive', 'ce8ba8601971672e50b3f7cfc9d5a027de307cd18aef23c7735f9715e6d6867c', [118,12,313,490],
      [16,12,9,[48,155,74,138,94,110,93,136,129,131,142,131],[97,115,102,145],[[95,132,83,149,52,177,-41,13,2894635],[108,127,121,147,135,177,37,19.5,4603962]],{"arms":[[137,90,8,18,143,79,170,82,171,126,127,108]]}]],
    ['roster50__takiyama_acid2:oc-survive-archive', '2a0c28893a19d67c838b66c87412aade5770e0b58418ac82a15410dc998dd050', [111,18,286,462],
      [22,9,6,[42,157,66,148,71,158,94,105,112,101,141,113],[96,108,106,137],[[91,112,80,145,55,178,-28,13.5,5326656],[104,109,115,133,132,183,7,15,5457467]],{"arms":[[129,83,6,17,135,75,167,78,166,112,121,97]]}]],
    ['roster51__wolf_tts:oc-survive-archive', '2b9d0465ea7327f868f2041b60652e84e172e04b3b98e2270d3c2833a69bc545', [114,19,322,457],
      [21,11,8,[47,146,53,131,79,133,101,93,129,98,167,111,175,109],[93,107,101,139],[[88,119,79,143,48,180,-30,13,2762532],[100,113,119,131,133,178,23,18,4209718]]]],
    ['roster51__wolf_tts:oc-tuxedo-archive', '830d547ff7b5646c7651b8cef6292a76ff40cea622878f5ec41fcb4394d94940', [97,20,340,473],
      [21,10,7,[43,149,57,133,79,122,97,94,114,91,139,99,174,111,178,108],[90,106,98,134],[[86,116,80,138,42,173,-53,11,1973020],[98,109,112,136,125,183,-3,14,2630948]]]]
  ].map(([id,sha,rect,rig])=>[id,{sha,rect,rig}]));
  const strideBounds = new WeakMap();
  function strideProfile(fighter,frame) {
    if(!fighter||!frame?.sha256)return null;
    // The duel omits the costume property on an original fighter.
    const key=fighter.uid+':'+(fighter.costume??'original');
    let profile=strides.get(key)||root.CQC_APPUIS?.get(key);
    // Opposite sheets carry asymmetric armour and have their own hinges.
    if(profile?.opposite&&frame.sha256===profile.opposite.sha)profile=profile.opposite;
    if (!profile || profile.sha!==frame?.sha256 || frame?.rect?.length!==4 ||
        !profile.rect.every((n,i)=>n===frame.rect[i])) return null;
    return profile.rig;
  }
  function hasStride(fighter,frame) { return !!strideProfile(fighter,frame); }
  let lastMotionProfile, motionAllowed=true;
  function walkEnabled() {
    if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
    try {
      // A command may query the same accessibility setting during
      // selection and articulation. Observe changes on the very next pose.
      const profile=root.localStorage?.getItem('cqc-v044-profile')||'{}';
      if(profile!==lastMotionProfile){
        const settings=JSON.parse(profile).settings;
        motionAllowed=settings?.motion!==false&&!settings?.reducedMotion;
        lastMotionProfile=profile;
      }
      return motionAllowed;
    } catch {return true;}
  }

  function rollFoot(points, phase) {
    // At heel strike the ball of the foot is still up. During toe off the
    // heel rises around the last point of contact with the floor.
    const blend=(a,b)=>{
      const x=Math.max(0,Math.min(1,(phase-a)/(b-a)));
      return x*x*(3-2*x);
    };
    const tilt=(-10+10*blend(0,.12)+14*blend(.34,.52)+5*blend(.52,.63)-29*blend(.63,.98))*Math.PI/180;
    function reach(angle){
      const vx=Math.sin(angle),vy=Math.cos(angle);
      let bottom=-Infinity;
      for(let j=0;j<points.length;j+=2)bottom=Math.max(bottom,points[j]*vx+points[j+1]*vy);
      return bottom;
    }
    const height=reach(tilt);
    // Instantaneous pivot on the silhouette. Horizontal travel is the
    // integral of the contact radius over the sole angle.
    const offset=tilt*(reach(0)+4*reach(tilt*.5)+height)/6;
    return {tilt,height,offset};
  }

  function skateStep(phase,amplitude,offset,release){
    const t=phase*2*Math.PI;
    const recovery=Math.max(0,(phase-.60)/.4);
    // Two long rolling contacts overlap during the transfer of weight.
    // The unloaded skate comes up on the return, with zero impact speed.
    const lift=Math.sin(recovery*Math.PI)**2;
    return {dx:offset+amplitude*Math.cos(t),tilt:lift*.125,up:release*lift};
  }
  // Solve the two rigid links to the ankle. During stance, world travel
  // cancels out at the planted sole. The other foot swings past it and
  // matches the same horizontal velocity at touchdown. A common pelvis
  // keeps both feet in reach without stretching either painted segment.
  function walkBones(rig,phase,ground){
    const [span,,,,,legs]=rig,u=phase-Math.floor(phase);
    const roll=rig[6]?.roll;
    // The step has its own vertical clearance, load transfer and rise.
    // The calibrated minimum keeps the swing smooth as each knee extends.
    const balance=rig[6]?.balance;
    let body=balance?balance[0]+balance[1]*Math.cos(u*4*Math.PI)+balance[4]*Math.sin(u*2*Math.PI):
      2.1*Math.cos(u*4*Math.PI);
    const joints=legs.map(([hx,hy,kx,ky,ax,ay,shoe,sole,color],i)=>{
      // A seated support or an absent lower limb has no planted foot.
      if(ax==null)return {hx,hy,partial:true};
      const a=Math.hypot(kx-hx,ky-hy),b=Math.hypot(ax-kx,ay-ky);
      const p=(u+(i?0:.5))%1;
      const lift=p<.5?0:Math.sin((p-.5)*Math.PI*2);
      const skate=rig[6]?.skates;
      const slide=skate&&skateStep(p,skate[1],skate[2+i],balance[2]);
      const foot=slide?{tilt:slide.tilt,height:roll[i].reduce((h,y,k,v)=>k%2?Math.max(h,v[k-1]*Math.sin(slide.tilt)+y*Math.cos(slide.tilt)):h,-Infinity)}:
        roll&&rollFoot(roll[i],p);
      const dx=slide?slide.dx:(p<.5?span*(1-4*p):span*(4*p-3)-2*span/Math.PI*Math.sin((p-.5)*Math.PI*4))+(legs[1-i][0]-hx)*.34+(foot?.offset||0);
      const dy=slide?ground-foot.height-hy-slide.up:
        foot?ground-foot.height-hy-balance[2]*lift*lift:
        ground-sole-hy-(span*.56*lift+5)*lift;
      body=Math.max(body,dy-Math.sqrt((a+b-.5)**2-dx**2));
      return {a,b,hx,hy,kx,ky,ax,ay,dx,dy,color,lift,pitch:shoe*Math.PI/180+(foot?foot.tilt:.11*lift)};
    });
    for(const leg of joints){
      if(leg.partial)continue;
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
  // The elbow moves with the shoulders. The tip travels at ground speed
  // while planted, then clears the floor as the other leg takes the load.
  // Intersect two circles at the grip so neither forearm nor cane stretches.
  function staffPose(rig,phase,ground,body,lean){
    const [span,,,,,legs,{staff}]=rig;
    const [ex,ey,gx,gy,fx,fy,lead,clearance]=staff;
    const cx=(legs[0][0]+legs[1][0])*.5,cy=(legs[0][1]+legs[1][1])*.5;
    const u=phase+.5-Math.floor(phase+.5),lift=u<.5?0:Math.sin(u*2*Math.PI)**2;
    const sweep=u<.5?1-4*u:4*u-3-2/Math.PI*Math.sin(u*Math.PI*4);
    const tx=gx+lead+span*sweep,ty=ground-body-.75-clearance*lift;
    const c=Math.cos(lean),s=Math.sin(lean);
    const x=cx+c*(ex-cx)-s*(ey-cy),y=cy+s*(ex-cx)+c*(ey-cy);
    const a=Math.hypot(gx-ex,gy-ey),b=Math.hypot(fx-gx,fy-gy);
    const d=Math.hypot(tx-x,ty-y);
    const shoulder=Math.atan2(ty-y,tx-x)+(rig[6].outerElbow?1:-1)*Math.acos(Math.max(-1,Math.min(1,(a*a+d*d-b*b)/(2*a*d))));
    const hx=x+a*Math.cos(shoulder),hy=y+a*Math.sin(shoulder);
    return {x,y,hx,hy,tx,ty,elbow:shoulder-Math.atan2(gy-ey,gx-ex),
      handle:Math.atan2(ty-hy,tx-hx)-Math.atan2(fy-gy,fx-gx)};
  }

  // Keep the transparent atlas gutter out of the bilinear filter. Remove
  // one texel from both rectangles so the ink and every hinge stay put.
  function strideTile(c,img,frame,dx=0,dy=0){
    const [x,y,w,h]=frame.rect,m=200/h,width=(w-2)*m;
    c.drawImage(img,x+1,y+1,w-2,h-2,100-width/2+dx,m+dy,width,200-2*m);
  }
  // Individual armour plates stay rigid. A carrier, each rod and the shoe
  // are separately sampled from the same registered source cell.
  function strideTurn(pivot, point, destination, angle) {
    const x=point[0]-pivot[0],y=point[1]-pivot[1],c=Math.cos(angle),s=Math.sin(angle);
    return [destination[0]+c*x-s*y,destination[1]+s*x+c*y];
  }
  function strideHinge(a,b,length,reach,side) {
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.001,Math.hypot(dx,dy));
    const x=(d*d+length*length-reach*reach)/(2*d);
    const y=side*Math.sqrt(Math.max(0,length*length-x*x));
    return [a[0]+(x*dx+y*dy)/d,a[1]+(x*dy-y*dx)/d];
  }
  function metalPose(rig,phase,ground) {
    const span=rig[0],model=rig[6].metal,u=phase-Math.floor(phase),turn=u*Math.PI*2;
    const [ox,oy,ride,bounce,pitch]=model.mount,axis=[ox,oy];
    const center=[ox+Math.sin(turn+.15)*bounce*.34,
      oy+ride+bounce*(Math.cos(2*turn-.13)+.18*Math.sin(turn+.4))];
    const lean=pitch*(Math.sin(turn-.4)+.34*Math.sin(2*turn+.13));
    const legs=model.legs.map(leg=>{
      const {p,step,lengths,sign}=leg;
      const [start,duty,base,sole,lift,angle,roll,depth]=step;
      const t=(u+start)%1,s=Math.max(0,(t-duty)/(1-duty));
      // A stationary contact travels exactly the opposite of arena travel.
      // The airborne portion meets that velocity and acceleration at both ends.
      const surge=s*s*s*(10+s*(-15+6*s)),clear=Math.sin(Math.PI*s)**2;
      const dx=leg.axles ? model.roll*Math.sin(2*Math.PI*t) : span*(2*duty-4*t+4*surge);
      const tx=base+dx,ty=ground-depth-sole-lift*clear;
      const tilt=leg.axles ? angle : angle+roll*clear*Math.cos(Math.PI*s)*2.1;
      const h=strideTurn(axis,leg.attach||p[0],center,lean),a=[tx,ty];
      const [upper,lower,heel]=lengths;
      let joints;
      if (!heel) {
        joints=[h,strideHinge(h,a,upper,lower,sign[0]),a];
      } else {
        // A reverse joint first sets the reach of the folded upper pair.
        // Solve it from the hock back to the shoulder, keeping its handedness.
        const d=Math.hypot(tx-h[0],ty-h[1]);
        const lo=Math.max(Math.abs(upper-lower),Math.abs(d-heel))+.08;
        const hi=Math.min(upper+lower,d+heel)-.08;
        const target=leg.bend[0]+(d-leg.bend[1])*(leg.bend[2]??.63);
        const soften=Math.min(1.7,(hi-lo)*.28);
        const raised=(target+lo+Math.hypot(target-lo,soften))*.5;
        const first=(raised+hi-Math.hypot(raised-hi,soften))*.5;
        const ankle=strideHinge(h,a,first,heel,sign[1]);
        joints=[h,strideHinge(h,ankle,upper,lower,sign[0]),ankle,a];
      }
      // Each tyre's angular travel includes motion relative to the chassis.
      const spin=leg.axles ? (phase*Math.PI*2)+Math.PI*dx/(2*span) : 0;
      return {joints,tilt,t,spin};
    });
    return {center,axis,lean,legs,turn};
  }
  function metalDraw(c,img,frame,rig,phase,factor,motion,air) {
    const [x,y,w,h]=frame.rect,scale=h/200,width=w/scale,left=100-width*.5;
    const [px,py]=frame.pivot,ground=200*py,model=rig[6].metal;
    const pose=air?root.CQC_ENVOL.metal(model,air,strideTurn):metalPose(rig,phase,ground);
    const {center,axis,lean,turn}=pose;
    c.save();
    c.scale(scale*factor,scale*factor);
    c.translate(-left-px*width,-ground);
    const base=motion&&c.getTransform?.();
    function cell(x0=0,y0=0) { strideTile(c,img,frame,-x0,-y0); }
    function stamp(paths,anchor,point,angle,pin,backing) {
      c.save();c.translate(point[0],point[1]);c.rotate(angle);c.translate(-anchor[0],-anchor[1]);
      c.beginPath();
      if(pin)c.arc(anchor[0],anchor[1],pin,0,Math.PI*2);
      else for(const poly of paths){
        c.moveTo(poly[0],poly[1]);
        for(let i=2;i<poly.length;i+=2)c.lineTo(poly[i],poly[i+1]);
        c.closePath();
      }
      if(backing){c.fillStyle=model.ink;c.fill('evenodd');}
      else{
        c.clip('evenodd');
        cell();
      }
      c.restore();
    }
    function bearing(p,q,r,angle){
      c.fillStyle=model.ink;c.beginPath();c.arc(q[0],q[1],r,0,Math.PI*2);c.fill();
      stamp(null,p,q,angle,r);
    }
    function piston(source,u,v,d){
      const dx=v[0]-u[0],dy=v[1]-u[1];
      c.save();c.translate(u[0],u[1]);c.rotate(Math.atan2(dy,dx));
      c.drawImage(img,x+(source[0]-left-d*.5)*scale,y+(source[1]-d*.5)*scale,
        d*scale,d*scale,0,-d*.61,Math.hypot(dx,dy),1.22*d);
      c.restore();
    }
    function rollWheel(spec,p,q,tilt,spin){
      const [cx,cy,r,hole,start,arc]=spec,hub=[cx,cy];
      const axle=strideTurn(p,hub,q,tilt);
      if(!hole){stamp(null,hub,axle,tilt+spin,r);return;}
      // Use the exposed tread for the moving rim. The upper mount and fork
      // remain stationary in front, even where they overlap the hub.
      c.save();c.translate(axle[0],axle[1]);c.rotate(tilt);
      c.beginPath();c.arc(0,0,r,start,start+arc);c.arc(0,0,hole,start+arc,start,true);c.closePath();c.clip();
      const sector=Math.PI*2/3;
      for(let i=0;i<3;i++){
        c.save();c.rotate(spin+i*sector);
        c.beginPath();c.moveTo(0,0);c.arc(0,0,r+.5,Math.PI/6-.02,Math.PI*5/6+.02);c.closePath();c.clip();
        cell(cx,cy);
        c.restore();
      }
      c.restore();
    }
    function backing() {
      const [silhouette,texture,wave]=model.lining;
      const tilt=lean+wave*Math.sin(turn-.55);
      stamp([silhouette],axis,center,tilt,0,true);
      if(texture)stamp(texture,axis,center,tilt);
    }
    // A shoulder can uncover the flank. A split coat passes in front
    // of the far shin, behind the near thigh.
    for(const arm of model.arms)if(arm.brace){
      const [pair,pin]=arm.brace,p=arm.p,q=strideTurn(axis,p,center,lean);
      const end=pose.legs[pair].joints[1];
      const angle=Math.atan2(end[1]-q[1],end[0]-q[0])-Math.atan2(pin[1]-p[1],pin[0]-p[0]);
      // Keep the fork's piston attached to the wheel-side pivot. Its upper
      // end slides under the carrier as the suspension compresses.
      piston(p,q,end,arm.r*.85);
      stamp(arm.bones,pin,end,angle);
    }
    function swing(arm) {
      const p=arm.p,q=strideTurn(axis,p,center,lean);
      const angle=(arm.bias||0)+lean*arm.counter+arm.swing*Math.cos(turn+arm.phase);
      if(arm.under) {
        // The carried probe emerges from behind the legs. Its lead follows
        // the same arc as its tip, right through the occluded section.
        const [sample,...chain]=arm.under;
        let a=q;
        for(const pin of chain) {
          const b=strideTurn(p,pin,q,angle);
          piston(sample,a,b,7.5);a=b;
        }
      }
      bearing(p,q,arm.r,lean);
      stamp(arm.bones,p,q,angle);
    }
    for(const arm of model.arms)if(arm.under)swing(arm);
    for(const i of model.order) {
      if(model.lining?.[3]===i)backing();
      const {p,r,bones,inserts,axles,heel}=model.legs[i],{joints:q,tilt,spin}=pose.legs[i],last=p.length-1;
      // The layer cut from a foreshortened rod sometimes ends behind a plate.
      // Carry its native bearing texture through the concealed part of its travel.
      if(inserts)for(let j=0;j<last;j++){
        const d=inserts[j];
        if(!d) continue;
        const k=r[j]>r[j+1]?j:j+1,source=p[k];
        piston(source,q[j],q[j+1],d);
      }
      for(let j=0;j<=last;j++)bearing(p[j],q[j],r[j],j===last?tilt:lean);
      // A boot may be partly hidden behind a second boot in the source.
      // Its matching heel follows the same ankle and sole angle.
      if(heel)stamp([heel[1]],heel[0],q[last],tilt);
      stamp(bones[last],p[last],q[last],tilt);
      if(axles)for(const hub of axles)rollWheel(hub,p[last],q[last],tilt,spin);
      for(let j=last-1;j>=0;j--){
        const a=p[j],b=p[j+1],u=q[j],v=q[j+1];
        const angle=Math.atan2(v[1]-u[1],v[0]-u[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);
        stamp(bones[j],[(a[0]+b[0])*.5,(a[1]+b[1])*.5],[(u[0]+v[0])*.5,(u[1]+v[1])*.5],angle);
      }
    }
    stamp(model.body,axis,center,lean);
    for(const arm of model.arms)if(!arm.brace&&!arm.under)swing(arm);
    if(base){
      const limbs=pose.legs.map(({joints:p})=>[p[0],p[1],p[p.length-1]].flatMap(([x,y])=>[
        base.e+base.a*x+base.c*y,base.f+base.b*x+base.d*y
      ]));
      const cyclesPerTick=motion.velocityX/(4*rig[0]*motion.nativeWorldScale*factor*scale);
      c.translate(center[0],center[1]);c.rotate(lean);c.translate(-axis[0],-axis[1]);
      const m=c.getTransform();
      strideBounds.set(motion,{phase,cyclesPerTick,limbs,radius:rig[1]*Math.abs(base.a),
        left:m.e+m.a*left+m.c*100,right:m.e+m.a*(left+width)+m.c*100,top:m.f+m.b*100,height:200*m.d});
    }
    c.restore();
  }
  // The coordinates below are the measured joints of the supplied atlas
  // cells, in the same 200-unit space as the walking figures.
  function propulseDraw(c,img,frame,rig,phase,factor,motion,air){
    const [x,y,w,h]=frame.rect,unit=h/200,width=w/unit,left=100-width*.5;
    const profile=rig[6].propulse;
    const drive=air?(profile.wings||profile.rotor?air.u*1.6:profile.wheel?air.u*air.travel:air.phase):phase;
    const turn=2*Math.PI*(drive-Math.floor(drive));
    const paint=()=>strideTile(c,img,frame);
    function sample(sx,sy,sw,sh,dx,dy,dw,dh){
      // Keep every sample strictly within the atlas cell, even where an
      // oblique rim or a blade sweep touches transparent padding.
      const border=1/unit,a=Math.max(sx,left+border),b=Math.max(sy,border);
      const u=Math.min(sx+sw,left+width-border)-a,v=Math.min(sy+sh,200-border)-b;
      if(u>0&&v>0)c.drawImage(img,x+(a-left)*unit,y+b*unit,u*unit,v*unit,
        dx+(a-sx)*dw/sw,dy+(b-sy)*dh/sh,dw*u/sw,dh*v/sh);
    }
    const ink={c,paint,sample,left,width,air};
    c.save();
    try{
      c.scale(unit*factor,unit*factor);
      c.translate(-left-frame.pivot[0]*width,-frame.pivot[1]*200);
      if(air){
        const tilt=profile.wings||profile.rotor?-.06*air.delta:air.lean*.41;
        c.translate(100,100);c.rotate(tilt);c.translate(-100,-100);
      }
      const base=motion&&c.getTransform?.();
      let datum=base;
      const limbs=[];
      if(profile.talon)datum=propulseTalon(ink,profile.talon,turn,rig[0],frame.pivot[1]*200,limbs,base);
      else if(profile.walker)propulseWalker(ink,profile,turn,rig[0],limbs,base);
      else if(profile.wheel)propulseChair(ink,profile,turn);
      else if(profile.rotor)propulseRotor(ink,profile,turn);
      else if(profile.wings)propulseWings(ink,profile,turn);
      else if(profile.parts)propulseMachine(ink,profile,turn);
      if(profile.display)propulseDisplay(ink,profile.display,turn);
      if(base){
        const cyclesPerTick=motion.velocityX/(4*rig[0]*unit*factor*motion.nativeWorldScale);
        strideBounds.set(motion,{phase,cyclesPerTick,limbs,radius:rig[1]*Math.abs(base.a),
          left:datum.e+datum.a*left+datum.c*100,right:datum.e+datum.a*(left+width)+datum.c*100,
          top:datum.f+datum.b*100,height:200*datum.d});
      }
    }finally{c.restore();}
  }
  function propulseCut(c,path,outside=false){
    c.beginPath();
    if(outside)c.rect(-320,-220,840,640);
    if(path.length<=5){
      const [x,y,a,b,k=0]=path;
      c.save();c.transform(1,0,k,1,-y*k,0);
      c.moveTo(x+a,y);c.ellipse(x,y,a,b,0,0,2*Math.PI);
      c.restore();
    }else{
      c.moveTo(path[0],path[1]);
      for(let j=2;j<path.length;j+=2)c.lineTo(path[j],path[j+1]);
      c.closePath();
    }
    c.clip('evenodd');
  }
  function propulsePivot(c,x,y,angle,u=x,v=y){
    c.translate(u,v);c.rotate(angle);c.translate(-x,-y);
  }
  function propulseBack(ink,stay){
    const {c,sample}=ink;
    for(const [mask,crop] of stay){
      c.save();propulseCut(c,mask);sample(...crop);c.restore();
    }
  }
  // An ellipse in the illustration is a circle viewed obliquely. Rotate
  // in the plane of the wheel, then return to the measured projection.
  function propulseSpin(ink,wheel,turn,start=0,repeat=1,hub=0,arc=1){
    const {c,sample}=ink,[x,y,rx,ry,k=0]=wheel;
    const w=2*Math.hypot(rx,k*ry)+2,h=2*ry+2;
    const sweep=2*Math.PI/repeat;
    for(let i=0;i<repeat;i++){
      c.save();c.transform(rx,0,k*ry,ry,x,y);c.rotate(turn+sweep*i);
      c.beginPath();c.arc(0,0,1,start,start+sweep*arc);
      if(hub)c.arc(0,0,hub,start+sweep*arc,start,true);
      else if(repeat!==1||arc!==1)c.lineTo(0,0);
      c.closePath();c.clip();c.transform(1/rx,0,-k/rx,1/ry,0,0);c.translate(-x,-y);
      sample(x-w*.5,y-h*.5,w,h,x-w*.5,y-h*.5,w,h);c.restore();
    }
  }
  // A push has two intervals. Follow the rim at its exact angular speed,
  // then unload, raise the hand and recover with matching end velocities.
  function propulseArms(profile,t){
    const {arm,rider,wheel,grip}=profile;
    const [sx,sy,ex,ey,hx,hy]=arm,[cx,cy,lean]=rider;
    const pitch=(grip ? .83*Math.sin(2*t-.38)+.27*Math.sin(t+.74):
      .82*Math.sin(t-.36)+.24*Math.sin(2*t-.4))*lean*Math.PI/180;
    const vx=sx-cx,vy=sy-cy,co=Math.cos(pitch),si=Math.sin(pitch);
    const x=cx+co*vx-si*vy,y=cy+si*vx+co*vy;
    let u,v,attached=false;
    if(grip){
      const [wx,wy,rx,ry,skew=0]=wheel;
      const start=grip[0]*Math.PI/180,span=(grip[1]-grip[0])*Math.PI/180;
      const a=t%Math.PI,b=Math.PI-span;
      const f=Math.max(0,(a-span)/b),k=f*(1-f);
      const angle=start+(a<span?a:span*(1-f*f*(3-2*f))+b*k*(1-2*f)*Math.exp(-11*k));
      const d=Math.hypot((hx-wx-skew*(hy-wy))/rx,(hy-wy)/ry);
      u=wx+rx*d*Math.sin(angle)-skew*ry*d*Math.cos(angle);
      v=wy-ry*d*Math.cos(angle)-grip[2]*(1+.12*Math.sin(t))*Math.sin(f*Math.PI)**2;
      attached=a<span;
    }else{
      const [travel,drop]=profile.control;
      u=hx+travel*Math.sin(t+.28);
      v=hy+drop*Math.sin(2*t-.8)-.46*Math.cos(t);
    }
    return {pitch,attached,...propulseLink(arm,x,y,u,v)};
  }
  function propulseLink(points,x,y,u,v){
    const [sx,sy,ex,ey,hx,hy]=points;
    const a=Math.hypot(ex-sx,ey-sy),b=Math.hypot(hx-ex,hy-ey);
    const d=Math.hypot(u-x,v-y);
    const sign=Math.sign((ex-sx)*(hy-sy)-(ey-sy)*(hx-sx));
    const alpha=Math.atan2(v-y,u-x)-sign*Math.acos(Math.max(-1,Math.min(1,(a*a+d*d-b*b)/(2*a*d))));
    const j=x+a*Math.cos(alpha),l=y+a*Math.sin(alpha);
    const upper=alpha-Math.atan2(ey-sy,ex-sx),lower=Math.atan2(v-l,u-j)-Math.atan2(hy-ey,hx-ex);
    return {upper,lower,x,y,j,l,u,v};
  }
  function propulseChair(ink,p,t){
    const {c,paint}=ink;
    const {wheel,arm,rider,stay,spokes,disc,casters}=p;
    const rx=wheel[2],[sx,sy,ex,ey,hx,hy,r,shape]=arm;
    const {pitch,upper,lower,x,y,j,l}=propulseArms(p,t);
    // Upholstery and the back of the frame appear when the sleeve lifts.
    // These samples come from inside the same tile, including on pixel art.
    propulseBack(ink,stay);
    c.save();propulseCut(c,p.clear||shape,true);propulseCut(c,rider[4],true);
    if(spokes)propulseCut(c,spokes[0],true);
    if(p.tail)propulseCut(c,p.tail[3],true);
    paint();c.restore();
    if(p.tail){
      const [x,y,a,path]=p.tail;
      c.save();propulsePivot(c,x,y,a*(.8*Math.sin(t-.36)+.28*Math.sin(2*t))*Math.PI/180);
      propulseCut(c,path);paint();c.restore();
    }
    if(p.crown){
      // The resting palm occludes the handrim. Continue the visible
      // lower arc around its projected axle, leaving the hub in place.
      c.save();
      if(spokes)propulseCut(c,spokes[0],true);
      propulseSpin(ink,p.crown,Math.PI*.53,Math.PI*.86,1,p.crown[5],.17);
      c.restore();
    }
    if(spokes){
      const [face,start,repeat,hub]=spokes;
      propulseSpin(ink,face,t,start*Math.PI/180,repeat);
      c.save();propulseCut(c,hub);paint();c.restore();
    }
    if(disc)propulseSpin(ink,disc,t);
    if(p.rim)propulseSpin(ink,p.rim[0],t,p.rim[1]*Math.PI/180,p.rim[2],p.rim[3]);
    if(p.idler)propulseSpin(ink,p.idler,-2*t);
    for(const [a,b,n,ry,cap] of casters){
      // The caster fits an integer number of turns into the drive cycle.
      // Keep its mounting fork fixed above the rolling tyre.
      c.save();if(cap)propulseCut(c,cap,true);
      if(cap)propulseSpin(ink,[a,b,rx/n,ry],n*t,Math.PI/3,6,.45);
      else propulseSpin(ink,[a,b,rx/n,ry],n*t);
      c.restore();
    }
    c.save();propulsePivot(c,rider[0],rider[1],pitch);
    c.save();propulseCut(c,rider[3]);propulseCut(c,shape,true);
    if(p.head)propulseCut(c,p.head[3],true);
    if(p.fine){
      // A subpixel whisker is otherwise sampled as flashing dots.
      c.save();propulseCut(c,p.fine,true);paint();c.restore();
      propulseCut(c,p.fine);c.globalAlpha*=.4;
    }
    paint();c.restore();
    if(p.head){
      // A seated rider keeps watching the road while the torso leans.
      const [a,b,g,path]=p.head;
      c.save();propulseCut(c,[a,b,r,r]);paint();c.restore();
      c.save();propulsePivot(c,a,b,-.48*pitch+g*Math.sin(t+.72)*Math.PI/180);
      propulseCut(c,path);paint();c.restore();
    }
    propulseCut(c,[sx,sy,r+1,r+1]);paint();c.restore();
    const angle=Math.atan2(hy-sy,hx-sx)-Math.PI/2;
    for(const forearm of [false,true]){
      c.save();
      if(forearm)propulsePivot(c,ex,ey,lower,j,l);
      else propulsePivot(c,sx,sy,upper,x,y);
      propulseCut(c,shape);
      c.translate(ex,ey);c.rotate(angle);
      c.beginPath();c.rect(-180,forearm?-.5:-180,360,180.5);
      c.moveTo(r,0);c.arc(0,0,r,0,2*Math.PI);c.clip();
      c.rotate(-angle);c.translate(-ex,-ey);
      paint();c.restore();
    }
  }
  // Blades rotate on the oblique rotor disc, not in the plane of the
  // screen. Correct the apparent length as a blade approaches the viewer.
  function propulseRotor(ink,p,t){
    const {c,paint}=ink;
    const [x,y,tilt,depth,rpm]=p.rotor,[a,b,sweep,barrel]=p.gun;
    propulseBack(ink,p.stay);
    c.save();
    for(const path of p.clear)propulseCut(c,path,true);
    propulseCut(c,barrel,true);paint();c.restore();
    for(const tyre of p.tyres)propulseSpin(ink,tyre,t);
    const track=(.78*Math.sin(t-.36)+.24*Math.sin(2*t+.67))*sweep*Math.PI/180;
    c.save();propulsePivot(c,a,b,track);propulseCut(c,barrel);paint();c.restore();
    const spin=t*rpm+.15*Math.sin(t);
    for(const [blade,angle,offset=0] of p.blades){
      const theta=angle*Math.PI/180,delta=spin+offset*Math.PI/180;
      const count=p.wake?3:1;
      for(let j=0;j<count;j++){
        const d=delta-j*.075,side=Math.sin(d+theta);
        const scale=(1-depth*Math.sin(theta))/(1-depth*side);
        c.save();
        if(p.fin&&side<0)propulseCut(c,p.fin,true);
        c.translate(x,y);c.scale(scale,scale*tilt);c.rotate(d);
        c.scale(1,1/tilt);c.translate(-x,-y);
        propulseCut(c,blade);
        if(p.wake){
          c.globalAlpha*=j===0 ? .76 : j===1 ? .41 : .21;
          ink.sample(114,39,125,32,114,39,125,32);
        }else paint();
        c.restore();
      }
    }
    c.save();propulseCut(c,p.hub);paint();c.restore();
  }
  // Wing spars, overlapping pinions and stabilised racks each pivot on
  // their own bearing. The exhaust stream can deflect independently.
  function propulseWings(ink,p,t){
    const {c,paint}=ink,[x,y,path,cone=path]=p.jet;
    propulseBack(ink,p.stay);
    c.save();propulseCut(c,cone,true);
    for(const wing of p.wings)propulseCut(c,wing.root[3],true);
    paint();c.restore();
    c.save();c.translate(x,y);
    c.transform(1,0,.135*Math.sin(t+.5)+.058*Math.sin(3*t),1,0,0);
    c.translate(-x,-y);
    c.save();propulseCut(c,path);paint();c.restore();
    c.translate(x,y);c.scale(.87,.86+.09*Math.sin(3*t));c.translate(-x,-y);
    c.globalAlpha*=.46+.33*Math.sin(3*t+.57);
    propulseCut(c,path);paint();c.restore();
    for(const wing of p.wings){
      const [a,b,g,shape]=wing.root,[u,v,k,h=225]=wing.tip,[j,l,r,rack]=wing.rack;
      const side=g>0?1:-1,z=t+side*.17;
      const roll=g*(.81*Math.sin(z)+.22*Math.sin(2*z-.83))*Math.PI/180;
      const bend=k*(.77*Math.sin(z-.78)+.25*Math.sin(2*z-1.42))*Math.PI/180;
      c.save();propulsePivot(c,a,b,roll);
      propulseBack(ink,wing.stay);
      c.save();propulseCut(c,shape);propulseCut(c,wing.slot||rack,true);
      c.beginPath();c.rect(u-4*side,-20,460*side,245);c.clip();paint();c.restore();
      c.save();propulsePivot(c,u,v,bend);propulseCut(c,shape);propulseCut(c,wing.slot||rack,true);
      c.beginPath();c.rect(u+4*side,-20,-460*side,h+20);c.clip();paint();c.restore();
      c.save();propulsePivot(c,j,l,-r*roll+.018*Math.sin(2*z+.6));
      propulseCut(c,rack);propulseCut(c,shape);paint();c.restore();
      c.restore();
      if(wing.cover){c.save();propulseCut(c,wing.cover);paint();c.restore();}
      if(wing.pin){c.save();propulseCut(c,wing.pin);paint();c.restore();}
    }
  }
  // Angular travel is greatest at the centre of an oblique cylindrical
  // belt and approaches zero at the silhouette. Linear panels keep the
  // metal seams and illuminated sectors matched at both boundaries.
  function propulseBelt(ink,strip,t){
    const {c,sample}=ink,[x,y,step,slope,w,h,rpm]=strip;
    const wave=Math.min(step*.36,w*.37)*Math.sin(t*rpm);
    c.save();c.beginPath();c.moveTo(x-w,y-h/2-slope*w);
    c.lineTo(x+w,y-h/2+slope*w);c.lineTo(x+w,y+h/2+slope*w);
    c.lineTo(x-w,y+h/2-slope*w);c.closePath();c.clip();
    for(let i=0;i<4;i++){
      const u=i*.5-1,v=u+.5,a=x+u*w,b=x+v*w;
      const l=a+wave*(1-u*u),r=b+wave*(1-v*v),k=(b-a)/(r-l);
      const top=y+(l-x)*slope,extent=h+(r-l)*Math.abs(slope)+2,start=top+((r-l)*slope-extent)*.5;
      c.save();c.translate(a,y+(a-x)*slope);
      c.transform(k,(k-1)*slope,0,1,0,0);c.translate(-l,-top);
      sample(l-.5,start,r-l+1,extent,l-.5,start,r-l+1,extent);
      c.restore();
    }
    c.restore();
  }
  function propulseEye(ink,eye,t){
    const {c,sample}=ink,[x,y,rx,ry,z,gain=.28]=eye;
    const u=gain*Math.sin(t+z),v=gain*.58*Math.cos(2*t+z-.69);
    const zoom=1+gain+.03*Math.sin(3*t+z);
    c.save();propulseCut(c,[x,y,rx,ry]);
    sample(x-rx,y-ry,rx*2,ry*2,x+rx*(u-zoom),y+ry*(v-zoom),rx*2*zoom,ry*2*zoom);
    c.restore();
  }
  // Brighten only pixels in the luminous line on this plate. Use its
  // own texture, so worn areas and broken LEDs stay dark as the pulse passes.
  function propulseSignal(ink,signal,t){
    const {c,sample}=ink,[x,y,u,v,a,b,z,rate=1,pitch=0]=signal;
    const q=.5+.46*Math.sin(rate*t+z),cx=x+(u-x)*q,cy=y+(v-y)*q,d=Math.max(a,b+pitch)+1;
    c.save();c.beginPath();
    for(let i=pitch?-1:0;i<=(pitch?1:0);i++){
      c.ellipse(cx,cy+i*pitch,a,b,Math.atan2(v-y,u-x),0,2*Math.PI);
      c.closePath();
    }
    c.clip();c.globalAlpha*=.63+.29*Math.sin(t+z);
    c.globalCompositeOperation='screen';
    sample(cx-d,cy-d,d*2,d*2,cx-d,cy-d,d*2,d*2);
    c.restore();
  }
  // The support envelope is the lower convex hull of this joint's own
  // opaque pixels. A retracting socket absorbs the vertical travel.
  function propulseJoint(part,t){
    const [x,y,amp,z,rate=1]=part.axis,k=t*rate+z;
    const angle=(.82*Math.sin(k)+.22*Math.sin(2*k-.65))*amp*Math.PI/180;
    let rise=0;
    if(part.sole){
      const pts=part.sole,co=Math.cos(angle),si=Math.sin(angle);
      let bottom=-Infinity,projected=-Infinity;
      for(let j=0;j<pts.length;j+=2){
        bottom=Math.max(bottom,pts[j+1]);
        projected=Math.max(projected,y+(pts[j]-x)*si+(pts[j+1]-y)*co);
      }
      rise=bottom-projected;
    }
    return {x,y,angle,rise};
  }
  function propulseMachine(ink,p,t){
    const {c,paint}=ink;
    if(p.stay)propulseBack(ink,p.stay);
    c.save();
    if(p.path)propulseCut(c,p.path);
    if(p.parts)for(const part of p.parts)propulseCut(c,part.hole||part.path,true);
    paint();
    if(p.belt)propulseBelt(ink,p.belt,t);
    if(p.axis&&p.display)propulseDisplay(ink,p.display,t);
    if(p.eye)propulseEye(ink,p.eye,t);
    if(p.vent)propulseSpin(ink,p.vent,t*(p.rpm||1));
    if(p.signals)for(const signal of p.signals)propulseSignal(ink,signal,t);
    c.restore();
    if(!p.parts)return;
    for(const part of p.parts){
      const {x,y,angle,rise}=propulseJoint(part,t);
      c.save();
      if(part.door){
        // Fold a planar shutter around its oblique vertical hinge.
        const [slope,rest]=part.door,r=rest*Math.PI/180;
        c.translate(x,y);c.transform(1,0,slope,1,0,0);
        c.transform(Math.cos(r+angle)/Math.cos(r),.17*(Math.sin(r+angle)-Math.sin(r)),0,1,0,0);
        c.transform(1,0,-slope,1,0,0);c.translate(-x,-y);
      }else if(part.slide){
        const q=Math.sin(t+part.axis[3]);
        c.translate(q*part.slide[0],q*part.slide[1]);
      }else propulsePivot(c,x,y,angle,x,y+rise);
      propulseMachine(ink,part,t);
      c.restore();
      if(part.pin){c.save();propulseCut(c,part.pin);paint();c.restore();}
    }
  }
  // Each pair of hydraulic feet supports the tower during the opposite
  // pair's return. The pads stay parallel to their projected ground plane.
  function propulseStep(leg,t,span){
    const [hx,hy,ax,ay,z,level,lift,tilt]=leg;
    const q=t/(2*Math.PI)+z,u=q-Math.floor(q),stance=.59;
    const f=Math.max(0,(u-stance)/(1-stance)),arc=Math.sin(f*Math.PI)**2;
    const offset=4*span*(stance*.5-u+f*f*(3-2*f));
    const pitch=(tilt*(1-arc)+9*arc*Math.sin(f*2*Math.PI))*Math.PI/180;
    const tx=ax+offset,ty=ay+level-lift*arc;
    const jx=(hx+tx)*.5,jy=(hy+ty)*.5;
    const angle=Math.atan2(ty-hy,tx-hx)-Math.atan2(ay-hy,ax-hx);
    return {hx,hy,jx,jy,tx,ty,ax,ay,pitch,angle,planted:u<=stance};
  }
  function propulseWalker(ink,p,t,span,limbs,base){
    const {c,paint}=ink;
    for(const leg of p.walker){
      const {hx,hy,jx,jy,tx,ty,ax,ay,pitch,angle}=ink.air?root.CQC_ENVOL.walker(leg,ink.air,strideTurn):propulseStep(leg,t,span);
      const tube=leg[8],pad=leg[9];
      if(base)limbs.push([base.e+base.a*hx,base.f+base.d*hy,
        base.e+base.a*jx,base.f+base.d*jy,base.e+base.a*tx,base.f+base.d*ty]);
      // Two overlapping rigid sleeves align to the ankle, with no scaling
      // or stretching of the boot, pivot or visible piston texture.
      const shaft=Math.atan2(ay-hy,ax-hx);
      for(const distal of [false,true]){
        c.save();
        if(distal)propulsePivot(c,ax,ay,angle,tx,ty);
        else propulsePivot(c,hx,hy,angle);
        propulseCut(c,tube);
        c.translate((hx+ax)*.5,(hy+ay)*.5);c.rotate(shaft);
        c.beginPath();c.rect(distal?-8.5:-42,-24,50.5,48);c.clip();
        c.rotate(-shaft);c.translate(-(hx+ax)*.5,-(hy+ay)*.5);
        paint();c.restore();
      }
      c.save();propulsePivot(c,ax,ay,pitch,tx,ty);
      propulseCut(c,pad);paint();c.restore();
    }
    propulseMachine(ink,p,t);
  }
  // Circular radar segments pass beneath four fixed sight lines. Omit
  // the source cross and retain the one on the dial at the destination.
  function propulseRing(ink,ring,t){
    const {c,sample}=ink,[x,y,inner,outer,angle,gap,a,b,rate]=ring;
    const mask=()=>{
      c.beginPath();
      for(let j=0;j<4;j++){
        const from=(angle+j*90+gap)*Math.PI/180,to=from+(90-2*gap)*Math.PI/180;
        c.moveTo(x+outer*Math.cos(from),y+outer*Math.sin(from));
        c.arc(x,y,outer,from,to);c.arc(x,y,inner,to,from,true);c.closePath();
      }
      c.clip();
    };
    const h=outer*2;
    c.save();mask();sample(a-1.6,b-1.6,3.2,3.2,x-outer,y-outer,h,h);
    propulsePivot(c,x,y,rate*t);mask();
    sample(x-outer,y-outer,h,h,x-outer,y-outer,h,h);c.restore();
  }
  // The equator follows the inclination in each source. A yawing globe
  // has foreshortened meridians at the limb. The radar sweeps only the
  // luminous face, leaving its bezel, mounting screws and cables fixed.
  function propulseScope(ink,scope,t){
    const {c,sample}=ink,[x,y,rx,ry,slope,radius,rate]=scope;
    if(rx>0){
      c.save();propulseCut(c,[x,y,rx,ry]);
      propulseBelt(ink,[x,y,rx*.83,slope,rx,2.4*ry,1],t);
      c.restore();
    }
    const theta=rate*t+Math.atan(slope);
    const inner=rx>0?Math.max(rx,ry):ry;
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<4;i++){
      const end=theta-.21*i;
      c.save();c.beginPath();c.arc(x,y,radius,end-.21,end);
      c.arc(x,y,inner,end,end-.21,true);c.closePath();c.clip();
      c.globalAlpha*=(4-i)*.225;
      sample(x-radius,y-radius,2*radius,2*radius,x-radius,y-radius,2*radius,2*radius);
      c.restore();
    }
    c.restore();
  }
  // Light packets sample the original tracks and terminal lenses. Their
  // brightness falls smoothly to zero at either end of a circuit.
  function propulseDisplay(ink,d,t){
    const {c,sample,left,width}=ink,cycle=t/(2*Math.PI);
    if(d.ring)propulseRing(ink,d.ring,t);
    if(d.scope)propulseScope(ink,d.scope,t);
    c.save();c.globalCompositeOperation='screen';
    if(d.rays)for(const [x,y,u,v,delay,duration] of d.rays){
      const f=cycle-delay,q=(f-Math.floor(f))/duration;
      if(q>1)continue;
      const a=x+(u-x)*q,b=y+(v-y)*q;
      c.save();c.globalAlpha*=Math.sin(q*Math.PI)**2;
      c.beginPath();c.ellipse(a,b,8,3.8,Math.atan2(v-y,u-x),0,2*Math.PI);
      c.clip();sample(a-9,b-9,18,18,a-9,b-9,18,18);c.restore();
    }
    if(d.nodes)for(const [x,y,r,z] of d.nodes){
      const intensity=(.5+.5*Math.cos(t-2*Math.PI*z))**6;
      if(intensity<.005)continue;
      const size=r*(1+.18*intensity);
      c.save();c.globalAlpha*=intensity*.89;propulseCut(c,[x,y,size,size]);
      sample(x-r,y-r,2*r,2*r,x-size,y-size,2*size,2*size);c.restore();
    }
    if(d.raster!=null){
      // Only the projected emblems have a free-standing scan line.
      // All three sweeps wrap outside the transparent margins.
      for(let j=0;j<3;j++){
        const f=cycle+j/3+d.raster,y=(f-Math.floor(f))*218-9;
        const split=(j===1?-1:1)*(1.57+.34*Math.sin(t+j));
        c.save();c.globalAlpha*=.56;
        sample(left,y-1.6,width,3.2,left+split*.52,y-1.6,width,3.2);
        sample(left,y-1.6,width,3.2,left+split,y-1.6,width,3.2);
        sample(left,y+2,width,1,left-split*.7,y+2,width,1);
        c.restore();
      }
    }
    if(d.fault){
      const [x,y,w,h]=d.fault;
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
      for(let j=0;j<3;j++){
        const f=cycle*(j+1)+j*.28,scan=y+(f-Math.floor(f))*h;
        c.save();c.globalAlpha*=.72*Math.sin(f*Math.PI)**2;
        sample(x,scan,w,2+j,x+5*Math.sin(5*t+j),scan,w,2+j);c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  // Digitigrade armour. Fold the hock inside the reachable cone of the
  // three links, then place the upper leg and talon as a two-link chain
  // with the known shank vector removed. Keep the knee facing forwards.
  function propulseTalonStep(leg,hx,hy,t,span,ground){
    const [x,y,a,b,j,l,u,v]=leg.points,[offset,centre,lift,flex]=leg.stride;
    const r0=Math.hypot(a-x,b-y),r1=Math.hypot(j-a,l-b),r2=Math.hypot(u-j,v-l);
    const q=t/(2*Math.PI)+offset,f=q-Math.floor(q),stance=.60;
    const k=Math.max(0,(f-stance)/(1-stance));
    const tx=centre+4*span*(stance*.5-f+k*k*(3-2*k));
    const level=ground-.34-lift*Math.sin(k*Math.PI)**2;
    const ahead=(tx-centre)/(4*span*stance)+.5;
    const knee=.98-.115*ahead-.28*flex*Math.sin(k*Math.PI)**2;
    let ty=level,alpha,beta,angle,kx,ky;
    for(let i=0;i<3;i++){
      const d=Math.hypot(tx-hx,ty-hy);
      const cone=(d*d+r1*r1-(r0+r2)**2)/(2*r1*d);
      const ratio=cone<-.72?-.72-.26*Math.tanh((-.72-cone)/.26):cone;
      beta=Math.atan2(ty-hy,tx-hx)+knee*Math.acos(Math.min(1,ratio));
      if(beta>2.42)beta=2.42+.635*Math.tanh((beta-2.42)/.635);
      const dx=tx-hx-r1*Math.cos(beta),dy=ty-hy-r1*Math.sin(beta);
      const distance=Math.hypot(dx,dy);
      const bend=(r0*r0+distance*distance-r2*r2)/(2*r0*distance);
      alpha=Math.atan2(dy,dx)-Math.acos(Math.max(-1,Math.min(1,bend)));
      kx=hx+r0*Math.cos(alpha);ky=hy+r0*Math.sin(alpha);
      angle=Math.atan2(ty-ky-r1*Math.sin(beta),tx-kx-r1*Math.cos(beta))-Math.atan2(v-l,u-j);
      if(i===2)break;
      // The point is rounded. Align the lowest actual edge pixel to
      // the contact plane, then solve the links again at that height.
      const co=Math.cos(angle),si=Math.sin(angle);
      let bottom=-Infinity;
      for(let m=0;m<leg.heel.length;m+=2)bottom=Math.max(bottom,si*leg.heel[m]+co*leg.heel[m+1]);
      ty=level-bottom;
    }
    const mx=kx+r1*Math.cos(beta),my=ky+r1*Math.sin(beta);
    return {hx,hy,kx,ky,mx,my,tx,ty,level,angle,planted:f<=stance,
      upper:alpha-Math.atan2(b-y,a-x),shin:beta-Math.atan2(l-b,j-a)};
  }
  function propulseTalonPose(p,t,span,ground,air){
    const [cx,cy,gain,centre]=p.balance;
    const pitch=gain*(1.61*Math.sin(2*t-.7)+.63*Math.sin(t+.36))*Math.PI/180;
    const x=cx+gain*.83*Math.sin(2*t+.2),y=cy+centre+gain*1.65*Math.cos(2*t);
    const co=Math.cos(pitch),si=Math.sin(pitch);
    const steps=p.legs.map(leg=>{
      const dx=leg.points[0]-cx,dy=leg.points[1]-cy;
      const step=propulseTalonStep(leg,x+dx*co-dy*si,y+dx*si+dy*co,air?0:t,span,ground);
      return air?root.CQC_ENVOL.talon(step,air,dx>0,strideTurn):step;
    });
    if(!p.gun){
      const arms=p.arms.map(arm=>propulseSwing(arm,t));
      return {x,y,pitch,steps,arms};
    }
    const aim=-.65*pitch+.044*Math.sin(t-.16);
    const u=p.arms[1].points[4],v=p.arms[1].points[5];
    const triggerX=u+.94*Math.sin(t+.53),triggerY=v-.6*Math.cos(2*t);
    const arms=p.arms.map(({points})=>{
      const dx=points[4]-u,dy=points[5]-v;
      return propulseLink(points,points[0],points[1],
        triggerX+dx*Math.cos(aim)-dy*Math.sin(aim),triggerY+dx*Math.sin(aim)+dy*Math.cos(aim));
    });
    return {x,y,pitch,steps,arms,aim,triggerX,triggerY};
  }
  // With the hands free, the shoulders counter the advancing leg. The
  // forearm and open fingers trail by different amounts on each silhouette.
  function propulseSwing(arm,t){
    const [x,y,a,b,h,k]=arm.points,[drive,curl,wrist,delay]=arm.swing;
    const r=Math.PI/180,q=t+delay;
    const upper=drive*r*(.88*Math.cos(q)+.19*Math.sin(2*q-.27));
    const lower=.71*upper+curl*r*Math.cos(q-.55);
    const hand=lower+wrist*r*Math.sin(q-.76);
    const j=x+(a-x)*Math.cos(upper)-(b-y)*Math.sin(upper);
    const l=y+(a-x)*Math.sin(upper)+(b-y)*Math.cos(upper);
    const u=j+(h-a)*Math.cos(lower)-(k-b)*Math.sin(lower);
    const v=l+(h-a)*Math.sin(lower)+(k-b)*Math.cos(lower);
    return {x,y,j,l,u,v,upper,lower,hand};
  }
  function propulseTalon(ink,p,t,span,ground,limbs,base){
    const {c,paint}=ink;
    const {x,y,pitch,steps,arms,aim,triggerX,triggerY}=propulseTalonPose(p,t,span,ground,ink.air);
    function piece(path,a,b,angle,u=a,v=b){
      c.save();propulsePivot(c,a,b,angle,u,v);
      propulseCut(c,path);paint();c.restore();
    }
    function torso(){propulsePivot(c,p.balance[0],p.balance[1],pitch,x,y);}
    function sleeve(i){
      const arm=p.arms[i],[a,b,j,l,u,v]=arm.points,link=arms[i];
      piece(arm.upper,a,b,link.upper);
      piece(arm.lower,j,l,link.lower,link.j,link.l);
      if(arm.hand)piece(arm.hand,u,v,link.hand,link.u,link.v);
    }
    const [ax,ay,sweep,offset]=p.spar;
    c.save();torso();
    propulsePivot(c,ax,ay,sweep*Math.PI/180*(.84*Math.sin(t+offset)+.27*Math.sin(2*t+.79)));
    propulseMachine(ink,p.pack,t);c.restore();
    for(let i=0;i<p.legs.length;i++){
      const leg=p.legs[i],[a,b,j,l,u,v]=leg.points;
      const {hx,hy,kx,ky,mx,my,tx,level,upper,shin,angle}=steps[i];
      if(leg.spur)piece(leg.spur,j,l,.52*shin+.48*upper,kx,ky);
      piece(leg.blade,u,v,angle,mx,my);
      piece(leg.shin,j,l,shin,kx,ky);
      piece(leg.upper,a,b,upper,hx,hy);
      if(base)limbs.push([base.e+base.a*hx,base.f+base.d*hy,
        base.e+base.a*kx,base.f+base.d*ky,base.e+base.a*tx,base.f+base.d*level]);
    }
    c.save();torso();
    const datum=base&&c.getTransform();
    if(!p.gun)sleeve(0);
    propulseBack(ink,p.stay);
    const [neckX,neckY,...visor]=p.head;
    c.save();propulseCut(c,p.chest);propulseCut(c,p.clear,true);propulseCut(c,visor,true);paint();c.restore();
    piece(visor,neckX,neckY,-.58*pitch+.014*Math.sin(t-.48));
    // Both hands solve to points on the same rigid weapon. The rear
    // arm passes behind the barrel and the forward grip occludes it.
    if(p.gun){
      sleeve(0);
      piece(p.gun,p.arms[1].points[4],p.arms[1].points[5],aim,triggerX,triggerY);
    }
    if(p.armour)propulseMachine(ink,p.armour,t);
    sleeve(1);
    if(p.cover)propulseMachine(ink,p.cover,t);
    c.restore();return datum;
  }
  // Each walk owns a set of rigid chains cut from the same painted cell.
  // Joints are triples (x, y, hinge radius). A radius of zero at the end
  // identifies a pointed contact, such as a blade, without a separate paw.
  function faunaPose(rig,phase,ground){
    const [rise,bob,tilt,delay,stance,legs]=rig[6].fauna;
    const turn=Math.PI*2,u=phase-Math.floor(phase),travel=4*rig[0];
    const y=rise+bob*Math.cos(turn*(2*u+delay));
    const pitch=tilt*Math.PI/180*Math.sin(turn*(2*u+delay));
    const co=Math.cos(pitch),si=Math.sin(pitch);
    function solve(x,y,tx,ty,a,b,sign){
      const vx=tx-x,vy=ty-y,d=Math.hypot(vx,vy);
      const h=(a*a+d*d-b*b)/(2*d),k=sign*Math.sqrt(Math.max(0,a*a-h*h));
      return [x+(h*vx+k*vy)/d,y+(h*vy-k*vx)/d];
    }
    const chains=legs.map(([points,,start,mid,angle,depth,lift,roll,bend,flex,,,ox=0,oy=0])=>{
      const t=(u+start)%1,s=Math.max(0,(t-stance)/(1-stance));
      // World travel cancels out at the planted paw. Begin and end the
      // return at that same velocity, with zero vertical speed at contact.
      const k=Math.sin(Math.PI*s)**2;
      const tx=mid+travel*(.5*stance-t+s*s*(3-2*s)),ty=ground-depth-lift*k;
      const dx=points[0]+ox-100,dy=points[1]+oy-100;
      const hx=100+dx*co-dy*si,hy=100+dx*si+dy*co+y;
      const length=j=>Math.hypot(points[j+3]-points[j],points[j+4]-points[j+1]);
      const a=length(0),b=length(3);
      let joints;
      if(points.length===12){
        // A hock and a knee fold in opposite directions. Distribute flexion
        // between them while keeping thigh, shin and pastern lengths fixed.
        const c=length(6),d=Math.hypot(tx-hx,ty-hy);
        const ac=a+b-Math.abs(flex)*(a+b+c-d);
        const span=Math.min(a+b,d+c,Math.max(ac,Math.abs(a-b),Math.abs(d-c)));
        const [jx,jy]=solve(hx,hy,tx,ty,span,c,Math.sign(flex));
        joints=[hx,hy,...solve(hx,hy,jx,jy,a,b,bend),jx,jy,tx,ty];
      }else joints=[hx,hy,...solve(hx,hy,tx,ty,a,b,bend),tx,ty];
      return {joints,paw:(angle+roll*k)*Math.PI/180};
    });
    return {y,pitch,chains};
  }
  const faunaWindows=new WeakMap();
  function faunaDraw(c,img,frame,rig,phase,factor,motion,air){
    const [sx,sy,w,h]=frame.rect,scale=h/200,width=w/scale,left=100-width*.5;
    const ground=frame.pivot[1]*200,x=left+width*frame.pivot[0];
    const [rise,bob,,,,legs,parts,keep]=rig[6].fauna;
    const cycle=phase-Math.floor(phase);
    const {y,pitch,chains}=air?
      root.CQC_ENVOL.fauna(rig[6].fauna,air,strideTurn,ground):
      faunaPose(rig,phase,ground);
    c.save();
    c.scale(scale*factor,scale*factor);c.translate(-x,-ground);
    const base=motion&&c.getTransform?.();
    // Keep repeated samples local to the moving part, especially on an
    // atlas where each hand, cable or hoof occupies just a few texels.
    function ink(shape){
      let box=faunaWindows.get(shape);
      if(!box||box[4]!==w||box[5]!==h){
        let l=w,t=h,r=0,b=0;
        for(let j=0;j<shape.length;j+=2){
          const x=(shape[j]-left)*scale,y=shape[j+1]*scale;
          l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
        }
        // All these cells have five or more edge texels with alpha <=20.
        // Leave three texels to keep filtering off neighbouring atlas art.
        l=Math.max(3,Math.floor(l)-2);t=Math.max(3,Math.floor(t)-2);
        box=[l,t,Math.min(w-3,Math.ceil(r)+2)-l,Math.min(h-3,Math.ceil(b)+2)-t,w,h];
        faunaWindows.set(shape,box);
      }
      const [x,y,a,b]=box;
      c.drawImage(img,sx+x,sy+y,a,b,left+x/scale,y/scale,a/scale,b/scale);
    }
    function outline(shape){
      c.moveTo(shape[0],shape[1]);
      for(let j=2;j<shape.length;j+=2)c.lineTo(shape[j],shape[j+1]);
      c.closePath();
    }
    function place(){
      c.translate(100,100+y);c.rotate(pitch);c.translate(-100,-100);
    }
    function cut(ax,ay,theta,r,hoof){
      c.translate(ax,ay);c.rotate(theta);
      c.beginPath();c.arc(0,0,r,Math.PI*.5,Math.PI*1.5);
      if(hoof){
        c.lineTo(0,-500);c.lineTo(500,-500);c.lineTo(500,500);c.lineTo(0,500);
      }else{
        c.lineTo(r*.45,-r*1.13);c.lineTo(r*.68,-r*1.8);
        c.lineTo(r*.68,-500);c.lineTo(500,-500);c.lineTo(500,500);
        c.lineTo(r*.68,500);c.lineTo(r*.68,r*1.8);c.lineTo(r*.45,r*1.13);
      }
      c.closePath();c.clip();
      c.rotate(-theta);c.translate(-ax,-ay);
    }
    function sleeve(x1,y1,r,x2,y2,v){
      const a=Math.atan2(y2-y1,x2-x1)-Math.PI/2;
      c.beginPath();c.arc(x2,y2,v,a,a+Math.PI);c.arc(x1,y1,r,a+Math.PI,a+Math.PI*2);c.closePath();
    }
    function underlay(i){
      const [points,,,,,,,,,,shade]=legs[i];
      const {joints}=chains[i],end=points.length-3;
      // The seam under a pivot shares the local material of its limb.
      c.fillStyle='#'+shade.toString(16).padStart(6,'0');
      for(let j=0;j<end;j+=3){
        const k=j/3*2,r=points[j+2]*.31,v=points[j+5]*.31;
        const x1=joints[k],y1=joints[k+1],x2=joints[k+2],y2=joints[k+3];
        // A scythe curves away from the straight line to its point.
        // Close only its hinge to keep the blade's inner edge open.
        if(!v)continue;
        sleeve(x1,y1,r,x2,y2,v);c.fill();
      }
    }
    function mount(i,j){
      const points=legs[i][0],{joints,paw}=chains[i],k=j/3*2;
      const a=j===points.length-3?paw:Math.atan2(joints[k+3]-joints[k+1],joints[k+2]-joints[k])-
        Math.atan2(points[j+4]-points[j+1],points[j+3]-points[j]);
      c.translate(joints[k],joints[k+1]);c.rotate(a);c.translate(-points[j],-points[j+1]);
    }
    function limb(i){
      const [points,shape,,,,,,,,,,flags]=legs[i];
      const end=points.length-3;
      c.save();
      if((flags&2)&&'filter' in c)c.filter='brightness(.71)';
      const angle=j=>Math.atan2(points[j+4]-points[j+1],points[j+3]-points[j]);
      function bevel(j){
        const a=angle(j-3),b=j===end?((flags&8?90:0)-legs[i][4])*Math.PI/180:angle(j);
        const weight=j===end&&!(flags&8) ? .28 : .5;
        return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*weight;
      }
      for(let j=end;j>=0;j-=3){
        if(j===end&&!points[j+2])continue;
        c.save();mount(i,j);
        c.beginPath();outline(shape);c.clip();
        if((flags&16)&&j===end){
          c.beginPath();c.arc(points[j],points[j+1],points[j+2],0,Math.PI*2);c.clip();
        }else if((flags&48)&&points[j+5]){
          // Rounded limbs meet in overlapping sockets. Clipping to each
          // segment keeps the coat above a knee from following its shin.
          sleeve(points[j],points[j+1],points[j+2],points[j+3],points[j+4],points[j+5]);
          c.clip();
        }else{
          if(j)cut(points[j],points[j+1],bevel(j),points[j+2],j===end);
          if(j+3<end||(j+3===end&&points[end+2]))cut(points[j+3],points[j+4],bevel(j+3)+Math.PI,points[j+5]);
        }
        ink(shape);c.restore();
      }
      c.restore();
    }
    // Downstream links inherit the carrier's pivot. Negative parents
    // address the four slots on a leg, e.g. for a blade on the shin.
    function pivot([px,py,,swing,speed,lag,,,parent]){
      if(speed<0&&air){
        place();
        c.translate(px,py);c.rotate(-pitch+air.delta*.16);c.translate(-px,-py);
        return;
      }
      if(speed<0){
        // A bird steadies its gaze through the support phase, then moves
        // its head forward. Two harmonics cancel the ground speed at mid-
        // hold without the head inheriting the rocking of the shoulders.
        const turn=2*Math.PI,t=turn*(lag-speed*cycle);
        const hold=4/3*Math.sin(t)-Math.sin(2*t)/6;
        const dx=4*rig[0]*hold/(turn*speed),dy=rise+.58*bob*Math.cos(t);
        c.translate(px+dx,py+dy);c.rotate(swing*Math.PI/180*Math.sin(t));c.translate(-px,-py);
        return;
      }
      if(parent==null)place();
      else if(parent<0)mount((-parent-1)>>2,3*((-parent-1)&3));
      else pivot(parts[parent]);
      if(swing){
        c.translate(px,py);c.rotate(swing*Math.PI/180*Math.sin(Math.PI*2*(cycle*speed+lag)));
        c.translate(-px,-py);
      }
    }
    function part(piece){
      const shape=piece[6],offset=piece[9];
      c.save();pivot(piece);
      // Extend a hidden root with its own local material under the joint.
      if(offset)c.translate(offset[0],offset[1]);
      c.beginPath();outline(shape);c.clip();ink(shape);c.restore();
    }
    for(let i=0;i<legs.length;i++)underlay(i);
    for(const p of parts)if(p[7])part(p);
    for(let i=0;i<legs.length;i++)if((legs[i][11]&5)===1)limb(i);
    for(let i=0;i<legs.length;i++)if(legs[i][11]&4)limb(i);
    c.save();place();
    if(base){
      const m=c.getTransform(),limbs=chains.map(({joints:p})=>{
        const limb=[];
        for(const j of [0,2,p.length-2]){
          limb.push(base.e+base.a*p[j]+base.c*p[j+1],base.f+base.b*p[j]+base.d*p[j+1]);
        }
        return limb;
      });
      const cyclesPerTick=motion.velocityX/(4*rig[0]*motion.nativeWorldScale*factor*scale);
      strideBounds.set(motion,{phase,cyclesPerTick,limbs,radius:rig[1]*Math.hypot(base.a,base.b),
        left:m.e+m.a*left+m.c*100,right:m.e+m.a*(left+width)+m.c*100,top:m.f+m.b*100,height:200*m.d});
    }
    for(const shape of keep){
      c.save();c.beginPath();outline(shape);c.clip();ink(shape);c.restore();
    }
    c.restore();
    for(let i=0;i<legs.length;i++)if(!(legs[i][11]&1))limb(i);
    for(const p of parts)if(!p[7])part(p);
    c.restore();
  }
  // Some source poses move at ground level. Weight passes from a knee
  // to a palm, or from the seated hip to a heel, instead of two boots.
  function bracePose(rig,phase,ground,air){
    const support=rig[6].brace,{axis,knee,seat,limbs}=support;
    const turn=(phase-Math.floor(phase))*Math.PI*2;
    const lean=axis[3]+axis[4]*Math.sin(turn-.23);
    function transfer(start,x,y,h,lift){
      if(air)return [x+(x-axis[0])*.042*air.fold,ground-h-.63*lift*air.toe];
      const t=phase+start-Math.floor(phase+start),s=Math.max(0,(t-.55)/.45);
      const advance=rig[0]*(1.1-4*t+4*s*s*s*(10+s*(-15+6*s)));
      return [x+advance,ground-h-lift*Math.sin(Math.PI*s)**2];
    }
    const parts={},chains=[];
    const direction=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
    const length=(a,b)=>Math.hypot(b[1]-a[1],b[0]-a[0]);
    function link(name,a,b,u,v){
      parts[name]=[a,u,direction(u,v)-direction(a,b)];
    }
    let center;
    if(knee){
      const end=transfer(0,...knee);
      const rise=Math.sqrt(length(axis,knee)**2-(end[0]-axis[0])**2);
      center=[axis[0],end[1]-rise];
      link('thigh',axis,knee,center,end);
      parts.shin=[knee,end,0];
      chains.push([center,end,end]);
    }else if(seat)center=transfer(0,axis[0],axis[1],axis[2],seat);
    else center=[axis[0],ground-axis[2]+2.7*Math.cos(turn*2-.45)];
    parts.body=[axis,center,lean];
    if(seat)parts.fold=[axis,transfer(0,axis[0],axis[1],support.fold,seat),0];
    for(const [name,start,sx,sy,ex,ey,gx,gy,h,lift] of limbs){
      const a=[sx,sy],b=[ex,ey],p=[gx,gy];
      const u=strideTurn(axis,a,center,lean),carry=parts[start];
      const target=carry?strideTurn(carry[0],p,carry[1],carry[2]):transfer(start,gx,gy,h,lift);
      const sign=-Math.sign((gx-sx)*(ey-sy)-(gy-sy)*(ex-sx));
      const v=strideHinge(u,target,length(a,b),length(b,p),sign);
      link(name+'1',a,b,u,v);
      link(name+'2',b,p,v,target);
      parts[name]=[p,target,carry?.[2]||0];
      chains.push([u,v,target]);
    }
    for(const [name,owner,x,y,swing,delay,rest=0]of support.props||[]){
      const [a,b,r]=parts[owner],p=[x,y];
      parts[name]=[p,strideTurn(a,p,b,r),r+rest+swing*Math.sin(turn-delay)];
    }
    return {parts,chains,lean,center,turn};
  }
  function braceDraw(c,img,frame,rig,phase,factor,motion,air){
    const [x,y,w,h]=frame.rect,scale=h/200,width=w/scale,left=100-width*.5;
    const ground=frame.pivot[1]*200;
    const {parts,chains}=rig[6].gown?gownPose(rig,phase,ground,air):bracePose(rig,phase,ground,air);
    c.save();
    c.scale(scale*factor,scale*factor);c.translate(-left-frame.pivot[0]*width,-ground);
    const base=motion&&c.getTransform?.();
    for(const [id,path,dx=0,dy=0] of rig[6].gown||rig[6].brace.plates){
      const [a,b,angle]=parts[id];
      c.save();c.translate(b[0],b[1]);c.rotate(angle);c.translate(-a[0],-a[1]);
      c.beginPath();c.moveTo(path[0],path[1]);
      for(let j=2;j<path.length;j+=2)c.lineTo(path[j],path[j+1]);
      c.closePath();c.clip();strideTile(c,img,frame,dx,dy);
      c.restore();
    }
    if(base){
      const limbs=chains.map(bones=>bones.flatMap(([x,y])=>[
        base.e+base.a*x+base.c*y,base.f+base.b*x+base.d*y
      ]));
      const [a,b,angle]=parts.body;
      c.translate(b[0],b[1]);c.rotate(angle);c.translate(-a[0],-a[1]);
      const m=c.getTransform(),cyclesPerTick=motion.velocityX/(4*rig[0]*motion.nativeWorldScale*factor*scale);
      strideBounds.set(motion,{phase,cyclesPerTick,limbs,radius:rig[1]*Math.abs(base.a),
        left:m.e+m.a*left+m.c*100,right:m.e+m.a*(left+width)+m.c*100,top:m.f+m.b*100,height:200*m.d});
    }
    c.restore();
  }
  // Beneath the gown the boots still use the same heel-to-toe contacts.
  // The train hangs from the waist. The lifted panels attach to the
  // supporting hand while the inner facing clears the passing knee.
  function gownPose(rig,phase,ground,air){
    const t=(phase-Math.floor(phase))*Math.PI*2;
    const {body,joints}=air?root.CQC_ENVOL.tuck(rig,walkBones(rig,0,ground),air):walkBones(rig,phase,ground);
    const waist=[123,81],center=[123,81+body],lean=air?air.lean*.38:.018*Math.sin(t-.36);
    const turn=origin=>strideTurn(waist,origin,center,lean);
    const elbow=[104,73],b=turn(elbow),hand=[127,102];
    const arm=lean-.068+.064*Math.cos(t)+.027*Math.sin(2*t);
    const lift=strideTurn(elbow,hand,b,arm);
    const advance=(joints[1].jx-joints[0].jx)/64;
    const parts={
      body:[waist,center,lean],sleeve:[elbow,b,arm],
      flowers:[[139,67],turn([139,67]),lean+.13*Math.sin(t+.22)],
      skirt:[waist,center,.012+.025*Math.sin(t+.8)],
      train:[waist,center,.012+.011*Math.sin(t+.15)],
      front:[hand,lift,-.012-.081*advance],
      lift:[hand,lift,-.024-.05*advance],
      satin:[waist,center,-.055+.038*Math.sin(t-.65)],
    };
    const chains=joints.map(({hx,hy,jx,jy,tx,ty,pitch},i)=>{
      parts[i?'shoe':'other']=[[162,184],[tx,ty+body],pitch];
      return [[hx,hy+body],[jx,jy+body],[tx,ty+body]];
    });
    return {parts,chains};
  }
  function walkDraw(c,img,frame,rig,phase,factor,motion,air){
    if(rig[6]?.metal)return metalDraw(c,img,frame,rig,phase,factor,motion,air);
    if(rig[6]?.propulse)return propulseDraw(c,img,frame,rig,phase,factor,motion,air);
    if(rig[6]?.fauna)return faunaDraw(c,img,frame,rig,phase,factor,motion,air);
    if(rig[6]?.brace||rig[6]?.gown)return braceDraw(c,img,frame,rig,phase,factor,motion,air);
    const [x,y,w,h]=frame.rect,scale=h/200,width=w/scale,left=100-width*.5;
    const [,knee,ankle,hem,split,legs,{cane,shaft,trim,arms,lining}={}]=rig;
    const [sourceX,py]=frame.pivot;
    const px=rig[6]?.reverse?1-sourceX:sourceX;
    const {body,joints}=air?
      root.CQC_ENVOL.tuck(rig,walkBones(rig,0,200*py),air):walkBones(rig,phase,200*py);
    c.save();
    const reverse=rig[6]?.reverse;
    c.scale((reverse?-1:1)*scale*factor,scale*factor);c.translate(-left-px*width,body-200*py);
    const {gear,roll,staff,inset,back=0,threads,liningCuts}=rig[6]||{};
    // A few source atlases face left. Solve their joints in the same
    // forward system and undo that normalisation only when sampling.
    const paint=()=>{
      if(reverse){c.save();c.translate(200,0);c.scale(-1,1);}
      strideTile(c,img,frame);
      if(reverse)c.restore();
    };
    function contour(part){
      c.moveTo(part[3],part[4]);
      for(let j=5;j<part.length;j+=2)c.lineTo(part[j],part[j+1]);
      c.closePath();
    }
    const piece=!gear&&!staff?paint:()=>{
      // A prop may hide two different materials. Extend the adjacent
      // plate or cloth under that prop before the separate layers move.
      if(inset)for(const patch of inset){
        const [dx,dy,x,y]=patch;
        c.save();c.beginPath();c.moveTo(x,y);
        for(let i=4;i<patch.length;i+=2)c.lineTo(patch[i],patch[i+1]);
        c.closePath();c.clip();c.translate(dx,dy);paint();c.restore();
      }
      c.save();
      if(staff)for(let i=8;i<10;i++){
        c.beginPath();c.rect(-80,-10,370,230);c.moveTo(staff[i][0],staff[i][1]);line(staff[i]);c.closePath();c.clip('evenodd');
      }
      if(gear)for(const part of gear){
        c.beginPath();c.rect(-80,-10,370,230);contour(part);c.clip('evenodd');
      }
      paint();c.restore();
    };
    // Keep the entire painted contour. The two sides of each hinge
    // share only a small disc, so a rounded toe cannot follow the shin.
    function kneeCut(kx,ky,hx,hy,ax,ay,lower){
      const theta=Math.atan2(ay-hy,ax-hx)-Math.PI/2;
      c.translate(kx,ky);c.rotate(theta);
      c.beginPath();c.rect(-300,lower?-.5:-300,600,300.5);
      c.moveTo(knee,0);c.arc(0,0,knee,0,Math.PI*2);c.clip();
      c.rotate(-theta);c.translate(-kx,-ky);
    }
    function bootCut(ax,ay,pitch,boot){
      c.translate(ax,ay);c.rotate(pitch);
      const side=boot?1:-1,tip=pitch>1?16:10;
      c.beginPath();c.moveTo(-300,-side*.5);
      c.lineTo(ankle*.64,-side*.5);c.lineTo(ankle*1.95,-tip-side*.5);
      c.lineTo(300,-tip-side*.5);c.lineTo(300,300*side);c.lineTo(-300,300*side);c.closePath();
      c.moveTo(ankle,0);c.arc(0,0,ankle,0,side*Math.PI*2,!boot);c.clip();
      c.rotate(-pitch);c.translate(-ax,-ay);
    }
    function line(points){
      for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
    }
    function shirt(edge){
      c.beginPath();c.moveTo(-50,edge);c.lineTo(-50,hem[1]);line(hem);
      if(shaft&&edge>0)line(shaft);
      const end=cane?(edge<0?cane[5]:shaft.at(-1)):hem.at(-1);
      c.lineTo(250,end);c.lineTo(250,edge);c.closePath();
      if(edge<0){
        const [p,q]=joints,r=rig[6]?.cap??knee*1.4,front=rig[6]?.waist??r;
        c.moveTo(q.hx+front,q.hy);c.arc(q.hx,q.hy,front,0,-Math.PI*2,true);
        c.moveTo(p.hx+r,p.hy);c.arc(p.hx,p.hy,r,0,-Math.PI*2,true);
        const band=Math.min(knee,front);
        c.moveTo(p.hx,p.hy-band);c.lineTo(p.hx,p.hy+band);
        c.lineTo(q.hx,q.hy+band);c.lineTo(q.hx,q.hy-band);c.closePath();
      }
      c.clip();
    }
    function link(x1,y1,r1,x2,y2,r2){
      const q=Math.atan2(y2-y1,x2-x1)-Math.PI/2;
      c.beginPath();c.arc(x2,y2,r2,q,q+Math.PI);c.arc(x1,y1,r1,q+Math.PI,q+Math.PI*2);
      c.closePath();
    }
    const centerX=(legs[0][0]+legs[1][0])*.5,centerY=(legs[0][1]+legs[1][1])*.5;
    const weight=rig[6]?.balance?.[3]??1;
    let lean=air?air.lean*weight:weight*(.017*Math.cos(phase*2*Math.PI)+.008*Math.sin(phase*4*Math.PI));
    // A sword, rifle or trailing hem can cross more than one limb. It
    // pivots once with its carrier, never once for each passing knee.
    // Paint the outermost layer last. A carried blade can lie across
    // a trailing coat, so remove that blade from the coat itself too.
    function layer(i){
      const part=gear[i],[ex,ey,degrees]=part;
      // Preserve the material immediately under the sleeve at its pivot.
      // It belongs to the upper arm and turns only with the shoulders.
      const seam=rig[6].sleeves?.[i];
      if(seam){
        c.save();c.beginPath();c.arc(ex,ey,seam,0,Math.PI*2);c.clip();paint();c.restore();
      }
      c.save();c.translate(ex,ey);
      let angle=(1-Math.cos(phase*2*Math.PI))*Math.PI/360*degrees;
      // A low trailing tentacle or knuckle can brush the ground. Limit
      // its rotation at the joint, leaving the planted feet unchanged.
      const edge=rig[6].clear?.[i];
      if(edge){
        const [tx,ty]=edge,dx=tx-ex,dy=ty-ey,length=Math.hypot(dx,dy);
        const limit=200*py-body-centerY-Math.cos(lean)*(ey-centerY)-Math.sin(lean)*(ex-centerX);
        const a=lean+angle,h=dx*Math.sin(a)+dy*Math.cos(a);
        if(h>limit){
          const tilt=Math.acos(Math.max(-1,Math.min(1,limit/length)));
          const side=Math.sign(dx*Math.cos(a)-dy*Math.sin(a));
          angle-=side*(tilt-Math.acos(Math.max(-1,Math.min(1,h/length))));
        }
      }
      c.rotate(angle);
      c.translate(-ex,-ey);
      // The strings rotate with the puppet about the fixed controller.
      if(threads?.[i]){
        c.strokeStyle='rgba(36,31,32,.85)';c.lineWidth=1.15;
        c.beginPath();
        for(const [x,y] of threads[i]){c.moveTo(ex,ey);c.lineTo(x,y);}
        c.stroke();
      }
      const {folds,underlap}=rig[6];
      // The leading leg may hide a strip across two panels of the same
      // cloak. Its underlap continues behind that leg as the foot lifts.
      if(underlap?.[i]){
        const [dx,dy,x,y,...points]=underlap[i];
        c.save();c.beginPath();c.moveTo(x,y);line(points);c.closePath();c.clip();
        c.translate(dx,dy);paint();c.restore();
      }
      c.beginPath();contour(part);c.clip();
      const fold=folds?.[i];
      // The portion of an overcoat hidden by a moving prop is continued
      // from its neighbouring material, in the space of the coat.
      if(fold){
        const [dx,dy,x,y]=fold;
        c.save();c.beginPath();c.moveTo(x,y);
        for(let k=4;k<fold.length;k+=2)c.lineTo(fold[k],fold[k+1]);
        c.closePath();c.clip();c.translate(dx,dy);paint();c.restore();
      }
      for(let j=0;j<i;j++){
        c.beginPath();c.rect(-80,-10,370,230);contour(gear[j]);c.clip('evenodd');
      }
      paint();c.restore();
    }
    // A strip of the original material stays behind each interior seam.
    // These are islands under the sleeve or coat, clear of the free edge.
    const weave=rig[6]?.weave;
    if(weave){
      c.save();c.translate(centerX,centerY);c.rotate(lean);c.translate(-centerX,-centerY);
      c.beginPath();
      for(const path of weave){c.moveTo(path[0],path[1]);line(path);c.closePath();}
      c.clip();paint();c.restore();
    }
    if(back){
      c.save();c.translate(centerX,centerY);c.rotate(lean);c.translate(-centerX,-centerY);
      for(let j=gear.length-1;j>=gear.length-back;j--)layer(j);
      c.restore();
    }
    const support=staff&&(air?root.CQC_ENVOL.staff(rig,lean,air,strideTurn):staffPose(rig,phase,200*py,body,lean));
    if(staff){
      c.save();c.translate(support.hx,support.hy);c.rotate(support.handle);
      c.translate(-staff[2],-staff[3]);
      c.save();c.beginPath();c.moveTo(staff[9][0],staff[9][1]);line(staff[9]);c.clip();paint();c.restore();
      if(staff[10]){
        // In the source the toe hides a short run of the shaft.
        const [x,y,w,h]=staff[10];
        c.beginPath();c.rect(x,y-.5,w,h);c.clip();c.translate(h*(staff[4]-staff[2])/(staff[5]-staff[3]),h);
        paint();
      }
      c.restore();
    }
    if(cane){
      // A third rigid support. Its tip travels with the far foot. The
      // shoulder follows the grip through the arc, even on a short step.
      const [gx,gy,fx,fy,r,,occluded]=cane;
      const dx=air?fx-gx:joints[0].dx+(fx-gx)*.28;
      const dy=Math.sqrt((fx-gx)**2+(fy-gy)**2-dx**2);
      const handY=200*py-body-1.2-3*joints[0].lift-dy;
      c.save();
      if(air){
        const center=[centerX,centerY],grip=strideTurn(center,[gx,gy],center,lean);
        c.translate(...grip);c.rotate(.19*air.trail-.14*air.land);
      }else{
        lean=Math.max(-.065,Math.min(.065,(handY-gy)/(gx-centerX)));
        c.translate(gx,handY);c.rotate(Math.atan2(dy,dx)-Math.atan2(fy-gy,fx-gx));
      }
      c.translate(-gx,-gy);
      c.beginPath();c.moveTo(gx-r,gy);line([gx+r,gy,fx+r,fy+1,fx-r,fy+1]);c.closePath();c.clip();
      piece();
      if(occluded){
        // The paw originally crossed the cane. Continue its shaft behind
        // the toe using the immediately preceding section of the same cane.
        const length=fy-occluded-4;
        c.beginPath();c.rect(fx-2*r,occluded,4*r,length);c.clip();
        c.translate(length*(fx-gx)/(fy-gy),length);piece();
      }
      c.restore();
    }
    for(let i=0;i<2;i++){
      if(joints[i].partial)continue;
      const {hx,hy,kx,ky,ax,ay,upper,lower,pitch,tx,ty,jx,jy,color}=joints[i];
      const edge=i?250:-50;
      const ankleAngle=-legs[i][6]*Math.PI/180;
      // A coat, sword or pistol can hide part of a leg in the source.
      // Keep that narrow seam in the shade of its own trouser material.
      c.fillStyle='#'+color.toString(16).padStart(6,'0');
      // When the source coat hides a link, carry the material of its
      // visible counterpart behind the cut, with the same rigid rotation.
      function underlay(ax,ay,bx,by,part){
        c.fill();
        if(!liningCuts?.[part])return;
        const [u,v,s,t]=liningCuts[part];
        c.save();c.clip();c.translate((ax+bx)/2,(ay+by)/2);
        c.rotate(Math.atan2(by-ay,bx-ax)-Math.atan2(t-v,s-u));
        c.translate(-(u+s)/2,-(v+t)/2);paint();c.restore();
      }
      link(hx,hy,knee*.84,jx,jy,knee*.73);underlay(hx,hy,jx,jy,2*i);
      link(jx,jy,knee*.73,tx,ty,ankle*.75);underlay(jx,jy,tx,ty,2*i+1);
      if(!i&&lining){
        const [cx,cy,r,up,down]=lining;
        c.save();c.clip();c.translate(jx,jy);
        c.rotate(Math.atan2(ty-jy,tx-jx)-Math.PI/2);
        c.drawImage(img,x+(cx-r-left)*scale,y+(cy-up)*scale,2*r*scale,(up+down)*scale,
          -r,-up,2*r,up+down);
        c.restore();
      }
      function segment(dx,dy,angle,rx,ry){
        c.save();c.translate(dx,dy);c.rotate(angle);c.translate(-rx,-ry);
        shirt(220);
        c.beginPath();c.moveTo(edge,-5);c.lineTo(split[0],-5);line(split);
        c.lineTo(split.at(-2),220);c.lineTo(edge,220);c.closePath();c.clip();
      }
      segment(tx,ty,pitch,ax,ay);
      if(roll)bootCut(ax,ay,ankleAngle,true);
      else{
        c.translate(ax,ay);c.rotate(ankleAngle);
        c.beginPath();c.rect(-ankle*2,-1,70,legs[i][7]+1);c.moveTo(ankle,0);c.arc(0,0,ankle,0,2*Math.PI);
        c.clip();c.rotate(-ankleAngle);c.translate(-ax,-ay);
      }
      piece();
      const skates=rig[6]?.skates;
      if(skates){
        const [radius]=skates,points=skates[4+i];
        // The hub follows the skate, so include its travel relative to
        // the hips. The world distance per cycle is a whole number of turns.
        const spin=(4*rig[0]*(phase-Math.floor(phase))+tx-hx)/radius;
        for(let n=0;n<points.length;n+=2){
          const x=points[n],y=points[n+1];
          c.save();c.beginPath();c.arc(x,y,radius*.79,0,Math.PI*2);c.clip();
          c.translate(x,y);c.rotate(spin);c.translate(-x,-y);paint();c.restore();
        }
      }
      c.restore();
      segment(jx,jy,lower,kx,ky);
      if(roll){
        kneeCut(kx,ky,hx,hy,ax,ay,true);bootCut(ax,ay,ankleAngle,false);
      }else{
        link(kx,ky,knee+1,ax,ay,Math.min(ankle+3,legs[i][7]));c.clip();
      }
      piece();c.restore();
      segment(hx,hy,upper,hx,hy);
      if(roll)kneeCut(kx,ky,hx,hy,ax,ay,false);
      else{link(hx,hy,knee*1.3,kx,ky,knee+.5);c.clip();}
      piece();c.restore();
    }
    if(staff){
      c.save();c.translate(support.x,support.y);c.rotate(support.elbow);
      c.translate(-staff[0],-staff[1]);
      c.beginPath();c.moveTo(staff[8][0],staff[8][1]);line(staff[8]);c.clip();paint();c.restore();
    }
    const base=motion&&c.getTransform?.();
    c.translate(centerX,centerY);c.rotate(lean);c.translate(-centerX,-centerY);
    if(base){
      const m=c.getTransform();
      // Accessory anchors refer to the unbent cell, not to the changing
      // width of a passing stride. Carry the original datum with the torso.
      const limbs=joints.filter(j=>!j.partial).map(({hx,hy,jx,jy,tx,ty})=>[
        base.e+base.a*hx,base.f+base.d*hy,base.e+base.a*jx,base.f+base.d*jy,
        base.e+base.a*tx,base.f+base.d*ty
      ]);
      const cyclesPerTick=motion.velocityX/(4*rig[0]*motion.nativeWorldScale*factor*scale);
      strideBounds.set(motion,{phase,cyclesPerTick,limbs,radius:knee*Math.abs(base.a),
        left:m.e+m.a*left+m.c*100,right:m.e+m.a*(left+width)+m.c*100,top:m.f+m.b*100,height:200*m.d});
    }
    if(trim){
      // A stray mark above the ear is outside this cell's silhouette.
      c.beginPath();c.moveTo(trim[0],0);line([250,0,250,200,-50,200,-50,trim[1],trim[0],trim[1]]);
      c.closePath();c.clip();
    }
    if(arms){
      // Rotate the forearm and its prop about the elbow, never the loose
      // prop alone. Clip its original contour out of the jacket first.
      function sleeve(arm){
        c.moveTo(arm[4],arm[5]);
        for(let i=6;i<arm.length;i+=2)c.lineTo(arm[i],arm[i+1]);
        c.closePath();
      }
      c.save();shirt(-5);c.beginPath();c.rect(-50,-5,300,220);
      for(const arm of arms)sleeve(arm);
      c.clip('evenodd');piece();c.restore();
      const swing=air?air.arm*Math.PI/180:(1-Math.cos(phase*2*Math.PI))*Math.PI/360;
      for(const arm of arms){
        const [ex,ey,r,degrees]=arm;
        c.save();c.translate(ex,ey);c.rotate(swing*degrees);c.translate(-ex,-ey);
        shirt(-5);c.beginPath();sleeve(arm);
        c.moveTo(ex+r,ey);c.arc(ex,ey,r,0,Math.PI*2);c.clip();piece();c.restore();
      }
    }else{
      c.save();shirt(-5);piece();c.restore();
    }
    if(gear)for(let j=gear.length-back-1;j>=0;j--)layer(j);
    c.restore();
  }
  function drawStride(c,image,fighter,frame,pose,face,factor) {
    if(!pose.walk || pose.attack || pose.animationActive || pose.moveSlot ||
      pose.ko || pose.hit || pose.guard || pose.jump || pose.crouch || pose.getup || pose.reducedMotion)return false;
    const rig=strideProfile(fighter,frame),motion=pose.nativeSpriteMotion;
    if(!rig||!walkEnabled())return false;
    let phase=pose.stridePhase;
    if(motion){
      if(!finite(motion.worldX)||!finite(motion.velocityX)||!finite(motion.nativeWorldScale)||
        motion.nativeWorldScale<=0||Math.abs(motion.velocityX)<.01)return false;
      const units=motion.nativeWorldScale*factor*frame.rect[3]/200;
      phase=face*motion.worldX/(4*rig[0]*units);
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
    const air=pose.jump&&Number.isFinite(pose.airVelocity)&&walkEnabled()&&root.CQC_ENVOL?.sample?.(entry.uid,pose,face);
    const jump=air?directionalEntry.actions.jump:null;
    const foot=air&&!jump&&directionalEntry.actions.walk;
    const chain=foot?.frames?.length===1&&strideProfile(fighter,foot.frames[0]);
    // Use the source with measured joints throughout a vertical jump,
    // even at zero horizontal velocity. A native jump has priority.
    if(air&&!jump)pose={...pose,walk:!!chain};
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
    if(jump?.frames?.length>1&&selected.action==='jump'){
      const index=Math.min(jump.frames.length-1,Math.floor(air.u*jump.frames.length));
      selected={...selected,frame:jump.frames[index],index};
    }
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
    // Keep an admitted firing cell until the final round of a burst.
    // Single-frame contacts above and dedicated weapon renderers below
    // remain authoritative. The simulation always owns the projectile.
    const cadence=!pose.reducedMotion && pose.motion!==false &&
      (pose.animationActive||pose.hit||pose.guard||pose.crouch||Number.isFinite(pose.restFrame)) && walkEnabled() ? root.CQC_CADENCE : null;
    if(cadence && move?.kind==='projectile' && move.count>1){
      const fire=cadence.sustain(directionalEntry,pose,selected,selectFrame);
      if(fire!==selected && getImage(fire.frame).state==='ready')selected=fire;
    }
    if((selected.heel||selected.heelStance)&&getImage(selected.frame).state!=='ready')selected=selected.fallback;
    const step=chain&&selected.frame===foot.frames[0];
    if(root.CQC_RECALAGE&&(air||pose.impact)&&!entry.pixelArt&&!entry.costumeParts)
      selected=root.CQC_RECALAGE.align(selected,fighter,face,pose,air,step);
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
    const factor = entry.displayHeight / (selected.heel?.item.base || entry.sourceFrameHeights?.[frame.file] || entry.baseFrameHeight || sh), w = sw * factor, h = sh * factor;
    c.save();
    try {
      c.translate(x, y);
      if (pose.nativeSpriteMotion) strideBounds.delete(pose.nativeSpriteMotion);
      const reflect=face!==entry.facing && (!opposite || frame.reflected===true);
      if (pose.nativeSpriteMotion) root.CQC_MACHINES_DEGATS?.captureFrame?.(pose.nativeSpriteMotion,entry,selected,reflect,scale*factor);
      c.scale(reflect ? -scale : scale, scale);
      c.imageSmoothingEnabled = entry.renderStyle === 'painted';
      if(step){
        // Seated or kneeling drawings lift their support after the hands.
        // Shift the existing joint cycle through the apex in free flight.
        const source=pose.nativeSpriteMotion?.source;
        const brace=chain[6]?.brace;
        const delayed=brace&&(source==='codex'||source==='engine-versus-owner');
        // With a knee tucked beneath the hip and no supporting palm,
        // carry the forward heel later than the shoulder.
        const lag=brace?.knee&&brace.limbs[0]?.[0]==='boot' ? .61 : .23;
        const phase=delayed?air.phase*(1-lag+lag*air.u):air.phase;
        walkDraw(c,image,frame,chain,phase,factor,pose.nativeSpriteMotion,air);
        return true;
      }
      if(requested==='walk' && directionalEntry.actions.walk?.frames.length===1 &&
          drawStride(c,image,fighter,frame,pose,face,factor))return true;
      // A looping walk has its own action clock. Preserve the selected
      // exposure for the footfall observer, independently of camera time.
      if(requested==='walk' && pose.nativeSpriteMotion && !pose.reducedMotion && pose.walk &&
          !pose.jump && !pose.guard && !pose.attack && !pose.animationActive && !pose.crouch && !pose.hit)
        root.CQC_BRUITAGES?.markFoot?.(pose.nativeSpriteMotion,directionalEntry.actions.walk,relative,selected.index);
      const walkMotion=requested==='walk' && directionalEntry.actions.walk?.frames.length>1 &&
        walkEnabled() && root.CQC_CADENCE_MARCHE?.sample(entry,directionalEntry.actions.walk,selected,pose,face,relative);
      if(frame.muzzleLocal && pose.ageRelease && fighter.costume===pose.ageRelease.costume &&
          root.CQC_AGE_RELEASE?.paint(c,image,frame,factor,pose.ageRelease,reflect?-scale:scale,getImage))return true;
      const sourceArgs={entry,frame,image,factor,pose:nativeFramePose(pose,factor),face,requested,costume:fighter.costume,cadence,air,walkMotion,
        resolveSource:getImage,poseForNativeFactor:sourceFactor=>nativeFramePose(pose,sourceFactor)};
      if(root.CQC_PASS35_BLADEWOLF_ARTICULATION?.drawSourceParts(c,sourceArgs)
        ||root.CQC_PASS35_PW_BOX_ARTICULATION?.drawSourceParts(c,sourceArgs))return true;
      if(air&&!entry.pixelArt&&!entry.costumeParts&&root.CQC_ENVOL.paint(c,frame,image,factor,pose,air))return true;
      if(pose.ritual&&walkEnabled()&&root.CQC_RITUELS_MATCH?.articulate?.(c,entry,frame,image,factor,pose,reflect?-face:face))return true;
      if(walkMotion&&!pose.ritual&&root.CQC_CADENCE_MARCHE.paint(c,frame,image,factor,pose,walkMotion,reflect?-face:face))return true;
      if(selected.heel&&root.CQC_TALON.paint(c,entry,selected,image,factor,pose))return true;
      if(cadence&&cadence.draw(c,entry,selected,image,factor,pose))return true;
      if (frame.clipPolygon) {
        c.beginPath();
        frame.clipPolygon.forEach((p, i) => {
          const dx = (p[0] - frame.pivot[0]) * w, dy = (p[1] - frame.pivot[1]) * h;
          if (i) c.lineTo(dx, dy); else c.moveTo(dx, dy);
        });
        c.closePath(); c.clip();
      }
      if(!root.CQC_PASS19_PIXEL_STYLE?.drawSource(c,sourceArgs) && !root.CQC_PASS19_COSTUME_PARTS?.drawSourceParts(c,sourceArgs) && !root.CQC_PASS18_ARTICULATED_IDLES?.drawSourceParts(c,sourceArgs)){
        const left=-w*frame.pivot[0],top=-h*frame.pivot[1];
        if(frame.muzzle)root.CQC_CADENCE?.barrel?.(c,frame,pose.nativeSpriteMotion,face,left,top,w,h);
        if(pose.attackPhase==='active'&&pose.versusMove?.kind==='melee')
          root.CQC_TRANCHANT?.reader(frame,pose,entry.uid)?.(c,'*',left,top,w,h);
        c.drawImage(image,sx,sy,sw,sh,left,top,w,h);
        if(pose.nativeSpriteMotion)root.CQC_OPTIQUE?.measure?.(c,pose.nativeSpriteMotion,left,top,w,h);
      }
    } finally { c.restore(); }
    return true;
  }
  return { nativeFramePose, hasStride, strideEnabled:walkEnabled, strideBounds: motion=>strideBounds.get(motion),
    configure, configureCostumes, getEntry: sourceEntry, getPlayableEntry, draw, drawFitted, selectionFrame, selectionGestureAxis, previewGeometry, previewDatum, has, preload, whenReady, status, validateEntry, validateCostumeEntry, actionName, selectFrame, retainFighters, cacheInfo };
});
