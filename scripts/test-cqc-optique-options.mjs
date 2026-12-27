import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/cqc/src/cqc-optique-options.js',import.meta.url),'utf8');
const key='cqc-optique-v1';
const legacy=['lighting','shadows','atmosphere','rays','spray','instancing','filmic'];
const previous=[...legacy,'materials','reflections','lights'];
const fourteen=[...previous,'adaptive','weather','subsurface','damage'];
const fields=[...fourteen,'occlusion','volumes','accessories','sceneryDamage','gpuMaterials'];
const uniform=value=>Object.fromEntries(fields.map(name=>[name,value]));

function setup(data=new Map(),blocked=false){
  const listeners=new Map(),writes=[],changes=[];
  const localStorage={
    getItem(name){
      if(blocked)throw new Error('Storage disabled');
      return data.get(name)??null;
    },
    setItem(name,value){
      if(blocked)throw new Error('Storage disabled');
      writes.push(name);
      data.set(name,value);
    }
  };
  const context={
    localStorage,
    addEventListener(type,fn){listeners.set(type,fn);},
    CustomEvent:class {constructor(type,{detail}){this.type=type;this.detail=detail;}},
    dispatchEvent(event){if(event.type==='cqc-optique-change')changes.push(event.detail);}
  };
  runInNewContext(source,context);
  const storage=(newValue,overrides={})=>listeners.get('storage')({key,newValue,storageArea:localStorage,...overrides});
  return {options:context.CQC_OPTIQUE_OPTIONS,storage,writes,changes};
}

test('Classic is the read-only default and next enables all nineteen settings',()=>{
  const {options,writes,changes}=setup();
  assert.equal(options.profile(),'classic');
  assert.deepEqual({...options.get()},uniform(false));
  assert.ok(Object.isFrozen(options.get()));
  assert.equal(writes.length,0);
  options.preset('next');
  assert.equal(options.profile(),'next');
  assert.deepEqual({...options.get()},uniform(true));
  assert.equal(changes[0],options.get());
  options.preset('next');
  options.preset('unknown');
  assert.deepEqual(writes,[key]);
  assert.equal(changes.length,1);
  options.preset('classic');
  assert.deepEqual({...options.get()},uniform(false));
  assert.equal(changes.length,2);
});

test('Only the complete legacy next preset opts into new effects on reload',()=>{
  const all=Object.fromEntries(legacy.map(name=>[name,true]));
  const data=new Map([[key,JSON.stringify(all)]]);
  const {options,writes}=setup(data);
  assert.equal(options.profile(),'next');
  assert.deepEqual({...options.get()},uniform(true));
  assert.equal(writes.length,0);
  options.set({lights:false});
  assert.deepEqual({...setup(data).options.get()},{...uniform(true),lights:false});
  options.preset('classic');
  options.set(all);
  assert.deepEqual({...options.get()},{...uniform(false),...all});
  assert.deepEqual({...setup(data).options.get()},{...uniform(false),...all});
});

test('Every historical profile migrates consistently on cross-frame changes',()=>{
  const {options,storage,writes}=setup();
  for(const list of [legacy,previous,fourteen])for(let mask=0;mask<2**list.length;mask++){
    const saved=Object.fromEntries(list.map((name,i)=>[name,Boolean(mask&(1<<i))]));
    storage(JSON.stringify(saved));
    assert.deepEqual({...options.get()},mask===2**list.length-1?uniform(true):{...uniform(false),...saved});
  }
  storage(JSON.stringify({...uniform(true),reflections:false}));
  assert.equal(options.profile(),'custom');
  assert.equal(options.get().reflections,false);
  assert.equal(writes.length,0);
});

test('Every effect can be toggled independently and partial edits survive a reload',()=>{
  const data=new Map([['cqc-v044-profile','{"settings":{"motion":false}}']]);
  const {options,writes}=setup(data);
  for(const name of fields){
    options.set({[name]:true});
    assert.equal(options.profile(),'custom');
    assert.deepEqual({...options.get()},{...uniform(false),[name]:true});
    options.set({[name]:false});
  }
  options.set({spray:true,filmic:true});
  options.set({spray:false,rays:true});
  const expected={...uniform(false),filmic:true,rays:true};
  assert.deepEqual(JSON.parse(data.get(key)),expected);
  const restored=setup(data);
  assert.deepEqual({...restored.options.get()},expected);
  assert.equal(restored.writes.length,0);
  assert.ok(writes.every(name=>name===key));
  assert.equal(data.get('cqc-v044-profile'),'{"settings":{"motion":false}}');
});

test('Malformed storage and non-boolean edits never enable effects by coercion',()=>{
  for(const raw of ['{','null','"next"','[true]']){
    const {options,writes}=setup(new Map([[key,raw]]));
    assert.deepEqual({...options.get()},uniform(false));
    assert.equal(writes.length,0);
  }
  const {options,writes}=setup(new Map([[key,'{"lighting":true,"filmic":1,"rays":"false","other":true}']]));
  options.set({lighting:0,shadows:'true',spray:null,unknown:true});
  assert.deepEqual({...options.get()},{...uniform(false),lighting:true});
  assert.equal(writes.length,0);
});

test('Blocked storage leaves session preferences and notifications working',()=>{
  const {options,changes}=setup(new Map(),true);
  assert.equal(options.profile(),'classic');
  options.preset('next');
  options.set({shadows:false});
  assert.deepEqual({...options.get()},{...uniform(true),shadows:false});
  assert.equal(changes.length,2);
});

test('Same-origin storage sync replaces the snapshot without echoing writes',()=>{
  const data=new Map(),shell=setup(data),match=setup(data);
  shell.options.preset('next');
  match.storage(data.get(key));
  match.storage(data.get(key));
  match.storage(null,{key:'cqc-v044-profile'});
  match.storage(null,{storageArea:{}});
  match.storage('{');
  assert.equal(match.options.profile(),'next');
  assert.equal(match.changes.length,1);
  match.storage('{"shadows":true}');
  assert.deepEqual({...match.options.get()},{...uniform(false),shadows:true});
  match.storage(null);
  assert.equal(match.options.profile(),'classic');
  match.storage(data.get(key));
  match.storage(null,{key:null});
  assert.equal(match.options.profile(),'classic');
  assert.equal(match.writes.length,0);
});
