/* Story illustrations and backgrounds only. Never change a duel, unlock, story text or fighter identity. */
(() => {
  'use strict';
  const data = window.CQC55_DATA, plates = window.CQC56_PLATE_CATALOG;
  const locations = {
    bassin: [
      ['assets/chroniques-bassin/01.webp', 'Piscine technique abandonnée'],
      ['assets/chroniques-bassin/02.webp', 'Galerie au-dessus du bassin'],
      ['assets/chroniques-bassin/03.webp', 'Couloir de projections'],
      ['assets/chroniques-bassin/04.webp', 'Cabine des projecteurs'],
      ['assets/chroniques-bassin/05.webp', 'Bassin sans éclairage'],
      ['assets/chroniques-bassin/06.webp', 'Escalier de sortie']
    ],
    studio: [
      ['assets/chroniques-studio/01.webp', 'Studio blanc'],
      ['assets/chroniques-studio/02.webp', 'Régie d’enregistrement'],
      ['assets/chroniques-studio/03.webp', 'Plateau de simulation'],
      ['assets/chroniques-studio/04.webp', 'Salle de projection'],
      ['assets/chroniques-studio/05.webp', 'Nef abandonnée'],
      ['assets/chroniques-studio/06.webp', 'Chœur au petit matin']
    ],
    detention: [
      ['assets/chroniques-detention/01.webp', 'Vestiaire de la caserne'],
      ['assets/chroniques-detention/02.webp', 'Salle des opérations'],
      ['assets/chroniques-detention/03.webp', 'Salle de débriefing'],
      ['assets/chroniques-detention/04.webp', 'Laboratoire clinique'],
      ['assets/chroniques-detention/05.webp', 'Poste de contrôle'],
      ['assets/chroniques-detention/06.webp', 'Hangar d’essai']
    ]
  };
  for (const [folder, sets] of Object.entries(locations)) sets.forEach(([file, label], i) => {
    plates[folder + (i+1)] = {file, cols:1, rows:1, inset:0, fullScene:false, label, cells:[label]};
  });

  // Repeated sets within the authored stories. Limit matches to specific room names.
  function room(place, ending) {
    if (/^(Vestiaire\b|Coin des casiers)/u.test(place)) return 'detention1';
    if (/^(Salle de débriefing|Table de débriefing)/u.test(place)) return 'detention3';
    if (/^(Salle tactique|Table des opérations|Salle de rassemblement|Salle de briefing|Table (du|de) prochain briefing)/u.test(place))
      return ending && !place.includes('nocturne') ? 'detention3' : 'detention2';
    if (/^(Poste de contrôle|Salle de contrôle|Salle d’analyse|Galerie de diagnostic)/u.test(place)) return 'detention5';
    if (/^(Hangar |Sol du hangar|Parcours du hangar)/u.test(place)) return 'detention6';
    if (/^(Poste de transmission|Local de transmission)/u.test(place)) return 'radio-room';
    if (/^(Escalier de service|Escalier des ateliers|Escalier entre prison)/u.test(place)) return 'service-stairs';
    if (/^(Salle de projection|Salle des projections)/u.test(place)) return 'studio4';
    if (/^(Salle d’écoute|Studio d’archive|Studio de transmission|Régie après)/u.test(place)) return 'studio2';
    if (/^(Salle de répétition|Plateau de répétition|Plateau sans décor)/u.test(place)) return 'studio1';
    if (/^(Plateau (de simulation|de mission|de test|virtuel|tactique|d’épreuve)|Studio de test)/u.test(place)) return 'studio3';
  }

  // Specific locations in reading order, prologue 1–3 then epilogue 1–3.
  // Unlisted panels retain the original art direction. Never borrow another hero's painting.
  const scenes = {
    // Story-specific corrections. A shared place name (e.g. "pont") can
    // refer to a ship, a forest path or an offshore exercise platform.
    core__pyro: {1:'war:1',3:'endings-war58:1'},
    archive__eli: {0:'jungle:5',4:'endings-jungle58:5'},
    archive__vince: {4:'endings-extra58:5'},
    archive__golab: {1:'war:1',2:'endings-war58:1',3:'endings-extra58:5',5:'virtual:0'},
    archive__naked_delta: {0:'jungle:5',4:'endings-jungle58:5'},
    archive__raiden_vr: {0:'studio3',1:'detention5',2:'virtual:3',3:'studio1',5:'endings-virtual58:3'},
    archive__ddog: {5:'sea:1'},
    archive__scott_dolph: {2:'sea:1',4:'interiors57:0',5:'endings-sea58:0'},
    archive__dhorse: {1:'desert:0',2:'endings-desert58:0',3:'desert:0'},
    archive__arcade_operator: {0:'studio3'},
    archive__holly_white: {5:'signals59:5'},
    archive__jennifer_sr: {3:'operations58:2'},
    completion44__msf_soldier_44: {1:'supplement57:2',2:'sea:1',3:'endings-sea58:1'},
    completion44__praying_mantis_pmc_44: {5:'jungle:2'},
    completion44__werewolf_pmc_44: {5:'detention1'},
    roster50__ellen_mg1: {5:'jungle:5'},
    roster50__jennifer_mg1: {3:'endings-sea58:3'},
    roster50__four_horsemen_mg2: {1:'detention6',3:'endings-sea58:3'},
    roster50__boris_mgr: {3:'detention2'},
    roster50__courtney_mgr: {3:'studio3'},
    roster51__volgin_delta: {5:'operations58:3'},
    roster51__fury_delta: {2:'departures58:5',3:'resolutions58:4'},
    npc53__paz_gz: {3:'interiors57_end:1',5:'interiors57_end:2'},
    npc53__mammal_pod_pw: {4:'signals59:3'},
    npc53__malak_tpp: {0:'snow:1',5:'endings-extra58:5'},
    core__cunningham: {3:'resolutions58:4'},
    core__vamp_mgs4: ['bassin1','bassin2','bassin3','bassin4','bassin5','bassin6'],
    core__campbell_mpo: {3:'endings-jungle58:2'},
    core__khamsin: {5:'resolutions58:2'},
    core__raikov_mgs3: {3:'detention3'},
    core__john_sr: {0:'radio-room',1:'operations58:2',4:'operations58:3',5:'departures58:0'},
    core__nick_sr: {4:'detention3'},
    core__ed_mgs4: {0:'detention5',1:'war:2',4:'detention3'},
    core__jonathan_mgs4: {1:'detention2'},
    archive__laughing_beauty: ['studio1','studio3','bassin3','studio1','studio2','interiors57_end:5'],
    archive__raging_beauty: {1:'studio2',2:'bassin3'},
    archive__crying_beauty: {0:'interiors57:2',2:'virtual:3',4:'pump-room',5:'interiors57_end:3'},
    archive__screaming_beauty: ['studio5','studio5','supplement57:1','studio6','studio6','operations58:1'],
    archive__drebin: {0:'supplement57:4',2:'war:1',4:'endings-war58:1',5:'endings-war58:0'},
    archive__skull_face: {1:'departures58:3',2:'bassin3',3:'studio4',5:'resolutions58:2'},
    archive__man_on_fire: {1:'interiors57:1',4:'supplement57:0',5:'supplement57:0'},
    archive__tretij: {1:'studio3',2:'studio1',3:'interiors57_end:5'},
    archive__captain: {0:'virtual:4',4:'endings-war58:1',5:'endings-virtual58:2'},
    archive__reeve: {2:'virtual:2',3:'endings-virtual58:0',4:'endings-virtual58:4',5:'endings-virtual58:2'},
    archive__seth: {1:'detention5'},
    archive__snake_tts: {0:'endings-snow58:2',1:'service-stairs',3:'snow:0',4:'studio4',5:'endings-snow58:0'},
    archive__johnny_mgs1: {0:'operations58:2',5:'mess-hall'},
    archive__sergei_gurlukovich: {3:'endings-extra58:5',4:'resolutions58:1'},
    archive__chico_pw: {0:'jungle:0',2:'departures58:4',5:'endings-jungle58:5'},
    archive__ishmael: {3:'endings-extra58:3',4:'interiors57_end:1',5:'supplement57:0'},
    archive__dwalker: {3:'operations58:5'},
    archive__walker_gear: {5:'endings-desert58:0'},
    archive__elisa: {3:'endings-desert58:4'},
    archive__skowronski_mpo: {1:'radio-room'},
    archive__chris_survive: {0:'interiors57:4',3:'endings-virtual58:0',5:'interiors57_end:4'},
    archive__nicholas_survive: {1:'war:1'},
    archive__dan_survive: {0:'operations58:0',1:'war:1',2:'jungle:2',3:'endings-virtual58:0',4:'operations58:1',5:'endings-virtual58:4'},
    archive__carter_survive: {4:'detention3',5:'endings-virtual58:2'},
    completion__gekko_mgs4: {5:'endings-war58:1'},
    completion__mk3_mgs4: {1:'detention5',2:'detention6'},
    completion__little_gray_mgs4: {0:'supplement57:4',2:'studio3',4:'endings-war58:1',5:'supplement57:4'},
    completion44__armored_wanderer_44: {1:'detention2',2:'departures58:4',4:'endings-war58:1'},
    roster50__campbell_mg2: {3:'operations58:3',5:'radio-room'},
    roster50__kasler_mg2: {1:'virtual:3',5:'signals59:5'},
    roster50__campbell_mgs1: {1:'radio-room',3:'detention5'},
    roster50__naomi_mgs1: {2:'detention4',3:'interiors57:4'},
    roster50__rose_mgs2: {3:'sea:5',5:'resolutions58:0'},
    roster50__emma_mgs2: {0:'sea:2',2:'sea:1',4:'interiors57:0',5:'endings-sea58:1'},
    roster50__johnson_mgs2: {3:'endings-sea58:3',4:'supplement57:4'},
    roster50__sunny_mgs4: {4:'endings-war58:5'},
    roster50__naomi_mgs4: {0:'detention4',1:'interiors57:2',5:'interiors57_end:3'},
    roster50__meiling_mgs4: {4:'interiors57:0',5:'endings-sea58:0'},
    roster50__codetalker_mgsv: {1:'detention4'},
    roster51__meryl_tts: {5:'interiors57_end:4'},
    roster51__otacon_tts: {3:'interiors57_end:3',5:'endings-war58:1'},
    roster51__ocelot_tts: {0:'detention6',3:'endings-snow58:2'},
    roster51__liquid_tts: {5:'endings-snow58:2'},
    roster51__mantis_tts: {4:'bassin4'},
    roster51__wolf_tts: {1:'endings-snow58:0',3:'snow:0',5:'endings-snow58:4'},
    roster51__raven_tts: {1:'endings-snow58:2',2:'endings-snow58:0',3:'endings-snow58:3',4:'endings-war58:1',5:'snow:4'},
    roster51__johnny_tts: {4:'endings-snow58:0',5:'endings-snow58:4'},
    roster51__sorrow_mgs3: {1:'endings-jungle58:0',2:'jungle:0',3:'endings-jungle58:0',4:'jungle:0',5:'endings-jungle58:0'},
    roster51__sorrow_delta: {1:'endings-jungle58:0',2:'jungle:0',3:'endings-jungle58:0',4:'jungle:0'},
    roster51__zero_delta: {0:'radio-room',2:'studio3'},
    roster51__raikov_delta: {5:'endings-jungle58:2'},
    roster51__guy_savage_delta: {0:'resolutions58:2',1:'resolutions58:3',3:'resolutions58:3',5:'resolutions58:2'},
    roster51__pliskin_mgs2: {2:'sea:1',3:'endings-sea58:1',4:'endings-sea58:3',5:'endings-extra58:5'},
    roster51__miller_mgs1: {2:'snow:4',3:'endings-snow58:5',4:'signals59:4',5:'endings-snow58:4'},
    npc53__dr_clark_mgs1: {0:'detention4',2:'interiors57:2',3:'detention4'},
    npc53__carlos_esmeralda_mgs1: {1:'studio2',3:'supplement57:3',4:'interiors57_end:5',5:'studio3'},
    npc53__dead_cell_mystic_mgs2: {1:'studio3',3:'interiors57_end:5',5:'studio1'},
    npc53__old_boy_mgs2: {2:'studio3',4:'interiors57_end:5'},
    npc53__doc_wilson_mgs2: {0:'detention4',2:'interiors57:1',3:'endings-desert58:4',4:'interiors57_end:3'},
    npc53__skull_face_gz: {3:'endings-desert58:2',5:'supplement57:3'},
    npc53__kaz_gz: {2:'sea:1'},
    npc53__gw_ai_mgs4: {2:'bassin3'},
    npc53__roddy_louiz_acid2: {0:'departures58:1',5:'supplement57:5'},
    npc53__joseph_gruen_survive: {0:'virtual:4',3:'detention3',4:'resolutions58:0',5:'endings-virtual58:4'},
    npc53__chloe_dubois_survive: {0:'virtual:4',1:'war:1',2:'virtual:2',3:'endings-virtual58:0',4:'endings-jungle58:5',5:'endings-virtual58:4'},
    npc53__enrique_survive: {0:'virtual:2',3:'endings-virtual58:0',5:'endings-virtual58:4'}
  };
  // Real stage layers are used for simulations. These are matching stills while they load.
  const simulations = {
    afghan_ruins:['desert:0','endings-desert58:0'],
    dite:['virtual:2','endings-virtual58:2'], middle_east:['war:0','endings-war58:0'],
    world_marshal:['war:2','endings-war58:2'], mother_base:['desert:1','endings-desert58:1']
  };
  // Each painting tells one particular moment in the story. Never assign these
  // to another character based on place names shared between campaigns.
  const paintedStories = {
    archive__raiden_vr: {key:'secondes', files:[
      'assets/chroniques-secondes/01.png', 'assets/chroniques-secondes/02.png',
      'assets/chroniques-secondes/03.png', 'assets/chroniques-secondes/04.png',
      'assets/chroniques-secondes/05.png', 'assets/chroniques-secondes/06.png'
    ]},
    core__campbell_mpo: {key:'vehicule', files:[
      'assets/chroniques-vehicule/01.png', 'assets/chroniques-vehicule/02.png',
      'assets/chroniques-vehicule/03.png', 'assets/chroniques-vehicule/04.png',
      'assets/chroniques-vehicule/05.png', 'assets/chroniques-vehicule/06.png'
    ]},
    archive__paz: {key:'mesure', files:[
      'assets/chroniques-mesure/01.png', 'assets/chroniques-mesure/02.png',
      'assets/chroniques-mesure/03.png', 'assets/chroniques-mesure/04.png',
      'assets/chroniques-mesure/05.png', 'assets/chroniques-mesure/06.png'
    ]},
    archive__naked_delta: {key:'coutures', files:[
      'assets/chroniques-coutures/01.png', 'assets/chroniques-coutures/02.png',
      'assets/chroniques-coutures/03.png', 'assets/chroniques-coutures/04.png',
      'assets/chroniques-coutures/05.png', 'assets/chroniques-coutures/06.png'
    ]},
    roster51__volgin_delta: {key:'maquette', files:[
      'assets/chroniques-maquette/01.png', 'assets/chroniques-maquette/02.png',
      'assets/chroniques-maquette/03.png', 'assets/chroniques-maquette/04.png',
      'assets/chroniques-maquette/05.png', 'assets/chroniques-maquette/06.png'
    ]},
    completion44__msf_soldier_44: {key:'dojo', files:[
      'assets/chroniques-dojo/01.png', 'assets/chroniques-dojo/02.png',
      'assets/chroniques-dojo/03.png', 'assets/chroniques-dojo/04.png',
      'assets/chroniques-dojo/05.png', 'assets/chroniques-dojo/06.png'
    ]},
    npc53__mosquito_tpp: {key:'ecusson', files:[
      'assets/chroniques-ecusson/01.png', 'assets/chroniques-ecusson/02.png',
      'assets/chroniques-ecusson/03.png', 'assets/chroniques-ecusson/04.png',
      'assets/chroniques-ecusson/05.png', 'assets/chroniques-ecusson/06.png'
    ]},
    archive__snake_tts: {key:'cadre', files:[
      'assets/chroniques-cadre/01.png', 'assets/chroniques-cadre/02.png',
      'assets/chroniques-cadre/03.png', 'assets/chroniques-cadre/04.png',
      'assets/chroniques-cadre/05.png', 'assets/chroniques-cadre/06.png'
    ]},
    completion44__diamond_dogs_scout_44: {key:'fenetre', files:[
      'assets/chroniques-fenetre/01.png', 'assets/chroniques-fenetre/02.png',
      'assets/chroniques-fenetre/03.png', 'assets/chroniques-fenetre/04.png',
      'assets/chroniques-fenetre/05.png', 'assets/chroniques-fenetre/06.png'
    ]},
    npc53__viscount_tpp: {key:'registre', files:[
      'assets/chroniques-registre/01.png', 'assets/chroniques-registre/02.png',
      'assets/chroniques-registre/03.png', 'assets/chroniques-registre/04.png',
      'assets/chroniques-registre/05.png', 'assets/chroniques-registre/06.png'
    ]},
    npc53__malak_tpp: {key:'carton', files:[
      'assets/chroniques-carton/01.png', 'assets/chroniques-carton/02.png',
      'assets/chroniques-carton/03.png', 'assets/chroniques-carton/04.png',
      'assets/chroniques-carton/05.png', 'assets/chroniques-carton/06.png'
    ]},
    archive__virgil_at9: {key:'virgil', files:[
      'assets/chroniques-virgil/01.png', 'assets/chroniques-virgil/02.png',
      'assets/chroniques-virgil/03.png', 'assets/chroniques-virgil/04.png',
      'assets/chroniques-virgil/05.png', 'assets/chroniques-virgil/06.png'
    ]},
    archive__snake_nes: {key:'sentier', files:[
      'assets/chroniques-sentier/01.png', 'assets/chroniques-sentier/02.png',
      'assets/chroniques-sentier/03.png', 'assets/chroniques-sentier/04.png',
      'assets/chroniques-sentier/05.png', 'assets/chroniques-sentier/06.png'
    ]},
    completion44__xof_trooper_44: {key:'quai', files:[
      'assets/chroniques-quai/01.png', 'assets/chroniques-quai/02.png',
      'assets/chroniques-quai/03.png', 'assets/chroniques-quai/04.png',
      'assets/chroniques-quai/05.png', 'assets/chroniques-quai/06.png'
    ]},
    core__amanda_pw: {key:'amanda', files:[
      'assets/chroniques-amanda/01.png', 'assets/chroniques-amanda/02.png',
      'assets/chroniques-amanda/03.png', 'assets/chroniques-amanda/04.png',
      'assets/chroniques-amanda/05.png', 'assets/chroniques-amanda/06.png'
    ]}
  };
  // One sheet per story, in reading order. Keep the original painted
  // environments addressable in the gallery, including the pool deck.
  const sheets={
    core__vamp_mgs4:['goutte','assets/chroniques-lucarne/goutte.webp'],
    core__cunningham:['cachet','assets/chroniques-lucarne/cachet.webp'],
    archive__dhorse:['sangle','assets/chroniques-lucarne/sangle.webp'],
    archive__captain:['gourde','assets/chroniques-lucarne/gourde.webp'],
    completion44__gurlukovich_merc_44:['quittance','assets/chroniques-lucarne/quittance.webp'],
    archive__arcade_operator:['borne','assets/chroniques-lucarne/borne.webp']
  };
  for(const [uid,[set,file]] of Object.entries(sheets)){
    const story=data.stories[uid];
    if(!story||story.edition==='simulation')continue;
    const panels=[...story.intro,...story.outro];
    if(panels.length!==6||panels.some(c=>c.visual?.fullScene||plates[c.visual?.set]?.fullScene))continue;
    plates[set]={file,cols:2,rows:3,inset:4,fullScene:true,label:story.title,cells:panels.map(c=>c.title)};
    panels.forEach((card,tile)=>{card.visual={set,tile,environment:card.place,fullScene:true};});
  }
  const used = new Set();
  let complete = 0, partial = 0, painted = 0, composed = 0;
  for (const story of Object.values(data.stories)) {
    let illustrated = 0;
    for (const phase of ['intro','outro']) story[phase].forEach((card, page) => {
      const ending = phase === 'outro', visual = card.visual || {};
      const series = paintedStories[story.uid];
      if (series && story.edition !== 'simulation') {
        const index = page + (ending ? story.intro.length : 0) + 1;
        const set = series.key + index, label = card.title;
        const file = series.files[index-1];
        plates[set] = {file, cols:1, rows:1, inset:0, fullScene:true, label, cells:[label]};
        card.visual = {set, tile:0, environment:label, fullScene:true};
      } else if (!visual.fullScene && !plates[visual.set]?.fullScene) {
        const ref = story.edition === 'simulation' ? simulations[card.stage]?.[Number(ending)]
          : scenes[story.uid]?.[page + (ending ? story.intro.length : 0)] || room(card.place, ending);
        if (ref) {
          const [set, cell = '0'] = ref.split(':'), tile = Number(cell);
          const environment = plates[set]?.cells?.[tile];
          if (environment) card.visual = {...visual, set, tile, environment};
        }
      }
      if (story.edition !== 'simulation') {
        used.add(card.visual.set + ':' + card.visual.tile);
        if (card.visual.fullScene || plates[card.visual.set]?.fullScene) illustrated++;
      }
    });
    if (story.edition === 'simulation') continue;
    const panels = story.intro.length + story.outro.length;
    if (illustrated === panels) complete++;
    else if (illustrated) partial++;
    painted += illustrated;
    composed += panels - illustrated;
  }
  const all = Object.values(plates), available = all.reduce((n, p) => n + p.cells.length, 0);
  const full = all.reduce((n, p) => n + (p.fullScene ? p.cells.length : 0), 0);
  Object.assign(data.counts, {
    fullScenePaintings:full, fullSceneUses:painted, composedScenes:composed,
    fullyPaintedStories:complete, partiallyPaintedStories:partial,
    availableArtCells: available, usedArtCells: used.size,
    paintedEnvironments: available - full
  });
})();
