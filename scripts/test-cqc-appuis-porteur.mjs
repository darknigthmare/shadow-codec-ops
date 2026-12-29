import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const root=new URL('../public/cqc/',import.meta.url);
const read=f=>readFileSync(new URL(f,root),'utf8');
const lib=name=>read('src/cqc-'+name+'.js');
const env=vm.createContext({console,crypto,URL,TextEncoder,TextDecoder,Uint8Array,AbortController,setTimeout,clearTimeout,queueMicrotask});
env.window=env;
const run=(s,file)=>vm.runInContext(s,env,{filename:file});
const html=read('modules/unified-versus-v055.html');
const core=read('modules/core-v032.html');
let installing=false;
for(const [,file]of html.matchAll(/<script [^>]*src="\.\.\/src\/([^"]+)"/g)){
  if(file==='cqc-machine-parts-renderer-v1.js')installing=true;
  if(!installing)continue;
  if(file==='cqc-pass18-machine-bridge.js')env.module={exports:{}};
  run(read('src/'+file),file);
  if(file==='cqc-pass18-machine-bridge.js')break;
}
let now=0;
const nodes=[],heard=[],events={};
const linked=()=>({connect(node){this.output=node},disconnect(){}});
class Device {
  destination={};state='running';sampleRate=48000;
  get currentTime(){return now}
  createGain(){return {gain:{},...linked()}}
  createDynamicsCompressor(){return {threshold:{},knee:{},ratio:{},attack:{},release:{},...linked()}}
  createStereoPanner(){return {pan:{},...linked()}}
  createBuffer(c,n,rate){const a=new Float32Array(n);return{duration:n/rate,getChannelData:()=>a}}
  createBufferSource(){return {playbackRate:{},...linked(),start(at){
   this.end=at+this.buffer.duration/this.playbackRate.value;
   nodes.push(this);heard.push(this);
  },stop(){this.end=now}}}
}
const device=new Device();
env.AudioContext=class {constructor(){return device}};
function advance(){
  now+=1/60;
  for(let i=nodes.length;i-->0;)if(nodes[i].end<=now)nodes.splice(i,1)[0].onended?.();
}
let last=null;
const registry={
 ready:()=>true,status:()=>({state:'ready'}),
 draw(c,id,p){last={id,p};return true;}
};
const actors=env.CQC_PASS18_MACHINES=env.module.exports.createBridge({registry,disableLifecycleListeners:true});
delete env.module;
const parts=env.CQC_MACHINE_PARTS,catalog=parts.normalizeCatalog(env.CQC_MACHINE_PARTS_CATALOG);
for(const name of ['cadence','envol','envol-machines','pass16-core-sprites','bruitages'])run(lib(name),name);
const api=env.CQC_BRUITAGES;
run(core.slice(core.indexOf('const CATALOG='),core.indexOf('const CHRONICLES=')),'core');
const branch=core.slice(core.indexOf('  function fighter(c,f,t'),core.indexOf('    if(window.CQC_PASS17_CORE_COSTUMES?.drawFighter('));
const call=core.match(/\n    fighter\(c,visual,t[^)]*\);c.restore\(\);/)[0].split(';')[0];
run('const hooks={renderOptions:{},getMove,manualImported:()=>false};function pass16SpriteHooks(){return hooks;}'+branch+'}\nfunction renderCore(c,f,t,s){const visual={...f,health:Math.max(1,f.health)};'+call+';};','core-paint');
const ctx={save(){},restore(){},translate(){},scale(){}};
const motion=(p,uid)=>actors.motionContext({f:{uid},face:p.face,vx:p.vx,x:p.x},1.12);
function coreRun(slot=0,mode='walk',count=70){
 const fighter=slot?'opponent':'player';
 const s=env.createMatch({mode:'training',externalDummy:true,player:'solid',opponent:'raiden',[fighter]:'khamsin'});
 const f=s.fighters[slot],voices=[],series=[];
 const forward=slot?{left:true}:{right:true};
 s.fighters[0].x=240;s.fighters[1].x=1080;
 for(let n=1;n<=count;n++){
  const input=[{},{}];
  input[slot]={press:[],...(mode==='jump'?(n===3?{press:['jump']}:{}):mode==='walk'?forward:{})};
  env.stepMatch(s,input);
  api.observeCore(s,env.getMove,(clip,x)=>voices.push({n,clip,x}));
  const y=Math.round(-f.y),x=Math.round(f.x);
  last=null;
  env.renderCore(ctx,f,n/60,s);
  const {p,id}=last;
  const view=parts.pose(catalog.get(id),p),b=actors.bounds(id),sc=420/b.height;
  const pair=['near','far'].map(name=>{
   const [u,v]=view.get(name+'_foot').matrix.slice(4);
   return [x+sc*(u-b.left-b.width/2),y-sc*(v+b.top+b.height)];
  });
  const matrix=Array.from(view,([k,o])=>[k,...o.matrix.map(v=>+v.toFixed(5))]);
  series.push({n,x,y,vy:f.vy,scale:sc,key:f.animKey,frame:f.animFrame,action:p.action,air:p.machineAir?.m?.at,root:p.machineMotion?.travelX,mask:p.machineStance,pair,matrix});
 }
 return {id:f.id,health:f.health,speed:f.speed,slot,mode,voices,series};
}
const classes={contains:()=>false};
env.document={baseURI:'http://127.0.0.1/modules/unified-versus-v055.html',
  body:{classList:classes},documentElement:{classList:classes},hidden:false,addEventListener(){},
  createElement:()=>({addEventListener(k,f){events[k]=f},setAttribute(){}})};
