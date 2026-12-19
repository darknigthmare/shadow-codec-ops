/* Chromium test of the six panel releases and contacts. --write also saves
   the measured levels and a short demonstration, outside the game's assets. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { chromium } from '../../scale/archive/local-browser.mjs';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const audio=await readFile(new URL('originals/veilbreak/battle-audio.js',root),'utf8');
const catalog=JSON.parse(await readFile(new URL('data/veilbreak-content.json',root)));
const ids=['vb_boss_stilt_04','vb_boss_drydock_goliath','vb_boss_custodian_k8'];
for(const id of ids)assert.ok(catalog.bosses.some(f=>f.id===id&&f.visual.kind==='machine'));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('http://127.0.0.1/panels',route=>route.fulfill({
    contentType:'text/html',body:'<!doctype html><button id="sfx">SON</button>'}));
  await page.goto('http://127.0.0.1/panels');
  await page.addScriptTag({content:audio});
  const idle=await page.evaluate(([id])=>{
    window.mixer=VeilbreakAudio.create(document.getElementById('sfx'));
    window.cue=(i=0,event='release')=>mixer.panelCue(id,i,event);
    return [cue(),mixer.snapshot().context];
  },ids);
  assert.deepEqual(idle,[false,'idle']);
  await page.keyboard.press('a');
  await page.waitForFunction(()=>mixer.snapshot().context==='running',null,{timeout:5000});
  const live=await page.evaluate(async ids=>{
    const check=(v,m)=>{if(!v)throw Error(m)};
    const button=document.getElementById('sfx');
    check(!mixer.panelCue('vb_latch',0,'land')&&!cue('1')&&!cue(2)&&!cue(-1)&&!cue(1,'hit'),'unknown event');
    check(cue(0)&&cue(1)&&mixer.snapshot().active===2,'two panels');
    mixer.silence();
    check(!mixer.snapshot().active&&cue(0,'land'),'silence');
    button.click();
    check(!mixer.snapshot().active&&!cue()&&localStorage.getItem('cqc.veilbreak.sfx.v1')==='off','mute');
    button.click();
    const settings=(masterVolume,sfxVolume)=>{
      const key='cqc-v044-profile';
      localStorage.setItem(key,JSON.stringify({settings:{masterVolume,sfxVolume}}));
      dispatchEvent(new StorageEvent('storage',{key}));
    };
    settings(0,100);check(!cue(),'master mute');
    settings(100,0);check(!cue(),'effects mute');
    settings(60,25);check(mixer.snapshot().volume===.15,'volume');
    const before=mixer.snapshot().panelCues;
    for(const id of ids)for(const i of [0,1])for(const event of ['release','land'])
      check(mixer.panelCue(id,i,event),id);
    check(mixer.snapshot().panelCues===before+12&&mixer.snapshot().active<=12,'voice limit');
    await new Promise(resolve=>setTimeout(resolve,480));
    check(!mixer.snapshot().active,'natural release');
    check(cue(),'visibility start');
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    check(!cue()&&!mixer.snapshot().active,'hidden');
    delete document.hidden;
    check(cue(),'visible');
    dispatchEvent(new PageTransitionEvent('pagehide'));
    check(!cue()&&!mixer.snapshot().active,'unload');
    return mixer.snapshot();
  },ids);

  // The mixer uses Chromium's own filters, panner, buffer sources and gain.
  // Virtual time only spaces out the events in the listening sample.
  const result=await page.evaluate(async({audio,ids})=>{
    // The combat bus is already open by the time an armour panel falls.
    // Give the compressor 100 ms of silence and drop it before export.
    const rate=48000,stride=rate*.35,lead=rate*.1;
    const context=new OfflineAudioContext(2,lead+stride*12,rate),sources=[];
    let now=0;
    class Device{
      sampleRate=rate;
      destination=context.destination;
      state='running';
      get currentTime(){return now}
      createDynamicsCompressor(){return context.createDynamicsCompressor()}
      createGain(){return context.createGain()}
      createStereoPanner(){return context.createStereoPanner()}
      createBuffer(...args){return context.createBuffer(...args)}
      createBufferSource(){
        const src=context.createBufferSource(),start=src.start.bind(src);
        src.start=()=>{sources.push(src.buffer);start(now)};
        return src;
      }
    }
    const root={AudioContext:Device,document:{hidden:false,addEventListener(){}},addEventListener(){},
      localStorage:{getItem:k=>k==='cqc-v044-profile'?JSON.stringify({settings:{masterVolume:100,sfxVolume:100}}):null}};
    new Function('globalThis',audio)(root);
    const s=root.VeilbreakAudio.create(),rows=[];
    s.unlock();
    for(const id of ids)for(const index of [0,1])for(const event of ['release','land']){
      now=(lead+rows.length*stride)/rate;
      if(!s.panelCue(id,index,event)||s.panelCue(id,index,event))throw Error('missing or duplicate');
      const b=sources.at(-1),pcm=b.getChannelData(0);
      if(b.duration>.25||b.numberOfChannels!==1||pcm[0]!==0||pcm.at(-1)!==0)throw Error('invalid envelope');
      const sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pcm.buffer)),
        n=>n.toString(16).padStart(2,'0')).join('');
      rows.push({id,index,event,startMs:rows.length*350,durationMs:Math.round(b.duration*1000),sha256});
    }
    const rendered=await context.startRendering(),sample=new Int16Array(rendered.length-lead);
    const left=rendered.getChannelData(0),right=rendered.getChannelData(1);
    const db=x=>Math.round(20*Math.log10(x)*100)/100;
    for(const [j,row] of rows.entries()){
      let peak=0,energy=0,tail=0;
      for(let i=0;i<stride;i++){
        const n=lead+j*stride+i,value=(left[n]+right[n])*.5;
        sample[n-lead]=Math.round(value*32767);
        peak=Math.max(peak,Math.abs(left[n]),Math.abs(right[n]));
        energy+=value**2;
        if(i>stride-480)tail=Math.max(tail,Math.abs(value));
      }
      if(!(peak>.03&&peak<.95&&energy>0&&tail<1e-6))throw Error('invalid mix '+row.id);
      Object.assign(row,{peakDBFS:db(peak),windowRmsDBFS:db(Math.sqrt(energy/stride))});
    }
    const bytes=new Uint8Array(sample.buffer),chunks=[];
    for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    return {rows,pcm:btoa(chunks.join(''))};
  },{audio,ids});
  const {rows}=result;
  assert.equal(rows.length,12);
  assert.equal(new Set(rows.map(r=>r.sha256)).size,12);
  assert.deepEqual(errors,[]);
  const summary={chromium:browser.version(),sourceSHA256:createHash('sha256').update(audio).digest('hex'),
    live,peakDBFS:Math.max(...rows.map(r=>r.peakDBFS)),errors,rows};
  if(process.argv.includes('--write')){
    const clip=spawnSync('ffmpeg',['-v','error','-f','s16le','-ar','48000','-ac','1','-i','pipe:0',
      '-codec:a','libmp3lame','-b:a','112k','-f','mp3','pipe:1'],{input:Buffer.from(result.pcm,'base64')});
    assert.equal(clip.status,0,clip.stderr?.toString());
    await writeFile(new URL('panels.mp3',import.meta.url),clip.stdout);
    await writeFile(new URL('audit.json',import.meta.url),JSON.stringify(summary,null,2)+'\n');
  }
  console.table(rows.map(({sha256,...row})=>row));
}finally{await browser.close();}
