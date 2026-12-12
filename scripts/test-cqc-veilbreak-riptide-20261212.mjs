import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url));
const sha=f=>createHash('sha256').update(read(f)).digest('hex');
const game=JSON.parse(read('public/cqc/data/veilbreak-content.json'));
const vb='public/cqc/originals/veilbreak/';
const proof=f=>JSON.parse(read('docs/cqc-reprise/2026-12-12/riptide/'+f+'.json'));
const {generatedArtCounts:art,reconciliationRiptide:pass}=game.production;
const crew=game.fighters.flatMap(f=>f.costumes.flatMap(c=>
 (f.id==='vb_switchback'?['low','specialDown']:['low']).map(slot=>({id:c.id,fighter:f.id,sprite:c.sprite,slot,key:c.id+'_'+slot}))));
const plans=[
 ['vb_boss_stilt_04',1,'specialForward','special','utility'],
 ['vb_boss_drydock_goliath',1,'special','specialForward','utility'],
 ['vb_boss_custodian_k8',0,'special','specialForward','utility']
];

function trial(id,phase){
 const host={};
 for(const f of [vb+'battle-space.js',vb+'rig-panels.js','public/cqc/src/cqc-pass8-combat-engine.js']){
  runInNewContext(read(f).toString(),host);
 }
 const {CQCCombat048Pass8:E,VeilbreakPanels:P}=host;
 const s=E.create(game.fighters[1],game.bosses.find(f=>f.id===id),{skipIntro:true});
 const p=s.b;
 const advance=(step=phase)=>P.advance(s,[s.a,p],new Map(),null,false,()=>step,E.FLOOR);
 advance();
 const arm=(slot,extra=0)=>{
  const def=p.f.combat.moves[slot];
  p.attack={name:slot,def,t:def.startup+def.active+extra};
  p.hit=p.blockstun=p.comboHits=0;
 };
 const strike=index=>E.damage(s,s.a,p,{kind:'melee',level:index?'low':'mid',slot:index?'low':'light',damage:390,tag:'strike'}).amount;
 return {p,s,advance,arm,strike,info:()=>P.condition(p)};
}

for(const [id,index,...slots] of plans){
 for(const [phase,slot] of slots.entries()){
  test(id+' · opening '+(phase+1)+' requires recovery and the correct unguarded contact',()=>{
   const base=trial(id,phase),wrong=trial(id,phase),hit=trial(id,phase),guard=trial(id,phase);
   const full=base.strike(index);
   const bonus=10+phase*5;
   const target=hit.info().weak;
   assert.equal(target.slot,slot);
   assert.equal(target.index,index);
   assert.equal(target.bonus,bonus);
   assert.equal(target.phase,phase);
   assert.equal(target.label,hit.p.f.phases[phase].weakPoint);
   assert.equal(target.open,false);
   hit.arm(slots[(phase+1)%3]);
   assert.equal(hit.info().weak.open,false);
   hit.arm(slot,-1);
   assert.equal(hit.info().weak.open,false);
   hit.p.attack.t++;
   assert.equal(hit.info().weak.open,true);
   const attack=hit.p.attack;
   const enhanced=hit.strike(index);
   assert.equal(enhanced,Math.round(full*(100+bonus)/100));
   assert.equal(hit.info().weak.hits,1);
   assert.equal(hit.s.metrics.weakContacts,1);
   assert.equal(hit.p.life,hit.p.max-enhanced);
   // A surviving armoured action must not pay the same bonus twice.
   hit.p.attack=attack;hit.p.hit=0;hit.p.comboHits=0;
   assert.equal(hit.info().weak.open,false);
   assert.equal(hit.strike(index),full);
   assert.equal(hit.info().weak.hits,1);
   hit.arm(slot,hit.p.f.combat.moves[slot].recovery);
   assert.equal(hit.info().weak.open,false);
   wrong.arm(slot);
   assert.equal(wrong.strike(1-index),trial(id,phase).strike(1-index));
   assert.equal(wrong.info().weak.hits,0);
   guard.arm(slot);
   guard.p.block=true;guard.p.crouch=!!index;
   assert.equal(guard.strike(index),Math.max(1,Math.round(full*.12)));
   assert.equal(guard.info().weak.hits,0);
   hit.s.round++;hit.p.life=hit.p.max;hit.p.attack=null;hit.advance(0);
   assert.equal(hit.info().weak.hits,0);
   assert.equal(hit.info().weak.phase,0);
  });
 }
}

test('A damaged cover and a timed K8 opening add percentage points once before the HP cap',()=>{
 const id=plans[2][0],a=trial(id,2),b=trial(id,2);
 a.p.life=Math.floor(a.p.max*.45);
 a.advance();assert.equal(a.info().broken[0],true);
 a.arm('utility');
 assert.equal(a.strike(0),Math.round(b.strike(0)*138/100));
 a.p.life=12;a.arm('utility');
 assert.equal(a.strike(0),12);assert.equal(a.p.life,0);
});

