import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../public/cqc/' + file, import.meta.url), 'utf8');
const data = JSON.parse(read('data/veilbreak-content.json'));
const actors = [...data.fighters, ...data.enemies, ...data.bosses];

function harness(globals = {}) {
  const preference = { matches: false };
  const host = vm.createContext({ matchMedia: () => preference, ...globals });
  for (const script of ['src/cqc-p74-tag-team.js', 'src/cqc-pass8-combat-engine.js', 'originals/veilbreak/battle-fx.js']) {
    vm.runInContext(read(script), host, { filename: script });
  }
  return { engine: host.CQCCombat048Pass8, fx: host.VeilbreakFX, preference };
}

// Record real draw calls, including path coordinates. No browser dependency in node:test.
function paint(render) {
  const ops = [];
  let depth = 0;
  const canvas = {
    save() { depth++; },
    restore() { assert.ok(depth > 0); depth--; },
    createRadialGradient(...args) { ops.push(['glow', ...args]); return { addColorStop() {} }; }
  };
  for (const op of ['beginPath', 'arc', 'moveTo', 'lineTo', 'quadraticCurveTo', 'translate', 'scale',
    'rotate', 'setLineDash', 'stroke', 'fill', 'fillRect', 'fillText', 'strokeText']) {
    canvas[op] = (...args) => ops.push([op, ...args]);
  }
  render(canvas);
  assert.equal(depth, 0, 'canvas transform and style stack is balanced');
  for (const [, ...args] of ops) {
    for (const arg of args) if (typeof arg !== 'string' && !Array.isArray(arg)) assert.ok(Number.isFinite(arg));
  }
  return ops;
}

test('all authored projectile commands produce cues on the first live frame, never while delayed', () => {
  const { engine, fx } = harness();
  const ids = new Set(), tags = new Set();
  let delayed = 0;
  for (const actor of actors) {
    for (const move of Object.values(actor.combat.moves).filter(m => m.kind === 'projectile')) {
      const s = engine.create(actor, actors[0], { training: true, freeMeter: true, freeResource: true });
      for (let frame = 0; frame < move.startup; frame++) {
        engine.step(s, [{ ...engine.empty(), slot: frame ? null : move.slot }, engine.empty()]);
      }
      const [first, ...waiting] = s.projectiles;
      assert.equal(first?.age, 1, move.id);
      const field = engine.onField(s);
      const draw = q => paint(c => fx.trail(c, q, field));
      const before = JSON.stringify(s);
      assert.ok(draw(first).some(([op]) => op === 'stroke' || op === 'fill'), move.id);
      assert.deepEqual(draw({ ...first, dead: true }), []);
      for (const q of waiting) {
        if (q.age) continue;
        delayed++;
        assert.deepEqual(draw(q), []);
        assert.deepEqual(draw({ ...q, delay: 0 }), [], 'delay reaches zero a step before emission');
      }
      assert.equal(JSON.stringify(s), before);
      ids.add(move.asset_id);
      tags.add(move.tag);
    }
  }
  assert.ok(delayed > 0);
  assert.equal(ids.size, 17);
  assert.deepEqual([...tags].sort(), ['ballistic', 'explosive', 'impact', 'precision', 'recon', 'rocket', 'tranq', 'wire']);
});

test('team tether ends at its owner, never on a substitute or absent reserve', () => {
  const { engine, fx } = harness();
  const latch = data.fighters.find(f => f.id === 'vb_latch');
  const s = engine.create(actors[1], latch, { training: true, teams: [[actors[1], actors[2]], [latch, actors[3]]] });
  for (let n = 0; n < latch.combat.moves.special.startup; n++) {
    engine.step(s, [engine.empty(), { ...engine.empty(), slot: n === 0 ? 'special' : null }]);
  }
  const q = s.projectiles[0];
  const draw = field => paint(c => fx.trail(c, q, field));
  assert.ok(draw(engine.onField(s)).some(([op, , , x, y]) => op === 'quadraticCurveTo' && x === q.x && y === q.y));
  assert.ok(!draw([s.a, s.teams[1].members[1]]).some(([op]) => op === 'stroke'));
});

test('dash uses accepted input, expires and stops as soon as reduced motion is enabled', () => {
  const { engine, fx, preference } = harness();
  const s = engine.create(actors[0], actors[1], { training: true });
  const draw = () => paint(c => fx.behind(c, s));
  s.a.vx = 10;
  assert.deepEqual(draw(), []);
  engine.step(s, [{ ...engine.empty(), dash: true }, engine.empty()]);
  const trace = draw();
  assert.ok(trace.some(([op]) => op === 'fill'));
  assert.deepEqual(draw(), trace, 'pause is stable');
  preference.matches = true;
  assert.deepEqual(draw(), []);
  preference.matches = false;
  for (let i = 0; i < 12; i++) engine.step(s);
  assert.deepEqual(draw(), []);
});

