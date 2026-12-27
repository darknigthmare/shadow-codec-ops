import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const capture=process.env.CQC_CAPTURE;
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
try{
  const page=await browser.newPage({viewport:{width:1280,height:840}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&/\.png|flight-effects/.test(r.url()))errors.push(r.url());});
  await page.route('https://**',r=>r.abort());
  await page.goto(base+'index.html');
  await page.click('#tab-arsenal');
  await page.waitForSelector('[data-detail^=vb_proj_]');
  const gallery=await page.evaluate(async capture=>{
    const nodes=[...document.querySelectorAll('#catalog [data-detail^="vb_proj_"]')];
    const dialog=document.getElementById('dossierDialog');
    const atlas=document.createElement('canvas'),sw=180,sh=104;
    atlas.width=sw*12;atlas.height=sh*10+260;
    const c=atlas.getContext('2d',{willReadFrequently:true});
    c.fillStyle='#192624';c.fillRect(0,0,atlas.width,atlas.height);
    const bodies=new Set(),ids=[];
    for(const node of nodes){
      node.click();
      const id=node.dataset.detail,body=dialog.querySelector('canvas[data-flight-body]');
      if(!!body!==!!VeilbreakFlight.widths[id])throw Error('Incorrect profile '+id);
      if(body){
        if(body.dataset.flightBody!==id||!body.getAttribute('aria-label'))throw Error('Missing description '+id);
        await dialog.querySelector('img.dossier-art').decode();
        const pixels=new Uint32Array(body.getContext('2d').getImageData(0,0,body.width,body.height).data.buffer);
        if(new Set(pixels).size<32)throw Error('Empty profile '+id);
        c.drawImage(body,bodies.size*720,10);bodies.add(body.toDataURL());ids.push(id);
      }
      dialog.close();
    }
    const sample=document.createElement('canvas');sample.width=sw;sample.height=sh;
    const ctx=sample.getContext('2d',{willReadFrequently:true});
    const frames=new Set();
    function draw(id,n,view){
      ctx.clearRect(0,0,sw,sh);
      VeilbreakFlight.paint(ctx,id,n,80,62,view);
      return new Uint32Array(ctx.getImageData(0,0,sw,sh).data.buffer).some(x=>x);
    }
    for(const [index,[id,count]] of Object.entries(VeilbreakFlight.tracks).entries()){
      for(let n=0;n<count;n++){
        if(!draw(id,n,{}))throw Error('Empty effect '+id+'/'+n);
        const first=sample.toDataURL();frames.add(first);
        c.drawImage(sample,n*sw,260+index*sh);
        if(!draw(id,n,{})||first!==sample.toDataURL())throw Error('Non-deterministic '+id);
        if(draw(id,n,{reducedMotion:true})||draw(id,n,{noFlash:true}))throw Error('Accessibility '+id);
      }
    }
    return {projectiles:nodes.length,profiles:bodies.size,ids,frames:frames.size,
      atlas:capture?atlas.toDataURL('image/jpeg',.92).split(',')[1]:null};
  },!!capture);
  if(capture)await writeFile(join(capture,'vol.jpg'),Buffer.from(gallery.atlas,'base64'));
  delete gallery.atlas;
  assert.equal(gallery.projectiles,20);assert.equal(gallery.profiles,3);assert.equal(gallery.frames,84);
  await page.setViewportSize({width:390,height:844});
  for(const id of gallery.ids){
    await page.click('[data-detail="'+id+'"]');
    const profile=page.locator('canvas[data-flight-body]');
    assert.ok(await profile.isVisible());
    assert.ok(await page.locator('#dossierDialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({width:1280,height:840});
  // Observe the actual engine arguments at script registration time. Do not
  // synthesize state, force firing, or replace any renderer's return value.
  await page.addInitScript(()=>{
    window.rounds={};
    Object.defineProperty(window,'VeilbreakFlight',{configurable:true,set(api){
      Object.defineProperty(window,'VeilbreakFlight',{value:{...api,body(c,q,art,view){
        const shown=api.body(c,q,art,view);
        if(shown){
          if(!art?.image?.complete||q.delay>0||q.age<1||q.dead)throw Error('Incorrect live round');
          rounds[q.id]={id:q.def.asset_id,reduced:view.reducedMotion};
        }
        return shown;
      }}});
    }});
  });
  const commands=[
    ['vb_switchback','vb_proj_pdw_round',2],
    ['vb_boss_aerie_09','vb_proj_drone_round',2],
    ['vb_boss_bellwether_vt6','vb_proj_drone_round',3],
    ['vb_boss_custodian_k8','vb_proj_piledriver_round',1]
  ];
  for(const [fighter,id,count] of commands){
    const reduced=fighter==='vb_boss_bellwether_vt6';
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
    await page.goto(base+'battle.html?mode=training&fighterId='+fighter+'&opponentId=vb_latch');
    await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot().phase==='fight');
    await page.keyboard.press('i');
    await page.waitForFunction(n=>Object.keys(rounds).length>=n,count);
    const session=await page.evaluate(()=>({seen:Object.values(rounds),errors:VeilbreakBattle.snapshot().errors}));
    assert.deepEqual(session.errors,[]);
    assert.deepEqual(session.seen,Array.from({length:count},()=>({id,reduced})));
    console.log(fighter,count,'live rounds',reduced?'(reduced motion)':'');
  }
  assert.deepEqual(errors,[]);
  console.log(gallery,'mobile, accessibility and flight OK');
}finally{
  await browser.close();server.close();
}
