import { chromium, server } from '../../scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const here = import.meta.dirname, base = path.resolve(here,'../../../../../public/cqc');
const code = await readFile(path.join(base,'originals/veilbreak/battle-music.js'),'utf8');
const data = JSON.parse(await readFile(path.join(base,'data/veilbreak-content.json'),'utf8'));
const sha256 = s => createHash('sha256').update(s).digest('hex');
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
const report = {moduleSHA256:sha256(code), chromium:browser.version(), render:[], battle:[], errors:[]};
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const origin = 'http://127.0.0.1:' + server.address().port;

// Expose the private notation only in a blank offline renderer. The production
// page below keeps its own AudioContext, interval, and 22-voice admission limit.
async function render() {
  const page = await browser.newPage();
  const marker = 'root.VeilbreakMusic =';
  assert.ok(code.includes(marker));
  await page.addScriptTag({content:code.replace(marker,'root.renderScore={acts,ensemble}; ' + marker)});
  const excerpts = [];
  for (const id of [1,2,3,4]) {
    const {samples,...result} = await page.evaluate(async id => {
      const {acts,ensemble} = window.renderScore;
      const act = acts[id-1], unit = 15/act.bpm, rate = 48000;
      const engine = new OfflineAudioContext(2,Math.ceil(512*unit*rate),rate);
      const mix = ensemble(engine,unit*4);
      mix.output.gain.value = .72; // both CQC sliders at 100 %
      for (let step=0; step<512; step++) {
        // Offline scheduling submits the entire score before the first sample.
        mix.active.clear();
        mix.play(act,step,.035+step*unit,(step>>4)%4);
      }
      const audio = await engine.startRendering();
      const l = audio.getChannelData(0), r = audio.getChannelData(1);
      const size = Math.floor(unit*64*rate);
      const excerpt = new Int16Array(size*2);
      let energy = 0, peak = 0, side = 0;
      const rms = [0,0,0,0];
      for (let i=0; i<l.length; i++) {
        const p = (l[i]**2+r[i]**2)/2;
        energy += p;
        side += (l[i]-r[i])**2;
        peak = Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
        rms[Math.floor(i/(unit*rate*16))%4] += p;
        if (i<size) {
          const g = 32767 * Math.min(1,(size-i-1)/(.22*rate));
          excerpt[i*2] = l[i]*g;
          excerpt[i*2+1] = r[i]*g;
        }
      }
      const raw = new Uint8Array(excerpt.buffer), parts = [];
      for (let i=0;i<raw.length;i+=32768) parts.push(String.fromCharCode(...raw.subarray(i,i+32768)));
      const db = power => +(10*Math.log10(power)).toFixed(2);
      return {id, title:act.name, bpm:act.bpm, bars:32, seconds:+audio.duration.toFixed(2),
        peak:+peak.toFixed(5), rmsDBFS:db(energy/l.length), sideDBFS:db(side/l.length),
        rmsDBFSByIntensity:rms.map(v=>db(v*4/l.length)), samples:btoa(parts.join(''))};
    },id);
    assert.ok(result.peak > .1 && result.peak < .96,JSON.stringify(result));
    assert.ok(result.rmsDBFS > -40 && Number.isFinite(result.sideDBFS));
    excerpts.push(Buffer.from(samples,'base64'));
    report.render.push(result);
  }
  await page.close();
  const encoded = spawnSync('ffmpeg',['-v','error','-f','s16le','-ar','48000','-ac','2','-i','pipe:0',
    '-codec:a','libmp3lame','-b:a','112k','-f','mp3','pipe:1'],{input:Buffer.concat(excerpts)});
  assert.equal(encoded.status,0,encoded.stderr?.toString());
  report.excerptSHA256 = sha256(encoded.stdout);
  await writeFile(path.join(here,'ligne-de-flottaison.mp3'),encoded.stdout);
  console.log(report.render);
}

