import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';

const read = file => readFileSync(new URL('../public/cqc/' + file, import.meta.url), 'utf8');
const source = read('modules/core-v032.html');
const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const h = createContext({Math, console});
h.window = h;
for (const name of ['pass18-vfx-catalog','pass18-vfx-bridge','bruitages']) {
  runInContext(read('src/cqc-' + name + '.js'), h);
}
runInContext(between('const CATALOG=', 'const CHRONICLES=') +
  between('function createAudioBank(', 'const audioBank=createAudioBank()') +
  'globalThis.ids=Object.keys(ROSTER)', h);
const mixer = h.CQC_BRUITAGES;
const audio = {
  sampleRate:48000,
  createBuffer(_, length, rate) {
    const data = new Float32Array(length);
    return {duration:length / rate, getChannelData:() => data};
  }
};
const clip = name => mixer.effect(audio, name);
function observe(s) {
  const sounds = [];
  const receive = (name, x) => sounds.push({name,x});
  mixer.observeCore(s, h.getMove, receive);
  const count = sounds.length;
  mixer.observeCore(s, h.getMove, receive);
  assert.equal(sounds.length, count, 'a held frame must not repeat a cue');
  return sounds.map(v => v.name);
}
const duel = (player='solid') => h.createMatch({mode:'training', externalDummy:true, player, opponent:'solid', seed:1964});
function boss(id) {
  const s = h.createMatch({mode:'boss', bossId:id, seed:1964, difficulty:'normal'});
  while (s.phase === 'intro') h.stepMatch(s);
  s.events = [];
  return s;
}

test('Core resolves all point-blank shots from the actual firing pose', () => {
  let total = 0, disappeared = 0, locks = 0;
  for (const id of h.ids) for (const down of [false,true]) {
    const a = duel(id), b = duel(id);
    b.fighters[0].x = 679;
    b.fighters[1].x = 760;
    const early = [], far = [], near = [];
    // The point-blank burst contains additional hitstop. Match by actual
    // release number, without imposing the distant shot's clock on it.
    for (let t=1;t<=184;t++) {
      const input = t === 1 ? {down,press:['d']} : {};
      h.stepMatch(a, [input,{}]);
      h.stepMatch(b, [input,{}]);
      for (const e of a.events) if (e.type === 'shot') {
        if (!far.length && h.getMove(a.fighters[0], a.fighters[0].attack.name).telegraph) {
          const lock = t - Math.min(11, Math.max(6, Math.round(t/5)));
          assert.deepEqual(early,[Math.floor(t/3), lock]);
          locks++;
        }
        far.push(mixer.core(audio,'shot',e,a));
      }
      for (const e of b.events) if (e.type === 'shot') {
        near.push(mixer.core(audio,'shot',e,b,h.getMove));
        if (!b.projectiles.some(q => q.owner === 0 && q.age <= 1)) disappeared++;
      }
      const signals = observe(a);
      observe(b);
      if (!far.length) for (const name of signals) if (['winding','sight','sear','coil'].includes(name)) early.push(t);
      if (t > 12 && !a.fighters[0].attack && !b.fighters[0].attack) break;
    }
    assert.equal(near.length,far.length,id);
    assert.ok(far.every((voice,i) => voice && voice === near[i]),id);
    total += far.length;
  }
  assert.ok(total >= 151 && disappeared >= 131 && locks >= 8);
});

test('REX launches and explosions follow real ticks, including interrupted attacks', () => {
  const s = boss('rex');
  assert.ok(h.startRexAttack(s,'missiles'));
  const windup = s.boss.attack.windup;
  assert.deepEqual(observe(s), ['warning']);
  const emitted = [], blasts = [];
  for (let t=1;t<=windup+92;t++) {
    h.stepMatch(s);
    const before = JSON.stringify(s);
    const sounds = observe(s);
    assert.equal(JSON.stringify(s),before);
    if (sounds.includes('rocket')) emitted.push(t);
    if (sounds.includes('blast')) blasts.push(t);
    assert.equal(sounds.includes('blast'),s.events.some(e => e.type === 'explosion'));
  }
  assert.deepEqual(emitted,[windup,windup+12,windup+24]);
  assert.ok(blasts.length);
  const jammed = boss('rex');
  h.startRexAttack(jammed,'missiles');
  jammed.boss.chaffFrames = 250;
  observe(jammed);
  for (let t=1;t<windup+40;t++) {
    h.stepMatch(jammed);
    assert.ok(!observe(jammed).includes('rocket'));
  }
});

