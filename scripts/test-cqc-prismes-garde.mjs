import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html'),versus=read('modules/unified-versus-v055.html');
const h=createContext({setTimeout,clearTimeout,Image:class {
  set src(file){
    const sheet=Object.values(h.CQC_PASS18_VFX_CATALOG.effects).find(a=>a.file===file);
    if(sheet){this.naturalWidth=sheet.width;this.naturalHeight=sheet.height;}
    else if(file.endsWith('owl-puppets-companion-native-v1.png')){this.naturalWidth=1227;this.naturalHeight=1281;}
    else throw Error(file);
    this.onload();
  }
}});
h.window=h;
for(const name of ['original-fighters-reprise','pass8-combat-engine','pass18-vfx-catalog',
  'pass19-new-vfx-catalog','pass18-vfx-bridge','projectile-flight','impacts','tranchant','tranchant-reperes','frappe','frappe-reperes']){
  runInContext(read('src/cqc-'+name+'.js'),h);
}
const I=h.CQC_IMPACTS,V=h.CQC_PASS18_VFX,F=h.CQC_PROJECTILE_FLIGHT;
assert(await V.whenReady([],{engine:'core'}));
runInContext(core.match(/const PW_AI_IDS=.*$/m)[0]+'\n'+
  core.slice(core.indexOf('const ACID_CARDS = '),core.indexOf('/** Large encounters'))+
  ';globalThis.E={createDuelMatch,spawnProjectile,updateProjectiles,getMove,hurtbox,hitbox,stepMatch,emptyInput,beginMove};',h);
const E=h.E,vs=h.CQCCombat048Pass8;
const renderer=core.slice(core.indexOf('  const contactTypes='),core.indexOf('  // Geometric stage studies.'));
const open=()=>runInContext('(()=>{let visualTime=0,flash=0,shake=0,lastEvent=-1,fx=[],marks=[];\n'+renderer+'\nreturn{update,get fx(){return fx}};})()',h);
function update(r,s){
  const before=JSON.stringify(s);
  r.update(s.events,1/60,s);
  const a=I.blows(s,s.events,E.hurtbox,E.hitbox,E.getMove);
  assert.equal(I.blows(s,s.events,E.hurtbox,E.hitbox,E.getMove),a);
  assert.equal(JSON.stringify(s),before);
}
function brush(){
  const ink=[],sprites=[];
  const path=(...a)=>{assert(a.every(Number.isFinite));ink.push(a);};
  const c=new Proxy({ink,sprites,globalAlpha:1,beginPath:()=>ink.push([]),
    drawImage:(im,...a)=>sprites.push(a),moveTo:path,lineTo:path,quadraticCurveTo:path,
    createRadialGradient(){return {addColorStop(){}};}},{get:(o,k)=>o[k]??(()=>{})});
  return c;
}
function melee(face,name,mode){
  const player=mode==='bladeParry'?'raiden':mode==='armor'?'volgin':'boss';
  const s=E.createDuelMatch({player:face>0?'snake':player,opponent:face>0?player:'snake',mode:'local'});
  const [a,d]=face>0?s.fighters:[s.fighters[1],s.fighters[0]];
  s.phase='fight';s.frame=200;
  a.x=800-face*51;d.x=800+face*51;
  assert(E.beginMove(s,a,name));a.attack.t=E.getMove(a,name).startup-1;
  const inputs=[E.emptyInput(),E.emptyInput()];
  if(mode==='counter'||mode==='bladeParry'){
    assert(E.beginMove(s,d,mode));d.attack.t=E.getMove(d,mode).startup-1;
  }else if(mode==='armor'){
    assert(E.beginMove(s,d,'heavy'));d.attack.t=1;
  }else if(mode==='air')d.y=name==='medium'?127:52;
  else{
    inputs[d.slot].guard=true;inputs[d.slot].down=name==='sweep';
    if(mode==='break')d.guard=1;
  }
  const r=open();s.events=[];update(r,s);
  const box=E.hitbox({...a,attack:{...a.attack,t:a.attack.t+1}});
  E.stepMatch(s,inputs);update(r,s);
  return {s,a,d,r,box};
}

