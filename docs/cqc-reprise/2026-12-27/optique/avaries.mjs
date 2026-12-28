/* Same combat inputs with and without drawing, plus a real recorded replay.
 * Duels use real inputs. The optional plates fixture checks isolated contacts. */
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
async function tab(width,height){
  const page=await browser.newPage({viewport:{width,height}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  return page;
}

async function versus(){
  const page=await tab(1280,800);
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:80000});
  const result=await page.evaluate(async()=>{
    const game=__CQC055Versus,sys=CQC_MACHINES_DEGATS;
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}));
    const config={p1:'oc__parallaxe',p2:'archive__dwalker',stage:game.stages[0].name,mode:'local',
      rounds:1,seconds:60,seed:459,finishers:'off',machineDamage:true};
    if(!await game.startExternal(config))throw Error('Missing local duel');
    function play(record){
      const s=game.getState();
      let brokenFrame,pauseLabel,sample;
      for(let i=0;i<4200&&!s.finished;i++){
        if(record){
          const close=Math.abs(s.b.x-s.a.x)<95;
          key('ArrowRight',!close);
          if(close){key('KeyK',true);key('KeyK',false);}
        }
        game.advance(1000/60);
        if(!brokenFrame&&sys.condition(s.b)?.weapon.broken){
          brokenFrame=s.frame;
          game.pause(true);
          pauseLabel=document.querySelector('#pause43 .pass17-pause-center > p')?.textContent;
          game.pause(false);
        }
        if(record&&brokenFrame&&s.frame===brokenFrame+7){
          let draws=0;
          window.CQC_MACHINES_DEGATS={...sys,draw(ctx,a){
            if(a.actor===s.b)draws++;
            return sys.draw(ctx,a);
          }};
          const state=JSON.stringify([s.frame,s.seed,s.a.life,s.b.life,sys.condition(s.b)]);
          try{game.draw();}
          finally{window.CQC_MACHINES_DEGATS=sys;}
          sample=draws>0&&state===JSON.stringify([s.frame,s.seed,s.a.life,s.b.life,sys.condition(s.b)]);
        }
      }
      return {outcome:[s.finished,s.winner,s.frame,s.a.life,s.b.life,s.seed,s.metrics,brokenFrame],
        enabled:!!s.options.machineDamage,version:s.options.machineDamageVersion,pauseLabel,sample};
    }
    const match=play(true),rep=game.getLastReplay();
    if(!rep)throw Error('No recorded replay '+JSON.stringify(match));
    const saved=JSON.stringify(rep);
    game.abort();
    if(!await game.startReplay(rep))throw Error('Replay unavailable');
    const replay=play(false);
    game.abort();
    const legacy=JSON.parse(saved);
    delete legacy.meta.machineDamageVersion;
    if(!await game.startReplay(legacy))throw Error('First-generation fault replay unavailable');
    const uniform=play(false);
    game.abort();
    delete legacy.meta.machineDamage;
    if(!await game.startReplay(legacy))throw Error('Old replay unavailable');
    const previous=play(false);
    return {match,replay,uniform,previous,version:rep.meta.machineDamageVersion,stored:rep.meta.machineDamage,unchanged:saved===JSON.stringify(rep)};
  });
  console.log('Versus',JSON.stringify(result));
  assert.ok(result.stored&&result.match.enabled&&result.replay.enabled&&result.unchanged);
  assert.ok(result.match.outcome[0]&&result.match.outcome[6].machineWeaponLost===1);
  assert.ok(result.match.sample);
  assert.equal(result.version,2);
  assert.equal(result.match.version,2);
  assert.equal(result.replay.version,2);
  assert.equal(result.uniform.version,1);
  assert.equal(result.previous.version,undefined);
  assert.match(result.match.pauseLabel,/Tourelle Amorce \+9 images/);
  assert.match(result.uniform.pauseLabel,/Armement Tirs et spéciaux −30 %/);
  assert.deepEqual(result.replay.outcome,result.match.outcome);
  assert.equal(result.previous.enabled,false);
  assert.equal(result.previous.outcome[6].machineWeaponLost,undefined);
  if(process.argv.includes('--roster')){
    // Separate render fixtures. Feed three damage receipts to each eligible
    // actor and observe the actual panel images emitted by the shared renderer.
    const rows=await page.evaluate(async()=>{
      const game=__CQC055Versus,sys=CQC_MACHINES_DEGATS;
      game.abort();
      const machines=game.fighters.filter(f=>CQC_PASS18_MACHINES.physical(f,1)||
        f.visual?.kind==='machine'||f.combat?.passive?.machine);
      const samples=[];
      for(let i=0;i<machines.length;i+=2){
        const p1=machines[i].uid,p2=machines[(i+1)%machines.length].uid;
        if(!await game.startExternal({p1,p2,stage:game.stages[0].name,mode:'local',machineDamage:true}))
          throw Error('Machine fixture failed '+p1+' / '+p2);
        game.pause(true);
        const s=game.getState();
        s.phase='fight';s.phaseT=0;s.frame=310;
        const effects={};
        const space=CQC_PASS19_VERSUS_SPATIAL;
        for(const actor of [s.a,s.b]){
          const moves=actor.f.combat.moves;
          const previous=JSON.stringify(moves);
          const base=space.contactScale(actor,{}),pace=space.movementScale(actor);
          space.recordDamage(s,actor,{slot:'heavy'},3000);
          sys.prepare(s);
          const damaged=actor.f.combat.moves;
          const changed=Object.keys(moves).filter(k=>JSON.stringify(moves[k])!==JSON.stringify(damaged[k]));
          space.recordDamage(s,actor,{slot:'low'},3000);
          space.recordDamage(s,actor,{slot:'light'},3000);
          sys.prepare(s);
          const parts=sys.condition(actor);
          effects[actor.f.uid]={
            changed,isolated:JSON.stringify(moves)===previous&&moves.light===actor.f.combat.moves.light,
            custom:parts.weapon.name!=='Armement'&&parts.drive.name!=='Propulsion'&&parts.core.name!=='Noyau',
            slowed:space.movementScale(actor)<pace,exposed:space.contactScale(actor,{})>base
          };
        }
        window.CQC_MACHINES_DEGATS={...sys,draw(ctx,a){
          const original=ctx.drawImage;
          let count=0;
          const centers=new Set();
          ctx.drawImage=function(...args){
            count++;
            const m=this.getTransform();
            centers.add(Math.round(m.e)+','+Math.round(m.f));
            return original.apply(this,args);
          };
          try{sys.draw(ctx,a);}finally{ctx.drawImage=original;}
          const pieces=Object.values(sys.condition(a.actor)||{});
          samples.push({uid:a.actor.f.uid,fragments:count,distinct:centers.size,...effects[a.actor.f.uid],lost:pieces.filter(v=>v.broken).length});
        }};
        try{game.draw();}finally{window.CQC_MACHINES_DEGATS=sys;game.abort();}
      }
      return {registered:machines.length,samples};
    });
    const unique=new Set(rows.samples.map(r=>r.uid));
    assert.ok(unique.size>=33);
    assert.equal(unique.size,rows.registered);
    for(const row of rows.samples)
      assert.ok(row.fragments===3&&row.distinct===3&&row.lost===3&&row.changed.length&&row.isolated&&
        row.custom&&row.slowed&&row.exposed,JSON.stringify(row));
    console.log('Versus plates',unique.size,'eligible fighters across',rows.samples.length/2,'matches');
  }
  await page.close();
}

