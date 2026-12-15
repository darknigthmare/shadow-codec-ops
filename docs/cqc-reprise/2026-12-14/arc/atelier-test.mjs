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
    for(let i=0;i<6;i++){
      players[0].selectedIndex=i;players[0].onchange();
      for(let j=0;j<5;j++){
        costumes[0].selectedIndex=j;costumes[0].onchange();
        for(let n=0;n<10;n++){
          select(n);seek(data.durations[n]-1);
          if(tick.max!=data.durations[n]-1)throw Error('duration');
        }
        await Promise.all(Object.values(look(0).pictures).map(url=>prepare(url).decode()));
      }
    }
    if(cache.size<212)throw Error('incomplete');
  });
  for(const value of ['walk','guard','crouch','attack','hit','ko','idle']){
    await page.click('#poses button[value="'+value+'"]');
    await page.waitForFunction(key=>[0,1].every(i=>byId('a'+(i+1)).textContent===names[key]),value);
  }
  // The two original left views have partially transparent interiors.
  // Compare the actual composite, including the floor shadow.
  for(const idx of [2,4]){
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
  console.log('4 largeurs, 30 tenues, 300 gestes, 7 poses et 2 repos distincts vérifiés hors ligne.');
}finally{await browser.close()}
