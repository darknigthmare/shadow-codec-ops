import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

const read = f=>readFileSync(new URL('../'+f,import.meta.url));
const game = f=>read('public/cqc/originals/veilbreak/'+f).toString();
const data = JSON.parse(read('public/cqc/data/veilbreak-content.json'));
const log = data.production.reconciliationKinetics;
const all = [...data.bosses,...data.enemies];
const machines = all.filter(a=>a.visual.kind==='machine').map(a=>a.id);
const host = vm.createContext({VeilbreakSpace:{shape:p=>({h:p.height})}});
const html = game('battle.html');
for(const name of ['rig-joints','stilt-rig','goliath-rig','custodian-rig','small-machines','industrial-machines','transit-machines','battle-machines']){
  const index = html.indexOf('src="'+name+'.js"');
  assert.ok(index>=0 && index<html.indexOf('src="battle.js"'),name);
  vm.runInContext(game(name+'.js'),host,{filename:name+'.js'});
}
const runtime = host.VeilbreakMachinery;
const image = async path=>({image:{path}});
const hash = path=>createHash('sha256').update(read(path)).digest('hex');
const original = (id,h)=>({f:{id},height:h,life:100,face:1,x:320,hit:0});
const close = (a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('all 19 machines load one module each and the three large rigs own 28 distinct native pieces',async()=>{
  assert.equal(machines.length,19);
  assert.deepEqual([...runtime.ids].sort(),machines.sort());
  const packs = await runtime.load([...all,...data.fighters].map(a=>a.id),image);
  assert.deepEqual([...packs.keys()].sort(),machines);
  assert.deepEqual([...packs].filter(([,p])=>!p.paths.length).map(([id])=>id).sort(),[...log.secondaryMotion].sort());
  assert.equal(log.secondaryMotion.length,16);
  for(const [id,n] of Object.entries(log.articulated))assert.equal(packs.get(id).paths.length,n,id);
  const files=[...packs.values()].flatMap(pack=>pack.paths.map(f=>'public/cqc/'+f));
  const evidence=JSON.parse(read(log.evidence+'rigs.json')).pieces;
  assert.equal(files.length,28);
  assert.equal(new Set(evidence.map(x=>x.sha256)).size,28);
  assert.deepEqual(files.sort(),evidence.map(x=>x.file).sort());
  for(const entry of evidence){
    const bytes=read(entry.file);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],entry.size);
    assert.equal(bytes[25],6);
    assert.equal(hash(entry.file),entry.sha256);
    assert.equal(hash(entry.source),entry.sourceSha256);
  }
});

test('one missing component falls back on its complete original silhouette, and retries on a new match',async()=>{
  const [a,b]=['vb_boss_drydock_goliath','vb_boss_custodian_k8'];
  const paths=[];
  const packs=await runtime.load([a,b,a,'vb_latch'],async path=>{
    paths.push(path);
    if(path.endsWith('/boom.png'))throw Error('offline');
    return image(path);
  });
  assert.equal(paths.length,14);
  assert.equal(packs.size,1);
  assert.ok(packs.has(b));
  assert.equal(runtime.draw(null,packs,original(a,879)),false);
  assert.equal((await runtime.load([a],image)).size,1);
});

