import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
export const phases=['guard','crouch','low-guard','stagger'];

export async function verify(script,report,fighters){
  const root={};
  runInNewContext(script,root);
  const api=root.VeilbreakDefense,{data}=report;
  const sheets=new Map(data.map(row=>[row.path,row]));
  const loads=[];
  const load=async path=>{
    const {W:naturalWidth,H:naturalHeight}=sheets.get(path).sheet;
    loads.push(path);
    return {image:{naturalWidth,naturalHeight,path}};
  };
  const sprites=data.map(o=>o.sprite),packs=await api.load([...sprites,...sprites,'unknown'],load);
  assert.equal(packs.size,data.length);
  assert.equal(loads.length,data.length);
  assert.equal((await api.load(sprites,async()=>{throw Error('offline');})).size,0);
  assert.equal((await api.load(sprites,async()=>({image:{naturalWidth:42,naturalHeight:20}}))).size,0);
  const checks=[];
  for(const outfit of data){
    const {fighter:id,sprite,id:costume}=outfit,pack=packs.get(sprite),art={path:sprite};
    const fighter=fighters.find(f=>f.id===id);
    assert.ok(fighter.costumes.some(c=>c.id===costume&&c.sprite===sprite));
    assert.equal(pack.id,id);
    assert.equal(pack.path,outfit.path);
    assert.equal(pack.cells.length,4);
    for(const [index,cell] of pack.cells.entries()){
      assert.equal(cell.image.path,outfit.path);
      assert.deepEqual([cell.x,cell.y,cell.w,cell.h,cell.sole,cell.ratio],outfit.cells[index]);
      assert.equal(cell.phase,phases[index]);
      assert.equal(cell.defense,true);
      assert.equal(cell.offset,0);
      assert.ok(cell.sole>0&&cell.sole<cell.w);
    }
    const pose=(patch,index)=>{
      const actor=Object.freeze({f:fighter,onGround:true,life:1000,...patch});
      const target=index===null?null:pack.cells[index];
      assert.equal(api.frame(packs,actor,art),target);
      assert.equal(api.frame(packs,actor,art,true),target);
      assert.equal(api.frame(packs,actor,{path:'unknown'}),null);
      assert.equal(api.frame(packs,{...actor,f:{id:'another'}},art),null);
      assert.equal(api.frame(packs,{...actor,life:0},art),null);
      assert.equal(api.frame(packs,{...actor,onGround:false},art),null);
    };
    pose({},null);
    pose({block:true},0);
    pose({blockstun:4},0);
    pose({crouch:true},1);
    pose({crouch:true,block:true},2);
    pose({crouch:true,blockstun:3},2);
    pose({hit:4},3);
    pose({hit:2,block:true,blockstun:1,crouch:true},3);
    const lowProfile=[];
    for(const [name,def] of Object.entries(fighter.combat.moves)){
      const attack={name,def};
      pose({attack,crouch:true},def.lowProfile?1:null);
      pose({attack},def.lowProfile?1:null);
      pose({attack,hit:2},3);
      if(def.lowProfile)lowProfile.push(name);
    }
    checks.push({id:costume,poses:4,lowProfile});
  }
  return checks;
}
