const {chromium}=require("playwright");
const assert=require('node:assert/strict');
const fs=require('node:fs');
const low=process.argv.includes('--low');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>errors.push(req.url().slice(0,40)));
  await page.setContent(fs.readFileSync(process.argv.find(arg=>arg.endsWith('.html')),'utf8'));
  const ready=async()=>page.waitForSelector('#motionApply:enabled',{state:'attached',timeout:6000});
  await ready();
  const names=new Set();let frames=0;
  for(let i=0;i<10;i++){
    names.add(await page.inputValue('#motionLook'));
    const sliding=low&&await page.locator('[data-motion="specialDown"]').isVisible();
    for(const slot of sliding?['low','specialDown']:low?['low']:['defense']){
      await page.click('[data-motion="'+slot+'"]');await ready();
      const poses=low?['Préparation',slot==='low'?'Frappe':'Glissé','Reprise']:['Garde haute','Accroupi','Garde basse','Recul'];
      assert.equal(await page.locator('#motionFrames button').count(),poses.length);
      for(const label of poses){
        assert.equal(await page.textContent('#motionLabel'),label);
        await page.click('#motionStep');frames++;
      }
    }
    await page.click('#motionNext');await ready();
  }
  assert.equal(names.size,10);assert.equal(frames,low?33:40);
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
  console.log('Inline HTML • no network or other files, 10 looks, three backgrounds, three viewports, frames',frames);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
