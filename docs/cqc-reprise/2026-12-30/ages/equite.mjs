/** Compare presentation-independent collisions, then play and replay a Core boss battle.
 * Run from the repository root with Node and Playwright's Chromium. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

function compareCombat(){
  const engine=window.CQCCombat048Pass8,space=CQC_PASS19_VERSUS_SPATIAL;
  const list=window.__CQC055Versus.fighters;
  const roster=new Map(list.map(f=>[f.uid,f]));
  const rows=[...CQC_AGES.rows,...(window.CQC_GENERATIONS?.rows||[])].filter(r=>r.sheet);
  const sol=roster.get('core__solid'),gekko=roster.get('completion__gekko_mgs4');
  const get=(uid,id,slot)=>CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(roster.get(uid),slot,id);
  const create=(f,other,side)=>engine.create(...(side?[other,f]:[f,other]),{skipIntro:true,mode:'local'});
  const faults=[];
  function equivalent(a,b,key){
    if(JSON.stringify(a)!==JSON.stringify(b)&&faults.length<5)faults.push({key,a,b});
  }
  function placement(actor,side,other){
    const s=create(actor,other,side),p=side?s.b:s.a,q=side?s.a:s.b;
    const start=[s.a.x,s.b.x],limits=space.actorLimits(s,p),standing=engine.box(p);
    const distance=space.bodyDistance(p,q),ceiling=space.worldCeiling(s);
    p.crouch=true;
    const crouching=engine.box(p);
    p.crouch=false;
    const melee=Object.entries(actor.combat.moves).find(([,x])=>x.kind==='melee');
    if(melee)p.attack={name:melee[0],def:melee[1],t:melee[1].startup};
    const hit=engine.hitbox(p);
    p.attack=null;
    p.y-=104;p.onGround=false;
    const jump=[engine.box(p),space.worldCeiling(s)];
    return {start,limits,standing,distance,ceiling,crouching,hit,jump,ratio:space.ratio(p)};
  }
  let comparisons=0,strikes=0;
  for(const {uid,id} of rows){
    for(const slot of [0,1]){
      const original=get(uid,'original',slot),actor=get(uid,id,slot);
      equivalent(actor.costume,id,uid+' / tenue');
      for(const other of [sol,gekko]){
        equivalent(placement(actor,slot,other),placement(original,slot,other),
          [uid,id,slot,other.uid].join(' / '));
        ++comparisons;
      }
    }
  }
  function strike(f,slot,gap){
    const s=create(f,sol,slot),p=slot?s.b:s.a,q=slot?s.a:s.b;
    s.a.x=640-gap/2;s.b.x=640+gap/2;
    if(!engine.start(s,p,'light'))throw Error('Frappe indisponible '+f.uid);
    for(let i=0;i<20;i++)engine.step(s,[engine.empty(),engine.empty()]);
    return [10000-q.life,p.x,q.x];
  }
  const khamsin='core__khamsin';
  const damage=[];
  for(const {uid,id} of rows.filter(r=>[khamsin,'roster50__sunny_mgs4','core__raven'].includes(r.uid))){
    for(const slot of [0,1]){
      const original=get(uid,'original',slot),actor=get(uid,id,slot);
      for(let gap=100;gap<=280;gap+=10){
        const result=strike(actor,slot,gap);
        equivalent(result,strike(original,slot,gap),[uid,id,slot,gap].join(' / '));
        if(uid===khamsin&&gap===160)damage.push(result[0]);
        ++strikes;
      }
    }
  }
  const reserves=[khamsin,'roster50__sunny_mgr'];
  const leads=[sol,roster.get('core__meryl_mgs1')];
  const teams=leads.map((f,i)=>[f.uid,reserves[i]]);
  const relay=[];
  for(const reserveCostumes of [['original','original'],['oc-young','oc-adult']]){
    const members=CQC_P74_TEAM_UI.resolve(list,leads,teams,{reserveCostumes});
    const s=engine.create(...leads,{skipIntro:true,mode:'local',teams:members});
    const view=()=>{const v=space.camera(s,1);return [v.cam,v.zoom,v.toX(400),v.toY(200)]};
    const before=view();
    if(!s.spatialArena?.extended)throw Error('Arène trop étroite pour la réserve');
    for(let i=0;i<32;++i){
      engine.step(s,[0,1].map(()=>({...engine.empty(),teamAction:i===0?'tag':null})));
      equivalent(view(),before,'Cadre du relais '+i);
    }
    const actors=[s.a,s.b].map(o=>[o.f.uid,o.f.costume||'original']);
    equivalent(actors,reserves.map((uid,i)=>[uid,reserveCostumes[i]]),'Relève');
    engine.reset(s,{keepWins:true});
    equivalent(s.teams.map(t=>t.members[1].f.costume||'original'),reserveCostumes,'Manche suivante');
    equivalent(view(),before,'Cadre de la manche suivante');
    relay.push({reserveCostumes,zoom:before[1]});
  }
  return {outfits:rows.length,comparisons,strikes,damage,relay,faults};
}

async function core(page,root){
  // Core seeds new fights from wall time. Freeze this page's date only.
  // Elapsed performance time and the input/replay clocks remain live.
  await page.clock.setFixedTime(new Date('2026-12-30T00:00:00.000Z'));
  await page.addInitScript(()=>{window.__CQC_TEST__=true;});
  page.on('dialog',d=>d.accept());
  await page.goto(root+'core-v032.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CQC?.testing&&window.CQC_AGES&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const menu=await page.evaluate(()=>{
    const select=(id,k)=>{
      const node=document.getElementById(id);
      node.value=k;node.dispatchEvent(new Event('change'));
    };
    const mode=k=>document.querySelector('[data-mode="'+k+'"]').click();
    const choose=(slot,key,id)=>{
      if(!CQC_COSTUMES_PASS17.select(slot,'core__'+key,id))throw Error(key);
    };
    mode('local');
    choose(0,'snake_gb','oc-young');choose(1,'raven','oc-young');
    document.querySelector('[data-player="snake_gb"]').click();
    select('opponent','raven');
    const outfit=()=>CQC.match.fighters.map(f=>f.costume||'original');
    const duel=outfit(),routes=[];
    for(const k of ['arcade','survival','chronicle']){
      mode(k);
      if(k==='chronicle')select('chapter','ganderFinal');
      CQC.start();
      routes.push([CQC.match.options.mode,outfit()[0]]);
      CQC.menu();
    }
    mode('boss');
    const bosses=[];
    for(const el of document.getElementById('boss-select').options){
      select('boss-select',el.value);
      const m=CQC.match,id=m.fighters[0].id;
      if(outfit()[0]!==CQC_COSTUMES_PASS17.chosen(0,'core__'+id)||
         outfit()[1]!=='original'||(m.options.costumes&&m.options.costumes[1]!=='original'))throw Error(el.value);
      bosses.push(el.value);
    }
    select('boss-select','gander');
    CQC.start();
    return {duel,routes,bosses};
  });
  assert.deepEqual(menu.duel,['oc-young','oc-young']);
  assert.deepEqual(menu.routes,['arcade','survival','chronicle'].map(k=>[k,'oc-young']));
  assert.ok(menu.bosses.length>=16);
  const waitActive=()=>page.waitForFunction(()=>CQC.playing&&CQC.match?.phase!=='finished');
  await waitActive();
  const battle=await page.evaluate(()=>{
    const actors=CQC.match.fighters.map(f=>[f.id,f.costume||'original']);
    const outcome=CQC.testing.advance(30000);
    return {actors,outcome,rec:JSON.parse(JSON.stringify(CQC.replay))};
  });
  assert.equal(battle.outcome.phase,'finished');
  assert.deepEqual(battle.actors,[['snake_gb','oc-young'],['gander','original']]);
  assert.deepEqual(battle.rec.options.costumes,['oc-young','original']);
  await page.evaluate(r=>{
    CQC.menu();
    CQC_COSTUMES_PASS17.select(0,'core__snake_gb','original');
    CQC.watchReplay(r);
  },battle.rec);
  await waitActive();
  const replay=await page.evaluate(()=>{
    const actors=CQC.match.fighters.map(f=>[f.id,f.costume||'original']);
    const outcome=CQC.testing.advance(30000);
    return {actors,outcome,verified:CQC.replayVerified};
  });
  assert.deepEqual(replay.actors,battle.actors);
  assert.deepEqual(replay.outcome,battle.outcome);
  assert.ok(replay.verified);
  // Replay exactly the same controls and seed in three more costumes.
  // Work on clones. The captured recording retains its own original choice.
  const variations=[];
  for(const id of ['original','oc-child','oc-elder']){
    await page.evaluate(({record,id})=>{
      CQC.menu();
      const clip=structuredClone(record);
      clip.options.costumes[0]=id;
      CQC.watchReplay(clip);
    },{record:battle.rec,id});
    await waitActive();
    const snapshot=await page.evaluate(()=>{
      const actors=CQC.match.fighters.map(f=>[f.id,f.costume||'original']);
      const outcome=CQC.testing.advance(30000);
      return {actors,outcome,verified:CQC.replayVerified};
    });
    assert.deepEqual(snapshot.actors,[['snake_gb',id],['gander','original']]);
    assert.deepEqual(snapshot.outcome,battle.outcome);
    assert.ok(snapshot.verified);
    variations.push(snapshot);
  }
  assert.equal(battle.rec.options.costumes[0],'oc-young');
  return {...menu,seed:battle.rec.options.seed,replay,variations};
}

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port+'/modules/';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH,
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  page.setDefaultTimeout(130000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,route=>route.abort());
  await page.goto(root+'unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const heights=await page.evaluate(()=>{
    const scale=CQC_PASS19_WORLD_SCALE;
    return [...CQC_AGES.rows,...CQC_GENERATIONS.rows].filter(r=>r.sheet).map(row=>{
      const {uid,id:costume,heightCm:taille}=row;
      const base=scale.height(uid),active=scale.height({uid,costume});
      return {uid,costume,taille,origine:base.metres*100,visuel:active.metres*100,
        collisionOrigine:scale.simulationRatio(uid),collision:scale.simulationRatio({uid,costume}),
        source:active.evidence};
    });
  });
  const locale=new Intl.Collator('en');
  heights.sort((a,b)=>locale.compare(a.uid,b.uid)||locale.compare(a.costume,b.costume));
  for(const entry of heights){
    assert.equal(entry.collisionOrigine,entry.collision,entry.uid+' '+entry.costume);
    assert.ok([entry.origine,entry.taille,entry.visuel,entry.collision].every(n=>Number.isFinite(n)&&n>0));
  }
  const combat=await page.evaluate(compareCombat);
  assert.equal(heights.length,combat.outfits);
  assert.ok(combat.outfits>=228);
  assert.deepEqual(combat.faults,[]);
  assert.ok(combat.damage.length>=2&&combat.damage.every(n=>n>0));
  const result={combat,core:await core(page,root),errors};
  assert.deepEqual(errors,[]);
  if(process.argv.includes('--write')){
    const lines=heights.map(entry=>JSON.stringify(entry));
    await writeFile(new URL('gabarits.json',import.meta.url),'[\n  '+lines.join(',\n  ')+'\n]\n');
    await writeFile(new URL('equite.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
  }
  console.log(combat.comparisons,'placements',combat.strikes,'frappes',result.core.replay);
}finally{
  await browser.close();server.closeAllConnections();server.close();
}
