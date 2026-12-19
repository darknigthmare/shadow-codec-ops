// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/sommet/reserves.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const cases=[
  ['archive__skowronski_mpo','original'],
  ['archive__fox_plus','original'],
  ['completion44__fox_trooper_mpo_44','original'],
  ['npc53__old_snake_mpo_plus','original'],
  ['npc53__zero_cipher_tpp','original'],
  ['core__raiden','white-armor'],
  ['core__raiden','commando-armor'],
  ['core__raiden','inferno-armor'],
  ['core__raiden','cyborg-ninja']
];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disk-cache-size=1000000']});
  const page=await browser.newPage();
  page.setDefaultTimeout(150000);
  const errors=[],received=new Map();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',response=>{
    const file=new URL(response.url()).pathname.slice(1);
    if(file.endsWith('.png')&&response.ok())received.set(file,response);
  });
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const report=await page.evaluate(test,cases);
  for(const [file,sha] of Object.entries(report.assets)){
    const response=received.get(file);
    assert.ok(response,file);
    assert.equal(createHash('sha256').update(await response.body()).digest('hex'),sha,file);
  }
  const png=Object.keys(report.assets).length;
  delete report.assets;
  assert.equal(png,18);
  assert.deepEqual(report,{lazy:4,sides:18,frames:1284});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),png,...report}));
}finally{
  await browser?.close();
  server.close();
}

async function test(cases){
  const {engine,fighters}=window.__CQC055Versus,renderer=CQC_COMBAT_SPRITES;
  const source=CQC_NATIVE_WARDROBE_UI.createSource(),other=fighters.find(f=>f.uid==='core__solid');
  const report={lazy:0,sides:0,frames:0,assets:{}};
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=512;
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),image=ctx.drawImage.bind(ctx);
  let drawn;
  ctx.drawImage=function(img,x,y,w,h,...args){
    drawn={file:new URL(img.src).pathname.slice(1),rect:[x,y,w,h],scale:this.getTransform().a};
    return image(img,x,y,w,h,...args);
  };
  for(const [uid,costume] of cases){
    const check=(ok,msg)=>{if(!ok)throw Error(uid+' '+costume+' '+msg);};
    const fighter={...fighters.find(f=>f.uid===uid),costume},move=fighter.combat.moves.utility;
    const lazy=costume!=='original',expected=lazy?'reload':'recover';
    const [kind,startup,active,recovery]=lazy?['recover',40,1,28]:['reload',54,1,20];
    check(move.kind===kind&&move.startup===startup&&move.active===active&&move.recovery===recovery,'timing');
    if(lazy){
      check(!renderer.getPlayableEntry(uid,fighter),'unexpected eager registration');
      await source.ensure(uid,costume);
      check(!renderer.getEntry(uid,fighter)&&!renderer.draw(ctx,fighter,384,450,1,1,{}),'preview leaked into combat');
      report.lazy++;
    }
    check(await renderer.whenReady(uid,fighter),'loading');
    const entry=renderer.getEntry(uid,fighter);
    check(entry&&renderer.getPlayableEntry(uid,fighter)===entry,'detached entry');
    if(lazy)check(entry===CQC_PASS19_COSTUMES.optionFor(uid,costume)?.sprite,'signed option');
    const snapshot=JSON.stringify(entry);
    for(const slot of [0,1]){
      const actions=slot?entry.oppositeActions:entry.actions;
      const directional=slot?{...entry,actions}:entry;
      const target=actions[expected].frames[0],idle=actions.idle.frames[0],old=actions[kind].frames[0];
      const cue={animationActive:true,moveSlot:'utility'};
      check(old.file===idle.file&&old.rect.join()===idle.rect.join(),'old alias');
      check(target.file===idle.file&&target.rect.join()!==idle.rect.join(),'new gesture');
      if(lazy)check(target.physicalPoseIndex===12,'reviewed recovery cell');
      check(renderer.actionName(cue,directional)===expected,'ritual cue');
      check(renderer.actionName({...cue,moveKind:kind,hit:true},directional)==='hit','hit priority');
      check(renderer.actionName({...cue,moveKind:kind,ko:true},directional)==='ko','KO priority');
      check(renderer.actionName({moveSlot:'utility',moveKind:kind},directional)==='idle','outside command');
      check(renderer.actionName({...cue,moveKind:kind},structuredClone(directional))===kind,'unregistered copy');
      check(renderer.actionName({...cue,moveSlot:'special',moveKind:kind},directional)===
        (lazy?entry.actionMap.special:kind),'other slot');
      const state=engine.create(...(slot?[other,fighter]:[fighter,other]),{
        skipIntro:true,training:true,freeMeter:true,freeResource:true});
      const actor=slot?state.b:state.a;
      const step=command=>{
        const input=[engine.empty(),engine.empty()];
        input[slot].slot=command;
        engine.step(state,input);
      };
      step(null);
      const phases=new Set(),duration=startup+active+recovery;
      for(let t=1;t<=duration;t++){
        step(t===1?'utility':null);
        const attack=actor.attack;
        if(t===duration){
          check(!attack,'command did not finish');
          break;
        }
        check(attack?.name==='utility'&&attack.t===t,'missing utility frame '+t);
        const phase=t<startup?'startup':t<startup+active?'active':'recovery';
        const pose={...cue,moveKind:move.kind,moveTag:move.tag,attackPhase:phase,attackTime:t/60,
          phaseProgress:phase==='startup'?t/startup:phase==='active'?(t-startup)/active:(t-startup-active)/recovery};
        check(renderer.selectFrame(directional,pose).frame===target,'wrong frame '+t);
        if(!phases.has(phase)){
          phases.add(phase);
          drawn=null;
          ctx.clearRect(0,0,canvas.width,canvas.height);
          check(renderer.draw(ctx,actor.f,384,450,actor.face,1,pose),'render '+phase);
          check(drawn?.file===target.file&&drawn.rect.join()===target.rect.join()&&drawn.scale>0,'source '+phase);
          check(ctx.getImageData(0,0,canvas.width,canvas.height).data.some((v,i)=>i%4===3&&v>=64),'empty frame');
          report.assets[drawn.file]=target.sha256;
        }
        report.frames++;
      }
      check(phases.size===3&&state.events.some(e=>e.actor===slot&&e.type==='activate'&&e.slot==='utility'),
        'no activation');
      report.sides++;
    }
    check(JSON.stringify(entry)===snapshot,'mutated catalogue');
  }
  return report;
}
