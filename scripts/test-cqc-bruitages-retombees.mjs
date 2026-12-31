import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read = path => readFileSync(new URL('../public/cqc/'+path,import.meta.url),'utf8');
const roster = JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
const fighter = id => roster.find(f=>f.uid==='core__'+id);
const listeners={},live=new Set();
let ctx,frame,voices;
const link=()=>({connect(to){this.to=to;return to;},disconnect(){}});
class AudioContext {
  constructor(){ctx=this;}
  state='running'; destination={}; currentTime=0; sampleRate=32000;
  createGain(){return {...link(),gain:{}};}
  createDynamicsCompressor(){return {...link(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
  createStereoPanner(){return {...link(),pan:{}};}
  createBuffer(_,n,hz){const samples=new Float32Array(n);return {duration:n/hz,getChannelData:()=>samples};}
  createBufferSource(){
    return {...link(),playbackRate:{},start(at){
      this.end=at+this.buffer.duration/this.playbackRate.value;
      live.add(this);voices.push({frame,at,pan:this.to.pan.value,buffer:this.buffer});
    },stop(){live.delete(this);}};
  }
}
function listen(type,fn){listeners[type]=fn;}
const root=createContext({Math,console,URL,AudioContext,addEventListener:listen,
  document:{hidden:false,addEventListener:listen,createElement:()=>({addEventListener:listen,setAttribute(){}})},
  localStorage:{getItem:()=>null,setItem(){}}});
root.window=root;
for(const name of ['pass7-combat-fidelity','pass8-combat-fidelity','impacts','pass18-vfx-catalog',
  'pass19-new-vfx-catalog','pass18-vfx-bridge','projectile-flight','pass19-smoke-mechanics',
  'pass19-new-vfx-routes','p74-tag-team','pass8-combat-engine','optique-matieres','degats-decor','bruitages']){
  runInContext(read('src/cqc-'+name+'.js'),root,{filename:name});
}
const {CQC_BRUITAGES:fx,CQCCombat048Pass8:E,CQC_DEGATS_DECOR:D}=root;
root.CQC_PASS19_NEW_EFFECTS.registerFighters(roster);
root.CQC_PASS7_COMBAT_FIDELITY.attachEngine(E);
fx.mount({classList:{contains:()=>false},after(){}});
listeners.keydown({isTrusted:true});

const ticks = name => voices.filter(v=>v.buffer===fx.effect(ctx,name)).map(v=>v.frame);
function duel(stage, x, {actor='meryl_mgs1',other=1100,n=96,times=[1,28,55],slot='light',
  camera,quiet=false,reduced=false,observe=()=>{},skip=()=>false,jump=false}={}) {
  const s=E.create(fighter(actor),fighter('solid'),{skipIntro:true,freeMeter:true,freeResource:true});
  s.stage={id:stage};s.a.x=x;s.b.x=other;
  s.a.meter=100;s.b.meter=100;
  root.CQC_OPTIQUE_OPTIONS={get:()=>({sceneryDamage:!quiet})};
  root.CQC_COMBAT_SPRITES={strideEnabled:()=>!reduced};
  const base=ctx.currentTime;
  voices=[];frame=0;
  D.record(s);fx.versus(s,camera);
  for(frame=1;frame<=n;frame++){
    ctx.currentTime=base+frame/60;
    for(const node of live)if(node.end<=ctx.currentTime){live.delete(node);node.onended();}
    E.step(s,[times.includes(frame)?jump?{jump:true}:{slot}:{},{}]);
    D.record(s);
    observe(s,frame);
    if(skip(frame))continue;
    const before=[s.frame,s.phase,s.a.life,s.b.life,s.a.x,s.b.x,s.fx.length,s.events.length];
    fx.versus(s,camera);const count=voices.length;
    fx.versus(s,camera);
    assert.equal(voices.length,count);
    assert.deepEqual([s.frame,s.phase,s.a.life,s.b.life,s.a.x,s.b.x,s.fx.length,s.events.length],before);
  }
  for(const v of voices)assert.ok(Math.abs((v.at-base)*60-v.frame)<1e-5);
  return s;
}

test('Le fût, la réserve et le second fût suivent leurs échéances et une seule caméra',()=>{
  const s=duel('tanker_deck',810);
  assert.deepEqual(ticks('swipe'),[6,33,60]);
  assert.deepEqual(ticks('dent'),[6]);
  assert.deepEqual(ticks('drumPop'),[33,73]);
  assert.deepEqual(ticks('tank'),[53]);
  const hits=voices.filter(v=>v.buffer===fx.effect(ctx,'drumPop'));
  assert.ok(hits[0].pan<hits[1].pan);
  assert.equal(D.status(s).chained,2);
  duel('tanker_deck',810,{camera:()=>({toX:x=>x-1050})});
  assert.deepEqual(ticks('drumPop'),[73]);
  assert.deepEqual(ticks('tank'),[]);
});

test('Les deux fûts à même échéance partagent leur souffle, le projectile conserve le sien',()=>{
  const rocket={times:[1],slot:'specialDown',n:154};
  duel('tanker_deck',250,{...rocket,actor:'cunningham',other:920});
  assert.deepEqual(ticks('blast'),[83]);assert.deepEqual(ticks('tank'),[103]);assert.deepEqual(ticks('drumPop'),[123]);
  const s=duel('tanker_deck',565,{...rocket,other:1035});
  assert.deepEqual(ticks('blast'),[85]);assert.deepEqual(ticks('tank'),[]);assert.deepEqual(ticks('drumPop'),[105]);
  assert.equal(D.status(s).chained,2);
  const x=D.status(s).props.find(p=>p.fuel&&p.type==='crate').x;
  assert.ok(Math.abs(voices.find(v=>v.frame===105).pan-(x-640)/800)<1e-5);
});

test('Seul le premier contact réel de l’éclat est audible, les dessins réduits restent immobiles',()=>{
  let first;
  const s=duel('flower_field',180,{times:[1,28],observe:s=>{
    const f=D.splashes(s,2)[0];
    if(f&&f.age<1)first??=s.frame;
  }});
  assert.ok(first>33);
  assert.equal(D.status(s).broken,1);
  assert.deepEqual(ticks('notch'),[6]);assert.deepEqual(ticks('boards'),[33]);assert.deepEqual(ticks('chip'),[first]);
  duel('flower_field',180,{times:[1,28],reduced:true});
  assert.deepEqual(ticks('boards'),[33]);assert.deepEqual(ticks('chip'),[]);
  duel('torture_room',180,{times:[1,28]});
  assert.deepEqual(ticks('glass'),[33]);assert.equal(ticks('glassDrop').length,1);
  duel('vr_grid',180,{times:[1,28]});
  assert.deepEqual(ticks('gridFault'),[6]);assert.deepEqual(ticks('gridOut'),[33]);
  assert.equal(voices.length,4);
});

test('Une vanne frappée siffle, une cible touchée garde la priorité sur la première bosse',()=>{
  duel('tanker_deck',406,{times:[1,28]});
  assert.deepEqual(ticks('valveTap'),[6]);assert.deepEqual(ticks('valveBurst'),[33]);
  duel('tanker_deck',180,{other:245});
  assert.deepEqual(ticks('hit'),[6,33,60]);assert.deepEqual(ticks('dent'),[]);assert.deepEqual(ticks('glass'),[33]);
});

test('Le décor désactivé est muet. Ni saut de lecture ni pause ni sourdine ne rappellent la chaîne',()=>{
  const quiet=duel('tanker_deck',810,{quiet:true});
  assert.equal(voices.length,3);assert.equal(D.status(quiet).broken,3);
  duel('tanker_deck',810,{skip:i=>i===52,observe(s,i){
    if(i===33)s.paused=true;
    if(i===34)s.paused=false;
  }});
  assert.deepEqual(ticks('tank'),[]);assert.deepEqual(ticks('drumPop'),[73]);
  duel('tanker_deck',810,{observe(s,i){
    if(i===31||i===40)listeners.click({isTrusted:true});
    if(i===51||i===57){root.document.hidden=i===51;listeners.visibilitychange();}
  }});
  assert.deepEqual(ticks('drumPop'),[73]);assert.deepEqual(ticks('tank'),[]);
  fx.silence();assert.equal(live.size,0);
});

test('Le sol du saut et des deux appuis vient de la scène, y compris les couches natives mouillées',()=>{
  root.CQC_STAGE_LAYER_DATA={stages:[{id:'p18_acid_lobito_passerelle',weather:{enabled:true,type:'rain'}}]};
  for(const [id,surface,jump,land,walk] of [
    ['p18_acid_lobito_passerelle','wet','spray','soak','wet'],
    ['shadow_heliport','snow','snowLift','snowLand','crunch'],
    ['vr_grid','grid','gridLift','gridLand','gridStep'],
    ['flower_field','dust','dustLift','dustLand','scoria'],
    ['torture_room','hard','jump','land','step']
  ]){
    const s=duel(id,181,{times:[5],n:50,jump:true,quiet:true});
    assert.equal(D.surface(s),surface);assert.deepEqual(ticks(jump),[5]);assert.deepEqual(ticks(land),[38]);
    const clip={loop:true,fps:10,frames:[{},{},{},{}]};
    for(let i=0;i<25;i++){
      s.frame++;frame=s.frame;ctx.currentTime+=1/60;s.a.vx=2;s.a.x+=2;D.record(s);fx.versus(s);
      const motion={worldX:s.a.x};
      fx.markFoot(motion,clip,i/60,Math.floor(i/6)%4);
      fx.foot(s,s.a,320,motion);fx.foot(s,s.a,320,motion);
    }
    assert.equal(ticks(walk).length,2);
  }
  delete root.CQC_STAGE_LAYER_DATA;
});

test('Core distingue la météo native du décor hérité et laisse les surfaces mécaniques en place',()=>{
  root.CQC_PASS12_STAGE_BRIDGE={resolve:id=>id==='deck'?'mother_base':id};
  root.CQC_STAGE_LAYER_DATA={stages:[
    {id:'mother_base',weather:{enabled:false,type:'none'},legacyVisualDefinition:{weather:'spray'}},
    {id:'dune',weather:{enabled:true,type:'sand'}},{id:'ridge',weather:{enabled:true,type:'snow'}}
  ]};
  for(const [stage,expected] of [['deck','jump'],['ridge','snowLift'],['dune','dustLift'],['vr_grid','gridLift']]){
    const f={id:'solid',x:400,y:0,slot:0};
    const s={options:{stage},phase:'fight',frame:1,fighters:[f],projectiles:[],events:[{type:'jump',slot:0}]};
    const heard=[];
    for(let i=0;i<2;i++)fx.observeCore(s,()=>null,name=>heard.push(name));
    assert.deepEqual(heard,[expected]);
  }
});

test('La vitre lance du verre et le mât un éclat d’acier au premier point de contact',()=>{
  for(const [slot,glass] of [['light',true],['low',false]]){
    const hits=[];
    duel('torture_room',180,{slot,n:116,times:[1,40,80],observe(s,i){
      for(const q of D.sounds(s)||[]){
        if(q.type!=='lamp')continue;
        if(q.kind==='drop'){
          assert.equal(q.glass,glass);
          assert.ok(D.splashes(s,2).some(f=>f.x===q.x&&f.age>=0&&f.age<1));
        }
        hits.push([i,q]);
      }
    }});
    const arriving=hits.filter(([,q])=>q.kind==='drop');
    assert.equal(arriving.length,1);
    const [frame,q]=arriving[0];
    assert.deepEqual(ticks(glass?'glassDrop':'metalDrop'),[frame]);
    assert.deepEqual(ticks(glass?'metalDrop':'glassDrop'),[]);
    assert.ok(voices.some(v=>v.frame===frame&&Math.abs(v.pan-(q.x-640)/800)<1e-5));
    const breakAt=hits.find(([,q])=>q.kind==='break')[1];
    if(glass)assert.notEqual(breakAt.x,breakAt.centre);
    else assert.equal(breakAt.x,breakAt.centre);
  }
});
