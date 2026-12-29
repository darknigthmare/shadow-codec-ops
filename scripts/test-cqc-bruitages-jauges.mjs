import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {createHash} from 'node:crypto';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const lib=JSON.parse(read('data/veilbreak-content.json'));
const agents=[...lib.fighters,...lib.enemies,...lib.bosses];
const by=id=>agents.find(f=>f.id==='vb_'+id);
const hash=b=>createHash('sha256').update(b.getChannelData(0)).digest('hex');
const slots=f=>Object.entries(f.combat.moves).filter(([,m])=>['heal','reload','recover'].includes(m.kind));

// The real player and Pass8 own the clock, the actions and the output buffers.
function room(){
  const hooks={},settings=new Map(),notes=[],active=new Set();
  const listen=(k,f)=>{hooks[k]=f;};
  const link=()=>({connect(n){this.next=n;},disconnect(){}});
  let now=0;
  class AudioContext {
    state='running';destination={};sampleRate=48000;
    get currentTime(){return now;}
    createGain(){return {...link(),gain:{}};}
    createStereoPanner(){return {...link(),pan:{}};}
    createDynamicsCompressor(){return {...link(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    createBuffer(ch,n,rate){
      const samples=Array.from({length:ch},()=>new Float32Array(n));
      return {duration:n/rate,rate,getChannelData:i=>samples[i]};
    }
    createBufferSource(){return {...link(),playbackRate:{value:1},start(at){
      this.end=at+this.buffer.duration/this.playbackRate.value;
      active.add(this);
      notes.push({buffer:this.buffer,pan:this.next.pan.value,at});
    },stop(){active.delete(this);}};}
  }
  const doc={hidden:false,addEventListener:listen};
  const root=createContext({AudioContext,document:doc,addEventListener:listen,localStorage:{getItem:k=>settings.get(k)}});
  for(const name of ['src/cqc-p74-tag-team.js','src/cqc-pass8-combat-engine.js','originals/veilbreak/battle-audio.js'])
    runInContext(read(name),root);
  const api=root.VeilbreakAudio.create(),engine=root.CQCCombat048Pass8;
  hooks.keydown({isTrusted:true});
  function step(s,a={},b={}){
    if(s.paused)return []; // battle.js freezes the engine during a pause.
    engine.step(s,[a,b]);
    now+=1/60;
    for(const node of active)if(node.end<=now){active.delete(node);node.onended();}
    const start=notes.length;
    api.tick(s);api.tick(s);
    return notes.slice(start);
  }
  function record(f,side,slot,mode,watch){
    const s=engine.create(side?by('latch'):f,side?f:by('latch'),{training:true});
    const p=side?s.b:s.a,m=f.combat.moves[slot],r=f.combat.resource;
    const empty=mode!=='full';
    if(m.kind==='heal'){
      p.life=empty?6500:10000;
      p.gray=empty?1000:0;
    }else p.r=r.kind==='heat'?(empty?100:0):(empty?0:r.max);
    p.meter=100;
    const played=[];
    for(let i=1;i<=m.startup+4;i++){
      if(mode==='free'&&i===m.startup)s.options.freeResource=true;
      const keys=i===1?{slot}:{},other=watch?.(p,s,i)||{};
      const hits=side?step(s,other,keys):step(s,keys,other);
      for(const token of hits)played.push({...token,frame:s.frame});
    }
    assert.equal(api.snapshot().supported,true);
    return {s,p,played};
  }
  return {api,engine,settings,hooks,doc,step,record};
}

test('52 commandes des deux côtés, une seule émission au résultat et un contrôle discret à capacité maximale',()=>{
  const r=room(),fills=new Set(),mags=new Set(),checks=new Set();
  let actions=0,doctor;
  for(const f of agents)for(const [slot,m] of slots(f))for(const side of [0,1]){
    actions++;
    const [a,b]=['missing','full'].map(mode=>r.record(f,side,slot,mode).played);
    assert.equal(a.length,1,f.id);
    assert.equal(a[0].frame,m.startup);
    assert.equal(a[0].pan>0,!!side);
    const song=a[0].buffer;
    if(m.kind==='heal'){
      doctor??=song;
      assert.equal(song,doctor);
      assert.equal(b.length,0);
      continue;
    }
    assert.equal(b.length,1);
    assert.equal(b[0].frame,m.startup);
    const touch=b[0].buffer;
    assert.ok(touch.duration<.1&&song.duration>.12&&song.duration<.35);
    const free=r.record(f,side,slot,'free').played;
    assert.equal(free.length,1);
    assert.equal(free[0].buffer,touch,'Le réglage de la salle ne constitue pas un gain');
    for(const buffer of [song,touch]){
      assert.equal(buffer.rate,24000);
      assert.ok(buffer.getChannelData(0).every(n=>Number.isFinite(n)&&Math.abs(n)<.9));
    }
    assert.ok(touch.getChannelData(0).reduce((s,n)=>s+n*n,0)<song.getChannelData(0).reduce((s,n)=>s+n*n,0)/2);
    checks.add(hash(touch));fills.add(hash(song));
    if(m.kind==='reload')mags.add(hash(song));
  }
  assert.equal(actions,104);
  assert.equal(checks.size,4);
  assert.equal(mags.size,8);
  assert.equal(fills.size,18);
  assert.equal(new Set([...checks,...fills,hash(doctor)]).size,23);
});

test('Les deux purges changent de souffle selon la chaleur réellement évacuée',()=>{
  const r=room(),full=new Set();
  for(const id of ['redline','boss_kiln_saint']){
    const f=by(id),m=f.combat.moves.utility;
    const bank=[0,1,m.restore-1,100].map(level=>{
      const {p,played}=r.record(f,0,'utility','missing',(p,s,i)=>{if(i===m.startup-1)p.r=level;});
      assert.equal(p.r,Math.max(0,level-m.restore));
      assert.equal(played.length,1);
      return played[0].buffer;
    });
    assert.ok(bank[0].duration<bank[1].duration&&bank[1].duration<bank[2].duration);
    assert.equal(bank[2],bank[3]);full.add(bank[2]);
  }
  assert.equal(full.size,2);
});

test('Un coup peut annuler la manipulation ou effacer sa pose après un vrai gain',()=>{
  const r=room(),light=by('latch').combat.moves.light.startup;
  for(const id of ['switchback','redline','latch'])for(const side of [0,1]){
    const f=by(id),t=f.combat.moves.utility.startup;
    const clip=r.record(f,side,'utility','missing').played[0].buffer;
    for(const delta of [-1,0,1]){
      const {s,p,played}=r.record(f,side,'utility','missing',(p,s,i)=>{
        if(i===1){s.a.x=604;s.b.x=676;}
        if(i===t-light+1+delta)return {slot:'light'};
      });
      assert.equal(p.attack,null);
      assert.equal(p.lastHit,t+delta);
      assert.equal(s.metrics[f.combat.moves.utility.kind]||0,delta<0?0:1);
      assert.deepEqual(played.filter(n=>n.buffer===clip).map(n=>n.frame),delta<0?[]:[t]);
    }
  }
});

test('Les trente-neuf ou quarante-quatre images de la dernière phase suivent la technique engagée',()=>{
  const r=room();
  for(const b of lib.bosses){
    const f=structuredClone(b),m=f.combat.moves.utility;
    const first=r.record(f,0,'utility','missing').played[0];
    for(const phase of f.phases)Object.assign(m,phase.combatOverrides?.utility);
    const last=r.record(f,0,'utility','missing').played[0];
    assert.equal(last.frame,m.startup);
    assert.equal(last.frame,first.frame+5);
    assert.equal(first.buffer,last.buffer);
    // A phase change during wind-up leaves the running attack untouched.
    const transition=r.record(b,0,'utility','missing',(p,s,i)=>{if(i===3)p.f=f;}).played;
    assert.equal(transition.length,1);
    assert.equal(transition[0].buffer,first.buffer);
    assert.equal(transition[0].frame,first.frame);
  }
});

test('Le bruit d’un mécanisme reste local, y compris si les deux joueurs agissent en même temps',()=>{
  const r=room(),f=by('switchback');
  const s=r.engine.create(f,f,{training:true});
  s.a.r=0;
  const keys={slot:'utility'},played=[];
  for(let i=1;i<=f.combat.moves.utility.startup;i++)played.push(...r.step(s,i===1?keys:{},i===1?keys:{}));
  assert.equal(played.length,2);
  assert.equal(played[0].at,played[1].at);
  assert.ok(played[0].pan<0&&played[1].pan>0);
  assert.ok(played[0].buffer.duration>played[1].buffer.duration);
  r.hooks.blur();
  assert.equal(r.api.snapshot().active,0);
  assert.equal(r.step(s).length,0);
});

test('Aucun signal retardé après sourdine, perte de visibilité, annulation ou interruption du circuit audio',()=>{
  const r=room(),f=by('breakwater'),frame=f.combat.moves.utility.startup;
  for(const reason of ['hidden','muted','paused']){
    const {played,s}=r.record(f,1,'utility','missing',(p,s,i)=>{
      if(i===frame){
        if(reason==='hidden'){r.doc.hidden=true;r.hooks.visibilitychange();}
        if(reason==='muted'){r.settings.set('cqc.veilbreak.sfx.v1','off');r.hooks.storage({});}
        if(reason==='paused'){r.api.silence();s.paused=true;}
      }
      if(i===frame+1){
        r.doc.hidden=false;r.settings.clear();r.hooks.storage({});
      }
    });
    assert.equal(played.length,0);
    if(reason==='paused'){
      assert.equal(s.metrics.recover,undefined);
      s.paused=false;
      assert.equal(r.step(s).length,1);
    }else assert.equal(s.metrics.recover,1);
    assert.equal(r.step(s).length,0);
  }
  r.settings.set('cqc-v044-profile',JSON.stringify({settings:{sfxVolume:0}}));
  r.hooks.storage({});
  assert.equal(r.record(f,0,'utility','missing').played.length,0);
});
