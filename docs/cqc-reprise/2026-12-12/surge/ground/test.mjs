import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {open,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import '../../../../../public/cqc/originals/veilbreak/battle-poses.js';
import '../../../../../public/cqc/originals/veilbreak/battle-defense.js';
import '../../../../../public/cqc/originals/veilbreak/battle-ground.js';

const root=resolve(import.meta.dirname,'../../../../../public/cqc');
const {fighters}=JSON.parse(await readFile(resolve(root,'data/veilbreak-content.json'),'utf8'));
const phases=['guard','crouch','low-guard','stagger'];
const states=[{block:true},{crouch:true},{block:true,crouch:true},{hit:3}];

async function dimensions(path){
  const file=await open(resolve(root,path),'r');
  try{
    const header=Buffer.alloc(24);
    await file.read(header,0,24,0);
    assert.equal(header.toString('hex',0,8),'89504e470d0a1a0a');
    return {image:{naturalWidth:header.readUInt32BE(16),naturalHeight:header.readUInt32BE(20)}};
  }finally{await file.close()}
}

// This recorder deliberately has no texture or pixel read methods.
function recorder(){
  const marks=[];
  return {
    marks,globalAlpha:.71,fillStyle:'initial',gradients:0,
    save(){this.before=[this.globalAlpha,this.fillStyle]},
    restore(){[this.globalAlpha,this.fillStyle]=this.before},
    createRadialGradient(){this.gradients++;return {addColorStop(){}}},
    translate(x,y){this.x=x;this.y=y},
    scale(rx,ry){this.rx=rx;this.ry=ry},
    fillRect(...rect){
      assert.deepEqual(rect,[-1,-1,2,2]);
      const {x,y,rx,ry,globalAlpha:alpha}=this;
      marks.push({x,y,rx,ry,alpha});
    }
  };
}

test('Defensive contacts follow the two boots in the standing coordinate space',async()=>{
  const counts={outfits:0,defense:0,guard:0,crouch:0,'low-guard':0,stagger:0,oneFoot:0,twoFeet:0};
  const ctx=recorder();
  for(const f of fighters){
    const packs=await VeilbreakDefense.load(f.costumes.map(o=>o.sprite),dimensions);
    assert.equal(packs.size,8);
    for(const o of f.costumes){
      counts.outfits++;
      const {sprite,bounds:[,,sw,sh],pivot}=o;
      const art={path:sprite};
      const pack=packs.get(sprite);
      assert.equal(pack.id,f.id);
      assert.deepEqual(pack.cells.map(c=>c.phase),phases);
      for(const [i,cell] of pack.cells.entries()){
        const label=o.id+' '+cell.phase;
        counts.defense++;counts[cell.phase]++;
        const p={f,life:10000,onGround:true,...states[i]};
        for(const still of [false,true])assert.equal(VeilbreakDefense.frame(packs,p,art,still),cell,label);
        const size=230,w=sw/sh*size;
        const drawing={drawImage(...args){this.args=args}};
        VeilbreakPoses.draw(drawing,cell,w,size,pivot);
        const [,,,,,dx,dy,width,height]=drawing.args;
        const left=dx-pivot*w;
        assert.ok(Math.abs((dy+height)-size)<1e-8,label);
        assert.ok(Math.abs(left+cell.sole*height/cell.h-size*cell.offset)<1e-8,label);
        ctx.marks.length=0;
        assert.equal(VeilbreakGround.draw(ctx,sprite,cell,size),2,label);
        assert.equal(ctx.marks.length,2);
        counts.twoFeet++;
        const [back,front]=ctx.marks;
        assert.ok(back.x<0&&front.x>0&&front.x-back.x>size*.12,label);
        for(const mark of ctx.marks){
          assert.ok(left<=mark.x&&mark.x<=left+width,label);
          assert.ok(mark.y>=-11&&mark.y<=1,label);
          assert.ok(mark.rx>=19&&mark.rx<=50&&mark.ry<5,label);
          assert.ok(mark.alpha>0&&mark.alpha<.71,label);
        }
        assert.equal(ctx.globalAlpha,.71);
        assert.equal(ctx.fillStyle,'initial');
        const large=ctx.marks.splice(0);
        assert.equal(VeilbreakGround.draw(ctx,sprite,cell,size/2),2);
        for(const [j,m] of ctx.marks.entries()){
          for(const k of ['x','y','rx','ry'])assert.equal(large[j][k],m[k]*2,label);
        }
      }
    }
  }
  assert.equal(counts.outfits,80);
  assert.equal(counts.twoFeet,320);
  assert.equal(ctx.gradients,1);
  counts.drawChecks=counts.defense*4;
  const receipt=JSON.parse(await readFile(resolve(import.meta.dirname,'contacts.json'),'utf8'));
  assert.deepEqual(counts,receipt);
});

test('Defensive marks do not substitute unrelated poses or costumes',()=>{
  const target=recorder();
  const sprite=fighters[0].costumes[0].sprite;
  for(const phase of phases){
    for(const path of [null,'','unknown','__proto__'])assert.equal(VeilbreakGround.draw(target,path,{phase},235),0);
    for(const h of [NaN,Infinity,-1,0])assert.equal(VeilbreakGround.draw(target,sprite,{phase},h),0);
  }
  for(const phase of ['guard-far','__proto__',null])assert.equal(VeilbreakGround.draw(target,sprite,{phase},235),0);
  assert.equal(target.gradients,0);
  assert.equal(target.marks.length,0);
});
