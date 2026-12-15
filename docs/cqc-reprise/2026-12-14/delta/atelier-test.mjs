import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';

const path=process.argv[2];
if(!path)throw Error('Indiquer le fichier autonome produit par atelier.mjs.');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disk-cache-size=1000000']});
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setContent(await readFile(path,'utf8'));
  await page.waitForFunction(()=>document.getElementById('a1')?.textContent.length>0);
  for(const width of [1280,320,390,768]){
    await page.setViewportSize({width,height:850});
    const horizontal=await page.evaluate(()=>document.body.scrollWidth-innerWidth);
    assert.ok(horizontal<=0,'overflow '+width+' '+horizontal);
  }
  await page.evaluate(async()=>{
    for(let i=0;i<16;i++){
      players[0].selectedIndex=i;players[0].onchange();
      for(let j=0;j<5;j++){
        costumes[0].selectedIndex=j;costumes[0].onchange();
        for(let n=0;n<10;n++){
          select(n);seek(data.durations[n]-1);
          if(tick.max!=data.durations[n]-1)throw Error('duration');
        }
        for(let n=10;n<15;n++){
          select(n);
          const parts=look(0).tracks[n];
          if(parts.length!==3||parts[0].start!==0||parts[1].start!==parts[0].end||
            parts[2].start!==parts[1].end||new Set(parts.map(p=>p.action)).size!==3)throw Error('Timing '+n);
          seek(parts[1].start);
          if(tick.max!=span()-1||frame!==parts[1].start)throw Error('Transition '+n);
        }
        await Promise.all(Object.values(look(0).pictures).map(url=>prepare(url).decode()));
      }
    }
    if(cache.size<565)throw Error('incomplete');
  });
  await page.selectOption('#p1','roster50__campbell_mg2');
  await page.selectOption('#p2','roster50__campbell_mgs4');
  assert.equal(await page.locator('#p1 option:checked').textContent(),'CAMPBELL · MG2');
  assert.equal(await page.locator('#p2 option:checked').textContent(),'CAMPBELL · MGS4');
  await page.selectOption('#p1','roster50__naomi_mgs1');
  await page.selectOption('#p2','core__null_mpo');
  await page.click('#techniques');await page.click('#moves button:nth-child(12)');
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    for(const i of [0,1]){
      await page.locator('#details button').nth(i).click();
      await page.waitForFunction(i=>byId('details').children[i].dataset.active==='true'&&
        Number(tick.value)===look(i).tracks[choice][1].start,i);
    }
  }
  await page.evaluate(()=>{
    const parts=look(0).tracks[11];
    if(parts[1].end-parts[1].start!==1)throw Error('Short move');
    seek(parts[1].end);
  });
  await page.waitForFunction(()=>byId('details').children[0].dataset.active==='false');
  for(const value of ['walk','guard','crouch','attack','hit','ko','idle']){
    await page.click('#poses button[value="'+value+'"]');
    await page.waitForFunction(key=>[0,1].every(i=>byId('a'+(i+1)).textContent===names[key]),value);
  }
  // Verify the five independent left views, including translucent pixels.
  // Compare the actual composite, including the floor shadow.
  for(const idx of [6,8,11,13,14]){
    await page.selectOption('#p2',{index:idx});
    await page.waitForFunction(()=>byId('a2').textContent==='Repos'&&!!look(1).pictures.leftIdle);
    await page.evaluate(async()=>{
      const pic=prepare(look(1).pictures.leftIdle);
      await pic.decode();
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const canvas=document.createElement('canvas');
      canvas.width=1280;canvas.height=384;
      const c=canvas.getContext('2d');
      c.drawImage(prepare(actor(0).scene),0,0);
      c.fillStyle='#00131133';c.fillRect(0,0,1280,384);
      c.fillStyle='#0009';c.beginPath();c.ellipse(932,345,90,9,0,0,Math.PI*2);c.fill();
      const area=[680,0,560,384];
      const background=c.getImageData(...area).data;
      c.drawImage(pic,612,0);
      const expected=c.getImageData(...area).data,actual=ctx.getImageData(...area).data;
      let changed=0;
      for(let i=0;i<expected.length;i++){
        if(expected[i]!==actual[i])throw Error('J2 left idle mismatch '+actor(1).name+' '+i);
        if(expected[i]!==background[i])changed++;
      }
      if(changed<6000)throw Error('Missing J2 silhouette');
    });
  }
  await page.click('#rituals');
  await page.click('#swap');
  await page.click('#moves button:nth-child(4)');
  await page.click('#play');
  await page.waitForFunction(()=>Number(tick.value)>0);
  await page.click('#play');
  const t=Number(await page.inputValue('#tick'));
  assert.equal(await page.textContent('#play'),'Lecture');
  await page.click('#next');assert.equal(await page.inputValue('#tick'),String(Math.min(t+1,71)));
  await page.click('#prev');assert.equal(await page.inputValue('#tick'),String(Math.min(t,70)));
  assert.deepEqual(errors,[]);
  console.log('4 largeurs, 80 tenues, 800 gestes, 400 techniques, 7 poses et 5 repos distincts vérifiés hors ligne.');
}finally{await browser.close()}
