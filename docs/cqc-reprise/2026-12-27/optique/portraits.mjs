// Browse the actual Codex. Validate the result after rapid changes and a failed sheet.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pinned} from './sources.mjs';
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[],dir=process.env.CQC_CAPTURE;
try{
  const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(95000);
  await p.route(/^https:/,pinned);
  let pending,block=true;
  // Delay the first plate, then change identities before the decode completes.
  await p.route('**/assets/maree/brume.webp',async r=>{
    if(block)await new Promise(resolve=>{pending=resolve;});
    await r.continue();
  });
  let fail=true;
  await p.route('**/assets/maree/vol.webp',r=>fail?r.abort():r.continue());
  await p.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await p.click('#tenue-open');
  const select=uid=>p.selectOption('#tenue-fighter',uid);
  async function ready(uid,kind='painting'){
    await p.waitForFunction(({uid,kind})=>{
      const d=document.getElementById('tenue-head').dataset;
      return d.ready==='true'&&d.uid===uid&&d.kind===kind;
    },{uid,kind});
  }
  const plate=p.waitForRequest('**/assets/maree/brume.webp');
  await select('pass19__wanderer_survive');await plate;
  await select('pass19__rescue_box_pw');await ready('pass19__rescue_box_pw');
  assert.ok(pending);block=false;pending();
  await p.click('#tenue-enlarge');
  assert.equal(await p.locator('#tenue-detail').evaluate(c=>c.width),621);
  assert.equal(await p.locator('#tenue-head').getAttribute('data-uid'),'pass19__rescue_box_pw');
  await p.press('#tenue-restore','Escape');
  await select('pass19__slider_mgr');await ready('pass19__slider_mgr','scene');
  fail=false;
  await select('pass19__hammerhead_mgr');await ready('pass19__hammerhead_mgr');
  const total=await p.evaluate(()=>{
    const get=id=>document.getElementById('tenue-'+id),menu=get('fighter'),look=get('look'),head=get('head');
    const art=CQC_CODEX_PORTRAITS;
    function change(input,value){input.value=value;input.dispatchEvent(new Event('change'));}
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    window.inspectPortrait=async index=>{
      const uid=menu.options[index].value;
      change(menu,uid);
      const visuals=[],looks=[...look.options].map(o=>o.value);
      for(const costume of looks){
        const item=art.lookup(uid,costume);
        if(!item)continue;
        if(look.value!==costume)change(look,costume);
        const deadline=performance.now()+24000;
        while(head.dataset.ready!=='true'&&performance.now()<deadline){
          if(!get('retry').hidden)throw Error(uid+' unavailable');
          await new Promise(resolve=>setTimeout(resolve,16));
        }
        const {dataset:d}=head;
        if(d.uid!==uid||d.costume!==costume||d.kind!=='painting'||d.file!==item.file)throw Error(uid+' '+costume+' '+JSON.stringify(d));
        ctx.clearRect(0,0,64,64);ctx.drawImage(head,0,0,64,64);
        const bytes=ctx.getImageData(0,0,64,64).data;
        // The archive uses cutouts on transparent grounds. Require a
        // visible, detailed drawing without assuming an opaque background.
        let opaque=0,lo=255,hi=0;
        for(let i=0;i<bytes.length;i+=4)if(bytes[i+3]>180){
          const luma=(bytes[i]+2*bytes[i+1]+bytes[i+2])/4;
          opaque++;lo=Math.min(lo,luma);hi=Math.max(hi,luma);
        }
        if(opaque<600||hi-lo<32)throw Error(uid+' empty painting ('+opaque+', '+(hi-lo)+')');
        const hash=await crypto.subtle.digest('SHA-256',bytes);
        const sha256=[...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
        visuals.push({uid,costume,file:item.file,opaque,range:hi-lo,sha256});
      }
      return {looks:looks.length,visuals};
    };
    return menu.options.length;
  });
  assert.equal(total,382);
  const rows=[];let outfits=0;
  for(let i=0;i<total;i++){
    const {looks,visuals}=await p.evaluate(i=>window.inspectPortrait(i),i);
    assert.ok(visuals.some(a=>a.costume==='original'),String(i));
    outfits+=looks;rows.push(...visuals);
    if((i+1)%50===0)console.log(i+1,rows.length);
  }
  const unique=new Set(rows.map(a=>a.sha256)).size;
  if(dir)await writeFile(join(dir,'portraits.json'),JSON.stringify(rows));
  console.log({fighters:total,paintings:rows.length,unique,outfits});
  assert.equal(outfits,3441);assert.equal(rows.length,796);
  const modern=rows.filter(r=>r.costume.includes('nextgen'));
  assert.equal(modern.length,23);
  assert.equal(new Set(modern.map(r=>r.uid)).size,23);
  assert.equal(modern.filter(r=>r.file.includes('/sillage/')).length,22);
  const chassis=rows.filter(r=>r.costume.includes('metalgear'));
  assert.equal(chassis.length,385);
  assert.equal(new Set(chassis.map(r=>r.uid)).size,382);
  assert.equal(unique,rows.length);
  await p.setViewportSize({width:390,height:844});
  await select('pass19__box_tank_stun_pw');await ready('pass19__box_tank_stun_pw');
  await p.click('#tenue-enlarge');
  assert.ok(await p.locator('#tenue-print').evaluate(d=>d.open&&d.scrollWidth<=d.clientWidth&&d.clientHeight<innerHeight));
  if(dir)await p.screenshot({path:join(dir,'blindes-mobile.jpg'),quality:88});
  await p.click('#tenue-restore');
  await p.selectOption('#tenue-fighter','oc__parallaxe');
  await p.selectOption('#tenue-look','ressac');await ready('oc__parallaxe');
  await p.click('#tenue-enlarge');
  assert.match(await p.textContent('#tenue-caption'),/Ressac/);
  assert.ok(await p.locator('#tenue-detail').evaluate(c=>c.width>1000));
  assert.deepEqual(await p.evaluate(()=>__CQC053Roster.getPicks()),[]);
  assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
