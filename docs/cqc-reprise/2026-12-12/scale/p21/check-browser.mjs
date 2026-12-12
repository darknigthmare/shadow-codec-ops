/** Run against both real HTML entry points, serving the local sources only.
 * CQC_P21_OUTPUT optionally receives diagnostic PNGs of the live canvases.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const root = path.resolve(import.meta.dirname, '../../../../../public/cqc');
const base = 'http://localhost/cqc/';
const output = process.env.CQC_P21_OUTPUT;
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH || undefined,
  args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
const report = {browser:browser.version(),routes:[]};
const uids = ['completion__mk2_mgs4','completion__dwarf_gekko_mgs4'];

async function drawViews(uids) {
  const rt = CQC_PASS21_MACHINE_COSTUME_RUNTIME;
  const rows = [], bridge = CQC_PASS18_MACHINES;
  const canvas = document.createElement('canvas');
  canvas.width = 4*256; canvas.height = 4*240;
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  for (const [i, uid] of uids.entries()) for (const [j,face] of [-1,1].entries()) {
    const row = {uid,face,poses:[]}, y = (2*i+j)*240;
    const actor = {uid,costume:'retro-msx'};
    if (!CQC_PASS19_COSTUMES.selectable(uid,actor.costume)) throw Error('Not selectable: '+uid);
    if (!await bridge.whenReady(actor,{bothFaces:true})) throw Error('Decode failed: '+uid);
    const exposed = CQC_NATIVE_WARDROBE.availableFor(uid).filter(o=>o.id===actor.costume);
    if (exposed.length!==1 || !exposed[0].ready) throw Error('Wardrobe count: '+uid);
    const samples = [
      {action:'idle',frame:0}, {action:'walk',frame:12},
      {attack:true,moveSlot:'light',frame:24,phaseProgress:.5},
      {attack:true,moveSlot:'special',frame:36,phaseProgress:.5}
    ];
    for (const [k,sample] of samples.entries()) {
      const x = k*256;
      const before = ctx.imageSmoothingEnabled;
      if (!bridge.drawPlayable(ctx,actor,x+128,y+200,face,1,sample)) throw Error('Empty frame: '+uid);
      if (before!==ctx.imageSmoothingEnabled) throw Error('Leaked context');
      const trace = rt.status().sourceStateForwarding.at(-1);
      const expected = bridge.inspectPlayablePose(actor,face,1,sample);
      if (trace.uid!==uid || trace.face!==face || trace.state.action!==expected.action ||
          JSON.stringify(trace.state.flags)!==JSON.stringify(expected.flags)) throw Error('Wrong source pose');
      const pix = ctx.getImageData(x,y,256,240).data;
      let l=256,t=240,r=-1,b=-1,count=0;
      for(let pos=3;pos<pix.length;pos+=4) if (pix[pos]>24) {
        const a=(pos>>2)%256, h=(pos>>2)>>8;
        l=Math.min(l,a);t=Math.min(t,h);r=Math.max(r,a);b=Math.max(b,h);count++;
      }
      if (count<100 || l<=0 || t<=0 || r>=255 || b>=239) throw Error('Image clipped or empty: '+uid+' '+[l,t,r,b,count]);
      row.poses.push({action:trace.state.action,alpha:[l,t,r+1,b+1],pixels:count});
    }
    const preview = document.createElement('canvas'); preview.width=300; preview.height=300;
    if (!CQC_NATIVE_WARDROBE.drawPreview(preview.getContext('2d'),actor,{x:0,y:0,width:300,height:300,padding:20},face,{})) throw Error('Preview failed');
    if (!bridge.drawPortrait(preview,actor,null,{face})) throw Error('Portrait failed');
    rows.push(row);
  }
  return {rows, png:canvas.toDataURL()};
}

async function playMatch(page) {
  await page.evaluate(pair=>__CQC053Versus.select(...pair),uids);
  const buttons=page.locator('button.cqc-wardrobe-button:visible');
  await buttons.nth(1).waitFor();
  for (let slot=0;slot<2;slot++) {
    await buttons.nth(slot).click();
    const dialog=page.locator('dialog.cqc-wardrobe-dialog[open]');
    await dialog.locator('[data-costume="retro-msx"]').click();
    await page.waitForFunction(()=> {
      const c=document.querySelector('dialog.cqc-wardrobe-dialog canvas');
      return c && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((n,i)=>i%4===3&&n>24);
    });
    await dialog.getByRole('button',{name:'Équiper',exact:true}).click();
    await dialog.waitFor({state:'detached'});
  }
  const slots=await page.evaluate(ids=>ids.map((uid,i)=>CQC_COSTUMES_PASS17.chosen(i,uid)),uids);
  assert.deepEqual(slots,['retro-msx','retro-msx']);
  await page.locator('#matchSettingsButtonPass17').click();
  await page.locator('#mode').selectOption('local');
  await page.locator('#matchSettingsPass17').getByRole('button',{name:'APPLIQUER',exact:true}).click();
  await page.locator('#launch').click();
  await page.locator('#stageConfirmPass17').click();
  await page.waitForFunction(()=>__CQC053Versus.getState()?.phase==='fight');
  const snapshot = () => page.evaluate(()=>{
    const s=__CQC053Versus.getState();
    const traces=CQC_PASS21_MACHINE_COSTUME_RUNTIME.status().sourceStateForwarding;
    return {frame:s.frame,actors:[s.a,s.b].map(a=>({uid:a.f.uid,costume:a.f.costume,x:a.x,face:a.face,
      frames:traces.filter(t=>t.uid===a.f.uid && t.face===a.face && t.state.detachmentOwner?.uid===a.f.uid).length}))};
  });
  const before=await snapshot();
  await page.locator('#game').focus();
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(400);await page.keyboard.up('ArrowRight');
  await page.keyboard.press('KeyJ');await page.keyboard.press('KeyF');await page.waitForTimeout(220);
  const after=await snapshot();
  if (output) await page.locator('#game').screenshot({path:path.join(output,'versus-match.png')});
  assert.deepEqual(after.actors.map(x=>x.uid),uids);
  assert.deepEqual(after.actors.map(x=>x.costume),slots);
  assert.ok(after.frame>before.frame && after.actors[0].x>before.actors[0].x,JSON.stringify({before,after}));
  assert.ok(after.actors.every(a=>a.frames>0),JSON.stringify({after}));
  return {slots,before,after};
}

try {
  for (const module of ['core-v032','unified-versus-v055']) {
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    const errors=[];
    page.setDefaultTimeout(18000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.route('**/*',async r=>{
      const url=r.request().url();
      if (!url.startsWith(base)) return r.abort();
      const f=path.resolve(root,decodeURIComponent(url.slice(base.length).split('?')[0]));
      if (!f.startsWith(root+path.sep)) return r.abort();
      await r.fulfill({path:f});
    });
    await page.goto(base+'modules/'+module+'.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>['failed','ready'].includes(window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase));
    const registration=await page.evaluate(()=>CQC_PASS21_NATIVE_MACHINE_REGISTRATION.status());
    assert.equal(registration.phase,'ready',registration.error || undefined);
    const views=await page.evaluate(drawViews,uids);
    if (output) await writeFile(path.join(output,module+'.png'),Buffer.from(views.png.split(',')[1],'base64'));
    const match=module==='unified-versus-v055'?await playMatch(page):null;
    assert.deepEqual(errors,[]);
    report.routes.push({module,draws:views.rows,match,errors});
    await page.close();
  }
  console.log(JSON.stringify({...report,status:'passed'},null,2));
} finally { await browser.close(); }
