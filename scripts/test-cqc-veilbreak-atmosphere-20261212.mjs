import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const root = new URL('../public/cqc/', import.meta.url);
const {stages} = JSON.parse(await readFile(new URL('data/veilbreak-content.json', root)));
const source = await readFile(new URL('originals/veilbreak/stage-atmosphere.js', root), 'utf8');

function setup() {
  const reduce = {matches: false}, compact = {matches: false};
  const scope = vm.createContext({matchMedia: query => query.includes('reduced-motion') ? reduce : compact});
  vm.runInContext(source, scope);
  return {api: scope.VeilbreakAtmosphere, scope, reduce, compact};
}

// Record both the brush and local coordinate transforms. No native canvas or
// hardware acceleration is required to exercise the drawing contract in CI.
function canvas() {
  const stack = [], log = [];
  const ctx = {
    fillStyle: '#fff', globalAlpha: 1, globalCompositeOperation: 'source-over',
    save() { stack.push([this.fillStyle, this.globalAlpha, this.globalCompositeOperation]); log.push('save'); },
    restore() { [this.fillStyle, this.globalAlpha, this.globalCompositeOperation] = stack.pop(); log.push('restore'); },
    scale: (x, y) => log.push(['scale', x, y]),
    translate: (x, y) => log.push(['translate', x, y]),
    transform: (...values) => log.push(['transform', ...values]),
    createRadialGradient() {
      return {stops: [], addColorStop(offset, color) { this.stops.push([offset, color]); }};
    },
    fillRect(...rect) {
      assert.equal(this.globalCompositeOperation, 'lighter');
      assert.ok(this.globalAlpha >= 0 && this.globalAlpha <= 1);
      assert.ok(rect.every(Number.isFinite));
      log.push(['paint', this.fillStyle.stops || this.fillStyle, this.globalAlpha, ...rect]);
    }
  };
  return {
    render(api, id, frame, planes) {
      api.draw(ctx, id, frame, planes);
      assert.equal(stack.length, 0);
      assert.equal(ctx.fillStyle, '#fff');
      assert.equal(ctx.globalCompositeOperation, 'source-over');
      assert.equal(ctx.globalAlpha, 1);
      return log.splice(0);
    }
  };
}

test('all twenty authored backgrounds have distinct ambient painting and stable simulation-frame playback', () => {
  const {api} = setup(), screen = canvas();
  assert.equal(stages.length, 20);
  assert.deepEqual([...api.stageIds].sort(), stages.map(s => s.id).sort());
  const samples = new Set();
  for (const {id} of stages) {
    const first = screen.render(api, id, 79);
    assert.deepEqual(first.slice(0, 2), ['save', ['scale', 2, 2]]);
    assert.notDeepEqual(first, screen.render(api, id, 183), id);
    assert.deepEqual(first, screen.render(api, id, 79), id + ' replay');
    samples.add(JSON.stringify(first));
  }
  assert.equal(samples.size, stages.length);
});

test('motion preference is live, and absent or invalid stages do not touch the drawing context', () => {
  const {api, scope, reduce} = setup(), screen = canvas(), id = stages[0].id;
  for (const key of ['vb_stage_unknown', '__proto__', 'constructor', null]) {
    assert.deepEqual(screen.render(api, key, 0), []);
  }
  assert.deepEqual(screen.render(api, id, NaN), []);
  reduce.matches = true;
  for (const stage of stages) assert.deepEqual(screen.render(api, stage.id, 0), []);
  reduce.matches = false;
  assert.ok(screen.render(api, id, 0).length > 0);
  scope.VeilbreakFX = {reducedMotion: () => true};
  assert.deepEqual(screen.render(api, id, 0), []);
});

test('particle count scales down on small or touch devices without losing any locations', () => {
  const {api, compact} = setup(), screen = canvas();
  const cost = id => screen.render(api, id, 3600).filter(event => event[0] === 'paint').length;
  for (const {id} of stages) {
    compact.matches = false;
    const normal = cost(id);
    compact.matches = true;
    const mobile = cost(id);
    assert.ok(normal <= 90 && mobile <= 48 && mobile <= normal && mobile > 0, id);
    if (normal > 20) assert.ok(mobile < normal, id);
  }
});

test('every layered sector animates at its native offsets and freezes with reduced motion', async () => {
  const {api,scope,reduce}=setup(), screen=canvas();
  vm.runInContext(await readFile(new URL('originals/veilbreak/stage-layers.js',root),'utf8'),scope);
  const seen=new Set();
  for(const scene of stages){
    const planes=scope.VeilbreakLayers.plan(scene);
    assert.ok(planes,scene.id);
    const render=frame=>screen.render(api,scene.id,frame,planes);
    const initial=render(0), motion=render(60);
    assert.notDeepEqual(initial,motion,scene.id);
    assert.deepEqual(render(60),motion);
    assert.notDeepEqual(motion,screen.render(api,scene.id,60));
    seen.add(JSON.stringify(motion));
    reduce.matches=true;
    assert.deepEqual(render(60),[]);
    reduce.matches=false;
  }
  assert.equal(seen.size,20);
});
