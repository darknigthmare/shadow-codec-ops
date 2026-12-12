/* Chromium exercises the real dojo and renders a comparison sample.
   Optional --write stores a small audit and MP3. */
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chromium,server } from '../../scale/archive/local-browser.mjs';

const cqc=new URL('../../../../../public/cqc/',import.meta.url);
const script=await readFile(new URL('originals/veilbreak/battle-audio.js',cqc));
const roster=JSON.parse(await readFile(new URL('data/veilbreak-content.json',cqc)));
const agents=roster.fighters.map(f=>f.id),sectors=roster.stages.map(s=>s.id);
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
const errors=[];

async function battle(touch){
  const viewport=touch?{width:844,height:390}:{width:1366,height:768};
  const page=await browser.newPage({viewport,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  page.on('pageerror',e=>errors.push(String(e)));
  const cdp=touch?await page.context().newCDPSession(page):null;
  const target=touch?agents[2]:agents[1],stage=touch?sectors[8]:sectors[4];
  await page.addInitScript(()=>{
    window.played=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.numberOfChannels===1&&this.buffer.sampleRate===24000){
        const s=VeilbreakBattle.snapshot();
        window.played.push({frame:s.frame,x:s.actors[0].x,ms:Math.round(this.buffer.duration*1000)});
      }
      return start.apply(this,args);
    };
  });
  const q=new URLSearchParams({mode:'training',fighterId:target,opponentId:agents[5],stageId:stage});
  if(touch)q.set('costume',target+'_gala');
  await page.goto(base+'battle.html?'+q);
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.phase==='fight',null,{timeout:25000});
  const snap=()=>page.evaluate(()=>VeilbreakBattle.snapshot());
  assert.equal((await snap()).audio.steps,0);
  assert.equal((await snap()).config.stageId,stage);
  if(touch)assert.equal((await snap()).config.outfits.fighterId,target+'_gala');
  const hold=async(dir,down)=>{
    if(!touch)return page.keyboard[down?'down':'up'](dir==='right'?'d':'a');
    const box=await page.locator('[data-input="'+dir+'"]').boundingBox();
    assert.ok(box);
    await cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',
      touchPoints:down?[{x:box.x+box.width*.5,y:box.y+box.height*.5}]:[]});
  };
  const walk=async(dir,n)=>{
    const start=await snap();
    await hold(dir,true);
    if(n)await page.waitForFunction(({target,x})=>{
      const s=VeilbreakBattle.snapshot();
      return s.audio.steps>=target && Math.abs(s.actors[0].x-x)>26;
    },{target:start.audio.steps+n,x:start.actors[0].x},{timeout:7000});
    else await page.waitForFunction(target=>VeilbreakBattle.snapshot().frame>target,start.frame+30);
    await hold(dir,false);
    const end=await snap();
    assert.ok((end.actors[0].x-start.actors[0].x)*(dir==='right'?1:-1)>20,dir);
    if(!n)assert.equal(end.audio.steps,start.audio.steps);
  };
  await walk('right',2);
  await page.click('#pauseButton');
  const paused=await snap();
  assert.ok(paused.paused);
  assert.equal(paused.audio.active,0);
  await page.waitForTimeout(140);
  assert.equal((await snap()).frame,paused.frame);
  await page.click('#resumeButton');
  await walk('left',2);
  await page.click('#soundButton');
  assert.equal((await snap()).audio.enabled,false);
  await walk('right',0);
  await page.click('#soundButton');
  assert.equal((await snap()).audio.enabled,true);
  await walk('left',1);
  const end=await snap(),steps=await page.evaluate(()=>window.played);
  assert.equal(steps.length,end.audio.steps);
  assert.ok(steps.every((v,i)=>!i||v.frame-steps[i-1].frame>=7));
  assert.deepEqual(end.errors,[]);
  await page.close();
  return {viewport,touch,reducedMotion:touch,target,stage,pausedAt:paused.frame,steps};
}

