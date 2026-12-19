import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {readFile, open} from 'node:fs/promises';
import {resolve} from 'node:path';
import '../../../../../public/cqc/originals/veilbreak/battle-outfit-poses.js';
import '../../../../../public/cqc/originals/veilbreak/battle-poses.js';
import '../../../../../public/cqc/originals/veilbreak/battle-walk.js';
import '../../../../../public/cqc/originals/veilbreak/battle-ground.js';

const root=resolve(import.meta.dirname,'../../../../../public/cqc');
const db=JSON.parse(await readFile(resolve(root,'data/veilbreak-content.json'),'utf8'));
const report=JSON.parse(await readFile(resolve(import.meta.dirname,'contacts.json'),'utf8'));
const costumes=db.fighters.flatMap(f=>f.costumes);
const {draw}=globalThis.VeilbreakGround;

// A deliberately small context. Texture/pixel operations would fail here.
function target(){
  const stack=[],shapes=[];
  return {
    shapes,shades:0,globalAlpha:.63,fillStyle:'original',
    save(){stack.push([this.globalAlpha,this.fillStyle])},
    restore(){[this.globalAlpha,this.fillStyle]=stack.pop()},
    createRadialGradient(){this.shades++;return {addColorStop(){}}},
    translate(x,y){this.x=x;this.y=y},
    scale(rx,ry){this.rx=rx;this.ry=ry},
    fillRect(...rect){
      assert.deepEqual(rect,[-1,-1,2,2]);
      const {x,y,rx,ry,globalAlpha:alpha}=this;
      shapes.push({x,y,rx,ry,alpha});
    }
  };
}
async function dimensions(path){
  const source=await open(resolve(root,path),'r');
  try{
    const buf=Buffer.alloc(24);
    await source.read(buf,0,24,0);
    return {image:{naturalWidth:buf.readUInt32BE(16),naturalHeight:buf.readUInt32BE(20)}};
  }finally{await source.close()}
}
test('Guard, light and walk share the same sole transform as the sprite renderer',async()=>{
  const keys=costumes.map(c=>c.sprite),t=target();
  const poses=await VeilbreakPoses.load(keys,dimensions);
  const walks=await VeilbreakWalk.load(keys,dimensions);
  assert.equal(poses.size,80);
  const measured=JSON.parse(await readFile(resolve(import.meta.dirname,'../walk/report.json'),'utf8'));
  assert.equal(walks.size,measured.outfits);
  assert.equal(report.walk,measured.poses);
  const counts={outfits:costumes.length,walkSets:walks.size,guards:0,light:0,walk:0,oneFoot:0,twoFeet:0,drawChecks:0};
  for(const outfit of costumes){
    const {sprite,bounds:[,,sw,sh],pivot}=outfit;
    const steps=[...new Set(walks.get(sprite)?.cells)];
    const list=[null,...poses.get(sprite).cells,...steps];
    counts.guards++;counts.light+=3;counts.walk+=steps.length;
    for(const cell of list){
      const size=230;
      t.shapes.length=0;
      const n=draw(t,sprite,cell,size);
      const label=outfit.id+' '+(cell?.phase||'idle');
      assert.ok(n===1||n===2,label);
      counts[n===1?'oneFoot':'twoFeet']++;
      assert.equal(t.shapes.length,n);
      assert.equal(t.fillStyle,'original');
      assert.equal(t.globalAlpha,.63);
      let left=-pivot*sw/sh*size,width=sw/sh*size;
      if(cell){
        const recorder={drawImage(...args){left+=args[5];width=args[7]}};
        VeilbreakPoses.draw(recorder,cell,width,size,pivot);
      }
      for(const m of t.shapes){
        assert.ok(left<=m.x&&m.x<=left+width,label);
        assert.ok(m.y>=-11&&m.y<1&&m.rx>=19&&m.rx<=50&&m.ry<5,label);
        assert.ok(m.alpha>0&&m.alpha<.63,label);
      }
      if(['walk-1','walk-5'].includes(cell?.phase)){
        assert.equal(n,2,label);
        assert.ok(t.shapes[0].x<0&&t.shapes[1].x>0,label);
      }
      if(['walk-3','walk-7'].includes(cell?.phase))assert.equal(n,1,label);
      if(n===2)assert.ok(t.shapes[0].x<t.shapes[1].x,label);
      else assert.ok(cell?.phase.startsWith('walk-'),label);
      const large=t.shapes.slice();
      t.shapes.length=0;
      assert.equal(draw(t,sprite,cell,size/2),n);
      for(const [index,m] of t.shapes.entries()){
        for(const k of ['x','y','rx','ry'])assert.equal(m[k]*2,large[index][k],label);
      }
    }
  }
  counts.drawChecks=(counts.oneFoot+counts.twoFeet)*4;
  assert.deepEqual(counts,report);
  assert.equal(t.shades,1);
});
test('Unknown art, phases and invalid dimensions leave no contact marks',()=>{
  const t=target(),path=costumes[0].sprite;
  for(const invalid of ['missing','__proto__',null])assert.equal(draw(t,invalid,null,230),0);
  for(const phase of ['unknown','__proto__',undefined])assert.equal(draw(t,path,{phase},230),0);
  for(const height of [-1,0,Infinity,NaN])assert.equal(draw(t,path,null,height),0);
  assert.equal(t.shades,0);assert.equal(t.shapes.length,0);
});
test('Separate viewports do not share canvas gradients',()=>{
  const a=target(),b=target();
  for(const ctx of [a,b,a,b])assert.equal(draw(ctx,costumes[0].sprite,null,230),2);
  assert.equal(a.shades,1);assert.equal(b.shades,1);
});

test('Perspective follows staggered soles in guard and remains level while walking',()=>{
  const t=target(),path=db.fighters.find(f=>f.id==='vb_latch').sprite;
  assert.equal(draw(t,path,null,230),2);
  assert.ok(t.shapes[1].y<t.shapes[0].y);
  t.shapes.length=0;
  assert.equal(draw(t,path,{phase:'walk-1'},230),2);
  assert.equal(t.shapes[1].y,t.shapes[0].y);
  t.shapes.length=0;
  assert.equal(draw(t,path,{phase:'walk-3'},230),1);
});
