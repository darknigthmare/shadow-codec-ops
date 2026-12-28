import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const read=path=>readFileSync(new URL('../public/cqc/'+path,import.meta.url));
const runtime=read('src/cqc-zombie-archive.js').toString();
const sandbox={};
sandbox.window=sandbox;
runInNewContext(read('src/cqc-releve-actions.js').toString(),sandbox);
const names=['CIMES','ASCENSION','CRETE','FRONT','VESTIAIRE','ELAN','CAP','RIVE','ARC',
  'DELTA','ONDE','FLUX','PRISME','SILLAGE','RESSAC','BALISE','VIGIE','PHARE','ESSOR','ENVOL','BASTION','RELAIS','BINOME','ESCALE','ESSAIM','HORDE','INSIGNE','ARMATURE','SOIREE','FURRY','RETRO','DITE'].map(name=>'CQC_'+name+'_ACTIONS');
const groups=names.map(key=>structuredClone(sandbox[key]));
const [cimes,ascension,crete,front,rising,elan,cap,rive,arc,delta,onde,flux,prisme,sillage,ressac,balise,vigie,phare,essor,envol,bastion,relais,binome,escale,essaim,horde,insigne,armature,soiree,furry,retro,dite]=groups;
const rows=groups.flat();
const since=first=>new Set(groups.slice(groups.indexOf(first)).flat());
const indexed=since(rive),modern=since(onde);
const commands=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const play=(catalogs=groups)=>{
  const ctx=Object.fromEntries(names.map((name,i)=>[name,catalogs[i]]));
  runInNewContext(runtime,ctx);
  return ctx.CQC_ZOMBIE_ARCHIVE.supplement;
};
function rest(r){
  const poses=(file,sha256,rect)=>({idle:{fps:1,loop:true,frames:[{file,sha256,rect}]}});
  return {uid:r.uid,coverage:'static-pose',facing:r.sourceFacing??1,mirror:!r.oppositeSource,
    review:{status:r.oppositeSource?'approved':'archive'},
    actions:poses(r.source,r.sourceSHA256,r.sourceRect),
    ...(r.oppositeSource?{oppositeActions:poses(r.oppositeSource,r.oppositeSHA256,r.oppositeSourceRect)}:{})};
}

