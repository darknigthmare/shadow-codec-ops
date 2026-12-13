import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const ctx=vm.createContext({});
const read=name=>readFileSync(new URL('../public/cqc/'+name,import.meta.url),'utf8');
const groups=['core','archives','renforts','npc','extra'];
for(const name of [...groups.map(group=>'styles-'+group),'repliques','rituels-match','provocation']){
  vm.runInContext(read('src/cqc-'+name+'.js'),ctx);
}
const {CQC_REPLIQUES:lines,CQC_PROVOCATION:signal}=ctx;
const actor=uid=>({f:{uid},life:2500,onGround:true,buffs:{}});
const duel=()=>({phase:'fight',frame:0,round:1,a:actor('archive__paz'),b:actor('archive__raiden_vr')});
function tick(s,a={},b={}){s.frame++;signal.step(s,[a,b]);return [signal.age(s,s.a),signal.age(s,s.b)]}
const key={taunt:true};

test('Every era has its own short original line',()=>{
  const ids=groups.flatMap(group=>Object.keys(ctx['CQC_STYLE_'+group.toUpperCase()]));
  assert.equal(ids.length,382);
  assert.deepEqual(Object.keys(lines).sort(),ids.sort());
  assert.equal(new Set(Object.values(lines)).size,382);
  for(const value of Object.values(lines))assert.ok(value.trim()===value && value.length>1 && value.length<=40);
});

test('No changes to either actor, no repeat on hold and no transfer across players, teams or rounds',()=>{
  const s=duel(),copy=structuredClone(s);
  assert.deepEqual(tick(s,key,key),[0,0]);
  assert.deepEqual({...s,frame:0},copy);
  assert.deepEqual(tick(s,{right:true},key),[null,1]);
  assert.deepEqual(tick(s,key,key),[null,2]);
  s.b=actor('archive__paz');
  assert.deepEqual(tick(s,key,key),[null,null]);
  tick(s);assert.deepEqual(tick(s,{},key),[null,0]);
  s.round++;
  assert.deepEqual(tick(s,{},key),[null,null]);
  tick(s);assert.deepEqual(tick(s,key),[0,null]);
  for(let t=1;t<=160;t++)assert.equal(tick(s,key)[0],t<72?t:null);
  tick(s);assert.equal(tick(s,key)[0],0);
  s.finished=true;
  assert.equal(signal.age(s,s.a),null);
});

test('Every movement, action, hit or loss of control takes immediate precedence',()=>{
  for(const prop of ['left','right','down','jump','guard','dash','tech','slot','teamAction']){
    const s=duel();tick(s,key);
    assert.equal(tick(s,{[prop]:true})[0],null,prop);
    assert.equal(tick(s)[0],null);
  }
  for(const change of [{life:0},{onGround:false},{vx:1},{attack:{}},{hit:2},{blockstun:5},{cool:3},{block:true},{crouch:true},{buffs:{cloak:10}}]){
    const s=duel();tick(s,key);Object.assign(s.a,change);
    assert.equal(signal.age(s,s.a),null);
    tick(s);Object.assign(s.a,actor('archive__paz'),{vx:0,attack:null,hit:0,blockstun:0,cool:0,block:false,crouch:false});
    assert.equal(tick(s)[0],null);
  }
  const s=duel();s.phase='intro';assert.deepEqual(tick(s,key,key),[null,null]);
  s.phase='fight';assert.deepEqual(tick(s,key,key),[null,null]);
});

test('The new replay bit preserves every existing key, slot and team action',()=>{
  const html=read('modules/unified-versus-v055.html');
  for(const re of [/const REPLAY_KEY48=.*?SLOT_NAMES48=.*?;/,/function packInput48\(i\).*/,/function unpackInput48\(d\).*/]){
    vm.runInContext(html.match(re)[0],ctx);
  }
  for(let bits=0;bits<384;bits++)for(let slot=0;slot<=10;slot++){
    const old=ctx.unpackInput48([bits,slot]),fresh=ctx.unpackInput48([bits|512,slot]);
    assert.ok(!('taunt' in old));
    assert.deepEqual({...fresh},{...old,taunt:true});
    assert.deepEqual([...ctx.packInput48(old)],[bits,slot]);
    assert.deepEqual([...ctx.packInput48(fresh)],[bits|512,slot]);
  }
});

test('Migration keeps saved bindings and avoids a collision on either side',()=>{
  const defaults={p1:{taunt:'Digit1'},p2:{taunt:'Digit2'}};
  const saved={p1:{light:'Digit2'},p2:{heavy:'Digit1',guard:'Digit3'}};
  const migrated=signal.restore(defaults,saved);
  assert.equal(migrated.p1.taunt,'Digit4');
  assert.equal(migrated.p2.taunt,'Digit5');
  assert.equal(migrated.p2.heavy,'Digit1');
  assert.equal(signal.restore(defaults,migrated).p2.taunt,'Digit5');
});
