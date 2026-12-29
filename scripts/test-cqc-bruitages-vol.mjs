import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read = path => readFileSync(new URL('../public/cqc/' + path, import.meta.url), 'utf8');
const core = read('modules/core-v032.html');
const part = (from,to) => core.slice(core.indexOf(from),core.indexOf(to,core.indexOf(from)));
const roster = JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
const fighter = id => roster.find(f=>f.uid===id || f.uid==='core__'+id);

// Inspect the real starts, including automation on each StereoPannerNode.
// Advance on combat steps only. The bank and its cap are the game's own.
function room(isCore) {
  let now=0, ctx, tick, starts=[];
  const active=new Set(), listeners={};
  const link=()=>({connect(to){this.to=to;return to;},disconnect(){}});
  class AudioContext {
    constructor(){ctx=this;}
    state='running'; sampleRate=48000; destination={};
    get currentTime(){return now;}
    async resume(){this.state='running';}
    async suspend(){this.state='suspended';}
    createGain(){return {...link(),gain:{}};}
    createDynamicsCompressor(){return {...link(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    createStereoPanner(){
      return {...link(),pan:{steps:[],setValueAtTime(v,t){this.steps.push([v,t]);},
        linearRampToValueAtTime(v,t){this.steps.push([v,t]);}}};
    }
    createBuffer(_,n,rate){
      const samples=new Float32Array(n);
      return {duration:n/rate,getChannelData:()=>samples};
    }
    createBufferSource(){
      return {...link(),playbackRate:{value:1},start(at){
        this.end=at+this.buffer.duration/this.playbackRate.value;
        active.add(this);
        starts.push({tick,at,buffer:this.buffer,pan:this.to.pan,source:this});
      },stop(){this.stopped=true;active.delete(this);}};
    }
  }
  const listen=(k,f)=>{listeners[k]=f;};
  const h=createContext({Math,console,URL,AudioContext,addEventListener:listen,
    document:{hidden:false,addEventListener:listen,createElement:()=>({addEventListener:listen,setAttribute(){}})},
    localStorage:{getItem:()=>null,setItem(){}}});
  h.window=h;
  const scripts=isCore?['pass18-vfx-catalog','pass18-vfx-bridge']:['pass7-combat-fidelity',
    'pass8-combat-fidelity','impacts','pass18-vfx-catalog','pass19-new-vfx-catalog','pass18-vfx-bridge',
    'projectile-flight','pass19-smoke-mechanics','pass19-new-vfx-routes','p74-tag-team','pass8-combat-engine'];
  for(const name of [...scripts,'bruitages']){
    runInContext(read('src/cqc-'+name+'.js'),h,{filename:name});
  }
  const fx=h.CQC_BRUITAGES,E=h.CQCCombat048Pass8;
  if(isCore){
    runInContext(part('const CATALOG=','const CHRONICLES=')+
      part('const AUDIO_EVENTS=','const audioBank=createAudioBank()')+
      'const audioBank=createAudioBank(), renderer={camera:{x:640,zoom:1}}, soundOn=true, presentationEra=()=>"mgs3";let match;\n'+
      part('function stageAudioX(x){','// Both embedded challenges borrow')+
      'function relay(s){match=s;for(const e of match.events){'+
      part("if(AUDIO_EVENTS.includes(e.type)","if(e.type==='ko')announce")+'}'+
      core.match(/window\.CQC_BRUITAGES\?\.observeCore\?\.\(match,[^;]*;/)[0]+
      '}audioBank.setEnabled(true);Object.assign(globalThis,{renderer,bank:audioBank});',h);
  } else {
    h.CQC_PASS19_NEW_EFFECTS.registerFighters(roster);
    h.CQC_PASS7_COMBAT_FIDELITY.attachEngine(E);
    fx.mount({classList:{contains:()=>false},after(){}});
    listeners.keydown({isTrusted:true});
  }
  function advance(n){
    now+=n/60;
    for(const node of active)if(node.end<=now){active.delete(node);node.onended();}
  }
  function duel(id,distance,side=0,options={}){
    advance(36);starts=[];
    const [a,b]=side?['solid',id]:[id,'solid'];
    const s=isCore?h.createMatch({mode:'training',externalDummy:true,trainingHealthRecovery:false,
      seed:1964,player:a,opponent:b,...options}):E.create(fighter(a),fighter(b),{skipIntro:true,freeMeter:true,freeResource:true,...options});
    const pair=isCore?s.fighters:[s.a,s.b];
    pair[0].x=640-distance/2;pair[1].x=640+distance/2;pair[side].meter=100;
    return {s,p:pair[side],d:pair[1-side],side};
  }
  function listenTo(s,camera,elapsed=1){
    advance(elapsed);tick=s.frame;
    const before=JSON.stringify(s);
    if(isCore)h.relay(s);else {fx.versus(s,camera);fx.versus(s,camera);}
    assert.equal(JSON.stringify(s),before);
  }
  function run(duel,n,move,command=()=>({})){
    const {s,p,side}=duel;
    if(isCore)assert.ok(h.beginMove(s,p,move));
    for(let i=1;i<=n;i++){
      const inputs=[!isCore&&i===1?(typeof move==="string"?{slot:move}:move):{},command(i,duel)];
      if(side)inputs.reverse();
      if(isCore)h.stepMatch(s,inputs);else E.step(s,inputs);
      listenTo(s);
    }
    return starts;
  }
  const matches=(a,name)=>a.buffer===fx.effect(ctx,name);
  const hits=name=>starts.filter(v=>matches(v,name));
  const times=name=>hits(name).map(v=>v.tick);
  return {h,fx,active,duel,listenTo,run,hits,times,matches,get starts(){return starts;}};
}
const c=room(true),v=room(false);
const crouch=()=>({down:true});
function travel(cue,direction){
  const [[a,t],[b,u]]=cue.pan.steps;
  assert.equal(t,cue.at);
  assert.ok(u>t && u-t<.112 && u-t<cue.buffer.duration);
  assert.ok(Math.abs(a)<=.74 && Math.abs(b)<=.74 && (b-a)*direction>0);
}

test('Core follows one bullet past a crouch and back after a real ricochet',()=>{
  for(const side of [0,1]){
    c.h.renderer.camera={x:658,zoom:.88};
    const duel=c.duel('ocelot_mgsv',520,side);
    c.run(duel,130,'lg_ocelot_mgsv_D',crouch);
    const turns=c.hits('ricochet'),passes=c.hits('whizz');
    assert.equal(turns.length,1);assert.equal(passes.length,2);
    assert.ok(passes[0].tick<turns[0].tick&&turns[0].tick<passes[1].tick);
    passes.forEach((q,i)=>{
      travel(q,i===side?1:-1);
      const [a,b]=q.pan.steps;
      assert.ok(Math.abs((a[0]+b[0])/2-(duel.d.x-658)*.88/800)<1e-6);
    });
  }
  c.h.renderer.camera={x:640,zoom:1};
});

test('Core refunds a broken weapon without catching it or teleporting its sound',()=>{
  for(const [id,move,t,breakAt,clip] of [['dirtyduck','ohBoomerang',15,30,'stave'],['owl','gbPuppet',14,29,'rigging']]){
    for(const side of [0,1]){
      const duel=c.duel(id,id==='owl'?300:340,side);
      c.run(duel,70,move,(i,{s,d})=>{if(i===t)c.h.beginMove(s,d,'heavy');return {};});
      assert.deepEqual(c.times(clip),[breakAt]);
      for(const extra of ['latch','unwind','arc','debris'])assert.deepEqual(c.times(extra),[]);
    }
  }
  c.run(c.duel('dirtyduck',1100),130,'ohBoomerang',(i,{s,p})=>{
    if(i===59)c.h.beginMove(s,p,'ohRecall');return {};
  });
  assert.deepEqual(c.times('spin'),[20]);
  assert.deepEqual(c.times('arc'),[76]);
  assert.deepEqual(c.times('latch'),[118]);
  c.run(c.duel('owl',300),105,'gbPuppet',(i,{s,p})=>{
    if(i===64)c.h.beginMove(s,p,'gbPuppetRecall');return {};
  });
  assert.deepEqual(c.times('relay'),[89]);
  assert.deepEqual(c.times('arc'),[]);assert.deepEqual(c.times('unwind'),[]);
});

test('The arm retracts only when it moves, after the freeze, and the tripwire gets one blast',()=>{
  for(const side of [0,1]){
    c.run(c.duel('venom',326,side),72,'rocketArm');
    assert.deepEqual(c.times('plating'),[43]);
    assert.deepEqual(c.times('reel'),[50]);
    travel(c.hits('reel')[0],side?1:-1);
    assert.deepEqual(c.times('latch'),[62]);
    assert.equal(c.starts.filter(q=>q.tick===43).length,1);
    const duel=c.duel('viper',210,side);
    c.run(duel,94,'gbWire');
    assert.deepEqual(c.times('blast'),[94]);
    assert.equal(c.starts.filter(q=>q.tick===94).length,1);
    const hit=duel.s.events.find(e=>e.type==='hit');
    assert.ok(hit && c.fx.coveredHit({...hit,move:'heavy'},duel.s)===false);
  }
});

test('Core keeps one natural end per stream, misses only, and reads the surface of a bouncing shell',()=>{
  for(const [id,m,t,clip] of [['firetrooper','ohFlameRise',79,'embers'],['pyro','gbFirePatch',106,'embers'],
    ['python_mpo','poColdField',170,'rime'],['owl','gbPuppet',621,'unwind']]){
    c.run(c.duel(id,520),t+3,m);
    assert.deepEqual(c.times(clip),[t]);
  }
  c.run(c.duel('pyro',210),111,'gbFirePatch');
  assert.deepEqual(c.times('embers'),[]);
  for(const wet of [false,true]){
    c.run(c.duel('olga_mgs2',790,0,{stage:wet?'mgs2-tanker-pont-exterieur':'hangar'}),102,'lg_olga_mgs2_Down');
    assert.deepEqual(c.times(wet?'splash':'rebound'),[79]);
    assert.deepEqual(c.times(wet?'rebound':'splash'),[]);
    assert.deepEqual(c.times('blast'),[94]);
  }
});

test('A direct hit takes priority. A burst passing over the head gets one moving tail',()=>{
  for(const side of [0,1]){
    v.run(v.duel('meryl_mgs1',520,side),72,'special');
    assert.deepEqual(v.times('whizz'),[]);
    v.run(v.duel('meryl_mgs1',520,side),95,'super',crouch);
    assert.equal(v.hits('pistol').length,6);
    assert.equal(v.hits('whizz').length,1);
    travel(v.hits('whizz')[0],side?-1:1);
  }
});

test('A falling defender can still be hit after the centre is crossed. A broken throw has one break',()=>{
  const landing=v.duel('dirtyduck',340);
  v.run(landing,56,'specialDown',i=>({jump:i===24}));
  assert.ok(landing.s.events.some(e=>e.type==='damage'));
  assert.deepEqual(v.times('revolve'),[]);
  const broken=v.duel('dirtyduck',340);
  v.run(broken,74,'special',i=>i===29?{slot:'heavy'}:{});
  const event=broken.s.events.find(e=>e.type==='projectileDestroyed');
  assert.ok(event);assert.deepEqual(v.times('stave'),[event.frame]);
  assert.deepEqual(v.times('arc'),[]);assert.deepEqual(v.times('revolve'),[]);
});

test('Passing weapons follow the equipped knife and the actual assisting shooter',()=>{
  for(const side of [0,1]){
    const miller=v.duel('roster50__miller_mg2',520,side);
    miller.p.f={...miller.p.f,costume:'tuxedo'};
    v.run(miller,86,'specialDown',crouch);
    assert.equal(v.hits('blade').length,3);assert.equal(v.hits('knifePass').length,1);
    travel(v.hits('knifePass')[0],side?-1:1);
    assert.deepEqual(v.times('whizz'),[]);
    const a=fighter('meryl_mgs1'),b=fighter('solid');
    const teams=[[a,fighter('ninja_mg2')],[b,a]];
    const assisted=v.duel('meryl_mgs1',664,side,{teams:side?teams.reverse():teams});
    v.run(assisted,112,{teamAction:'assist'},crouch);
    assert.ok(assisted.s.events.some(e=>e.type==='assistStart'));
    assert.equal(v.hits('revolve').length,1);
    travel(v.hits('revolve')[0],side?-1:1);
    assert.deepEqual(v.times('whizz'),[]);
  }
});

test('Long-distance rockets and swarms sound once in transit, short flights do not',()=>{
  const id='cunningham';
  v.run(v.duel(id,916),139,'specialDown');
  assert.equal(v.hits('contrail').length,1);
  assert.ok(v.times('contrail')[0]>v.times('rocket')[0]+20);
  v.run(v.duel(id,320),110,'specialDown');
  assert.deepEqual(v.times('contrail'),[]);
  c.run(c.duel('pain',916),185,'hornets');
  assert.equal(c.hits('swarm').length,3);
  assert.equal(c.hits('swarmPass').length,1);
  travel(c.hits('swarmPass')[0],1);
});

test('A silent frame, a reversal, an expired track or a high miss cannot synthesize a near pass',()=>{
  function cross(kind,gap=36){
    const {s,d}=v.duel('meryl_mgs1',520);
    const q={id:1,owner:0,x:d.x-10,y:v.h.CQCCombat048Pass8.box(d).y-7-gap,vx:90,vy:0,age:17,life:27,
      hitTargets:{},burstId:1,def:s.a.f.combat.moves.special};
    s.projectiles=[q];s.frame=23;
    v.listenTo(s);
    q.x+=90;q.age++;q.life--;s.frame+=kind==='skipped'?2:1;
    if(kind==='reverse')q.vx=-20;
    if(kind==='paused')s.paused=true;
    if(kind==='hidden')v.h.document.hidden=true;
    if(kind==='hit')q.hitTargets[1]='out';
    v.listenTo(s,()=>({toX:x=>(x-640)*.5+640}));
    v.h.document.hidden=false;
    return v.hits('whizz').length;
  }
  for(const mode of ['reverse','skipped','paused','hidden','hit'])assert.equal(cross(mode),0,mode);
  assert.equal(cross('play',73),0);assert.equal(cross('play',72),1);
});

test('Core yields ambient slots to an impact and stops all starts when paused or muted',()=>{
  const r=room(true),bank=r.h.bank;
  for(let i=0;i<8;i++)assert.ok(bank.effect('whizz',160,i,310));
  assert.equal(bank.effect('whizz',160,8,310),false);
  for(let i=0;i<5;i++)assert.ok(bank.effect('hit',640,i+8));
  assert.equal(r.active.size,12);assert.ok(r.starts[0].source.stopped);
  bank.setPaused(true);
  assert.equal(r.active.size,0);assert.equal(bank.effect('whizz',320,14,460),false);
  bank.setPaused(false);bank.setEnabled(false);
  assert.equal(bank.effect('whizz',320,15,460),false);
  assert.doesNotThrow(()=>r.fx.sweepPan({value:.2},390,0,.12));
});

function machine(id,ticks,input,initialize){
  const r=room(true),s=r.h.createMatch({mode:'boss',bossId:id,seed:1964,difficulty:'normal'});
  while(s.phase==='intro')r.h.stepMatch(s);
  const start=s.frame;
  initialize?.(r.h,s);
  for(let t=1;t<=ticks;t++){
    r.h.stepMatch(s,[input(t,s),{press:[]}]);
    r.listenTo(s);
  }
  return {r,s,times:name=>r.times(name).map(t=>t-start)};
}

test('Both throws against Metal Gear D bounce with diminishing energy before the live fuse',()=>{
  for(const [key,launch] of [['a',20],['d',26]]){
    const {times}=machine('mgd',95,t=>({press:t===1?[key]:[]}));
    assert.deepEqual(times('rifle'),[]);
    assert.deepEqual(times('throw'),[launch]);
    assert.deepEqual(times('rebound'),[launch+38]);
    assert.deepEqual(times('shellTap'),[launch+55]);
    assert.deepEqual(times('blast'),[launch+66]);
  }
});

test('REX distinguishes an early SOCOM round, a real interception and chaff',()=>{
  for(const [delay,key] of [[21,'a'],[22,'a'],[34,'a'],[25,'b']]){
    let start;
    const {times}=machine('rex',139,t=>({left:t<=42,press:t===start+delay?[key]:[]}),(h,s)=>{
      assert.ok(h.startRexAttack(s,'missiles'));start=s.boss.attack.windup;
    });
    const trigger=start+delay;
    assert.deepEqual(times('intercept'),key==='a'&&delay>21?[trigger+12]:[]);
    assert.deepEqual(times('pistol'),key==='a'?[trigger+12]:[]);
    assert.deepEqual(times('emp'),key==='b'?[trigger+9]:[]);
  }
});

test('A guided shot takes its launch point from the actual trail. Cancelling leaves no flight',()=>{
  for(const cut of [false,true]){
    const {r,times}=machine('gander',91,t=>({press:t===1?['d']:cut&&t===31?['b']:[]}),(h,s)=>{
      s.boss.phase=2;s.fighters[0].resource=4;
    });
    assert.deepEqual(times('rocket'),[24]);
    assert.ok(Math.abs(r.hits('rocket')[0].pan.value-(36+.72*456-640)/800)<1e-6);
    assert.deepEqual(times('contrail'),cut?[]:[60]);
    if(!cut)travel(r.hits('contrail')[0],1);
  }
});