async function veilbreak(){
  const page=await tab(844,390);
  await page.addInitScript(()=>{
    if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
    const raf=requestAnimationFrame.bind(window);
    const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}));
    let stamp=0;
    window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(now=>{
      const s=window.VeilbreakBattle?.snapshot();
      if(!s?.config||s.paused||s.finished)return fn(now);
      if(s.phase==='fight'){
        const [a,b]=s.actors;
        const close=b.x-a.x-b.box.w/2<43;
        key('KeyD',!close);
        if(close){key('KeyK',true);key('KeyK',false);}
      }
      stamp=Math.max(now,stamp)+134;fn(stamp);
      if(s.actors[1].systems?.weapon.broken||s.frame>1700)document.getElementById('pauseButton').click();
    });
  });
  await page.goto(base+'originals/veilbreak/index.html');
  await page.selectOption('#fighterSelect','vb_blind_ledger');
  await page.click('#versusMode');
  assert.equal(await page.locator('#damageContract').isVisible(),false);
  await page.selectOption('#controlSelect','local');
  await page.selectOption('#opponentSelect','vb_boss_drydock_goliath');
  await page.selectOption('#stageSelect','vb_stage_salvage_basin');
  const box=page.locator('#machineDamage');
  assert.equal(await box.isChecked(),false);
  await box.check();
  assert.ok(await page.locator('#setupDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.click('#launchFree');
  const battle=await (await page.locator('#battleFrame').elementHandle()).contentFrame();
  await battle.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.paused&&VeilbreakBattle.snapshot().frame>100,null,{timeout:240000});
  const result=await battle.evaluate(()=>{
    const s=VeilbreakBattle.snapshot();
    return {profile:CQC_OPTIQUE_OPTIONS.profile(),enabled:s.config.machineDamage,
      systems:s.actors[1].systems,metrics:s.metrics,errors:s.errors};
  });
  console.log('Veilbreak',JSON.stringify(result));
  assert.ok(result.enabled&&result.systems.weapon.broken);
  assert.equal(result.profile,'classic');
  assert.equal(result.systems.drive.integrity,100);
  assert.equal(result.systems.core.integrity,100);
  assert.equal(result.metrics.machineWeaponLost,1);
  assert.deepEqual(result.errors,[]);
  assert.ok(await battle.locator('#dialogMessage').isVisible());
  assert.match(await battle.locator('#dialogMessage').innerText(),/Détonateur HS/);
  if(process.argv.includes('--plates'))await plates(battle);
  await page.close();
}

