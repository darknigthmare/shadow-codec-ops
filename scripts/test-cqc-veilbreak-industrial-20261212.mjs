import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../public/cqc/' + file, import.meta.url), 'utf8');
const env = vm.createContext({});
vm.runInContext(read('originals/veilbreak/industrial-machines.js'), env);
const actors = JSON.parse(read('data/veilbreak-content.json')).bosses;
const measurements = {
  vb_boss_umbra_r1:[8,10,1516,997],
  vb_boss_cinder_pump:[5,5,1527,1000],
  vb_boss_counterweight:[25,5,1498,1010],
  vb_boss_spanbreaker:[8,7,1751,872]
};

function frame(id, options = {}) {
  const [x,y,w,h] = measurements[id];
  const height = actors.find(b => b.id === id).loreHeightMeters * 230 / 1.78;
  const width = height * w / h;
  const pose = Object.freeze({id, width, height, walk:null, frame:11, direction:1, phase:0,
    windup:0, strike:0, recover:0, hit:false, guard:false, dead:false, still:false, ...options});
  const ops = [], stack = [];
  const gradient = {addColorStop: (...args) => ops.push(['stop',...args])};
  const c = {
    globalAlpha:.45,
    save() { stack.push(this.globalAlpha); },
    restore() { assert.ok(stack.length); this.globalAlpha=stack.pop(); },
    createLinearGradient(...args) {ops.push(['linear',...args]);return gradient;},
    createRadialGradient(...args) {ops.push(['radial',...args]);return gradient;}
  };
  for(const method of ['drawImage','translate','scale','rotate','transform','beginPath','closePath',
    'clip','bezierCurveTo','fill','rect','fillRect','moveTo','lineTo','stroke','ellipse']){
    c[method] = (...args) => ops.push([method,...args]);
  }
  env.VeilbreakIndustrial.draw(c,'base',Object.freeze({x,y,w,h}),pose);
  assert.equal(stack.length,0);
  assert.equal(c.globalAlpha,.45);
  assert.deepEqual(ops.filter(op=>op[0]==='drawImage'),[['drawImage','base',x,y,w,h,0,0,width,height]]);
  assert.deepEqual(ops.slice(1,3),[['scale',width/w,height/h],['translate',-x,-y]]);
  for(const op of ops)for(const arg of op)assert.ok(typeof arg==='string'||Number.isFinite(arg));
  return ops;
}

for (const id of Object.keys(measurements)) {
  test(id + ' retains its source pose and responds to gait and combat', () => {
    const idle = frame(id);
    for (const change of [{frame:38},{walk:1},{windup:.8},{strike:.3},{recover:.35},{phase:1},{phase:2},{guard:true},{hit:true}]) {
      assert.notDeepEqual(frame(id,change),idle,JSON.stringify(change));
    }
    assert.notDeepEqual(frame(id,{walk:1}),frame(id,{walk:1,direction:-1}));
    assert.deepEqual(frame(id,{recover:1}),idle);
  });
  test(id + ' replays deterministically and respects reduced motion and defeat', () => {
    const action = {walk:3,frame:72,windup:.72,phase:2,distance:36};
    assert.deepEqual(frame(id,action),frame(id,action));
    for(const freeze of [{still:true},{dead:true}]) {
      assert.deepEqual(frame(id,{...freeze,phase:2}),frame(id,{...freeze,...action}));
    }
  });
}
