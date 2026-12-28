import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {readFileSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

// Seven originals and Venom's dinner suit each lacked one command at bf053264.
// The four deferred multi-sheet outfits also exercise the other slots.
const entries=[
  ['core__firetrooper','original','specialBack'],['core__redblaster_mg2','original','specialDown'],
  ['core__runner_mg2','original','specialBack'],['core__screaming_mantis','original','specialForward'],
  ['core__wolf','original','specialDown'],['core__solidus','original','specialBack'],
  ['core__vamp','original','specialForward'],['core__venom','tuxedo','utility'],
  ['core__meryl_mgs1','zombie'],['core__venom','mgsv-naked-fatigues'],
  ['core__snake','mgs3-camo-black'],['core__raiden','mgr-combat-visor-closed']
];
// Separate group for the six corrected utility contacts and Sam's focused step.
const reserves=[
  ['core__sam','mgr-breathing-mask-closed','specialForward'],['core__ocelot_mgs1','metalgear','utility'],
  ['core__solid','metalgear','utility'],['pass19__dwarf_gekko_humanoid_mgr','trenchcoat','utility'],
  ['roster51__mantis_tts','cyborg','utility'],['pass19__mastiff_mgr','original','utility'],
  ['pass19__slider_mgr','original','utility'],['core__venom','tuxedo','utility']
];
const read=name=>readFileSync(new URL('../../2026-12-12/field/archive/'+name,import.meta.url),'utf8');
const remote='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const pins=new Map(JSON.parse(read('sources.json')).filter(r=>r[0]==='versus').map(r=>[remote+r[3],r[4]]));
const blobs=new Map(read('matches.csv').split(/\r?\n/).slice(1).map(s=>s.split(',')).map(r=>[r[0],r[2]]));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(base))return route.continue();
    const digest=pins.get(url),blob=blobs.get(digest);
    if(!digest||!url.startsWith(remote))return route.abort();
    // As in registre/sources.py, use a local object when present and verify
    // immutable request bytes before letting the normal wardrobe checks run.
    const local=blob&&/^[a-f0-9]{40}$/.test(blob)&&
      spawnSync('git',['--no-lazy-fetch','cat-file','blob',blob],{maxBuffer:16e6});
    const body=local?.status===0?local.stdout:execFileSync('curl',
      ['--silent','--fail','--compressed','--max-time','45','--max-filesize','16000000',url],{maxBuffer:16e6});
    assert.equal(sha(body),digest);
    return route.fulfill({body,headers:{'Access-Control-Allow-Origin':'*'},contentType:url.endsWith('.png')?'image/png':'application/json'});
  });
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  const {contacts,...stats}=await page.evaluate(duels,entries);
  assert.deepEqual(errors,[]);
  // The slot, every active tick, end tick, source and rectangle at bf053264.
  assert.equal(sha(JSON.stringify(contacts)),'9ff5a905b448b1107a5fb9abe17b4b2b409206253c2133508754350faed14c36');
  assert.deepEqual(stats,{matches:12,commands:96,frames:4752,missing:[],rests:96,bursts:2});
  console.log({browser:browser.version(),...stats,contacts:contacts.length});
  const {contacts:effects,...extra}=await page.evaluate(duels,reserves);
  assert.deepEqual(errors,[]);
  assert.deepEqual(extra,{matches:8,commands:16,frames:1108,missing:[],rests:16,bursts:0});
  assert.equal(effects.length,16);
  console.log({...extra,contacts:effects.length});
}finally{
  await browser?.close();
  server.close();
}