test('Core — garde, parade et interruption dans la zone commune des deux volumes',()=>{
  for(const face of [-1,1])for(const name of ['sweep','medium']){
    for(const mode of ['guard','counter','bladeParry','armor','air']){
      const {s,d,r,box}=melee(face,name,mode);
      const kind=mode==='air'?'hit':mode==='counter'?'parry':mode==='guard'?'justguard':mode;
      const fx=r.fx.find(f=>f.type===kind),e=s.events.find(e=>e.type===kind);
      assert(fx&&e);
      const mark=I.point(fx),b=E.hurtbox(d);
      assert.equal(mark.face,face);
      assert.equal(mark.projectile,false);
      assert.equal(mark.close,true);
      assert.equal(mark.low,name==='sweep');
      for(const volume of [b,box]){
        assert(fx.x>=volume.x&&fx.x<=volume.x+volume.w);
        assert(fx.y>=volume.y&&fx.y<=volume.y+volume.h);
      }
      if(name==='sweep')assert(e.y>box.y+box.h);
      assert.equal(mark.x,fx.x);assert.equal(mark.y,-fx.y);
    }
  }
});

test('Core — les deux annonces restent présentes, un seul éclat de garde est dessiné',()=>{
  const {s,r}=melee(1,'sweep','break'),c=brush();
  for(const event of ['justguard','guardbreak']){
    assert(s.events.some(e=>e.type===event));
    const f=r.fx.find(e=>e.type===event);assert(f&&f.y<=73);
    assert(V.drawCoreFX(c,f,f.x,-f.y,{noFlash:true}));
  }
  assert.equal(c.sprites.length,1);assert(c.ink.length>0);
});

function shot(id,move,face,defense){
  const rival=defense==='deflect'?'fox':defense==='bladeRush'?'raiden':
    defense==='magneticField'?'fortune':defense==='hornetGuard'?'pain':'snake';
  const event=defense==='magneticField'?'fieldDeflect':
    defense==='block'||defense==='hornetGuard'?'block':'deflect';
  const s=E.createDuelMatch({player:id,opponent:rival,mode:'local'}),[a,d]=s.fighters;
  const m=E.getMove(a,move),r=open();
  s.phase='fight';s.frame=200;
  a.x=face>0?490:1110;d.x=face>0?770:830;a.facing=face;d.facing=-face;
  a.resource=99;a.attack={name:move,t:m.startup};
  E.spawnProjectile(s,a,m);a.attack=null;
  const q=s.projectiles[0];assert(q);
  if(defense==='block'){d.blocking=d.barrier=true;d.guard=100;d.guardEdge=0;d.crouch=m.level==='low';}
  else d.attack={name:defense,t:E.getMove(d,defense).startup};
  s.events=[];update(r,s);
  for(let n=0;n<80;n++){
    const [x,y,v]=[q.x,q.y,q.vx];s.frame++;s.events=[];E.updateProjectiles(s);update(r,s);
    const fx=r.fx.find(f=>f.type===event);if(!fx)continue;
    return {s,d,q,fx,x,y,v};
  }
  assert.fail('Défense absente '+move);
}

test('Core — le renvoi suit le segment entrant, la coupe détruit le projectile sans rebond',()=>{
  for(const face of [-1,1])for(const mode of ['deflect','bladeRush']){
    const {q,fx,x,y,v,d}=shot('solid','socom',face,mode),mark=I.point(fx);
    assert.equal(fx.y,y);assert.equal(mark.face,face);
    assert.equal(fx.x,d.x-face*125);
    assert((fx.x-x)*face>=-q.size&&(fx.x-(x+v))*face<=q.size);
    if(mode==='deflect'){
      assert.equal(q.owner,d.slot);assert.equal(q.travel,0);
      assert.notEqual(fx.x,q.x);assert(!mark.cut);
    }else{
      assert(q.hit);assert.equal(mark.cut,true);
    }
  }
});