test('Each outfit in Cimes, Ascension, Crête, Front, Rising, Élan, Cap, Rive, Arc, Delta, Onde, Flux, Prisme, Sillage, Ressac, Balise, Vigie, Phare, Essor, Envol, Bastion, Relais, Binôme, Escale, Essaim, Horde, Insigne, Armature, Soirée, Furry, Rétro and Dité has six separate poses and keeps its own original views',()=>{
  const supplement=play(),digests=new Set(),rests=new Set();
  assert.equal(cimes.length,13);
  assert.equal(ascension.length,30);
  assert.equal(crete.length,25);
  assert.equal(front.length,49);
  assert.equal(rising.length,7);
  assert.equal(elan.length,48);
  assert.equal(cap.length,33);
  assert.equal(insigne.length,202);
  assert.equal(new Set(insigne.map(r=>r.uid)).size,29);
  assert.equal(hash(JSON.stringify(insigne.map(r=>[r.uid,r.id]))),'47b9887945067ba5c606d90c8cb1f52d41a561bea6a4cce6bfd2cc98c687338f');
  assert.ok(insigne.every(r=>[1,-1].includes(r.sourceFacing)&&!r.oppositeSheet));
  assert.deepEqual(insigne.flatMap((r,i)=>r.sourceFacing===-1?[i+1380]:[]),[1394,1403,1406]);
  assert.deepEqual(insigne.flatMap((r,i)=>r.oppositeSource?[i+1380]:[]),
    [1422,1423,1425,1426,1428,1429,1430,1432,1435,1442,1443,1444,1445,1447,1448,1449,1451,1454,1455,1472,1493]);
  assert.equal(insigne.filter(r=>r.id.startsWith('official--')&&!r.oppositeSource).length,181);
  assert.equal(insigne.filter(r=>r.uid==='core__snake_pw'&&r.id.startsWith('pw-')&&r.oppositeSource).length,17);
  assert.equal(insigne.filter(r=>r.uid==='core__old_snake'&&r.id.startsWith('mgs4-')&&r.oppositeSource).length,4);
  assert.equal(horde.length,190);
  assert.equal(new Set(horde.map(r=>r.uid)).size,190);
  assert.equal(hash(JSON.stringify(horde.map(r=>[r.uid,r.id]))),'2fa61cd51584fd2577207b2b65cc8b2d63fcb74a173aa2dfc7e20cf8b6203240');
  assert.ok(horde.every(r=>r.sourceFacing===1&&!r.oppositeSheet));
  assert.deepEqual(horde.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),
    ['core__snake_pw','core__skull_mist','core__skull_sniper','roster50__kaz_mgsv'].map(uid=>[uid,'zombie']));
  assert.equal(horde.filter(r=>r.id==='zombie-archive').length,185);
  assert.deepEqual(horde.filter(r=>r.id==='oc-zombie-atelier').map(r=>r.uid),['archive__xof_hospital_1984']);
  // The two Ghost Babel records intentionally share a source cell only.
  const pair=['completion__augustine_eguabon','roster51__general_gb'].map(uid=>horde.find(r=>r.uid===uid));
  assert.deepEqual(pair.map(r=>[r.source,r.sourceRect]),Array(2).fill(['assets/zombie-archive/p18.png',[618,4,172,332]]));
  assert.notEqual(pair[0].sheet.sha256,pair[1].sheet.sha256);
  assert.equal(essaim.length,126);
  assert.equal(new Set(essaim.map(r=>r.uid)).size,21);
  assert.ok(essaim.every(r=>r.sourceFacing===1));
  assert.deepEqual(essaim.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),
    ['zombie','survive','metalgear'].map(id=>['pass40__raiden_r00',id]));
  assert.equal(escale.length,48);
  assert.equal(new Set(escale.map(r=>r.uid)).size,8);
  assert.ok(escale.every(r=>r.sourceFacing===1&&!r.oppositeSource));
  assert.equal(binome.length,18);
  assert.equal(binome.filter(r=>r.id.startsWith('official--')).length,6);
  assert.ok(binome.every(r=>r.sourceFacing===1&&!r.oppositeSource));
  assert.equal(relais.length,32);
  assert.equal(relais.filter(r=>r.id.startsWith('official--')).length,7);
  assert.ok(relais.every(r=>r.sourceFacing===1&&!r.oppositeSource));
  assert.equal(bastion.length,27);
  assert.equal(bastion.filter(r=>r.id.startsWith('official--')).length,22);
  assert.deepEqual(bastion.filter(r=>r.sourceFacing===-1).map(r=>r.id),
    ['official--tgs2017-female','official--tgs2017-male']);
  assert.equal(envol.length,105);
  assert.equal(envol.filter(r=>r.oppositeSource).length,20);
  assert.equal(essor.length,50);
  assert.equal(essor.filter(r=>r.oppositeSource).length,0);
  assert.equal(phare.length,66);
  assert.equal(phare.filter(r=>r.oppositeSource).length,13);
  assert.equal(vigie.length,48);
  assert.equal(vigie.filter(r=>r.oppositeSource).length,0);
  assert.equal(balise.length,24);
  assert.equal(balise.filter(r=>r.oppositeSource).length,0);
  assert.equal(ressac.length,12);
  assert.equal(ressac.filter(r=>r.oppositeSource).length,0);
  assert.equal(sillage.length,12);
  assert.equal(sillage.filter(r=>r.oppositeSource).length,0);
  assert.equal(prisme.length,120);
  assert.equal(prisme.filter(r=>r.oppositeSource).length,0);
  assert.equal(flux.length,20);
  assert.equal(flux.filter(r=>r.oppositeSource).length,0);
  assert.equal(onde.length,106);
  assert.equal(onde.filter(r=>r.oppositeSource).length,32);
  assert.equal(delta.length,80);
  assert.equal(delta.filter(r=>r.oppositeSource).length,5);
  assert.equal(arc.length,30);
  assert.equal(arc.filter(r=>r.oppositeSource).length,2);
  assert.equal(rive.length,30);
  assert.equal(rive.filter(r=>r.oppositeSource).length,0);
  assert.equal(cap.filter(r=>r.oppositeSource).length,13);
  assert.equal(elan.filter(r=>r.oppositeSource).length,23);
  assert.equal(front.filter(r=>r.oppositeSource).length,20);
  assert.equal(crete.filter(r=>r.oppositeSource).length,11);
  assert.equal(cimes.filter(r=>r.oppositeSource).length,3);
  assert.equal(ascension.filter(r=>r.oppositeSource).length,21);
  for(const [index,r] of rows.entries()){
    const {sheet,oppositeSheet}=r,base=rest(r),before=structuredClone(base),actual=supplement(base,r.id);
    assert.equal(actual.coverage,'action-frames');
    assert.equal(supplement(base,r.id),actual);
    assert.equal(supplement(base,'original'),base);
    assert.deepEqual(base,before);
    assert.equal(sheet.file,'assets/wardrobe-archive/releve-actions-'+String(31+index).padStart(3,'0')+'.png');
    const png=read(sheet.file);
    assert.equal(hash(png),sheet.sha256);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1536,1024,(indexed.has(r))?3:6]);
    if(indexed.has(r)){
      // Indexed PNGs must include a transparent palette and alpha table.
      assert.ok(png.includes(Buffer.from('PLTE'))&&png.includes(Buffer.from('tRNS')));
    }
    digests.add(sheet.sha256);
    if(oppositeSheet){
      assert.equal(hash(read(oppositeSheet.file)),oppositeSheet.sha256);
      digests.add(oppositeSheet.sha256);
    }
    for(const side of ['actions','oppositeActions']){
      if(!base[side])continue;
      assert.equal(actual[side].idle,base[side].idle);
      const first=base[side].idle.frames[0];
      rests.add(first.file+':'+first.rect);
      assert.equal(hash(read(first.file)),first.sha256);
      const page=side==='oppositeActions'&&oppositeSheet||sheet;
      for(const [name,cell] of Object.entries(page.cells)){
        const f=actual[side][name].frames[0];
        assert.deepEqual([...f.rect],[cell.x,cell.y,cell.w,cell.h]);
        assert.deepEqual([...f.pivot],cell.pivot);
        assert.equal(f.file,page.file);
        if((essor.includes(r)||envol.includes(r)||bastion.includes(r)||relais.includes(r)||binome.includes(r)||escale.includes(r)||essaim.includes(r)||horde.includes(r)||insigne.includes(r)||armature.includes(r)||soiree.includes(r)||furry.includes(r)||retro.includes(r)||dite.includes(r))&&['walk','guard','crouch'].includes(name)){
          assert.ok(cell.previewDatumX>0&&cell.previewDatumX<cell.w);
          assert.equal(f.previewDatumX,cell.previewDatumX);
        }
        assert.equal(!!f.reflected,side==='oppositeActions'&&!oppositeSheet);
      }
    }
    const map=actual.actionMap;
    assert.equal(Object.keys(map).length,10);
    for(const name of Object.values(map))assert.ok(sheet.cells[name]);
    if(modern.has(r)){
      // Existing options for these incarnations stay on their own tracks.
      const expected={
        core__snake_pw:'acagag',
        npc53__adam_mgs3:'acawag',
        npc53__adam_prototype_mgs4:'acawag',
        roster51__granin_delta:'agwwag',
        roster50__alice_acid:'agwgag',
        archive__arcade_operator:'acawag',
        pass19__assassin_box_pw:'acwcac',
        completion__augustine_eguabon:'acagag',
        npc53__bb_acid2:'aawgag',
        core__bigboss_sr:'agacac',
        core__snake_gz:'acacac',
        core__bigboss_mg1:'acawag',
        core__bigboss_mg2:'acawag',
        completion__big_boss_epilogue:'acagag',
        completion44__black_chamber_soldier_44:'acawag',
        roster50__boris_mgr:'acawag',
        pass19__bomb_box_pw:'ccwcac',
        pass19__smoke_box_pw:'ccwcag',
        pass19__stun_box_pw:'ccwcac',
        pass19__box_tank_pw:'acwcag',
        pass19__box_tank_smoke_pw:'acwcac',
        pass19__box_tank_stun_pw:'acwcag',
        roster50__mcbride_gb:'acawac',
        npc53__carlos_esmeralda_mgs1:'agwwag',
        archive__carter_survive:'agwwag',
        archive__chaigidiel:'acawag',
        npc53__schmeiser_acid:'agwwag',
        npc53__chico_gz:'agcwac',
        roster50__codetalker_mgsv:'acgwag',
        roster50__colonel_ai_mgs2:'agwgac',
        npc53__daniel_quinn_mgs2:'agwgag',
        archive__skowronski_mpo:'acawag',
        npc53__consuela_acid2:'acawag',
        roster50__courtney_mgr:'agwwag',
        completion__dalton_acid2:'acawag',
        npc53__dave_copeland_acid2:'acawag',
        npc53__dead_cell_mystic_mgs2:'agwgag',
        archive__decoy:'acgcag',
        roster51__decoy_tts:'acgcac',
        npc53__delgado_acid2:'aawgac',
        roster50__diane_mg1:'acawag',
        roster51__dolzaev_mgr:'agagag',
        roster50__anderson_mgs1:'acawag',
        npc53__dr_clark_mgs1:'agwwag',
        roster50__marv_mg2:'agwwag',
        roster50__madnar_mg1:'agwwag',
        roster50__ellen_mg1:'agwwag',
        npc53__escobar_acid2:'acgwag',
        completion__eva_mpo:'acawag',
        core__fatman:'acgwac',
        completion__flemming_acid:'agwwag',
        roster50__four_horsemen_mg2:'acagag',
        archive__fox_plus:'acawag',
        completion44__fox_trooper_mpo_44:'acawag',
        completion__gekko_mgs4:'acagac',
        archive__genome_mgo1:'acawag',
        roster50__kasler_mg2:'acawag',
        npc53__glaz_gz:'acgwac',
        archive__gray_fox_mg1:'acawag',
        roster51__guy_savage_delta:'acwgag',
        npc53__hans_davis_acid:'acawag',
        archive__harab:'acawac',
        roster50__huey_pw:'agwwac',
        roster51__raikov_delta:'acawag',
        roster50__harks_gb:'agwwag',
        npc53__jeff_jones_acid:'acawag',
        roster50__jennifer_mg1:'acawag',
        archive__jennifer_sr:'agwwag',
        roster50__houseman_mgs1:'acawag',
        roster50__jacobsen_mg2:'agwwag',
        core__john_sr:'acawag',
        roster50__johnny_sr_mgs3:'acawag',
        roster51__johnny_delta:'acawag',
        roster51__johnny_tts:'acawag',
        core__jonathan_mpo:'acawag',
        core__jonathan_mgs4:'acawag',
        npc53__kaz_gz:'acawac',
        roster50__baker_mgs1:'acawag',
        roster50__kevin_mgr:'acawag',
        npc53__lena_arrow_acid:'acawag',
        completion__little_gray_mgs4:'acwwag',
        pass19__love_box_pw:'gcwcag',
        npc53__lucinda_acid2:'agwwag',
        npc53__zero_2014_mgs4:'acawag',
        roster51__zero_delta:'acawag',
        npc53__zero_mpo:'acawag',
        roster51__miller_mgs1:'acagag',
        npc53__max_wark_mgs2:'agwgag',
        roster50__meiling_gb:'agwwag',
        roster50__takiyama_acid2:'acgwag',
        npc53__minette_acid:'agwwag',
        npc53__morpho_gz:'acwgag',
        npc53__msf_medic_gz:'agwwag',
        core__nick_sr:'acgwag',
        core__night_fright:'acacag',
        roster51__sokolov_delta:'agwwag',
        npc53__sokolov_mpo:'agwwag',
        completion44__ocelot_unit_soldier_44:'acawag',
        roster51__ocelot_delta:'acwgag',
        npc53__old_boy_mgs2:'aawgag',
        npc53__old_snake_mpo_plus:'acawag',
        archive__old_snake_touch:'acgwag',
        npc53__vr_otacon_mobile:'agwgag',
        roster50__otacon_mobile:'agwwag',
        roster51__otacon_tts:'agwwag',
        npc53__palitz_gz:'acgwag',
        roster51__paramedic_delta:'agwwag',
        npc53__paramedic_mpo:'agwwag',
        completion44__parasite_camo_44:'acwcac',
        roster50__stillman_mgs2:'acgwag',
        completion44__praying_mantis_pmc_44:'acawag',
        roster50__nmani_mgr:'agwwag',
        roster51__ghost_mpo:'agwwag',
        npc53__raiden_mpo_plus:'acawag',
        completion__raikov_mpo:'acawag',
        completion44__raven_sword_pmc_44:'acgwac',
        archive__reeve:'acacac',
        pass19__rescue_box_pw:'gcwcac',
        npc53__roddy_louiz_acid2:'acawag',
        npc53__rodzinski_acid2:'acawac',
        roster50__mccoy_acid:'acgwag',
        completion__ronald_lensen:'acawag',
        roster50__campbell_gb:'acawag',
        roster50__schneider_mg1:'acawag',
        archive__sergei_gurlukovich:'acawag',
        npc53__shabani_tpp:'agwwag',
        roster51__sigint_delta:'acawag',
        npc53__sigint_mpo:'agwwag',
        npc53__skull_face_gz:'acawag',
        core__skull_mist:'acawag',
        core__skull_sniper:'acawac',
        roster51__wolf_tts:'awgwac',
        archive__social_agent:'acgwag',
        archive__snake_mobile:'acawag',
        core__snake_sr:'acawag',
        archive__snake_vr:'acawag',
        completion__sophie_ndram:'acawag',
        roster50__steve_mg1:'acawag',
        npc53__teliko_mpo:'acawag',
        completion44__tengu_soldier_44:'aaagag',
        npc53__boss_horse_mgs3:'aawwag',
        roster50__commander_mobile:'aaagag',
        roster51__end_delta:'agccac',
        npc53__end_parrot_mgs3:'aagwag',
        roster51__fear_delta:'acwcag',
        roster51__fury_delta:'acwgag',
        roster51__general_gb:'acagac',
        roster51__pain_delta:'agawac',
        roster51__sorrow_mgs3:'agwgag',
        roster51__sorrow_delta:'agwgag',
        npc53__viscount_tpp:'agwwag',
        archive__koppelthorn:'agwwag',
        archive__venus_acid2_mobile:'acgwac',
        npc53__venus_mpo:'acawag',
        npc53__victoria_reed_mobile:'agwwag',
        npc53__viggo_hach_acid:'acawag',
        archive__vince:'acggag',
        roster51__raven_tts:'aacgag',
        archive__weasel_gb:'acawag',
        completion44__werewolf_pmc_44:'acawag',
        npc53__doc_wilson_mgs2:'agwgag',
        archive__xof_hospital_1984:'acawac',
        completion44__zanzibar_mercenary_44:'acawag',
        npc53__zero_cipher_tpp:'acawag',
        core__old_snake:'acacag',
        core__blade_wolf:'aawgag',
        archive__dwalker:'aaagag',
        roster51__eva_delta:'acawag',
        roster50__george_mgr:'agwwag',
        roster51__grayfox_tts:'aacgag',
        roster50__huey_mgsv:'agwwag',
        roster51__liquid_tts:'acagag',
        npc53__malak_tpp:'agwwag',
        npc53__mosquito_tpp:'acawag',
        completion__ocelot_mpo:'acwgag',
        archive__pmc_mgo2:'acgwag',
        roster51__ocelot_tts:'acwgac',
        archive__snake_nes:'acawag',
        roster51__boss_delta:'aaagag',
        archive__virgil_at9:'agcwac',
        archive__walker_gear:'aaagac',
        archive__dd_mgo3:'acawag',
        roster50__kaz_mgsv:'acawag',
        completion44__genome_soldier_44:'acawag',
        roster51__meryl_tts:'acawag',
        roster51__volgin_delta:'agagac',
        archive__dhorse:'aawwac',
        core__snake_acid2:'acgwag',
        completion44__msf_soldier_44:'acacag',
        archive__naked_delta:'acacac',
        roster50__granin_mgs3:'agwwag',roster50__doktor_mgr:'agwwac',roster50__madnar_mg2:'agwwag',
        roster50__sokolov_mgs3:'agwwag',roster50__cecile_pw:'agwwag',archive__coldman:'agwwag',
        roster50__miller_mg2:'aaagag',roster50__strangelove_pw:'agwwag',archive__seth:'agacag',
        archive__golab:'acggag',completion__wiseman_acid2:'agwwag',completion__gary_murray:'acawag',
        archive__johnny_mgs1:'acawag',roster50__campbell_mgs1:'acawag',roster50__rose_mgs2:'agwwag',
        roster50__rose_mgs4:'agwwag',completion44__gru_heavy_44:'aacgag',archive__haven_trooper:'acawag',
        completion44__pieuvre_armement_pmc_44:'accwcg',completion44__xof_trooper_44:'acawag',
        completion44__navy_seal_44:'agwwag',archive__scott_dolph:'acawag',
        roster50__ames_mgs2:'acawag',roster50__johnson_mgs2:'agwwag',
        core__shotmaker:'acawag',core__machinegun_kid:'acawag',
        core__firetrooper:'acwgag',core__dirtyduck:'acwwag',
        core__snake_mg1:'acawag',core__runner_mg2:'wcagag',
        core__redblaster_mg2:'acawag',core__jungle_evil:'acacag',
        archive__snake_acid_mobile:'acgwag',core__clown:'acggag',
        archive__lucy_acid2:'agwwag',roster51__mantis_tts:'agwgag',
        archive__chico_pw:'agwwag',pass19__dwarf_gekko_humanoid_mgr:'acawag',
        archive__eli:'acagag',core__owl:'cacwac',
        oc__parallaxe:'ccawag',npc53__paz_gz:'gcwwgg',
        npc53__paz_phantom_tpp:'acwgag',roster51__galvez_pw:'agawac',
        core__skull_armor:'agawac',roster50__sunny_mgr:'gcwwgc',
        archive__tretij:'acwgac',
        completion44__armored_wanderer_44:'agacag',pass19__big_mouth_survive:'acawag',
        pass19__crawler_survive:'acawac',pass19__frostbite_survive:'gcawac',
        pass19__mortar_survive:'acawac',pass19__tracker_survive:'acawac',
        pass19__wanderer_survive:'acawag',completion44__wanderer_bomber_44:'acacag',
        completion44__diamond_dogs_scout_44:'awgwac',
        completion44__gurlukovich_merc_44:'acawag',
        archive__raiden_vr:'aaagac',
        completion44__saintlogic_guard_44:'acgwag',
        core__snake_mg2:'acawac',
        archive__ddog:'aagwac',
        archive__snake_tts:'aaacag',
        pass19__gekko_mgr:'acawag',
        pass19__gekko_missile_mgs4:'acwwac',
        pass19__gekko_suicide_mgs4:'acwwag',
        pass19__dwarf_gekko_trenchcoat_mgs4:'acwcag',
        completion__mk3_mgs4:'agcwac',
        pass19__mastiff_mgr:'acwwag',
        pass19__raptor_mgr:'acwwag',
        pass19__fenrir_mgr:'agwwac',
        pass19__hammerhead_mgr:'aawwag',
        pass19__slider_mgr:'acawag',
        core__khamsin:'agwaac',
        npc53__arthropod_pod_pw:'acwgac',
        npc53__avian_pod_pw:'acwgag',
        npc53__mammal_pod_pw:'acwgac',
        npc53__reptile_pod_pw:'acwgag',
        npc53__al_ai_mgs4:'acwgag',
        npc53__gw_ai_mgs4:'acwgag',
        npc53__jd_ai_mgs4:'agwgac',
        npc53__tj_ai_mgs4:'acwgac',
        npc53__tr_ai_mgs4:'acwgac',
        pass40__raiden_r00:'agwcac',
        archive__chris_survive:'agwwac',
        archive__dan_survive:'acacag',
        archive__miranda_survive:'acwwag',
        archive__nicholas_survive:'acacag',
        archive__goodluck:'agwwag',
        npc53__enrique_survive:'agwwag',
        npc53__joseph_gruen_survive:'acawag',
        npc53__chloe_dubois_survive:'agwwac',
        archive__captain:'acwcac',
        core__ninja_mg2:'aawwag',core__crying_wolf:'aagwac',
        archive__elisa:'acwgag',npc53__elsie_frances_acid:'agwwac',
        archive__gustava_heffner:'acawag',roster51__pliskin_mgs2:'acawac',
        archive__ishmael:'acacag',archive__laughing_beauty:'acwwag',
        core__laughing_octopus:'accgag',archive__man_on_fire:'acagag',
        roster50__otacon_mgs1:'agwwag',archive__raging_beauty:'acwwag',
        archive__screaming_beauty:'acwwac',npc53__tatyana_mgs3:'acawag',
        core__raven:'aacgag',
        core__bloody_brad:'agacag',completion__dwarf_gekko_mgs4:'agwwag',
        completion__mk2_mgs4:'agcwag',archive__raiden_rising_proto:'aacgag',
        core__venom:'aaaaag',core__venus:'aagwac',core__amanda_pw:'acawag',archive__crying_beauty:'accwac',
        roster50__mei_mgs1:'agwwag',core__snake_mpo:'acagag',roster50__naomi_mgs4:'agwwag',
        core__raging_raven:'aawwag',core__screaming_mantis:'ggwgag',core__snake_gb:'acawag',
        core__fear:'acwcag',core__cunningham:'aawgag',core__fox:'aacgag',roster50__sunny_mgs4:'gcwwgg'
      }[r.uid];
      const keys=['special','specialDown','specialForward','specialBack','super','utility'];
      assert.deepEqual(keys.map(k=>map[k]),[...expected].map(k=>({a:'attack',c:'crouch',g:'guard',w:'walk'})[k]),r.uid);
      continue;
    }
    const lowUtility=['core__pain','core__viper'].includes(r.uid)||(delta.includes(r)&&r.uid==='core__null_mpo');
    assert.equal(map.utility,lowUtility?'crouch':'guard');
    assert.equal(map.special,['archive__paz','archive__skull_face'].includes(r.uid)?'guard':'attack');
    assert.equal(map.super,r.uid==='core__viper'?'crouch':
      ['archive__paz','core__raiden'].includes(r.uid)?'guard':'attack');
    assert.equal(map.specialForward,({core__olga_ninja:'crouch',core__fury:'walk',
      roster50__naomi_mgs1:'walk',roster50__nastasha_mgs1:'walk',
      roster50__otacon_mgs2:'walk',roster50__paramedic_mgs3:'walk',core__leone:'guard',core__ed_mgs4:'guard',roster50__emma_mgs2:'walk',
      core__quiet:'guard',core__snake_acid:'guard',core__solidus:'walk',core__raiden_mgs4:'walk',
      core__sam:'guard',core__fortune:'guard',core__monsoon:'walk',
      archive__paz:'walk',roster50__otacon_mgs4:'walk',core__ocelot_mgs2:'walk',core__armstrong:'crouch',
      core__ocelot:'walk',core__ocelot_mgsv:'walk',core__mistral:'crouch',core__end:'crouch',
      core__wolf:'guard',core__mantis:'walk',core__ocelot_mgs1:'walk'})[r.uid]||'attack');
    assert.equal(map.specialBack,({core__null_mpo:'guard',core__olga_ninja:'guard',core__pyro:'guard',
      core__fury:'guard',core__fox_mg2:'guard',core__leone:'guard',core__gene:'guard',core__raiden_mgs4:'guard',core__solidus:'guard',
      core__snake_mgs2:'crouch',core__sundowner:'guard',
      core__snake:'guard',core__ocelot_mgs2:'guard',core__armstrong:'guard',core__vamp:'crouch',
      core__mantis:'guard',core__ocelot_mgs1:'guard',core__ocelot:'guard',core__ocelot_mgsv:'guard',
      core__sam:'guard',core__raiden:'guard',core__monsoon:'guard',core__liquid_ocelot:'guard',
      core__vamp_mgs4:'crouch',core__end:'crouch',core__volgin:'guard',core__mistral:'guard',core__liquid:'guard',core__boss:'guard'})[r.uid]||'walk');
    assert.equal(map.specialDown,({core__null_mpo:'attack',core__olga_ninja:'attack',core__python_mpo:'guard',
      core__hawk:'attack',archive__skull_face:'guard',archive__zadornov:'attack',
      roster50__naomi_mgs1:'guard',roster50__nastasha_mgs1:'guard',
      roster50__otacon_mgs2:'guard',roster50__paramedic_mgs3:'guard',core__ed_mgs4:'walk',roster50__emma_mgs2:'guard',core__gene:'attack',
      core__raiden_mgs4:'attack',core__sam:'attack',core__raiden:'attack',core__monsoon:'attack',
      core__fortune:'guard',roster50__otacon_mgs4:'guard',core__wolf:'walk',core__sundowner:'guard',
      core__armstrong:'guard',core__pain:'guard',core__end:'guard',core__volgin:'guard',core__boss:'attack'})[r.uid]||'crouch');
  }
  assert.equal(digests.size,2685);
  assert.equal(rests.size,2887);
});

