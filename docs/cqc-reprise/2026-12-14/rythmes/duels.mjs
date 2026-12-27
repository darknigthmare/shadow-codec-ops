// Exercise the match clock and the actual canvas. No substitutions of moves, poses or timers.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {readFileSync} from 'node:fs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  // The second slot is shifted by half the roster. Every outfit plays on each side.
  const fixtures=JSON.parse(readFileSync(new URL('./attendus.json',import.meta.url)));
  assert.equal(fixtures.length,504);
  assert.equal(new Set(fixtures.map(r=>r[0])).size,504);
  assert.equal(new Set(fixtures.map(r=>r[3])).size,103);
  const [first=0,end=fixtures.length]=process.argv.slice(2).map(Number);
  assert.ok([first,end].every(Number.isInteger)&&first>=0&&first<end&&end<=fixtures.length);
  const matches=end-first;
  const dedicated=fixtures.filter(([n])=>n>=444&&n<=450||n>=497&&n<=501);
  const techniques=dedicated.reduce((n,r)=>{
    const i=fixtures.indexOf(r),j=(i+252)%fixtures.length;
    return n+6*(Number(i>=first&&i<end)+Number(j>=first&&j<end));
  },0);
  assert.equal(new Set(fixtures.map(r=>r[1])).size,95);
  const total={matches:0,commands:0,checks:0,techniques:0,active:0};
  for(let offset=first;offset<end;offset+=21){
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
    const stats=await page.evaluate(duels,{offset,stop:Math.min(end,offset+21),fixtures});
    assert.deepEqual(errors,[]);
    for(const k of Object.keys(total))total[k]+=stats[k];
    console.log({offset,...stats});
    await page.close();
  }
  assert.deepEqual(total,{matches,commands:matches*20,checks:matches*80,techniques,active:matches*20});
  console.log({browser:browser.version(),...total});
}finally{
  await browser?.close();
  server.close();
}

async function duels({offset,stop,fixtures}){
  const game=window.__CQC055Versus,engine=game.engine;
  const catalog=[...CQC_TERRAIN_PAGES,...CQC_RELEVE_ACTIONS,...CQC_SOMMET_ACTIONS,...CQC_CIMES_ACTIONS,
    ...CQC_ASCENSION_ACTIONS,...CQC_CRETE_ACTIONS,...CQC_FRONT_ACTIONS,...CQC_VESTIAIRE_ACTIONS,
    ...CQC_ELAN_ACTIONS,...CQC_CAP_ACTIONS,...CQC_RIVE_ACTIONS,...CQC_ARC_ACTIONS,...CQC_DELTA_ACTIONS,
    ...CQC_ONDE_ACTIONS,...CQC_FLUX_ACTIONS];
  const screen=document.getElementById('game').getContext('2d'),draw=screen.drawImage.bind(screen);
  const marks=[];
  screen.drawImage=(img,...args)=>{
    if(args.length===8 && /\/(?:terrain-actions|releve-actions|techniques)-/.test(img.src))
      marks.push({file:new URL(img.src).pathname.slice(1),rect:args.slice(0,4).join(),sign:Math.sign(screen.getTransform().a)});
    return draw(img,...args);
  };
  if(catalog.length!==504)throw Error('Tenues '+catalog.length);
  const rows=fixtures.map(([index])=>catalog[index<0?index+3:index+2]);
  const report={matches:0,commands:0,checks:0,techniques:0,active:0};
  const poses={a:'attack',c:'crouch',g:'guard',w:'walk'};
  for(let i=offset;i<stop;i++){
    const pair=[i,(i+252)%fixtures.length];
    for(const [side,index] of pair.entries()){
      const {uid,id}=rows[index];
      if(!CQC_COSTUMES_PASS17.select(side,uid,id))throw Error('Selection '+uid+' '+id);
    }
    if(!await game.start(rows[pair[0]].uid,rows[pair[1]].uid,0,'local'))throw Error('Start '+i);
    const state=game.getState();
    report.matches++;
    for(const [side,index] of pair.entries()){
      const {uid,id,sheet,oppositeSheet}=rows[index];
      const [n,profile,look,score]=fixtures[index];
      if(uid!==profile||id!==look)throw Error([index,uid,id,n,profile,look].join(' '));
      const tech=CQC_ECLAT_ACTIONS.find(r=>r.uid===uid&&r.id===id)?.sheet;
      for(const [j,slot] of engine.SLOTS.entries()){
        const key=[uid,id,side,slot].join('/');
        engine.reset(state);
        state.phase='fight';
        state.phaseT=0;
        const p=side?state.b:state.a;
        if((p.f.costume||'original')!==id||p.f.uid!==uid)throw Error(key+' costume');
        const resource=p.f.combat.resource;
        p.r=['heat','cost'].includes(resource.kind)?0:resource.max;
        p.meter=100;
        // Zandatsu needs a confirmed hit. Earn it through the real light attack.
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
        const times=new Set([startup-1,startup,end,done]);
        const letters=score.split(' ')[j];
        const seen=new Set();
        for(let t=1;t<=done;t++){
          engine.step(state);
          if(!times.has(t))continue;
          if(t<done?p.attack?.t!==t:p.attack)throw Error(key+' horloge '+t);
          marks.length=0;
          game.draw();
          const phase=t<startup?0:t<end?1:2;
          const exact=phase===1&&tech?.cells[slot];
          const page=exact?tech:side&&oppositeSheet?oppositeSheet:sheet;
          const cell=exact||page.cells[poses[letters[phase]]];
          const sign=side&&!oppositeSheet?-1:1;
          const enemy=rows[pair[1-side]];
          const ours=marks.filter(m=>m.file!==enemy.sheet.file&&m.file!==enemy.oppositeSheet?.file);
          if(ours.length!==Number(t<done)||t<done&&(
             ours[0].file!==page.file||ours[0].rect!==[cell.x,cell.y,cell.w,cell.h].join()||ours[0].sign!==sign))
            throw Error(key+' tick '+t+' '+JSON.stringify({marks,phase,letters,wanted:[page.file,cell,sign],tick:p.attack?.t}));
          if(t<done)seen.add(ours[0].file+':'+ours[0].rect);
          report.checks++;
          if(phase===1)report.active++;
          if(exact)report.techniques++;
        }
        if(seen.size!==3)throw Error(key+' poses '+seen.size);
      }
    }
  }
  return report;
}