test('motion respects the host’s live profile or shell without reading storage per frame', () => {
  const profile = 'cqc-v044-profile', shell = 'cqc-v044-shell';
  const db = { [profile]: '{', [shell]: '{"motion":false}' };
  let reads = 0, onStorage;
  const { fx, preference } = harness({
    localStorage: { getItem(key) { reads++; return db[key]; } },
    addEventListener(type, cb) { if (type === 'storage') onStorage = cb; }
  });
  for (let i = 0; i < 100; i++) assert.equal(fx.reducedMotion(), true);
  assert.equal(reads, 2);
  db[profile] = '{"settings":{"motion":true,"reducedMotion":false}}';
  onStorage({ key: profile });
  assert.equal(fx.reducedMotion(), false);
  preference.matches = true;
  assert.equal(fx.reducedMotion(), true);
  preference.matches = false;
  db[profile] = '{"settings":{"reducedMotion":true}}';
  onStorage({ key: profile });
  assert.equal(fx.reducedMotion(), true);
  const blocked = harness({ localStorage: { getItem() { throw new Error('denied'); } } });
  assert.equal(blocked.fx.reducedMotion(), false);
});

test('active strike uses mirrored engine box, and guard feedback differs from a clean hit', () => {
  const { engine, fx } = harness();
  for (const guard of [true, false]) {
    const s = engine.create(actors[0], actors[1], { training: true });
    s.b.x = s.a.x + 68;
    for (let i = 0; i < s.b.f.combat.moves.light.startup; i++) {
      engine.step(s, [{ ...engine.empty(), guard }, { ...engine.empty(), slot: i === 0 ? 'light' : null }]);
    }
    const before = JSON.stringify(s);
    const hb = engine.hitbox(s.b);
    const strike = paint(c => fx.attack(c, s.b, hb));
    assert.deepEqual(strike[0], ['translate', hb.x + hb.w, hb.y + hb.h / 2]);
    assert.deepEqual(strike[1], ['scale', -1, 1]);
    assert.equal(s.fx[0].kind, guard ? 'guard' : 'hit');
    const impacts = paint(c => fx.impacts(c, s));
    assert.equal(impacts.some(([op]) => op === 'glow'), !guard);
    assert.equal(impacts.some(([op]) => op === 'arc'), guard);
    assert.equal(JSON.stringify(s), before);
  }
});

test('all seven contact families have distinct paths at equal reach and timing', () => {
  const { fx } = harness();
  const moves = actors.flatMap(a => Object.values(a.combat.moves));
  const tags = new Set(moves.filter(m => m.kind === 'melee').map(m => m.tag));
  const paths = new Set();
  for (const tag of tags) {
    const p = { face: 1, attack: { def: { tag, startup: 5, active: 3 }, t: 6 } };
    const ops = paint(c => fx.attack(c, p, { x: 200, y: 400, w: 114, h: 155 }));
    assert.ok(ops.some(([op]) => op === 'stroke'), tag);
    paths.add(JSON.stringify(ops));
  }
  assert.equal(tags.size, 7);
  assert.equal(paths.size, tags.size);
});

test('held guard is visible before contact and follows the protected side and crouch height', () => {
  const { engine, fx, preference } = harness();
  const s = engine.create(actors[0], actors[1], { training: true });
  preference.matches = true;
  for (const down of [true, false]) {
    engine.step(s, [engine.empty(), { ...engine.empty(), guard: true, down }]);
    const b = engine.box(s.b);
    const trace = paint(c => fx.impacts(c, s));
    assert.deepEqual(trace[0], ['translate', b.x, b.y + b.h * .5]);
    assert.deepEqual(trace[1], ['scale', -1, 1]);
  }
  engine.step(s);
  assert.deepEqual(paint(c => fx.impacts(c, s)), []);
});

test('bounded bursts retain text and fuse information, reduced motion removes flashes and drift', () => {
  const { fx, preference } = harness();
  const hit = { x: 4, y: 8, max: 40, t: 39, kind: 'hit', tag: 'electric' };
  const s = { fx: [{ ...hit, kind: 'text', text: 'TRACE' }, ...Array(99).fill(hit)] };
  const render = () => paint(c => fx.impacts(c, s));
  assert.equal(render().filter(([op]) => op === 'glow').length, 16);
  preference.matches = true;
  const simple = render();
  assert.deepEqual(simple.find(([op]) => op === 'fillText'), ['fillText', 'TRACE', 0, 0]);
  assert.ok(!simple.some(([op]) => op === 'glow'));
  const def = actors.flatMap(a => Object.values(a.combat.moves)).find(m => m.fuse);
  const q = { x: 510, y: 210, vx: 10, vy: -5, age: 2, def };
  const cue = paint(c => fx.trail(c, q));
  const arcs = cue.filter(([op]) => op === 'arc');
  assert.equal(arcs.length, 2);
  assert.ok(arcs[1][5] - arcs[1][4] < Math.PI * 2);
});
