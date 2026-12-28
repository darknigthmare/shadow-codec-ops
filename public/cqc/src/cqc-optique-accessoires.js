/* Secondary motion on the painted actor, before material, shadow and reflection
 * passes. Every attachment is scoped to one incarnation, costume and stance. */
(function(root) {
  'use strict';
  const bindings=new Map();
  // Coordinates use the occupied silhouette, facing right, in hundredths.
  // A knot fixes the inner end of a horizontal ribbon. A drop fixes the
  // upper end of a hanging piece and feathers the edge next to the arm/leg.
  function bind(uid,costume,kind,part){
    const key=uid+':'+costume;
    if(!bindings.has(key))bindings.set(key,[]);
    bindings.get(key).push(Object.freeze({kind,...part}));
  }
  function ribbon(uid,costume,anchor,walk=0,limit=20){
    bind(uid,costume,'ribbon',{anchor,walk,limit});
  }
  function drop(uid,costume,kind,top,bottom,inside,outside=-6){
    bind(uid,costume,kind,{top,bottom,inside,outside});
  }
  for(const [uid,idle,walk] of [
    ['core__snake',46,47],['core__solid',38,37],['core__old_snake',32,62],
    ['core__snake_mpo',35,39],['core__snake_pw',29,30],['core__snake_mgs2',38,39],
    ['core__snake_gb',44,40],['core__snake_acid',31,38],['core__snake_acid2',37,44],
    ['archive__snake_mobile',34,44],['archive__snake_acid_mobile',37,43],
    ['archive__snake_vr',39,39],['archive__naked_delta',30,37],
    ['core__snake_mg2',38,45],['archive__snake_tts',30,42]
  ])ribbon(uid,'original',idle,walk);
  ribbon('core__snake_pw','official--miller-uniform',34);
  for(const uid of ['archive__old_snake_touch','archive__snake_mobile','archive__snake_acid_mobile',
    'archive__snake_tts','archive__snake_vr','core__snake_acid2',
    'npc53__old_snake_mpo_plus'])ribbon(uid,'oc-survive-archive',31);

  for(const [uid,top,bottom,inside] of [
    ['archive__raging_beauty',12,42,18],['roster50__ellen_mg1',14,47,19],
    ['completion__sophie_ndram',11,44,27],['archive__jennifer_sr',9,27,19],
    ['roster50__alice_acid',18,60,15]
  ])drop(uid,'original','hair',top,bottom,inside);
  for(const [uid,id,top,bottom,inside] of [
    ['roster51__liquid_tts','original',55,79,21],
    ['roster50__kaz_mgsv','original',50,80,19],
    ['roster50__codetalker_mgsv','original',51,83,17],
    ['core__liquid','official--manteau-ouvert',51,79,20],
    ['core__snake_mgs2','official--poncho-intro',39,79,25],
    ['core__solidus','official--cape-avant-blessure',38,84,24],
    ['core__vamp_mgs4','official--long-coat',56,95,21],
    ['roster51__boss_delta','official--poncho',38,77,22],
    ['completion__big_boss_epilogue','oc-survive-archive',52,80,19],
    ['core__liquid_ocelot','oc-survive-archive',50,78,19]
  ])drop(uid,id,'hem',top,bottom,inside);
  // Selected fur costumes have a hanging brush behind the rear leg. They
  // are intentionally separate from variants with a weapon in this region.
  for(const uid of ['archive__old_snake_touch','archive__raiden_rising_proto','archive__raiden_vr',
    'archive__snake_acid_mobile','archive__snake_mobile','archive__snake_nes','archive__snake_tts',
    'archive__snake_vr','completion44__werewolf_pmc_44','completion__big_boss_epilogue',
    'completion__eva_mpo','core__bigboss_mg1','core__bigboss_mg2','core__liquid_ocelot',
    'core__ocelot','core__raiden_mgs2','core__snake_acid2','core__snake_gb','core__snake_gz',
    'core__snake_mg1','core__snake_mg2','core__snake_mpo','core__snake_pw','core__snake_sr',
    'npc53__old_snake_mpo_plus','roster50__miller_mg2','roster50__otacon_mgs1',
    'roster50__otacon_mgs4','roster50__otacon_mobile','roster51__eva_delta',
    'roster51__meryl_tts','roster51__miller_mgs1','roster51__ocelot_delta',
    'roster51__otacon_tts','roster51__wolf_tts',
    'core__amanda_pw','core__campbell_mpo','core__ed_mgs4','core__firetrooper',
    'core__fox_mg2','core__hawk','core__john_sr','core__jonathan_mpo',
    'core__jungle_evil','core__kaz_pw','core__monsoon','core__nick_sr','core__null_mpo',
    'core__olga_ninja','core__python_mpo','core__raikov_mgs3','core__redblaster_mg2',
    'core__runner_mg2','core__teliko','core__venus'])
    drop(uid,'oc-furry-archive','tail',51,87,23);

  // Additional painted fur outfits, grouped by the measured reach of
  // the brush. A raised tip, long train and a row of feathers end in different
  // bands. Short stumps, hard equipment and drawings over a weapon are omitted.
  const fur=(kind,top,bottom,inside,uids)=>{
    for(const uid of uids)drop(uid,'oc-furry-archive',kind,top,bottom,inside);
  };
  drop('archive__gustava_heffner','oc-furry-archive','plume',40,78,25);
  fur('plume',49,84,21,[
    'archive__koppelthorn','archive__screaming_beauty','npc53__morpho_gz','npc53__rodzinski_acid2',
    'npc53__skull_face_gz','npc53__sokolov_mpo','npc53__zero_cipher_tpp','roster50__cecile_pw',
    'roster50__ellen_mg1','roster50__houseman_mgs1','roster50__johnson_mgs2','roster50__madnar_mg1',
    'roster50__mcbride_gb','roster50__mccoy_acid','roster50__mei_mgs1','roster50__sokolov_mgs3',
    'roster51__end_delta','roster51__raven_tts','roster51__sorrow_delta','roster51__sorrow_mgs3'
  ]);
  fur('tail',43,77,24,[
    'archive__arcade_operator','archive__drebin','archive__eli','archive__golab',
    'archive__haven_trooper','archive__johnny_mgs1','archive__man_on_fire','archive__naked_delta',
    'archive__pmc_mgo2','archive__venus_acid2_mobile','completion44__diamond_dogs_scout_44',
    'completion44__msf_soldier_44','completion44__ocelot_unit_soldier_44',
    'completion44__raven_sword_pmc_44','completion44__tengu_soldier_44',
    'completion44__zanzibar_mercenary_44','completion__augustine_eguabon','completion__raikov_mpo',
    'completion__ronald_lensen','core__viper','npc53__bb_acid2','npc53__boss_horse_mgs3',
    'npc53__chico_gz','npc53__chloe_dubois_survive','npc53__consuela_acid2',
    'npc53__dead_cell_mystic_mgs2','npc53__delgado_acid2','npc53__dr_clark_mgs1',
    'npc53__lena_arrow_acid','npc53__lucinda_acid2','npc53__mosquito_tpp','npc53__palitz_gz',
    'npc53__paramedic_mpo','npc53__teliko_mpo','roster50__ames_mgs2','roster50__campbell_gb',
    'roster50__campbell_mg2','roster50__colonel_ai_mgs2','roster50__commander_mobile',
    'roster50__doktor_mgr','roster50__kevin_mgr','roster50__madnar_mg2','roster50__nmani_mgr',
    'roster50__sigint_mgs3','roster50__steve_mg1','roster51__dolzaev_mgr','roster51__fear_delta',
    'roster51__ghost_mpo','roster51__granin_delta','roster51__ocelot_tts','roster51__pain_delta',
    'roster51__paramedic_delta','roster51__pliskin_mgs2','roster51__raikov_delta',
    'roster51__zero_delta'
  ]);
  fur('tail',49,93,26,[
    'archive__big_mama','archive__chico_pw','archive__dhorse','archive__elisa',
    'archive__laughing_beauty','archive__lucy_acid2','archive__miranda_survive',
    'archive__raging_beauty','archive__tretij','archive__weasel_gb',
    'completion44__black_chamber_soldier_44','completion44__navy_seal_44','completion__gary_murray',
    'completion__ocelot_mpo','npc53__adam_prototype_mgs4','npc53__escobar_acid2',
    'npc53__roddy_louiz_acid2','npc53__schmeiser_acid','npc53__tatyana_mgs3',
    'pass19__tracker_survive','roster50__alice_acid','roster50__george_mgr','roster50__meiling_gb',
    'roster50__meiling_mgs4','roster50__naomi_mgs1','roster50__naomi_mgs4','roster50__nastasha_mgs1',
    'roster50__takiyama_acid2','roster51__sigint_delta','roster51__sokolov_delta'
  ]);
  fur('tail',49,86,22,[
    'archive__crying_beauty','archive__dan_survive','archive__dd_mgo3','archive__fox_plus',
    'archive__genome_mgo1','archive__goodluck','archive__gray_fox_mg1','archive__ishmael',
    'archive__jennifer_sr','archive__seth','archive__social_agent',
    'completion44__fox_trooper_mpo_44','completion44__genome_soldier_44',
    'completion44__gurlukovich_merc_44','completion44__xof_trooper_44','completion__dalton_acid2',
    'completion__sophie_ndram','npc53__adam_mgs3','npc53__enrique_survive','npc53__glaz_gz',
    'npc53__hans_davis_acid','npc53__jeff_jones_acid','npc53__joseph_gruen_survive','npc53__kaz_gz',
    'npc53__minette_acid','npc53__paz_gz','npc53__raiden_mpo_plus','npc53__shabani_tpp',
    'npc53__victoria_reed_mobile','npc53__viggo_hach_acid','npc53__zero_mpo',
    'pass19__wanderer_survive','roster50__campbell_mgs1',
    'roster50__campbell_mgs4','roster50__courtney_mgr','roster50__emma_mgs2','roster50__harks_gb',
    'roster50__huey_mgsv','roster50__kasler_mg2','roster50__marv_mg2','roster50__paramedic_mgs3',
    'roster50__rose_mgs2','roster50__rose_mgs4','roster50__schneider_mg1','roster51__general_gb',
    'roster51__grayfox_tts','roster51__guy_savage_delta','roster51__johnny_tts',
    'roster51__liquid_tts','roster51__mantis_tts'
  ]);

  // Long hair and coat hems. The same actor can wear a pack on one sheet
  // and a short jacket or a loose ponytail on another.
  drop('archive__elisa','official--elisa-playable-trousers','hair',8,24,24);
  drop('archive__crying_beauty','oc-tuxedo-archive','hair',11,26,34);
  drop('archive__elisa','oc-tuxedo-archive','hair',9,24,29);
  drop('archive__jennifer_sr','oc-survive-archive','hair',7,23,37,12);
  drop('archive__jennifer_sr','oc-tuxedo-archive','hair',9,29,25);
  drop('archive__raging_beauty','oc-survive-archive','hair',8,39,23);
  drop('archive__raging_beauty','oc-tuxedo-archive','hair',7,40,28);
  drop('completion__eva_mpo','oc-tuxedo-archive','hair',8,20,34,10);
  drop('completion__sophie_ndram','oc-survive-archive','hair',9,34,22);
  drop('completion__sophie_ndram','oc-tuxedo-archive','hair',10,39,26);
  drop('npc53__chloe_dubois_survive','oc-tuxedo-archive','hair',4,19,32,8);
  drop('roster50__alice_acid','oc-survive-archive','hair',19,43,14);
  drop('roster50__alice_acid','oc-tuxedo-archive','hair',17,53,24);
  drop('roster50__ellen_mg1','oc-tuxedo-archive','hair',15,43,18);
  drop('roster50__naomi_mgs1','oc-survive-archive','hair',6,23,27);
  drop('roster51__eva_delta','oc-tuxedo-archive','hair',7,19,28,8);
  drop('archive__big_mama','oc-survive-archive','hem',55,72,29,6);
  drop('archive__raiden_rising_proto','oc-tuxedo-archive','hem',53,79,31,16);
  drop('npc53__escobar_acid2','oc-survive-archive','hem',57,76,21);
  drop('roster50__strangelove_pw','oc-survive-archive','hem',52,81,22);
  drop('roster50__sunny_mgs4','oc-survive-archive','hem',56,74,26,4);
  drop('roster50__takiyama_acid2','oc-survive-archive','hem',50,82,27);
  drop('roster51__wolf_tts','oc-survive-archive','hem',49,69,26);
  drop('roster51__wolf_tts','oc-tuxedo-archive','hem',53,77,18);

  // Veilbreak uses the selected sprite path, including the service outfit.
  const vb=(id,suit,kind,top,bottom,inside,outside)=>drop('oc__vb_'+id,'vb_'+id+'_'+suit,kind,top,bottom,inside,outside);
  for(const suit of ['service','extraction','after_contract','gala','retro','chassis','derive','revenant']){
    if(suit!=='after_contract')vb('blind_ledger',suit,'hem',54,77,21);
    if(suit!=='revenant')vb('morrow_6',suit,'sash',49,79,60,43);
  }
  for(const suit of ['service','gala','extraction','after_contract','retro'])
    vb('switchback',suit,'hair',4,15,42,13);
  for(const suit of ['derive','chassis'])ribbon('oc__vb_switchback','vb_switchback_'+suit,34,0,29);
  vb('switchback','revenant','hair',17,39,22);
  vb('stillwell','derive','hem',48,78,20);
  vb('latch','derive','hem',48,67,16);
  vb('breakwater','derive','sash',55,83,55,33);
  vb('pale_current','derive','sash',48,76,68,46);
  vb('redline','derive','sash',43,67,103,79);

  // The head moves relative to the stride box. Limits are measured separately
  // for upright guard, low guard and the lifted pose, on both source facings.
  const stances=new Map();
  function stance(key,clip,part){
    if(!stances.has(key))stances.set(key,Object.create(null));
    stances.get(key)[clip]=Object.freeze([Object.freeze(part)]);
  }
  for(const [id,guard,crouch,jump] of [
    ['core__snake',47,49],['core__solid',41,48],
    ['core__old_snake',46,50,48],['core__snake_mpo',44,49,42],
    ['core__snake_pw',38,43,43],['core__snake_mgs2',44,44],
    ['core__snake_gb',47,49],['core__snake_acid',42,51,43],
    ['core__snake_acid2',45,47,45],['archive__snake_mobile',42,49,39],
    ['archive__snake_acid_mobile',42,45,43],['archive__snake_vr',43,51,42],
    ['archive__naked_delta',42,48,38],['core__snake_mg2',39,41,38],
    ['archive__snake_tts',43,48,38]
  ]){
    const key=id+':original',part=bindings.get(key)[0];
    for(const [clip,anchor] of Object.entries({walk:part.walk,guard,crouch,jump})){
      if(anchor)stance(key,clip,{kind:'ribbon',anchor,limit:clip==='crouch'||clip==='jump'?29:20});
    }
  }

  // Walking drawings have their own silhouette. The first eight cycles
  // have several footfalls. Archives provide one dedicated stride drawing
  // each, reflected for the opposite direction. Follow the animated torso
  // and exclude the moving legs when sampling the loose part.
  function step(key,single,a,b,inside,outside=-6){
    const kind=bindings.get(key)[0].kind;
    const zone=kind==='ribbon'?{anchor:a,limit:b}:{top:a,bottom:b,inside,outside};
    stance(key,'walk',{kind,single,...zone});
  }
  for(const [key,...zone] of [
    ['archive__raging_beauty:original',8,36,31],['roster50__ellen_mg1:original',13,39,29],
    ['completion__sophie_ndram:original',12,37,29],['archive__jennifer_sr:original',8,27,42,18],
    ['roster50__alice_acid:original',16,47,24],['roster51__liquid_tts:original',55,71,23],
    ['roster50__kaz_mgsv:original',52,75,15],['roster50__codetalker_mgsv:original',52,74,20]
  ])step(key,false,...zone);
  for(const [key,...zone] of [
    ['core__snake_pw:official--miller-uniform',45,19],
    ['archive__old_snake_touch:oc-survive-archive',41,19],
    ['archive__snake_mobile:oc-survive-archive',46,18],
    ['archive__snake_acid_mobile:oc-survive-archive',42,17],
    ['archive__snake_tts:oc-survive-archive',46,15],
    ['archive__snake_vr:oc-survive-archive',41,19],
    ['core__snake_acid2:oc-survive-archive',49,16],
    ['npc53__old_snake_mpo_plus:oc-survive-archive',42,16],
    ['core__liquid:official--manteau-ouvert',55,79,31],
    ['core__snake_mgs2:official--poncho-intro',46,74,25],
    ['core__solidus:official--cape-avant-blessure',42,84,29],
    ['core__vamp_mgs4:official--long-coat',55,81,28],
    ['roster51__boss_delta:official--poncho',41,74,28],
    ['completion__big_boss_epilogue:oc-survive-archive',54,74,24],
    ['core__liquid_ocelot:oc-survive-archive',57,80,28],
    ['archive__elisa:official--elisa-playable-trousers',9,28,38,19],
    ['archive__crying_beauty:oc-tuxedo-archive',9,27,42,19],
    ['archive__elisa:oc-tuxedo-archive',9,30,36,17],
    ['archive__jennifer_sr:oc-survive-archive',6,17,55,26],
    ['archive__jennifer_sr:oc-tuxedo-archive',8,30,35,10],
    ['archive__raging_beauty:oc-survive-archive',8,34,32,5],
    ['archive__raging_beauty:oc-tuxedo-archive',8,34,31,9],
    ['completion__eva_mpo:oc-tuxedo-archive',7,23,41,20],
    ['completion__sophie_ndram:oc-survive-archive',10,40,28,6],
    ['completion__sophie_ndram:oc-tuxedo-archive',9,37,29],
    ['npc53__chloe_dubois_survive:oc-tuxedo-archive',5,18,40,17],
    ['roster50__alice_acid:oc-survive-archive',27,59,20],
    ['roster50__alice_acid:oc-tuxedo-archive',16,47,27],
    ['roster50__ellen_mg1:oc-tuxedo-archive',11,39,34,6],
    ['roster50__naomi_mgs1:oc-survive-archive',10,28,39,18],
    ['roster51__eva_delta:oc-tuxedo-archive',5,20,45,19],
    ['archive__big_mama:oc-survive-archive',53,77,29],
    ['archive__raiden_rising_proto:oc-tuxedo-archive',54,77,32],
    ['npc53__escobar_acid2:oc-survive-archive',56,73,30],
    ['roster50__strangelove_pw:oc-survive-archive',54,77,29],
    ['roster50__sunny_mgs4:oc-survive-archive',58,75,38,9],
    ['roster50__takiyama_acid2:oc-survive-archive',56,79,24],
    ['roster51__wolf_tts:oc-survive-archive',50,70,26],
    ['roster51__wolf_tts:oc-tuxedo-archive',46,69,32]
  ])step(key,true,...zone);

  // The brush is above the leg on some drawings, curled behind it on
  // others. Pin the root where the tail or feathers emerge in the stride.
  for(const [id,...zone] of [
    ['archive__old_snake_touch',53,86,26],['archive__raiden_rising_proto',47,93,26],
    ['archive__raiden_vr',54,79,22],['archive__snake_acid_mobile',51,77,30],
    ['archive__snake_mobile',54,90,29],['archive__snake_nes',56,84,29],
    ['archive__snake_tts',52,82,27],['archive__snake_vr',52,76,26],
    ['completion44__werewolf_pmc_44',48,80,28],['completion__big_boss_epilogue',53,80,27],
    ['completion__eva_mpo',60,78,23],['core__bigboss_mg1',56,83,27],
    ['core__bigboss_mg2',54,82,27],['core__liquid_ocelot',58,85,24],
    ['core__ocelot',55,80,25],['core__raiden_mgs2',50,78,23],
    ['core__snake_acid2',54,80,23],['core__snake_gb',54,78,25],
    ['core__snake_gz',51,75,27],['core__snake_mg1',49,81,27],
    ['core__snake_mg2',48,74,26],['core__snake_mpo',39,63,29],
    ['core__snake_pw',52,75,24],['core__snake_sr',54,76,24],
    ['npc53__old_snake_mpo_plus',56,79,28],['roster50__miller_mg2',52,83,26],
    ['roster50__otacon_mgs1',49,88,23],['roster50__otacon_mgs4',50,86,23],
    ['roster50__otacon_mobile',53,88,23],['roster51__eva_delta',51,79,29],
    ['roster51__meryl_tts',46,77,27],['roster51__miller_mgs1',56,80,28],
    ['roster51__ocelot_delta',56,80,27],['roster51__otacon_tts',51,85,22],
    ['roster51__wolf_tts',48,74,30],['core__amanda_pw',50,81,26],
    ['core__campbell_mpo',48,66,33],['core__ed_mgs4',56,70,23],
    ['core__firetrooper',54,88,26],['core__fox_mg2',48,80,29],
    ['core__hawk',56,87,23],['core__john_sr',54,77,25],
    ['core__jonathan_mpo',44,76,27],['core__jungle_evil',50,82,24],
    ['core__kaz_pw',52,79,29],['core__monsoon',62,94,29],
    ['core__nick_sr',53,85,25],['core__null_mpo',55,85,27],
    ['core__olga_ninja',36,74,21],['core__python_mpo',70,92,26],
    ['core__raikov_mgs3',52,83,27],['core__redblaster_mg2',55,80,28],
    ['core__runner_mg2',54,80,25],['core__teliko',47,73,28],
    ['core__venus',52,78,27],['archive__gustava_heffner',42,82,24],
    ['archive__koppelthorn',52,81,28],['archive__screaming_beauty',52,83,27],
    ['npc53__morpho_gz',50,70,23],['npc53__rodzinski_acid2',52,83,29],
    ['npc53__skull_face_gz',51,90,27],['npc53__sokolov_mpo',53,82,22],
    ['npc53__zero_cipher_tpp',60,82,22],['roster50__cecile_pw',61,86,26],
    ['roster50__ellen_mg1',48,73,20],['roster50__houseman_mgs1',56,80,23],
    ['roster50__johnson_mgs2',55,83,22],['roster50__madnar_mg1',52,88,28],
    ['roster50__mcbride_gb',54,78,26],['roster50__mccoy_acid',55,78,24],
    ['roster50__mei_mgs1',41,78,18],['roster50__sokolov_mgs3',50,84,22],
    ['roster51__end_delta',37,78,29],['roster51__raven_tts',53,83,24],
    ['roster51__sorrow_delta',49,74,28],['roster51__sorrow_mgs3',50,74,27],
    ['archive__arcade_operator',61,83,25],['archive__drebin',57,82,21],
    ['archive__eli',61,77,29],['archive__golab',55,74,19],
    ['archive__haven_trooper',55,82,24],['archive__johnny_mgs1',54,77,29],
    ['archive__man_on_fire',57,81,24],['archive__naked_delta',55,78,28],
    ['archive__pmc_mgo2',56,79,28],['archive__venus_acid2_mobile',49,79,28],
    ['completion44__diamond_dogs_scout_44',54,75,20],['completion44__msf_soldier_44',54,83,23],
    ['completion44__ocelot_unit_soldier_44',49,78,23],['completion44__raven_sword_pmc_44',55,84,27],
    ['completion44__tengu_soldier_44',53,79,25],['completion44__zanzibar_mercenary_44',54,77,25],
    ['completion__augustine_eguabon',58,78,25],['completion__raikov_mpo',56,84,28],
    ['completion__ronald_lensen',58,83,31],['core__viper',59,88,33],
    ['npc53__bb_acid2',51,90,25],['npc53__boss_horse_mgs3',57,82,30],
    ['npc53__chico_gz',51,87,27],['npc53__chloe_dubois_survive',51,83,26],
    ['npc53__consuela_acid2',57,83,24],['npc53__dead_cell_mystic_mgs2',51,90,28],
    ['npc53__delgado_acid2',58,77,23],['npc53__dr_clark_mgs1',63,80,25],
    ['npc53__lena_arrow_acid',52,68,24],['npc53__lucinda_acid2',55,87,24],
    ['npc53__mosquito_tpp',55,79,25],['npc53__palitz_gz',49,68,21],
    ['npc53__paramedic_mpo',55,80,23],['npc53__teliko_mpo',47,64,28],
    ['roster50__ames_mgs2',59,75,22],['roster50__campbell_gb',62,84,24],
    ['roster50__campbell_mg2',57,79,26],['roster50__colonel_ai_mgs2',56,77,25],
    ['roster50__commander_mobile',55,79,30],['roster50__doktor_mgr',48,76,26],
    ['roster50__kevin_mgr',56,83,28],['roster50__madnar_mg2',56,78,16],
    ['roster50__nmani_mgr',65,84,24],['roster50__sigint_mgs3',54,81,24],
    ['roster50__steve_mg1',53,82,28],['roster51__dolzaev_mgr',55,81,23],
    ['roster51__fear_delta',49,78,28],['roster51__ghost_mpo',57,86,24],
    ['roster51__granin_delta',59,79,20],['roster51__ocelot_tts',45,68,22],
    ['roster51__pain_delta',55,76,23],['roster51__paramedic_delta',56,87,26],
    ['roster51__pliskin_mgs2',53,78,28],['roster51__raikov_delta',58,78,29],
    ['roster51__zero_delta',56,88,25],['archive__big_mama',51,80,27],
    ['archive__chico_pw',53,87,28],['archive__dhorse',52,88,28],
    ['archive__elisa',54,80,27],['archive__laughing_beauty',55,86,29],
    ['archive__lucy_acid2',53,90,28],['archive__miranda_survive',56,82,25],
    ['archive__raging_beauty',48,80,26],['archive__tretij',54,77,23],
    ['archive__weasel_gb',54,80,28],['completion44__black_chamber_soldier_44',57,84,29],
    ['completion44__navy_seal_44',55,79,27],['completion__gary_murray',49,76,22],
    ['completion__ocelot_mpo',57,80,26],['npc53__adam_prototype_mgs4',58,80,32],
    ['npc53__escobar_acid2',56,77,27],['npc53__roddy_louiz_acid2',62,87,26],
    ['npc53__schmeiser_acid',59,84,21],['npc53__tatyana_mgs3',51,84,27],
    ['pass19__tracker_survive',54,83,23],['roster50__alice_acid',55,77,28],
    ['roster50__george_mgr',59,84,28],['roster50__meiling_gb',54,84,26],
    ['roster50__meiling_mgs4',55,83,29],['roster50__naomi_mgs1',59,78,24],
    ['roster50__naomi_mgs4',49,78,25],['roster50__nastasha_mgs1',54,81,24],
    ['roster50__takiyama_acid2',48,84,22],['roster51__sigint_delta',59,89,27],
    ['roster51__sokolov_delta',64,85,16],['archive__crying_beauty',52,82,22],
    ['archive__dan_survive',55,78,26],['archive__dd_mgo3',49,76,23],
    ['archive__fox_plus',55,80,27],['archive__genome_mgo1',57,85,28],
    ['archive__goodluck',54,80,29],['archive__gray_fox_mg1',54,75,28],
    ['archive__ishmael',58,87,27],['archive__jennifer_sr',56,81,24],
    ['archive__seth',57,85,24],['archive__social_agent',56,81,26],
    ['completion44__fox_trooper_mpo_44',58,82,26],['completion44__genome_soldier_44',54,79,23],
    ['completion44__gurlukovich_merc_44',53,77,24],['completion44__xof_trooper_44',54,80,26],
    ['completion__dalton_acid2',56,82,22],['completion__sophie_ndram',54,75,22],
    ['npc53__adam_mgs3',53,84,27],['npc53__enrique_survive',61,78,25],
    ['npc53__glaz_gz',54,81,24],['npc53__hans_davis_acid',57,84,26],
    ['npc53__jeff_jones_acid',58,87,25],['npc53__joseph_gruen_survive',56,77,25],
    ['npc53__kaz_gz',53,84,26],['npc53__minette_acid',54,82,23],
    ['npc53__paz_gz',53,84,30],['npc53__raiden_mpo_plus',49,82,25],
    ['npc53__shabani_tpp',59,77,29],['npc53__victoria_reed_mobile',54,80,25],
    ['npc53__viggo_hach_acid',55,74,26],['npc53__zero_mpo',53,80,29],
    ['pass19__wanderer_survive',59,77,26],['roster50__campbell_mgs1',58,79,25],
    ['roster50__campbell_mgs4',57,80,26],['roster50__courtney_mgr',52,89,27],
    ['roster50__emma_mgs2',62,84,22],['roster50__harks_gb',54,79,28],
    ['roster50__huey_mgsv',52,89,27],['roster50__kasler_mg2',58,80,25],
    ['roster50__marv_mg2',55,80,19],['roster50__paramedic_mgs3',54,80,28],
    ['roster50__rose_mgs2',52,85,29],['roster50__rose_mgs4',62,81,27],
    ['roster50__schneider_mg1',57,78,28],['roster51__general_gb',60,76,19],
    ['roster51__grayfox_tts',56,88,25],['roster51__guy_savage_delta',57,77,20],
    ['roster51__johnny_tts',56,84,25],['roster51__liquid_tts',56,73,23],
    ['roster51__mantis_tts',57,81,28]
  ])step(id+':oc-furry-archive',true,...zone);

  // The service walk has eight drawings. Other sheets reuse odd phases.
  // Keep the pivot of each cel, including when a leg passes in front.
  function stride(id,suit,kind,coords){
    const key='oc__vb_'+id+':vb_'+id+'_'+suit;
    coords.forEach((v,i)=>{
      if(!v)return;
      const clip='walk-'+(i*(coords.length===8?1:2)+1);
      if(kind==='ribbon')stance(key,clip,{kind,anchor:v[0],limit:v[1]});
      else stance(key,clip,{kind,top:v[0],bottom:v[1],inside:v[2],outside:v[3]??-6});
    });
  }
  stride('switchback','service','hair',[
    [4,17,49,27],[4,17,54,30],[4,17,56,22],[4,17,52,16],
    [4,17,49,26],[4,17,54,24],[4,17,54,6],[4,17,48,19]
  ]);
  for(const suit of ['extraction','after_contract','gala','retro']){
    stride('switchback',suit,'hair',[[4,17,48,24],[4,17,54,16],[4,17,48,25],[4,17,49,9]]);
  }
  stride('switchback','chassis','ribbon',[[37,27],[43,28],[35,28],[44,30]]);
  stride('switchback','derive','ribbon',[[38,29],[44,30],[36,29],[41,31]]);
  stride('switchback','revenant','hair',[[17,40,32,12],[16,39,26,1],[16,39,31,9],[17,39,27,3]]);
  stride('blind_ledger','service','hem',[
    [57,74,21],[59,77,32,7],[56,76,45,2],[58,74,33],
    [53,73,28],[57,74,33,1],[58,76,40,5],[58,74,34]
  ]);
  for(const suit of ['extraction','gala','chassis','retro','derive','revenant']){
    stride('blind_ledger',suit,'hem',[[56,71,26,1],[57,75,39,4],[55,71,25,2],[56,74,26]]);
  }
  stride('morrow_6','service','sash',[
    [50,70,44,23],[50,68,46,22],[52,69,46,19],[50,69,39,11],
    [49,69,43,24],[50,69,41,18],[53,69,40,14],[51,68,41,16]
  ]);
  for(const suit of ['extraction','after_contract','gala']){
    stride('morrow_6',suit,'sash',[[53,74,67,48],[55,74,88,68],[53,76,67,47],[54,74,87,68]]);
  }
  stride('redline','derive','sash',[[55,72,29,3],[57,70,29,5],[54,72,28,1],[55,69,33,5]]);
  stride('stillwell','derive','hem',[[57,76,23],[59,74,33,6],[55,74,24],[56,75,25]]);
  stride('morrow_6','retro','sash',[[48,66,40,16],[49,67,48,24],[53,69,39,17],[53,72,37,10]]);
  stride('morrow_6','chassis','sash',[[48,68,42,21],[49,68,87,68],[50,68,54,31],[47,65,33,12]]);
  stride('morrow_6','derive','sash',[[52,77,53,30],[54,69,33],[50,78,56,33],[53,69,30]]);
  stride('latch','derive','hem',[[55,67,41,20],[54,65,43,12],[53,65,45,19],[53,64,42,15]]);
  stride('breakwater','derive','sash',[[57,76,45,10],[57,70,42,8],[56,72,44,12],[54,70,36,5]]);
  stride('pale_current','derive','sash',[[49,65,44,18],[51,66,65,20],[49,66,48,17],[52,66,63,14]]);
  const catalogue=Object.freeze(Array.from(bindings,([key,parts])=>Object.freeze({
    key,parts:Object.freeze(parts),poses:Object.freeze(Object.keys(stances.get(key)||{})),
    walkSource:stances.get(key)?.walk?.[0].single?'single':'cycle'
  })));
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  // Characteristic period in frames, maximum deflection in body heights
  // and propagation delay from attachment to tip.
  const cloth={ribbon:[41,.031,7],hair:[58,.014,5],hem:[93,.018,10],sash:[54,.021,8],tail:[76,.021,9],plume:[65,.015,8]};
  const wind={storm:-1,rain:-.64,spray:-.7,dust:.66,sand:.81,snow:.43,petals:.4,ash:.3,embers:.22};
  // For a single painted stride, flexion follows travel in world units.
  // No wall clock, camera position, zoom or accumulated state is involved.
  function stepImpulse(part,t,info,rest){
    if(!part.single)return 0;
    const m=info.nativePose?.nativeSpriteMotion;
    if(!m||!Number.isFinite(m.worldX)||!Number.isFinite(m.velocityX)||
      !Number.isFinite(m.nativeWorldScale)||m.nativeWorldScale<=0)return 0;
    // Sample the earlier footfall that reached this fibre. The tip lags
    // the root according to the material and the actual walking speed.
    const phase=Number.isFinite(rest?.cyclesPerTick)?Math.PI*2*(rest.phase-info.face*rest.cyclesPerTick*cloth[part.kind][2]*t*t):
      m.worldX/m.nativeWorldScale*(Math.PI*2/128)-Math.sign(m.velocityX)*t*1.1;
    const beat=part.kind==='ribbon'?Math.sin(phase*2):Math.sin(phase)+.25*Math.sin(phase*2);
    return .52*beat*smooth(Math.abs(m.velocityX)/5);
  }
  function sway(part,t,info,weather,h,rest){
    const {state,actor:p,face}=info;
    const [period,range,lag]=cloth[part.kind],frame=state.frame-t*lag;
    const gust=wind[weather]||0;
    const phase=frame*2*Math.PI/period+(p.slot||0)*1.6;
    const localAir=clamp(gust*(.78+.22*Math.sin(frame*.047))-(p.vx||0)*.086,-1.5,1.5);
    const age=frame-p.lastHit;
    const kick=age>=0&&age<54?Math.sin(age*.31)*Math.exp(-age/19)*smooth((54-age)/8):0;
    const gravity=clamp((p.vy||0)*.045,-.55,.55);
    const flutter=(.36+.5*Math.abs(localAir))*(Math.sin(phase)+.22*Math.sin(phase*1.87))+stepImpulse(part,t,info,rest);
    const drive=part.kind==='ribbon'?flutter+kick-gravity+localAir*face*.35:
      (flutter+kick-gravity*.22)*face+localAir*.78;
    return h*range*clamp(drive,-1.5,1.5)*t*t*(1.5-.5*t);
  }
  function partsFor(info){
    if(!info?.actor||info.machine||info.view?.reducedMotion||info.nativePose?.reducedMotion||!Number.isFinite(info.state?.frame))return;
    const {fighter:f,actor:p,nativePose:pose}=info;
    if(!f?.uid||p.life<=0||p.buffs?.cloak||info.height<45)return;
    let costume=f.costume||'original',clip;
    if(f.uid.startsWith('oc__vb_')){
      // Service PNGs have no suffix. Admit only identified walking cels.
      if(!info.costume||p.attack||p.hit||p.crouch)return;
      if(pose){
        if(!/^walk-[1-8]$/.test(pose.phase)||pose.action||pose.defense||pose.mobility)return;
        clip=pose.phase;
      }
      costume=info.costume.split('/').pop().replace(/\.[^.]+$/,'');
      if(costume===f.id)costume+='_service';
    }else{
      // Versus passes nativePose only for the regular combat renderer.
      if(!pose||pose.ko||pose.hit||pose.getup||
        pose.animationActive||pose.attack||pose.moveSlot)return;
      clip=pose.jump?'jump':pose.crouch?'crouch':pose.walk?'walk':pose.guard?'guard':null;
    }
    const key=f.uid+':'+costume;
    return clip?stances.get(key)?.[clip]:bindings.get(key);
  }

  // One-dimensional inverse resampling per fibre, using premultiplied alpha.
  // The pivot, centre of the body and feet stay byte-identical. No second
  // unwarped copy is left behind, including on fractional displacements.
  let scratch=new Uint8ClampedArray(0);
  // Locate the near side of a solid limb or pack across an air gap. Keep
  // one transparent texel between surfaces, even during a large impulse.
  // When the two share an outline there is no invented seam to separate.
  function barrier(size,reverse){
    const first=reverse?size*4-1:3,step=reverse?-4:4;
    let i=0;
    while(i<size&&scratch[first+i*step]<=8)i++;
    if(i>size*.14)return null;
    const start=i;
    while(i<size&&scratch[first+i*step]>8)i++;
    const edge=i;
    if(edge-start<2||edge>size*.65)return null;
    while(i<size&&scratch[first+i*step]<=8)i++;
    return i<size?{edge,gap:i-edge-1}:null;
  }
  // The passing foot can move underneath a tail, even when the source
  // drawing had clear air there. Keep the two moving legs out of the
  // resampling window, on the side nearest the free end of the cloth.
  function legEdge(rest,y,face){
    let edge=Infinity;
    for(const limb of rest.limbs){
      for(let i=0;i<4;i+=2){
        const x1=limb[i],y1=limb[i+1],x2=limb[i+2],y2=limb[i+3];
        if(y<Math.min(y1,y2)-rest.radius||y>Math.max(y1,y2)+rest.radius)continue;
        const t=clamp((y-y1)/(y2-y1||1),0,1);
        edge=Math.min(edge,face*(x1+t*(x2-x1))-rest.radius);
      }
    }
    return edge*face;
  }
  function paint(ctx,info,scene,settings){
    if(!settings?.accessories)return 0;
    const parts=partsFor(info);
    if(!parts)return 0;
    const {x,y,height,face}=info;
    if(!Number.isFinite(x+y+height)||Math.abs(face)!==1)return 0;
    const span=Math.max(height*.84,(info.width||0)*.81);
    const l=Math.max(0,Math.floor(x-span)),r=Math.min(ctx.canvas.width,Math.ceil(x+span));
    const u=Math.max(0,Math.floor(y-1.28*height)),v=Math.min(ctx.canvas.height,Math.ceil(y+height*.18));
    const w=r-l,h=v-u;
    if(w<12||h<32)return 0;
    let image;
    try{image=ctx.getImageData(l,u,w,h);}catch{return 0;}
    const data=image.data;
    let left=w,right=-1,top=h,bottom=-1;
    for(let row=0;row<h;row++){
      let a=0,b=w-1;
      while(a<w&&data[(row*w+a)*4+3]<38)a++;
      if(a===w)continue;
      while(b>a&&data[(row*w+b)*4+3]<38)b--;
      top=Math.min(top,row);bottom=row;left=Math.min(left,a);right=Math.max(right,b);
    }
    // A clipped silhouette would put the attachment at the wrong place.
    let W=right-left+1,H=bottom-top+1;
    if(left<2||right>=w-2||top<2||bottom>=h-2||W<14||H<40)return 0;
    // The leg cycle can halve the occupied width on a passing step.
    // Ribbons and hair remain tied to the original upper-body coordinates.
    const rest=root.CQC_COMBAT_SPRITES?.strideBounds?.(info.nativePose?.nativeSpriteMotion);
    if(rest&&rest.height>0){
      left=Math.min(rest.left,rest.right)-l;
      right=Math.max(rest.left,rest.right)-l;
      W=right-left;top=Math.round(rest.top-u);H=rest.height;
      if(left<1||right>=w-1||top<1||W<14)return 0;
    }
    const X=n=>Math.round((face===1?left:right)+n*.01*W*face);
    const Y=n=>Math.round(top+n*.01*H);
    let changed=0;
    for(const part of parts){
      const ribbon=part.kind==='ribbon';
      let anchor=ribbon?X(part.anchor):Y(part.top);
      let tip=ribbon?X(0):Y(part.bottom);
      const edgeA=ribbon?top-Math.ceil(.055*H):X(part.outside);
      const edgeB=ribbon?Y(part.limit):X(part.inside);
      const low=Math.max(1,Math.min(edgeA,edgeB));
      const end=Math.min((ribbon?h:w)-2,Math.max(edgeA,edgeB));
      if(ribbon){
        // On wide strides the knot travels past the middle of the silhouette.
        // Stop at the first deep column connected to the crown of the head.
        const crown=Y(4),neck=Y(15);
        for(let col=tip;col!==anchor;col+=face){
          if(data[(crown*w+col)*4+3]<120)continue;
          let row=crown;
          while(row<neck&&data[(row*w+col)*4+3]>72)row++;
          if(row===neck){anchor=col;break;}
        }
        // Fingers, packs and shoulders can be wider than the knot, especially
        // on a walk. Start flexion at the actual free end, not the canvas edge.
        search:while(tip!==anchor){
          for(let row=top;row<end;row++)if(data[(row*w+tip)*4+3]>58)break search;
          tip+=face;
        }
      }
      if(end-low<4||Math.abs(tip-anchor)<4)continue;
      if(scratch.length<(end-low+1)*4)scratch=new Uint8ClampedArray((end-low+1)*4);
      const sign=Math.sign(tip-anchor);
      for(let d=anchor+sign;d!==tip+sign;d+=sign){
        let startEdge=low,high=end;
        if(!ribbon&&rest?.limbs){
          const edge=legEdge(rest,d+u,face)-l;
          if(face===1)high=Math.min(high,Math.floor(edge));
          else startEdge=Math.max(startEdge,Math.ceil(edge));
        }
        // Stop at the transparent gap separating a streamer from the shoulder.
        if(ribbon)while(high>low&&data[(high*w+d)*4+3]>8)high--;
        const size=high-startEdge+1;
        if(size<5)continue;
        const t=(d-anchor)/(tip-anchor);
        const limit=Math.min(size*.15,Math.abs(tip-anchor)*.18);
        let delta=clamp(sway(part,t,info,scene.weather,H,rest),-limit,limit);
        if(Math.abs(delta)<.07)continue;
        const start=ribbon?(low*w+d)*4:(d*w+startEdge)*4,step=ribbon?4*w:4;
        for(let i=0;i<size;i++){
          const j=start+i*step;
          scratch[i*4]=data[j];scratch[i*4+1]=data[j+1];
          scratch[i*4+2]=data[j+2];scratch[i*4+3]=data[j+3];
        }
        // Where a coat joins a leg or a ribbon meets the shoulder the
        // fabric is restrained. Free ends surrounded by air can travel.
        const inner=ribbon||face===1?size-1:0;
        const both=part.outside>0||ribbon;
        const fade=ribbon?1:smooth((1-t)*5);
        const leftStop=inner===0||both?barrier(size,false):null;
        const rightStop=inner!==0||both?barrier(size,true):null;
        const from=leftStop?.edge||0,to=size-1-(rightStop?.edge||0);
        if(leftStop)delta=Math.max(delta,-leftStop.gap);
        if(rightStop)delta=Math.min(delta,rightStop.gap);
        if(Math.abs(delta)<.07||to-from<3)continue;
        for(let i=from+1;i<to;i++){
          const margin=Math.abs(i-inner);
          const lock=smooth(margin/(size*.46))*(both?smooth((size-1-margin)/(size*.26)):1);
          const source=clamp(i-delta*lock*fade,from,to-.001);
          if(Math.abs(source-i)<.045)continue;
          const a=Math.floor(source),b=(a+1)*4,k=source-a,j=start+i*step;
          const wa=scratch[4*a+3]*(1-k),wb=scratch[b+3]*k,alpha=wa+wb;
          if(!alpha&&!data[j+3])continue;
          for(let c=0;c<3;c++)data[j+c]=alpha?(scratch[4*a+c]*wa+scratch[b+c]*wb)/alpha:0;
          data[j+3]=alpha;
          changed++;
        }
      }
    }
    if(changed)ctx.putImageData(image,l,u);
    return changed;
  }
  root.CQC_OPTIQUE_ACCESSOIRES=Object.freeze({paint,catalogue});
})(globalThis);
