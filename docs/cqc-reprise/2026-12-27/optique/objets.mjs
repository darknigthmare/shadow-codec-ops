import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const capture=process.env.CQC_CAPTURE;
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
try{
  const page=await browser.newPage({viewport:{width:1280,height:840},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&/\.png|prop-states/.test(r.url()))errors.push(r.url());});
  await page.route('https://**',r=>r.abort());
  await page.goto(base+'index.html');
  await page.click('#tab-arsenal');
  await page.waitForSelector('[data-detail^=vb_prop_]');
  const gallery=await page.evaluate(async capture=>{
    const nodes=[...document.querySelectorAll('#catalog [data-detail^="vb_prop_"]')];
    const dialog=document.getElementById('dossierDialog');
    const atlas=document.createElement('canvas'),sw=158,sh=128;
    atlas.width=sw*8;atlas.height=sh*10;
    const c=atlas.getContext('2d',{willReadFrequently:true});
    c.fillStyle='#192624';c.fillRect(0,0,atlas.width,atlas.height);
    let count=0,minDifference=Infinity;
    for(const [index,node] of nodes.entries()){
      node.click();
      const until=performance.now()+8000;
      while(!dialog.querySelector('canvas[data-pose]')){
        if(performance.now()>until)throw Error('Missing canvas '+node.dataset.detail);
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
      const buttons=[...dialog.querySelectorAll('[data-prop-state]')],prior=[];
      for(const [i,button] of buttons.entries()){
        button.click();
        const canvas=dialog.querySelector('canvas[data-pose]');
        if(canvas.dataset.pose!==button.dataset.propState||button.ariaPressed!=='true')throw Error('Selection '+node.dataset.detail);
        const x=(4*(index%2)+i)*sw,y=Math.floor(index/2)*sh;
        c.drawImage(canvas,x,y,sw,sh);
        const pixels=new Uint32Array(c.getImageData(x,y,sw,sh).data.buffer);
        const delta=other=>pixels.reduce((n,value,i)=>n+(value!==other[i]),0);
        if(new Set(pixels).size<40)throw Error('Empty pose '+button.dataset.propState);
        for(const other of prior)minDifference=Math.min(minDifference,delta(other));
        prior.push(pixels);count++;
      }
      dialog.close();
    }
    return {props:nodes.length,count,minDifference,atlas:capture?atlas.toDataURL('image/jpeg',.92).split(',')[1]:null};
  },!!capture);
  if(capture)await writeFile(join(capture,'objets.jpg'),Buffer.from(gallery.atlas,'base64'));
  delete gallery.atlas;
  assert.equal(gallery.props,20);assert.equal(gallery.count,61);assert.ok(gallery.minDifference>20);
  await page.setViewportSize({width:390,height:844});
  await page.click('[data-detail="vb_prop_rotor_hub"]');
  const rotor=page.locator('[data-prop-state="vb_prop_rotor_hub_rotation"]');
  await rotor.click();
  const sample=()=>page.locator('#dossierContent canvas').evaluate(c=>c.toDataURL());
  const first=await sample();await page.waitForTimeout(140);assert.equal(await sample(),first);
  assert.ok(await page.locator('#dossierDialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await rotor.click();
  const moving=await sample();await page.waitForTimeout(155);assert.notEqual((await sample())===moving,true);
  await page.keyboard.press('Escape');
  await page.goto(base+'battle.html?mode=training&fighterId=vb_latch&opponentId=vb_pale_current');
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot().phase==='fight');
  await page.evaluate(()=>{
    const api=window.VeilbreakProps;
    window.trapDraws=new Set();
    window.VeilbreakProps={...api,drawTraps(c,s,images,v){
      for(const t of s.traps)if(images.has(t.def.asset_id))trapDraws.add(t.age<t.arm?'pending':'active');
      api.drawTraps(c,s,images,v);
    }};
  });
  await page.keyboard.down('s');await page.keyboard.press('i');await page.keyboard.up('s');
  await page.waitForFunction(()=>trapDraws.size===2);
  assert.deepEqual(errors,[]);
  console.log(gallery,'mobile, reduced motion and live clamp OK');
}finally{
  await browser.close();server.close();
}
