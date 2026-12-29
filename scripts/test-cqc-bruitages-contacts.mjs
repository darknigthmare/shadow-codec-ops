import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read = file => readFileSync(new URL('../public/cqc/' + file, import.meta.url), 'utf8');
const core = read('modules/core-v032.html');
const part = (from, to) => core.slice(core.indexOf(from), core.indexOf(to,core.indexOf(from)));
const roster = JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
const fighter = id => roster.find(f => f.uid === 'core__' + id);

// Use the two actual post-step callbacks, including the Core sample bank.
// Time advances only on a game tick. Let short sources end between contacts.
function room(isCore) {
  const events = {}, active = new Set(), graph = () => ({connect(v){this.target=v;},disconnect(){}});
  let time=0, ctx, heard;
  class Device {
    constructor(){ctx=this;}
    state='running'; sampleRate=48000; destination={};
    get currentTime(){return time;}
    async resume(){this.state='running';}
    async suspend(){this.state='suspended';}
    createGain(){return {...graph(),gain:{}};}
    createStereoPanner(){return {...graph(),pan:{}};}
    createDynamicsCompressor(){return {...graph(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    createBuffer(_,n,rate){
      const samples=new Float32Array(n);
      return {duration:n/rate,getChannelData:()=>samples};
    }
    createBufferSource(){
      return {...graph(),playbackRate:{value:1},start(at){
        this.end=at+this.buffer.duration/this.playbackRate.value;
        active.add(this);
        heard.push({at,buffer:this.buffer,pan:this.target.pan?.value});
      },stop(){active.delete(this);}};
    }
  }
  const listen = (k,f) => {events[k]=f;};
  const h=createContext({Math,console,URL,AudioContext:Device,addEventListener:listen,
    document:{hidden:false,addEventListener:listen,createElement:()=>({addEventListener:listen,setAttribute(){}})},
    localStorage:{getItem:()=>null,setItem(){}}});
  h.window=h;
  const scripts=isCore?['pass18-vfx-catalog','pass18-vfx-bridge']:['pass7-combat-fidelity',
    'pass8-combat-fidelity','impacts','pass18-vfx-catalog','pass19-new-vfx-catalog','pass18-vfx-bridge',
    'projectile-flight','pass19-smoke-mechanics','pass19-new-vfx-routes','p74-tag-team','pass8-combat-engine'];
  for(const name of [...scripts,'bruitages'])runInContext(read('src/cqc-'+name+'.js'),h,{filename:name});
  const fx=h.CQC_BRUITAGES,E=h.CQCCombat048Pass8;
  if(isCore){
    runInContext(part('const CATALOG=','const CHRONICLES=')+
      part('const AUDIO_EVENTS=','const audioBank=createAudioBank()')+
      'const audioBank=createAudioBank(), renderer={camera:{x:640,zoom:1}}, soundOn=true, presentationEra=()=>"mgs3"; let match;\n'+
      part('function stageAudioX(x){','// Both embedded challenges borrow')+
      'function relay(s){match=s;for(const e of match.events){'+
      part("if(AUDIO_EVENTS.includes(e.type)","if(e.type==='ko')announce")+
      '}window.CQC_BRUITAGES?.observeCore?.(match,getMove,combatEffect);}\n'+
      'audioBank.setEnabled(true);globalThis.bank=audioBank;',h);
  } else {
    h.CQC_PASS19_NEW_EFFECTS.registerFighters(roster);
    h.CQC_PASS7_COMBAT_FIDELITY.attachEngine(E);
    fx.mount({classList:{contains:()=>false},after(){}});
    events.keydown({isTrusted:true});
  }
  function elapse(n){
    time+=n/60;
    for(const node of active)if(node.end<=time){active.delete(node);node.onended();}
  }
  function duel(a='solid',b='solid',options={}){
    elapse(36);
    const s=isCore?h.createMatch({mode:'training',externalDummy:true,trainingHealthRecovery:false,
      seed:1964,player:a,opponent:b,...options}):E.create(fighter(a),fighter(b),{skipIntro:true,freeMeter:true,freeResource:true});
    const [p,d]=isCore?s.fighters:[s.a,s.b];
    p.x=599.5;d.x=680.5;p.meter=100;d.meter=100;
    return s;
  }
  function hear(s,elapsed=1){
    elapse(elapsed);heard=[];
    const prior=s.events.some(e=>e.frame===s.frame)&&JSON.stringify(s);
    if(isCore)h.relay(s);else {fx.versus(s);fx.versus(s);}
    if(prior)assert.equal(JSON.stringify(s),prior,'no state or event mutation');
    return heard;
  }
  function tick(s,a={},b={},elapsed=1){
    if(isCore)h.stepMatch(s,[{press:[],...a},{press:[],...b}]);else E.step(s,[a,b]);
    return hear(s,elapsed);
  }
  function expect(actual,...names){
    assert.equal(actual.length,names.length,'expected '+names.join(', '));
    names.forEach((name,i)=>assert.ok(actual[i].buffer===fx.effect(ctx,name),name+' at index '+i));
  }
  return {h,duel,tick,hear,expect,elapse,fx,get ctx(){return ctx;}};
}

const c=room(true),v=room(false);

test('Core resolves the last three guard frames, ordinary guard and a break exactly once',()=>{
  for(const [when,guard,voice] of [[12,100,'guard'],[13,100,'parry'],[16,100,'parry'],[16,2,'breach'],[17,100,'slam']]){
    const s=c.duel();
    for(let n=1;n<=16;n++){
      if(n===when)s.fighters[1].guard=guard;
      const out=c.tick(s,n===1?{press:['c']}:{},{guard:n>=when});
      if(n===16)c.expect(out,voice);
    }
  }
});

test('Core keeps gunshot, edge, cold and fracture contacts separate from their releases',()=>{
  for(const [a,b,key,t,...clips] of [
    ['meryl_mgs1','solid','d',23,'pistol','snap'],['meryl_mgs1','raiden','d',23,'pistol','spall'],
    ['olga_ninja','solid','c',20,'cut'],['olga_ninja','raiden','c',20,'clash'],
    ['python_mpo','solid','d',24,'mist','frost'],['armstrong','solid','d',32,'slam','fracture']]){
    const s=c.duel(a,b);
    for(let n=1;n<=t;n++){
      const out=c.tick(s,n===1?{press:[key]}:{});
      if(n===t)c.expect(out,...clips);
    }
  }
});

test('Core combines one restraint and coincident flame contacts without consuming a trade',()=>{
  const grab=c.duel('snake_mpo');
  for(let n=1;n<=39;n++){
    const out=c.tick(grab,{press:n===1?['d']:[],down:true});
    if(n===39){
      assert.deepEqual(Array.from(grab.events,e=>e.type),['tranquilize','grappleImpact','hit']);
      c.expect(out,'slam');
    }
  }
  const stream=c.duel('firetrooper');
  for(let n=1;n<=104;n++){
    const out=c.tick(stream,n===1?{press:['super']}:{});
    if(n===104){
      assert.equal(stream.events.filter(e=>e.type==='hit').length,2);
      c.expect(out,'disperse');
    }
  }
  const trade=c.duel();
  for(let n=1;n<=4;n++){
    const input=n===1?{press:['a']}:{};
    const out=c.tick(trade,input,input);
    if(n===4){
      c.expect(out,'hit','hit');assert.ok(out[0].pan>0&&out[1].pan<0);
    }
  }
});

test('A mine or a charge that checks contact one tick after the fuse emits a single blast',()=>{
  for(const [id,t] of [['snake_mg1',114],['snake_mg2',83]]){
    const s=c.duel(id);
    for(let n=1;n<=t+1;n++){
      const out=c.tick(s,{down:true,press:n===1?['d']:[]});
      if(n===t)c.expect(out,'blast');
      if(n===t+1){assert.ok(s.events.some(e=>e.type==='hit'));c.expect(out);}
    }
  }
});

test('A last-tick knockout outranks expiration and a simultaneous KO is a draw',()=>{
  for(const [mode,voice] of [['knockout','knockout'],['double','tie'],['time','timeout'],['even','tie']]){
    const s=c.duel('solid','solid',{mode:'local'});s.phase='fight';s.timer=4;
    if(mode!=='even')s.fighters[1].health=80;
    if(mode==='double')s.fighters[0].health=80;
    for(let n=1;n<=4;n++){
      const input=n===1?{press:['a']}:{};
      const out=c.tick(s,mode==='even'||mode==='time'?{}:input,mode==='double'?input:{});
      if(n===4){
        assert.equal(s.phase,'round-end');
        c.expect(out.slice(-1),voice);
      }
    }
  }
});

test('Both Core end-event formats give one verdict across all sixteen encounters',()=>{
  for(const bossId of ['rex','ray','tx55','mgd','zeke','shagohod','harrier','gander',
    'raxa','icbmg','sahelanthropus','pupa','chrysalis','cocoon','peace_walker','sorrow']){
    for(const timer of [true,false]){
      if(!timer&&bossId==='sorrow')continue; // This crossing has its own recovery condition.
      c.elapse(35);
      const s=c.h.createMatch({mode:'boss',bossId,seed:1964,difficulty:'normal'});
      while(s.phase==='intro')c.h.stepMatch(s);
      if(timer)s.timer=1;else s.fighters[0].health=0;
      const out=c.tick(s);
      assert.equal(s.phase,'round-end',bossId);
      c.expect(out,timer?'timeout':'knockout');
    }
  }
});

test('Magnetic volleys retain the impact one tick after a release on either side',()=>{
  for(const slot of [0,1]){
    const s=slot?v.duel('solid','monsoon'):v.duel('monsoon');
    const hits=[],shots=[];
    for(let n=1;n<=65;n++){
      const press=n===1?{slot:'super'}:{};
      const out=v.tick(s,slot?{}:press,slot?press:{});
      for(const src of out){
        if(src.buffer===v.fx.effect(v.ctx,'magnet'))shots.push(n);
        if(src.buffer===v.fx.effect(v.ctx,'plating'))hits.push(n);
      }
    }
    assert.deepEqual(shots,[35,41,47,53]);
    assert.deepEqual(hits,Array.from(s.events.filter(e=>e.type==='damage'),e=>e.frame));
    assert.equal(hits.length,4);assert.ok(hits.includes(48));
  }
});

test('Electric shots announce a discharge on contact, a guard or a break, never all three',()=>{
  for(const [guard,clip] of [[0,'discharge'],[100,'guard'],[1,'breach']]){
    const s=v.duel('volgin');s.b.guard=guard||100;
    for(let n=1;n<=25;n++){
      const out=v.tick(s,n===1?{slot:'special'}:{},{guard:!!guard});
      if(n===25)v.expect(out,'spark',clip);
    }
  }
});

test('A simultaneous punch keeps its impact or its missed swing after the plastic fuse',()=>{
  for(const distance of [81,182]){
    const s=c.duel('snake_mg1');
    s.fighters[1].x=s.fighters[0].x+distance;
    for(let n=1;n<=115;n++){
      const out=c.tick(s,{down:n<60,press:n===1?['d']:n===111?['a']:[]});
      if(n===114)c.expect(out,'blast');
      if(n===115){
        const moves=Array.from(s.events.filter(e=>e.type==='hit'),e=>e.move);
        assert.deepEqual(moves,distance===81?['light','ohPlastic']:['ohPlastic']);
        c.expect(out,distance===81?'hit':'swipe');
      }
    }
  }
});

test('The final Core counter frame catches the strike, with one throw impact thirty frames later',()=>{
  for(const start of [1,2]){
    const s=c.duel('solid','boss');
    for(let n=1;n<=46;n++){
      const out=c.tick(s,{press:n===start?['c']:[]},{press:n===1?['d']:[]});
      if(n===3)c.expect(out,'latch');
      if(n===15+start)c.expect(out,start===1?'parry':'slam');
      if(n===46&&start===1)c.expect(out,'slam');
    }
  }
  const armour=c.duel('solid','volgin');
  for(let n=1;n<=4;n++){
    const out=c.tick(armour,{press:n===1?['a']:[]},{press:n===1?['c']:[]});
    if(n===4)c.expect(out,'vest');
  }
});

test('The last RAY jaw hit pans to the jaw, then gives a single knockout',()=>{
  c.elapse(35);
  const s=c.h.createMatch({mode:'boss',bossId:'ray'});
  while(s.phase==='intro')c.h.stepMatch(s);
  s.events=[];s.frame++;
  Object.assign(s.boss,{unitHealth:100,destroyed:2,stagger:5});
  assert.equal(c.h.rayHit(s,'jaw'),true);
  assert.equal(c.h.finishRay(s),true);
  const out=c.hear(s);
  c.expect(out,'plating','knockout');
  assert.equal(640+out[0].pan*800,s.events.find(e=>e.type==='hit').x);
});

test('Both engines wait for real ground contact and distinguish a dropped body from a chassis',()=>{
  for(const api of [c,v])for(const [target,clip] of [['solid','fall'],['raiden','crash']]){
    const core=api===c;
    const s=api.duel(core?'solid':'olga_ninja',target);
    const d=core?s.fighters[1]:s.b,grounded=()=>core?d.y===0:d.onGround;
    let contacts=0;
    for(let n=1;n<=70;n++){
      const air=!grounded();
      const out=api.tick(s,core?{press:n===1?['b']:[],down:n<30}:n===1?{slot:'specialDown'}:{});
      if(air&&grounded()){
        contacts++;
        api.expect(out,clip);
      }else assert.ok(!out.some(src=>src.buffer===api.fx.effect(api.ctx,clip)));
    }
    assert.equal(contacts,1);
  }
});

test('Versus reflects on the last active tick and accepts a bullet launched one tick later',()=>{
  for(const launch of [3,4]){
    const s=v.duel('meryl_mgs1','olga_ninja');
    for(let n=1;n<=18;n++){
      const out=v.tick(s,n===launch?{slot:'special'}:{},n===1?{slot:'specialBack'}:{});
      if(n===16&&launch===3)v.expect(out,'pistol','redirect');
      if(n===17){
        if(launch===3)v.expect(out,'snap');else v.expect(out,'pistol','snap');
        assert.equal(Math.sign(out.at(-1).pan),launch===3?-1:1);
      }
    }
  }
  const s=v.duel();
  for(let n=1;n<=8;n++){
    const i=n===1?{slot:'throw'}:{};
    const out=v.tick(s,i,i);
    if(n===8)v.expect(out,'parry');
  }
});

test('Breaking the last module has a single point of impact before the delayed verdict',()=>{
  for(const id of ['mgd','gander']){
    c.elapse(35);
    const s=c.h.createMatch({mode:'boss',bossId:id,seed:1964,difficulty:'normal'});
    while(s.phase==='intro')c.h.stepMatch(s);
    s.events=[];s.frame++;
    const b=s.boss;
    let x;
    if(id==='mgd'){
      b.legs.near=200;b.legs.far=0;b.attack=null;
      x=c.h.mgdLeg(s,'near').x;
      c.h.mgdDetonate(s,{x,y:0});
    }else{
      b.phase=2;b.transition=0;b.collapse=0;
      const k=Object.keys(b.modules)[0];
      for(const module in b.modules)b.modules[module]=module===k?300:0;
      b.attack={kind:k,t:20,windup:80,active:20,recovery:30};
      x=1070;
      c.h.ganderHitPort(s,k,{x,y:355});c.h.finishGander(s);
    }
    const out=c.hear(s);
    if(id==='mgd')c.expect(out,'debris','blast');else c.expect(out,'debris');
    assert.ok(Math.abs(640+out[0].pan*800-c.h.stageAudioX(x))<1e-6);
  }
});
