/* Launch every archived fighter on both sides through the actual Versus loader. */
import assert from 'node:assert/strict';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
const local=path=>new URL(path,import.meta.url);
const queue=await readFile(local('../../kinetics/archive/queue.csv'),'utf8');
const ids=queue.split(/\r?\n/).filter(r=>r.split(',')[1]==='zombie').map(r=>r.split(',')[0]).sort();
assert.equal(ids.length,333);
const sources=['src/cqc-releve-actions.js','src/cqc-rituels-match.js','src/cqc-gestes.js',
  ...[102,106,110,127,142,179,188,195,226,240,245,250,255,260,270,275,280,285,290,295,300,305,315,320,325,330,335,340,355,360,365,370,382,388,394,400,406,412,430,436,486,491,496,501,507,513,525,543,549,561,573,579,585,597,603,609,615,621,627,639,651,657,663,669,675,681,687,693,699,717,723,729,735,753,759,765,833,840,854,875,882,889,902,910,917,965,973,981,989,997,1006,1014,1021,1027,1033,1039,1045,1051,1057,1063,1069,1075,1087,1093,1099,1105,1111,1123,1129,1135,1141,1147,1159,1165,1177,1183,1191,1192,1193,1194,1196,1197,1198,1199,1200,1203,1206,1207,1210,1211,1212,1213,1215,1216,1217,1220,1221,1223,1224,1225,1226,1227,1229,1230,1232,1234,1236,1238,1239,1241,1242,1243,1244,1245,1248,1249,1250,1251,1252,1253,1254,1255,1256,1257,1258,1259,1260,1261,1262,1263,1264,1266,1268,1269,1270,1275,1278,1279,1281,1282,1283,1284,1285,1286,1287,1288,1289,1290,1294,1295,1296,1297,1298,1299,1300,1301,1303,1304,1305,1306,1307,1309,1310,1311,1312,1313,1314,1315,1316,1317,1321,1324,1327,1329,1330,1331,1332,1333,1334,1335,1336,1337,1338,1342,1344,1347,1349,1350,1352,1353,1355,1356,1357,1358,1361,1362,1363,1364,1365,1366,1367,1370,1371,1373,1374,1375,1376,1379].map(n=>'assets/wardrobe-archive/releve-actions-'+n+'.png'),
  'assets/wardrobe-archive/releve-actions-090.png','assets/wardrobe-archive/releve-actions-098.png',
  'assets/wardrobe-archive/releve-actions-043.png','src/cqc-zombie-pages.js','src/cqc-zombie-archive.js','modules/unified-versus-v055.html',
  'src/cqc-sprite-renderer.js','src/cqc-pass18-machine-bridge.js','src/cqc-pass40-fenrir-native-v1.js'];
