// Usage: node test.mjs <standalone HTML> [--write]
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from '../../scale/archive/local-browser.mjs';
const arg=process.argv[2];
if(!arg?.endsWith('.html'))throw Error('Indiquez le fichier HTML à tester.');
const update=process.argv.includes('--write');
const base=new URL('../../../../../public/cqc/',import.meta.url);
const read=file=>readFile(new URL(file,base));
const here=file=>new URL(file,import.meta.url);
const html=await readFile(arg,'utf8');
const sha=value=>createHash('sha256').update(value).digest('hex');
const archive=JSON.parse(html.match(/<script type="application\/json" id="archive">([^<]+)<\/script>/)[1]);
const {fighters}=JSON.parse(await read('data/veilbreak-content.json'));
const report={fileSHA256:sha(html),bytes:Buffer.byteLength(html),scripts:{},nativeWEBP:0,requests:[],errors:[],scenes:[],layouts:[],checks:[]};
for(const module of ['battle-finale.js','battle-audio.js','battle-finale.css']){
  const content=(await read('originals/veilbreak/'+module)).toString();
  assert.ok(html.includes(content),module);
  report.scripts[module]=sha(content);
}
const ids=new Set();
for(const [path,data] of Object.entries(archive.art)){
  assert.match(data,/^data:image\/webp;base64,/);
  const bytes=Buffer.from(data.split(',')[1],'base64');
  assert.ok(bytes.equals(await read(path)),path);
  ids.add(sha(bytes));
}
report.nativeWEBP=ids.size;
assert.equal(report.nativeWEBP,41);
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
const viewport={width:1366,height:768};
report.chromium=browser.version();
try{
  const p=await browser.newPage({viewport,offline:true,hasTouch:true,reducedMotion:'no-preference'});
  p.on('request',req=>report.requests.push(req.url().slice(0,120)));
  p.on('pageerror',err=>report.errors.push(err.message.slice(0,150)));
  p.on('console',msg=>{if(msg.type()==='error')report.errors.push(msg.text().slice(0,150))});
  await p.evaluate(()=>{
    let frame,time=0;
    const schedule=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>{
      if(fn.name!=='frame')return schedule(fn);
      frame=fn;
      return 0;
    };
    window.step=delta=>{frame(time+=delta)};
    window.cueCount=0;
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      window.cueCount++;
      return start.apply(this,args);
    };
  });
  // Load the bytes directly. No local server, navigation or asset route.
  await p.setContent(html,{waitUntil:'load'});
  assert.equal(await p.evaluate(()=>navigator.onLine),false);
  assert.equal(await p.locator('#agents button').count(),10);
  const decode=()=>p.evaluate(()=>Promise.all([...document.images].filter(el=>el.offsetWidth).map(el=>el.decode())));
  const capture=async name=>{
    if(!update)return;
    const bytes=await p.screenshot({type:'jpeg',quality:78});
    assert.ok(bytes.length<(name==='mobile'?100000:230000),name);
    await writeFile(here(name+'.jpg'),bytes);
  };
  await decode();
  await capture('desktop');
  // One trusted pointer gesture to start the real Web Audio context.
  await p.locator('#sound').click();
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  await p.locator('#sound').click();
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');
  await p.waitForTimeout(100);
  const signatures=new Set();
  for(let i=0;i<10;i++)for(let k=0;k<3;k++)for(const mechanical of [false,true]){
    const actor=fighters[i],move=actor.neutralisations[k];
    const row=await p.evaluate(async({i,k,mechanical})=>{
      const q=selector=>document.querySelector(selector);
      q('#agents').children[i].click();
      q('#techniques').children[k].click();
      q(mechanical?'#machine':'#human').click();
      const picked=q('#technique').textContent;
      const before=cueCount;
      q('#play').click();
      const d=q('.final-scene');
      await Promise.all([...d.querySelectorAll('img')].map(img=>img.decode()));
      const beats=[];
      const tick=delta=>{step(delta);beats.push(d.dataset.beat)};
      tick(0);tick(960);step(160);
      const canvas=d.querySelector('canvas'),ctx=canvas.getContext('2d');
      const buf=new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
      let h=2166136261;
      for(let j=0;j<buf.length;j+=5)h=Math.imul(h^buf[j],16777619);
      tick(1030);
      const info={picked,name:q('#final-heading').textContent,owner:q('.final-owner').textContent,
        foe:q('.final-target').textContent,machine:d.classList.contains('hardware'),
        native:q('.final-art').naturalWidth,poster:q('.final-art').src===q('#image').src,
        digest:(h>>>0).toString(16),verdict:q('.final-line').textContent,beats,sounds:cueCount-before};
      step(1050);
      return {...info,returned:!d.open&&document.activeElement===q('#play')&&q('#play').textContent==='Rejouer'};
    },{i,k,mechanical});
    assert.equal(row.picked,move.name);
    assert.equal(row.name,move.name);
    assert.equal(row.owner,actor.name);
    assert.equal(row.foe,mechanical?'STILT-04':fighters.find(f=>f.id===actor.story.rival.fighter_id).name);
    assert.equal(row.machine,mechanical);
    assert.deepEqual(row.beats,['start','contact','release']);
    assert.equal(row.sounds,3,move.id);
    assert.ok(row.native>=1500&&row.poster&&row.verdict&&row.returned,move.id);
    signatures.add(row.digest);
    report.scenes.push({id:move.id,...row});
  }
  assert.equal(signatures.size,60);
  assert.equal(await p.evaluate(()=>cueCount),180);
  report.checks.push('60 lectures avec adversaire, illustration, verdict et empreinte de contact vérifiés. 180 sons déclenchés.');
  const enter=async()=>{
    await p.locator('#play').tap();
    await p.evaluate(async()=>{await document.querySelector('.final-art').decode();step(0)});
  };
  const beat=()=>p.locator('.final-scene').getAttribute('data-beat');
  await enter();
  await p.evaluate(()=>step(955));
  await p.keyboard.press('p');
  await p.evaluate(()=>step(7000));
  assert.equal(await beat(),'start');
  await p.locator('.final-hold').tap();
  await p.evaluate(()=>{step(40);step(5)});
  assert.equal(await beat(),'contact');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.final-scene[open]').count(),0);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'play');
  await p.locator('#next').tap();
  assert.equal(await p.locator('#technique').textContent(),fighters[0].neutralisations[0].name);
  await p.locator('#previous').tap();
  assert.equal(await p.locator('#technique').textContent(),fighters[9].neutralisations[2].name);
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Digit1');
  assert.equal(await p.locator('#technique').textContent(),fighters[0].neutralisations[0].name);
  report.checks.push('Relecture, pause à 955 ms, reprise tactile, contact à 960 ms, retour et parcours au clavier.');
  await p.locator('#human').tap();
  await p.locator('#sound').tap();
  await p.locator('#motion').tap();
  const silent=await p.evaluate(()=>cueCount);
  await enter();
  assert.equal(await p.locator('.final-scene.still[open]').count(),1);
  await p.evaluate(()=>{step(960);step(1190)});
  assert.equal(await p.evaluate(()=>cueCount),silent);
  await p.locator('.final-next').tap();
  await p.locator('#motion').tap();
  await p.locator('#sound').tap();
  report.checks.push('Mode fixe et sourdine, sortie tactile sans lancer de nouveau son.');
  for(const [width,height]of [[1366,768],[1024,768],[844,390],[568,272],[768,1024],[390,844],[375,667],[320,520]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>window.scrollTo(0,0));
    await decode();
    if(width===390)await capture('mobile');
    const data=await p.evaluate(()=>{
      const all=[...document.querySelectorAll('main button')].filter(el=>el.offsetWidth);
      const small=all.filter(el=>el.offsetHeight<44||el.offsetWidth<44);
      const overlaps=all.filter(a=>all.some(b=>{
        const u=a.getBoundingClientRect(),v=b.getBoundingClientRect();
        return a!==b&&u.left<v.right-.5&&u.right>v.left+.5&&u.top<v.bottom-.5&&u.bottom>v.top+.5;
      }));
      return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
        small:small.map(el=>el.textContent),overlaps:overlaps.map(el=>el.textContent)};
    });
    report.layouts.push(data);
    assert.deepEqual(data.small,[]);
    assert.deepEqual(data.overlaps,[]);
    assert.ok(data.overflow<=1,JSON.stringify(data));
  }
  report.checks.push('Huit formats sans chevauchement de commandes, débordement horizontal ou cible de moins de 44 pixels.');
  assert.deepEqual(report.requests,[]);
  assert.deepEqual(report.errors,[]);
  if(update)await writeFile(here('probe.json'),JSON.stringify(report,null,2)+'\n');
  console.log({scenes:report.scenes.length,layouts:report.layouts.length,checks:report.checks.length,network:report.requests.length,errors:report.errors.length});
}finally{await browser.close()}
