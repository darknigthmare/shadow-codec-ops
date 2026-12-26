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
  ...[102,106,110,127,142,179,188,195,226,240,245,250,255,260,270,275,280,285,290,295,300,305,315,320,325,330,335,340,355,360,365,370,382,388,394,400,406,412,430,436,486,491,496,501,507,513,525,543,549,561,573,579,585,597,603,609,615,621,627,639,651,657,663,669,675,681,687,693,699,717,723,729,735,753,759,765,833,840,854,875,882,889,902,910,917,965,973,981,989,997,1006,1014,1021,1027,1033,1039,1045,1051,1057,1063,1069,1075,1087,1093,1099,1105,1111,1123,1129,1135,1141,1147,1159,1165,1177,1183].map(n=>'assets/wardrobe-archive/releve-actions-'+n+'.png'),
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
          npc53__tr_ai_mgs4:['guard','1183','567,22,409,448']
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