async function trace(){
  const rows={};
  for(const name of sources)rows[name]=createHash('sha256').update(await readFile(local('../../../../../public/cqc/'+name))).digest('hex');
  return rows;
}
const hashes=await trace();
const errors=[],missing=[],failed=[],matches=[];
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-component-update','--disable-dev-shm-usage','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  page.on('response',r=>{if(!r.ok()&&r.url().includes('assets/zombie-archive/'))failed.push([r.url(),r.status()]);});
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const {order,portraits}=await page.evaluate(async ids=>{
    const game=__CQC055Versus,archive=CQC_ZOMBIE_PAGES;
    if(archive.length!==ids.length||archive.some(v=>!ids.includes(v.uid)||!game.fighters.some(f=>f.uid===v.uid)))throw Error('Missing roster entry');
    const order=archive.slice().sort((a,b)=>a.file.localeCompare(b.file)||a.uid.localeCompare(b.uid)).map(v=>v.uid);
    // Both quadrupeds have their own presentation path. Check that the real
    // selection screen uses their actual archive region on each side.
    const portraits=[],pair=['pass19__fenrir_mgr','core__blade_wolf'];
    const slots=['p1Portrait','p2Portrait'].map(id=>document.getElementById(id).getContext('2d'));
    for(const [side,context] of slots.entries()){
      const native=context.drawImage;
      context.drawImage=function(image,...args){
        const result=native.call(this,image,...args);
        const src=image?.currentSrc||image?.src;
        if(src?.includes?.('/assets/zombie-archive/')&&args.length===8)
          portraits.push([side,src.slice(src.indexOf('/assets/')+1),args.slice(0,4).join(),Math.sign(this.getTransform().a)]);
        return result;
      };
    }
    for(const uid of pair){
      for(const slot of [0,1])CQC_COSTUMES_PASS17.select(slot,uid,'zombie-archive');
      if(!await CQC_COMBAT_SPRITES.whenReady(uid,{costume:'zombie-archive'}))throw Error('Portrait load '+uid);
    }
    for(const sides of [pair,pair.slice().reverse()]){
      game.select(...sides);
      for(const [side,uid] of sides.entries()){
        const r=archive.find(v=>v.uid===uid);
        if(!portraits.some(([slot,file,rect,face])=>slot===side&&file===r.file&&rect===[r.x,r.y,r.w,r.h].join()&&face===(side?-1:1)))
          throw Error('Portrait '+uid+' side '+side);
      }
    }
    const ctx=document.getElementById('game').getContext('2d'),draw=ctx.drawImage;
    const calls=[];
    ctx.drawImage=function(image,...args){
      const value=draw.call(this,image,...args),src=image?.currentSrc||image?.src;
      if(typeof src==='string'&&args.length===8&&src.includes('/assets/')){
        const t=this.getTransform();
        const [x,y,w,h,dx,dy,dw,dh]=args;
        const p=t.transformPoint({x:dx,y:dy}),q=t.transformPoint({x:dx+dw,y:dy+dh});
        calls.push({file:src.slice(src.indexOf('/assets/')+1),rect:[x,y,w,h].join(),face:Math.sign(t.a),
          bounds:[Math.min(p.x,q.x),Math.min(p.y,q.y),Math.max(p.x,q.x),Math.max(p.y,q.y)].map(Math.round)});
      }
      return value;
    };
    window.__versusProbe=async index=>{
      const a=order[index],b=order[(index+1)%order.length],pair=[a,b];
      // Adjacent pairs form a ring. Each UID owns J1 once and J2 once.
      for(const [slot,uid] of pair.entries()){
        if(!CQC_COSTUMES_PASS17.select(slot,uid,'zombie-archive'))throw Error('Selection '+uid);
      }
      let timer;
      const fail=new Promise((_,reject)=>{timer=setInterval(()=>{
        if(game.getLoadingState()?.status==='failed')reject(Error('Loader failed '+pair.join(' ')+' '+document.getElementById('matchLoadingTextPass10')?.textContent));
      },150);});
      try{
        if(!await Promise.race([game.start(a,b,0,'local'),fail]))throw Error('Start '+pair.join(' '));
      }finally{clearInterval(timer);}
      const state=game.getState();
      calls.length=0;
      game.draw();
      const missing=[],bounds=[];
      for(const [side,p] of [state.a,state.b].entries()){
        const uid=pair[side],row=archive.find(v=>v.uid===uid),face=side?-1:1;
        if(p.f.uid!==uid||p.f.costume!=='zombie-archive'||p.face!==face)throw Error('Wrong actor '+uid+' '+p.f.uid+' '+p.f.costume);
        // Match the actual first beat on both sides. A decoded rest portrait
        // cannot substitute for the opening step or crouch during loading.
        let file=row.file,rect=[row.x,row.y,row.w,row.h].join();
        const first={
          core__sundowner:['crouch','043','1041,83,447,406'],
          core__ocelot_mgs1:['walk','090','47,25,406,459'],
          core__pain:['walk','098','88,9,348,484'],
          core__viper:['guard','102','627,27,266,478'],
          core__mistral:['walk','106','63,0,378,501'],
          core__ocelot:['utility','110','610,24,331,481'],
          core__kaz_pw:['utility','127','626,11,273,485'],
          core__teliko:['guard','142','621,47,275,451'],
          roster50__otacon_mgs4:['guard','179','653,42,254,447'],
          core__monsoon:['walk','188','107,38,308,448'],
          archive__paz:['walk','195','119,10,283,483'],
          core__solidus:['utility','226','598,4,349,491'],
          archive__big_mama:['walk','240','124,5,244,492'],
          core__chris_jenner:['walk','245','114,6,256,495'],
          archive__drebin:['walk','250','93,24,382,478'],
          core__ed_mgs4:['walk','255','101,26,313,462'],
          roster50__emma_mgs2:['crouch','260','1158,125,230,373'],
          core__fox_mg2:['walk','270','108,7,293,488'],
          archive__holly_white:['walk','275','117,10,264,492'],
          core__raikov_mgs3:['walk','280','125,9,302,496'],
          core__leone:['walk','285','75,14,348,486'],
          roster50__zero_mgs3:['guard','290','598,27,341,462'],
          roster50__meiling_mgs4:['walk','295','90,5,365,501'],
          roster50__naomi_mgs1:['utility','300','620,22,298,476'],
          roster50__nastasha_mgs1:['utility','305','590,11,330,478'],
          core__olga_ninja:['crouch','315','1106,126,339,372'],
          roster50__otacon_mgs2:['walk','320','82,12,379,493'],
          roster50__paramedic_mgs3:['walk','325','101,13,278,490'],
          core__pyro:['crouch','330','1099,145,394,339'],
          core__python_mpo:['walk','335','64,19,357,482'],
          core__campbell_mpo:['crouch','340','1105,131,322,372'],
          roster50__sigint_mgs3:['walk','355','97,20,317,479'],
          archive__skull_face:['walk','360','89,7,340,487'],
          core__hawk:['walk','365','89,4,347,487'],
          core__fury:['crouch','370','1142,132,320,344'],
          core__venus:['guard','382','590,27,303,473'],
          core__amanda_pw:['walk','388','93,9,282,496'],
          archive__crying_beauty:['crouch','394','1139,165,269,342'],
          roster50__mei_mgs1:['walk','400','103,13,303,492'],
          core__snake_mpo:['crouch','406','1094,181,368,315'],
          roster50__naomi_mgs4:['guard','412','649,21,239,481'],
          core__snake_gb:['guard','430','563,32,384,463'],
          core__fear:['crouch','436','1119,159,317,323'],
          core__bloody_brad:['walk','486','66,8,370,483'],
          completion__dwarf_gekko_mgs4:['crouch','491','1076,230,419,264'],
          completion__mk2_mgs4:['walk','496','122,11,297,467'],
          archive__raiden_rising_proto:['walk','501','129,18,259,480'],
          roster50__granin_mgs3:['walk','507','92,8,329,487'],
          roster50__doktor_mgr:['utility','513','1149,146,274,353'],
          roster50__sokolov_mgs3:['walk','525','83,17,339,480'],
          roster50__miller_mg2:['walk','543','94,14,265,494'],
          roster50__strangelove_pw:['utility','549','645,57,261,439'],
          archive__golab:['walk','561','104,1,304,510'],
          completion__gary_murray:['walk','573','80,6,313,504'],
          archive__johnny_mgs1:['guard','579','643,11,263,488'],
          roster50__campbell_mgs1:['guard','585','634,17,263,478'],
          roster50__rose_mgs4:['walk','597','111,10,271,490'],
          completion44__gru_heavy_44:['crouch','603','1111,136,313,353'],
          archive__haven_trooper:['crouch','609','1113,117,313,365'],
          completion44__pieuvre_armement_pmc_44:['walk','615','77,4,343,483'],
          completion44__xof_trooper_44:['crouch','621','1119,107,323,359'],
          completion44__navy_seal_44:['crouch','627','1121,115,309,363'],
          roster50__ames_mgs2:['guard','639','617,23,281,463'],
          core__shotmaker:['guard','651','622,6,297,491'],
          core__machinegun_kid:['walk','657','58,5,380,503'],
          core__firetrooper:['walk','663','74,21,360,464'],
          core__dirtyduck:['crouch','669','1114,143,328,360'],
          core__snake_mg1:['walk','675','72,13,381,479'],
          core__runner_mg2:['walk','681','68,14,378,482'],
          core__redblaster_mg2:['guard','687','619,22,285,481'],
          core__jungle_evil:['walk','693','92,11,335,485'],
          archive__snake_acid_mobile:['walk','699','88,8,367,492'],
          roster51__mantis_tts:['guard','717','621,27,275,479'],
          archive__chico_pw:['crouch','723','1122,147,299,362'],
          pass19__dwarf_gekko_humanoid_mgr:['guard','729','599,11,302,467'],
          archive__eli:['walk','735','102,4,295,500'],
          npc53__paz_gz:['guard','753','648,14,222,487'],
          npc53__paz_phantom_tpp:['utility','759','631,14,241,479'],
          roster51__galvez_pw:['walk','765','81,6,360,487'],
          completion44__diamond_dogs_scout_44:['walk','833','76,26,358,471'],
          core__ninja_mg2:['walk','840','140,29,236,447'],
          archive__elisa:['crouch','854','1100,157,295,342'],
          roster51__pliskin_mgs2:['walk','875','103,5,307,500'],
          archive__ishmael:['crouch','882','1124,169,303,336'],
          archive__laughing_beauty:['walk','889','129,10,253,496'],
          archive__man_on_fire:['walk','902','86,16,361,461'],
          roster50__otacon_mgs1:['utility','910','635,9,266,486'],
          archive__raging_beauty:['crouch','917','1163,170,226,335'],
          archive__captain:['walk','965','69,54,371,445'],
          completion44__gurlukovich_merc_44:['walk','973','67,23,402,472'],
          archive__raiden_vr:['crouch','981','1104,160,365,330'],
          completion44__saintlogic_guard_44:['walk','989','111,28,276,474'],
          core__snake_mg2:['walk','997','115,13,307,477'],
          archive__ddog:['walk','1006','30,53,469,401'],
          archive__snake_tts:['walk','1014','104,14,311,487'],
          archive__chris_survive:['crouch','1021','1061,100,417,385'],
          archive__dan_survive:['walk','1027','122,13,292,483'],
          archive__miranda_survive:['walk','1033','59,7,429,491'],
          archive__nicholas_survive:['guard','1039','579,28,353,457'],
          archive__goodluck:['walk','1045','85,10,337,486'],
          npc53__enrique_survive:['guard','1051','582,13,333,468'],
          npc53__joseph_gruen_survive:['walk','1057','76,13,394,485'],
          npc53__chloe_dubois_survive:['utility','1063','1109,135,310,368'],
          pass19__gekko_mgr:['guard','1069','611,5,348,462'],
          pass19__gekko_missile_mgs4:['guard','1075','594,7,352,458'],
          pass19__dwarf_gekko_trenchcoat_mgs4:['walk','1087','81,7,360,484'],
          completion__mk3_mgs4:['walk','1093','99,36,307,434'],
          pass19__mastiff_mgr:['walk','1099','51,75,466,401'],
          pass19__raptor_mgr:['crouch','1105','1057,128,423,338'],
          pass19__fenrir_mgr:['walk','1111','40,92,430,304'],
          pass19__slider_mgr:['walk','1123','26,123,473,235'],
          core__khamsin:['walk','1129','68,94,428,366'],
          npc53__arthropod_pod_pw:['walk','1135','131,26,290,460'],
          npc53__avian_pod_pw:['walk','1141','77,10,373,469'],
          npc53__mammal_pod_pw:['utility','1147','1025,94,468,348'],
          npc53__al_ai_mgs4:['walk','1159','98,25,366,462'],
          npc53__gw_ai_mgs4:['utility','1165','585,23,366,428'],
          npc53__tj_ai_mgs4:['guard','1177','574,34,390,436'],
          npc53__tr_ai_mgs4:['guard','1183','567,22,409,448'],
          npc53__adam_mgs3:['guard','1191','623,43,284,432'],
          npc53__adam_prototype_mgs4:['guard','1192','606,37,305,448'],
          roster51__granin_delta:['walk','1193','96,35,330,451'],
          roster50__alice_acid:['guard','1194','618,60,301,419'],
          pass19__assassin_box_pw:['crouch','1196','1093,99,386,335'],
          completion__augustine_eguabon:['walk','1197','94,28,310,451'],
          npc53__bb_acid2:['crouch','1198','1077,147,379,300'],
          core__bigboss_sr:['walk','1199','120,33,312,413'],
          core__snake_gz:['walk','1200','101,31,329,451'],
          completion__big_boss_epilogue:['walk','1203','79,25,334,461'],
          pass19__bomb_box_pw:['walk','1206','88,77,395,353'],
          pass19__smoke_box_pw:['utility','1207','585,78,373,368'],
          pass19__box_tank_smoke_pw:['walk','1210','27,95,453,354'],
          pass19__box_tank_stun_pw:['walk','1211','29,78,453,369'],
          roster50__mcbride_gb:['walk','1212','100,34,296,443'],
          npc53__carlos_esmeralda_mgs1:['walk','1213','91,33,358,463'],
          archive__chaigidiel:['walk','1215','77,28,368,455'],
          npc53__schmeiser_acid:['crouch','1216','1117,150,297,325'],
          npc53__chico_gz:['crouch','1217','1137,124,261,353'],
          npc53__daniel_quinn_mgs2:['walk','1220','106,34,320,447'],
          archive__skowronski_mpo:['walk','1221','101,30,318,452'],
          roster50__courtney_mgr:['walk','1223','122,30,268,453'],
          completion__dalton_acid2:['walk','1224','113,19,329,467'],
          npc53__dave_copeland_acid2:['crouch','1225','1130,156,280,308'],
          npc53__dead_cell_mystic_mgs2:['utility','1226','593,38,324,449'],
          archive__decoy:['walk','1227','108,32,309,449'],
          npc53__delgado_acid2:['guard','1229','599,41,309,435'],
          roster50__diane_mg1:['walk','1230','98,30,313,456'],
          roster50__anderson_mgs1:['guard','1232','603,40,306,441'],
          roster50__marv_mg2:['utility','1234','603,17,308,471'],
          roster50__ellen_mg1:['walk','1236','116,33,300,454'],
          completion__eva_mpo:['walk','1238','125,12,279,490'],
          core__fatman:['walk','1239','84,5,369,508'],
          roster50__four_horsemen_mg2:['walk','1241','94,10,294,481'],
          archive__fox_plus:['walk','1242','95,19,322,477'],
          completion44__fox_trooper_mpo_44:['walk','1243','103,10,290,473'],
          completion__gekko_mgs4:['walk','1244','90,10,365,456'],
          archive__genome_mgo1:['crouch','1245','1133,147,279,345'],
          archive__gray_fox_mg1:['crouch','1248','1113,149,249,341'],
          roster51__guy_savage_delta:['crouch','1249','1106,154,349,316'],
          npc53__hans_davis_acid:['utility','1250','588,16,312,473'],
          archive__harab:['walk','1251','75,28,384,450'],
          roster50__huey_pw:['utility','1252','1047,74,399,398'],
          roster51__raikov_delta:['walk','1253','101,6,308,489'],
          roster50__harks_gb:['utility','1254','628,12,248,473'],
          npc53__jeff_jones_acid:['utility','1255','581,20,337,464'],
          roster50__jennifer_mg1:['walk','1256','107,8,304,490'],
          archive__jennifer_sr:['crouch','1257','1129,126,248,362'],
          roster50__houseman_mgs1:['walk','1258','93,14,312,477'],
          roster50__jacobsen_mg2:['walk','1259','87,2,295,495'],
          core__john_sr:['guard','1260','593,21,303,473'],
          roster50__johnny_sr_mgs3:['walk','1261','96,23,294,465'],
          roster51__johnny_delta:['walk','1262','115,19,302,485'],
          roster51__johnny_tts:['walk','1263','108,11,292,481'],
          core__jonathan_mpo:['guard','1264','628,9,294,483'],
          npc53__kaz_gz:['walk','1266','107,16,300,481'],
          roster50__kevin_mgr:['guard','1268','603,26,304,459'],
          npc53__lena_arrow_acid:['walk','1269','129,26,257,463'],
          completion__little_gray_mgs4:['crouch','1270','1082,93,385,371'],
          npc53__zero_mpo:['walk','1275','108,11,297,484'],
          roster50__meiling_gb:['walk','1278','119,18,275,479'],
          roster50__takiyama_acid2:['utility','1279','633,20,249,480'],
          npc53__morpho_gz:['walk','1281','91,6,306,495'],
          npc53__msf_medic_gz:['crouch','1282','1153,166,257,318'],
          core__nick_sr:['walk','1283','87,13,310,475'],
          core__night_fright:['walk','1284','102,16,316,485'],
          roster51__sokolov_delta:['guard','1285','625,20,285,466'],
          npc53__sokolov_mpo:['crouch','1286','1103,127,382,374'],
          completion44__ocelot_unit_soldier_44:['crouch','1287','1110,98,354,398'],
          roster51__ocelot_delta:['walk','1288','90,17,341,484'],
          npc53__old_boy_mgs2:['crouch','1289','1121,139,337,353'],
          npc53__old_snake_mpo_plus:['crouch','1290','1103,133,342,357'],
          roster51__otacon_tts:['walk','1294','91,22,363,463'],
          npc53__palitz_gz:['guard','1295','580,18,358,463'],
          roster51__paramedic_delta:['walk','1296','62,11,366,471'],
          npc53__paramedic_mpo:['walk','1297','113,19,322,473'],
          completion44__parasite_camo_44:['walk','1298','88,25,371,471'],
          roster50__stillman_mgs2:['walk','1299','105,16,357,469'],
          completion44__praying_mantis_pmc_44:['crouch','1300','1105,101,350,393'],
          roster50__nmani_mgr:['walk','1301','127,26,301,460'],
          npc53__raiden_mpo_plus:['walk','1303','119,26,293,454'],
          completion__raikov_mpo:['crouch','1304','1124,126,333,370'],
          completion44__raven_sword_pmc_44:['walk','1305','79,11,388,484'],
          archive__reeve:['walk','1306','102,22,326,468'],
          pass19__rescue_box_pw:['walk','1307','83,32,409,422'],
          npc53__rodzinski_acid2:['guard','1309','579,24,351,457'],
          roster50__mccoy_acid:['guard','1310','583,25,338,450'],
          completion__ronald_lensen:['walk','1311','107,17,288,468'],
          roster50__campbell_gb:['walk','1312','100,9,346,477'],
          roster50__schneider_mg1:['walk','1313','107,13,341,468'],
          archive__sergei_gurlukovich:['walk','1314','68,5,409,497'],
          npc53__shabani_tpp:['crouch','1315','1106,121,313,381'],
          roster51__sigint_delta:['crouch','1316','1097,132,347,360'],
          npc53__sigint_mpo:['guard','1317','566,17,364,465'],
          roster51__wolf_tts:['walk','1321','91,11,362,487'],
          core__snake_sr:['walk','1324','91,14,370,479'],
          roster50__steve_mg1:['guard','1327','583,25,330,469'],
          completion44__tengu_soldier_44:['guard','1329','599,31,338,462'],
          npc53__boss_horse_mgs3:['walk','1330','18,36,475,392'],
          roster50__commander_mobile:['guard','1331','592,27,350,451'],
          roster51__end_delta:['crouch','1332','1061,121,415,375'],
          npc53__end_parrot_mgs3:['crouch','1333','1027,177,492,280'],
          roster51__fear_delta:['crouch','1334','1080,164,377,331'],
          roster51__fury_delta:['crouch','1335','1038,123,482,367'],
          roster51__general_gb:['walk','1336','95,15,296,486'],
          roster51__pain_delta:['guard','1337','608,15,304,469'],
          roster51__sorrow_mgs3:['walk','1338','107,15,317,479'],
          archive__venus_acid2_mobile:['walk','1342','122,11,268,477'],
          npc53__victoria_reed_mobile:['utility','1344','622,14,287,484'],
          roster51__raven_tts:['walk','1347','26,26,448,478'],
          completion44__werewolf_pmc_44:['walk','1349','86,22,362,480'],
          npc53__doc_wilson_mgs2:['utility','1350','611,7,316,488'],
          completion44__zanzibar_mercenary_44:['walk','1352','92,23,371,474'],
          npc53__zero_cipher_tpp:['utility','1353','592,13,353,482'],
          core__blade_wolf:['crouch','1355','1042,95,480,354'],
          archive__dwalker:['walk','1356','55,16,425,456'],
          roster51__eva_delta:['walk','1357','121,6,274,488'],
          roster50__george_mgr:['walk','1358','135,19,251,480'],
          roster51__liquid_tts:['walk','1361','91,16,328,475'],
          npc53__malak_tpp:['crouch','1362','1069,143,427,353'],
          npc53__mosquito_tpp:['walk','1363','116,6,304,492'],
          completion__ocelot_mpo:['walk','1364','110,10,328,486'],
          archive__pmc_mgo2:['guard','1365','605,15,293,476'],
          roster51__ocelot_tts:['walk','1366','73,33,337,463'],
          archive__snake_nes:['walk','1367','100,15,313,476'],
          archive__walker_gear:['walk','1370','39,10,463,462'],
          archive__dd_mgo3:['crouch','1371','1091,146,423,330'],
          completion44__genome_soldier_44:['crouch','1373','1094,122,396,375'],
          roster51__meryl_tts:['walk','1374','118,18,278,476'],
          roster51__volgin_delta:['walk','1375','88,11,316,492'],
          archive__dhorse:['walk','1376','12,113,495,356'],
          archive__naked_delta:['crouch','1379','1073,114,408,379']
        }[uid];
        if(first){
          const cue=CQC_RITUELS_MATCH.pose(p.f,face,'intro',0);
          const opening=first[0]==='utility'?cue?.animationActive&&cue.moveSlot==='utility':cue?.[first[0]];
          if(state.phase!=='intro'||state.frame!==0||!opening||
             !CQC_COMBAT_SPRITES.status(uid,p.f).ready)throw Error(uid+' intro '+side);
          if(calls.some(c=>c.file===file&&c.face===face&&c.rect===rect))throw Error(uid+' idle flash '+side);
          file='assets/wardrobe-archive/releve-actions-'+first[1]+'.png';
          rect=first[2];
        }
        const exact=calls.find(c=>c.file===file&&c.face===face&&c.rect===rect);
        if(!exact)missing.push({uid,side,files:[...new Set(calls.map(c=>c.file))].slice(-8)});
        else bounds.push(exact.bounds);
      }
      return {missing,match:[a,b,state.frame,...bounds]};
    };
    return {order,portraits:portraits.slice()};
  },ids);
  assert.deepEqual(order.sort(),ids);
  for(let i=0;i<ids.length;i+=16){
    const records=await page.evaluate(async({i,end})=>{
      const batch=[];
      for(let j=i;j<end;j++)batch.push(await window.__versusProbe(j));
      return batch;
    },{i,end:Math.min(i+16,ids.length)});
    for(const result of records){
      matches.push(result.match);
      if(result.missing.length){missing.push(...result.missing);console.error(result.missing);}
    }
    if(matches.length%64===0||matches.length===ids.length)console.log('First frames',matches.length,'missing',missing.length);
  }
  assert.deepEqual(hashes,await trace());
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(missing,[]);
  for(const side of [0,1])assert.deepEqual(matches.map(r=>r[side]).sort(),ids);
  const clipped=matches.flatMap(m=>[0,1].flatMap(side=>{
    const [x0,y0,x1,y1]=m[side+3];
    assert.ok(x1>x0&&y1>y0&&x1>0&&y1>0&&x0<1280&&y0<720,m[side]);
    return x0<0||y0<0||x1>1280||y1>720?[[m[side],side,m[side+3]]]:[];
  }));
  console.log('Off-canvas bounds',clipped.length,clipped.slice(0,8));
  if(process.argv.includes('--write')){
    const report={browser:browser.version(),hashes,errors,failed,missing,clipped,portraits,matches};
    const temp=local('combat.'+process.pid+'.tmp');
    await writeFile(temp,JSON.stringify(report)+'\n',{flag:'wx'});
    await rename(temp,local('combat.json'));
  }
}finally{await browser?.close();server.close();}