async function duels(entries){
  const game=window.__CQC055Versus,engine=game.engine,S=CQC_COMBAT_SPRITES;
  const screen=document.getElementById('game').getContext('2d'),draw=screen.drawImage.bind(screen);
  const marks=[];
  screen.drawImage=(img,...args)=>{
    if(args.length===8 && img.src)marks.push([new URL(img.src).pathname.slice(1),args.slice(0,4).join(),Math.sign(screen.getTransform().a)]);
    return draw(img,...args);
  };
  const report={matches:0,commands:0,frames:0,contacts:[],missing:[],rests:0,bursts:0};
  for(let i=0;i<entries.length;i++){
    const pair=[entries[i],entries[(i+entries.length/2)%entries.length]];
    game.select(pair[0][0],pair[1][0]);
    for(const [side,[uid,id]] of pair.entries()){
      const result=CQC_NATIVE_WARDROBE.known(uid,id)?await CQC_NATIVE_WARDROBE.select(side,uid,id):
        {committed:CQC_COSTUMES_PASS17.select(side,uid,id)};
      if(!result.committed)throw Error('Selection '+uid+' '+id+' '+JSON.stringify(result));
    }
    if(!await game.start(pair[0][0],pair[1][0],0,'local'))throw Error('Start '+i);
    const state=game.getState();
    report.matches++;
    for(const [side,[uid,id,target]] of pair.entries()){
      const entry=S.getPlayableEntry(uid,{costume:id});
      const actions=side?entry.oppositeActions:entry.actions;
      const keys=a=>a.frames.map(f=>f.file+':'+f.rect);
      const whole=new Set(Object.values(actions).flatMap(keys)),idle=new Set(keys(actions.idle));
      const files=new Set(Object.values(actions).flatMap(a=>a.frames.map(f=>f.file)));
      for(const slot of (target?[target]:engine.SLOTS)){
        const key=[uid,id,side,slot].join('/');
        engine.reset(state);
        state.phase='fight';
        state.phaseT=0;
        const p=side?state.b:state.a;
        if((p.f.costume||'original')!==id||p.f.uid!==uid)throw Error(key+' costume');
        const resource=p.f.combat.resource;
        p.r=['heat','cost'].includes(resource.kind)?0:resource.max;
        p.meter=100;
        if(p.f.combat.moves[slot].requiresStagger){
          const rival=side?state.a:state.b;
          p.x=rival.x-p.face*80;
          if(!engine.start(state,p,'light'))throw Error(key+' ouverture');
          for(let t=0;t<p.f.combat.moves.light.startup;t++)engine.step(state);
          if(!p.attack?.confirmed||!rival.hit)throw Error(key+' lame');
        }
        if(!engine.start(state,p,slot))throw Error(key+' '+p.feedback);
        report.commands++;
        const {startup,active,recovery}=p.attack.def,end=startup+active,done=end+recovery;
        const seen=new Set();
        const burst=uid==='core__meryl_mgs1'&&id==='zombie'&&slot==='super';
        let muzzle,delayed=0;
        for(let t=1;t<=done;t++){
          engine.step(state);
          if(t<done?p.attack?.t!==t:p.attack)throw Error(key+' horloge '+t);
          marks.length=0;
          game.draw();
          const own=marks.filter(([file])=>files.has(file));
          if(own.length!==1)throw Error(key+' tick '+t+' sprite '+JSON.stringify([marks,[...files]]).slice(0,1200));
          const [file,rect,sign]=own[0],frame=file+':'+rect;
          if(!whole.has(frame)||sign!==1)throw Error(key+' tick '+t+' cadrage '+JSON.stringify(own));
          if(t===done){
            if(!idle.has(frame))throw Error(key+' sans retour au repos '+frame);
            report.rests++;
          }else if(!idle.has(frame))seen.add(frame);
          if(t>=startup&&t<end){
            if((slot==='utility'||uid==='core__sam')&&idle.has(frame))throw Error('Repos pendant un effet '+key);
            report.contacts.push([key,t,done,frame]);
          }
          // Meryl's burst continues into recovery. An extra stance must never
          // pull the gun away from its source while a shot is still pending.
          if(burst){
            if(t===startup)muzzle=frame;
            if(t>=end&&p.projectiles.some(q=>q.burstId===p.attack?.id&&(q.delay>0||q.age<=1))){
              if(frame!==muzzle)throw Error(key+' rafale '+t);
              delayed++;
            }
          }
          report.frames++;
        }
        if(burst&&delayed)report.bursts++;
        if(seen.size<3)report.missing.push([key,seen.size]);
      }
    }
  }
  return report;
}