for (const [id,model,height,stride,count] of [
  ['vb_boss_custodian_k8',host.VeilbreakCustodian,972,.29,2],
  ['vb_boss_drydock_goliath',host.VeilbreakGoliath,879,.18,4]
]){
  test(id+' · planted pads stay fixed in world coordinates through forward and reverse travel',()=>{
    for(const face of [-1,1]){
      const p=original(id,height);
      p.face=face;
      let previous=[];
      const dx=height*stride/160;
      let contacts=0;
      for(let frame=0;frame<1281;frame++){
        if(frame)p.x+=(frame<=640?1:-1)*dx;
        runtime.advance({frame,round:1,phase:'fight'},[p]);
        const pose=runtime.pose(p,1,height,frame,0,false);
        const {legs}=model.layout(pose);
        assert.equal(legs.length,count);
        assert.ok(legs.some(l=>l.planted));
        for(const [i,l] of legs.entries()){
          const x=p.x+face*l.foot.x;
          if(l.planted&&previous[i]?.planted){close(x,previous[i].x);contacts++;}
          if(l.planted)assert.ok(l.foot.y<=height);
          previous[i]={planted:l.planted,x};
        }
      }
      assert.ok(contacts>1200);
      close(runtime.pose(p,1,height,1280,0,false).distance,0);
    }
  });
  test(id+' · bearings stay joined during attacks, stagger, guard and landing',()=>{
    for(let i=0;i<720;i++){
      const n=(i%120)/119;
      for(const phase of [{windup:n},{strike:n},{recover:n},{kick:n},{brace:n},{collapse:n,dead:true}]){
        const pose={frame:i,walk:i*.06,settle:0,direction:1,windup:0,strike:0,...phase};
        const l=model.layout(pose);
        if(l.tip){
          close(distance(l.base,l.tip),601);
          close(distance(l.tip,l.hook),251+42*l.move-22*l.drop);
          assert.ok(l.tip.y>30 && l.hook.x<1680);
        }else close(distance(l.wrist,l.shoulder),263);
        for(const leg of l.legs){
          assert.ok(leg.foot.x>0&&leg.foot.y<=height);
          if(leg.bend){
            close(distance(leg.root,leg.bend),leg.u);
            close(distance(leg.bend,leg.end),leg.l);
            assert.ok(leg.foot.x-893*leg.s>=0);
          }else assert.ok(leg.foot.x-leg.width*.5>=0);
        }
      }
    }
  });
  test(id+' · settle on stop, no tracking, no residual travel after reset or in reduced motion',()=>{
    const p=original(id,height);
    for(let frame=1;frame<=60;frame++){
      if(frame<=30)p.x++;
      runtime.advance({frame,round:1,phase:'fight',a:{x:frame*80}},[p]);
      const pose=runtime.pose(p,1,height,frame,0,false);
      if(frame===30)assert.ok(pose.walk>0);
      if(frame>46)assert.equal(pose.walk,null);
      assert.equal(runtime.pose(p,1,height,frame,0,true).walk,null);
    }
    assert.equal(runtime.pose(p,1,height,60,0,false).distance,29);
    runtime.advance({frame:61,round:2,phase:'intro'},[p]);
    assert.equal(runtime.pose(p,1,height,61,0,false).distance,0);
  });
}
test('field transmissions introduce every opponent and distinguish the three boss phases',()=>{
  const code=game('battle.js');
  const cue=vm.runInContext(code.slice(code.indexOf('function phaseCue('),code.indexOf('function updateBosses('))+';phaseCue',host);
  const cues=data.bosses.map(f=>[0,1,2].map(n=>cue(f,n)));
  assert.equal(new Set(cues.map(list=>list[0].tell)).size,20);
  for(const list of cues){
    assert.equal(new Set(list.map(c=>c.tell)).size,3);
    for(const row of list)for(const text of Object.values(row)){
      assert.ok(text.length<70);
      assert.doesNotMatch(text,/canonique|image[s]? plus|le boss/i);
    }
  }
});

test('all sixty panels map to their native artworks and the twenty sectors select the appropriate score',()=>{
  const panels=['A','B','C'].flatMap(letter=>JSON.parse(read(log.evidence+'story-'+letter+'.json')).assets);
  assert.equal(panels.length,60);
  assert.equal(new Set(panels.map(r=>r.sha256)).size,60);
  const scenes=data.fighters.flatMap(f=>[...f.story.intro,...f.story.ending]);
  assert.equal(new Set(scenes.map(s=>s.id)).size,60);
  assert.equal(scenes.length,60);
  for(const s of scenes){
    const row=panels.find(x=>x.id===s.id), file='public/cqc/'+s.imageAsset;
    assert.equal(file,row.file??row.path);
    assert.ok(file.endsWith('/'+s.id+'.png'));
    assert.equal(hash(file),row.sha256);
    assert.ok(row.width>row.height && row.height>=900);
  }
  const themes=Array.from(game('battle-music.js').matchAll(/name:'([^']+)', bpm:/g),m=>m[1]);
  assert.equal(new Set(themes).size,4);
  assert.equal(log.score.epilogue,'Ressac');
  for(const f of data.fighters)assert.ok(game('story-music.js').includes("'"+f.id+"'"));
  for(const stage of data.stages){
    assert.equal(stage.audioStatus,'original_interactive_act_score');
    assert.equal(stage.musicTrack,themes[stage.act-1]);
    assert.ok(stage.musicBrief.includes(stage.musicTrack));
  }
});

test('Live mounts use the actual drawing transform and reject stale phases, facings or unloaded rigs',()=>{
  const p=original('vb_enemy_tripod_tug',100),before=JSON.stringify(p);
  const ctx={getTransform:()=>({inverse:()=>({multiply:m=>m}),a:0,b:1,c:-1,d:0,e:180,f:4})};
  const pack={paths:[],module:{draw(c,image,bounds,pose){
    pose.pin(0,20,30);pose.pin(1,11,45);pose.pin(2,31,20);
  }}};
  const packs=new Map([[p.f.id,pack]]);
  assert.ok(runtime.draw(ctx,packs,p,{},200,100,27,2,false));
  const live=runtime.mounts(p,27);
  assert.equal(live.pose.phase,2);
  assert.equal(live.pins.length,3);
  close(live.pins[0][0],.75);close(live.pins[0][1],.76);close(live.pins[0][2],Math.PI/2);
  assert.equal(live.pose.pin,undefined,'the canvas must not remain reachable through a stored closure');
  assert.equal(runtime.mounts(p,28),null);
  p.face=-1;
  assert.equal(runtime.mounts(p,27),null);
  p.face=1;
  assert.equal(runtime.draw(ctx,null,p,{},200,100,27,0,false),false);
  assert.equal(runtime.mounts(p,27),null);
  assert.equal(JSON.stringify(p),before);
});
