import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const load=p=>readFileSync(new URL('../public/cqc/'+p,import.meta.url),'utf8');
const data=JSON.parse(load('data/veilbreak-content.json'));
const context={};
runInNewContext(load('originals/veilbreak/prop-states.js'),context);
const props=context.VeilbreakProps;
const art={image:{},bounds:{x:4,y:3,w:160,h:120}};
const rect={x:50,y:15,w:240,h:180};
function paint(fn){
  const calls=[];
  const log=(key,...v)=>{
    assert.ok(v.every(n=>typeof n!=='number'||Number.isFinite(n)),key);
    calls.push([key,...v]);
    if(key.startsWith('create'))return {addColorStop:(...a)=>log('stop',...a)};
  };
  fn(new Proxy({},{get:(_,key)=>(...a)=>log(key,...a),set:(_,k,v)=>{log(k,v);return true;}}));
  assert.equal(calls.filter(([op])=>op==='save').length,calls.filter(([op])=>op==='restore').length);
  return calls;
}

test('All 61 service positions use the real base art, without reclassifying the 59 unpublished PNG states',()=>{
  const states=data.props.flatMap(p=>p.states);
  assert.equal(states.length,61);
  assert.equal(states.filter(s=>!s.asset&&s.status==='missing').length,59);
  for(const item of data.props){
    const unique=new Set();
    item.states.forEach((state,i)=>{
      const draw=age=>paint(c=>props.paint(c,art,item.id,i,rect,{age,reducedMotion:true}));
      const calls=draw(0);
      assert.ok(calls.some(([op,img])=>op==='drawImage'&&img===art.image),state.id);
      assert.equal(JSON.stringify(calls),JSON.stringify(draw(52)),state.id);
      unique.add(JSON.stringify(calls));
    });
    assert.equal(unique.size,item.states.length,item.id);
  }
});
test('Every trap move draws a different setting and armed pose, preserving the simulation',()=>{
  const moves=[...data.fighters,...data.enemies,...data.bosses].flatMap(a=>Object.values(a.combat.moves)).filter(m=>m.kind==='trap');
  assert.equal(moves.length,9);assert.equal(new Set(moves.map(m=>m.asset_id)).size,4);
  for(const def of moves){
    const t={def,x:120,y:568,age:1,arm:def.arm};
    const s={traps:[t],frame:1,round:1,fx:[]};
    const map=new Map([[def.asset_id,art]]);
    const draw=()=>{
      const snapshot=JSON.stringify(s);
      props.advance(s);
      const calls=paint(c=>props.drawTraps(c,s,map,{reducedMotion:true}));
      assert.equal(JSON.stringify(s),snapshot);
      return calls;
    };
    const pending=draw();assert.ok(pending.length>0);
    t.age=t.arm;s.frame=t.arm;
    const active=draw();
    assert.notDeepEqual(active,pending);
    assert.ok(active.some(([op])=>op==='ellipse'));
    s.traps=[];s.fx=[{x:t.x,y:538,kind:'blast',tag:def.tag,t:26,max:26}];s.frame++;
    const triggered=draw();
    assert.ok(triggered.length>0);
    assert.notDeepEqual(triggered,active);
    assert.deepEqual(triggered,draw());
    s.frame+=21;assert.equal(draw().length,0);
  }
});
test('A destroyed clamp has a limited tail. Rewinding or changing round clears the fragments.',()=>{
  const def={asset_id:'vb_prop_floor_clamp',tag:'snare',arm:30};
  const trap={def,arm:30,age:45,x:350,y:568};
  const images=new Map([[def.asset_id,art]]);
  for(const change of [{frame:0},{frame:48,round:2}]){
    const s={frame:45,round:1,traps:[trap],fx:[]};
    props.advance(s);
    s.frame++;s.traps=[];s.fx=[{kind:'hit',x:350,tag:'snare',max:40,t:40}];
    props.advance(s);
    const draw=()=>paint(c=>props.drawTraps(c,s,images,{reducedMotion:true}));
    assert.ok(draw().length>0);
    Object.assign(s,change);props.advance(s);assert.equal(draw().length,0);
  }
});
test('Blade rotates in normal motion and the portal and battle use the same local module',()=>{
  const draw=age=>paint(c=>props.paint(c,art,'vb_prop_rotor_hub',1,rect,{age}));
  assert.notDeepEqual(draw(4),draw(8));
  for(const file of ['index','battle'])assert.match(load('originals/veilbreak/'+file+'.html'),/src="prop-states\.js"/);
  assert.match(load('originals/veilbreak/battle.js'),/if\(steps\)\{draw\(\);updateHUD\(\);\}/);
});