test('An atlas digest alone never admits the adjacent outfit, even on the same fighter',()=>{
  const supplement=play();
  for(const a of rows){
    for(const b of rows){
      if(a===b||a.uid!==b.uid)continue;
      const base=rest(a);
      assert.equal(supplement(base,b.id),base);
      assert.equal(supplement(base,a.id).archiveActionFrame.file,a.sheet.file);
      assert.equal(supplement(base,b.id),base);
    }
    for(const side of ['actions','oppositeActions']){
      const base=structuredClone(rest(a));
      if(!base[side])continue;
      base[side].idle.frames[0].rect[0]++;
      assert.equal(supplement(base,a.id),base);
    }
  }
});

test('Incomplete, duplicated and crossed action records retain the static entry',()=>{
  for(const mutate of [
    links=>links.push(links[0]),
    links=>delete links[0].sourceRect,
    links=>links[0].sheet=links[1].sheet,
    links=>links[0].sheet.cells.ko=links[0].sheet.cells.hit,
    links=>delete links[0].sheet.cells.hit,
    links=>links[0].sheet.cells.attack.pivot[1]=1.1
  ]){
    for(const group of groups){
      const links=structuredClone(group),base=rest(group[0]);
      mutate(links);
      const supplement=play(groups.map(g=>g===group?links:g));
      assert.equal(supplement(base,group[0].id),base);
    }
  }
});

