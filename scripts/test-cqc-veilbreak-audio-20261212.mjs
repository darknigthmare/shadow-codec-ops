import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../public/cqc/' + file, import.meta.url), 'utf8');
const mixer = read('originals/veilbreak/battle-audio.js');
const engine = read('src/cqc-pass8-combat-engine.js');
const data = JSON.parse(read('data/veilbreak-content.json'));
const profileKey = 'cqc-v044-profile', muteKey = 'cqc.veilbreak.sfx.v1';

// The graph records synth buffers and scheduling. Combat below uses the real Pass8 engine.
function rig({profile, unsupported, denied, noStorage, noPan} = {}) {
  const values = new Map([[profileKey, JSON.stringify({settings: profile})]]);
  const events = {}, sounds = [], devices = [];
  const listen = (type, f) => { events[type] = f; };
  const button = {addEventListener: listen, setAttribute(k, v) { this[k] = v; }};
  const node = () => ({connect(next) { this.output = next; }, disconnect() { this.output = null; }});
  class AudioContext {
    sampleRate = 44100;
    state = 'suspended';
    currentTime = 0;
    destination = {};
    constructor() {
      if (denied) throw Error('Unavailable device');
      if (noPan) this.createStereoPanner = undefined;
      devices.push(this);
    }
    async resume() { this.state = 'running'; }
    createGain() { return this.gain = {...node(), gain: {}}; }
    createDynamicsCompressor() {
      return {...node(), threshold: {}, ratio: {}, knee: {}, attack: {}, release: {}};
    }
    createStereoPanner() { return {...node(), pan: {}}; }
    createBuffer(channels, length, rate) {
      const samples = new Float32Array(length);
      return {channels, length, rate, getChannelData: () => samples};
    }
    createBufferSource() {
      const device = this;
      return {...node(), playbackRate: {}, start() {
        this.at = device.currentTime;
        this.side = this.output.pan?.value;
        sounds.push(this);
      }, stop() { this.stopped = true; }};
    }
  }
  const doc = {hidden: false, addEventListener: listen};
  const context = vm.createContext({
    addEventListener: listen, document: doc,
    AudioContext: unsupported ? undefined : AudioContext,
    localStorage: noStorage ? undefined : {getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v)}
  });
  vm.runInContext(engine, context);
  vm.runInContext(mixer, context);
  const api = context.VeilbreakAudio.create(button), E = context.CQCCombat048Pass8;
  const fight = (id = 'vb_latch') => E.create(data.fighters.find(f => f.id === id), data.fighters[1], {training: true});
  function step(state, a = {}, b = {}) {
    E.step(state, [{...E.empty(), ...a}, {...E.empty(), ...b}]);
    if (devices[0]) devices[0].currentTime = state.frame / 60;
    api.tick(state);
  }
  return {api, events, button, values, sounds, devices, doc, fight, step, E};
}

test('no autoplay, one context across gestures, persistent mute and profile mix without overwriting CQC', () => {
  const r = rig({profile: {masterVolume: 60, sfxVolume: 25}}), state = r.fight();
  const original = r.values.get(profileKey);
  r.step(state, {jump: true});
  assert.equal(r.devices.length, 0);
  r.events.keydown();
  r.events.pointerup();
  assert.equal(r.devices.length, 1);
  assert.equal(r.devices[0].gain.gain.value, .12);
  r.step(state, {}, {dash: true});
  assert.equal(r.sounds.length, 1);
  assert.ok(r.sounds[0].side > 0);
  r.events.click();
  assert.equal(r.values.get(muteKey), 'off');
  assert.equal(r.values.get(profileKey), original);
  assert.equal(r.button['aria-pressed'], 'false');
  assert.equal(r.api.snapshot().active, 0);
  assert.equal(r.sounds[0].stopped, true);
  r.step(r.fight(), {dash: true});
  assert.equal(r.sounds.length, 1);
  r.events.click();
  r.step(r.fight(), {dash: true});
  assert.equal(r.button['aria-pressed'], 'true');
  assert.equal(r.values.get(muteKey), 'on');
  assert.equal(r.sounds.length, 2);
  assert.strictEqual(r.sounds[0].buffer, r.sounds[1].buffer);
  assert.notEqual(r.sounds[0].playbackRate.value, r.sounds[1].playbackRate.value);
  r.doc.hidden = true;
  r.events.visibilitychange();
  assert.equal(r.api.snapshot().active, 0);
  r.step(r.fight(), {dash: true});
  assert.equal(r.sounds.length, 2);
});

test('zero master or SFX always wins over a local enable, even after external profile changes', () => {
  const r = rig({profile: {masterVolume: 0, sfxVolume: 100}});
  assert.equal(r.button.disabled, true);
  r.events.pointerdown();
  assert.equal(r.devices.length, 0);
  for (const volume of [100, 0]) {
    r.values.set(profileKey, JSON.stringify({settings: {masterVolume: 100, sfxVolume: volume}}));
    r.events.storage({key: profileKey});
    r.events.touchend();
    r.step(r.fight(), {jump: true});
    assert.equal(r.api.snapshot().enabled, !!volume);
    assert.equal(r.api.snapshot().active, volume ? 1 : 0);
  }
  assert.equal(r.sounds.length, 1);
});