test('An existing legacy gunshot, ground shock or railgun has priority over the observer', () => {
  const s = boss('rex');
  h.startRexAttack(s,'gatling');
  observe(s);
  let bullets = 0;
  for (let t=0;t<122;t++) {
    h.stepMatch(s);
    const cues = observe(s);
    if (s.events.some(e => e.type === 'shot')) {
      assert.ok(!cues.includes('rifle'));
      bullets++;
    }
  }
  assert.equal(bullets,8);
  const r = boss('rex');
  r.boss.phase = 2;
  h.startRexAttack(r,'stomp');
  const elapsed = r.boss.attack.windup;
  for (let i=0;i<elapsed;i++) h.stepMatch(r);
  assert.ok(r.events.some(e => e.type === 'grappleImpact'));
  assert.ok(!observe(r).includes('slam'));
  const rail = boss('sahelanthropus');
  rail.boss.phase = 2;
  h.beginSahelAttack(rail, 'railgun');
  for (let i=0;i<rail.boss.attack.windup;i++) h.stepMatch(rail);
  assert.ok(rail.events.some(e => e.type === 'sahelRailgun'));
  assert.ok(!observe(rail).includes('rail'));
});

test('Movement, missed attacks, reload and refused input do not play on every tick', () => {
  function run(action, empty=false) {
    const s = duel();
    if (empty) s.fighters[0].resource = 0;
    const cues = [];
    for (let t=1;t<=90;t++) {
      h.stepMatch(s, [t === 1 ? {down:action.includes('+'),press:[action.split('+').at(-1)]} : {},{}]);
      for (const name of observe(s)) cues.push([t,name]);
    }
    return cues;
  }
  assert.deepEqual(run('jump'),[[1,'jump'],[43,'land']]);
  assert.deepEqual(run('dash'),[[1,'dash']]);
  assert.deepEqual(run('a'),[[4,'swipe']]);
  assert.deepEqual(run('throw'),[[6,'swing']]);
  assert.deepEqual(run('down+d',true),[[67,'reload']]);
  assert.deepEqual(run('d',true),[[1,'denied']]);
});

test('Machine challenges use the native beam, delayed muzzle, contact and explicit output', () => {
  const p = {x:192, onGround:true, nano:2, emp:1, bladeModeT:0, healT:0, parryT:0};
  const s = {player:p, target:0, stats:{shots:0, hits:0, parries:0, damageTaken:0, cuts:0},
    projectiles:[], hazards:[], slashes:[], phase:1};
  const step = () => {
    const sounds = [], snapshot = JSON.stringify(s);
    const send = (name,x) => sounds.push([name,x]);
    for (let i=0;i<2;i++) mixer.challenge(s,send,()=>({from:{x:1052}}),()=>({x:900}));
    assert.equal(snapshot,JSON.stringify(s));
    return sounds;
  };
  assert.deepEqual(step(),[['engage',undefined]]);
  const cannon = {side:'boss', id:'cannon', nativePending:true, x:995};
  s.projectiles.push(cannon);
  assert.deepEqual(step(),[['warning',995]]);
  assert.deepEqual(step(),[]);
  cannon.nativePending = false;
  cannon.nativeOrigin = {x:891};
  assert.deepEqual(step(),[['cannon',891]]);
  const h = {id:'plasma', warn:.2, active:.3, initialActive:.3};
  s.hazards.push(h);
  assert.deepEqual(step(),[['warning',1052]]);
  h.warn = 0;
  assert.deepEqual(step(),[]);
  h.active -= .016;
  s.stats.damageTaken = 720;
  assert.deepEqual(step(),[['slam',192],['beam',1052]]);
  s.stats.hits++;
  assert.deepEqual(step(),[['plating',900]]);
  p.bladeModeT = 2;
  assert.deepEqual(step(),[['charge',192]]);
  p.bladeModeT = 0;
  p.bladeNeed = 3;
  p.bladeCuts = 2;
  assert.deepEqual(step(),[['denied',900]]);
  s.stats.parries++;
  assert.deepEqual(step(),[['parry',192]]);
  assert.deepEqual(step(),[]);
});