test('One unavailable collection leaves all other outfits playable',()=>{
  for(const missing of groups){
    const available=groups.filter(g=>g!==missing).flat();
    const supplement=play(groups.map(g=>g===missing?null:g));
    for(const row of available)assert.equal(supplement(rest(row),row.id).coverage,'action-frames');
    for(const row of missing){
      const base=rest(row);
      assert.equal(supplement(base,row.id),base);
    }
  }
});

test('Terrain through Dité separate all ten moves into three phases without masking a hit or overriding Core',()=>{
  const ctx={...sandbox};
  ctx.window=ctx;
  for(const name of ['terrain-pages','wardrobe-pages','collection-pages','zombie-archive']){
    runInNewContext(read('src/cqc-'+name+'.js').toString(),ctx);
  }
  const {supplement,optionFor}=ctx.CQC_ZOMBIE_ARCHIVE;
  runInNewContext(read('src/cqc-sprite-renderer.js').toString(),ctx);
  const {actionName}=ctx.CQC_COMBAT_SPRITES;
  const direct=[...ctx.CQC_TERRAIN_PAGES,...ctx.CQC_RELEVE_ACTIONS];
  const all=[...direct,...ctx.CQC_SOMMET_ACTIONS,...rows];
  const historical=[],programs=new Map();
  for(const [index,row] of all.entries()){
    const entry=index<direct.length?optionFor(row.uid,row.id).sprite:supplement(rest(row),row.id);
    const tracks=[];
    for(const moveSlot of commands){
      const active=entry.actionMap[moveSlot],poses=new Set();
      for(const attackPhase of ['startup','active','recovery']){
        const pose={moveSlot,attackPhase,animationActive:true};
        assert.equal(actionName(pose,entry),active);
        // Khamsin fires his mounted launcher with the back special.
        const launcher=moveSlot==='specialBack'&&row.uid==='core__khamsin';
        const versus={...pose,moveKind:launcher?'projectile':moveSlot==='specialBack'?'parry':'melee'};
        const action=actionName(versus,entry);
        assert.ok(entry.actions[action]?.frames.length);
        if(attackPhase==='active')assert.equal(action,active);
        if(launcher)assert.equal(action,({startup:'guard',active:'attack',recovery:'walk'})[attackPhase]);
        const defensive=(row.uid==='archive__paz'||row.uid==='roster50__sunny_mgs4') &&
          (moveSlot.startsWith('special')||moveSlot==='super'||moveSlot==='utility');
        if((moveSlot==='specialBack'&&!launcher&&row.uid!=='core__venom')||defensive)assert.notEqual(action,'attack');
        assert.equal(actionName({...versus,hit:true},entry),'hit');
        assert.equal(actionName({...versus,ko:true,hit:true},entry),'ko');
        poses.add(action);
      }
      assert.equal(poses.size,3,row.uid+' '+moveSlot);
      tracks.push([...poses].map(p=>p[0]).join(''));
    }
    if(index<504){
      assert.equal(new Set(tracks.map(t=>[...t].sort().join(''))).size,4,row.uid);
      const signature=tracks.join(' ');
      if(programs.has(signature))assert.equal(programs.get(signature),row.uid);
      programs.set(signature,row.uid);
      // Snapshot the pre-extension contacts and the five existing special
      // transitions from Vestiaire to Flux. Only the missing beats may vary.
      historical.push([row.uid,row.id,tracks.map((t,i)=>
        index>=150 && i>=4 && i<=8 ? t : '_'+t[1]+'_').join(' ')]);
    }
  }
  assert.equal(new Set(programs.values()).size,95);
  assert.equal(programs.size,103);
  assert.equal(hash(JSON.stringify(historical)),'45e20836c6fb49a848be58a92b440b5224b8ba5f67ce56768be7469dc9d0f51e');
});

