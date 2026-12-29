import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html');
const h=createContext({});
h.window=h;
for(const name of ['sprite-renderer','cadence','pass16-core-sprites','pass35-bladewolf-articulation','intervalles-core']){
  runInContext(read('src/cqc-'+name+'.js'),h);
}
runInContext(core.slice(core.indexOf('const ACID_CARDS = '),core.indexOf('function createDuelMatch(')),h);
const {poseFor}=h.CQC_PASS16_CORE_SPRITES,{pose}=h.CQC_INTERVALLES_CORE;
const rig=h.CQC_PASS35_BLADEWOLF_ARTICULATION;
const hooks={renderOptions:{motion:true},getMove:h.getMove},state={phase:'fight'};
const id='blade_wolf',name='lg_blade_wolf_Back';
const geometry=(side,p)=>rig.geometry(side,{...p,requested:'guard'});

test('All four paws stay planted through the Core knife salvo and the release matrices stay intact',()=>{
  for(const side of [1,-1]){
    const f={...h.actor(id,side===1?0:1),animKey:name,attack:{name,t:1},facing:side};
    const m=h.getMove(f,name),shots=m.projectile,keys=new Set();
    assert.equal(shots.kind,'knife');
    const end=m.startup+Math.max(m.active,(shots.count-1)*shots.interval+1)+2;
    for(let t=1;t<=m.startup+m.active+m.recovery;t++){
      f.attack.t=f.animFrame=t;
      const p=Object.freeze(poseFor(f,t/60,state,hooks)),visual=pose(f,p,state,hooks);
      const before=geometry(side,p),after=geometry(side,visual);
      keys.add(JSON.stringify(after.transforms));
      assert.equal(visual.attackPhase,p.attackPhase);
      if(t>=m.startup-2&&t<end){
        assert.equal(visual,p);
        assert.deepEqual(after.transforms,before.transforms);
      }
      assert.equal(after.contacts.length,4);
      for(const [i,foot]of after.contacts.entries()){
        assert.ok(foot.stance&&!foot.clamped&&foot.lift===0);
        const base=before.contacts[i].sole;
        assert.ok(Math.hypot(foot.sole[0]-base[0],foot.sole[1]-base[1])<1e-6);
      }
      for(const renderOptions of [{motion:false},{reducedMotion:true},{preview:true}]){
        assert.equal(pose(f,p,state,{...hooks,renderOptions}),p);
      }
      assert.equal(pose({...f,costume:'other'},p,state,hooks),p);
      for(const skip of [{cadenceCore:false},{moveSlot:'light'},{reducedMotion:true},{versusMove:{kind:'melee'}}]){
        const other={...visual,...skip};
        assert.deepEqual(geometry(side,other).transforms,geometry(side,{...other,coreKnifeLoad:undefined}).transforms);
      }
    }
    assert.ok(keys.size>=22);
  }
});
