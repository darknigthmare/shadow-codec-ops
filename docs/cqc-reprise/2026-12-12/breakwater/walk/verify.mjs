import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFile} from 'node:fs/promises';

export async function verify(script,report,fighters){
  const root={};
  runInNewContext(script,root);
  const api=root.VeilbreakWalk,{data,stride}=report;
  const outfits=data.filter(row=>!row.between);
  const crops=new Map(data.map(row=>[row.path,row]));
  const loads=new Set();
  const load=async path=>{
    const {W:naturalWidth,H:naturalHeight}=crops.get(path).sheet;
    loads.add(path);
    return {image:{naturalWidth,naturalHeight,path}};
  };
  const sprites=outfits.map(o=>o.sprite),packs=await api.load([...sprites,...sprites,'unknown'],load);
  assert.equal(packs.size,outfits.length);
  assert.equal(loads.size,data.length);
  assert.equal((await api.load(sprites,async()=>{throw Error('offline');})).size,0);
  assert.equal((await api.load(sprites,async()=>({image:{naturalWidth:42,naturalHeight:20}}))).size,0);
  const partial=await api.load(sprites,path=>path.endsWith('_between.png')?null:load(path));
  const checks=[];
  for(const outfit of outfits){
    const {fighter:id,sprite,id:costume}=outfit,pack=packs.get(sprite),art={path:sprite};
    const fighter=fighters.find(f=>f.id===id);
    assert.ok(fighter.costumes.some(c=>c.id===costume&&c.sprite===sprite));
    assert.equal(pack.id,id);
    assert.equal(pack.path,outfit.path);
    assert.equal(pack.stride,stride[id]);
    const sheets=data.filter(d=>d.id===costume);
    assert.deepEqual([...pack.paths],sheets.map(s=>s.path));
    const poses=4*sheets.length;
    assert.equal(new Set(pack.cells).size,poses);
    assert.equal(new Set(partial.get(sprite).cells).size,4);
    for(const [index,cell] of [...new Set(pack.cells)].entries()){
      const sheet=sheets[index%sheets.length],pos=Math.floor(index/sheets.length);
      assert.equal(cell.image.path,sheet.path);
      assert.deepEqual([cell.x,cell.y,cell.w,cell.h,cell.sole,cell.ratio],sheet.cells[pos]);
      assert.equal(cell.phase,'walk-'+(1+index*(8/poses)));
    }
    const contacts=[];
    const state={frame:0,phase:'fight'};
    const actor={f:fighter,life:1000,slot:0,x:100,state:'walk',face:1,onGround:true,vx:4};
    const sample=()=>{
      const snapshot=JSON.stringify([state,actor]);
      api.advance(state,[actor]);
      assert.equal(snapshot,JSON.stringify([state,actor]));
      const m=api.motion(actor);
      api.advance(state,[actor]);
      assert.equal(m,api.motion(actor));
      return m;
    };
    assert.equal(sample(),null);
    const seen=new Set();
    for(let i=0;i<Math.floor(stride[id]/2);i++){
      actor.x+=4;
      state.frame++;
      const m=sample(),cell=api.frame(packs,actor,art);
      assert.ok(m&&cell,costume);
      assert.equal(m.frame,state.frame);
      assert.equal(m.delta,4);
      assert.equal(m.stride,stride[id]);
      assert.equal(m.phase,'walk-'+(m.step+1));
      assert.strictEqual(cell,pack.cells[m.step]);
      assert.equal(api.frame(packs,actor,{path:'unknown'}),null);
      assert.equal(api.frame(packs,actor,art,true),null);
      if(m.contact)contacts.push(m.contact);
      seen.add(cell);
    }
    assert.equal(seen.size,poses);
    // Exact multiples can land at the next contact on the very last tick.
    assert.deepEqual(contacts.slice(0,4),['near','far','near','far']);
    actor.vx=-3;
    const steps=[];
    for(let i=0;i<Math.ceil(stride[id]/3);i++){
      actor.x-=3;
      state.frame++;
      const m=sample();
      assert.equal(m.delta,-3);
      if(steps.at(-1)!==m.step)steps.push(m.step);
    }
    assert.equal(new Set(steps).size,8);
    assert.ok(steps.slice(1).every((step,i)=>step===(steps[i]+7)%8));
    state.frame++;assert.equal(sample(),null); // No displacement at wall.
    actor.face=-1;
    actor.x-=3;
    state.frame++;
    assert.equal(sample().contact,'near');
    for(const blocked of [{attack:{}},{hit:2},{block:true},{blockstun:7},{cool:4},{state:'idle'},
      {onGround:false},{crouch:true},{life:0},{vx:4}]){
      const backup={...actor};
      Object.assign(actor,blocked);actor.x-=3;state.frame++;
      assert.equal(sample(),null);
      assert.equal(api.frame(packs,actor,art),null);
      for(const field of Object.keys(blocked))actor[field]=backup[field];
    }
    state.teams=[{assist:{actor}}];state.frame++;actor.x-=3;
    assert.equal(sample(),null);
    state.teams=null;
    state.frame+=3;actor.x-=3;assert.equal(sample(),null); // Returned after a tag.
    state.frame++;actor.x-=40;assert.equal(sample(),null); // Relocation.
    state.phase='intro';state.frame++;actor.x-=3;assert.equal(sample(),null);
    state.phase='fight';state.finished=true;state.frame++;actor.x-=3;assert.equal(sample(),null);
    checks.push({id:costume,poses,stride:stride[id],contacts});
  }
  for(const file of ['cqc-p74-tag-team.js','cqc-pass8-combat-engine.js']){
    const url=new URL('../../../../../public/cqc/src/'+file,import.meta.url);
    runInNewContext(await readFile(url,'utf8'),root);
  }
  const engine=root.CQCCombat048Pass8;
  const [a,b,c,d]=fighters;
  const duel=engine.create(a,b,{skipIntro:true,mode:'local',teams:[[a,c],[b,d]]});
  const seen=new Set();
  api.advance(duel,engine.onField(duel));
  for(let n=0;n<115;n++){
    const order=n===24?{teamAction:'tag'}:{};
    engine.step(duel,[{...engine.empty(),right:true,...order},{...engine.empty(),left:true,...order}]);
    api.advance(duel,engine.onField(duel));
    for(const actor of engine.onField(duel)){
      const m=api.motion(actor),cell=api.frame(packs,actor,{path:actor.f.sprite});
      if(actor.cool||duel.teams[actor.slot].pending)assert.equal(m,null);
      if(m){
        assert.ok(cell);
        assert.equal(cell.image.path,packs.get(actor.f.sprite).paths[m.step%2]);
        seen.add(actor.f.id);
      }
    }
  }
  assert.equal(duel.metrics.tagComplete,2);
  assert.equal(seen.size,4);
  return checks;
}