test('Epilogue retains its gallery portrait but stands between moves in both engines',()=>{
  const ctx={},supplement=play();
  runInNewContext(read('src/cqc-sprite-renderer.js').toString(),ctx);
  const {selectFrame}=ctx.CQC_COMBAT_SPRITES;
  const row=cap.find(r=>r.uid==='core__raiden_mgs4'&&r.id==='official--epilogue-human-shell');
  const original=rest(row),entry=supplement(original,row.id);
  assert.equal(selectFrame(entry,{}).frame,original.actions.idle.frames[0]);
  assert.equal(original.combatRest,undefined);
  const standing=entry.combatRest;
  assert.equal(hash(read(standing.file)),standing.sha256);
  assert.equal(entry.sourceFrameHeights[standing.file],1470);
  assert.deepEqual([...standing.pivot],[505/1024,1495/1536]);
  for(const pose of [{inMatch:true},{nativeSpriteMotion:{worldX:200,velocityX:0}}]){
    assert.equal(selectFrame(entry,pose).frame,standing);
    for(const key of ['walk','guard','crouch','attack','hit','ko']){
      assert.equal(selectFrame(entry,{...pose,[key]:true}).frame,entry.actions[key].frames[0]);
    }
  }
  for(const other of cap.filter(r=>r!==row))assert.equal(supplement(rest(other),other.id).combatRest,undefined);
});

