import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL('../public/cqc/'+name,import.meta.url),'utf8');
const images=[];
class Image {
  complete=true;
  naturalWidth=96;
  constructor(){images.push(this);}
}
const scope={Image,CQC_PASS19_WORLD_SCALE:{height:f=>({pixels:f.height})}};
runInNewContext(read('src/cqc-signals.js'),scope);
const {cue,draw}=scope.CQC_SIGNALS;
function bout(type='observeMiss',actor=0){
  const player=slot=>({slot,actorId:'u'+slot,life:50,x:320+slot*600,y:560,f:{height:232}});
  return {phase:'fight',frame:30,events:[{frame:21,type,actor,target:1-actor}],a:player(0),b:player(1)};
}
const project=v=>v,box=p=>({y:p.y-230,h:230,w:78});

test('Versus loads two local SVGs, paints after the HUD and preloads only once',()=>{
  const html=read('modules/unified-versus-v055.html');
  assert.equal(images.length,2);
  for(const img of images)assert.match(read(img.src.slice(3)),/viewBox="0 0 96 144"/);
  assert.equal(html.split('../src/cqc-signals.js').length,2);
  assert.ok(html.indexOf('window.CQC_SIGNALS.draw(')>html.indexOf('drawHud(c,s);'));
});
test('Feedback belongs to the correct side, including a broken guard and a reversed throw',()=>{
  for(const actor of [0,1]){
    for(const type of ['mark','observe','tagInterrupted','mineMiss','observeMiss','throwTech','guardBreak','parry']){
      const s=bout(type,actor);
      const recipient=['guardBreak','throwTech','parry'].includes(type)?1-actor:actor;
      const [owner,other]=recipient?[s.b,s.a]:[s.a,s.b];
      assert.equal(cue(s,owner)?.mark,type.endsWith('Miss')?'?':'!',type);
      assert.equal(cue(s,other),null);
    }
  }
  assert.equal(cue(bout('damage'),bout().a),null);
});
test('Only the latest valid event is displayed, bounded by the round, team and simulation tick',()=>{
  const s=bout();
  s.events.push({frame:30,actor:0,type:'observe'});
  s.events.push({frame:32,actor:0,type:'observeMiss'});
  assert.equal(cue(s,s.a).mark,'!');
  s.events.pop();
  s.frame=74;
  assert.equal(cue(s,s.a).age,44);
  assert.equal(cue({...s,frame:75},s.a),null);
  assert.equal(cue({...s,finished:true},s.a),null);
  assert.equal(cue({...s,phase:'intro'},s.a),null);
  assert.equal(cue(s,{...s.a,life:0}),null);
  for(const type of ['roundReset','tagComplete','knockoutTag']){
    assert.equal(cue({...s,events:[...s.events,{frame:74,type,actor:0}]},s.a),null);
  }
  s.events[1].actorId='old';
  assert.equal(cue(s,s.a),null);
});
test('A paused frame is stable and camera projection preserves the glyph and the caption',()=>{
  const s=bout();
  s.a.feedbackT=37;
  const calls=[];
  const ctx={canvas:{width:1280,height:720},globalAlpha:1,save(){},restore(){},drawImage(...args){calls.push(args);}};
  const before=JSON.stringify(s);
  const frame=()=>draw(ctx,s,project,project,box,{reducedMotion:true});
  const [first]=frame();
  assert.deepEqual(first,frame()[0]);
  assert.ok(first.bottom<s.a.y-s.a.f.height*1.12-24);
  assert.equal(first.height,64);
  assert.equal(calls.length,2);
  assert.equal(JSON.stringify(s),before);
  const [moved]=draw(ctx,s,x=>x+55,y=>y-9,box,{noFlash:true});
  assert.equal(moved.x-first.x,55);
  assert.equal(first.bottom-moved.bottom,9);
  s.a.f.height=572;
  s.a.x=1278;
  const [giant]=frame();
  assert.ok(giant.bottom-giant.height>=126);
  assert.ok(giant.x+giant.height/3<=1280);
  const [picture]=calls[0];
  picture.complete=false;
  try{assert.equal(frame().length,0);}finally{picture.complete=true;}
});