try{
  const page=await browser.newPage();
  await page.goto(base+'battle.css');
  await page.addScriptTag({url:base+'battle-audio.js'});
  const report=await page.evaluate(async({agents,sectors})=>{
    const rate=24000,lead=rate*.1,stride=rate*.35;
    const series=new Int16Array(2*stride*sectors.length);
    const signatures=new Set(),measures=[],costs=[];
    const db=x=>Math.round(20*Math.log10(x)*100)/100;
    for(const [k,stage]of sectors.entries()){
      const offline=new OfflineAudioContext(2,lead+2*stride*agents.length,rate);
      const bus=offline.createDynamicsCompressor(),out=offline.createGain();
      bus.threshold.value=-12;bus.knee.value=8;bus.ratio.value=5;bus.attack.value=.003;bus.release.value=.15;
      out.gain.value=.8;
      bus.connect(out);out.connect(offline.destination);
      let longest=0;
      for(const [i,id]of agents.entries())for(const [j,contact]of ['near','far'].entries()){
        const begin=performance.now();
        const b=VeilbreakAudio.stepBuffer(offline,id,stage,contact);
        costs.push(performance.now()-begin);
        if(!b||b.numberOfChannels!==1||b.sampleRate!==rate)throw Error('wrong format');
        longest=Math.max(longest,b.length/rate);
        const sha=await crypto.subtle.digest('SHA-256',b.getChannelData(0).buffer);
        signatures.add(Array.from(new Uint8Array(sha)).join('.'));
        const src=offline.createBufferSource(),stereo=offline.createStereoPanner();
        src.buffer=b;src.connect(stereo);stereo.connect(bus);
        src.start((lead+stride*(2*i+j))/rate);
      }
      const render=await offline.startRendering(),l=render.getChannelData(0),r=render.getChannelData(1);
      const peaks=[],levels=[];
      for(let j=0;j<2*agents.length;j++){
        let peak=0,power=0,tail=0;
        for(let i=0;i<stride;i++){
          const n=lead+j*stride+i,v=(l[n]+r[n])*.5;
          peak=Math.max(peak,Math.abs(v));power+=v*v;
          if(i>=stride-240)tail=Math.max(tail,Math.abs(v));
          if(Math.floor(j/2)===k%agents.length)series[(2*k+(j%2))*stride+i]=Math.round(v*32767);
        }
        if(!(peak>.02&&peak<.85&&power>0&&tail<1e-5))throw Error('invalid mix on '+stage);
        peaks.push(db(peak));levels.push(db(Math.sqrt(power/stride)));
      }
      measures.push({stage,contacts:peaks.length,longestMs:Math.round(longest*1000),
        minPeakDBFS:Math.min(...peaks),maxPeakDBFS:Math.max(...peaks),
        minRmsDBFS:Math.min(...levels),maxRmsDBFS:Math.max(...levels),
        excerptMs:k*700,agent:agents[k%agents.length]});
    }
    const chunks=[],bytes=new Uint8Array(series.buffer);
    for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    costs.sort((a,b)=>a-b);
    return {distinct:signatures.size,renderMsP95:+costs[Math.floor(.95*costs.length)].toFixed(2),
      measures,pcm:btoa(chunks.join(''))};
  },{agents,sectors});
  await page.close();
  const {pcm,...metrics}=report;
  assert.equal(metrics.distinct,400);
  const desktop=await battle(false);
  const touch=await battle(true);
  assert.deepEqual(errors,[]);
  const summary={chromium:browser.version(),sourceSHA256:createHash('sha256').update(script).digest('hex'),
    actors:agents.length,stages:sectors.length,...metrics,desktop,touch,errors};
  if(process.argv.includes('--write')){
    const clip=spawnSync('ffmpeg',['-v','error','-f','s16le','-ar','24000','-ac','1','-i','pipe:0',
      '-codec:a','libmp3lame','-b:a','96k','-f','mp3','pipe:1'],{input:Buffer.from(pcm,'base64')});
    assert.equal(clip.status,0,clip.stderr?.toString());
    await writeFile(new URL('footsteps.mp3',import.meta.url),clip.stdout);
    await writeFile(new URL('audit.json',import.meta.url),JSON.stringify(summary,null,2)+'\n');
  }
  console.log({desktop,touch,distinct:metrics.distinct,renderMsP95:metrics.renderMsP95,
    peakDBFS:Math.max(...metrics.measures.map(r=>r.maxPeakDBFS))});
}finally{await browser.close();server.close()}