async function live(touch) {
  const page = await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
    hasTouch:touch,isMobile:touch});
  page.on('pageerror',err => report.errors.push(err.message));
  page.setDefaultTimeout(15000);
  const stage = data.stages.find(s => s.act === (touch ? 3 : 1));
  await page.goto(origin+'/originals/veilbreak/battle.html?mode=training&stageId='+stage.id+'&opponentId='+stage.boss_id);
  await page.locator('#fighterHUD').waitFor();
  const music = page.getByRole('button',{name:'Musique',exact:true});
  const snap = () => page.evaluate(() => window.VeilbreakBattle.snapshot().music);
  const wait = () => page.waitForFunction(() => window.VeilbreakBattle.snapshot().music.playing);
  assert.equal((await snap()).enabled,false);
  assert.equal(await music.getAttribute('aria-pressed'),'false');
  if (touch) await music.tap();
  else await music.press('Space');
  await wait();
  await page.waitForFunction(() => window.VeilbreakBattle.snapshot().music.step>=5);
  const playing = await snap();
  assert.equal(playing.act,stage.act);
  assert.equal(playing.intensity,1);
  assert.equal(playing.context,'running');
  await page.click('#soundButton');
  assert.equal(await page.getAttribute('#soundButton','aria-pressed'),'false');
  assert.equal((await snap()).playing,true);
  await page.click('#pauseButton');
  await page.waitForFunction(() => window.VeilbreakBattle.snapshot().music.context==='suspended');
  const frozen = await snap();
  await page.waitForTimeout(300);
  assert.equal((await snap()).step,frozen.step);
  await page.click('#resumeButton');
  await wait();
  await page.waitForFunction(n => window.VeilbreakBattle.snapshot().music.step !== n,frozen.step);
  const resumed = await snap();
  const views = [];
  for (const [width,height] of touch ? [[320,568],[390,844],[568,320],[667,375],[844,390]] : [[1280,800]]) {
    await page.setViewportSize({width,height});
    const result = await page.evaluate(() => {
      const problems = [];
      for (const b of document.querySelectorAll('.utility-actions button')) {
        const r = b.getBoundingClientRect();
        if (r.x<0 || r.y<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
          !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) ||
          b.scrollWidth>b.clientWidth+1) problems.push(b.id);
      }
      const {width:w,height:h} = document.getElementById('musicButton').getBoundingClientRect();
      return {width:innerWidth,height:innerHeight,musicTarget:[Math.round(w),Math.round(h)],problems};
    });
    views.push(result);
    assert.deepEqual(result.problems,[],JSON.stringify(result));
  }
  await page.reload();
  await page.locator('#fighterHUD').waitFor();
  assert.equal((await snap()).enabled,true);
  assert.equal((await snap()).playing,false);
  await page.click('#arena');
  await wait();
  await music.click();
  const off = await snap();
  assert.equal(off.active,0);
  assert.equal(off.context,'idle');
  assert.equal(off.enabled,false);
  await music.click();
  await wait();
  await page.evaluate(() => window.addEventListener('pagehide',() => {
    sessionStorage.setItem('proof-on-exit',JSON.stringify(window.VeilbreakBattle.snapshot().music));
  },{once:true}));
  await page.click('#exitButton');
  await page.waitForURL('**/veilbreak/index.html');
  const exit = await page.evaluate(() => JSON.parse(sessionStorage.getItem('proof-on-exit')));
  assert.equal(exit.playing,false);
  assert.equal(exit.active,0);
  assert.equal(exit.context,'idle');
  report.battle.push({touch,playing,frozen,resumed,views,persisted:true,off,exit});
  await page.close();
}

try {
  if (!process.argv.includes('--live-only')) await render();
  if (!process.argv.includes('--render-only')) {
    await live(false);
    await live(true);
    assert.deepEqual(report.errors,[]);
    if (report.render.length) await writeFile(path.join(here,'probe.json'),JSON.stringify(report,null,2)+'\n');
    console.log('PASS',report.moduleSHA256);
  }
} finally {
  await browser.close();
  server.close();
}
