import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
export const phases=['anticipation','active','recovery'];

export async function verify(script,report,fighters){
  const root={};
  runInNewContext(script,root);
  const api=root.VeilbreakLow,{data}=report;
  const sheets=new Map(data.map(row=>[row.path,row]));
  const calls=[];
  const load=async path=>{
    const {W:naturalWidth,H:naturalHeight}=sheets.get(path).sheet;
    calls.push(path);
    return {image:{naturalWidth,naturalHeight,path}};
  };
  const sprites=data.map(o=>o.sprite),packs=await api.load([...sprites,...sprites,'unknown'],load);
  assert.equal(packs.size,new Set(sprites).size);
  assert.equal(calls.length,data.length);
  assert.equal((await api.load(sprites,async()=>{throw Error('offline');})).size,0);
  assert.equal((await api.load(sprites,async()=>({image:{naturalWidth:42,naturalHeight:20}}))).size,0);
  const checks=[];
  for(const outfit of data){
    const {fighter:id,sprite,id:costume,key,slot}=outfit,pack=packs.get(sprite),art={path:sprite};
    const f=fighters.find(f=>f.id===id);
    assert.ok(f.costumes.some(c=>c.id===costume&&c.sprite===sprite));
    assert.equal(pack.id,id);
    const action=pack[slot],def=f.combat.moves[slot];
    assert.equal(action.path,outfit.path);
    assert.equal(action.cells.length,3);
    const player={f,onGround:true,life:1000};
    for(const [index,cell] of action.cells.entries()){
      assert.equal(cell.image.path,outfit.path);
      assert.deepEqual([cell.x,cell.y,cell.w,cell.h,cell.sole,cell.ratio,cell.offset],outfit.cells[index]);
      assert.equal(cell.phase,slot+'-'+phases[index]);
      assert.equal(cell.low,true);
      assert.equal(cell.slot,slot);
      assert.ok(cell.sole>0&&cell.sole<cell.w);
      assert.ok(cell.ratio>.4&&cell.ratio<1.09);
      // battle-space.js keeps actors at least 112 units from their rear
      // boundary. The support band must be visible there in both facings.
      const heel=outfit.sheet.parts[index].feet[0];
      const left=((heel-cell.sole)*cell.ratio/cell.h+cell.offset)*230;
      assert.ok(left>=-112,key+' · talon hors cadre '+left);
      if(slot==='low'){
        assert.equal(cell.offset,action.cells[0].offset);
        assert.equal(cell.sole,outfit.sheet.parts[index].sole);
      }
      if(slot==='low'&&index===1){
        const [x,y]=cell.contact;
        const [toe,line]=outfit.sheet.parts[index].toe;
        const height=230*(f.loreHeightMeters||1.78)/1.78,scale=height*cell.ratio/cell.h;
        assert.deepEqual([x,y],outfit.contact);
        assert.ok(Math.abs((toe-cell.sole)*scale+height*cell.offset-x)<=.51);
        assert.ok(Math.abs((line-cell.h)*scale-y)<=.51);
        assert.ok(Math.abs(x-f.reach*def.reach)<=16,key+' · extension '+x);
        assert.ok(y<0&&y>=-62,key+' · contact '+y);
      }else assert.equal(cell.contact,null);
    }
    const {startup,active,recovery}=def,end=startup+active+recovery;
    for(let t=0;t<=end;t++){
      const actor=Object.freeze({...player,attack:Object.freeze({name:slot,t,def})});
      const target=!t||t>=end?null:action.cells[t<startup?0:t<startup+active?1:2];
      assert.equal(api.frame(packs,actor,art),target);
      assert.equal(api.frame(packs,actor,art,true),target);
      assert.equal(api.frame(packs,actor,{path:'unknown'}),null);
      for(const patch of [{f:{id:'another'}},{hit:2},{blockstun:3},{life:0},{onGround:false}]){
        assert.equal(api.frame(packs,{...actor,...patch},art),null);
      }
    }
    assert.equal(api.frame(packs,player,art),null);
    for(const name of Object.keys(f.combat.moves)){
      if(pack[name]?.cells)continue;
      assert.equal(api.frame(packs,{...player,attack:{name,t:1,def:f.combat.moves[name]}},art),null);
    }
    if(slot==='specialDown'){
      assert.equal(f.id,'vb_switchback');
      assert.equal(def.damage,0);
      assert.equal(def.kind,'mobility');
      const partial=await api.load([sprite],async path=>{
        if(path===outfit.path)throw Error('lost step');
        return load(path);
      });
      if(pack.low)assert.equal(partial.get(sprite).low.path,pack.low.path);
      assert.equal(partial.get(sprite)?.specialDown,undefined);
    }
    checks.push({key,id:costume,slot,poses:3,ticks:end,contact:outfit.contact});
  }
  return checks;
}
