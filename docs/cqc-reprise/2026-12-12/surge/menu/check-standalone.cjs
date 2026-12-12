const {chromium}=require("playwright");
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>errors.push(req.url().slice(0,40)));
  await page.setContent(fs.readFileSync(process.argv[2],'utf8'));
  const ready=async()=>page.waitForSelector('#motionApply:enabled',{state:'attached',timeout:6000});
  await ready();
  const names=new Set();
  for(let i=0;i<10;i++){
    names.add(await page.inputValue('#motionLook'));
    assert.equal(await page.locator('#motionFrames button').count(),4);
    for(const label of ['Garde haute','Accroupi','Garde basse','Recul']){
      assert.equal(await page.textContent('#motionLabel'),label);
      await page.click('#motionStep');
    }
    await page.click('#motionNext');await ready();
  }
  assert.equal(names.size,10);
  for(let i=0;i<3;i++){
    await page.selectOption('#place',String(i));
    assert.ok(await page.evaluate(async()=>{
      const img=new Image();
      img.src=document.getElementById('motionScene').style.backgroundImage.split('"')[1];
      await img.decode();return img.naturalWidth>1000;
    }));
  }
  for(const [width,height] of [[320,520],[568,272],[1366,768]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.locator('#motionRoom').evaluate(d=>d.scrollWidth===d.clientWidth&&d.scrollHeight===d.clientHeight));
  }
  assert.deepEqual(errors,[]);
  console.log('Inline HTML • no network or other files, 10 looks, 40 poses, three backgrounds, three viewports');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
