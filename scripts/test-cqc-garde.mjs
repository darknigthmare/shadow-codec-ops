import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const versus=read('modules/unified-versus-v055.html'),core=read('modules/core-v032.html');
const roster=JSON.parse(versus.split('const FIGHTERS=')[1].split('];')[0]+']');
const fighter=id=>roster.find(f=>f.uid==='core__'+id);
function bench(){
  const h=createContext({});
  h.window=h;
  for(const name of ['pass8-combat-engine','gestes','sprite-renderer','cadence','pass16-core-sprites','garde'])
    runInContext(read('src/cqc-'+name+'.js'),h);
  runInContext(core.slice(core.indexOf('const CATALOG='),core.indexOf('const CHRONICLES=')),h);
  return h;
}
const h=bench();
const {CQC_GARDE:G,CQCCombat048Pass8:E,CQC_CADENCE:C,CQC_COMBAT_SPRITES:S,CQC_PASS16_CORE_SPRITES:K}=h;
const duel=()=>E.create(fighter('solid'),fighter('raiden'),{rounds:1,training:true});
const practice=()=>h.createMatch({mode:'training',externalDummy:true,player:'solid',opponent:'raiden'});
function step(s,a={},b={}){
  E.step(s,[a,b]);
  G.versusStep(s,E);
}
function facing(s,p=s.a,reduced=false,options={}){
  const pose={time:s.frame/60,frame:s.frame,guard:p.block,crouch:p.crouch,ko:p.life<=0,hit:p.hit>0,
    jump:p.y<567,walk:Math.abs(p.vx)>.5,animationActive:!!p.attack,nativeSpriteMotion:{worldX:p.x,velocityX:p.vx},
    restFrame:!p.attack&&p.onGround&&!p.crouch&&!p.block&&!p.blockstun&&!p.hit&&Math.abs(p.vx)<=.5?s.frame:undefined,...options};
  G.versus(s,p,pose,reduced);
  return pose;
}
const rendered=(s,i=0,renderOptions={})=>K.poseFor(s.fighters[i],s.frame/60,s,{getMove:h.getMove,renderOptions});
const score=p=>C.score('core__solid',p,null,'roll');
const fingerprint=p=>JSON.stringify(score(p));