test('Core — l’écran magnétique et les frelons se referment à leur propre point de contact',()=>{
  for(const face of [-1,1]){
    const effects=[];
    for(const mode of ['magneticField','hornetGuard']){
      const {fx,q,d,s}=shot('solid','socom',face,mode),mark=I.point(fx);
      assert(q.hit&&mark.projectile);assert.equal(mark.face,face);
      assert.equal(mark.field,mode==='hornetGuard'?'swarmBlock':'fieldDeflect');
      assert(s.events.some(e=>e.type===mark.field&&e.x===q.x&&e.y===q.y));
      assert.equal(fx.x,d.x-face*85);assert.equal(fx.y,q.y);
      const c=brush();assert(V.drawCoreFX(c,fx,fx.x,-fx.y,{noFlash:true}));
      effects.push(c.ink);
    }
    assert.notDeepEqual(...effects);
  }
});

test('Core — aucune main mémorisée après un changement de combattant ou une relecture isolée',()=>{
  const {s,a,d}=melee(1,'medium','bladeParry');
  assert(!a.attack);
  assert(I.blows(s,s.events,E.hurtbox,E.hitbox,E.getMove)?.size);
  s.fighters[d.slot]={...d};
  assert.equal(I.blows(s,s.events,E.hurtbox,E.hitbox,E.getMove),undefined);
  assert.equal(I.blows({...s},s.events,E.hurtbox,E.hitbox,E.getMove),undefined);
});

test('Core — garde sans perte de santé sur chaque trajet guidé',()=>{
  for(const face of [-1,1])for(const [id,name]of [['dirtyduck','ohBoomerang'],['hawk','gbLowBoomerang'],['hawk','gbHawkDive']]){
    const {s,d,q,fx}=shot(id,name,face,'block'),mark=I.point(fx);
    assert(!s.events.some(e=>['boomerangHit','hawkHit'].includes(e.type)));
    const b=E.hurtbox(d);
    assert(mark.projectile);assert.equal(mark.face,face);
    assert.equal(fx.x,face===1?b.x:b.x+b.w);
    assert(Math.abs(fx.y-q.y)<=q.size);
  }
});

const guardLine=versus.split('\n').find(l=>l.includes('window.CQC_IMPACTS.guard(c,p,Combat.box(p),view)'));
assert(guardLine);
const guard=runInContext('(c,p,view)=>{const Combat=CQCCombat048Pass8,active=false;'+guardLine+'}',h);
const camera={zoom:1,toX:x=>x,toY:y=>y,noFlash:true};
test('Versus — aucun trou sur la garde maintenue pendant la récupération',()=>{
  const f=h.CQC_ORIGINAL_FIGHTERS.clone()[0];
  for(const side of [0,1])for(const low of [false,true]){
    const s=vs.create(f,f,{training:true}),a=side?s.b:s.a,d=side?s.a:s.b;
    s.a.x=608;s.b.x=672;
    const input=[{},{}];input[d.slot]={guard:true,down:low};
    assert(vs.start(s,a,low?'low':'heavy'));
    let stun=0,settled,first;
    for(let n=0;n<75;n++){
      vs.step(s,input);
      const c=brush(),still=brush(),repeat=brush();
      guard(c,d,camera);guard(repeat,d,camera);guard(still,d,{...camera,reducedMotion:true});
      assert.deepEqual(c.ink,repeat.ink);assert(c.ink.length>0);
      if(!settled)settled=still.ink;
      assert.deepEqual(still.ink,settled);
      if(d.blockstun>0){
        if(!first)first=c.ink;
        stun++;
      }else if(stun){
        assert.notDeepEqual(first,c.ink);break;
      }
    }
    assert(stun>4);
  }
});

