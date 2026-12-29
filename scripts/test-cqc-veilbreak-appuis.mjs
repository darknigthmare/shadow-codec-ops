import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction,createContext,runInContext} from 'node:vm';
import {createHash} from 'node:crypto';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const vb=name=>read('originals/veilbreak/'+name+'.js');
const data=JSON.parse(read('data/veilbreak-content.json'));
const field=[...data.fighters,...data.enemies,...data.bosses];
const by=id=>field.find(f=>f.id===id);
const floor=data.stages[0].id;
const hash=buffer=>createHash('sha256').update(buffer.getChannelData(0)).digest('hex');
// Actor-space bounds measured by the client's alpha > 24 rule.
const bounds={
  vb_latch:[184,5,817,1301],vb_boss_stilt_04:[25,0,1497,1002],
  vb_boss_umbra_r1:[8,10,1516,997],vb_boss_cinder_pump:[5,5,1527,1000],
  vb_boss_counterweight:[25,5,1498,1010],vb_boss_spanbreaker:[8,7,1751,872],
  vb_boss_drydock_goliath:[16,0,1756,879],vb_boss_custodian_k8:[8,6,1519,972]
};
const walkers=Object.keys(bounds).slice(1);
function box(id) {
  const [x,y,w,h]=bounds[id]||[0,0,1,1];
  return {x,y,w,h};
}
async function room(){
  let clock;
  const on={},store=new Map(),addEventListener=(k,f)=>{on[k]=f;};
  const played=[],active=new Set(),link=()=>({connect(to){this.to=to;},disconnect(){}});
  class AudioContext {
    constructor(){clock=this;}
    currentTime=0;sampleRate=48000;state='running';destination={};
    createGain(){return {...link(),gain:{}};}
    createStereoPanner(){return {...link(),pan:{}};}
    createDynamicsCompressor(){return {...link(),attack:{},threshold:{},ratio:{},release:{},knee:{}};}
    createBuffer(channels,n,rate){
      const samples=Array.from({length:channels},()=>new Float32Array(n));
      return {duration:n/rate,sampleRate:rate,getChannelData:i=>samples[i]};
    }
    createBufferSource(){
      return {...link(),playbackRate:{value:1},start(at){
        this.end=at+this.buffer.duration/this.playbackRate.value;
        this.pan=this.to.pan?.value;this.at=at;active.add(this);played.push(this);
      },stop(){active.delete(this);}};
    }
  }
  const doc={hidden:false,addEventListener};
  const root=createContext({Math,AudioContext,addEventListener,document:doc,Path2D:class{},
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
  for(const name of ['src/cqc-p74-tag-team.js','originals/veilbreak/battle-space.js','src/cqc-impacts.js',
    'src/cqc-pass8-combat-engine.js'])runInContext(read(name),root);
  // Keep the mixer and the Float32Array device in one realm as a browser
  // would. Crossing a VM boundary for every sample obscures the tick test.
  compileFunction(vb('battle-audio'),['globalThis'])(root);
  for(const name of ['rig-joints','stilt-rig','goliath-rig','custodian-rig','industrial-machines',
    'small-machines','transit-machines','battle-machines','battle-walk','battle-posture'])runInContext(vb(name),root);
  const api=root.VeilbreakAudio.create({addEventListener,setAttribute(){}}),E=root.CQCCombat048Pass8;
  const rig=root.VeilbreakMachinery;
  const packs=await rig.load(rig.ids,async()=>({image:{}}));
  const unlock=()=>on.pointerdown({isTrusted:true});
  function duel(id,side=1,other='vb_latch'){
    const [a,b]=side?[other,id]:[id,other];
    return E.create(by(a),by(b),{training:true,freeMeter:true,freeResource:true,
      veilbreakBounds:{['0:'+a]:box(a),['1:'+b]:box(b)}});
  }
  function tick(s,inputs=[],options={}){
    E.step(s,inputs);const actors=E.onField(s),stage=options.stage||floor;
    if(clock){
      clock.currentTime+=options.dt??1/60;
      for(const src of active)if(src.end<=clock.currentTime){active.delete(src);src.onended();}
    }
    api.tick(s);
    root.VeilbreakWalk.advance(s,actors);api.steps(s,stage);
    rig.advance(s,actors);
    const start=played.length;
    const run=()=>api.machineSteps(s,stage,options.packs||packs,options.still);
    const count=run();assert.equal(run(),0,'duplicate paint');
    assert.equal(played.length-start,count);
    return played.slice(start);
  }
  return {doc,on,store,played,api,root,rig,packs,unlock,tick,duel,get clock(){return clock;}};
}

test('Machine steps run after the real rig each tick, before the next paint',()=>{
  const text=vb('battle');
  assert.match(text,/VeilbreakMachinery\?\.advance\(state,present\);\s*sound\.machineSteps\?\.\(state,stage.id,machinePacks,fx\.reducedMotion\(\)\)/);
  assert.equal(text.match(/sound\.machineSteps/g).length,1);
});

test('All seven walkers use the first supporting frame of the real legs, in both directions',async()=>{
  const r=await room();r.unlock();
  const base={};
  for(const id of walkers)for(const side of [0,1])for(const direction of [1,-1]){
    const s=r.duel(id,side),p=side?s.b:s.a,shape=r.root.VeilbreakSpace.shape(p);
    const rig=r.packs.get(id).module,sprite=box(id);
    const ref=['near','far'].map(which=>hash(r.root.VeilbreakAudio.stepBuffer(r.clock,id,floor,which)));
    const near={vb_boss_stilt_04:0,vb_boss_umbra_r1:2,vb_boss_cinder_pump:2,
      vb_boss_counterweight:1,vb_boss_spanbreaker:3,vb_boss_custodian_k8:1,vb_boss_drydock_goliath:3}[id];
    assert.notEqual(ref[0],ref[1]);
    let previous=[],x=p.x;
    const timeline=[];
    for(let i=0;i<200;i++){
      const input=i>=3&&i<172?{[(side?-1:1)*direction===1?'right':'left']:true}:{};
      const notes=r.tick(s,side?[{},input]:[input,{}]);
      const pose=r.rig.pose(p,shape.w,shape.h,s.frame,0,false),model=rig.layout(pose,sprite);
      const points=model.near?[model.near,model.far].map((leg,index)=>({
        down:leg.lift<1e-8,offset:(leg.dx+(index?386:-386))*shape.h/1000
      })):model.legs.map(leg=>({
        down:leg.pad?leg.pad.planted:leg.planted,
        offset:((leg.pad?(leg.a-sprite.x)/sprite.w:leg.foot.x/sprite.w)-shape.pivot)*shape.w
      }));
      const hits=points.filter((pt,j)=>pt.down&&previous[j]?.down===false);
      const moving=p.state==='walk'&&p.vx*(p.x-x)>0;
      assert.equal(notes.length,Number(moving&&hits.length>0),[id,side,direction,i+1].join(' / '));
      if(notes.length){
        const note=notes[0],world=p.x+p.face*hits.reduce((sum,k)=>sum+k.offset,0)/hits.length;
        const pan=Math.max(-.72,Math.min(.72,(world*shape.zoom-640)/800));
        assert.ok(Math.abs(note.pan-pan)<1e-7);
        assert.equal(hash(note.buffer),ref[hits.includes(points[near])?0:1]);
        timeline.push(s.frame);
      }
      previous=points;x=p.x;
    }
    if(side===1&&direction===1)base[id]=timeline;
  }
  assert.equal(Object.keys(base).length,7);
  assert.ok(Object.values(base).every(a=>a.length>0));
  assert.deepEqual(base.vb_boss_drydock_goliath,[23,63,103,142]);
  assert.deepEqual(base.vb_boss_stilt_04,[14,38,63,87,111,136,160]);
});

test('Rapid diagonals survive eight updates before a paint without doubling the step',async()=>{
  const r=await room();r.unlock();
  const run=batch=>{
    const s=r.duel('vb_boss_umbra_r1');
    const notes=[];
    for(let t=0;t<109;t++){
      const list=r.tick(s,[{},t<3?{}:{left:true}],{dt:t%batch?0:batch/60});
      for(const node of list)notes.push({step:s.frame,name:hash(node.buffer),at:node.at});
    }
    return notes;
  };
  const singles=run(1),series=run(8),brief=q=>q.map(v=>[v.step,v.name]);
  assert.deepEqual(brief(singles),brief(series));
  assert.ok(series.length>16);
  for(let i=1;i<series.length;i++){
    const [a,b]=[series[i-1],series[i]];
    assert.ok(Math.abs((b.at-a.at)*60-(b.step-a.step))<.001,'cadence '+b.step);
  }
});

test('No added motion sound during loading, mute, pause, hidden page, reduced motion or involuntary travel',async()=>{
  const r=await room();
  const id='vb_boss_umbra_r1',s=r.duel(id);
  const run=(input,options,n=22)=>{
    const out=[];
    for(let i=0;i<n;i++)out.push(...r.tick(s,[{},input],options));
    return out;
  };
  const walk={left:true};
  assert.deepEqual(run(walk),[]);
  assert.equal(r.clock,undefined);
  r.unlock();assert.ok(run(walk).length>0);
  r.on.blur();assert.equal(r.api.snapshot().active,0);
  r.doc.hidden=true;r.on.visibilitychange();assert.deepEqual(run({right:true}),[]);
  r.doc.hidden=false;r.on.click({isTrusted:true});
  assert.deepEqual(run(walk),[]);
  r.on.click({isTrusted:true});assert.ok(run({right:true}).length>0);
  r.store.set('cqc-v044-profile',JSON.stringify({settings:{sfxVolume:0}}));
  r.on.storage({key:'cqc-v044-profile'});assert.deepEqual(run(walk),[]);
  r.store.delete('cqc-v044-profile');r.on.storage({key:'cqc-v044-profile'});
  assert.deepEqual(run({right:true},{still:true}),[]);
  assert.deepEqual(run(walk,{packs:new Map()}),[]);
  s.paused=true;assert.deepEqual(run({right:true}),[]);s.paused=false;
  for(const opt of [{guard:true},{down:true},{dash:true}])assert.deepEqual(run({...walk,...opt},undefined,12),[]);
  assert.deepEqual(run({slot:'heavy',left:true},undefined,14),[]);
  assert.deepEqual(run({},undefined,38),[]);
  s.b.hit=18;s.b.vx=9;
  assert.deepEqual(run({},undefined,16),[]);
  r.root.Path2D=undefined;
  assert.deepEqual(run(walk),[]);
  assert.ok(r.api.snapshot().enabled);
});

test('A complete pressure exchange leaves room for actions, with no stale pad after a pause',async()=>{
  const r=await room();r.unlock();
  const id='vb_boss_umbra_r1',s=r.duel(id,1,'vb_boss_stilt_04');
  const approach=[{right:true},{left:true}];
  for(let n=0;n<3;n++)r.tick(s,[{},{}]);
  for(let n=0;n<2;n++)r.tick(s,approach);
  // Exercise the real bus cap with distinct active cues.
  s.events=['jump','dash','trapPlaced','reload','recover','observe','teamDenied','reflect'].map(
    (type,i)=>({frame:s.frame+1,type,actor:i%2}));
  const list=r.tick(s,approach);
  assert.equal(list.length,0);
  assert.equal(r.api.snapshot().active,8);
  r.api.silence();assert.equal(r.api.snapshot().active,0);
  assert.equal(r.tick(s,approach).length,0);
  const resumed=[];
  for(let i=0;i<32;i++)resumed.push(...r.tick(s,approach));
  assert.ok(resumed.length>=2);
  assert.ok(resumed.every(n=>n.at<=r.clock.currentTime+.12));
});

test('Tracks, fixed sentries, rotors and human walk never impersonate a heavy articulated pad',async()=>{
  const r=await room();r.unlock();
  for(const id of [...r.rig.ids,'vb_latch'])if(!walkers.includes(id)){
    const s=r.duel(id,1,'vb_breakwater');
    for(let i=0;i<120;i++)assert.equal(r.tick(s,[{},{left:true}]).length,0,id);
    assert.equal(r.root.VeilbreakAudio.stepBuffer(r.clock,id,floor,'near')===null,id!=='vb_latch');
  }
});

test('All floor and leg pairs are finite short non-clipping mono buffers on the shared bus',async()=>{
  const r=await room();r.unlock();
  const seen=new Set();
  for(const stage of data.stages)for(const id of walkers)for(const side of ['near','far']){
    const b=r.root.VeilbreakAudio.stepBuffer(r.clock,id,stage.id,side);
    assert.equal(b.sampleRate,24000);assert.ok(b.duration<=.30);
    const levels=b.getChannelData(0);
    const peak=levels.reduce((max,v)=>Math.max(max,Math.abs(v)),0);
    assert.ok(peak>.08&&peak<.85);
    assert.equal(levels.at(-1),0);
    seen.add(hash(b));
  }
  assert.equal(seen.size,280);
});