test('Wardrobe labels preserve the original keys while both slots display readable names',()=>{
  const uid='archive__scott_dolph',context={};
  runInNewContext(read('src/cqc-pass17-costumes.js').toString(),context);
  const api=context.CQC_COSTUMES_PASS17;
  const rows=['metalgear','furry','Rétro','Metal Gear · Canopée'].map((label,i)=>Object.freeze({id:'suit-'+i,label}));
  context.CQC_ZOMBIE_ARCHIVE={optionsFor:()=>rows};
  const choices=api.optionsFor(uid).slice(1);
  assert.deepEqual(Array.from(choices,api.displayLabel),['Metal Gear','Furry','Rétro','Metal Gear · Canopée']);
  for(const slot of [0,1]){
    assert.ok(api.select(slot,uid,rows[slot].id));
    assert.equal(api.chosen(slot,uid),rows[slot].id);
    assert.equal(choices[slot].label,rows[slot].label);
  }
});

test('A damaged gesture axis cannot shift an Essor portrait or change its battle pivot',()=>{
  const sets=structuredClone(groups);
  const scout=sets[groups.indexOf(essor)].find(r=>r.uid==='completion44__diamond_dogs_scout_44'&&r.id==='oc-metalgear-archive');
  const cell=scout.sheet.cells.walk;
  const base=rest(scout),before=structuredClone(base);
  for(const x of [-1, cell.w+1, NaN, null]){
    cell.previewDatumX=x;
    assert.equal(play(sets)(base,scout.id),base);
  }
  assert.deepEqual(base,before);
});

test('Captain keeps both native TGS rests when the entry or the action sheet has the wrong orientation',()=>{
  const supplement=play();
  for(const row of bastion){
    const base=rest(row);
    const direction=row.id.startsWith('official--tgs2017-')?-1:1;
    assert.equal(base.facing,direction);
    const actor=supplement(base,row.id);
    assert.equal(actor.facing,direction);
    assert.equal(actor.mirror,true);
    const crossed={...base,facing:-direction};
    assert.equal(supplement(crossed,row.id),crossed);
  }
  const sets=structuredClone(groups);
  const links=sets[groups.indexOf(bastion)];
  for(const row of links)row.sourceFacing=-(row.sourceFacing??1);
  const stale=play(sets);
  for(const row of bastion){
    const base=rest(row);
    assert.equal(stale(base,row.id),base);
  }
});

test('Horde keeps ten distinct gestures and four sets of three poses per incarnation',()=>{
  const supplement=play(),ctx={};
  runInNewContext(read('src/cqc-gestes.js').toString(),ctx);
  const patterns=new Set(),keys=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
  for(const r of horde){
    const {actionMap,versusBeats}=supplement(rest(r),r.id);
    const tracks=keys.map(k=>[versusBeats[k].startup,actionMap[k],versusBeats[k].recovery]);
    assert.equal(new Set(tracks.map(track=>[...track].sort().join())).size,4,r.uid);
    patterns.add(JSON.stringify(tracks));
    const words=ctx.CQC_GESTES[r.uid][3].toLowerCase().split(' ');
    assert.equal(words.length,10);
    for(const word of words)assert.ok(new Set(word.replaceAll('u',actionMap.utility[0])).size>=2,r.uid+' '+word);
  }
  assert.equal(patterns.size,190);
});

test('Armature binds each chassis to its own sheet, including four native pairs and two workshop keys',()=>{
  assert.equal(armature.length,190);
  assert.equal(hash(JSON.stringify(armature.map(r=>[r.uid,r.id]))),'555ab4699a97954ee7a748d834d0fb891b6deb26093ea6d1338ece600ddd20cf');
  assert.ok(armature.every(r=>r.sourceFacing===1&&!r.oppositeSheet));
  assert.deepEqual(armature.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),
    ['core__snake_pw','roster50__kaz_mgsv','core__skull_mist','core__skull_sniper'].map(uid=>[uid,'metalgear']));
  assert.equal(armature.filter(r=>r.id==='oc-metalgear-archive').length,184);
  assert.deepEqual(armature.filter(r=>r.id==='oc-metalgear-atelier').map(r=>r.uid),
    ['roster51__end_delta','archive__xof_hospital_1984']);
  const pair=['completion__augustine_eguabon','roster51__general_gb'].map(uid=>armature.find(r=>r.uid===uid));
  assert.deepEqual(pair.map(r=>[r.source,r.sourceRect]),Array(2).fill(['assets/wardrobe-archive/oc-134.png',[1231,4,295,333]]));
  assert.notEqual(pair[0].sheet.sha256,pair[1].sheet.sha256);
});