test('Versus — la surface du dessin prime sur un libellé de lame, le tir reste indépendant',()=>{
  const f=h.CQC_ORIGINAL_FIGHTERS.clone()[0],s=vs.create(f,f,{training:true}),a=s.a,d=s.b;
  const samples=[
    ['core__raiden_mgs4','low','blade','kick','cqc-impact'],
    ['core__owl','light','knife','fist','cqc-impact'],
    ['core__sundowner','light','machete','red','hf-red-slash'],
    ['core__blade_wolf','heavy','blade','saw','chainsaw-sparks'],
    ['core__raging_raven','heavy','strike','claw','cqc-impact']
  ];
  for(const [uid,slot,tag,part,id]of samples){
    const body={...a,f:{...f,uid,costume:'original'},face:1};
    const m={kind:'melee',slot,tag,level:'mid'};
    const effect={kind:'hit',x:d.x,y:d.y-165,tag,t:36,max:40};
    I.capture(body,d,m,null,vs.box(d),null)(effect,'hit',320);
    const mark=I.point(effect);assert.equal(mark.part,part);
    assert.equal(mark.effect||V.effectFor(effect),id);
    const round={x:d.x,y:d.y-143,vx:12,vy:0},shot={...effect};
    I.capture(body,d,m,round,vs.box(d),null)(shot,'hit',320);
    assert.equal(I.round(shot),round);assert(!I.point(shot).part);
  }
  const move=f.combat.moves.light,c=brush();
  a.attack={def:move};assert(V.drawMelee(c,a,move,.3,1,camera));
  assert.equal(c.sprites.length,0);assert(c.ink.length>0);
});

test('Versus — pas de fragments en mouvement réduit ou lorsque les projections sont désactivées',()=>{
  const f=h.CQC_ORIGINAL_FIGHTERS.clone()[0],s=vs.create(f,f,{training:true});
  const m=f.combat.moves.heavy,fx={kind:'guard',max:40,t:36,tag:m.tag};
  I.capture(s.a,s.b,m,null,vs.box(s.b),null)(fx,'break',1);
  function paint(age,opts){
    const c=brush();fx.t=40-age;
    assert(V.drawFX(c,fx,0,0,1,{...camera,...opts}));return c;
  }
  const rich=paint(5,{noFlash:false}),light=paint(5,{quality:2}),dry=paint(5,{spray:false});
  assert(rich.ink.length>light.ink.length&&light.ink.length>dry.ink.length);
  const a=paint(1,{reducedMotion:true}),b=paint(9,{reducedMotion:true});
  assert.deepEqual(a.ink,b.ink);assert.deepEqual(a.sprites,b.sprites);
  const end=paint(I.point(fx).duration,{});
  assert.equal(end.ink.length+end.sprites.length,0);
});

test('Versus — au contact d’un corps large la garde ne passe pas derrière la main',()=>{
  const f=h.CQC_ORIGINAL_FIGHTERS.clone()[0],s=vs.create(f,f,{training:true});
  for(const side of [0,1]){
    const a=side?s.b:s.a,d=side?s.a:s.b,dir=side?-1:1;
    const m=f.combat.moves.light;
    a.x=640;d.x=640+dir*56;d.f={...f,visual:{...f.visual,kind:'quadruped'}};
    a.attack={name:'light',def:m,t:m.startup,id:1};
    const box=vs.box(d),attack=vs.hitbox(a);
    assert(vs.overlap(box,attack));
    const fx={kind:'guard',max:40,t:40,tag:m.tag};
    I.capture(a,d,m,null,box,attack)(fx,'guard',48);
    const mark=I.point(fx);
    for(const b of [box,attack])assert(mark.x>=b.x&&mark.x<=b.x+b.w);
  }
});
