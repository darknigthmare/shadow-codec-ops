import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const source=name=>readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8');
const readCuts=(name,interval)=>{
  const cells=new Map();
  let sheets;
  runInNewContext(source(name),{
    CQC_ENCHAINEMENT:{register(){}},
    CQC_CADENCE:{register(rows,restOnly,intervalOnly=false){
      assert.equal(restOnly,true);
      assert.equal(intervalOnly,interval);
      sheets=rows;
      for(const [sha256,sign,kind,...entries] of rows){
        for(const row of entries){
          const rect=row.slice(0,4),key=sha256+':'+rect;
          assert.ok(!cells.has(key));
          cells.set(key,{sha256,rect,sign,kind,body:row[4],neck:row[5],arm:row[6]});
        }
      }
    }}
  });
  return {sheets,cells,interval};
};
const jumps=readCuts('envol-reperes',false);
const links=readCuts('enchainement-poses',true);
const shared=[...jumps.cells.keys()].filter(k=>links.cells.has(k));
const frameFor=({sha256,rect})=>({sha256,rect});
function check(model,row,intervalOnly){
  assert.ok(model);
  assert.equal(model.intervalOnly,intervalOnly);
  assert.equal(model.restOnly,true);
  for(const field of ['kind','sign','body','neck','arm'])assert.equal(model[field],row[field]);
}

test('Both drawings keep their measured cuts independently of registration and lookup order',()=>{
  assert.equal(jumps.cells.size,738);
  assert.equal(links.cells.size,264);
  assert.equal(shared.length,36);
  for(const key of shared)assert.notDeepEqual(links.cells.get(key).body,jumps.cells.get(key).body);
  for(const [a,b] of [[links,jumps],[jumps,links]]){
    const r={};
    runInNewContext(source('cadence'),r);
    const {register,lookup}=r.CQC_CADENCE;
    const frames=new Map(shared.map(key=>[key,frameFor(a.cells.get(key))]));
    const heated=new Map();
    register(a.sheets,true,a.interval);
    for(const [key,frame] of frames){
      const model=lookup(frame,a.interval);
      check(model,a.cells.get(key),a.interval);
      assert.equal(lookup(frame,!a.interval),a.interval?null:model);
      heated.set(key,model);
    }
    register(b.sheets,true,b.interval);
    for(const [key,frame] of frames){
      assert.equal(lookup(frame,a.interval),heated.get(key));
      check(lookup(frame,b.interval),b.cells.get(key),b.interval);
    }
    for(const first of [true,false]){
      for(const [key,row] of new Map([...links.cells,...jumps.cells])){
        const frame=frameFor(row);
        const initial=lookup(frame,first);
        const ordinary=lookup(frame),link=lookup(frame,true);
        if(jumps.cells.has(key))check(ordinary,jumps.cells.get(key),false);
        else assert.equal(ordinary,null);
        if(links.cells.has(key))check(link,links.cells.get(key),true);
        else assert.equal(link,ordinary);
        assert.equal(lookup(frame,first),initial);
        assert.equal(lookup(frame),ordinary);
        assert.equal(lookup(frame,true),link);
      }
    }
  }
});

test('All shared sources can articulate in flight after a warm transfer and return to it',()=>{
  const r={};
  runInNewContext(source('cadence'),r);
  runInNewContext(source('envol'),r);
  const api=r.CQC_CADENCE,air=r.CQC_ENVOL;
  api.register(links.sheets,true,true);
  api.register(jumps.sheets,true);
  for(const key of shared){
    const frame={...frameFor(jumps.cells.get(key)),pivot:[.5,1]};
    const link=api.lookup(frame,true),normal=api.lookup(frame);
    assert.notEqual(normal,link);
    let z=0,moves=0;
    const c={save(){z++;},restore(){z--;},rotate(angle){assert.ok(Number.isFinite(angle));if(angle)moves++;},
      beginPath(){},moveTo(){},lineTo(){},closePath(){},rect(){},clip(){},translate(){},scale(){},drawImage(){}};
    const pose={jump:true,airSpeed:12.6,airVelocity:0,nativeSpriteMotion:{velocityX:0}};
    const m=air.sample('test',pose,normal.sign);
    assert.ok(air.paint(c,frame,{},1,pose,m));
    assert.ok(moves>0);
    assert.equal(z,0);
    assert.equal(api.lookup(frame,true),link);
    assert.equal(api.lookup(frame),normal);
  }
});