test('Soirée preserves the two Skulls, the workshop outfit and the three pairs of independent suits',()=>{
  assert.equal(soiree.length,191);
  assert.equal(hash(JSON.stringify(soiree.map(r=>[r.uid,r.id]))),'1ea9cfd8d35dbfc27de22971b4ea423811c07458d460728099c25e91c5ab5474');
  assert.ok(soiree.every(r=>r.sourceFacing===1&&!r.oppositeSheet));
  assert.deepEqual(soiree.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),
    ['core__skull_mist','core__skull_sniper'].map(uid=>[uid,'tuxedo']));
  assert.equal(soiree.filter(r=>r.id==='oc-tuxedo-archive').length,185);
  assert.deepEqual(soiree.filter(r=>r.id==='oc-tuxedo-atelier').map(r=>r.uid),['archive__xof_hospital_1984']);
  const pair=['completion__augustine_eguabon','roster51__general_gb'].map(uid=>soiree.find(r=>r.uid===uid));
  assert.deepEqual(pair.map(r=>[r.source,r.sourceRect]),Array(2).fill(['assets/wardrobe-archive/oc-136.png',[349,674,167,331]]));
  assert.notEqual(pair[0].sheet.sha256,pair[1].sheet.sha256);
  const supplement=play();
  for(const uid of ['archive__virgil_at9','roster50__kaz_mgsv','archive__reeve']){
    const options=soiree.filter(r=>r.uid===uid);
    assert.deepEqual(options.map(r=>r.id),['oc-tuxedo-collection','oc-tuxedo-archive']);
    const [a,b]=options.map(r=>supplement(rest(r),r.id));
    assert.notEqual(a.actions.idle.frames[0].file,b.actions.idle.frames[0].file);
    assert.notEqual(a.actions.attack.frames[0].file,b.actions.attack.frames[0].file);
    assert.deepEqual(a.versusBeats,b.versusBeats);
    assert.notEqual(a.versusBeats,b.versusBeats);
    const altered=structuredClone(soiree);
    const [first,second]=altered.filter(r=>r.uid===uid);
    first.sheet=second.sheet;
    const fallback=play(groups.map(g=>g===soiree?altered:g));
    const base=rest(first);
    assert.equal(fallback(base,first.id),base);
    assert.equal(fallback(rest(second),second.id).archiveActionFrame.file,second.sheet.file);
  }
});

test('Furry keeps the three native pairs, the workshop costume and independent motions for a shared rest',()=>{
  assert.equal(furry.length,189);
  assert.equal(hash(JSON.stringify(furry.map(r=>[r.uid,r.id]))),'cac525e57ef83592022dbeecb3b80549579d5bac9264f96cd075bbb24aa44023');
  assert.ok(furry.every(r=>r.sourceFacing===1&&!r.oppositeSheet));
  assert.deepEqual(furry.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),
    ['roster50__kaz_mgsv','core__skull_mist','core__skull_sniper'].map(uid=>[uid,'furry']));
  assert.equal(furry.filter(r=>r.id==='oc-furry-archive').length,185);
  assert.deepEqual(furry.filter(r=>r.id==='oc-furry-atelier').map(r=>r.uid),['archive__xof_hospital_1984']);
  const pair=['completion__augustine_eguabon','roster51__general_gb'].map(uid=>furry.find(r=>r.uid===uid));
  assert.deepEqual(pair.map(r=>[r.source,r.sourceRect]),Array(2).fill(['assets/wardrobe-archive/oc-133.png',[426,342,206,334]]));
  assert.notEqual(pair[0].sheet.sha256,pair[1].sheet.sha256);
  const supplement=play();
  const [a,b]=pair.map(r=>supplement(rest(r),r.id));
  assert.notEqual(a.actions.attack.frames[0].file,b.actions.attack.frames[0].file);
  assert.notDeepEqual([a.actionMap,a.versusBeats],[b.actionMap,b.versusBeats]);
  const crossed=furry.map(r=>r===pair[0]?{...r,sheet:pair[1].sheet}:r);
  const fallback=play(groups.map(g=>g===furry?crossed:g));
  const base=rest(pair[0]);
  assert.equal(fallback(base,pair[0].id),base);
  assert.equal(fallback(rest(pair[1]),pair[1].id).archiveActionFrame.file,pair[1].sheet.file);
});

test('Rétro preserves the Mist Skull pair, two masked rests, the workshop costume and independent motions for a shared rest',()=>{
  assert.equal(retro.length,187);
  assert.equal(hash(JSON.stringify(retro.map(r=>[r.uid,r.id]))),'516ca6eca27f99934ce945f332caaff092c72984ac96a60c264357feeb01849c');
  assert.ok(retro.every(r=>r.sourceFacing===1&&!r.oppositeSheet));
  assert.deepEqual(retro.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),[['core__skull_mist','retro']]);
  assert.equal(retro.filter(r=>r.id==='oc-retro-archive').length,185);
  assert.deepEqual(retro.filter(r=>r.id==='oc-retro-atelier').map(r=>r.uid),['archive__xof_hospital_1984']);
  assert.deepEqual(furry.filter(r=>!retro.some(x=>x.uid===r.uid)).map(r=>r.uid).sort(),['archive__naked_delta','core__snake_pw']);
  const augment=play();
  for(const row of retro){
    const base=rest(row);
    base.renderStyle=row.oppositeSource?'pixel':'painted';
    const actual=augment(base,row.id);
    assert.equal(actual.renderStyle,'pixel');
    assert.equal(base.renderStyle,row.oppositeSource?'pixel':'painted');
  }
  for(const [uid,clipPolygon] of [["core__snake_gz",[[0,0],[1,0],[1,1],[0.3125,1],[0.3125,0.9912023460410557],[0.294921875,0.9912023460410557],[0.294921875,1],[0,1]]],["npc53__dr_clark_mgs1",[[0,0],[1,0],[1,1],[0.6907894736842105,1],[0.6907894736842105,0.9909365558912386],[0.618421052631579,0.9909365558912386],[0.618421052631579,1],[0,1]]]]){
    const row=retro.find(r=>r.uid===uid),base=rest(row);
    base.actions.idle.frames[0].clipPolygon=clipPolygon;
    const actual=augment(base,row.id);
    assert.equal(actual.actions.idle.frames[0].clipPolygon,clipPolygon);
    assert.equal(actual.actions.attack.frames[0].clipPolygon,undefined);
  }
  const pair=['completion__augustine_eguabon','roster51__general_gb'].map(uid=>retro.find(r=>r.uid===uid));
  assert.deepEqual(pair.map(r=>[r.source,r.sourceRect]),Array(2).fill(['assets/wardrobe-archive/oc-140.png',[1123,998,170,327]]));
  assert.notEqual(pair[0].sheet.sha256,pair[1].sheet.sha256);
  const [a,b]=pair.map(r=>augment(rest(r),r.id));
  assert.notEqual(a.actions.attack.frames[0].file,b.actions.attack.frames[0].file);
  assert.notDeepEqual([a.actionMap,a.versusBeats],[b.actionMap,b.versusBeats]);
  const crossed=retro.map(r=>r===pair[0]?{...r,sheet:pair[1].sheet}:r);
  const fallback=play(groups.map(g=>g===retro?crossed:g));
  const base=rest(pair[0]);
  assert.equal(fallback(base,pair[0].id),base);
  assert.equal(fallback(rest(pair[1]),pair[1].id).archiveActionFrame.file,pair[1].sheet.file);
});

