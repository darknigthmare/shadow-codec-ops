import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const host=vm.createContext({});
for(const file of ['gestes','pass35-bladewolf-articulation','cadence','cadence-reperes',
  'cadence-machine','cadence-machine-data','cadence-machine-native']){
  const url=new URL('../public/cqc/src/cqc-'+file+'.js',import.meta.url);
  vm.runInContext(readFileSync(url,'utf8'),host);
}
const wolf=host.CQC_PASS35_BLADEWOLF_ARTICULATION,cadence=host.CQC_CADENCE;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y);
function at(m,t){
  const phase=t<m.startup?'startup':t<m.startup+m.active?'active':'recovery';
  const elapsed=t-(phase==='startup'?0:phase==='active'?m.startup:m.startup+m.active);
  return Object.freeze({animationActive:true,moveSlot:m.slot,versusMove:m,
    attackPhase:phase,phaseProgress:elapsed/m[phase],attack:phase==='active',actionTime:elapsed/60});
}
const paws=[
  ['light','punch','melee',7,3,12],['low','low','melee',12,4,23],['specialBack','guard','parry',3,10,29]
];
test('Four planted soles and rigid links throughout the paw return and the parry',()=>{
  for(const face of [-1,1])for(const [slot,requested,kind,startup,active,recovery]of paws){
    const m=Object.freeze({slot,kind,startup,active,recovery});
    const from=kind==='parry'?startup:startup+active,span=kind==='parry'?active:recovery;
    const frame=i=>wolf.geometry(face,Object.freeze({...at(m,from+i),face,requested}));
    const first=frame(0),heights=new Set();
    near(first.pose.pass35BladeWolfChannels.bodyY,kind==='parry'?5:1.5);
    for(let i=0;i<span;i++){
      const g=frame(i);
      assert.equal(g.contacts.length,4);
      heights.add(g.pose.pass35BladeWolfChannels.bodyY.toFixed(5));
      for(const {matrix:[a,b,c,d]} of g.transforms){
        near(a*a+b*b,1);near(c*c+d*d,1);near(a*d-b*c,1);
      }
      g.contacts.forEach((leg,j)=>{
        assert.ok(leg.stance&&!leg.clamped);
        near(leg.requestedReach,leg.actualReach);
        for(const pin of ['sole','ankle'])for(const axis of [0,1])near(leg[pin][axis],first.contacts[j][pin][axis]);
      });
    }
    assert.ok(heights.size>=(kind==='parry'?3:Math.ceil(span/2)));
    if(kind!=='parry')near(frame(span-1).pose.pass35BladeWolfChannels.bodyY,0);
    assert.deepEqual(frame(0).transforms,first.transforms);
  }
});
test('Native contact, classic motion, travel, injury and reduced motion keep their old channels',()=>{
  const move={slot:'low',kind:'melee',startup:12,active:4,recovery:23};
  const paint=p=>wolf.presentationPose(wolf.ids[0],p).pass35BladeWolfChannels;
  for(const extra of [{hit:true},{crouch:true},{walk:true},{jump:true},{reducedMotion:true},{motion:false},{getup:true}]){
    const p={...at(move,23),requested:'low',...extra};
    assert.deepEqual(paint(p),paint({...p,versusMove:null}));
  }
  for(const t of [0,8,12,13,14,15,16]){
    const p={...at(move,t),requested:'low'};
    assert.deepEqual(paint(p),paint({...p,versusMove:null}));
  }
  const p={...at(move,23),requested:'low'};
  host.CQC_COMBAT_SPRITES={strideEnabled:()=>false};
  try{assert.deepEqual(paint(p),paint({...p,versusMove:null}));}finally{delete host.CQC_COMBAT_SPRITES;}
});

