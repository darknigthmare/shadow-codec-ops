import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const root=new URL('../../../../../public/cqc/',import.meta.url);

export async function verify(module,data,fighters){
  const env=vm.createContext({});
  vm.runInContext(module,env);
  for(const path of ['src/cqc-p74-tag-team.js','src/cqc-pass8-combat-engine.js','originals/veilbreak/battle-poses.js']){
    vm.runInContext(await readFile(new URL(path,root),'utf8'),env);
  }
  const api=env.VeilbreakPoses,engine=env.CQCCombat048Pass8;
  const outfits=fighters.flatMap(f=>f.costumes.slice(1).map(c=>c.sprite));
  const requests=[];
  const packs=await api.load([...outfits,...outfits],async path=>{
    requests.push(path);
    const {W:naturalWidth,H:naturalHeight}=data.find(d=>d.path===path).sheet;
    return {image:{naturalWidth,naturalHeight}};
  });
  assert.deepEqual(requests.sort(),data.map(d=>d.path).sort());
  assert.equal(packs.size,data.length);
  assert.equal((await api.load(outfits,async()=>{throw Error('offline');})).size,0);
  assert.equal((await api.load(outfits,async()=>({image:{naturalWidth:15,naturalHeight:20}}))).size,0);
  const phases=['anticipation','active','recovery'];
  const checks=[];
  for(const d of data){
    const f=fighters.find(x=>x.id===d.fighter),pack=packs.get(d.sprite);
    const outfit=f.costumes.find(c=>c.id===d.id),sole=d.original.parts[0],def=f.combat.moves.light;
    assert.equal(d.sheet.parts.length,3);
    assert.equal(pack.id,f.id);
    assert.equal(outfit.mechanicalChange,false);
    const h=230,w=h*outfit.bounds[2]/outfit.bounds[3],pivot=outfit.pivot;
    const xSource=((sole.feet[0]+sole.feet[1])*.5-outfit.bounds[0])/outfit.bounds[2]*w;
    const spans=[],reach=[];
    for(const [i,cell] of pack.cells.entries()){
      const part=d.sheet.parts[i];
      assert.deepEqual([cell.x,cell.y,cell.w,cell.h],part.bounds);
      assert.equal(part.other,0);
      assert.ok(cell.ratio>=.91&&cell.ratio<=1.025);
      let render;
      api.draw({drawImage:(...args)=>{render=args;}},cell,w,h,pivot);
      const [image,sx,sy,sw,sh,x,y,width,height]=render;
      assert.equal(image,cell.image);
      assert.deepEqual([sx,sy,sw,sh],part.bounds);
      assert.ok(Math.abs(width/sw-height/sh)<1e-8);
      assert.ok(Math.abs(y+height-h)<1e-8);
      const feet=part.feet.map(v=>x+(v-sx)*width/sw);
      assert.ok(Math.abs((feet[0]+feet[1])/2-xSource)<.1);
      spans.push(Math.round((feet[1]-feet[0])*10)/10);
      reach.push(Math.round(part.reach*height*10)/10);
    }
    assert.ok(Math.max(...spans)-Math.min(...spans)<=6.01,d.id+' · soles '+spans);
    assert.ok(reach[1]-Math.max(reach[0],reach[2])>h*.1,d.id+' · palm '+reach);
    const state=engine.create(f,fighters.find(other=>other!==f),{skipIntro:true,training:true});
    const p=state.a,n=def.startup+def.active+def.recovery;
    for(let t=1;t<=n;t++){
      engine.step(state,[{...engine.empty(),slot:t===1?'light':null},engine.empty()]);
      const phase=t<def.startup?phases[0]:t<def.startup+def.active?phases[1]:t<n?phases[2]:null;
      const before=JSON.stringify(p.attack);
      assert.equal(api.frame(packs,p,{path:d.sprite})?.phase??null,phase);
      assert.equal(JSON.stringify(p.attack),before);
      assert.equal(api.frame(packs,state.b,{path:d.sprite}),null);
      for(const prop of [{hit:2},{life:0},{blockstun:1},{attack:{...p.attack,name:'heavy'}}]){
        assert.equal(api.frame(packs,{...p,...prop},{path:d.sprite}),null);
      }
    }
    checks.push({id:d.id,frames:n,spans,reach});
  }
  return checks;
}
