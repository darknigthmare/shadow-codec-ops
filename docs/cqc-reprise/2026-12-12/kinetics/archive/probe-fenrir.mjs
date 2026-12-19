/* Re-render the original in the real Versus client, then compare decoded RGBA.
   The fixture is the unmodified P50 neutral pose, never an input to gameplay. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, server } from '../../scale/archive/local-browser.mjs';

const expected = await readFile(new URL('fenrir-p50-original.png',import.meta.url));
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CQC_PASS40_FENRIR_CANDIDATE && window.__CQC055Versus);
  const proof=await page.evaluate(async src=>{
    const f=CQC_PASS40_FENRIR_CANDIDATE,uid=f.uid,m=CQC_PASS18_MACHINES;
    if(!await m.whenReady(uid,{bothFaces:true}))throw Error('Missing native views');
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1024;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const img=new Image();
    img.src='data:image/png;base64,'+src;
    await img.decode();
    c.drawImage(img,0,0);
    const read=()=>c.getImageData(0,0,1024,1024).data;
    const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
      v=>v.toString(16).padStart(2,'0')).join('');
    const ref=read(), views=[];
    const frame={x:0,y:0,width:1024,height:1024,padding:32};
    const rig=m.originalRigSnapshot(uid);
    for(const face of [1,-1]){
      c.clearRect(0,0,1024,1024);
      if(!m.drawFitted(c,uid,frame,face,{time:0}))throw Error('Native renderer unavailable');
      const active=read();
      let changed=0, visible=0;
      for(let i=0;i<active.length;i+=4){
        if(active[i+3])visible++;
        if(ref[i]!==active[i]||ref[i+1]!==active[i+1]||ref[i+2]!==active[i+2]||ref[i+3]!==active[i+3])changed++;
      }
      const camera=rig.cameras.find(x=>x.face===face);
      views.push({face,visible,changedAgainstP50Right:changed,rgbaSHA256:await digest(active),
        id:camera.sourceRigID,parts:camera.definition.parts.length,rootReview:camera.state.sourceAdmissionSHA256,
        sources:camera.definition.sources.map(s=>({file:s.file,sha256:s.sha256}))});
    }
    const {approved,ready,status,sourcePixelsChanged}=f.status();
    const fighter=__CQC055Versus.fighters.find(r=>r.uid===uid);
    return {uid,name:fighter.name,era:fighter.ep,approved,ready,status,sourcePixelsChanged,frame,
      p50RightRGBA:await digest(ref),comparedPixels:ref.length/4,views,
      options:CQC_COSTUMES_PASS17.optionsFor(uid).map(a=>a.id),
      available:CQC_NATIVE_WARDROBE.availableFor(uid).map(a=>a.id)};
  },expected.toString('base64'));
  assert.ok(proof.approved&&proof.ready&&!proof.sourcePixelsChanged);
  assert.equal(proof.views[0].changedAgainstP50Right,0);
  assert.equal(proof.views[0].rgbaSHA256,proof.p50RightRGBA);
  assert.notEqual(proof.views[1].rgbaSHA256,proof.p50RightRGBA);
  assert.ok(proof.views.every(v=>v.visible>50000&&v.parts===18));
  assert.ok(![...proof.options,...proof.available].includes('cyborg'));
  await page.evaluate(uid=>{
    const ui=__CQC055Versus;
    void ui.startExternal({p1:uid,p2:uid,costumes:['original','original'],stage:ui.stages[0].id,mode:'local'});
  },proof.uid);
  await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight'||__CQC055Versus.getLoadingState()?.status==='failed');
  proof.match=await page.evaluate(()=>{
    const ui=__CQC055Versus,s=ui.getState(),m=CQC_PASS40_FENRIR_CANDIDATE;
    if(!s)throw Error('Cannot start local fight');
    const status=()=>m.status().counters;
    const before=status();
    for(let i=0;i<12;i++){
      ui.advance(1000/60);
      ui.draw();
    }
    const after=status();
    ui.pause(true);
    return {phase:s.phase,stage:s.stage.id,draws:after.draws-before.draws,loadingDraws:after.loadingDraws-before.loadingDraws,
      players:[s.a,s.b].map(p=>({uid:p.f.uid,costume:p.f.costume||'original',face:p.face}))};
  });
  assert.equal(proof.match.phase,'fight');
  assert.ok(proof.match.draws>=24);
  assert.equal(proof.match.loadingDraws,0);
  assert.deepEqual(proof.match.players,[1,-1].map(face=>({uid:proof.uid,costume:'original',face})));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({...proof,errors},null,2));
}finally{await browser?.close();server.close();}
