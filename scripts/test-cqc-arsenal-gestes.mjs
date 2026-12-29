import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import assert from 'node:assert/strict';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const env=createContext({console,URL,crypto,TextEncoder,TextDecoder,Uint8Array,AbortController,setTimeout,clearTimeout,queueMicrotask});
env.window=env;
const load=name=>runInContext(read('src/'+name),env,{filename:name});
for(const name of ['pass27-arsenal-player-catalog','pass31-raiden-r00','sprite-renderer','pass27-arsenal-native-player']){
  load('cqc-'+name+'.js');
}
const native=env.CQC_COMBAT_SPRITES,pilot=env.CQC_PASS27_ARSENAL_NATIVE_PLAYER;
const prefs={matches:false};
let useClass='';
env.matchMedia=()=>prefs;
const element={classList:{contains:x=>x===useClass}};
env.document={body:element,documentElement:element};
load('cqc-arsenal-gestes.js');
const G=env.CQC_ARSENAL_GESTES,white=env.CQC_PASS31_RAIDEN_R00.option.sprite;
function entry(uid,fighter){
 return fighter.costume==='mgr_r00_standard'?white:native.getEntry(uid);
}
env.CQC_COMBAT_SPRITES={...native,getEntry:entry,draw(c,f,x,y,face,scale,pose){
 const v=entry(f.uid,f),{frame,index,action}=native.selectFrame(face===1?v:{...v,actions:v.oppositeActions},pose);
 c.paint.push([frame.file,index,action,x,y,face,scale,c.angle]);
 return true;
}};
function recorder(){
 const stack=[];
 return {
  paint:[],angle:0,turns:[],save(){stack.push(this.angle);},restore(){assert.ok(stack.length);this.angle=stack.pop();},
  clip(){},beginPath(){},rect(...a){assert.ok(a.every(Number.isFinite));},
  closePath(){},moveTo(x,y){assert.ok(Number.isFinite(x+y));},lineTo(x,y){assert.ok(Number.isFinite(x+y));},
  rotate(a){assert.ok(Number.isFinite(a));this.angle+=a;this.turns.push(a);},
  translate(x,y){assert.ok(Number.isFinite(x+y));},
  arc(x,y,r){assert.ok(r>0&&Number.isFinite(x+y+r));},
  drawImage(...a){this.paint.push(a);},
  done(){assert.equal(stack.length,0);assert.equal(this.angle,0);return {paint:this.paint,turns:this.turns};}
 };
}
const deepFreeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object')deepFreeze(v);return Object.freeze(o);};
function draw(s,f,face,action,pose){
 const c=recorder(),input=JSON.stringify(s),a=G.pilot(c,s,f,500,633,face,.93,deepFreeze(pose),action);
 assert.equal(JSON.stringify(s),input);const state=c.done();
 if(a===undefined)assert.equal(state.paint.length,0);
 else{
  assert.equal(a,true);assert.ok(state.paint.length>=2&&state.paint.length<=3);
  assert.equal(state.paint[0][7],0);
  assert.ok(state.paint.every(p=>p[0]===state.paint[0][0]&&p[1]===state.paint[0][1]&&p[3]===500&&p[4]===633&&p[6]===.93));
 }
 return {...state,a};
}
const ids=[...new Set(Object.values(pilot.machineContracts).map(code=>pilot.editionUIDs[code]))];
const appearances=[...ids.map(uid=>({uid,costume:'original'})),{uid:'core__raiden',costume:'mgr_r00_standard'}];
assert.equal(appearances.length,15);
const spawn=()=>({def:{id:'simulation'},player:{x:500,y:633,hp:500,parry:11,vy:0,reload:69,cd:0},stats:{shots:0}});
test('All declared pilots preserve the shot, allow scrubbing and respect both reduction settings',()=>{
  assert.equal(pilot.status().installed,true);
  let draws=0;
  for(const f of appearances)for(const face of [-1,1]){
   const s=spawn();
   const at=(i,action='idle',extra={})=>{draws++;return draw(s,f,face,action,{time:i/60,actionTime:i/60,...extra});};
   at(0);
   const samples=[7,12,35,59].map(t=>at(t));
   assert.equal(new Set(samples.map(q=>q.turns[0])).size,4);
   assert.deepEqual(at(59),samples.at(-1));assert.deepEqual(at(7),samples[0]);
   assert.equal(at(8,'ko').a,undefined);
   assert.equal(at(9,'idle',{reducedMotion:true}).a,undefined);
   prefs.matches=true;assert.equal(at(10).a,undefined);prefs.matches=false;
   for(useClass of ['cqc-reduced-motion','reduced-motion'])assert.equal(at(11).a,undefined);
   useClass='';
   for(const a of ['guard','parry','reload','jump'])assert.equal(at(12,a).a,true);
   s.stats.shots++;assert.equal(at(13,'shoot').a,undefined);
   assert.equal(at(16,'shoot').a,true);
   assert.equal(at(16,'shoot').a,true);
   s.stats.shots++;assert.equal(at(31,'shoot').a,undefined);
   assert.equal(at(31,'shoot').a,undefined);
  }
  assert.ok(draws>=600);
});

