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
function room(isCore,markers=false) {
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
  if(markers){
    if(isCore)scripts.push('impacts','projectile-flight');
    else scripts.unshift('pass19-world-scale','pass19-versus-spatial');
    scripts.push('tranchant','tranchant-reperes','tranchant-tenues','frappe','frappe-reperes');
  }
  for(const name of [...scripts,'bruitages'])runInContext(read('src/cqc-'+name+'.js'),h,{filename:name});
  const fx=h.CQC_BRUITAGES,E=h.CQCCombat048Pass8;
  if(isCore){
    runInContext(part('const CATALOG=','const CHRONICLES=')+
      part('const AUDIO_EVENTS=','const audioBank=createAudioBank()')+
      'const audioBank=createAudioBank(), renderer={camera:{x:640,zoom:1}}, soundOn=true, presentationEra=()=>"mgs3"; let match;\n'+
      part('function stageAudioX(x){','// Both embedded challenges borrow')+
      'function relay(s){match=s;const state=s,events=s.events;'+
      (markers?part('const arrivals=window.CQC_PROJECTILE_FLIGHT','visualTime+=dt'):'')+
      'for(const e of match.events){'+
      part("if(AUDIO_EVENTS.includes(e.type)","if(e.type==='ko')announce")+
      '}'+core.match(/window\.CQC_BRUITAGES\?\.observeCore\?\.\(match,[^;]*;/)[0]+'}\n'+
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
  for(const [guard,clip] of [[0,'discharge'],[100,'guardLive'],[1,'breach']]){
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

const vc=room(false,true),cc=room(true,true);
const raidenNative=(()=>{
  // The inline roster has a generic low strike before the actual PASS10
  // command is installed. Exercise both directions of the loaded move.
  const native=createContext({}),fighters=structuredClone(roster);
  const raw=read('src/cqc-sprite-catalog.js');
  native.CQC_COMBAT_SPRITE_CATALOG=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
  for(const module of ['source-origins','source-contracts','combat-fidelity'])
    runInContext(read('src/cqc-pass10-'+module+'.js'),native);
  native.CQC_PASS10_COMBAT_FIDELITY.apply(fighters);
  const raiden=fighters.find(f=>f.uid==='core__raiden_mgs4');
  runInContext(read('src/cqc-pass19-pw-box-sprite-catalog.js'),native);
  const entries={};
  for(const id of ['core__solid','core__meryl_mgs1','core__raiden_mgs4','core__raiden','roster50__miller_mg2','pass19__love_box_pw'])
    entries[id]=native.CQC_COMBAT_SPRITE_CATALOG.entries[id];
  vc.h.CQC_COMBAT_SPRITE_CATALOG={entries};
  vc.h.CQC_PASS19_VERSUS_SPATIAL.registerRenderer('pass19-world-camera-v1');
  return raiden;
})();
const includes=(r,out,key)=>out.filter(a=>a.buffer===r.fx.effect(r.ctx,key));
function duelAt(r,id,side,gap=84,target='solid'){
  const s=r.duel(...(side?[target,id]:[id,target]));
  const actors=s.fighters||[s.a,s.b];
  actors[0].x=640-gap/2;actors[1].x=640+gap/2;
  return {s,p:actors[side],d:actors[1-side]};
}

test('Versus suit les deux surfaces réelles d’un même coup bas, du talon à la lame',()=>{
  for(const [side,voice] of [[0,'guardHeel'],[1,'guardArc']]){
    const {s,p}=duelAt(vc,'raiden_mgs4',side);
    p.f=raidenNative;
    let count=0;
    for(let i=1;i<=38;i++){
      const input=[i===1?{slot:'low'}:{},{guard:true,down:true}];
      const out=vc.tick(s,...(side?input.reverse():input));
      const hit=s.events.find(e=>e.frame===s.frame&&e.type==='damage'&&e.blocked);
      const played=includes(vc,out,voice);
      if(!hit){assert.equal(played.length,0);continue;}
      const mark=vc.h.CQC_IMPACTS.point(s.fx.find(v=>v.kind==='guard'&&v.t===v.max));
      assert.equal(mark.part,side?'hf':'kick');
      assert.equal(played.length,1);
      assert.equal(includes(vc,out,'guard').length,0);
      assert.ok(Math.abs((mark.x-640)/800-played[0].pan)<1e-5);
      count++;
    }
    assert.equal(count,1);
  }
});

test('Les couteaux de gala et les vraies balles ne changent pas de matière au blocage',()=>{
  const E=vc.h.CQCCombat048Pass8;
  const miller=roster.find(f=>f.uid==='roster50__miller_mg2');
  for(const side of [0,1])for(const gala of [false,true]){
    const pair=side?[fighter('solid'),miller]:[miller,fighter('solid')];
    const s=E.create(...pair,{skipIntro:true,freeMeter:true,freeResource:true});
    s.a.x=435;s.b.x=845;
    const p=side?s.b:s.a;
    if(gala)p.f={...p.f,costume:'tuxedo'};
    let blocked=0,hits=0;
    for(let i=1;i<=88;i++){
      const input=[i===1?{slot:'specialDown'}:{},{guard:true}];
      const out=vc.tick(s,...(side?input.reverse():input));
      const contact=s.events.some(e=>e.frame===s.frame&&e.type==='damage'&&e.blocked);
      assert.equal(includes(vc,out,gala?'guardEdge':'guardShot').length,Number(contact));
      assert.equal(includes(vc,out,gala?'guardShot':'guardEdge').length,0);
      blocked+=Number(contact);
      hits+=includes(vc,out,gala?'cut':'snap').length;
    }
    // The following two rounds actually hit during blockstun.
    assert.equal(blocked,1);
    assert.equal(hits,2);
  }
});

test('Core emploie la source de l’effet sur le même pas, en mêlée et à distance',()=>{
  for(const [id,slot,clip,gap]of [
    ['raiden','heavy','guardArc',84],['blade_wolf','heavy','guardTeeth',84],
    ['meryl_mgs1','sweep','guardHeel',84],['olga_ninja','heavy','guardEdge',84],
    ['raven','heavy','guardStock',84],['meryl_mgs1','lg_meryl_mgs1_D','guardShot',405]
  ])for(const side of [0,1]){
    const {s,p}=duelAt(cc,id,side,gap);
    assert.ok(cc.h.beginMove(s,p,slot));
    let blocked=0;
    for(let i=1;i<=64;i++){
      const input=[{},{guard:true,down:slot==='sweep'}];
      const out=cc.tick(s,...(side?input.reverse():input));
      const event=s.events.find(e=>e.type==='block');
      const heard=includes(cc,out,clip);
      if(!event){assert.equal(heard.length,0);continue;}
      const {hurtbox,hitbox,getMove,CQC_IMPACTS,CQC_PROJECTILE_FLIGHT}=cc.h;
      const shot=CQC_PROJECTILE_FLIGHT.coreFrame(s,s.events,hurtbox)?.get(event);
      const hit=CQC_IMPACTS.blows(s,s.events,hurtbox,hitbox,getMove)?.get(event);
      assert.notEqual(!!shot,!!hit);
      const point=shot||hit;
      assert.equal(!!shot,gap>100);
      assert.equal(heard.length,1,id+' '+slot+' '+side);
      assert.ok(Math.abs(heard[0].pan-(point.x-640)/800)<1e-5);
      assert.equal(includes(cc,out,'guard').length,0);
      assert.ok(!('guardPoint' in event));
      blocked++;
    }
    assert.ok(blocked>0,id+' '+slot);
  }
});

test('Les pistes contradictoires et les absences de mesure laissent le signal générique',()=>{
  const {h,fx}=cc;
  const s=cc.duel('sam');
  const e={type:'block',slot:1,x:634,y:146,frame:s.frame};
  s.events=[e];
  const args=[s,h.hurtbox,h.hitbox,h.getMove];
  const old=[h.CQC_IMPACTS,h.CQC_PROJECTILE_FLIGHT];
  try{
    h.CQC_IMPACTS={blows:()=>new Map([[e,{part:'hf',x:730}]])};
    h.CQC_PROJECTILE_FLIGHT={coreFrame:()=>new Map([[e,{projectile:true,kind:'bullet',x:665}]])};
    assert.equal(fx.coreCue(e,...args),e);
    assert.equal(fx.core(cc.ctx,'block',e,s,h.getMove),fx.effect(cc.ctx,'guard'));
    delete h.CQC_IMPACTS;delete h.CQC_PROJECTILE_FLIGHT;
    assert.equal(fx.coreCue(e,...args),e);
    const perfect={...e,type:'justguard'},broken={...e,type:'guardbreak'};
    s.events=[perfect,broken];
    assert.equal(fx.coreCue(perfect,...args),undefined);
    const heard=[];
    fx.observeCore(s,h.getMove,name=>heard.push(name),null,h.hurtbox,h.hitbox);
    assert.deepEqual(heard,['breach']);
  }finally{[h.CQC_IMPACTS,h.CQC_PROJECTILE_FLIGHT]=old;}
});

test('Core donne la priorité à la rupture sur la parade tardive, au point du contact',()=>{
  const {h}=cc;
  for(const side of [0,1])for(const [guard,name] of [[100,'parry'],[2,'breach']]){
    const {s,d}=duelAt(cc,'solid',side);
    let heard;
    for(let i=1;i<=16;i++){
      if(i===16)d.guard=guard;
      const input=[i===1?{press:['c']}:{},{guard:i===16}];
      heard=cc.tick(s,...(side?input.reverse():input));
    }
    const e=s.events.find(e=>e.type===(guard===2?'guardbreak':'justguard'));
    assert.ok(e);
    const point=h.CQC_IMPACTS.blows(s,s.events,h.hurtbox,h.hitbox,h.getMove)?.get(e);
    assert.ok(point);
    cc.expect(heard,name);
    assert.ok(Math.abs(heard[0].pan-(point.x-640)/800)<1e-5);
  }
});

test('Versus distingue le carton et le métal du défenseur sans seconde voix',()=>{
  const E=vc.h.CQCCombat048Pass8;
  const tmp=createContext({});
  for(const name of ['roster-additions-v2','combat-additions'])
    runInContext(read('src/cqc-pass19-'+name+'.js'),tmp);
  const [box]=tmp.CQC_PASS19_COMBAT_ADDITIONS.prepare(roster,{uids:['pass19__love_box_pw']});
  // The high shot passes over the box. Only a low hit reaches its guard.
  for(const [d,slot,key] of [[box,'low','guardBox'],[box,'special',null],[fighter('raiden'),'special','guardPlate']]){
    const s=E.create(fighter('meryl_mgs1'),d,{skipIntro:true,freeMeter:true,freeResource:true});
    const half=slot==='low'?42:202.5;
    s.a.x=640-half;s.b.x=640+half;
    let count=0;
    for(let i=1;i<=64;i++){
      const heard=vc.tick(s,i===1?{slot}:{},{guard:true,down:slot==='low'});
      const blocked=s.events.some(e=>e.frame===s.frame&&e.type==='damage'&&e.blocked);
      const voices=['guard','guardShot','guardBox','guardHeel','guardPlate'].filter(k=>includes(vc,heard,k).length);
      assert.deepEqual(voices,blocked?[key]:[],d.uid+' '+i);
      count+=Number(blocked);
    }
    assert.equal(count,key?1:0);
  }
});

function measuredCore(r,s,e,played){
  const {hurtbox,hitbox,getMove,CQC_IMPACTS,CQC_PROJECTILE_FLIGHT,stageAudioX}=r.h;
  const shot=CQC_PROJECTILE_FLIGHT.coreFrame(s,s.events,hurtbox)?.get(e);
  const blow=CQC_IMPACTS.blows(s,s.events,hurtbox,hitbox,getMove)?.get(e);
  assert.notEqual(!!shot,!!blow,e.type);
  const point=shot||blow;
  assert.ok(Math.abs((stageAudioX(point.x)-640)/800-played.pan)<1e-5,e.type);
  assert.ok(!('reportX' in e)&&!('contact' in e)&&!('shock' in e));
  return point;
}

test('Core emploie le point touché même quand la vigilance et la blessure partagent leur son',()=>{
  for(const [id,slot,clip,gap]of [
    ['meryl_mgs1','lg_meryl_mgs1_D','snap',405],['snake_mgs2','lg_snake_mgs2_D','puncture',405],
    ['venom','bionicStun','discharge',84],['hawk','gbHawkDive','scratch',405],['sam','super','cut',405]
  ])for(const side of [0,1]){
    const {s,p}=duelAt(cc,id,side,gap);
    assert.ok(cc.h.beginMove(s,p,slot));
    let count=0;
    for(let i=1;i<=74;i++){
      const out=cc.tick(s);
      const event=s.events.find(e=>e.type==='hit');
      if(!event)continue;
      cc.expect(out,clip);
      measuredCore(cc,s,event,out[0]);
      const paired=s.events.some(e=>e.type==='tranquilize');
      assert.equal(paired,id==='venom'||id==='snake_mgs2');
      count++;
    }
    assert.equal(count,1,id+' '+slot);
  }
});

test('Le super de Meryl garde sa munition après le renvoi de Fox, sur les deux caméras',()=>{
  const {h}=cc;
  const camera=runInContext('renderer.camera',h),original={...camera};
  try{
    for(const side of [0,1]){
      camera.x=side?713:581;camera.zoom=side ? .94 : 1.15;
      const {s,p,d}=duelAt(cc,'meryl_mgs1',side,305,'fox');
      assert.ok(h.beginMove(s,p,'super'));
      const defense=h.getMove(p,'super').startup-5;
      let tried=false,returned=0,arrived=0;
      for(let tick=1;tick<=81;tick++){
        if(!tried&&p.attack?.t>=defense){tried=true;assert.ok(h.beginMove(s,d,'deflect'));}
        const out=cc.tick(s);
        for(const e of s.events){
          if(e.type==='deflect'){
            cc.expect(out,'redirect');
            assert.ok(measuredCore(cc,s,e,out[0]).reflected);
            returned++;
          }else if(e.type==='hit'&&e.slot===d.slot){
            cc.expect(out,'snap');
            assert.equal(measuredCore(cc,s,e,out[0]).kind,'bullet');
            arrived++;
          }
        }
      }
      assert.equal(returned,1);
      assert.equal(arrived,1);
    }
  }finally{Object.assign(camera,original);}
});

test('La machette, le champ et les frelons arrêtent le tir sur leur propre surface',()=>{
  const {h}=cc;
  for(const side of [0,1])for(const [id,action,signal,key,cut]of [
    ['fortune','magneticField','fieldDeflect','guardLive'],
    ['pain','hornetGuard','swarmBlock','guardWing'],
    ['null_mpo','poMachete','deflect','clash',true]
  ]){
    const {s,p,d}=duelAt(cc,cut?'snake_mgs2':'meryl_mgs1',side,405,id);
    assert.ok(h.beginMove(s,p,p.special));
    const defense=h.getMove(p,p.special).startup-h.getMove(d,action).startup-2;
    let tried=false,blocked=0;
    for(let tick=1;tick<=70;tick++){
      if(!tried&&p.attack?.t>=defense){tried=true;assert.ok(h.beginMove(s,d,action));}
      const out=cc.tick(s);
      const e=s.events.find(e=>e.type===signal);
      if(!e)continue;
      cc.expect(out,key);
      const pt=measuredCore(cc,s,e,out[0]);
      assert.ok(pt.projectile&&!pt.reflected);
      blocked++;
    }
    assert.equal(blocked,1,id);
  }
});

test('Le regroupement de l’explosion conserve la distance du rapport moteur',()=>{
  const {h,fx}=cc,s=cc.duel('solid');
  const args=[s,h.hurtbox,h.hitbox,h.getMove];
  const e={type:'hit',slot:0,x:610,target:1,damage:980,move:'test'};
  const old=h.CQC_PROJECTILE_FLIGHT;
  try{
    h.CQC_PROJECTILE_FLIGHT={coreFrame:()=>new Map([[e,{projectile:true,kind:'grenade',x:580}]])};
    const blast={type:'explosion',slot:0,x:750};
    s.events=[blast,e];
    const cue=fx.coreCue(e,...args);
    assert.equal(cue.x,580);
    assert.equal(e.x,610);
    assert.ok(fx.coveredHit(cue,s));
    blast.x=461;
    assert.equal(fx.coveredHit(cue,s),false);
    const sleep={type:'tranquilize',slot:0,x:620,target:1,amount:1500};
    const hit={...e,damage:0,vigilanceDamage:1500};
    s.events=[sleep,hit,{...hit}];
    assert.equal(fx.coreCue(sleep,...args),sleep);
  }finally{h.CQC_PROJECTILE_FLIGHT=old;}
});