test('The original roster has 80 low strikes and 8 slides with unique native sheets',async()=>{
 const report=proof('low/report'),qa=proof('low/qa');
 assert.equal(pass.previousNativeImages,game.production.reconciliationSurge.currentNativeImages);
 assert.equal(art.total,pass.currentNativeImages+art.attitudeSheets+art.jumpSheets+art.impulseSheets);
 assert.equal(art.total,pass.previousNativeImages+art.lowSheets+art.attitudeSheets+art.jumpSheets+art.impulseSheets);
 assert.equal(art.lowSheets,crew.length);
 assert.equal(pass.lowOutfits,80);assert.equal(pass.slides,8);assert.equal(pass.openings,9);
 assert.equal(report.poses,264);assert.equal(report.files,88);assert.equal(pass.lowPoses,264);
 assert.deepEqual(report.pending,[]);assert.deepEqual(qa.errors,[]);
 const keys=crew.map(c=>c.key).sort();
 assert.deepEqual([...qa.arena].sort(),keys);
 assert.deepEqual(report.data.map(d=>d.key).sort(),keys);
 assert.equal(new Set(report.data.map(d=>d.sha256)).size,88);
 assert.deepEqual(readdirSync(new URL('../'+vb+'assets/low',import.meta.url)).sort(),keys.map(k=>k+'.png'));
 const env={};runInNewContext(read(vb+'battle-low.js').toString(),env);
 const api=env.VeilbreakLow;
 const sprites=crew.map(c=>c.sprite);
 const dimensions=new Map(report.data.map(r=>[r.path,{image:{naturalWidth:r.sheet.W,naturalHeight:r.sheet.H}}]));
 let n=0;
 const packs=await api.load(sprites,async path=>{n++;return dimensions.get(path);});
 assert.equal(packs.size,80);assert.equal(n,88);
 const broken=new Set(crew.filter(c=>c.slot==='low').map(c=>c.key));
 const fallback=await api.load(sprites,async p=>{
  if(broken.has(p.split('/').pop().replace('.png','')))throw Error('offline');
  return dimensions.get(p);
 });
 assert.equal(fallback.size,8);
 for(const {fighter,id,key,slot,sprite} of crew){
  const found=report.data.find(d=>d.key===key);
  assert.equal(sha('public/cqc/'+found.path),found.sha256);
  assert.equal(qa.hashes[key],found.sha256);
  const f=game.fighters.find(f=>f.id===fighter),def=f.combat.moves[slot];
  const p={f,life:1000,attack:{def,name:slot,t:1},onGround:true};
  const cell=()=>api.frame(packs,p,{path:sprite});
  const sheet=packs.get(sprite)[slot];
  assert.equal(sheet.path,'originals/veilbreak/assets/low/'+key+'.png');
  assert.equal(sheet.cells.length,3);
  assert.equal(api.frame(fallback,p,{path:sprite})?.slot??null,slot==='low'?null:slot);
  for(const [t,i] of [[1,0],[def.startup-1,0],[def.startup,1],[def.startup+def.active-1,1],[def.startup+def.active,2]]){
   p.attack.t=t;
   assert.equal(cell(),sheet.cells[i],id);
   assert.equal(cell().phase,slot+'-'+['anticipation','active','recovery'][i]);
   assert.equal(cell().low,true);
  }
  for(const mask of [{hit:2},{blockstun:1},{life:0},{onGround:false},{attack:null}]){
   assert.equal(api.frame(packs,{...p,...mask},{path:sprite}),null);
  }
  p.attack.t=def.startup+def.active+def.recovery;
  assert.equal(cell(),null);
 }
});

test('Movements • all five controls fit and the offline gallery exposes the same 264 frames',()=>{
 const menu=proof('menu/proof'),portable=proof('menu/portable');
 assert.deepEqual(menu.errors,[]);assert.deepEqual(portable.errors,[]);
 assert.deepEqual(menu.actors.map(x=>x.id+'_'+x.slot).sort(),crew.map(x=>x.key).sort());
 assert.ok(menu.actors.every(x=>x.frames===3&&x.unique===3&&x.min>500));
 for(const mode of ['walk','light','defense','low','specialDown']){
  const layouts=menu.layouts.filter(x=>x.mode===mode);
  assert.equal(new Set(layouts.map(x=>x.width)).size,8);
  assert.ok(layouts.every(x=>x.inside&&!x.horizontal&&!x.vertical&&!x.issues.length));
 }
 assert.equal(portable.low,240);assert.equal(portable.slides,24);
 assert.equal(portable.images,108);assert.equal(portable.stages,20);
});

test('Eleven low movement cues have distinct samples on the current audio bus',()=>{
 const audio=proof('../cadence/audio/low/audit');
 assert.deepEqual(audio.errors,[]);
 assert.equal(audio.sourceSHA256,sha(vb+'battle-audio.js'));
 assert.equal(pass.gestureSounds,11);
 assert.equal(new Set(audio.rows.map(r=>r.sha256)).size,11);
});
