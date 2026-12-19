/* Capture each in-flight sound, replay the graph in isolation and measure it.
   --write produces the JSON and the short comparison clip. */
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium } from '../../scale/archive/local-browser.mjs';

const source=await readFile(new URL('../../../../../public/cqc/originals/veilbreak/battle-audio.js',import.meta.url),'utf8');
const rigs=['vb_boss_stilt_04','vb_boss_drydock_goliath','vb_boss_custodian_k8'];
const cues=rigs.flatMap(id=>[0,1].flatMap(index=>[false,true].map(guarded=>({id,index,guarded}))));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('http://127.0.0.1/surge',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><button id="fx"></button>'}));
  await page.goto('http://127.0.0.1/surge');
  await page.addScriptTag({content:source});
  assert.equal(await page.evaluate(id=>{
    const key='cqc-v044-profile';
    window.settings=(masterVolume,sfxVolume)=>{
      localStorage.setItem(key,JSON.stringify({settings:{masterVolume,sfxVolume}}));
      dispatchEvent(new StorageEvent('storage',{key}));
    };
    settings(100,100);
    const Native=AudioContext;
    window.voices=[];
    window.AudioContext=class extends Native{
      constructor(options){super({...options,sampleRate:48000})}
      createGain(){return window.output=super.createGain()}
      createBufferSource(){
        const src=super.createBufferSource(),start=src.start.bind(src);
        src.start=(...args)=>{voices.push([src.buffer,src.playbackRate.value]);start(...args)};
        return src;
      }
    };
    window.mixer=VeilbreakAudio.create(document.getElementById('fx'));
    return mixer.debrisCue(id,0,false);
  },rigs[0]),false);
  await page.keyboard.press('a');
  await page.waitForFunction(()=>mixer.snapshot().context==='running');
  const {rows,pcm}=await page.evaluate(async list=>{
    for(const {id,index,guarded} of list){
      if(!mixer.debrisCue(id,index,guarded))throw Error(id);
      if(mixer.debrisCue(id,index,guarded))throw Error('Repeated contact');
    }
    const rate=48000,stride=rate*.35,lead=rate*.1;
    const ctx=new OfflineAudioContext(2,lead+stride*list.length,rate);
    const bus=ctx.createDynamicsCompressor(),out=ctx.createGain();
    bus.threshold.value=-12;bus.knee.value=8;bus.ratio.value=5;bus.attack.value=.003;bus.release.value=.15;
    out.gain.value=output.gain.value;
    bus.connect(out);out.connect(ctx.destination);
    const rows=[];
    for(const [i,[buffer,pitch]]of voices.entries()){
      const src=ctx.createBufferSource(),pan=ctx.createStereoPanner();
      src.buffer=buffer;
      src.playbackRate.value=pitch;
      src.connect(pan);pan.connect(bus);src.start((lead+stride*i)/rate);
      const samples=buffer.getChannelData(0);
      if(buffer.numberOfChannels!==1||buffer.sampleRate!==rate||samples[0]!==0||Math.abs(samples.at(-1))>1e-5)
        throw Error('Invalid signal');
      const digest=await crypto.subtle.digest('SHA-256',samples.buffer);
      const sha256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      rows.push({...list[i],startMs:i*350,durationMs:Math.round(buffer.duration*1000),sha256});
    }
    const rendered=await ctx.startRendering(),l=rendered.getChannelData(0),r=rendered.getChannelData(1);
    const mix=new Int16Array(rows.length*stride);
    const db=x=>Math.round(20*Math.log10(x)*100)/100;
    for(const [j,row]of rows.entries()){
      let peak=0,power=0,last=0,delta=0,tail=0;
      for(let i=0;i<stride;i++){
        const n=lead+j*stride+i,v=(l[n]+r[n])*.5;
        peak=Math.max(peak,Math.abs(v));
        power+=v*v;delta+=(v-last)**2;last=v;
        if(i>stride-480)tail=Math.max(tail,Math.abs(v));
        mix[j*stride+i]=Math.round(v*32767);
      }
      if(!(peak>.05&&peak<.85&&power>0&&tail<1e-5))throw Error('Invalid mix');
      Object.assign(row,{peakDBFS:db(peak),windowRmsDBFS:db(Math.sqrt(power/stride)),differenceRatio:+Math.sqrt(delta/power).toFixed(4)});
    }
    const bytes=new Uint8Array(mix.buffer),chunks=[];
    for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    return {rows,pcm:btoa(chunks.join(''))};
  },cues);
  await page.waitForFunction(()=>mixer.snapshot().active===0);
  const live=await page.evaluate(()=>mixer.snapshot());
  assert.equal(live.debrisCues,12);
  assert.equal(live.panelCues,0);
  assert.equal(live.cues,12);
  assert.equal(new Set(rows.map(r=>r.sha256)).size,12);
  for(let i=0;i<12;i+=2){
    assert.ok(rows[i+1].differenceRatio>rows[i].differenceRatio,JSON.stringify(rows.slice(i,i+2)));
    assert.ok(Math.abs(rows[i+1].windowRmsDBFS-rows[i].windowRmsDBFS)<6);
  }
  const checks=await page.evaluate(id=>{
    const results=[];
    function check(ok,name){if(!ok)throw Error(name);results.push(name)}
    const fire=()=>mixer.debrisCue(id,0,false);
    check(!mixer.debrisCue('unknown',0,false)&&!mixer.debrisCue(id,2,true)&&
      !mixer.debrisCue(id,0,1)&&!mixer.panelCue(id,0,'brush'),'Contrats séparés');
    settings(50,40);
    check(Math.abs(output.gain.value-.16)<1e-6&&fire(),'Volume du profil');
    settings(100,0);
    check(!mixer.snapshot().active&&!fire(),'Effets à zéro');
    settings(0,100);
    check(!fire(),'Volume général à zéro');
    settings(100,100);
    check(fire()&&voices.at(-1)[0]===voices[0][0],'Réutilisation du tampon');
    document.getElementById('fx').click();
    check(!mixer.snapshot().active&&!fire(),'Bouton muet');
    document.getElementById('fx').click();
    check(fire()&&mixer.panelCue(id,0,'land')&&mixer.snapshot().active===2,'Contact puis arrivée au sol');
    mixer.silence();
    check(!mixer.snapshot().active,'Pause');
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    check(!fire(),'Onglet caché');
    delete document.hidden;
    check(fire(),'Reprise');
    dispatchEvent(new PageTransitionEvent('pagehide'));
    check(!fire()&&!mixer.snapshot().active,'Sortie');
    return results;
  },rigs[0]);
  assert.deepEqual(errors,[]);
  const report={chromium:browser.version(),sourceSHA256:createHash('sha256').update(source).digest('hex'),
    live,peakDBFS:Math.max(...rows.map(r=>r.peakDBFS)),reducedMotion:true,checks,errors,rows};
  if(process.argv.includes('--write')){
    const clip=execFileSync('ffmpeg',['-v','error','-f','s16le','-ar','48000','-ac','1','-i','pipe:0',
      '-codec:a','libmp3lame','-b:a','128k','-f','mp3','pipe:1'],{input:Buffer.from(pcm,'base64')});
    await writeFile(new URL('contacts.mp3',import.meta.url),clip);
    await writeFile(new URL('audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  }
  console.log({contacts:live.debrisCues,peakDBFS:report.peakDBFS,checks:checks.length,errors});
}finally{await browser.close()}
