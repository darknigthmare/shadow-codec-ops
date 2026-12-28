import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const runtime=new URL('../public/cqc/',import.meta.url);
const js=file=>readFileSync(new URL('src/'+file+'.js',runtime),'utf8');

function chapter(){
  const root={};root.window=root;
  for(const name of ['data','plate-data','scene-links','evidence'])runInNewContext(js('chronicles-'+name+'-v056'),root);
  return root;
}

test('Chroniques • 36 tableaux sur six planches et 1 512 compositions sans case vide',()=>{
  const {CQC55_DATA:data,CQC56_EVIDENCE:api,CQC56_PLATE_CATALOG:plates}=chapter();
  const shots=new Set(),details=new Set(),sheets=new Set();
  let painted=0,composed=0;
  for(const story of Object.values(data.stories))for(const phase of ['intro','outro']){
    for(const [index,card] of story[phase].entries()){
      const {set,tile}=card.visual;
      assert.ok(plates[set].cells[tile]);
      const plan=api.plan(story,phase,index);
      if(!plan){
        assert.ok(plates[set].fullScene);
        if(plates[set].file.includes('chroniques-lucarne')){
          sheets.add(plates[set].file);
          assert.equal(tile,index+(phase==='intro'?0:3));
          assert.equal(plates[set].cells[tile],card.title);
        }
        painted++;continue;
      }
      composed++;details.add(plan.cell);
      const desktop=api.reader(plan,false),phone=api.reader(plan,true);
      assert.ok(desktop.x+desktop.size/2<640 && desktop.dx>640 && desktop.dy<160);
      assert.ok(phone.x>300 && phone.x<540 && phone.dx<800 && phone.y>420);
      assert.equal(desktop.cell,phone.cell);
      assert.ok(plan.label&&plan.cell>=0&&plan.cell<27);
      shots.add(JSON.stringify([story.uid,set,tile,plan]));
    }
  }
  // The two accounts of Eguabon's office share a location and a portrait.
  // Show the register in the audience, and the repair report at the pump.
  assert.notEqual(api.plan(data.stories.roster51__general_gb,'outro',1).cell,
    api.plan(data.stories.completion__augustine_eguabon,'outro',1).cell);
  assert.equal(shotCount(data),2124);
  assert.deepEqual([sheets.size,painted,composed,shots.size,details.size],[6,612,1512,1512,27]);
  assert.equal(data.counts.fullyPaintedStories,102);
  for(const p of [...sheets,...['preuves','traces','signaux'].map(n=>'assets/chroniques-lucarne/'+n+'.webp')]){
    assert.ok(existsSync(new URL(p,runtime)),p);
    const file=readFileSync(new URL(p,runtime));assert.equal(file.toString('ascii',8,12),'WEBP');
  }
});
function shotCount(data){return data.counts.fullSceneUses+data.counts.composedScenes;}

test('Chroniques • les interludes, entraînements et simulations conservent leurs décors',()=>{
  const {CQC55_DATA:data,CQC56_EVIDENCE:api}=chapter();
  for(const s of Object.values(data.stories)){
    assert.equal(api.plan(s,'pre',0),null);
    assert.equal(api.plan(s,'defeat',0),null);
    assert.equal(api.plan({...s,edition:'simulation'},'intro',0),null);
  }
  assert.equal(data.counts.duels,2832);
  assert.equal(data.counts.paintedEnvironments,148);
});

function clock(){
  const events={},root={addEventListener:(k,fn)=>{events[k]=fn;}};
  runInNewContext(js('cqc-optique'),root);
  return {events,present:root.CQC_OPTIQUE.present};
}
test('Versus • les écrans rapides conservent chaque nouvelle image de simulation',()=>{
  for(const hz of [60,90,120,144,240]){
    const {present}=clock(),s={frame:0};
    const drawn=[];
    for(let i=0;i<hz;i++){
      const frame=Math.floor(60*i/hz),delta=frame-s.frame;
      s.frame=frame;
      if(present(s,delta,false,i*1000/hz,false))drawn.push(frame);
    }
    assert.deepEqual(drawn,Array.from({length:60},(_,i)=>i));
  }
});
test('Versus • image en pause, réglages, reprise, images de conclusion et correction d’horloge',()=>{
  const {events,present}=clock(),s={frame:10};
  assert.equal(present(null,0,false,0),false);
  assert.equal(present(s,0,true,0),true);
  assert.equal(present(s,0,true,20),false);
  assert.equal(present(s,0,true,500),true);
  for(const key of ['resize','cqc-optique-change','orientationchange','pageshow']){
    events[key]();assert.equal(present(s,0,true,535),true);
    assert.equal(present(s,0,true,536),false);
  }
  assert.equal(present(s,0,false,550),true);
  assert.equal(present(s,0,false,551,true),true);
  assert.equal(present(s,0,false,552),false);
  assert.equal(present(s,0,false,520),true);
  assert.equal(present({...s},0,false,521),true);
});