test('The three cuts stay in their attack sequence even when blade mode ends',()=>{
  let draws=0;
  for(const f of appearances.filter(v=>v.uid==='core__raiden'))for(const face of [1,-1]){
   const test={player:{attackT:.28,attackHit:false}};
   for(const [k,i] of [[0,0],[4,0],[6,1],[9,1],[13,2]]){
    test.player.attackT=.28-(k+1)/60;test.player.attackHit=k>=6;
    const r=draw(test,f,face,'blade',{time:(k+1)/60,actionTime:k/60,attack:true,animationActive:true,moveSlot:'arsenal_blade'});draws++;
    if(k)assert.equal(r.paint.at(-1)[1],i);
   }
   const s={player:{bladeModeT:1,bladeCuts:1},slashes:[{life:.45}]};
   const strike=k=>{
    draws++;s.slashes[0].life=.45-k/60;
    const live=s.player.bladeModeT>0;
    const pose=live?{time:k/60,actionTime:k/60,attack:true,animationActive:true,moveSlot:'arsenal_blade'}:{time:k/60,actionTime:0};
    return draw(s,f,face,live?'blade':'idle',pose);
   };
   const a=strike(2);assert.equal(a.paint.at(-1)[1],1);
   assert.equal(strike(7).paint.at(-1)[1],2);
   s.player.bladeCuts++;assert.equal(strike(2).turns[0],-a.turns[0]);
   s.player.bladeModeT=0;
   assert.equal(G.finishFace(s,{action:"idle",face:-face}),face);
   prefs.matches=true;assert.equal(G.finishFace(s,{action:"idle",face:-face}),undefined);prefs.matches=false;
   assert.equal(strike(2).paint.at(-1)[1],1);assert.equal(strike(7).paint.at(-1)[1],2);
   assert.equal(strike(13).paint.at(-1)[2],'idle');
  }
  assert.ok(draws>=20);
});

