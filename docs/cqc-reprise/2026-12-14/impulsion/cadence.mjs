// Keep the simulation at 60 Hz. Paint one tick out of two, shifting the
// sampling by one tick to miss the projectile's single active frame.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const pairs=[
  [['core__johnny_mgs4','cyborg',['special','shoot',39]],
   ['core__chris_jenner','nextgen',['specialDown','deploy',24]]],
  [['core__quiet','furry',['special','shoot',46]],
   ['core__volgin','zombie',['super','shoot',55]]],
  [['core__quiet','furry',['super','charge',55]],
   ['core__end','zombie',['special','shoot',46],['super','shoot',55]]]
];
const remote='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const sources=JSON.parse(readFileSync(new URL('../../2026-12-12/field/archive/sources.json',import.meta.url)));
const pins=new Map(sources.filter(([mode,uid,id])=>mode==='versus'&&pairs.flat().some(([u,i])=>u===uid&&i===id))
  .map(([,,,path,sha])=>[remote+path,sha]));
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(base))return route.continue();
    if(!pins.has(url))return route.abort();
    const body=execFileSync('curl',['--silent','--fail','--max-time','45','--max-filesize','16000000',url],{maxBuffer:16e6});
    assert.equal(createHash('sha256').update(body).digest('hex'),pins.get(url));
    return route.fulfill({body,headers:{'Access-Control-Allow-Origin':'*'},contentType:'image/png'});
  });
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  const stats=await page.evaluate(checkCadence,pairs);
  assert.deepEqual(errors,[]);
  assert.deepEqual(stats,{matches:6,projectiles:28,contacts:14,deferred:14,aiming:30,lines:580,rests:28});
  console.log({browser:browser.version(),...stats});
}finally{
  await browser?.close();
  server.close();
}

async function checkCadence(pairs){
  const game=window.__CQC055Versus,engine=game.engine,S=CQC_COMBAT_SPRITES;
  const ctx=document.getElementById('game').getContext('2d'),draw=ctx.drawImage.bind(ctx),stroke=ctx.stroke.bind(ctx);
  const marks=[];
  let laser=false;
  ctx.drawImage=(img,...args)=>{
    if(args.length===8 && img.src)marks.push([new URL(img.src).pathname.slice(1),args.slice(0,4).join(),ctx.getTransform().a]);
    return draw(img,...args);
  };
  ctx.stroke=(...args)=>{
    if(ctx.getLineDash().join()==='10,8')laser=true;
    return stroke(...args);
  };
  const report={matches:0,projectiles:0,contacts:0,deferred:0,aiming:0,lines:0,rests:0};
  for(const pair of pairs)for(const order of [pair,[...pair].reverse()]){
    const fighters=order.map(row=>row[0]);
    game.select(...fighters);
    for(const [side,[uid,id]] of order.entries()){
      const selection=await CQC_NATIVE_WARDROBE.select(side,uid,id);
      if(!selection.committed)throw Error('Sélection '+uid+' '+JSON.stringify(selection));
    }
    if(!await game.start(...fighters,0,'local'))throw Error('Duel '+fighters);
    report.matches++;
    const state=game.getState();
    for(const [side,[uid,id,...moves]] of order.entries())for(const [slot,clip,start] of moves){
      const entry=S.getPlayableEntry(uid,{costume:id}),actions=side?entry.oppositeActions:entry.actions;
      const files=new Set(Object.values(actions).flatMap(a=>a.frames.map(f=>f.file)));
      const key=f=>f.file+':'+f.rect,idle=key(actions.idle.frames[0]);
      const active=key(actions[clip].frames[entry.phaseMap?.[clip]?.active?.[0]??0]);
      const telegraph=clip!=='deploy',johnny=uid==='core__johnny_mgs4';
      let reference;
      for(const skip of [0,1]){
        engine.reset(state);
        state.phase='fight';
        state.phaseT=0;
        const p=side?state.b:state.a,initial=state.metrics.projectile||0;
        p.meter=100;
        const label=[uid,slot,side,skip?'décalé':'direct'].join('/');
        if(p.f.uid!==uid||p.f.costume!==id||!engine.start(state,p,slot))throw Error(label+' action');
        const move=p.attack.def,end=start+move.active+move.recovery;
        if(move.startup!==start||move.active!==1||!!move.telegraph!==telegraph)throw Error(label+' profil');
        const path=[];
        for(let t=1;t<=end;t++){
          engine.step(state);
          const tag=label+' t='+t;
          if(t<end?p.attack?.t!==t:p.attack)throw Error(tag+' horloge');
          if(t===start&&p.projectiles.length!==1)throw Error(tag+' émission');
          if(p.projectiles.length>1)throw Error(tag+' doublon');
          const q=p.projectiles[0];
          if(q)path.push([t,q.x,q.y,q.vx,q.vy]);
          if(t===end||(t-start-skip)%2===0){
            laser=false;
            marks.length=0;
            game.draw();
            const own=marks.filter(([file])=>files.has(file));
            if(own.length!==1||own[0][2]<=0)throw Error(tag+' cadrage '+JSON.stringify(own));
            const frame=own[0][0]+':'+own[0][1];
            if(laser!==(telegraph&&t<start))throw Error(tag+' ligne de visée');
            if(laser){
              const signal=id==='zombie'?CQC_PASS48_NATIVE_TELEGRAPH:CQC_PASS47_N9_NATIVE_TELEGRAPH;
              const preview=signal.diagnostics().lastPreview;
              if(preview?.uid!==uid||preview.id!==id||preview.slot!==slot||!preview.previewOnly||
                 preview.sourceFile+':'+preview.sourceRect!==active)throw Error(tag+' point de tir');
              report.lines++;
            }
            // Johnny lifts his gun at tick 24. Aiming must not consume the
            // contact that still needs to be painted when the shot fires.
            const aim=johnny&&t>=24&&t<start,contact=t===start+skip;
            if((frame===active)!==(aim||contact))throw Error(tag+' pose '+frame);
            if(aim)report.aiming++;
            if(contact)skip?report.deferred++:report.contacts++;
            if(t===end){
              if(frame!==idle)throw Error(tag+' repos');
              report.rests++;
            }
          }
          const shots=Number(t>=start);
          if(p.stats.activations!==shots||(state.metrics.projectile||0)-initial!==shots)
            throw Error(tag+' activation');
        }
        if(skip&&JSON.stringify(path)!==reference)throw Error(label+' trajectoire');
        reference=JSON.stringify(path);
        report.projectiles++;
      }
    }
  }
  return report;
}
