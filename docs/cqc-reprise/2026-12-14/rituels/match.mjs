// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/rituels/match.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // The harness steps the actual local mode explicitly, independently of RAF jitter.
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
  });
  const capture=async name=>{
    if(process.env.CQC_MATCH_PHOTOS)await page.screenshot({path:process.env.CQC_MATCH_PHOTOS+'/'+name+'.jpg',quality:88});
  };
  const load=async suffix=>{
    await page.goto(base+suffix,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.__CQC055Versus?.fighters && window.CQC_RITUELS_MATCH &&
      window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:90000});
  };
  await load('');
  const audit=()=>page.evaluate(()=>{
    const R=window.CQC_RITUELS_MATCH,S=window.CQC_COMBAT_SPRITES,V=window.__CQC055Versus;
    const report={total:V.fighters.length,both:0,machines:0,other:[],issues:[],terrain:[],summit:[]};
    const check=(f,face)=>{
      const outfit=f.costume||'original',e=S.getPlayableEntry(f.uid,f);
      if(!R.eligible(f,face)){
        if(R.pose(f,face,'intro',10))throw Error('Unexpected pose '+f.uid);
        return false;
      }
      const entry=face!==e.facing&&e.oppositeActions?{...e,actions:e.oppositeActions}:e;
      const tile=pose=>{
        if(!pose)throw Error('Missing pose '+f.uid);
        const {frame,requested,action}=S.selectFrame(entry,pose);
        if(requested!==action || !entry.actions[action].frames.includes(frame))throw Error('Substitution '+f.uid);
        return frame.file+'#'+frame.rect;
      };
      for(const type of ['selection','retrait','intro','victoire','defaite','nul','ko','resultat','provocation','final']){
        // Sample all boundaries, including short holds that a fixed sample grid misses.
        const ages=R.beats(f,type).flatMap(b=>[b.start,Math.floor((b.start+b.end)/2),b.end-1]);
        const variants=new Set(ages.map(age=>tile(R.pose(f,face,type,age))));
        const reduced=new Set(ages.map(age=>tile(R.pose(f,face,type,age,true))));
        if(variants.size<2 || reduced.size!==1)report.issues.push([f.uid,outfit,face,type,variants.size,reduced.size]);
      }
      if(R.pose(f,face,'provocation',72))throw Error('Unbounded gesture');
      return true;
    };
    for(const f of V.fighters){
      const right=check(f,1),left=check(f,-1);
      if(right&&left)report.both++;
      else if(!right&&!left&&window.CQC_PASS18_MACHINES.hasComposite(f))report.machines++;
      else report.other.push([f.uid,right,left]);
    }
    for(const [uid,costume] of [['archive__paz','oc-alternate-sauvetage'],['archive__paz','oc-alternate-pilote'],['archive__raiden_vr','oc-alternate-simulation']]){
      const f={...V.fighters.find(x=>x.uid===uid),costume};
      if(S.getEntry(uid,f)?.archiveActionFrame&&check(f,1)&&check(f,-1))report.terrain.push(costume);
    }
    // Some new actions augment a retained native resting sprite. Exercise
    // the same entry as the renderer for all ten gestures in both directions.
    for(const {uid,id,sheet} of CQC_SOMMET_ACTIONS){
      const base=V.fighters.find(f=>f.uid===uid);
      if(!base&&uid==='oc__parallaxe')continue;
      if(!base)throw Error('Missing fighter '+uid);
      const f={...base,costume:id},entry=S.getPlayableEntry(uid,f);
      if(entry?.coverage!=='action-frames'||entry.actions.ko.frames[0].file!==sheet.file||
          !check(f,1)||!check(f,-1))throw Error('Missing gesture sheet '+uid+'/'+id);
      report.summit.push(sheet.file);
    }
    return report;
  });
  const first=await audit();
  console.log('Versus',JSON.stringify(first));
  assert.equal(first.total,381);
  assert.deepEqual(first.issues.slice(0,5),[]);
  const sheets=Array.from({length:12},(_,i)=>'assets/wardrobe-archive/releve-actions-'+String(i+19).padStart(3,'0')+'.png');
  assert.equal(first.both,357);
  assert.equal(first.machines,24);
  assert.deepEqual(first.other,[]);
  assert.deepEqual(first.summit.sort(),sheets.filter(file=>!file.endsWith('-027.png')));

  const transmission=await page.evaluate(()=>{
    // A real pose-only selection must retain its own call sign even if
    // the original now has a complete sheet (XOF) or a moving rig (Fenrir).
    const roster=window.__CQC055Versus.fighters,R=CQC_RITUELS_MATCH;
    const resting=(uid,costume,slot)=>{
      const f=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(roster.find(f=>f.uid===uid),slot,costume);
      const entry=CQC_COMBAT_SPRITES.getPlayableEntry(uid,f);
      if(f?.uid!==uid||f.costume!==costume||entry?.coverage!=='static-pose'||
         entry!==CQC_ZOMBIE_ARCHIVE.optionFor(uid,costume)?.sprite)throw Error('Missing static selection '+uid);
      for(const face of [1,-1]){
        if(R.eligible(f,face)||R.machinePose(f,face,'intro',0))throw Error('Borrowed base movement '+uid);
      }
      return f;
    };
    const a={slot:0,f:resting('archive__xof_hospital_1984','oc-zombie-atelier',0),life:1};
    const b={slot:1,f:resting('pass19__fenrir_mgr','zombie-archive',1),life:0};
    const card=document.createElement('canvas');card.width=960;card.height=290;
    const ctx=card.getContext('2d'),printed=[],text=ctx.fillText.bind(ctx);
    ctx.fillText=(line,...args)=>{printed.push(line);text(line,...args)};
    ctx.drawImage=()=>{throw Error('The transmission substituted a different outfit')};
    const s={finished:true,winner:0,a,b};
    CQC_RITUELS_MATCH.result(card,s,true);
    return !card.hidden&&[a,b].every(p=>printed.includes(p.f.name)&&printed.includes(CQC_REPLIQUES[p.f.uid]));
  });
  assert.ok(transmission,'Both unavailable action sheets retain their own call signs');
  assert.equal(first.terrain.length,3);
  // Each sampled command must use the outfit's own source rectangle. Loading
  // an idle pose, or silently drawing the standard uniform, is insufficient.
  const terrainDraws=await page.evaluate(async costumes=>{
    const V=window.__CQC055Versus,S=window.CQC_COMBAT_SPRITES,R=window.CQC_RITUELS_MATCH;
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=400;
    const c=canvas.getContext('2d',{willReadFrequently:true}),image=c.drawImage.bind(c);
    let drawn=0;
    for(const costume of costumes){
      const uid=costume.endsWith('simulation')?'archive__raiden_vr':'archive__paz';
      const f={...V.fighters.find(x=>x.uid===uid),costume};
      const entry=S.getEntry(uid,f);
      if(!await S.whenReady(uid,f))throw Error('Terrain sheet unavailable '+costume);
      for(const face of [1,-1])for(const [type,age] of [['intro',35],['victoire',65],['ko',42],['nul',32],['provocation',26]]){
        const frame=S.selectFrame(entry,R.pose(f,face,type,age)).frame;
        let seen=false;
        c.drawImage=(img,...args)=>{
          if(img.src.endsWith('/'+frame.file)&&frame.rect.every((n,i)=>n===args[i]))seen=true;
          image(img,...args);
        };
        c.clearRect(0,0,640,400);
        if(!R.drawActor(c,{f,face,slot:0},320,360,1,type,age) || !seen ||
           !c.getImageData(0,0,640,400).data.some((n,i)=>i%4===3&&n>150))throw Error([costume,face,type].join(' '));
        drawn++;
      }
    }
    return drawn;
  },first.terrain);
  assert.equal(terrainDraws,30);
  const enter=async()=>{
    await page.evaluate(async()=>{
      const V=window.__CQC055Versus;
      document.querySelector('#rounds').value='1';
      V.setFinisherMode('off');
      await V.start('core__meryl_mgs1','core__olga_mgs2',0,'local');
      if(!V.getState())throw Error('Cannot enter local duel');
    });
  };
  await enter();
  const opening=await page.evaluate(()=>{
    const V=window.__CQC055Versus,S=window.CQC_COMBAT_SPRITES,s=V.getState(),frames=[];
    const draw=S.draw;
    S.draw=function(c,f,x,y,face,scale,pose){
      const ok=draw.call(this,c,f,x,y,face,scale,pose);
      if(pose.entityKey?.startsWith('rituel-'))frames.push([s.frame,f.uid,face,S.actionName(pose,S.getEntry(f.uid,f)),ok]);
      return ok;
    };
    window.inspectRitual=()=>frames.splice(0);
    window.tickRitual=n=>{for(let i=0;i<n;i++)V.advance(1000/60);V.draw()};
    window.frozenRitual=()=>JSON.stringify([s.frame,s.round,s.timer,s.phase,s.phaseT,s.a.life,s.b.life,s.a.x,s.b.x,s.a.y,s.b.y,s.metrics,s.events]);
    window.tickRitual(0);window.tickRitual(38);
    const before=window.frozenRitual();V.pause(true);window.tickRitual(12);V.pause(false);
    return {phase:s.phase,rounds:s.rounds,frozen:window.frozenRitual()===before,frames:window.inspectRitual()};
  });
  assert.equal(opening.phase,'intro');assert.equal(opening.rounds,1);assert(opening.frozen);
  assert(opening.frames.every(row=>row[4])&&opening.frames.length===6);
  assert.deepEqual(opening.frames.slice(0,2).map(row=>row[2]),[1,-1]);
  assert.deepEqual(opening.frames.slice(0,2).map(row=>row[3]),['walk','walk']);
  assert.deepEqual(opening.frames.slice(2,4).map(row=>row[3]),['guard','crouch']);
  await capture('duel-intro');
  // Test fixtures shorten only the timer and health to reach both endings.
  const tie=await page.evaluate(()=>{
    const s=window.__CQC055Versus.getState();
    window.tickRitual(s.phaseT);s.timer=1;window.tickRitual(1);
    const phase=s.phase,winner=s.roundWinner;
    window.tickRitual(34);const poses=window.inspectRitual().slice(-2).map(row=>row[3]);
    const before=window.frozenRitual();window.__CQC055Versus.draw();
    return {phase,winner,poses,untouched:before===window.frozenRitual()};
  });
  assert.deepEqual(tie,{phase:'roundEnd',winner:-1,poses:['walk','guard'],untouched:true});
  await capture('duel-nul');
  const win=await page.evaluate(()=>{
    const s=window.__CQC055Versus.getState();window.tickRitual(s.phaseT);
    if(s.phase!=='intro'||s.round!==2)throw Error('Draw did not replay round');
    window.tickRitual(s.phaseT);s.timer=1;s.b.life-=1;window.tickRitual(1);window.tickRitual(65);
    return [s.roundWinner,...window.inspectRitual().slice(-2).map(row=>row[3])];
  });
  assert.deepEqual(win,[0,'idle','guard']);
  await capture('duel-temps');
  const finish=()=>page.evaluate(()=>{
    const s=window.__CQC055Versus.getState();window.tickRitual(s.phaseT);
    return {winner:s.winner,finished:s.finished,caption:document.querySelector('#resultTitle').textContent};
  });
  const out=await finish();
  assert(out.finished&&out.winner===0&&/MERYL/i.test(out.caption));
  await page.waitForSelector('#ritualResult:visible');
  await capture('duel-resultat');
  for(const [width,height] of [[320,520],[568,272],[844,390],[1280,800]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>window.__CQC055Versus.draw());
    const bounds=await page.evaluate(()=>[...document.querySelectorAll('#result button,#ritualResult')].map(el=>{
      const r=el.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom];
    }));
    assert(bounds.every(([l,r,t,b])=>l>=0&&r<=width&&t>=0&&b<=height),JSON.stringify({width,height,bounds}));
    for(const selector of ['#pauseBtn','#touch45'])assert.equal(await page.isVisible(selector),false);
    if(width===568)await capture('duel-mobile');
  }
  await enter();
  const ko=await page.evaluate(()=>{
    const s=window.__CQC055Versus.getState();window.tickRitual(s.phaseT);s.a.life=0;
    window.tickRitual(1);const initial=window.inspectRitual().at(-2)[3];
    window.tickRitual(76);return [s.roundWinner,initial,window.inspectRitual().at(-2)[3]];
  });
  assert.deepEqual(ko,[1,'hit','ko']);
  await capture('duel-ko');
  assert.equal((await finish()).winner,1);
  await capture('duel-revanche');
  await load('?original=parallaxe');
  const extra=await audit();
  console.log('Parallaxe',JSON.stringify(extra).slice(0,800));
  assert.equal(extra.total,382);assert.deepEqual(extra.issues.slice(0,5),[]);
  assert.deepEqual(errors,[]);
  assert.equal(extra.both,358);
  assert.equal(extra.machines,24);
  assert.deepEqual(extra.other,[]);
  assert.deepEqual(extra.summit.sort(),sheets);
  console.log({terrainDraws,errors});
} finally {
  await browser?.close();
  server.close();
}
