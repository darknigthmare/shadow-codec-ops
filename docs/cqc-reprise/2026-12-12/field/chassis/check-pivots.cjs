// Run from the repository root. Add --sheet to refresh the Chromium contact sheet.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const audit=require('../../scale/extraction/check-pivots.cjs');
const batch=require('./admission.json');
assert.equal(batch.slot,5);
assert.equal(batch.index,4);
assert.equal(batch.family,'chassis');
assert.equal(new Set(batch.assets.map(it=>it.actorId)).size,10);
assert.equal(batch.assets.length,10);
let bytes=0;
for(const row of batch.assets){
  const original=audit('public/cqc/'+row.reference);
  assert.equal(original.sha256,row.referenceSha256);
  assert.deepEqual(original.metrics,row.referenceMetrics);
  assert.equal(row.path,'originals/veilbreak/assets/costumes/'+row.actorId+'_chassis.png');
  const costume=audit('public/cqc/'+row.path);
  assert.equal(costume.sha256,row.sha256);
  assert.equal(costume.sha256,row.nativeSHA256);
  assert.equal(costume.bytes,row.nativeBytes);
  assert.deepEqual(costume.metrics,row.metrics);
  assert.ok(costume.metrics.edgeAlphaPeak<=24);
  bytes+=costume.bytes;
  console.log(row.id,costume.metrics.pivotXInBounds);
}
assert.equal(bytes,batch.nativeBytes);
assert.equal(bytes,batch.runtimeBytes);

async function sheet(rows) {
  const {chromium}=require('playwright');
  const executablePath=fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined;
  const browser=await chromium.launch({executablePath});
  try {
    const page=await browser.newPage();
    await page.route('https://chassis.test/**',request=>{
      const file=new URL(request.request().url()).pathname;
      if(file==='/')return request.fulfill({body:'<!doctype html><canvas width="1850" height="1016"></canvas>',contentType:'text/html'});
      const row=rows.find(v=>'/'+v.path===file);
      if(!row)return request.abort();
      return request.fulfill({path:'public/cqc/'+row.path,contentType:'image/png'});
    });
    await page.goto('https://chassis.test/');
    const data=await page.evaluate(async rows=>{
      const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
      ctx.fillStyle='#101e25';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.imageSmoothingQuality='high';
      // Use one physical standing height. Measure the larger side around each
      // foot pivot to keep both hands and accessories inside the same cell.
      const reach=Math.max(...rows.map(({metrics:m})=>Math.max(m.pivotXInBounds,1-m.pivotXInBounds)*m.alphaBounds24[2]/m.alphaBounds24[3]));
      const height=Math.min(423,168/reach);
      await Promise.all(rows.map(async ({path,metrics,actorName},i)=>{
        const sprite=new Image();
        sprite.src='/'+path;
        await sprite.decode();
        const [left,top,w,h]=metrics.alphaBounds24;
        const x=185+i%5*370,ground=Math.floor(i/5)*508+448, width=height*w/h;
        ctx.fillStyle='#36464d';ctx.fillRect(x-181,ground-442,362,496);
        ctx.fillStyle='#799790';ctx.fillRect(x-166,ground,332,1);
        ctx.fillStyle='#a1e1ce';ctx.fillRect(x-1,ground,2,7);
        ctx.drawImage(sprite,left,top,w,h,x-width*metrics.pivotXInBounds,ground-height,width,height);
        ctx.fillStyle='#efffff';ctx.textAlign='center';ctx.font='bold 20px monospace';
        ctx.fillText(actorName,x,ground+36);
      }));
      return canvas.toDataURL('image/jpeg',.94).split(',')[1];
    },rows);
    fs.writeFileSync(__dirname+'/contact-sheet.jpg',Buffer.from(data,'base64'));
  }finally{await browser.close();}
}
if(process.argv.includes('--sheet'))sheet(batch.assets).catch(err=>{console.error(err);process.exitCode=1;});