test('Animated joints belong to the native machine and never mutate its support graph',()=>{
  const rig=createContext({console,URL,crypto,TextEncoder,TextDecoder,Uint8Array,AbortController,setTimeout,clearTimeout,queueMicrotask});
  rig.window=rig;
  let active=false;
  for(const [,file]of read('modules/unified-versus-v055.html').matchAll(/<script [^>]*src="\.\.\/src\/([^"]+)"/g)){
    if(file==='cqc-machine-parts-renderer-v1.js')active=true;
    if(!active)continue;
    runInContext(read('src/'+file),rig,{filename:file});
    if(file==='cqc-pass18-machine-bridge.js')break;
  }
  const rigs=rig.CQC_MACHINE_PARTS.normalizeCatalog(rig.CQC_MACHINE_PARTS_CATALOG);
  const names=[
    'tx55_mg1_msx1987','mgd_mg2_msx2','ray_mgs2_arsenal','shagohod_mgs3_ps2_2004','raxa_mpo_psp2006',
    'icbmg_mpo_psp2006','pupa_pw_psp2010','peacewalker_pw_psp2010','zeke_pw_psp2010','cocoon_pw_psp2010',
    'battle_gear_mgsv2015','rex_tts_gc_2004','excelsus_mgr2013','gander_ghost_gbc2000','arsenal_gear_mgs2_ps2_2001',
    'ray_unmanned_mgr2013','kodoque_acid_psp2004','chaioth_acid2_psp2005','outer_haven_mgs4_ps3_2008',
    'gekko_mgs4_ps3_2008','m1_mgs1_ps1_1998','bulldozer_mg1_msx1987','peacewalker_biped_pw_psp2010'
  ];
  const standby=new Set(['battle_gear_mgsv2015','rex_tts_gc_2004','excelsus_mgr2013','cocoon_pw_psp2010']);
  const support=deepFreeze({frame:69,motionEvent:{kind:'stomp',warn:34,active:19,age:30},support:{joints:{foot:{rotation:4}}}});
  const state=deepFreeze({hp:[4,3]});let verified=0;
  for(const id of names){
   const pose=standby.has(id)?deepFreeze({...support,motionEvent:null})
    :id.startsWith("arsenal_gear")?deepFreeze({...support,motionEvent:{...support.motionEvent,kind:"beam"}}):support;
   if(standby.has(id))assert.equal(G.machine(id,support,state),support,id);
   const q=G.machine(id,pose,state);
   assert.notEqual(q,pose,id);assert.equal(q.support.joints.foot,pose.support.joints.foot);
   const owner=rigs.get(id);assert.ok(owner,id);
   if(q.paintPiece){
    const c=recorder(), pieces=[];
    for(const part of owner.parts){
     c.save();
     if(q.paintPiece(c,part.id,{pivot:[14,8],imageScale:.5},{},[0,0,1800,880]))pieces.push(part.id);
     c.restore();
    }
    const m=c.done(),[parts,draws,turns]={
     battle_gear_mgsv2015:[['turret'],2,1],rex_tts_gc_2004:[['radome'],1,1],
     excelsus_mgr2013:[['hull'],3,0],bulldozer_mg1_msx1987:[['far_track','near_track'],14,12]
    }[id];
    assert.deepEqual(pieces.sort(),parts);assert.equal(m.paint.length,draws);assert.equal(m.turns.length,turns);
   }else{
    for(const [key,d]of Object.entries(q.support.joints)){
     if(key==='foot')continue;
     assert.ok(Number.isFinite(d.rotation));
     assert.ok(owner.parts.some(x=>x.id===key),key);verified++;
    }
   }
   for(const field of ['reducedMotion','defeated']){
    const reduced={...pose,[field]:true};assert.equal(G.machine(id,reduced,state),reduced);
   }
   prefs.matches=true;assert.equal(G.machine(id,pose,state),pose);prefs.matches=false;
   assert.equal(G.machine(id,pose,{won:true}),pose);
   assert.equal(G.machine(id,pose,{body:0}),pose);
  }
  assert.equal(G.machine('legacy',support,state),support);
  assert.ok(verified>=38);
});

test('Deck guns, radome and cooling slats only move when free and intact',()=>{
  const pose=deepFreeze({frame:42}),s=deepFreeze({hp:[4,3]});
  const rex='rex_tts_gc_2004';
  assert.equal(G.machine(rex,pose,{hp:[0,3]}),pose);
  const broken=deepFreeze({...pose,flags:{radomeDestroyed:true}});
  assert.equal(G.machine(rex,broken,s),broken);
  assert.equal(G.machine('arsenal_gear_mgs2_ps2_2001',pose,s),pose);
  const joints=G.machine('cocoon_pw_psp2010',pose,s).support.joints;
  assert.ok(Math.abs(joints.gantry_upper.rotation+joints.gantry_fore.rotation+joints.gantry_barrel.rotation)<1e-10);
  const gander=G.machine('gander_ghost_gbc2000',pose,s).support.joints;
  assert.ok(gander.near_front_turret.rotation*gander.far_front_turret.rotation<0);
  for(const id of ['bulldozer_mg1_msx1987','excelsus_mgr2013']){
    const paint=frame=>{
      const c=recorder(),q=G.machine(id,{frame},s);
      assert.equal(q.paintPiece(c,'hull',{pivot:[14,8],imageScale:.5},null,[0,0,1800,880]),true);
      return c.done().paint.map(p=>p[6]);
    };
    const a=paint(15),b=paint(65);
    assert.equal(a.length,3);assert.equal(a[0],b[0]);assert.notEqual(a[1],b[1]);assert.notEqual(a[2],b[2]);
  }
});
