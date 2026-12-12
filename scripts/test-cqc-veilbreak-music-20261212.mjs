import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../public/cqc/' + file, import.meta.url), 'utf8');
const code = read('originals/veilbreak/battle-music.js');
const catalogue = JSON.parse(read('data/veilbreak-content.json'));
const profile = 'cqc-v044-profile', music = 'cqc.veilbreak.music.v1', sfx = 'cqc.veilbreak.sfx.v1';

// Deterministic clock and graph recorder. Advance audio time independently
// of the render/simulation loop, including a stalled main thread.
function rig({stored, settings, unsupported, denied, noStorage, delayed, mono} = {}) {
  const values = new Map([[profile,JSON.stringify({settings})],[music,stored],[sfx,'off']]);
  const events = {}, devices = [], played = [], intervals = new Set();
  const listen = (k,f) => { events[k] = f; };
  const button = {addEventListener:listen, setAttribute(k,v) { this[k] = v; }};
  const document = {hidden:false, addEventListener:listen};
  const graph = () => ({connect(v) { this.to = v; }, disconnect() { this.to = null; }});
  const param = () => ({
    setValueAtTime(value,t) { this.value = value; this.at = t; },
    setTargetAtTime(value,t) { this.setValueAtTime(value,t); },
    cancelScheduledValues() {},
    linearRampToValueAtTime(value,t) { this.setValueAtTime(value,t); },
    exponentialRampToValueAtTime(value,t) { this.setValueAtTime(value,t); }
  });
  const errors = [];
  class AudioContext {
    sampleRate = 48000;
    state = 'suspended';
    currentTime = 0;
    destination = {};
    bank = [];
    constructor() {
      if (denied) throw Error('Device unavailable');
      if (mono) this.createStereoPanner = undefined;
      devices.push(this);
    }
    resume() {
      if (delayed) return new Promise(resolve => {
        this.release = () => { this.state = 'running'; resolve(); };
      });
      this.state = 'running';
      this.onstatechange?.();
      return Promise.resolve();
    }
    async suspend() { this.state = 'suspended'; this.onstatechange?.(); }
    async close() { this.state = 'closed'; }
    createGain() { const gain = {...graph(),gain:param()}; this.master ??= gain; return gain; }
    createStereoPanner() { return {...graph(),pan:{}}; }
    createDelay() { return {...graph(),delayTime:{}}; }
    createBiquadFilter() { return {...graph(),frequency:{}}; }
    createPeriodicWave(real,imag) { return [...imag].join(','); }
    createBuffer(channels,length,rate) {
      const data = new Float32Array(length);
      const sample = {channels,length,duration:length/rate,data,getChannelData:() => data};
      this.bank.push(sample);
      return sample;
    }
    createOscillator() {
      const ctx = this;
      return {...graph(),frequency:param(),playbackRate:{},setPeriodicWave(w) { this.wave = w; },
        start(time) {
          this.startTime = time;
          if (!Number.isFinite(time) || time < ctx.currentTime || !this.to) errors.push('late or disconnected');
          if (this.wave && !(this.frequency.value > 0)) errors.push('invalid note');
          played.push(this);
        },
        stop(time) {
          this.end = time;
          if (time !== undefined && !(time > this.startTime)) errors.push('duration');
        }
      };
    }
    createBufferSource() { return this.createOscillator(); }
  }
  const context = vm.createContext({
    addEventListener:listen, document,
    setInterval(f) { intervals.add(f); return f; }, clearInterval(f) { intervals.delete(f); },
    AudioContext:unsupported ? undefined : AudioContext,
    localStorage:noStorage ? undefined : {getItem:k => values.get(k), setItem:(k,v) => values.set(k,v)}
  });
  vm.runInContext(code,context);
  const api = context.VeilbreakMusic.create(button);
  let oldest = 0;
  function advance(t) {
    const device = devices.at(-1);
    device.currentTime+=t;
    for (let i=oldest; i<played.length; i++) {
      const s = played[i];
      if (s.end <= device.currentTime) { s.onended?.(); s.onended = null; }
    }
    while (oldest<played.length && !played[oldest].onended) oldest++;
    for (const f of intervals) f();
  }
  return {api, events, document, button, intervals, devices, played, values, advance, errors};
}

test('music defaults off, needs a gesture, and does not change SFX or profile', () => {
  const r = rig({settings:{masterVolume:60,musicVolume:45,sfxVolume:0}});
  const before = r.values.get(profile);
  r.api.start(1);
  r.events.keydown({});
  assert.equal(r.devices.length,0);
  assert.equal(r.button['aria-pressed'],'false');
  r.events.click();
  const d = r.devices[0];
  assert.equal(r.button['aria-pressed'],'true');
  assert.equal(r.values.get(music),'on');
  assert.equal(r.values.get(profile),before);
  assert.equal(r.values.get(sfx),'off');
  assert.equal(d.master.gain.value,.72*.27);
  r.events.pointerdown({});
  assert.equal(r.intervals.size,1);
  r.events.click();
  assert.equal(r.values.get(music),'off');
  assert.equal(d.state,'closed');
  assert.equal(d.master.to,null);
  assert.equal(r.intervals.size,0);
  assert.ok(r.played.every(n => !n.to));
});

