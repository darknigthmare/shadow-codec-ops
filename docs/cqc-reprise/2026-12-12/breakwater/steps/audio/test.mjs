/* Capture each real plate cue in Chromium, then remeasure the centred mix.
   The earlier proof and listening sample remain unchanged in tide/audio. */
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from '../../../scale/archive/local-browser.mjs';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const previous=JSON.parse(await read('../../../tide/audio/audit.json'));
const source=await read('../../../../../../public/cqc/originals/veilbreak/battle-audio.js');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('http://127.0.0.1/plates',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await page.goto('http://127.0.0.1/plates');
  await page.addScriptTag({content:source});
  await page.evaluate(()=>{
    localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{masterVolume:100,sfxVolume:100}}));
    const Context=AudioContext;
    window.voices=[];
    window.AudioContext=class extends Context{
      constructor(options){super({...options,sampleRate:48000})}
      createBufferSource(){
        const src=super.createBufferSource(),start=src.start.bind(src);
        src.start=(...args)=>{voices.push([src.buffer,src.playbackRate.value]);start(...args)};
        return src;
      }
    };
    window.mixer=VeilbreakAudio.create();
  });
  await page.keyboard.press('a');
  await page.waitForFunction(()=>mixer.snapshot().context==='running');
  const rows=await page.evaluate(async list=>{
    for(const {id,index,event} of list)if(!mixer.panelCue(id,index,event))throw Error(id);
    const rate=48000,stride=rate*.35,lead=rate*.1;
    const ctx=new OfflineAudioContext(2,lead+stride*list.length,rate);
    const bus=ctx.createDynamicsCompressor(),out=ctx.createGain();
    bus.threshold.value=-12;bus.knee.value=8;bus.ratio.value=5;bus.attack.value=.003;bus.release.value=.15;
    out.gain.value=.8;
    bus.connect(out);out.connect(ctx.destination);
    const rows=[];
    for(const [i,[buffer,pitch]]of voices.entries()){
      const {id,index,event}=list[i];
      const src=ctx.createBufferSource(),pan=ctx.createStereoPanner();
      src.buffer=buffer;
      src.playbackRate.value=pitch;
      src.connect(pan);pan.connect(bus);src.start((lead+stride*i)/rate);
      const digest=await crypto.subtle.digest('SHA-256',buffer.getChannelData(0).buffer);
      const sha256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      rows.push({id,index,event,startMs:i*350,durationMs:Math.round(buffer.duration*1000),sha256});
    }
    const pcm=await ctx.startRendering(),l=pcm.getChannelData(0),r=pcm.getChannelData(1);
    const db=x=>Math.round(20*Math.log10(x)*100)/100;
    for(const [j,row]of rows.entries()){
      let peak=0,power=0;
      for(let i=0;i<stride;i++){
        const n=lead+j*stride+i;
        peak=Math.max(peak,Math.abs(l[n]),Math.abs(r[n]));
        power+=((l[n]+r[n])*.5)**2;
      }
      Object.assign(row,{peakDBFS:db(peak),windowRmsDBFS:db(Math.sqrt(power/stride))});
    }
    return rows;
  },previous.rows);
  await page.waitForFunction(()=>mixer.snapshot().active===0);
  const live=await page.evaluate(()=>mixer.snapshot());
  assert.equal(live.panelCues,12);
  assert.equal(live.steps,0);
  assert.deepEqual(rows,previous.rows);
  assert.deepEqual(errors,[]);
  const report={chromium:browser.version(),sourceSHA256:createHash('sha256').update(source).digest('hex'),
    previousSHA256:previous.sourceSHA256,live,peakDBFS:Math.max(...rows.map(r=>r.peakDBFS)),errors,rows};
  if(process.argv.includes('--write'))await writeFile(new URL('audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  console.log('12 unchanged plate buffers and mix measurements',report.sourceSHA256);
}finally{await browser.close()}
