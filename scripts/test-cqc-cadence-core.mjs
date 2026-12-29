import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html');
const h=createContext({});
h.window=h;
for(const name of ['sprite-renderer','cadence','pass16-core-sprites'])runInContext(read('src/cqc-'+name+'.js'),h);
runInContext(core.slice(core.indexOf('const ACID_CARDS = '),core.indexOf('function createDuelMatch('))+
  ';globalThis.roster=ROSTER;',h);
const {poseFor}=h.CQC_PASS16_CORE_SPRITES,{score}=h.CQC_CADENCE;

// Minimal two-cell map with the same timing as the original magazine change.
const frames=[{},{}],entry={
  uid:'core__solid',actionMap:{utility:'reload'},
  phaseMap:{reload:{startup:[0],active:[1],recovery:[1]}},
  actions:{reload:{frames},idle:{frames:[{}]}}
};
h.CQC_COMBAT_SPRITE_CATALOG={entries:{[entry.uid]:entry}};
h.CQC_COMBAT_SPRITES.has=uid=>uid===entry.uid;
const selected=pose=>h.CQC_COMBAT_SPRITES.selectFrame(entry,pose).index;
function actor(id,name,t,extra={}){
  return Object.freeze({...h.roster[id],id,health:10000,vigilance:10000,x:420,vx:0,animFrame:t,
    animKey:name,attack:Object.freeze({name,t}),...extra});
}
const pose=(f,renderOptions={},state={})=>poseFor(f,7,{phase:'fight',...state},{getMove:h.getMove,renderOptions});

test('Core restores the magazine drawing only while painting an original reload',()=>{
  const f=actor('solid','reload',1);
  const source=poseFor(f,7,{phase:'fight'},{getMove:h.getMove});
  assert.equal(source.attackPhase,'active');
  assert.equal(selected(source),1);
  assert.equal(source.versusMove,undefined);
  assert.equal(selected(pose(f)),0);
  assert.equal(selected(pose(actor('solid','reload',64))),1);
  assert.equal(selected(pose({...f,costume:'nextgen'})),1);
  for(const options of [{reducedMotion:true},{preview:true}]){
    const reduced=pose(f,options);
    assert.equal(selected(reduced),1);
    assert.equal(reduced.versusMove,undefined);
  }
  h.document={body:{classList:{contains:token=>token==='reduced-motion'}}};
  try{
    assert.equal(pose(f).reducedMotion,true);
    assert.equal(pose(f,{}, {grapple:{owner:0,target:1,t:10,impact:14}}).reducedMotion,true);
  }finally{delete h.document;}
  h.matchMedia=()=>({matches:true});
  try{assert.equal(selected(pose(f)),1);}finally{delete h.matchMedia;}
});

test('A Core burst keeps the native muzzle on each release and the preceding tick',()=>{
  const move=h.getMove(actor('raven','super',0),'super');
  const {count,interval}=move.projectile;
  assert.ok(count>2&&interval>3);
  for(let n=0;n<count;n++){
    const at=move.startup+n*interval;
    for(const t of [at-1,at]){
      const mark=pose(actor('raven','super',t));
      assert.equal(mark.cadenceCore,true);
      assert.equal(mark.cadencePulse,0);
      assert.equal(score('core__raven',mark),null);
    }
    if(n===count-1)continue;
    const kick=pose(actor('raven','super',at+1));
    assert.equal(kick.cadencePulse,1);
    assert.ok(score('core__raven',kick).tilt<0);
    assert.equal(kick.moveKind,undefined);
    assert.equal(kick.actionTime,(at+1)/60);
  }
});

test('Aim, thrown weapons, contact and cinematics retain the original pose',()=>{
  for(const [id,name]of [['boss','heavy'],['wolf','snipe'],['vamp','knifeVolley']]){
    const move=h.getMove(actor(id,name,0),name);
    for(let t=move.telegraph?1:move.startup;t<move.startup+move.active;t++) {
      const mark=pose(actor(id,name,t));
      assert.equal(score('core__'+id,mark),null);
    }
  }
  const f=actor('boss','heavy',8);
  assert.ok(score('core__boss',pose(f)));
  for(const state of [{boss:{id:'rex'}},{phase:'intro'},{finale:{transition:5}},
    {grapple:{owner:0,target:1,t:10,impact:14,duration:44}}]){
    assert.equal(score('core__boss',pose({...f,slot:0},{},state)),null);
  }
});

test('Guard and hurt follow the local frame during hitstop',()=>{
  for(const animKey of ['guard','guardLow','crouch','hurt']){
    const hurt=animKey==='hurt',guard=animKey.startsWith('guard');
    const f=actor('boss',animKey,4,{attack:null,hitstun:hurt?31:0,blocking:guard,crouch:!hurt&&animKey!=='guard'});
    const a=score('core__boss',pose(f,{}, {frame:20}));
    const b=score('core__boss',poseFor(f,51,{phase:'fight',frame:26},{getMove:h.getMove,renderOptions:{}}));
    assert.ok(a);
    assert.deepEqual(a,b);
    assert.equal(score('core__boss',pose(f,{reducedMotion:true})),null);
  }
});