test('stored choice, mute in CQC, other tabs and session-only storage', () => {
  const r = rig({stored:'on'});
  r.api.start(2);
  assert.equal(r.devices.length,0);
  r.events.pointerup({});
  assert.equal(r.api.snapshot().volume,.52);
  assert.equal(r.devices.length,1);
  r.values.set(profile,'{"settings":{"masterVolume":0}}');
  r.events.storage({key:profile});
  assert.ok(r.button.disabled);
  assert.equal(r.devices[0].state,'closed');
  assert.equal(r.values.get(music),'on');
  r.values.set(profile,'{"settings":{"musicVolume":0}}');
  r.events.storage({key:profile});
  assert.ok(r.button.disabled);
  r.values.delete(profile);
  r.events.storage({key:profile});
  assert.equal(r.devices.length,2);
  r.values.set(music,'off');
  r.events.storage({key:music});
  assert.equal(r.intervals.size,0);
  const s = rig({noStorage:true,mono:true});
  s.api.start(3);
  s.events.click();
  assert.ok(s.api.snapshot().playing);
  assert.equal(s.values.get(music),undefined);
});

test('twenty stages share four distinct arrangements with constrained 32-bar loops', () => {
  const tempi = new Set(), titles = new Set(), signatures = new Set();
  for (const act of [1,2,3,4]) {
    assert.equal(catalogue.stages.filter(s => s.act === act).length,5);
    const r = rig();
    r.api.start(act);
    r.api.intensity(3);
    r.events.click();
    const first = r.api.snapshot(), d = r.devices[0];
    assert.equal(first.act,act);
    tempi.add(first.bpm);
    titles.add(first.title);
    let peak = 0;
    for (let i=0; i<512; i++) {
      r.advance(15/first.bpm);
      peak = Math.max(peak,r.api.snapshot().active);
    }
    assert.ok(peak >= 6 && peak < 22);
    assert.deepEqual(r.errors,[]);
    assert.equal(r.api.snapshot().step,first.step);
    assert.equal(d.bank.length,4);
    for (const {data} of d.bank) {
      assert.ok(data.every(v => Number.isFinite(v) && Math.abs(v)<1.5));
      assert.ok(data.some(v => Math.abs(v)>.2));
    }
    const notes = r.played.filter(n => n.wave);
    assert.ok(new Set(notes.map(n => n.frequency.value)).size >= 20);
    signatures.add(notes.slice(0,30).map(n => [n.wave,n.frequency.value]).join(' '));
    r.api.stop();
  }
  assert.equal(tempi.size,4);
  assert.equal(titles.size,4);
  assert.equal(signatures.size,4);
});

test('three boss phases add distinct layers without resetting the downbeat', () => {
  const r = rig(), counts = [];
  r.api.start(4);
  r.events.click();
  for (const level of [0,1,2,3]) {
    const mark = r.api.snapshot().step, count = r.played.length;
    r.api.intensity(level);
    assert.equal(r.api.snapshot().step,mark);
    for (let i=0; i<256; i++) r.advance(15/124);
    counts.push(r.played.length-count);
    assert.equal(r.devices.length,1);
    assert.equal(r.intervals.size,1);
  }
  assert.ok(counts.every((n,i) => !i || n > counts[i-1]),String(counts));
  const mark = r.played.length;
  r.advance(60);
  assert.ok(r.played.length - mark <= 12, 'no replay burst after stalling');
  r.api.start(1);
  assert.equal(r.api.snapshot().intensity,0);
  assert.equal(r.devices[0].state,'closed');
  assert.equal(r.intervals.size,1);
});

test('pause freezes the audio clock, tab hiding needs explicit resume, exit and disposal detach', () => {
  const r = rig();
  r.api.start(2);
  r.events.click();
  r.advance(.2);
  const d = r.devices[0], pos = r.api.snapshot().step;
  r.api.pause();
  assert.equal(d.state,'suspended');
  assert.equal(d.master.gain.value,0);
  assert.equal(r.intervals.size,0);
  r.events.keydown({});
  assert.equal(d.state,'suspended');
  r.api.resume();
  assert.equal(r.api.snapshot().step,pos);
  assert.equal(r.intervals.size,1);
  r.document.hidden = true;
  r.events.visibilitychange();
  r.document.hidden = false;
  r.events.visibilitychange();
  assert.equal(r.intervals.size,0);
  r.api.resume();
  r.events.pagehide({persisted:true});
  assert.equal(d.state,'suspended');
  r.api.resume();
  r.api.stop();
  assert.equal(d.state,'closed');
  r.events.touchend({});
  assert.equal(r.devices.length,1);
  r.api.start(4);
  r.events.pagehide({});
  r.api.start(1);
  r.events.pointerup({});
  r.events.click();
  assert.equal(r.devices.length,2);
  assert.ok(r.devices.every(c => c.state === 'closed'));
  assert.equal(r.intervals.size,0);
});

test('delayed device activation after exit cannot launch music', async () => {
  const r = rig({delayed:true});
  r.api.start(1);
  r.events.click();
  r.api.stop();
  r.devices[0].release();
  await Promise.resolve();
  assert.equal(r.intervals.size,0);
  assert.equal(r.played.length,0);
  assert.equal(r.api.snapshot().context,'idle');
});

test('unsupported and inaccessible devices never break the battle', () => {
  for (const options of [{unsupported:true},{denied:true}]) {
    const r = rig(options);
    r.api.start(1);
    r.events.click();
    assert.equal(r.api.snapshot().supported,false);
    assert.ok(r.button.disabled);
    assert.equal(r.intervals.size,0);
    r.api.pause();
    r.api.stop();
  }
});