test('real delayed burst sounds only on travel ticks and the mixer does not mutate Pass8', () => {
  const r = rig(), state = r.fight('vb_switchback'), silent = r.fight('vb_switchback');
  const move = state.a.f.combat.moves.special;
  r.events.pointerdown();
  for (let frame = 1; frame <= move.startup + move.interval + 3; frame++) {
    const input = frame === 1 ? {slot: 'special'} : {};
    r.step(state, input);
    r.api.tick(state); // a duplicated render in the same frame cannot replay a cue
    r.E.step(silent, [{...r.E.empty(), ...input}, r.E.empty()]);
  }
  assert.equal(state.metrics.projectile, 2);
  assert.deepEqual(r.sounds.map(s => Math.round(s.at * 60)), [move.startup, move.startup + move.interval]);
  assert.ok(r.sounds.every(s => s.side < 0));
  assert.deepEqual(state, silent);
});

test('guarded and clean impacts use distinct PCM, one impact per contact and no historical replay', () => {
  const r = rig();
  r.events.keydown();
  for (const guard of [true, false]) {
    const state = r.fight();
    state.a.x = 560;
    state.b.x = 645;
    for (let frame = 0; frame < 13; frame++) r.step(state, frame ? {} : {slot: 'light'}, {guard});
    assert.equal(state.metrics.damage, 1);
    assert.equal(state.metrics.block || 0, Number(guard));
  }
  assert.equal(r.sounds.length, 4);
  assert.strictEqual(r.sounds[0].buffer, r.sounds[2].buffer);
  assert.notStrictEqual(r.sounds[1].buffer, r.sounds[3].buffer);
});

test('jump and landing, natural completion, pause and forced release of simultaneous cues', () => {
  const r = rig(), state = r.fight();
  r.events.keydown();
  for (let i = 0; i < 50; i++) r.step(state, {jump: i === 0});
  assert.equal(r.sounds.length, 2);
  assert.notEqual(r.sounds[0].buffer, r.sounds[1].buffer);
  r.sounds[0].onended();
  assert.equal(r.api.snapshot().active, 1);
  for (let i = 0; i < 30; i++) {
    state.frame++;
    r.devices[0].currentTime += .1;
    state.events.push({frame: state.frame, type: 'dash', actor: i % 2});
    r.api.tick(state);
  }
  assert.equal(r.api.snapshot().active, 12);
  r.api.silence();
  assert.equal(r.api.snapshot().active, 0);
  assert.ok(r.sounds.every(s => s.output === null));
});

test('blocked storage, missing stereo panning and unavailable devices never block play', () => {
  for (const options of [{unsupported: true}, {denied: true}, {noStorage: true, noPan: true}]) {
    const r = rig(options), state = r.fight();
    r.events.keydown();
    r.step(state, {jump: true});
    assert.equal(state.metrics.jump, 1);
    if (options.noStorage) {
      assert.equal(r.sounds.length, 1);
      r.events.click();
      assert.equal(r.api.snapshot().enabled, false);
    } else {
      assert.equal(r.button.disabled, true);
      assert.equal(r.sounds.length, 0);
    }
  }
});

test('the decisive cue fits inside the Pass8 round freeze before the portal can unload the arena', () => {
  const r = rig(), state = r.E.create(data.fighters[0], data.fighters[1], {skipIntro: true, rounds: 1});
  r.events.keydown();
  state.timer = 1;
  state.b.life = 9000;
  r.step(state);
  assert.equal(state.phase, 'roundEnd');
  assert.equal(state.a.wins, 1);
  assert.equal(r.sounds.length, 1);
  const {buffer} = r.sounds[0];
  assert.ok(buffer.length / buffer.rate < state.phaseT / 60);
  for (let frame = 0; frame < 90; frame++) r.step(state);
  assert.equal(state.finished, true);
  assert.equal(r.sounds.length, 1);
});

test('all 26 scores render distinct bounded mono samples, including contact, support, teams and round transitions', () => {
  const r = rig(), state = r.fight();
  r.events.keydown();
  function frame(event) {
    r.api.silence();
    state.frame++;
    state.events = event ? [{actor: 0, frame: state.frame, ...event}] : [];
    r.api.tick(state);
  }
  state.phase = 'intro';
  frame();
  state.phase = 'fight';
  frame();
  state.a.onGround = false;
  frame({type: 'jump'});
  state.a.onGround = true;
  frame();
  for (const type of ['dash', 'parry', 'guardBreak', 'trapPlaced', 'observe', 'recover', 'denied', 'assistStart',
    'tagComplete', 'roundEnd']) frame({type});
  state.b.wins = state.rounds;
  frame({type: 'roundEnd'});
  frame({type: 'start', slot: 'super'});
  for (const slot of ['light', 'heavy']) frame({type: 'activate', kind: 'melee', slot});
  for (const amount of [100, 900]) frame({type: 'damage', amount, target: 1});
  frame({type: 'damage', blocked: true, target: 1});
  for (const tag of ['ballistic', 'precision', 'wire', 'tranq', 'rocket']) {
    state.projectiles = [{id: 42, age: 1, def: {tag}, x: 540, vx: 10}];
    frame({type: 'projectile', id: 42, index: 0});
  }
  state.fx = [{kind: 'blast', x: 900, t: 26, max: 26}];
  frame();
  assert.equal(r.api.snapshot().supported, true);
  assert.equal(r.sounds.length, 26);
  const hashes = new Set();
  for (const {buffer} of r.sounds) {
    assert.equal(buffer.channels, 1);
    assert.ok(buffer.length < buffer.rate);
    const samples = buffer.getChannelData(0);
    hashes.add(createHash('sha256').update(samples).digest('hex'));
    assert.ok(samples.every(x => Number.isFinite(x) && Math.abs(x) <= 1));
    assert.ok(samples.some(x => Math.abs(x) > .1));
    assert.ok(Math.abs(samples[0]) < 1e-5 && Math.abs(samples.at(-1)) < 1e-5);
  }
  assert.equal(hashes.size, 26);
});