env.addEventListener=(k,f)=>events[k]=f;
api.mount({classList:classes,after(){}});
events.pointerdown({isTrusted:true});
const uids=actors.status().playableUIDs;
const shadow=env.CQC_MACHINE_PARTS;
env.CQC_MACHINE_PARTS={...shadow,create:()=>registry};
for(const name of ['pass19-combat-additions','pass40-fenrir-admission-v1','pass40-fenrir-controller-v1',
 'pass40-fenrir-data-v1','pass40-fenrir-native-v1'])run(lib(name),name);
env.CQC_MACHINE_PARTS=shadow;
const fenrir='pass19__fenrir_mgr';
function drive(uid,face,n=61,{speed=3.35,wet=false,block=false,air=false,still=false}={}){
 const f={uid},actor={f,face,slot:0,x:face===1?260:1010,y:air?472:568,vx:face*speed,onGround:!air,life:10000,block};
 const s={phase:'fight',stage:{wet},frame:0};
 env.CQC_OPTIQUE_MATIERES={wet:stage=>stage.wet};
 const result=[],keys=[],marks=[],heardBefore=heard.length;
 let mark=0,previous=0;
 env.CQC_BRUITAGES={...api,markSupport(q,mask){mark=mask;api.markSupport(q,mask)}};
 api.silence();
 for(let i=0;i<n;i++){
  advance();mark=0;s.frame++;
  if(!still)actor.x+=actor.vx;
  const m={worldX:actor.x,velocityX:actor.vx,nativeWorldScale:1.12};
  const p={time:s.frame/60,frame:s.frame,entityKey:'machine-'+uid+face,walk:true,guard:block,
   jump:air,airVelocity:air?2:undefined,airSpeed:12.6,nativeSpriteMotion:m,machineMotion:motion(actor,uid)};
  const before=heard.length;
  assert.ok(actors.drawPlayable(ctx,f,actor.x,actor.y,face,1.12,p));
  api.foot(s,actor,actor.x,m);api.foot(s,actor,actor.x,m);
  const model=last.p;
  let real=0;
  if(uid!==fenrir){
    if(model.pass34LightMotion?.walking){
      real=model.pass34LightMotion.legs.reduce((acc,q,j)=>q.stance?acc|(1<<j):acc,0);
    }else if(model.machineStance) real=model.machineStance;
    assert.equal(mark,real,uid);
  }
  if(mark&&previous&&(mark&~previous))marks.push(s.frame);
  previous=mark;
  if(before!==heard.length){
    assert.equal(heard.length,before+1);
    const voice=heard.at(-1),clip=['shoe','drain','bearing'].find(k=>api.effect(device,k)===voice.buffer);
    assert.ok(clip);
    assert.ok(marks.includes(s.frame),uid+' at '+s.frame);
    result.push(s.frame);keys.push(clip);
  }
 }
 env.CQC_BRUITAGES=api;
 return {uid,face,count:heard.length-heardBefore,result,keys,marks};
}
test('La marche de Khamsin utilise la position réellement peinte dans les deux sens',()=>{
 for(const slot of [0,1]){
  const {series,voices}=coreRun(slot,'walk',96);
  assert.ok(voices.length>=7&&voices.length<=12);
  for(let i=1;i<series.length;i++){
   const a=series[i-1],b=series[i];
   assert.ok(a.x!==b.x);
   const distance=b.pair.map(([x,y],j)=>Math.hypot(x-a.pair[j][0],y-a.pair[j][1]));
   assert.ok(Math.min(...distance)<1e-8,'aucun appui fixe au tick '+b.n);
   if(voices.some(v=>v.n===b.n))assert.ok(b.mask&~a.mask);
  }
  for(const [i,v]of voices.entries()){
   assert.equal(v.clip,'shoe');
   assert.equal(Math.round(v.x),series[v.n-1].x);
   if(i)assert.ok(v.n-voices[i-1].n>=8);
  }
 }
});