// Recorded command cells and ticks. Only the original joint rotations are
// measured here. No pixels, camera motion or visual history enter the test.
const samples=[
  ['core__blade_wolf',['super','melee','blade',25,7,44,1,0],[37,41,46],
    '6ce9cc03c73cb08e8dd4d85ce7b7625706537ff2996959d2eaa0e94e6b132d99',[790,128,359,250]],
  ['archive__ddog',['super','melee','strike',25,7,44,1,0],[41,46],
    'd4714380293135cca22845588173191955422cd2503f2c71ee5a3d7baa8e8577',[1032,208,488,213]],
  ['archive__dhorse',['heavy','melee','strike',14,5,24,1,0],[23,27],
    '05c43864ef46dad77757336f925d013c7ca31dceda7c0deb2c6b9ad613686bac',[351,95,301,206]],
  ['roster50__kaz_mgsv',['utility','reload','reload',54,1,20,1,0],[18,30,44],
    'e0703dd4db7d0aae99eb03794f1dbe7cdd481244fc5ab6f09baca5e0c632a684',[1062,115,422,341]],
  ['archive__chris_survive',['super','melee','strike',25,7,44,1,0],[37,41,46],
    '7996e90a60e16ca9faeb0b90a7a562216e2579fe7101668d0a93633b3afb2cee',[1085,107,399,384]],
  ['archive__raiden_vr',['super','melee','blade',25,7,44,1,0],[37,41,46],
    'f2f6ea6f498630cf46db22ee61c1ff577761ed0ce6347dc9b228ae6499e9fbcf',[1068,165,420,309]],
  ['pass19__slider_mgr',['heavy','melee','strike',25,6,32,1,0],[4,8,15],
    '3089f731f26de9d4abaef2cf6939ad9bfc2aa1ec90cd6c4e798ba1f3107f40a4',[639,187,294,202]],
  ['pass19__slider_mgr',['super','projectile','rocket',39,1,47,3,10],[60,64,69],
    '3089f731f26de9d4abaef2cf6939ad9bfc2aa1ec90cd6c4e798ba1f3107f40a4',[639,187,294,202]],
  ['pass19__slider_mgr',['specialDown','mobility','movement',9,14,22,1,0],[14,18,22],
    '59964b3f2651b827cce7bcd85b2fa912d3f226daa63e3bba59eafde90f596541',[1047,242,463,127]],
  ['pass19__hammerhead_mgr',['super','melee','strike',25,7,44,1,0],[32,37,43],
    '46b4ce209ef3f20a7a634147c89742fa0393abfafc34f45e018cd67397c1a5c4',[536,109,465,271]],
];
function motion(sample,t,extra={}){
  const [uid,[slot,kind,tag,startup,active,recovery,count,interval],,sha256,rect]=sample;
  const m=Object.freeze({slot,kind,tag,startup,active,recovery,count,interval});
  const pose=Object.freeze({...at(m,t),...extra}),frame={sha256,rect,pivot:[.5,1]};
  const model=cadence.lookup(frame);
  assert.ok(model,uid);
  const velocity=cadence.score(uid,pose,{frame},model.kind);
  const angles=[],noop=()=>{};
  const c={save:noop,restore:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,clip:noop,
    translate:noop,scale:noop,drawImage:noop,rotate:v=>angles.push(v)};
  if(velocity)cadence.paint(c,frame,null,1,model,velocity,null,pose);
  const fixed=angles.splice(0);
  cadence.draw(c,{uid},{frame},null,1,pose);
  return {fixed,draw:angles};
}
test('A saturated stop releases distinct successive drawings without increasing the maximum angle',()=>{
  for(const sample of samples){
    const rows=sample[2].map(t=>motion(sample,t));
    const hash=angles=>angles.map(v=>v.toFixed(8)).join();
    assert.equal(new Set(rows.map(r=>hash(r.fixed))).size,1,sample[0]);
    assert.ok(new Set(rows.map(r=>hash(r.draw))).size>1,sample[0]);
    for(const {fixed,draw}of rows){
      assert.equal(draw.length,fixed.length);
      draw.forEach((v,i)=>assert.ok(Math.abs(v)<=Math.abs(fixed[i])+1e-9));
    }
    assert.deepEqual(motion(sample,sample[2][0]),rows[0]);
  }
});
test('No change to live sights, delayed rounds, locked recoil ticks or hit poses',()=>{
  const shot=samples.find(r=>r[1][1]==='projectile');
  for(const t of [39,40,47,48,49,50,57,58,59]){
    const {fixed,draw}=motion(shot,t);
    assert.deepEqual(draw,fixed);
    if([39,48,49,58,59].includes(t))assert.equal(draw.length,0);
  }
  for(const s of samples)for(const p of [{reducedMotion:true},{motion:false},{ko:true},{getup:true},{hit:true,hitTime:4/60}]){
    const {fixed,draw}=motion(s,s[2][0],p);
    assert.deepEqual(draw,fixed);
  }
});