test('Dité keeps all eleven pairs of native views and separates the two Blade Wolf suits and each chassis',()=>{
  assert.equal(dite.length,370);
  assert.equal(hash(JSON.stringify(dite.map(r=>[r.uid,r.id]))),'1a9eafbeadaf3873d87b03c227c7424fa618af994e5ec039eae3e29d35221026');
  const survival=dite.slice(0,188),cyborg=dite.slice(188);
  assert.equal(new Set(survival.map(r=>r.uid)).size,187);
  assert.equal(new Set(cyborg.map(r=>r.uid)).size,182);
  assert.deepEqual(survival.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),
    ['core__snake_pw','roster50__kaz_mgsv','core__skull_mist','core__skull_sniper'].map(uid=>[uid,'survive']));
  assert.deepEqual(cyborg.filter(r=>r.oppositeSource).map(r=>[r.uid,r.id]),
    ['core__snake_pw','core__snake_acid2','core__snake_gz','core__fatman','core__jonathan_mpo','core__skull_mist','core__skull_sniper'].map(uid=>[uid,'cyborg']));
  assert.equal(survival.filter(r=>r.id==='dite-archive').length,8);
  assert.deepEqual(survival.filter(r=>r.id==='oc-survive-collection').map(r=>r.uid),['core__blade_wolf','archive__carter_survive']);
  assert.deepEqual(survival.filter(r=>r.id==='oc-survive-atelier').map(r=>r.uid),['archive__xof_hospital_1984']);
  assert.deepEqual(cyborg.filter(r=>r.id==='oc-cyborg-atelier').map(r=>r.uid),['roster51__eva_delta','roster51__fear_delta','archive__xof_hospital_1984']);
  const augment=play(),byFighter=new Map();
  for(const row of dite){
    assert.ok(row.sourceFacing===1&&!row.oppositeSheet);
    const base=rest(row);
    base.renderStyle='painted';
    const current=augment(base,row.id);
    assert.equal(current.renderStyle,base.renderStyle);
    assert.equal(current.actions.idle,base.actions.idle);
    assert.equal(current.oppositeActions?.idle,base.oppositeActions?.idle);
    if(!byFighter.has(row.uid))byFighter.set(row.uid,[]);
    byFighter.get(row.uid).push(row);
  }
  assert.equal(byFighter.size,188);
  assert.deepEqual(byFighter.get('core__blade_wolf').map(r=>r.id),['oc-survive-archive','oc-survive-collection']);
  const doubled=[...byFighter.values()].filter(items=>items.length===2);
  assert.equal(doubled.length,182);
  for(const [a,b] of doubled){
    assert.notDeepEqual([a.source,a.sourceRect],[b.source,b.sourceRect]);
    assert.notEqual(a.sheet.sha256,b.sheet.sha256);
    const left=augment(rest(a),a.id),right=augment(rest(b),b.id);
    assert.notEqual(left.archiveActionFrame.file,right.archiveActionFrame.file);
    assert.deepEqual(left.versusBeats,right.versusBeats);
    assert.notEqual(left.versusBeats,right.versusBeats);
  }
  const copies=structuredClone(dite);
  for(const [a,b] of doubled)copies[dite.indexOf(a)].sheet=b.sheet;
  const fallback=play(groups.map(group=>group===dite?copies:group));
  for(const [a,b] of doubled){
    const base=rest(a);
    assert.equal(fallback(base,a.id),base);
    assert.equal(fallback(rest(b),b.id).archiveActionFrame.file,b.sheet.file);
  }
  for(const [family,file,rect] of [[survival,'oc-137.png',[456,673,193,330]],[cyborg,'oc-138.png',[781,1004,171,329]]]){
    const pair=['completion__augustine_eguabon','roster51__general_gb'].map(uid=>family.find(r=>r.uid===uid));
    assert.deepEqual(pair.map(r=>[r.source,r.sourceRect]),Array(2).fill(['assets/wardrobe-archive/'+file,rect]));
    const [a,b]=pair.map(r=>augment(rest(r),r.id));
    assert.notEqual(a.actions.attack.frames[0].file,b.actions.attack.frames[0].file);
    assert.notDeepEqual([a.actionMap,a.versusBeats],[b.actionMap,b.versusBeats]);
  }
});

for(const [name,collection,profileCount] of [['Insigne',insigne,29],['Armature',armature,190],['Soirée',soiree,188],['Furry',furry,189],['Rétro',retro,187],['Dité',dite,188]]){
  test(name+' keeps the choreography of each incarnation and isolates its wardrobe and direction',()=>{
    const supplement=play(),programs=new Map();
    for(const r of collection){
      const same=horde.find(o=>o.uid===r.uid);
      assert.ok(same,r.uid);
      const original=supplement(rest(same),same.id);
      const current=supplement(rest(r),r.id);
      assert.deepEqual(current.actionMap,original.actionMap);
      assert.deepEqual(current.versusBeats,original.versusBeats);
      assert.notEqual(current.actionMap,original.actionMap);
      assert.notEqual(current.versusBeats,original.versusBeats);
      for(const slot of Object.keys(current.versusBeats))assert.notEqual(current.versusBeats[slot],original.versusBeats[slot]);
      assert.notEqual(current.archiveActionFrame.file,original.archiveActionFrame.file);
      assert.equal(current.facing,r.sourceFacing);
      assert.equal(current.mirror,!r.oppositeSource);
      const wrong={...rest(r),facing:-r.sourceFacing};
      assert.equal(supplement(wrong,r.id),wrong);
      programs.set(r.uid,JSON.stringify([current.actionMap,current.versusBeats]));
    }
    assert.equal(new Set(programs.values()).size,profileCount);
  });

  test(name+' falls back on a crossed orientation, missing left rest or extra sheet',()=>{
    const linked=collection.filter(r=>r.oppositeSource);
    const variants=[
      r=>{delete r.sourceFacing;},
      r=>{r.sourceFacing=-r.sourceFacing;},
      r=>{r.oppositeSheet=r.sheet;},
      r=>{delete r.oppositeSHA256;},
      r=>{r.oppositeSourceRect=r.sourceRect;r.oppositeSource=r.source;},
      r=>{
        const next=linked.length===1 ? furry.find(x=>x.uid===r.uid&&x.oppositeSource) :
          linked[(linked.findIndex(x=>x.uid===r.uid&&x.id===r.id)+1)%linked.length];
        r.oppositeSourceRect=next.oppositeSourceRect;
        r.oppositeSource=next.oppositeSource;
      }
    ];
    for(const [i,change] of variants.entries()){
      const altered=structuredClone(collection);
      for(const row of altered)if(i<3||row.oppositeSource)change(row);
      const fallback=play(groups.map(g=>g===collection?altered:g));
      for(const row of collection){
        const base=rest(row),entry=fallback(base,row.id);
        if(i<3||row.oppositeSource)assert.equal(entry,base,row.uid+' '+row.id);
        else assert.equal(entry.coverage,'action-frames');
      }
    }
  });
}