// This additional, isolated socket check uses scripted contacts on a fresh
// actor, never the active duel. Both orientations of the admitted idle art
// must expose three distinct areas and eject three source-image fragments.
async function plates(battle){
  const summary=await battle.evaluate(async()=>{
    const roster=await fetch('../../data/veilbreak-content.json').then(r=>r.json());
    const all=[...roster.enemies,...roster.bosses].filter(f=>f.visual.kind==='machine');
    const canvas=document.createElement('canvas'),source=document.createElement('canvas');
    canvas.width=1280;canvas.height=720;
    const c=canvas.getContext('2d',{willReadFrequently:true}),read=source.getContext('2d',{willReadFrequently:true});
    const rows=[];
    for(const f of all){
      const image=new Image();
      image.src='../../'+f.sprite;
      await image.decode();
      const w=source.width=image.width,h=source.height=image.height;
      read.drawImage(image,0,0);
      const data=read.getImageData(0,0,w,h).data;
      let l=w,t=h,r=0,b=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(data[(y*w+x)*4+3]<=24)continue;
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
      }
      const bounds={w:r-l+1,h:b-t+1};
      for(const face of [-1,1]){
        const s=CQCCombat048Pass8.create(roster.fighters[0],f,{machineDamage:true,skipIntro:true,
          veilbreakBounds:{['1:'+f.id]:bounds}});
        const p=s.b,shape=VeilbreakSpace.shape(p),z=shape.zoom;
        const width=shape.w*z,height=shape.h*z,origin=640,feet=568-shape.lift*z;
        p.face=face;p.x=origin/z;
        const view={toX:x=>x*z,toY:y=>568+(y-568)*z,zoom:z};
        const info={state:s,view,actor:p,fighter:p.f,machine:true,face,pivot:shape.pivot,
          x:origin,y:feet,width,height};
        const drawBody=()=>{
          c.clearRect(0,0,1280,720);
          c.save();c.translate(origin,feet);c.scale(face,1);
          c.drawImage(image,l,t,bounds.w,bounds.h,-shape.pivot*width,-height,width,height);
          c.restore();
        };
        drawBody();
        const point=[];
        const move=c.translate,draw=c.drawImage;
        let fragments=0;
        const box=[Math.floor(origin-width),Math.floor(feet-height),Math.ceil(2*width),Math.ceil(height)];
        const pixels=()=>c.getImageData(...box).data;
        const before=pixels();
        const slots=['heavy','low','light'],limits=[2400,2200,2600],layers=[];
        const armor=CQC_OPTIQUE_BLINDAGE;
        let previous=0;
        for(const wear of [.08,.21,.38,.53,.73,.89,1]){
          s.frame+=3;
          for(let index=0;index<slots.length;index++){
            const amount=Math.round(limits[index]*(wear-previous));
            CQC_PASS19_VERSUS_SPATIAL.recordDamage(s,p,{slot:slots[index],tag:'blade'},amount);
            p.life-=amount;
          }
          previous=wear;
          drawBody();
          const still={...info,view:{...view,reducedMotion:true}};
          CQC_MACHINES_DEGATS.draw(c,still);
          if(armor.paint(c,still,{damage:true}))throw Error('moving particles under reduced motion');
          const areas=armor.status(p);
          if(areas.length!==3||!areas.every(z=>z.level===layers.length+1))
            throw Error(f.id+' missing mount at '+wear+' '+JSON.stringify(areas));
          const current=pixels();
          let delta=0;
          for(let j=0;j<before.length;j+=4){
            if(current[j+3]!==before[j+3])throw Error('Alpha changed on '+f.id);
            if(current[j]!==before[j]||current[j+1]!==before[j+1]||current[j+2]!==before[j+2])delta++;
          }
          if(!delta)throw Error('Invisible pressure on '+f.id);
          layers.push(delta);
        }
        drawBody();
        c.translate=function(x,y){point.push([x,y]);return move.call(this,x,y);};
        try{CQC_MACHINES_DEGATS.draw(c,{...info,view:{...view,reducedMotion:true}});}
        finally{c.translate=move;}
        const after=pixels();
        let delta=0;
        for(let i=0;i<before.length;i+=4){
          if(before[i+3]!==after[i+3])throw Error(f.id+' alpha changed');
          if(before[i]!==after[i]||before[i+1]!==after[i+1]||before[i+2]!==after[i+2])delta++;
        }
        drawBody();
        c.drawImage=function(...args){fragments++;return draw.apply(this,args);};
        try{CQC_MACHINES_DEGATS.draw(c,info);}finally{c.drawImage=draw;}
        const unique=new Set(point.map(([x,y])=>Math.round(x)+','+Math.round(y)));
        rows.push({id:f.id,face,distinct:unique.size,fragments,delta,layers});
      }
    }
    return rows;
  });
  assert.equal(summary.length,38);
  for(const row of summary)assert.ok(row.delta>0&&row.distinct===3&&row.fragments===3&&row.layers.length===7,JSON.stringify(row));
  console.log('Veilbreak plate sockets',summary.length,'poses,',summary.length*3,'fragments,',summary.length*3*7,'material checks');
}


try{
  if(!process.argv.includes('--vb'))await versus();
  if(!process.argv.includes('--vs'))await veilbreak();
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  server.close();
}
