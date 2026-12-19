/* Capture each real wind-up through the dojo. Re-render the captured PCM
   at centre for a level comparison. No simulation events are injected. */
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium,server } from '../../scale/archive/local-browser.mjs';

const cqc=new URL('../../../../../public/cqc/',import.meta.url);
const source=await readFile(new URL('originals/veilbreak/battle-audio.js',cqc));
const db=JSON.parse(await readFile(new URL('data/veilbreak-content.json',cqc)));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
const errors=[],rows=[],clips=[];
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
    localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{masterVolume:100,sfxVolume:100}}));
    window.AudioContext=class extends AudioContext{
      constructor(options){super({...options,sampleRate:48000})}
    };
    window.voices=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      const s=window.VeilbreakBattle?.snapshot();
      if(s?.phase==='fight')voices.push({buffer:this.buffer,rate:this.playbackRate.value,
        frame:s.frame,slot:s.actors[0].attack,pose:s.actors[0].pose,starts:s.metrics.start,activations:s.metrics.activate||0});
      return start.apply(this,args);
    };
  });
  const snapshot=()=>page.evaluate(()=>VeilbreakBattle.snapshot());
  for(const [k,fighter]of db.fighters.entries()){
    const id=fighter.id;
    const reduced=!!(k%2);
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
    const query=new URLSearchParams({mode:'training',fighterId:id,
      opponentId:db.fighters[(k+1)%10].id,stageId:db.stages[k].id});
    const costume=fighter.costumes[k%8].id;
    query.set('costume',costume);
    await page.goto(base+'battle.html?'+query);
    await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.phase==='fight',null,{timeout:25000});
    assert.equal((await snapshot()).actors[0].id,id);
    assert.equal((await snapshot()).actors[0].sprite,fighter.costumes[k%8].sprite);
    for(const slot of id==='vb_switchback'?['low','specialDown']:['low']){
      const def=fighter.combat.moves[slot];
      await page.keyboard.down('s');
      await page.waitForFunction(()=>VeilbreakBattle.snapshot().audio.context==='running');
      const before=await snapshot();
      await page.evaluate(()=>voices.length=0);
      await page.keyboard.press(slot==='low'?'j':'i');
      await page.waitForFunction(n=>VeilbreakBattle.snapshot().audio.lowCues>n,before.audio.lowCues,{timeout:4000});
      await page.keyboard.up('s');
      await page.waitForFunction(()=>!VeilbreakBattle.snapshot().actors[0].attack,null,{timeout:6000});
      const after=await snapshot();
      assert.equal(after.audio.lowCues-before.audio.lowCues,1,id+' '+slot);
      assert.equal(after.audio.cues-before.audio.cues,1,id+' duplicate sound');
      assert.equal(after.metrics.start-(before.metrics.start||0),1);
      assert.equal(after.metrics.activate-(before.metrics.activate||0),1);
      assert.deepEqual(after.errors,[]);
      const sample=await page.evaluate(async()=>{
        if(voices.length!==1)throw Error('Multiple sources '+voices.length);
        const {buffer,rate,frame,slot,pose,starts,activations}=voices[0];
        const hz=48000,stride=hz*.4;
        if(buffer.numberOfChannels!==1||buffer.sampleRate!==hz)throw Error('Incorrect sample format');
        const samples=buffer.getChannelData(0);
        if(samples[0]!==0||Math.abs(samples.at(-1))>1e-5)throw Error('Discontinuity');
        const hash=await crypto.subtle.digest('SHA-256',samples.buffer);
        const sha256=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
        const ctx=new OfflineAudioContext(2,stride,hz),src=ctx.createBufferSource(),pan=ctx.createStereoPanner();
        const bus=ctx.createDynamicsCompressor(),out=ctx.createGain();
        bus.threshold.value=-12;bus.knee.value=8;bus.ratio.value=5;bus.attack.value=.003;bus.release.value=.15;
        out.gain.value=.8;
        src.buffer=buffer;src.playbackRate.value=rate;
        src.connect(pan);pan.connect(bus);bus.connect(out);out.connect(ctx.destination);
        src.start();
        const rendered=await ctx.startRendering(),l=rendered.getChannelData(0),r=rendered.getChannelData(1);
        let peak=0,power=0,tail=0;
        const pcm=new Int16Array(stride);
        for(let i=0;i<stride;i++){
          const v=(l[i]+r[i])*.5;
          if(i>=stride-480)tail=Math.max(tail,Math.abs(v));
          peak=Math.max(peak,Math.abs(v));power+=v*v;pcm[i]=Math.round(v*32767);
        }
        if(!(peak>.04&&peak<.85&&power>0&&tail<1e-5))throw Error('Invalid mix');
        const db=x=>Math.round(20*Math.log10(x)*100)/100;
        return {slot,pose,frame,starts,activations,sha256,durationMs:Math.round(buffer.duration*1000),
          peakDBFS:db(peak),windowRmsDBFS:db(Math.sqrt(power/stride)),rate,
          pcm:btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)))};
      });
      assert.equal(sample.slot,slot);
      assert.equal(sample.pose,slot+'-anticipation');
      assert.equal(sample.starts,after.metrics.start);
      assert.equal(sample.activations,before.metrics.activate||0);
      const {pcm,...metrics}=sample;
      clips.push(Buffer.from(pcm,'base64'));
      rows.push({id,costume,name:def.name,startup:def.startup,startMs:400*rows.length,
        reducedMotion:reduced,sources:after.audio.cues-before.audio.cues,...metrics});
      console.log(id,slot,metrics.durationMs,metrics.peakDBFS);
    }
  }
  assert.equal(rows.length,11);
  assert.equal(new Set(rows.map(r=>r.sha256)).size,11);
  // A local mirror match checks both speakers on the same simulation tick.
  const agent='vb_switchback';
  const query=new URLSearchParams({mode:'local',fighterId:agent,opponentId:agent,stageId:db.stages[0].id});
  await page.goto(base+'battle.html?'+query);
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.phase==='fight',null,{timeout:25000});
  await page.keyboard.press('z');
  await page.waitForFunction(()=>VeilbreakBattle.snapshot().audio.context==='running');
  await page.evaluate(()=>{
    voices.length=0;
    for(const code of ['KeyS','ArrowDown','KeyJ','Numpad1'])
      window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
  });
  await page.waitForFunction(()=>VeilbreakBattle.snapshot().audio.lowCues===2,null,{timeout:4000});
  await page.evaluate(()=>{
    for(const code of ['KeyS','ArrowDown','KeyJ','Numpad1'])
      window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));
  });
  await page.waitForFunction(()=>VeilbreakBattle.snapshot().actors.every(a=>!a.attack));
  const result=await snapshot();
  const mirror=await page.evaluate(()=>({frames:voices.map(v=>v.frame),sources:voices.length,
    sharedBuffer:voices.length===2&&voices[0].buffer===voices[1].buffer}));
  assert.equal(result.config.mode,'local');
  assert.equal(result.metrics.activate,2);
  assert.equal(result.audio.lowCues,2);
  assert.equal(mirror.frames[0],mirror.frames[1]);
  assert.ok(mirror.sharedBuffer);
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(errors,[]);
  const report={mirror,chromium:browser.version(),sourceSHA256:createHash('sha256').update(source).digest('hex'),
    peakDBFS:Math.max(...rows.map(r=>r.peakDBFS)),errors,rows};
  if(process.argv.includes('--write')){
    const clip=execFileSync('ffmpeg',['-v','error','-f','s16le','-ar','48000','-ac','1','-i','pipe:0',
      '-codec:a','libmp3lame','-b:a','128k','-f','mp3','pipe:1'],{input:Buffer.concat(clips)});
    await writeFile(new URL('gestures.mp3',import.meta.url),clip);
    await writeFile(new URL('audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  }
  console.log({peakDBFS:report.peakDBFS,count:rows.length,errors});
}finally{await browser.close();server.close()}
