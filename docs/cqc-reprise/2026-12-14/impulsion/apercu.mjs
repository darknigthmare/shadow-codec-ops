/* Capture original Parallaxe using both real Versus renderers, including pivots and masks. */
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const out=process.argv[2];
assert.ok(out,'Indiquer le nom du fichier HTML');
const file='src/cqc-sprite-renderer.js';
const previous=execFileSync('git',['show','bf05326441471e9dbc1fa4b0bcd11eeb7b0603d9:public/cqc/'+file]);
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    headless:true,args:['--disable-gpu','--disk-cache-size=1000000']});
  const images=[],comparisons={};
  for(const old of [true,false]){
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(!url.startsWith(base))return route.abort();
      if(old && url===base+file)return route.fulfill({body:previous,contentType:'text/javascript'});
      return route.continue();
    });
    try {
      await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:120000});
      await page.waitForFunction(()=>window.__CQC055Versus?.originalMode);
      const {shots,results}=await page.evaluate(capture);
      assert.deepEqual(errors,[]);
      for(const row of results){
        const {key,name,phase,ticks,face,frames}=row;
        const entry=comparisons[key]??={name,phase,ticks,face};
        assert.deepEqual(entry.phase,phase);
        entry[old?'before':'after']=frames.map(i=>{
          const png=shots[i];
          if(!images.includes(png))images.push(png);
          return images.indexOf(png);
        });
      }
    }finally{await page.close();}
  }
  const clips=Object.values(comparisons);
  assert.equal(clips.length,8);
  for(const {before,after,ticks} of clips){
    assert.equal(new Set(before).size,2);
    assert.equal(new Set(after).size,3);
    assert.equal(before[0],after[0]);
    assert.equal(before[1],after[1]);
    assert.equal(ticks[1],1);
  }
  const html=await readFile(new URL('apercu.html.in',import.meta.url),'utf8');
  await writeFile(out,html.replace('__CAPTURE__',()=>JSON.stringify({clips,images})));
  console.log(clips.length,'séquences,',images.length,'dessins issus du moteur');
}finally{
  await browser?.close();
  server.close();
}

async function capture(){
  const S=window.CQC_COMBAT_SPRITES;
  const fighter=window.__CQC055Versus.fighters.find(f=>f.uid==='oc__parallaxe');
  if(!await S.whenReady(fighter.uid,fighter))throw Error('PNG absents');
  const shots=[],results=[],canvas=document.createElement('canvas');
  canvas.width=500;canvas.height=460;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  for(const face of [1,-1])for(const slot of ['special','specialDown','utility','super']){
    const m=fighter.combat.moves[slot],{startup,active,recovery}=m;
    const phase=['startup','active','recovery'],ticks=[startup-1,active,recovery];
    const frames=phase.map((attackPhase,i)=>{
      const t=[1,startup,startup+active][i];
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const pose={attackPhase,versusMove:m,moveSlot:slot,moveKind:m.kind,moveTag:m.tag,
        attack:i===1,animationActive:true,attackTime:t/60,phaseProgress:i===0?t/startup:0};
      if(!S.draw(ctx,fighter,250,416,face,1.58,pose))throw Error('Dessin absent');
      const pixels=ctx.getImageData(0,0,500,460).data;
      for(let j=3;j<pixels.length;j+=4){
        const x=(j>>2)%500,y=Math.floor(j/2000);
        if(pixels[j]&&(x<2||y<2||x>497||y>457))throw Error('Cadre trop petit '+slot);
      }
      const png=canvas.toDataURL();
      if(!shots.includes(png))shots.push(png);
      return shots.indexOf(png);
    });
    results.push({key:slot+face,name:m.name,phase,ticks,face,frames});
  }
  return {shots,results};
}