test('Core sound bank preserves tick spacing, volume, pause and mute for procedural cues', async () => {
  const played = [], graph = () => ({connect(){},disconnect(){}});
  let ctx;
  class Device {
    state = 'running'; currentTime = 3; sampleRate = 48000; destination = {};
    constructor(){ctx=this;}
    createBuffer(...args){return audio.createBuffer(...args);}
    createGain(){return {...graph(),gain:{}};}
    createDynamicsCompressor(){return {...graph(),threshold:{},knee:{},ratio:{},release:{},attack:{}};}
    createStereoPanner(){return {...graph(),pan:{}};}
    createBufferSource(){return {...graph(),start(at){this.at=at;played.push(this);},stop(){this.stopped=true;}};}
    async suspend(){this.state='suspended';}
    async resume(){this.state='running';}
  }
  const bank = h.createAudioBank({CQC_BRUITAGES:mixer, AudioContext:Device});
  assert.equal(bank.effect('pin',350,0),false);
  assert.equal(ctx,undefined);
  bank.setEnabled(true);
  for (const frame of [10,12,16]) assert.ok(bank.effect('pin',350,frame));
  assert.deepEqual(played.map(src => +src.at.toFixed(5)),[3,3.03333,3.1]);
  await bank.setPaused(true);
  assert.ok(played.every(src => src.stopped));
  assert.equal(bank.effect('pin',350,17),false);
  await bank.setPaused(false);
  assert.ok(bank.effect('pin',350,18));
  assert.equal(played.at(-1).at,3);
  bank.setSettings({effectsVolume:0});
  assert.ok(played.every(src => src.stopped));
  assert.equal(bank.effect('pin',350,20),false);
  bank.setSettings({effectsVolume:1});
  bank.setEnabled(false);
  assert.equal(bank.effect('pin',350,22),false);
  assert.ok(played.every(src => src.stopped));
});

test('New dry effects fit a single cached mono buffer on mobile devices', () => {
  for (const name of ['siren','fracture','pin','piston']) {
    const sound = clip(name), pcm = sound.getChannelData(0);
    assert.equal(sound,clip(name));
    assert.ok(pcm.length < 14400 && pcm.every(x => Number.isFinite(x) && Math.abs(x) < 1));
    assert.ok(pcm.some(x => Math.abs(x) > .08));
    assert.ok(Math.abs(pcm[0]) < 1e-6 && Math.abs(pcm.at(-1)) < 1e-6);
  }
  assert.equal(clip('__proto__'),null);
});

test('A detonation covers its own impact and leaves distant hits audible', () => {
  const shot = {slot:0,x:610,target:1,damage:980};
  const s = {events:[{slot:0,type:'explosion',x:612}]};
  assert.equal(mixer.coveredHit(shot,s),true);
  assert.equal(mixer.coveredHit({...shot,x:130},s),false);
  assert.equal(mixer.coveredHit({...shot,slot:1},s),false);
  const dart = {events:[{slot:0,type:'tranquilize',target:1}]};
  assert.equal(mixer.coveredHit({...shot,damage:0},dart),true);
  assert.equal(mixer.coveredHit(shot,dart),false);
});

test('A cancelled wind-up does not leave a late lock or release in the audio queue', () => {
  const s = boss('sahelanthropus');
  s.boss.phase = 2;
  h.beginSahelAttack(s,'railgun');
  const a = s.boss.attack, ticks = a.windup - 12;
  assert.deepEqual(observe(s),['warning']);
  for (let i=0;i<ticks;i++) h.stepMatch(s);
  assert.deepEqual(observe(s),['coil']);
  s.frame++;
  assert.deepEqual(observe(s),[]);
  s.boss.attack = null;
  s.frame += 12;
  assert.deepEqual(observe(s),[]);
});

test('Idle preparation uses one buffer per spare frame and never plays a cue', () => {
  const pending = [], scheduled = [];
  let count = 0, live = true;
  const device = {
    sampleRate:48000,
    createBuffer(...args){count++;return audio.createBuffer(...args);},
    createBufferSource(){throw Error('preparation may not start a voice');}
  };
  h.requestIdleCallback = fn => pending.push(fn);
  const advance = ms => pending.shift()({timeRemaining:()=>ms});
  try {
    mixer.warm(device,()=>live);
    mixer.warm(device,()=>live);
    assert.equal(pending.length,1);
    advance(0);
    assert.equal(count,0);
    advance(8);
    assert.equal(count,1);
    assert.ok(mixer.effect(device,'pin'));
    assert.equal(count,1);
    live = false;
    advance(10);
    assert.equal(pending.length,0);
    assert.equal(count,1);
    live = true;
    mixer.warm(device,()=>live);
    while (pending.length && scheduled.length < 24) {advance(12); scheduled.push(count);}
    assert.equal(pending.length,0);
    assert.ok(scheduled.every((n,i) => n <= 1 + (scheduled[i-1] || 0)));
    assert.ok(count >= 5);
  } finally {delete h.requestIdleCallback;}
});
