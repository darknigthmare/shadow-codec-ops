import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read = file => readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const lib = name => read('src/cqc-'+name+'.js');
const source = read('modules/unified-versus-v055.html');
const roster = JSON.parse(source.split('const FIGHTERS=')[1].split('];')[0]+']');
const fighter = name => roster.find(f=>f.uid==='core__'+name);
const core = read('modules/core-v032.html');
const room = createContext({Math});
room.window=room;
runInContext(core.slice(core.indexOf('const CATALOG='),core.indexOf('const CHRONICLES=')),room);
function rig() {
  const events={},played=[],store=new Map();
  let time=0,ctx,reduced=false,focused=true;
  const listen=(k,f)=>events[k]=f;
  const links=()=>({connect(node){this.target=node},disconnect(){}});
  class AudioContext {
    constructor(){ctx=this}
    destination={};state='running';sampleRate=48000;
    get currentTime(){return time}
    createGain(){return {gain:{},...links()}}
    createDynamicsCompressor(){return {threshold:{},knee:{},ratio:{},attack:{},release:{},...links()}}
    createStereoPanner(){return {pan:{},...links()}}
    createBuffer(c,n,rate){const a=new Float32Array(n);return{duration:n/rate,getChannelData:()=>a}}
    createBufferSource(){return {playbackRate:{},...links(),
      start(at){this.at=at;this.pan=this.target.pan?.value;played.push(this)},
      stop(){this.stopped=true}}}
  }
  const doc={hidden:false,addEventListener:listen,hasFocus:()=>focused,
    createElement:()=>({addEventListener:listen,setAttribute(){}})};
  const h=createContext({Math,document:doc,AudioContext,addEventListener:listen,
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
  for(const file of ['pass8-combat-engine','gestes','rituels-match','rituels-selection','provocation','bruitages'])
    runInContext(lib(file),h);
  const {CQC_BRUITAGES:fx,CQCCombat048Pass8:engine,CQC_RITUELS_MATCH:R}=h;
  h.CQC_COMBAT_SPRITES={strideEnabled:()=>!reduced,strideBounds:m=>m?.bounds};
  h.CQC_REPLIQUES={core__solid:'*',core__raiden:'*'};
  fx.mount({classList:{contains:()=>false},after(){}});
  const unlock=()=>events.pointerdown({isTrusted:true});
  const move=(n=1)=>{
    time+=n/60;
    for(const node of played)
      if(!node.stopped&&time>=node.at+node.buffer.duration/node.playbackRate.value)node.onended?.();
  };
  function fight(options={}){
    return engine.create(fighter('solid'),fighter('raiden'),{rounds:1,...options});
  }
  function tick(s,inputs=[{},{}]){
    engine.step(s,inputs);
    h.CQC_PROVOCATION.step(s,inputs);
    move();
    const before=JSON.stringify(s);
    fx.versus(s);fx.versus(s);
    assert.equal(JSON.stringify(s),before);
  }
  const is=(node,name)=>node?.buffer===fx.effect(ctx,name);
  return {get ctx(){return ctx},h,R,fx,played,events,store,move,tick,fight,is,unlock,
    reduced:on=>{reduced=on},focus:on=>{focused=on}};
}

test('Portrait changes respect user activation, focus, rapid browsing, mute and both volume settings',()=>{
  const r=rig(),f=fighter('solid'),cue=(kind='select',side=1)=>r.fx.choice(f,side,kind);
  cue();assert.equal(r.fx.status().context,'idle');
  r.unlock();cue('retrait');
  assert.equal(r.played.length,1);assert.ok(r.is(r.played[0],'slip'));
  assert.ok(r.played[0].pan<0);
  for(let n=0;n<6;n++){r.move();cue('quick')}
  assert.equal(r.played.length,1);
  cue('costume',2);assert.ok(r.is(r.played[1],'fit'));assert.ok(r.played[1].pan>0);
  r.events.blur();assert.equal(r.fx.status().active,0);
  r.focus(false);r.move(45);cue();assert.equal(r.played.length,2);
  r.focus(true);r.events.click({isTrusted:true});cue();assert.equal(r.played.length,2);
  r.events.click({isTrusted:true});
  for(const [masterVolume,sfxVolume] of [[0,80],[80,0],[40,50]]){
    const key='cqc-v044-profile';
    r.store.set(key,JSON.stringify({settings:{masterVolume,sfxVolume}}));r.events.storage({key});
    r.move(30);cue();
    assert.equal(r.fx.status().volume,masterVolume*sfxVolume/10000);
  }
  assert.equal(r.played.length,3);
  assert.ok(r.is(r.played[2],'strap'));
});

test('Both opening gestures precede control, and the COMBAT panel retains a separate exact edge',()=>{
  for(const round of [1,2]){
    const r=rig(),s=r.fight();r.unlock();s.round=round;
    const duration=s.phaseT=round===1?100:90;
    for(let i=0;i<duration;i++)r.tick(s);
    assert.equal(r.played.length,4);
    assert.equal(r.played.filter(x=>x.pan<0).length,1);
    assert.equal(r.played.filter(x=>x.pan>0).length,1);
    const at=name=>Math.round(r.played.find(x=>r.is(x,name)).at*60);
    assert.equal(at('slide'),duration-45);assert.equal(at('engage'),duration);
    for(const actor of [s.a,s.b]){
      const beats=r.R.beats(actor.f,'intro'),index=r.played.find(x=>actor.slot?x.pan>0:x.pan<0);
      assert.ok(beats.some(b=>r.R.accentFrame(actor.f,b,b===beats.at(-1)&&round===1?10:0)===Math.round(index.at*60)));
    }
  }
});

test('Reduced movement skips animated gestures and preserves the two timing signals',()=>{
  const r=rig(),s=r.fight();r.unlock();r.reduced(true);
  for(let i=0;i<100;i++)r.tick(s);
  assert.equal(r.played.length,2);
  assert.ok(r.is(r.played[0],'slide')&&r.is(r.played[1],'engage'));
  for(let i=0;i<90;i++)r.tick(s,[{taunt:true},{}]);
  assert.equal(r.played.length,3);assert.ok(r.is(r.played.at(-1),'link'));
});

test('A held taunt has one physical accent and cancels it immediately on interruption',()=>{
  for(const interrupted of [false,true]){
    const r=rig(),s=r.fight({skipIntro:true});r.unlock();
    for(let n=0;n<90;n++)r.tick(s,[{taunt:true,guard:interrupted&&n===2},{}]);
    assert.ok(r.is(r.played[0],'link'));
    if(interrupted){assert.equal(r.played.length,1);continue}
    assert.equal(r.played.length,2);
    const age=Math.round(r.played[1].at*60)-1;
    assert.equal(r.R.accentFrame(s.a.f,r.R.beatAt(s.a.f,'provocation',age)),age);
    assert.ok(r.played.every(x=>x.pan<0));
  }
});

test('Draw, time limit and KO are exclusive. The airborne loser lands at the rendered floor only once',()=>{
  for(const reason of ['tie','timeout','knockout']){
    const r=rig(),s=r.fight({skipIntro:true,seconds:1});r.unlock();
    if(reason==='timeout')s.b.life--;
    if(reason==='knockout'){
      s.a.x=680;s.b.x=740;s.b.life=1;s.b.y=425;s.b.onGround=false;s.b.vy=2;
    }
    for(let i=1;i<=60&&s.phase==='fight';i++)
      r.tick(s,[i===1&&reason==='knockout'?{slot:'heavy'}:{},{}]);
    assert.equal(s.phase,'roundEnd');
    const voice=r.played.filter(x=>['timeout','tie','knockout'].some(v=>r.is(x,v)));
    assert.equal(voice.length,1);assert.ok(r.is(voice[0],reason));
    if(reason!=='knockout')continue;
    const hit=s.frame;let age=0;
    while(r.R.fallY(s.b,age,false)<568)age++;
    const y=s.b.y;
    for(let i=0;i<85;i++)r.tick(s);
    const down=r.played.filter(x=>r.is(x,'tread')&&x.pan>0);
    assert.equal(down.length,1);assert.equal(Math.round(down[0].at*60),hit+age);
    assert.equal(s.b.y,y);assert.equal(s.b.onGround,false);
  }
});

test('Jump, contact in water and throw each retain only their own audio events',()=>{
  const r=rig(),s=r.fight({skipIntro:true});r.unlock();
  r.h.CQC_OPTIQUE_MATIERES={wet:stage=>stage.wet};
  s.stage={wet:true};s.a.x=571;s.b.x=610;
  for(let i=0;i<66;i++)r.tick(s,[{jump:i===0},{}]);
  assert.equal(r.played.length,2);assert.ok(r.is(r.played[0],'spray')&&r.is(r.played[1],'soak'));
  for(let i=0;i<36;i++)r.tick(s,[i?{}:{slot:'throw'},{}]);
  assert.equal(r.played.length,4);assert.ok(r.is(r.played[2],'grab')&&r.is(r.played[3],'plating'));
  assert.equal(r.played[2].at,r.played[3].at);
});

test('Loop exposures are gated by actual movement. Block, parry, flight, wall and hitstop are silent',()=>{
  const r=rig(),s=r.fight({skipIntro:true}),p=s.a;r.unlock();p.vx=4;
  const clip={loop:true,fps:10,frames:[{},{},{},{}]};
  const run=(extra={},stuck=false)=>{
    r.fx.silence();Object.assign(p,{attack:null,hit:0,block:false,crouch:false,onGround:true,y:568},extra);
    const n=r.played.length;
    for(let t=0;t<61;t++){
      r.move();s.frame++;
      if(!stuck)p.x+=4;
      const m={worldX:p.x,velocityX:p.vx};
      r.fx.markFoot(m,clip,t/60,Math.floor(t/6)%4);
      r.fx.foot(s,p,420,m);r.fx.foot(s,p,420,m);
    }
    return r.played.length-n;
  };
  assert.equal(run(),5);
  for(const lock of [{block:true},{hit:2},{attack:{def:{kind:'parry'}}},{onGround:false},{y:540},{crouch:true}])
    assert.equal(run(lock),0);
  assert.equal(run({},true),0);
  r.reduced(true);assert.equal(run(),0);
});

test('Core follows painted half-strides and actor pose frames without recording on the fighter',()=>{
  const r=rig(),s=room.createMatch({mode:'training',externalDummy:true,player:'solid',opponent:'raiden'});
  const out=[],send=(clip,x)=>out.push([s.frame,clip,x]);
  for(let n=1;n<80;n++){
    const input=n<30?{right:true}:n<52?{down:true}:n<75?{guard:true}:{};
    room.stepMatch(s,[input,{}]);
    const f=s.fighters[0],body=JSON.stringify(s);
    for(let j=0;j<2;j++){
      r.fx.observeCore(s,room.getMove,send);
      r.fx.coreFoot(s,f,{velocityX:f.speed,bounds:{phase:n/24,limbs:[{},{}]}});
    }
    assert.equal(body,JSON.stringify(s));
  }
  assert.deepEqual(out.map(row=>row.slice(0,2)),[[12,'step'],[24,'step'],[34,'cloth'],[56,'strap']]);
  assert.ok(out[0][2]<out[1][2]);
});

test('Core throws suppress duplicate landing. Weapon changes use one existing event each',()=>{
  const r=rig(),run=(player,action)=>{
    const s=room.createMatch({mode:'training',externalDummy:true,player,opponent:'raiden'});
    const out=[];
    if(action==='throw'){s.fighters[0].x=679;s.fighters[1].x=760}
    for(let t=1;t<=98;t++){
      const input=t===1||action==='d'&&t===65?{press:[action],down:action==='d'}:{};
      room.stepMatch(s,[input,{}]);
      for(const e of s.events)if(['grappleImpact','stance'].includes(e.type)){
        const buffer=r.fx.core(r.ctx,e.type,e,s,room.getMove);
        out.push([t,r.is({buffer},'slam')?'slam':r.is({buffer},'draw')?'draw':'latch']);
      }
      r.fx.observeCore(s,room.getMove,name=>out.push([t,name]));
    }
    return out;
  };
  r.unlock();
  assert.deepEqual(run('solid','throw'),[[15,'lift'],[32,'slam'],[72,'servo']]);
  assert.deepEqual(run('raiden_mgs2','d'),[[22,'latch'],[86,'draw']]);
});

test('Two opposite sheets can plant on different frames of the same seven fps walk',()=>{
  const catalog=createContext({CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{}}});
  runInContext(lib('pass16-sprite-catalog'),catalog);
  const entry=catalog.CQC_COMBAT_SPRITE_CATALOG.entries.core__ocelot_mgs2;
  for(const [clip,plant] of [[entry.actions.walk,1],[entry.oppositeActions.walk,0]]){
    const r=rig(),s=r.fight({skipIntro:true});r.unlock();
    assert.equal(clip.frames.length,2);assert.equal(clip.fps,7);
    s.a.vx=4;
    for(let i=0;i<6;i++){
      const index=i%2,motion={worldX:111+27*i,velocityX:4};
      const n=r.played.length;
      s.frame+=9;r.move(9);
      r.fx.markFoot(motion,clip,(i+.01)/7,index);
      r.fx.foot(s,s.a,222,motion);
      assert.equal(r.played.length-n,Number(i>0&&index===plant));
    }
  }
});

test('The bridge upper deck is ground. A ladder transition is not a second jump',()=>{
  const r=rig(),s={frame:0,round:1,phase:'fight',events:[],boss:{id:'harrier',deck:0},
    fighters:[{id:'solid',animKey:'idle',slot:0,x:300,y:280,vy:0,health:10000}]};
  const calls=[],observe=(y,vy,events=[])=>{
    Object.assign(s.fighters[0],{y,vy});s.events=events;s.frame++;
    r.fx.observeCore(s,null,(name,x)=>calls.push([name,x]));
  };
  observe(280,0);observe(310,5);observe(286,-4);observe(280,0);observe(280,0);
  assert.deepEqual(calls,[['land',300]]);
  observe(239,0);s.boss.deck=1;
  observe(0,0,[{type:'harrierDeck',slot:0}]);
  assert.equal(calls.filter(([name])=>name==='land').length,1);
});

test('Core waits for a new planted foot after pause, parry, knockback or a change of costume',()=>{
  const r=rig(),s={frame:0,round:1,phase:'fight',events:[],projectiles:[],
    fighters:[{id:'solid',animKey:'walkForward',slot:0,x:300,y:0,vy:0,health:10000}]};
  const calls=[];
  const step=(overrides={})=>{
    const f=s.fighters[0];
    Object.assign(f,{hitstun:0,blockstun:0,attack:null},overrides);
    ++s.frame; f.x+=4;
    r.fx.observeCore(s,()=>({kind:'parry'}),(name,x)=>calls.push([name,x]));
    r.fx.coreFoot(s,f,{velocityX:4,bounds:{phase:s.frame/2,limbs:[{}]}});
    return calls.length;
  };
  s.paused=true;for(let i=0;i<9;i++)assert.equal(step(),0);
  s.paused=false;
  for(let i=0;i<8;i++)assert.equal(step({attack:{name:'parry',t:i}}),0);
  for(let i=0;i<8;i++)assert.equal(step({hitstun:3}),0);
  for(let i=0;i<8;i++)assert.equal(step({blockstun:1}),0);
  r.reduced(true);
  for(let i=0;i<10;i++)assert.equal(step(),0);
  r.reduced(false);s.fighters[0]={...s.fighters[0],costume:'cyborg'};
  assert.equal(step(),0);
  assert.equal(step(),1);
  assert.equal(calls[0][0],'tread');
});

test('A decisive last-tick hit outranks the clock unless a team has a live reserve',()=>{
  for(const mode of ['solo','reserve','eliminated','ongoing']){
    const r=rig();r.unlock();
    runInContext(lib('p74-tag-team'),r.h);
    const m=fighter('meryl_mgs1'),teams=mode==='solo'?undefined:[[fighter('solid'),m],[fighter('raiden'),m]];
    const s=r.fight({skipIntro:true,teams});
    s.a.x=540;s.b.x=580;s.b.life=1;
    if(mode==='eliminated')s.teams[1].members[1].life=0;
    s.timer=s.a.f.combat.moves.heavy.startup;
    const final=s.timer;
    if(mode==='ongoing')s.timer+=100;
    for(let n=0;n<final;n++)r.tick(s,[n===0?{slot:'heavy'}:{},{}]);
    if(mode==='ongoing'){
      assert.equal(s.phase,'fight');
      assert.equal(r.played.filter(x=>r.is(x,'knockout')).length,1);
      for(let n=0;n<45;n++)r.tick(s);
      assert.equal(r.played.filter(x=>r.is(x,'relay')).length,1);
      continue;
    }
    assert.equal(s.phase,'roundEnd');assert.equal(s.timer,0);
    assert.equal(s.roundWinner,0);assert.equal(s.b.life,0);
    const voice=r.played.filter(x=>['timeout','tie','knockout'].some(v=>r.is(x,v)));
    assert.equal(voice.length,1);assert.ok(r.is(voice[0],mode==='reserve'?'timeout':'knockout'));
  }
});
