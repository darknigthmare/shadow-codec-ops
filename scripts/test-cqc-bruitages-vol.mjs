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
    createBiquadFilter(){
      return {...link(),frequency:{},gain:{},disconnect(){this.disconnected=true;}};
    }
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
  for(const name of [...scripts,'tranchant','tranchant-reperes','frappe','frappe-reperes','bruitages']){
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

test('Guard preparations cannot overwrite the stock impact or the heavy machine seal',()=>{
  const text=read('src/cqc-bruitages.js').split('const sounds = {')[1].split('\n  };')[0];
  const keys=Array.from(text.matchAll(/^    (\w+): \[/gm),m=>m[1]);
  assert.ok(keys.length>210);
  assert.deepEqual(keys,[...new Set(keys)]);
  const ctx={sampleRate:48000,createBuffer(_,n,hz){
    const array=new Float32Array(n);return{duration:n/hz,getChannelData:()=>array};
  }};
  for(const [guard,action]of [['stockGuard','butt'],['gasket','seal']]){
    const a=v.fx.effect(ctx,guard),b=v.fx.effect(ctx,action);
    assert.ok(a && b && a.duration<b.duration);
    const energy=z=>z.getChannelData(0).reduce((sum,x)=>sum+x*x,0);
    assert.ok(energy(b)>energy(a)*2);
  }
  for(const side of [0,1]){
    const idle=v.duel('ocelot',460,side);
    const slot=Object.keys(idle.p.f.combat.moves).find(k=>idle.p.f.combat.moves[k].kind==='parry');
    v.run(idle,40,slot);
    assert.equal(v.hits('stockGuard').length,1);assert.deepEqual(v.times('butt'),[]);
    v.run(v.duel('fury',460,side),42,'specialBack');
    assert.equal(v.hits('gasket').length,1);assert.deepEqual(v.times('seal'),[]);
    c.run(c.duel('raven',84,side),40,'heavy');
    assert.equal(c.hits('butt').length,1);assert.deepEqual(c.times('stockGuard'),[]);
    v.run(v.duel('raven',84,side),40,'specialDown');
    assert.equal(v.hits('butt').length,1);
  }
});

test('A missed search operates the lens once without certifying a lock',()=>{
  for(const side of [0,1]){
    for(const far of [false,true]){
      const d=v.duel('crying_wolf',far?760:128,side);
      v.run(d,60,'specialForward');
      assert.deepEqual(v.times('dial'),far?[26]:[]);
      assert.deepEqual(v.times('scan'),far?[]:[26]);
      assert.equal(!!d.d.statuses.marked,!far);
    }
    v.run(v.duel('sam',780,side),60,'specialForward');
    assert.deepEqual(v.times('scabbard'),[28]);assert.deepEqual(v.times('scan'),[]);
    const broken=v.duel('crying_wolf',720,side);
    v.run(broken,60,'specialForward',(i,{p})=>{if(i===18)p.attack=null;return {};});
    assert.deepEqual(v.times('dial'),[]);
    c.run(c.duel('fatman',320,side),65,'detonate');
    assert.deepEqual(c.times('latch'),[18]);assert.deepEqual(c.times('blast'),[]);
  }
});

test('The arm, card and beast use their own release and their real contact',()=>{
  for(const side of [0,1]){
    c.run(c.duel('mistral',84,side),58,'dwarfGekko');
    assert.deepEqual(c.times('releasePin'),[22]);assert.deepEqual(c.times('ram'),[22]);
    assert.deepEqual(c.times('swarm'),[]);
    c.run(c.duel('hawk',84,side),60,'gbHawkDive');
    assert.deepEqual(c.times('flutter'),[24]);assert.deepEqual(c.times('scratch'),[31]);
    c.run(c.duel('venus',84,side),135,'super');
    assert.equal(c.hits('cut').length,4);assert.deepEqual(c.times('hit'),[]);
    c.run(c.duel('owl',320,side),60,'gbPuppet');
    assert.deepEqual(c.times('winch'),[22]);assert.deepEqual(c.times('spin'),[]);
  }
  const decoy=c.duel('clown',390);
  c.run(decoy,60,'acPlay');
  assert.deepEqual(c.times('decoy'),[41]);assert.equal(c.starts.filter(q=>q.tick===41).length,1);
});

test('Poison and fire use one quiet aftereffect, only on an actual debit',()=>{
  for(const side of [0,1]){
    const d=c.duel('fear',84,side),paid=[];
    c.run(d,180,'poisonBolt',(t,{s})=>{
      if(s.events.some(e=>e.type==='poisonTick'&&e.damage>0))paid.push(s.frame);
      return {};
    });
    assert.deepEqual(c.times('thorn'),[20]);
    assert.deepEqual(c.times('mist'),[]);
    assert.ok(paid.length>1);assert.deepEqual(c.times('toxin'),[paid[0]]);
    const weak=c.duel('fear',84,side);
    c.run(weak,130,'poisonBolt',(t,{d})=>{if(t===25)d.health=1;return {};});
    assert.deepEqual(c.times('toxin'),[]);
    const flame=v.duel('firetrooper',84,side);
    v.run(flame,185,'special');
    const ticks=flame.s.events.filter(e=>e.type==='dot' && e.amount>0);
    assert.ok(ticks.length>3);
    assert.deepEqual(v.times('cinder'),[ticks[2].frame]);
  }
});

test('Retreat and sprint wait for their first free step and stay quiet at a wall',()=>{
  for(const side of [0,1]){
    for(const [id,slot,clip,at]of [['dirtyduck','ohRetreat','backstep',8],['runner_mg2','zgSprint','sprint',9]]){
      const d=c.duel(id,510,side),initial=d.p.x;
      c.run(d,57,slot);
      assert.notEqual(d.p.x,initial);assert.deepEqual(c.times(clip),[at]);
      const wall=c.duel(id,510,side);
      const west=(id==='dirtyduck')!==!!side;
      wall.p.x=west?90:1510;
      if(id==='runner_mg2')wall.p.input=west?{left:true}:{right:true};
      c.run(wall,57,slot);
      assert.deepEqual(c.times(clip),[]);
      const wet=c.duel(id,510,side,{stage:'mgs2-tanker-pont-exterieur'});
      c.run(wet,57,slot);
      assert.deepEqual(c.times('squelch'),[at]);assert.deepEqual(c.times(clip),[]);
    }
  }
});

test('One buffered swing follows the same face and loses only high frequencies with distance',()=>{
  for(const side of [0,1])for(const core of [true,false]){
    const r=core?c:v,far=r.duel('sam',830,side);
    r.run(far,64,'heavy');
    const swings=r.hits('cleaver');assert.equal(swings.length,1);
    const q=swings[0];travel(q,side?-1:1);
    const filter=q.source.to.to;
    assert.equal(filter.type,'highshelf');assert.equal(filter.frequency.value,1620);
    assert.ok(filter.gain.value< -5 && filter.gain.value>= -7);
    assert.ok(filter.disconnected);
    const near=r.duel('sam',350,side);r.run(near,64,'heavy');
    const n=r.hits('cleaver')[0];
    assert.ok(n && n.source.to.to.gain.value>filter.gain.value);
    assert.equal(n.tick,q.tick);assert.equal(n.buffer,q.buffer);
    assert.equal(n.source.playbackRate.value,q.source.playbackRate.value);
  }
});

test('A partial audio implementation retains the dry source and a mute releases the filter',()=>{
  for(const x of [{},{createBiquadFilter(){throw Error('offline');}}]){
    assert.equal(v.fx.shade(x,{}, {hz:920,loss:3}),undefined);
  }
  const r=room(true),bank=r.h.bank;
  assert.ok(bank.effect('whizz',160,1,325,{hz:1850,loss:4}));
  const q=r.starts[0],filter=q.source.to.to;
  assert.equal(filter.gain.value,-4);assert.equal(r.active.size,1);
  bank.setPaused(true);
  assert.ok(q.source.stopped&&filter.disconnected);
  assert.equal(r.active.size,0);
  assert.equal(bank.effect('whizz',160,2,325,{hz:1850,loss:4}),false);
});

test('Natural and mechanical strokes keep their actual implement on the body',()=>{
  const examples=[
    ['meryl_mgs1','low','kick','heel'],
    ['archive__ddog','light','pounce','padHit'],
    ['archive__ddog','special','jaw','biteDown'],
    ['archive__dhorse','heavy','hoof','hoofbeat'],
    ['npc53__end_parrot_mgs3','light','beak','puncture'],
    ['npc53__jd_ai_mgs4','light','carrier','pulseHit'],
    ['laughing_octopus','low','lash','grip'],
    ['screaming_mantis','heavy','hydraulic','ram']
  ];
  for(const side of [0,1])for(const [id,slot,movement,contact]of examples){
    const d=v.duel(id,84,side);
    v.run(d,57,slot);
    const damage=d.s.events.find(e=>e.type==='damage'&&e.actor===side&&!e.blocked);
    assert.ok(damage,id);
    assert.equal(v.hits(movement).length,1,id);
    assert.deepEqual(v.times(contact),[damage.frame],id);
    assert.deepEqual(v.times('hit'),[],id);
    if(id==='archive__ddog'&&slot==='special'){
      v.run(v.duel(id,84,side),57,slot,()=>({guard:true}));
      assert.deepEqual(v.times(contact),[],id);
    }
  }
});

function propRoom(core){
  const r=room(core);
  for(const name of ['ages-objets','ages-accessoires'])runInContext(read('src/cqc-'+name+'.js'),r.h);
  return r;
}

test('A paper plane, a ball and a wooden glider keep their own releases in both directions',()=>{
  const r=propRoom(false);
  for(const side of [0,1]){
    for(const [id,key,sound] of [
      ['meryl_mgs1','special','paperFold'],['meryl_mgs1','specialDown','rubber'],
      ['fortune','special','balsa'],['snake_acid2','specialDown','fan']
    ]){
      const duel=r.duel(id,540,side);
      duel.p.f={...duel.p.f,costume:'oc-child'};
      const m=duel.p.f.combat.moves[key];
      r.run(duel,m.startup+10,key,crouch);
      assert.equal(r.hits(sound).length,1,id+' '+key+' '+side);
      for(const quiet of ['rifle','rail','pistol','sniper','rocket','dart','sear']){
        assert.deepEqual(r.times(quiet),[],id+' '+key+' '+quiet);
      }
    }
    const original=r.duel('fortune',540,side);
    original.p.f={...original.p.f,costume:'oc-elder'};
    r.run(original,70,'special',crouch);
    assert.deepEqual(r.times('balsa'),[]);
    assert.equal(r.hits('rail').length,1);
  }
});

test('A child glider carries the near-miss pan through a ricochet and leaves ordinary shots alone',()=>{
  const r=propRoom(true);
  for(const side of [0,1]){
    const duel=r.duel('ocelot_mgsv',520,side);
    duel.p.costume='oc-child';
    r.run(duel,130,'lg_ocelot_mgsv_D',crouch);
    const turns=r.hits('ricochet'),passes=r.hits('paperPass');
    assert.equal(r.hits('balsa').length,1);
    assert.equal(turns.length,1);assert.equal(passes.length,2);
    assert.ok(passes[0].tick<turns[0].tick&&turns[0].tick<passes[1].tick);
    passes.forEach((v,i)=>travel(v,i===side?1:-1));
    assert.deepEqual(r.times('whizz'),[]);
    const ordinary=r.duel('ocelot_mgsv',520,side);
    r.run(ordinary,130,'lg_ocelot_mgsv_D',crouch);
    assert.deepEqual(r.times('balsa'),[]);assert.equal(r.hits('whizz').length,2);
  }
});

test('All 51 props have finite, short, distinct material cues including a consumed card and a point-blank throw',()=>{
  const r=propRoom(true),ctx={sampleRate:48000,createBuffer(_,n,hz){
    const array=new Float32Array(n);return{duration:n/hz,getChannelData:()=>array};
  }};
  const voices=['paperFold','balsa','rubber','tin','curl','clothToy','fan','fizz','paperPass','softPass'];
  const heard=voices.map(key=>{
    const clip=r.fx.effect(ctx,key),data=clip.getChannelData(0);
    assert.ok(clip.duration<.25&&clip.duration>.06&&data.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
    assert.ok(data.reduce((s,x)=>s+x*x,0)>1);
    return clip;
  });
  assert.equal(new Set(heard.map(a=>[...a.getChannelData(0).slice(0,320)].join(','))).size,voices.length);
  const shapes=new Set();
  for(const bundle of Object.values(r.h.CQC_AGE_TOYS)){
    for(const m of [...Object.values(bundle.versus),...Object.values(bundle.arcade)])shapes.add(m[1]);
  }
  assert.equal(shapes.size,51);
  const collected=new Set();
  for(const [uid,{arcade}] of Object.entries(r.h.CQC_AGE_TOYS)){
    for(const [key,[kind,shape]] of Object.entries(arcade)){
      const [name,acidCard]=key.split(':');
      const p={costume:'oc-child',id:uid.slice(6),attack:{name,cardKey:acidCard}};
      const match={fighters:[p],projectiles:[]};
      const sound=r.fx.core(ctx,'shot',{slot:0,x:100,y:160},match,()=>({acidCard:acidCard||undefined,projectile:{kind}}));
      assert.ok(heard.slice(0,8).includes(sound),uid+' '+shape);
      if(uid==='core__snake_acid2'&&acidCard==='tranq')assert.equal(sound,heard[4]);
      if(uid==='core__snake_acid'&&acidCard==='tranq')assert.equal(sound,heard[0]);
      collected.add(sound);
    }
  }
  assert.equal(collected.size,8);
});
