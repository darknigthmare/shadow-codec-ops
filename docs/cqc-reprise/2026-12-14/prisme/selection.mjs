// Exercise the real Versus menu with already decoded sheets. The companion
// rituels/selection.mjs test covers delayed decoding and the mobile strip.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const original=[['core__meryl_mgs1'],['core__olga_ninja']];
const prisme=[['roster50__granin_mgs3','oc-cyborg-archive'],['roster50__doktor_mgr','oc-furry-archive']];
const alternate=[['roster50__granin_mgs3','oc-survive-archive'],['roster50__doktor_mgr','zombie-archive']];
const machines=[['pass19__hammerhead_mgr'],['completion__gekko_mgs4']];
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const aircraft=await page.evaluate(()=>Object.fromEntries(__CQC055Versus.fighters
    .filter(f=>['pass19__slider_mgr','pass19__hammerhead_mgr'].includes(f.uid))
    .map(f=>[f.uid,[f.combat.role,f.combat.resource.label]])));
  assert.deepEqual(aircraft,{
    pass19__slider_mgr:['Aile volante de reconnaissance','ÉNERGIE'],
    pass19__hammerhead_mgr:['Appareil à décollage vertical','CHALEUR DES TURBINES']
  });
  const warm=pair=>page.evaluate(async pair=>{
    for(const [i,[uid,costume='original']] of pair.entries()){
      const face=i?-1:1,f={...__CQC055Versus.fighters.find(f=>f.uid===uid),costume};
      const machine=CQC_PASS18_MACHINES.hasComposite(f);
      const ready=machine?await CQC_PASS18_MACHINES.whenReadyComposite(f,{face}):
        await CQC_COMBAT_SPRITES.whenReady(uid,{costume,face});
      if(!ready||!(machine?CQC_RITUELS_MATCH.machinePose(f,face,'selection',0):CQC_RITUELS_MATCH.eligible(f,face)))
        throw Error('Apparence '+uid+' '+costume);
    }
  },pair);
  const select=pair=>page.evaluate(pair=>{
    for(const [side,[uid,id='original']] of pair.entries()){
      if(!CQC_COSTUMES_PASS17.select(side,uid,id))throw Error('Tenue '+id);
    }
    __CQC055Versus.select(pair[0][0],pair[1][0]);
  },pair);
  const checkRest=async pair=>{
    assert.deepEqual(await page.evaluate(()=>{
      if(document.querySelector('.cqc-transition,.cqc-selection-cue'))throw Error('Calque résiduel');
      return [1,2].map(i=>{
        const canvas=document.getElementById('p'+i+'Portrait');
        if(canvas.dataset.artState!=='ready'||canvas.getAttribute('role')!=='img'||
            !canvas.getAttribute('aria-label')||getComputedStyle(canvas).visibility!=='visible'||
            getComputedStyle(canvas).opacity!=='1')throw Error('Retour au repos J'+i);
        const {uid,id,face,floor,axis,height}=window.lastPortrait[i];
        if(face!==(i===1?1:-1)||Math.abs(floor-canvas.height*.944)>1||
          Math.abs(axis-canvas.width*.5)>canvas.width*.15||!(height>0&&height<canvas.height))
          throw Error('Géométrie '+JSON.stringify(window.lastPortrait[i]));
        return [uid,id];
      });
    }),pair.map(([uid,id='original'])=>[uid,id]));
  };
  await warm(original);await select(original);
  await page.waitForFunction(()=>[1,2].every(i=>document.getElementById('p'+i+'Portrait').dataset.artState==='ready'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  // A controlled clock keeps duration checks independent of CI scheduling.
  await page.clock.install({time:new Date('2026-12-15T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-15T12:00:02Z'));
  const advance=ms=>page.clock.runFor(ms);
  await page.evaluate(()=>{
    const host=document.getElementById('selectScreen');
    const records=new WeakMap(),painted=new WeakMap();
    window.layers=[];window.lastPortrait={};
    const observer=new MutationObserver(changes=>{
      for(const change of changes){
        for(const n of change.addedNodes){
          if(!n.classList?.contains('cqc-transition'))continue;
          const {player,uid,duration}=n.dataset;
          const item={side:Number(player),uid,duration:Number(duration),depart:n.classList.contains('cqc-depart'),
            accessible:n.getAttribute('aria-hidden')==='true'&&!n.id&&!n.hasAttribute('aria-label')&&n.tabIndex<0,
            start:performance.now()};
          records.set(n,item);layers.push(item);
        }
        for(const n of change.removedNodes){
          const item=records.get(n);
          if(item)Object.assign(item,painted.get(n),{end:performance.now()});
        }
      }
    });
    observer.observe(host,{subtree:true,childList:true});
    // Observe the draw calls without changing the chosen entry or its clock.
    const sprites=CQC_COMBAT_SPRITES,machines=CQC_PASS18_MACHINES;
    function observe(c,face,pose){
      if(!c.canvas.classList.contains('cqc-transition'))return;
      if(!painted.has(c.canvas))painted.set(c.canvas,{first:performance.now(),face});
      const record=painted.get(c.canvas),matrix=c.getTransform();
      if(Math.abs(matrix.e)>1||Math.abs(matrix.f)>1)record.moves=true;
      record.final=[matrix.e,matrix.f,pose.action==='idle'];
    }
    const paint=sprites.drawFitted,portrait=machines.drawFitted;
    sprites.drawFitted=function(c,f,box,face){
      const result=paint.apply(this,arguments);
      if(result)observe(c,face,arguments[4]);
      if(result&&/^p[12]Portrait$/.test(c.canvas.id)){
        const {floor,bodyX,standingHeight}=sprites.previewGeometry(f,box,face);
        lastPortrait[c.canvas.id[1]]={uid:f.uid,id:f.costume||'original',face,floor,axis:bodyX,height:standingHeight};
      }
      return result;
    };
    machines.drawFitted=function(c,f,box,face){
      const result=portrait.apply(this,arguments);
      if(result)observe(c,face,arguments[4]);
      if(result&&/^p[12]Portrait$/.test(c.canvas.id)){
        lastPortrait[c.canvas.id[1]]={uid:f.uid,id:f.costume||'original',face,
          floor:box.y+box.height,axis:box.x+box.width*.5,height:box.height};
      }
      return result;
    };
  });
  async function cycle(from,to,costume=false){
    await warm(to);
    await page.evaluate(()=>{window.layers=[];});
    await select(to);
    await advance(750);
    const active=await page.evaluate(()=>[...document.querySelectorAll('.cqc-entree')].map(n=>{
      const main=document.getElementById('p'+n.dataset.player+'Portrait');
      const aligned=n.width===main.width&&n.height===main.height&&n.clientWidth===main.clientWidth&&
        n.clientHeight===main.clientHeight&&getComputedStyle(n).pointerEvents==='none'&&
        getComputedStyle(main).visibility==='hidden';
      return [Number(n.dataset.player),n.dataset.uid,aligned];
    }));
    assert.deepEqual(active.sort(),to.map(([uid],i)=>[i+1,uid,true]));
    await advance(2250);
    const records=await page.evaluate(()=>window.layers);
    assert.equal(records.length,4,JSON.stringify(records));
    const times=[];
    for(const [i,[uid]] of to.entries()){
      const side=records.filter(r=>r.side===i+1);
      assert.equal(side.length,2);
      const [out,enter]=side;
      assert.equal(out.uid,from[i][0]);assert.equal(enter.uid,uid);
      assert.ok(out.depart&&!enter.depart&&out.accessible&&enter.accessible);
      assert.ok(out.duration>0&&enter.duration>0&&out.end>out.start);
      if(!costume){
        assert.ok(out.duration>=650&&out.duration<=850,JSON.stringify(out));
        assert.ok(enter.duration>=1450&&enter.duration<=1950,JSON.stringify(enter));
      }
      assert.ok(Math.abs(out.end-out.start-out.duration)<35,JSON.stringify(out));
      assert.ok(Math.abs(enter.first-out.start-out.duration*.3)<35&&enter.first<out.end,JSON.stringify(side));
      assert.ok(Math.abs(enter.end-enter.first-enter.duration)<35,JSON.stringify(enter));
      for(const layer of side){
        assert.equal(layer.face,i?-1:1);
        assert.ok(layer.moves,JSON.stringify(layer));
      }
      assert.ok(enter.final[2]&&Math.hypot(enter.final[0],enter.final[1])<.25,JSON.stringify(enter));
      assert.ok(enter.end-out.start<=2960,JSON.stringify(side));
      times.push(enter.end-out.start);
    }
    await checkRest(to);
    return times;
  }
  const actors=await cycle(original,prisme);
  const costumes=await cycle(prisme,alternate,true);
  assert.ok(costumes.every((t,i)=>t<actors[i]));
  const rigs=await cycle(alternate,machines);
  await cycle(machines,original);
  await page.evaluate(()=>{window.layers=[];});
  await select(original);await advance(100);
  assert.deepEqual(await page.evaluate(()=>window.layers),[]);
  // Rapid replacement during both withdrawal and entry, then resize in flight.
  await warm(prisme);await select(prisme);await advance(200);
  await select(original);await advance(1010);await select(prisme);await advance(950);
  await page.setViewportSize({width:1110,height:790});
  await advance(96);
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.cqc-transition')].every(n=>{
    const canvas=document.getElementById('p'+n.dataset.player+'Portrait');
    return n.width===canvas.width&&n.height===canvas.height;
  })));
  await advance(2400);await checkRest(prisme);
  await select(original);await advance(1120);
  await page.evaluate(()=>document.querySelector('.portraitZoom[aria-controls="p1Portrait"]').click());
  await advance(96);
  assert.equal(await page.locator('.cqc-transition[data-player="1"]').count(),0);
  assert.equal(await page.locator('.cqc-entree[data-player="2"]').count(),1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await advance(96);await checkRest(original);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await select(prisme);await advance(160);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await advance(3100);await checkRest(prisme);
  assert.deepEqual(errors,[]);
  console.log('Sélection · durée des deux côtés en ms', {actors,costumes,rigs});
}finally{
  await browser?.close();
  server.close();
}
