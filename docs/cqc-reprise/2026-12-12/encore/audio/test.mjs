/* Run from any directory with Playwright, Chromium and ffmpeg available. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium } from '../../scale/archive/local-browser.mjs';

const dir = import.meta.dirname, base = path.resolve(dir, '../../../../../public/cqc');
const audio = await readFile(path.join(base,'originals/veilbreak/battle-audio.js'), 'utf8');
const finale = await readFile(path.join(base,'originals/veilbreak/battle-finale.js'), 'utf8');
const story = await readFile(path.join(base,'originals/veilbreak/story-music.js'), 'utf8');
const data = JSON.parse(await readFile(path.join(base,'data/veilbreak-content.json'), 'utf8'));
const agents = data.fighters.map(f=>({id:f.id, neutralisations:f.neutralisations}));
const opponents = ['human','machine'].map(kind=>data.bosses.find(b=>b.visual.kind===kind));
const motifs = new Map(Array.from(story.matchAll(/\['(vb_\w+)',\[(\d+,\d+,\d+)\]\]/g), m=>[m[1],m[2]]));
assert.equal(agents.length,10);
for (const {id,neutralisations} of agents) {
  assert.equal(neutralisations.length,3);
  assert.ok(motifs.has(id) && audio.includes("['"+id+"', [["+motifs.get(id)+"],"), id+' motif');
}

const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e=>errors.push(String(e)));
  await page.route('http://127.0.0.1/encore', r=>r.fulfill({
    contentType:'text/html', body:'<!doctype html><button id="sfx">SON</button>'
  }));
  await page.goto('http://127.0.0.1/encore');
  await page.addScriptTag({content:audio});
  await page.addScriptTag({content:finale});
  const idle = await page.evaluate(()=>{
    window.mixer = VeilbreakAudio.create(document.getElementById('sfx'));
    window.cue = (beat='start')=>mixer.finalCue('vb_latch',0,false,beat);
    return [cue(),mixer.snapshot().context];
  });
  assert.deepEqual(idle,[false,'idle']);
  await page.keyboard.press('a');
  await page.waitForFunction(()=>mixer.snapshot().context==='running',null,{timeout:5000});
  const live = await page.evaluate(async()=>{
    const check = (v,m)=>{if(!v)throw Error(m)};
    for (const invalid of [['unknown',0,false,'start'],['vb_latch',-1,false,'start'],
      ['vb_latch',3,false,'start'],['vb_latch',.5,true,'start'],['vb_latch',1,1,'contact'],
      ['vb_latch',0,true,'end']]) check(!mixer.finalCue(...invalid),'invalid cue accepted');
    const t = performance.now(), at = ms=>new Promise(r=>setTimeout(r,ms-performance.now()+t));
    const calls = [];
    for (const [ms,beat] of [[0,'start'],[960,'contact'],[2150,'release']]) {
      await at(ms);
      calls.push(Math.round(performance.now()-t));
      check(cue(beat),beat);
      check(mixer.snapshot().active===1, 'overlap at '+beat);
    }
    await at(3290);
    check(mixer.snapshot().active===0 && mixer.snapshot().finalCues===3,'live completion');
    check(cue() && mixer.snapshot().active===1,'restart');
    mixer.silence();
    check(mixer.snapshot().active===0 && cue(),'skip and restart');
    const button=document.getElementById('sfx');
    button.click();
    check(mixer.snapshot().active===0 && !cue() && button.getAttribute('aria-pressed')==='false','mute');
    button.click();
    function profile(masterVolume,sfxVolume) {
      const key='cqc-v044-profile';
      localStorage.setItem(key,JSON.stringify({settings:{masterVolume,sfxVolume}}));
      dispatchEvent(new StorageEvent('storage',{key}));
    }
    profile(50,25);
    check(mixer.snapshot().volume===.125 && cue('release'),'gain');
    profile(0,100);
    check(!cue() && mixer.snapshot().active===0 && button.disabled,'master off');
    profile(100,0);
    check(!cue() && button.disabled,'effects off');
    profile(100,100);
    check(cue(),'unmute');
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    check(!cue() && mixer.snapshot().active===0,'hidden');
    delete document.hidden;
    check(cue(),'visible');
    dispatchEvent(new PageTransitionEvent('pagehide'));
    check(!cue() && mixer.snapshot().active===0,'pagehide');
    return {startTimesMs:calls,ending:mixer.snapshot()};
  });

  // Exercise the real DSP graph, including compression and gain. Only the
  // scheduling clock differs, to render 192 seconds without waiting for them.
  const result = await page.evaluate(async({agents,opponents,audio})=>{
    const load = new Function('globalThis',audio);
    const rate=24000, frames=3.2*rate, cuts=[0,.96,2.15,3.2];
    const sample=new Int16Array(agents.length*frames*2), rows=[], times=[], digests=new Set();
    const flags=['start','contact','release'];
    const db = value=>Math.round(20*Math.log10(value)*100)/100;
    const digest = async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
      n=>n.toString(16).padStart(2,'0')).join('');
    for (const [a,agent] of agents.entries()) for (let index=0;index<3;index++) for (const machine of [false,true]) {
      const shot=VeilbreakFinale.plan(agent,opponents[Number(machine)],index);
      if(!shot || shot.machine!==machine || shot.index!==index ||
        shot.winner.id!==agent.id || shot.action.id!==agent.neutralisations[index].id) throw Error('invalid plan');
      const offline=new OfflineAudioContext(2,frames,rate);
      const played=[], listeners={};
      let now=0;
      const root={
        document:{hidden:false,addEventListener(){}},
        addEventListener(type,fn){listeners[type]=fn},
        localStorage:{getItem:key=>key==='cqc-v044-profile'?JSON.stringify({settings:{masterVolume:100,sfxVolume:100}}):null},
        AudioContext:class {
          sampleRate=rate;
          state='running';
          destination=offline.destination;
          get currentTime(){return now}
          createBuffer(...args){return offline.createBuffer(...args)}
          createBufferSource(){
            const src=offline.createBufferSource(), start=src.start.bind(src);
            src.start=()=>{played.push(src.buffer); start(now)};
            return src;
          }
          createDynamicsCompressor(){return offline.createDynamicsCompressor()}
          createGain(){return offline.createGain()}
        }
      };
      load(root);
      const s=root.VeilbreakAudio.create();
      s.unlock();
      // Render up to the next beat before calling the visual callback.
      const pauses=cuts.slice(1,3).map(at=>offline.suspend(at));
      let complete;
      for (const [i,beat] of flags.entries()) {
        if(i) await pauses[i-1];
        now=cuts[i];
        const t=performance.now();
        if (!s.finalCue(shot.winner.id,shot.index,shot.machine,beat)) throw Error('missing '+beat);
        times.push(performance.now()-t);
        if (s.finalCue(shot.winner.id,shot.index,shot.machine,beat)) throw Error('duplicate '+beat);
        const b=played[i];
        if (b.numberOfChannels!==2 || b.duration>cuts[i+1]-now) throw Error('format or duration');
        const pcm=new Float32Array(b.length*2);
        b.copyFromChannel(pcm.subarray(0,b.length),0);
        b.copyFromChannel(pcm.subarray(b.length),1);
        digests.add(await digest(pcm.buffer));
        if(i) await offline.resume();
        else complete=offline.startRendering();
      }
      const rendered=await complete;
      const l=rendered.getChannelData(0), r=rendered.getChannelData(1);
      const excerpt=index===a%3 && machine===!!(a%2);
      let energy=0, peak=0, tail=0, side=0;
      const power=[0,0,0];
      for (let i=0;i<frames;i++) {
        const p=(l[i]**2+r[i]**2)/2, d=Math.max(Math.abs(l[i]),Math.abs(r[i]));
        peak=Math.max(peak,d);energy+=p;side+=(l[i]-r[i])**2;
        power[i<cuts[1]*rate?0:i<cuts[2]*rate?1:2]+=p;
        if(i>=frames-.01*rate)tail=Math.max(tail,d);
        if(excerpt){
          sample[2*(a*frames+i)]=Math.round(l[i]*32767);
          sample[2*(a*frames+i)+1]=Math.round(r[i]*32767);
        }
      }
      if(!(energy>0 && peak<.97 && tail<1e-5 && side>.001*energy && power.every(v=>v>0))) {
        throw Error(JSON.stringify({id:agent.id,index,machine,energy,peak,tail,side,power}));
      }
      rows.push({id:agent.id,index,name:shot.action.name,machine,excerptAt:excerpt?a*3200:null,
        peakDBFS:db(peak),rmsDBFS:db(Math.sqrt(energy/frames)),stereoDeltaDB:db(Math.sqrt(side/energy)),
        beatRmsDBFS:power.map((v,i)=>db(Math.sqrt(v/((cuts[i+1]-cuts[i])*rate)))),
        sha256Left:await digest(l.buffer)});
    }
    times.sort((a,b)=>a-b);
    const bytes=new Uint8Array(sample.buffer),chunks=[];
    for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    return {rows,encoded:btoa(chunks.join('')),distinctBuffers:digests.size,renderMsP95:+times[Math.floor(.95*times.length)].toFixed(2)};
  }, {agents,opponents,audio});
  const {rows,encoded,distinctBuffers,renderMsP95}=result;
  assert.deepEqual(errors,[]);
  assert.equal(rows.length,60);
  assert.equal(new Set(rows.map(r=>r.sha256Left)).size,60);
  assert.equal(distinctBuffers,180);
  const clip=spawnSync('ffmpeg',['-v','error','-f','s16le','-ar','24000','-ac','2','-i','pipe:0',
    '-codec:a','libmp3lame','-b:a','96k','-f','mp3','pipe:1'],{input:Buffer.from(encoded,'base64')});
  assert.equal(clip.status,0,clip.stderr?.toString());
  const range=key=>[Math.min(...rows.map(r=>r[key])),Math.max(...rows.map(r=>r[key]))];
  const summary={chromium:browser.version(),live,uniqueSequences:rows.length,distinctBuffers,
    renderMsP95,peakDBFS:range('peakDBFS'),rmsDBFS:range('rmsDBFS'),sourceSHA256:createHash('sha256').update(audio).digest('hex')};
  await writeFile(path.join(dir,'signatures.mp3'),clip.stdout);
  await writeFile(path.join(dir,'audit.json'),JSON.stringify({...summary,rows},null,2)+'\n');
  console.log(summary);
} finally {
  await browser.close();
}
