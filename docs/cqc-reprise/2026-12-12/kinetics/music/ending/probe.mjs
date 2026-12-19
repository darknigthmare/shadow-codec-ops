import { chromium, server } from '../../../scale/archive/local-browser.mjs';
import { readFile,writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir=import.meta.dirname, base=path.resolve(dir,'../../../../../../public/cqc');
const src=await readFile(path.join(base,'originals/veilbreak/story-music.js'),'utf8');
const ids=JSON.parse(await readFile(path.join(base,'data/veilbreak-content.json'),'utf8')).fighters.map(f=>f.id);
const sha256=s=>createHash('sha256').update(s).digest('hex');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const report={moduleSHA256:sha256(src),chromium:browser.version(),readers:[],errors:[]};

async function reader(touch) {
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
    hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(9000);
  page.on('pageerror',err=>report.errors.push(err.message));
  // Isolated browser profile. These are fixtures for the completed branch.
  const agent=touch?ids.at(-1):ids[0];
  await page.addInitScript(id=>{
    localStorage.setItem('cqc.veilbreak.campaign.v1',JSON.stringify({version:1,selected:id,profiles:{[id]:{campaign:40}}}));
    localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{masterVolume:65,musicVolume:80}}));
    localStorage.setItem('cqc.veilbreak.music.v1','off');
  },agent);
  await page.goto(origin+'/originals/veilbreak/index.html');
  await page.click('#readStory');
  assert.ok(await page.locator('#storyMusicButton').isHidden());
  await page.click('#storyClose');
  await page.click('#continueCampaign');
  const btn=page.getByRole('button',{name:'Musique d’épilogue'});
  await btn.waitFor();
  const status=()=>page.evaluate(()=>window.VeilbreakStoryMusic.snapshot());
  assert.equal((await status()).playing,false);
  const click=async()=>touch?btn.tap():btn.press('Space');
  await click();
  await page.waitForFunction(()=>window.VeilbreakStoryMusic.snapshot().context==='running');
  const playing=await status();
  assert.equal(playing.agent,agent);
  assert.equal(playing.volume,.52);
  await page.click('#storyNext');
  assert.ok((await status()).playing);
  await click();
  assert.equal((await status()).context,'idle');
  await click();
  await page.waitForFunction(()=>window.VeilbreakStoryMusic.snapshot().context==='running');
  if (touch) {
    await page.click('#storyNext');
    await page.click('#storyNext');
  } else await page.keyboard.press('Escape');
  await page.locator('#storyDialog').waitFor({state:'hidden'});
  const stopped=await status();
  assert.equal(stopped.context,'idle');
  assert.equal(stopped.agent,null);
  assert.equal(await page.evaluate(()=>localStorage.getItem('cqc.veilbreak.music.v1')),'off');
  report.readers.push({touch,playing,stopped});
  await page.close();
}

async function render() {
  const page=await browser.newPage();
  const marker='root.VeilbreakStoryMusic=';
  assert.ok(src.includes(marker));
  await page.addScriptTag({content:src.replace(marker,'root.sheet={score,line,bar,duration};'+marker)});
  const {encoded,...metrics}=await page.evaluate(async()=>{
    const {score,line,bar,duration}=window.sheet;
    const rate=48000;
    const ctx=new OfflineAudioContext(2,Math.ceil(duration*rate),rate);
    const mix=score(ctx,'vb_latch');
    mix.out.gain.value=1;
    for(let i=0;i<line.length;i++)mix.measure(i,i*bar);
    const audio=await ctx.startRendering();
    const l=audio.getChannelData(0),r=audio.getChannelData(1);
    const data=new Int16Array(2*l.length);
    let peak=0,power=0,tail=0;
    for(let i=0;i<l.length;i++){
      const high=Math.max(Math.abs(l[i]),Math.abs(r[i]));
      peak=Math.max(peak,high);
      power+=(l[i]**2+r[i]**2)/2;
      if(i>l.length-rate*.08)tail=Math.max(tail,high);
      data[2*i]=l[i]*32767;
      data[2*i+1]=r[i]*32767;
    }
    const bytes=new Uint8Array(data.buffer),parts=[];
    for(let i=0;i<bytes.length;i+=32768)parts.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    return {agent:'vb_latch',bars:line.length,seconds:audio.duration,sampleRate:rate,peak,tail,
      rmsDBFS:10*Math.log10(power/l.length),encoded:btoa(parts.join(''))};
  });
  assert.ok(metrics.peak>.1 && metrics.peak<.95 && metrics.tail<.001);
  const mp3=spawnSync('ffmpeg',['-v','error','-f','s16le','-ar','48000','-ac','2','-i','pipe:0',
    '-codec:a','libmp3lame','-b:a','112k','-f','mp3','pipe:1'],{input:Buffer.from(encoded,'base64')});
  assert.equal(mp3.status,0,mp3.stderr?.toString());
  report.render={...metrics,mp3SHA256:sha256(mp3.stdout)};
  await writeFile(path.join(dir,'ressac.mp3'),mp3.stdout);
  await page.close();
}

try {
  await reader(false);
  await reader(true);
  await render();
  assert.deepEqual(report.errors,[]);
  await writeFile(path.join(dir,'probe.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS',report);
} finally {
  await browser.close();
  server.close();
}