test('The guard is observed once per simulation step before painting, including team members',()=>{
  for(const source of [versus,core]){
    assert.equal(source.match(/src="\.\.\/src\/cqc-garde\.js"/g)?.length,1);
    assert.ok(source.indexOf('cqc-cadence-marche.js')<source.indexOf('cqc-garde.js'));
  }
  assert.ok(versus.indexOf('Combat.step(s,[inputA,inputB])')<versus.indexOf('CQC_GARDE?.versusStep(s,Combat)'));
  const native=versus.slice(versus.indexOf('const nativePosePass22='),versus.indexOf('placeBody(body,p,rendered,px,py,'));
  assert.ok(native.indexOf('CQC_GARDE?.versus(')>0);
  assert.ok(native.indexOf('CQC_GARDE?.versus(')<native.indexOf('drawNative(body,'));
  const s=duel(),reserve={...s.a,slot:2,block:true};
  G.versusStep(s,{onField:()=>[reserve]});
  assert.equal(facing(s,reserve).defense.key,'high');
  s.frame+=2;
  assert.equal(facing(s,reserve).defense,undefined);
  G.versusStep(s,{onField:()=>[reserve]});
  assert.equal(facing(s,reserve).defense.age,0);
});
test('Versus retains both authored defensive strips and permits a retreat behind the guard',()=>{
  const s=duel(),watch=[];
  const base=duel();
  for(let i=0;i<60;i++){
    const a={guard:i<15||i>=30&&i<45,down:i>=15&&i<45,left:i<10};
    E.step(base,[a,{}]);step(s,a);
    const p=facing(s);
    assert.equal(S.actionName(p),i<15?'guard':i<45?'crouch':'idle');
    if(i<10){assert.equal(Math.abs(s.a.vx),1.2);assert.equal(p.walk,false);}
    if(i>=15&&i<45)assert.equal(p.actionTime,(i-15)/60);
    assert.deepEqual(p,facing(s));
    assert.deepEqual(s,base);
    watch.push(p);
  }
  assert.equal(watch[14].defense.key,'high');
  assert.equal(watch[15].defense.key,'duck');
  assert.equal(watch[30].defense.key,'low');
  assert.equal(watch[50].defense.returning,.04);
  assert.equal(watch[51].defense,undefined);
  assert.notEqual(fingerprint(watch[27]),fingerprint(watch[42]));
});
test('A real blocked hit stays covered after the input latch drops and the simulation is unmodified',()=>{
  const s=duel(),control=duel();
  for(const state of [s,control]){state.a.x=540;state.b.x=605;}
  let contact=0,latch=0;
  for(let i=0;i<40;i++){
    const a={slot:i===0?'light':null},b={guard:true};
    E.step(control,[a,b]);step(s,a,b);
    const p=facing(s,s.b);
    if(s.b.blockstun){
      if(!s.b.block)latch++;
      assert.equal(S.actionName(p),'guard');
      if(contact<2)assert.equal(p.defense.pulse,[.72,1][contact]);
      contact++;
    }
    assert.deepEqual(s,control);
  }
  assert.ok(contact>=6&&latch>=5);
});
test('Core holds the same local exposure through hitstop and pause while preserving its own source clock',()=>{
  const s=practice(),[a,b]=s.fighters;
  a.x=560;b.x=630;
  let blocked=0,held=0;
  for(let i=0;i<54;i++){
    const before=rendered(s,1),stop=s.hitstop;
    h.stepMatch(s,[i===0?{press:['a']}:{},{guard:true}]);
    const p=rendered(s,1);
    if(b.blockstun){
      blocked++;
      assert.equal(p.defense.key,'high');assert.equal(p.actionTime,b.animFrame/60);
      assert.equal(p.nativeSpriteMotion.source,'engine-core-owner');
      if(stop){assert.equal(fingerprint(before),fingerprint(p));held++;}
    }
    assert.equal(rendered(s,1,{reducedMotion:true}).defense,undefined);
    assert.equal(rendered(s,1,{preview:true}).defense,undefined);
    assert.equal(K.poseFor(b,s.frame/60,s,{}).defense,undefined);
  }
  assert.ok(blocked>=5&&held>0);
  s.paused=true;const snapshot=JSON.stringify(s),p=rendered(s,1);
  h.stepMatch(s,[{},{down:true}]);
  assert.equal(JSON.stringify(s),snapshot);assert.deepEqual(p,rendered(s,1));
});
test('A stance can be interrupted instantly, with no inherited motion on dash, jump, strike or throw',()=>{
  for(const input of [{right:true},{dash:true},{jump:true},{slot:'light'},{slot:'throw'}]){
    const s=duel();
    for(let i=0;i<8;i++)step(s,{guard:true});
    step(s,input);
    assert.equal(facing(s).defense,undefined,JSON.stringify(input));
    step(s,{});
    assert.equal(facing(s).defense,undefined);
  }
  for(const field of ['ko','hit','jump','ritual','getup','attack','moveSlot','versusMove','animationActive']){
    const s=duel();step(s,{guard:true});
    assert.equal(facing(s,s.a,false,{[field]:true}).defense,undefined);
  }
  const s=duel();step(s,{guard:true});
  assert.equal(facing(s,s.a,true).defense,undefined);
  assert.equal(facing(s,s.a,false,{motion:false}).defense,undefined);
  h.matchMedia=()=>({matches:true});
  try{assert.equal(facing(s).defense,undefined);}finally{delete h.matchMedia;}
  s.round++;assert.equal(facing(s).defense,undefined);
  s.phase='intro';G.versusStep(s,E);assert.equal(facing(s).defense,undefined);
});
test('Core ducks, closes the low guard and releases on the native pose, without affecting stride extraction',()=>{
  const s=practice(),f=s.fighters[0];
  const apply=input=>{h.stepMatch(s,[input,{}]);return rendered(s);};
  assert.equal(apply({down:true}).defense.key,'duck');
  const low=apply({guard:true,down:true});
  assert.equal(low.defense.key,'low');assert.equal(S.actionName(low),'crouch');
  assert.equal(apply({guard:true}).defense.key,'high');
  const back=apply({});
  assert.equal(back.restFrame,f.animFrame);assert.ok(back.defense.returning>0);
  const moving=apply({right:true});
  assert.equal(moving.defense,undefined);assert.equal(moving.walk,true);
  assert.equal(K.strideMotion(f,moving,s,1,'test').velocityX,f.speed);
  const high=apply({left:true});
  assert.equal(high.defense.key,'high');assert.equal(K.strideMotion(f,high,s,1,'test'),undefined);
  s.grapple={owner:0,target:1,t:2,impact:8,duration:20};assert.equal(rendered(s).defense,undefined);
});
test('Changing level repeatedly has bounded memory and a finite weight at every measured cadence',()=>{
  const s=duel(),poses=[];
  for(let i=0;i<176;i++){
    step(s,{guard:i<60||i>=120,down:i>=60});
    poses.push(facing(s));
  }
  const signatures=new Set();
  for(const uid of Object.keys(h.CQC_GESTES)){
    const take=poses.map(p=>C.score(uid,p,null,'roll'));
    signatures.add(JSON.stringify([take[4],take[27],take[143]]));
    for(let i=0;i<3;i++){
      const segment=take.slice(i*60,i*60+52);
      const n=new Set(segment.map(p=>JSON.stringify(p)));
      assert.ok(n.size>=18,uid+' '+n.size);
    }
    for(const {tilt,nod,drop,arm} of take){
      assert.ok(Math.abs(tilt)<=4.65&&Math.abs(nod)<=3.8&&Math.abs(arm)<=8.4&&drop>0&&drop<=3.88);
    }
  }
  assert.ok(signatures.size>=24);
  for(let i=0;i<360;i++){
    step(s,{guard:!!(i%2),down:!!(i%3)});
    const p=facing(s);
    assert.ok(JSON.stringify(p.defense).length<280);
    assert.ok(Object.values(score(p)).every(Number.isFinite));
  }
});
test('The planted glove can cushion the guard without sitting against the cane stop',()=>{
  const uid='roster50__kaz_mgsv';
  for(const down of [true,false])for(const guard of [true,false]){
    if(!down&&!guard)continue;
    const s=duel(),angles=new Set();
    for(let i=0;i<120;i++){
      step(s,{down,guard});
      const pose=facing(s),v=C.score(uid,pose,null,'staff');
      const tilt=v.tilt+.37*v.drop;
      assert.ok(Math.abs(tilt)<1.3);
      if(i===5)assert.equal(tilt>0,guard);
      if(i<=5||[9,12,17,25,34].includes(i))angles.add(tilt);
    }
    assert.equal(angles.size,11);
  }
});
test('The low strip changes from open crouch to closed guard on the lead knee',()=>{
  const poses=[false,true].map(guard=>{
    const s=duel();
    for(let i=0;i<5;i++)step(s,{down:true,guard});
    const p=facing(s);
    assert.equal(S.actionName(p),'crouch');
    return p;
  });
  for(const {uid}of roster){
    const [open,closed]=poses.map(p=>C.score(uid,p,null,'roll'));
    assert.ok(closed.tilt-open.tilt>=2,uid);
    assert.ok(open.arm>0&&closed.arm<0,uid);
    assert.ok(closed.drop>1.8*open.drop,uid);
  }
});
