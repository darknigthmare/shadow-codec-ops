// End-to-end test of the actual wardrobe, not just the set of archive records.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const picks=[
  ['archive__paz','nage-pacifique','nage pacifique','oc-alternate-sauvetage'],
  ['archive__paz','pilote-zeke','pilote de zeke','oc-alternate-pilote'],
  ['archive__raiden_vr','x-raiden-vr','x raiden','oc-alternate-simulation']
].map(([uid,slug,search,oc])=>({uid,slug,search,oc,id:'official--'+slug+'-adaptation',file:'assets/wardrobe-archive/'+slug+'.png'}));
const game=new URL('../../../../public/cqc/',import.meta.url);
const errors=[];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-component-update','--disk-cache-size=1000000','--disable-gpu']});
  const page=await browser.newPage();
  page.setDefaultTimeout(75000);
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
  await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.poseDraws=[];
    CanvasRenderingContext2D.prototype.drawImage=function(src,...a){
      if(this.canvas.id==='game' && src?.src && src.src.includes('assets/wardrobe-archive/') && a.length===8){
        if(poseDraws.length>=100)poseDraws.shift();
        poseDraws.push([new URL(src.src).pathname.slice(1),Math.sign(this.getTransform().a),...a.slice(0,4)]);
      }
      return draw.call(this,src,...a);
    };
  });
  const trials=[[0,1,1280,820],[1,2,390,844],[2,0,1440,900]];
  for(const [a,b,width,height] of trials){
    const pair=[picks[a],picks[b]];
    await page.setViewportSize({width,height});
    await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const catalog=await page.evaluate(items=>{
      const ui=CQC_NATIVE_WARDROBE_UI.createSource();
      return items.map(({uid,id,oc})=>{
        const row=CQC_ADAPTATIONS_PAGES.find(r=>r.uid===uid&&r.id===id);
        const option=CQC_ZOMBIE_ARCHIVE.optionFor(uid,id);
        const original=CQC_COMBAT_SPRITES.getEntry(uid);
        const looks=ui.availableFor(uid);
        const count=key=>looks.filter(o=>o.id===key).length;
        if(!row||!option||[id,oc].some(k=>count(k)!==1)||CQC_COSTUMES_PASS17.optionsFor(uid).filter(o=>o.id==='original').length!==1)throw Error('Missing or duplicated '+id);
        const s=option.sprite;
        if(s.displayHeight!==original.displayHeight||s.coverage!=='static-pose'||s.facing!==1||!s.mirror||
          Object.keys(s.actions).join()!=='idle'||s.actions.idle.frames.length!==1||
          option.provenance.canonicalAppearanceAttested!==false||
          CQC_ZOMBIE_ARCHIVE.optionFor(uid,oc).sprite.actions.idle.frames[0].file===row.file)throw Error('Bad sprite '+id);
        return row;
      });
    },picks);
    for(const [index,row] of catalog.entries()){
      assert.equal(row.file,picks[index].file);
      assert.equal(row.sha256,createHash('sha256').update(await readFile(new URL(row.file,game))).digest('hex'));
    }
    await page.evaluate(([p,q])=>{__CQC055Versus.select(p.uid,q.uid)},pair);
    for(const [slot,{uid,id,search}] of pair.entries()){
      const button=page.locator('.cqc-wardrobe-slot-pass19:has(select[id$="-p'+(slot+1)+'-pass17"]) .cqc-wardrobe-button:visible').first();
      await button.click();
      await page.locator('.wardrobe-tools input').fill(search);
      await page.locator('.wardrobe-tools select').selectOption('adaptation');
      const selected=page.locator('.cqc-wardrobe-option[aria-selected="true"]:visible');
      assert.equal(await selected.getAttribute('data-costume'),id);
      assert.equal(await page.locator('.cqc-wardrobe-content .cqc-wardrobe-credit').textContent(),'Adaptation CQC');
      if(process.env.CQC_POSE_CAPTURE&&slot===0){
        await page.waitForFunction(()=>document.querySelector('.cqc-wardrobe-action:last-child')?.disabled===false);
        await page.waitForTimeout(300);
        await page.screenshot({path:process.env.CQC_POSE_CAPTURE+'/tenue-'+a+'.jpg',quality:81});
      }
      await page.locator('.cqc-wardrobe-action:last-child').click();
      await page.locator('.wardrobe-tools input').waitFor({state:'detached'});
      await page.waitForFunction(([slot,uid,id])=>CQC_COSTUMES_PASS17.chosen(slot,uid)===id,[slot,uid,id]);
    }
    await page.locator('#launch').click();
    await page.locator('#stageConfirmPass17').click();
    await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight');
    await page.evaluate(()=>{poseDraws.length=0});
    const expected=[a,b].map((n,side)=>[catalog[n].file,side?-1:1,0,0,catalog[n].w,catalog[n].h]);
    await page.waitForFunction(draws=>draws.every(expected=>poseDraws.some(d=>d.join()===expected.join())),expected);
    const actors=await page.evaluate(()=>{
      const state=__CQC055Versus.getState();
      return [state.a,state.b].map(p=>[p.f.uid,p.f.costume,p.face]);
    });
    assert.deepEqual(actors,pair.map(({uid,id},side)=>[uid,id,side?-1:1]));
    if(process.env.CQC_POSE_CAPTURE)await page.screenshot({path:process.env.CQC_POSE_CAPTURE+'/duel-'+a+'.jpg',quality:84});
    console.log(width,height,actors);
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}
