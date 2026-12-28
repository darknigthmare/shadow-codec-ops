// Offline inventory + live rendering checks. --pinned checks only the remote
// complement, one authenticated-by-digest request at a time, entirely in memory.
import {chromium, server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {readFileSync, existsSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const pinned=process.argv.includes('--pinned');
const run=promisify(execFile);
function verified(data,ref){
  assert.equal(data.length,ref.bytes);
  assert.equal(createHash('sha256').update(data).digest('hex'),ref.sha256);
  return data;
}
async function download(ref){
  assert.match(ref.sha256,/^[a-f0-9]{64}$/);
  const url=new URL(ref.url);
  assert.equal(url.origin,'https://raw.githubusercontent.com');
  assert.ok(!url.search&&!url.hash&&!url.username&&!url.password);
  const prefix='/darknigthmare/shadow-codec-ops/';
  const commit=url.pathname.slice(prefix.length,prefix.length+40);
  assert.match(commit,/^[a-f0-9]{40}$/);
  if(ref.path)assert.match(ref.path,/^assets\/combat-costumes-pass\d+\/[\w-]+\/[\w-]+\/[\w-]+\.json$/);
  assert.equal(url.pathname,prefix+commit+'/'+(ref.path?'rootassets/'+ref.path:'raw/'+ref.sha256+'.png'));
  const {stdout}=await run('curl',['--max-time','30','--fail','--silent','--show-error',url.href],
    {maxBuffer:32*1024*1024,encoding:'buffer'});
  return verified(stdout,ref);
}
const root = new URL('../../../../public/cqc/', import.meta.url);
const load = path => JSON.parse(readFileSync(new URL(path, root)));
const local = path => path && existsSync(new URL(path, root));
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH || '/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try {
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const versus=await page.evaluate(pinned=>{
    const native=new Map(CQC_NATIVE_WARDROBE_INDEX.entries.map(d=>[d.uid+':'+d.id,d]));
    return __CQC055Versus.fighters.flatMap(f=>{
      const {id,uid,visual}=f;
      const machine=!!(CQC_PASS18_MACHINES.physical(f,1)||visual?.kind==='machine'||f.combat?.passive?.machine);
      const choices=[...CQC_COSTUMES_PASS17.optionsFor(uid),...CQC_NATIVE_WARDROBE.availableFor(uid)];
      return [...new Set(['original',...choices.map(c=>c.id)])].map(costume=>{
        const fighter={id,uid,visual,costume};
        const idle=CQC_COMBAT_SPRITES.getEntry(uid,{...f,costume})?.actions?.idle?.frames?.[0];
        const entry=native.get(uid+':'+costume);
        return {actor:{fighter,machine},idle,metadata:entry?.metadata?.path,
          pin:pinned&&entry?{metadata:entry.metadata,assets:entry.assets}:null};
      });
    });
  },pinned);
  assert.ok(versus.length>=3440,'Versus wardrobe lost registered appearances');
  assert.ok(new Set(versus.map(row=>row.actor.fighter.uid)).size>=382,'Versus roster shrank');
  const vb=load('data/veilbreak-content.json');
  const veilbreak=[...vb.fighters,...vb.enemies,...vb.bosses].flatMap(f=>{
    const choices=f.costumes?.length?f.costumes:[{sprite:f.sprite}];
    const fighter={uid:f.uid,id:f.id,visual:f.visual,costumes:choices.map(({id,sprite})=>({id,sprite}))};
    return choices.map(c=>({actor:{fighter,costume:c.sprite,machine:f.visual.kind==='machine'},idle:{file:c.sprite,rect:c.bounds}}));
  });
  if(pinned){
    const files=new Map(), requested=[];
    let remoteMetadata=0;
    for(const row of versus){
      if(!row.pin||row.idle)continue;
      const {metadata,assets}=row.pin;
      const onDisk=local(metadata.path);
      const bytes=onDisk?verified(readFileSync(new URL(metadata.path,root)),metadata):await download(metadata);
      if(!onDisk)remoteMetadata++;
      const idle=JSON.parse(bytes).option.sprite.actions.idle.frames[0];
      if(local(idle.file))continue;
      const ref=assets.find(a=>a.file===idle.file&&a.sha256===idle.sha256);
      assert.ok(ref,'Unregistered idle '+idle.file);
      const file='pinned/'+ref.sha256+'.png';
      files.set(base+file,ref);
      requested.push({actor:row.actor,idle:{...idle,file}});
    }
    console.log({remoteMetadata,localMetadata:requested.length-remoteMetadata,remoteIdle:requested.length});
    await page.route(base+'pinned/**',async route=>{
      try{
        const body=await download(files.get(route.request().url()));
        await route.fulfill({body,contentType:'image/png',headers:{'cache-control':'no-store'}});
      }catch(err){
        console.error(err.message);
        await route.abort();
      }
    });
    versus.splice(0,versus.length,...requested);
  }
  for(const [game,rows] of Object.entries(pinned?{versus}:{versus,veilbreak})){
    const localSheets=new Map(), rigs=[];
    for (const [index,row] of rows.entries()){
      if(!row.idle&&local(row.metadata))row.idle=load(row.metadata).option?.sprite?.actions?.idle?.frames?.[0];
      if(!row.idle&&!row.metadata&&row.actor.machine)rigs.push(index);
      if(!pinned&&!local(row.idle?.file))continue;
      const file=row.idle.file;
      if(!localSheets.has(file))localSheets.set(file,[]);
      localSheets.get(file).push(index);
    }
    const report=await page.evaluate(async({rows,sheets,rigs,base})=>{
      const api=CQC_OPTIQUE_SURFACES, profiles=rows.map(({actor})=>api.profile(actor));
      const keys=new Set(profiles.map(p=>p.key)), fighters=new Set(profiles.map(p=>p.id));
      const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
      let checked=0,skin=0;
      function check(i) {
        const w=canvas.width,h=canvas.height;
        const data=ctx.getImageData(0,0,w,h).data;
        const p=api.calibrate(profiles[i],data,w,h,w/2,h,h);
        let visible=0,biological=false;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const n=4*(y*w+x);
          if(data[n+3]<36)continue;
          const value=api.sample(p,(x-w/2)/h,1-y/h,data[n],data[n+1],data[n+2]);
          if(!(value>>>24)||!(value>>>16&255))throw Error('Invalid map '+p.key);
          if(value&0xff00)biological=true;
          visible++;
        }
        if(!visible||p.machine&&biological)throw Error('Invalid silhouette '+p.key);
        if(biological)skin++;
        checked++;
      }
      canvas.width=192;canvas.height=128;
      for (const i of rigs) {
        const {uid,costume}=rows[i].actor.fighter;
        const actor={...__CQC055Versus.fighters.find(f=>f.uid===uid),costume};
        if(!await CQC_PASS18_MACHINES.whenReady(costume==='original'?uid:actor,{face:1}))throw Error('Rig '+uid);
        ctx.clearRect(0,0,192,128);
        if(!CQC_PASS18_MACHINES.drawPlayable(ctx,actor,96,124,1,.25,{frame:0,time:0}))throw Error('Pose '+uid);
        check(i);
      }
      canvas.width=32;canvas.height=40;
      for(const [file,indices] of sheets){
        const bitmap=await createImageBitmap(await (await fetch(base+file)).blob());
        for(const i of indices){
          const rect=rows[i].idle.rect||[0,0,bitmap.width,bitmap.height];
          ctx.clearRect(0,0,32,40);
          ctx.drawImage(bitmap,...rect,0,0,32,40);
          check(i);
        }
        bitmap.close();
      }
      return {fighters:fighters.size,choices:rows.length,profiles:keys.size,checked,
        rigs:rigs.length,sheets:sheets.length,skin,unverifiedPixels:rows.length-checked};
    },{rows,sheets:[...localSheets],rigs,base});
    console.log(game,report);
    assert.equal(report.choices,report.profiles);
    assert.ok(report.checked>= (pinned?164:game==='versus'?3276:120));
    if(pinned||game==='veilbreak')assert.equal(report.unverifiedPixels,0);
    else assert.ok(report.rigs>=26);
  }

  // Spy solely on the test pages. Exercise the real render path on both clients.
  const observe=()=>{
    const api=CQC_OPTIQUE_SURFACES;
    window.measured=new Set();
    window.CQC_OPTIQUE_SURFACES={...api,calibrate(p,...args){
      measured.add(p.id+':'+p.suit);
      return api.calibrate(p,...args);
    }};
  };
  await page.evaluate(observe);
  const live=await page.evaluate(async()=>{
    const g=__CQC055Versus, id='oc__parallaxe';
    g.select(id,id);
    if(!await g.start(id,id,0,'local'))throw Error('Versus start');
    g.pause(true);
    CQC_OPTIQUE_OPTIONS.set({materials:true});
    g.draw();
    return [...measured];
  });
  console.log('Versus live',live);
  assert.ok(live.includes('oc__parallaxe:original'));
  await page.goto(base+'originals/veilbreak/battle.html?fighterId=vb_latch&costume=vb_latch_gala&opponentId=vb_boss_drydock_goliath&stageId=vb_stage_dry_dock&mode=training',{waitUntil:'domcontentloaded'});
  await page.evaluate(observe);
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.actors?.length===2);
  const poses=await page.evaluate(()=>[...measured]);
  console.log('Veilbreak live',poses);
  assert.ok(poses.includes('oc__vb_latch:vb_latch_gala'));
  assert.ok(poses.some(key=>key.startsWith('oc__vb_boss_drydock_goliath:')));
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  server.close();
}
