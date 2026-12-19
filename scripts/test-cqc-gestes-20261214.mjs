import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const game=vm.createContext({});
for(const name of ['repliques','gestes','motifs','rituels-match']){
  const file=new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url);
  vm.runInContext(readFileSync(file,'utf8'),game,{filename:name+'.js'});
}
const {CQC_RITUELS_MATCH:R,CQC_GESTES:profiles,CQC_MOTIFS:effects}=game;
const types=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];

test('One ten-part score per incarnation, with an individual reason and a source distinction',()=>{
  assert.deepEqual(Object.keys(profiles).sort(),Object.keys(game.CQC_REPLIQUES).sort());
  assert.equal(Object.keys(profiles).length,382);
  const explanations=new Set(),orders=new Set(),subjects=new Set();
  for(const [uid,[source,motif,detail,score]] of Object.entries(profiles)){
    assert.ok(['R','E'].includes(source)&&Object.hasOwn(effects.ink,motif),uid);
    assert.ok(detail.length>=40&&detail.length<=155&&detail===detail.normalize('NFC'),uid);
    explanations.add(detail);subjects.add(motif);orders.add(score.toLowerCase());
    const parts=score.split(' ');
    assert.equal(parts.length,types.length,uid);
    assert.ok(new Set(parts).size>=7,uid);
    for(const [i,word] of parts.entries()){
      const w=word.toLowerCase();
      assert.match(w,/^[igcwauhk]{2,6}$/,uid+' '+word);
      assert.doesNotMatch(w,/(.)\1/,uid+' '+word);
      if(i<2)assert.match(w,/^[igcwu]{2,3}$/,uid);
      if(i===7)assert.match(w,/^h[^k]*k$/,uid);
      else if(i===5)assert.match(w,/^[^k]+[cgi]$/,uid);
      else assert.doesNotMatch(w,/[kh]/,uid);
      if(i===9)assert.match(w,/[au]/,uid);
    }
  }
  assert.equal(explanations.size,382);
  assert.equal(orders.size,382);
  assert.equal(subjects.size,24);
});

test('Every event has 382 distinct combinations after converting the holds to actual frames',()=>{
  for(const type of types){
    const seen=new Map();
    for(const [uid,[,motif]] of Object.entries(profiles)){
      const f={uid},track=R.beats(f,type);
      let next=0;
      for(const b of track){
        assert.equal(b.start,next);assert.ok(b.end>b.start);
        for(const age of [b.start,b.end-1])assert.equal(R.beatAt(f,type,age),b);
        next=b.end;
      }
      assert.equal(next,R.durations[type]);
      const key=JSON.stringify([motif,track]);
      assert.ok(!seen.has(key),[type,uid,seen.get(key)].join(' '));
      seen.set(key,uid);
      assert.equal(R.beats({...f,costume:'other',combat:{signature:{bonus:'elan'}}},type),track);
    }
    assert.equal(seen.size,382);
  }
  assert.equal(R.beats({uid:'unknown'},'intro'),null);
  assert.equal(R.beatAt({uid:'core__meryl_mgs4'},'provocation',72),null);
});

test('Age-specific direction survives changes of costume and gameplay signature',()=>{
  for(const pair of [['core__meryl_mgs1','core__meryl_mgs4'],['core__ocelot','core__ocelot_mgs1']]){
    for(const type of types)assert.notDeepEqual(...pair.map(uid=>R.beats({uid},type)),type);
  }
  assert.equal(R.beatAt({uid:'core__meryl_mgs1'},'intro',20).code,'i');
  assert.equal(R.beatAt({uid:'core__meryl_mgs4'},'intro',20).code,'g');
  assert.equal(R.beatAt({uid:'roster50__kaz_mgsv'},'retrait',5).code,'c');
});

test('The visual cues are deterministic, restore canvas state and disappear in reduced motion',()=>{
  function paint(f,face,type,age,reduced){
    const stack=[],lines=[];
    const c=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){
      assert.ok(stack.length);this.globalAlpha=stack.pop();
    },createRadialGradient(){return {addColorStop(){}}}},{get(target,k){
      return k in target?target[k]:(...args)=>{
        for(const n of args)assert.ok(Number.isFinite(n),k);
        lines.push([k,...args]);
      };
    }});
    R.accent(c,f,face,type,age,302,494,205,reduced);
    assert.equal(c.globalAlpha,1);assert.equal(stack.length,0);
    return lines;
  }
  const covered=new Set();
  for(const [uid,[,motif]] of Object.entries(profiles)){
    if(covered.has(motif))continue;
    covered.add(motif);
    for(const face of [1,-1]){
      const f={uid},out=paint(f,face,'provocation',27,false);
      assert.ok(out.some(([name])=>name==='stroke'||name==='fill'||name==='fillRect'),motif);
      assert.deepEqual(out,paint(f,face,'provocation',27,false));
      assert.deepEqual(paint(f,face,'provocation',27,true),[]);
      assert.deepEqual(paint(f,face,'provocation',72,false),[]);
    }
  }
});