test('Le saut libre du porteur suit les 19 expositions du même solveur aérien',()=>{
 assert.ok(core.includes('../src/cqc-envol-machines.js'));
 for(const slot of [0,1]){
  const {series,voices}=coreRun(slot,'jump',47);
  const air=series.filter(p=>p.key.startsWith('jump'));
  assert.equal(air.length,42);
  assert.equal(new Set(air.map(p=>p.air)).size,19);
  assert.equal(new Set(air.map(p=>JSON.stringify(p.matrix))).size,19);
  assert.ok(air.every(p=>!p.root&&!p.mask));
  const high=air.reduce((a,b)=>a.y<b.y?a:b);
  assert.ok(high.pair.every(([x,y],j)=>Math.abs(y-high.y-series[0].pair[j][1])>5));
  assert.deepEqual(voices.map(({n,clip})=>[n,clip]),[[3,'spring'],[45,'tread']]);
 }
});

test('Réduction des mouvements, immobilité et verrouillage du pilote',()=>{
 run('hooks.renderOptions.reducedMotion=true');
 try{
  const {series,voices}=coreRun(0,'walk',26);
  assert.equal(voices.length,0);assert.ok(series.every(p=>!p.mask));
  const air=coreRun(1,'jump',45).series.filter(p=>p.key.startsWith('jump'));
  assert.equal(new Set(air.map(p=>JSON.stringify(p.matrix))).size,1);
 }finally{run('hooks.renderOptions.reducedMotion=false')}
 const s=env.createMatch({mode:'training',externalDummy:true,player:'khamsin',opponent:'solid'});
 const f=s.fighters[0];
 for(const input of [{},{right:true,guard:true},{down:true}]){
  env.stepMatch(s,[input,{}]);
  const before=JSON.stringify(s);
  for(let n=0;n<3;n++)env.renderCore(ctx,f,n/60,s);
  assert.equal(JSON.stringify(s),before);
  assert.ok(!last.p.machineStance&&!last.p.machineAir);
 }
});

test('Seuls les assemblages en appui et une patte par diagonale sont audibles',()=>{
 const ground=uids.filter(id=>/walker|dwalker|__mk[23]|gekko|khamsin/.test(id));
 assert.equal(ground.length,12);
 for(const uid of [...uids,fenrir]) for(const face of [-1,1]){
  const r=drive(uid,face,38);
  if(!ground.includes(uid)&&uid!==fenrir){assert.equal(r.count,0,uid);continue;}
  assert.ok(r.count>0,uid+' '+face);
  for(let i=1;i<r.result.length;i++)assert.ok(r.result[i]-r.result[i-1]>=8);
 }
});

test('La surface et la taille nuancent les contacts, une parade ou un mur restent muets',()=>{
 for(const uid of ['core__khamsin','completion__mk2_mgs4',fenrir]){
  const key=uid==='core__khamsin'?'shoe':'bearing';
  const base=drive(uid,1,39);
  assert.ok(base.keys.includes(key));
  const wet=drive(uid,1,39,{wet:true});
  assert.ok(wet.keys.length&&wet.keys.every(k=>k==='drain'));
  for(const q of [{block:true},{still:true},{air:true}])assert.equal(drive(uid,-1,18,q).count,0);
 }
});
