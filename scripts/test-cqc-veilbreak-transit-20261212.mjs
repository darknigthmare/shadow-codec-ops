import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const read=file=>readFileSync(new URL('../public/cqc/originals/veilbreak/'+file,import.meta.url),'utf8');
const env=vm.createContext({VeilbreakSpace:{shape:()=>({h:250})}});
for (const file of ['transit-machines.js','battle-machines.js']) vm.runInContext(read(file),env);
const rigs=env.VeilbreakMachinery;
const ids=['aerie_09','bellwether_vt6','rail_warden','rime_cask'].map(s=>'vb_boss_'+s);
const packs=await rigs.load(ids,()=>assert.fail('Transit uses the admitted machine image'));
const art={image:{},bounds:{x:12,y:9,w:1500,h:750}};

function render(p,frame,still=false) {
  let depth=0;
  const images=[], ops=[];
  const ctx=new Proxy({
    globalAlpha:1, save(){ depth++; }, restore(){ assert.ok(depth > 0); depth--; },
    drawImage(...args){ images.push(args); }
  },{
    get(target,key) {
      if (key in target) return target[key];
      return (...args)=>{
        assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)),key);
        ops.push([key,...args]);
        return {addColorStop(){}};
      };
    }
  });
  const result=rigs.draw(ctx,packs,p,art,500,250,frame,0,still);
  assert.equal(result,true);
  assert.equal(depth,0);
  assert.deepEqual(images,[[art.image,12,9,1500,750,0,0,500,250]]);
  return ops.filter(([name])=>['rotate','moveTo','lineTo','fillRect','clip'].includes(name));
}

for(const [i,id] of ids.entries()) test(id+' · one rigid hull, movement and reduced motion',()=>{
  const actor={f:{id},x:195,face:-1,life:1000};
  const move=(frame,x)=>{actor.x=x; rigs.advance({frame,round:1,phase:'fight'},[actor]);};
  move(1,195);
  const a=render(actor,1),still=render(actor,1,true);
  move(2,195);
  const b=render(actor,2);
  if(i<2) {
    assert.notDeepEqual(a,b);
    assert.ok(b.some(([k,v])=>k==='clip'&&v==='evenodd'));
  } else assert.deepEqual(a,b);
  move(3,184);
  const wheel=render(actor,3);
  assert.equal(rigs.pose(actor,500,250,3,0,false).distance,11);
  move(4,184);
  if(i>=2) {
    assert.notDeepEqual(a,wheel);
    assert.deepEqual(wheel,render(actor,4),'wheels keep their last rotation when stationary');
  }
  assert.deepEqual(still,render(actor,4,true));
  move(5,195);
  if(i>=2) assert.deepEqual(a,render(actor,5),'returning reverses the drive');
  actor.life=0;
  assert.deepEqual(render(actor,6),[]);
});
