/* Capture each original call from Web Audio, then replay it through the
   compressor at centre for comparable level measurements. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from '../../scale/archive/local-browser.mjs';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const data=JSON.parse(await readFile(new URL('data/veilbreak-content.json',root),'utf8'));
const source=await readFile(new URL('originals/veilbreak/battle-audio.js',root),'utf8');
const machine='vb_boss_stilt_04';
assert.ok(data.bosses.some(f=>f.id===machine));
const requests=[...data.fighters.map(f=>f.id),machine].flatMap(id=>
  ['intro','taunt','win','outro','win','outro'].map((kind,i)=>({kind,id,cpu:i>3})));
requests.push({kind:'draw',id:null,cpu:false});
const excerpt=[0,1,2,3,7,13,19,25,31,37,43,49,55,66,64,65];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('http://127.0.0.1/cadence',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><button id="fx"></button>'}));
  await page.goto('http://127.0.0.1/cadence');
  await page.addScriptTag({content:source});
  await page.evaluate(()=>{
    localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{masterVolume:100,sfxVolume:100}}));
    window.voices=[];
    window.AudioContext=class extends AudioContext{
      constructor(options){super({...options,sampleRate:48000})}
      createGain(){return window.output=super.createGain()}
      createBufferSource(){
        const src=super.createBufferSource(),start=src.start.bind(src);
        src.start=(...args)=>{voices.push([src.buffer,src.playbackRate.value]);start(...args)};
        return src;
      }
    };
    window.mixer=VeilbreakAudio.create(document.getElementById('fx'));
  });
  assert.equal(await page.evaluate(()=>mixer.cue('draw',null)),false);
  await page.keyboard.press('a');
  await page.waitForFunction(()=>mixer.snapshot().context==='running');
  const {rows,pcm,live}=await page.evaluate(async({requests,excerpt})=>{
    const rate=24000,stride=rate*.9;
    const ctx=new OfflineAudioContext(2,stride*requests.length,rate);
    const bus=ctx.createDynamicsCompressor(),out=ctx.createGain();
    bus.threshold.value=-12;bus.knee.value=8;bus.ratio.value=5;bus.attack.value=.003;bus.release.value=.15;
    out.gain.value=output.gain.value;
    bus.connect(out);out.connect(ctx.destination);
    const rows=[];
    for(const [i,row] of requests.entries()){
      const {kind,id,cpu}=row;
      const subject=id?{f:{id},ai:cpu,x:640,slot:cpu?1:0}:null;
      if(!mixer.cue(kind,subject)||mixer.cue(kind,subject)||voices.length!==i+1)throw Error('Cue '+i);
      const [buffer,pitch]=voices[i];
      mixer.silence();
      if(buffer.numberOfChannels!==1||buffer.sampleRate!==rate||pitch!==1)throw Error('Format');
      const samples=buffer.getChannelData(0);
      if(samples[0]!==0||Math.abs(samples.at(-1))>1e-5||!samples.every(Number.isFinite))throw Error('Continuity');
      const digest=await crypto.subtle.digest('SHA-256',samples.buffer);
      const sha256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      const src=ctx.createBufferSource(),pan=ctx.createStereoPanner();
      src.buffer=buffer;
      src.connect(pan);pan.connect(bus);src.start(stride*i/rate);
      rows.push({...row,durationMs:Math.round(buffer.duration*1000),sha256});
    }
    const result=await ctx.startRendering(),l=result.getChannelData(0),r=result.getChannelData(1);
    const mix=new Int16Array(excerpt.length*stride);
    const db=x=>Math.round(20*Math.log10(x)*100)/100;
    for(const [j,row]of rows.entries()){
      let peak=0,power=0,tail=0;
      const example=excerpt.indexOf(j);
      if(example>=0)row.excerptMs=example*900;
      for(let i=0;i<stride;i++){
        const n=j*stride+i,v=(l[n]+r[n])*.5;
        peak=Math.max(peak,Math.abs(v));
        power+=v*v;
        if(i>stride-240)tail=Math.max(tail,Math.abs(v));
        if(example>=0)mix[example*stride+i]=Math.round(v*32767);
      }
      if(!(peak>.04&&peak<.85&&power>0&&tail<1e-5))throw Error('Invalid mix '+j);
      Object.assign(row,{peakDBFS:db(peak),windowRmsDBFS:db(Math.sqrt(power/stride))});
    }
    const bytes=new Uint8Array(mix.buffer),chunks=[];
    for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    return {rows,pcm:btoa(chunks.join('')),live:mixer.snapshot()};
  },{requests,excerpt});
  assert.equal(rows.length,67);
  assert.equal(new Set(rows.map(r=>r.sha256)).size,67);
  assert.ok(rows.every(r=>r.durationMs<({intro:40/60,taunt:.5,win:55/60,outro:35/60,draw:55/60})[r.kind]*1000));
  assert.deepEqual(live.cadence,{intro:11,taunt:11,win:22,outro:22,draw:1});
  assert.equal(live.active,0);
  assert.deepEqual(errors,[]);
  const report={chromium:browser.version(),sourceSHA256:createHash('sha256').update(source).digest('hex'),
    live,peakDBFS:Math.max(...rows.map(r=>r.peakDBFS)),reducedMotion:true,excerptMs:excerpt.length*900,errors,rows};
  if(process.argv.includes('--write')){
    const clip=execFileSync('ffmpeg',['-v','error','-f','s16le','-ar','24000','-ac','1','-i','pipe:0',
      '-codec:a','libmp3lame','-b:a','96k','-f','mp3','pipe:1'],{input:Buffer.from(pcm,'base64')});
    await writeFile(new URL('cadence.mp3',import.meta.url),clip);
    await writeFile(new URL('audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  }
  console.log({peakDBFS:report.peakDBFS,calls:live.cadence,samples:rows.length,errors});
}finally{await browser.close()}
