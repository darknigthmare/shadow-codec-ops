import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const vb='originals/veilbreak/';
const read=path=>readFileSync(new URL(path,root));
const data=JSON.parse(read('data/veilbreak-content.json'));
const looks=data.fighters.flatMap(f=>f.costumes.map(c=>[f,c]));
const paths=looks.map(([,c])=>c.sprite);
const host={};
for(const script of ['src/cqc-p74-tag-team',vb+'battle-space','src/cqc-pass8-combat-engine',
 vb+'battle-outfit-poses',vb+'battle-poses',vb+'battle-elevation',vb+'battle-mobility'])
 runInNewContext(read(script+'.js').toString('utf8'),host,{filename:script});
const {VeilbreakMobility:motion,VeilbreakJump:jump,VeilbreakSpace:space,CQCCombat048Pass8:engine}=host;
const images=new Map(), requested=[];
const digest=b=>createHash('sha256').update(b).digest('hex');
function load(path){
  requested.push(path);
  const bytes=read(path);
  assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(bytes[25],6);
  const image={path,naturalWidth:bytes.readUInt32BE(16),naturalHeight:bytes.readUInt32BE(20)};
  images.set(path,image);
  return {image};
}
const packs=await jump.load([...paths,...paths],load);
const manifest=JSON.parse(read('runtime-manifest.json'));
const files=new Map(manifest.files.map(e=>[e.path,e.sha256]));

test('Forty immutable sheets for eighty outfits, including two players in identical looks',()=>{
  const counts=data.production.generatedArtCounts;
  const pass=data.production.reconciliationElevation;
  assert.equal(pass.previousNativeImages,data.production.reconciliationCadence.currentNativeImages);
  assert.equal(pass.currentNativeImages,pass.previousNativeImages+counts.jumpSheets+counts.impulseSheets);
  assert.equal(pass.currentNativeImages,counts.total);
  assert.equal(pass.currentNativeImages,849);
  assert.equal(pass.jumpPoses+pass.impulsePoses,480);
  assert.equal(requested.length,40);
  assert.equal(images.size,40);
  assert.equal(packs.size,80);
  const seen=new Set();
  for(const [folder,report,registry,property] of [
    ['elevation','atlas',host.VeilbreakElevation,'cells'],['impulse','impulse',host.VeilbreakImpulse,'impulse']
  ]){
    const sheets=JSON.parse(readFileSync(new URL(report+'.json',import.meta.url)));
    assert.equal(sheets.length,20);
    assert.deepEqual(Object.keys(registry).sort(),[...paths].sort());
    assert.deepEqual(readdirSync(new URL(vb+'assets/'+folder+'/',root)).sort(),sheets.map(s=>s.path.split('/').pop()).sort());
    for(const sheet of sheets){
      const image=images.get(sheet.path);
      assert.deepEqual([image.naturalWidth,image.naturalHeight],sheet.size);
      assert.equal(digest(read(sheet.path)),sheet.sha256);
      assert.equal(files.get(sheet.path),sheet.sha256);
      assert.ok(!seen.has(sheet.sha256));seen.add(sheet.sha256);
      assert.equal(sheet.outfits.length,4);
      const rects=[];
      for(const [col,uid] of sheet.outfits.entries()){
        const [agent,look]=looks.find(([,c])=>c.id===uid);
        const pack=packs.get(look.sprite);
        assert.equal(pack.id,agent.id);
        const cells=pack[property];
        assert.equal(cells.length,3);
        for(const [i,c] of cells.entries()){
          assert.equal(c.image,image);
          assert.deepEqual([c.x,c.y,c.w,c.h,c.sole,c.ratio],sheet.cells[col][i]);
          assert.ok(c.x>0&&c.y>0&&c.x+c.w<image.naturalWidth&&c.y+c.h<image.naturalHeight);
          assert.ok(c.sole>0&&c.sole<c.w&&c.ratio>.44&&c.ratio<1.05);
          assert.ok(c.tuck>=0&&c.tuck<.4);
          for(const d of rects)assert.ok(c.x+c.w<=d.x||d.x+d.w<=c.x||c.y+c.h<=d.y||d.y+d.h<=c.y,uid+' / '+c.phase);
          rects.push(c);
        }
      }
    }
  }
  assert.equal(seen.size,40);
});

test('Loading errors are confined to their sheet and never borrow another outfit',async()=>{
  const [a,b,,,e]=paths;
  const unavailable=async path=>{
    if(path===packs.get(a).path)throw Error('offline');
    return {image:images.get(path)};
  };
  const subset=await jump.load(['__proto__','constructor','',a,b,e],unavailable);
  assert.deepEqual([...subset.keys()],[e]);
  const wrong=await jump.load([a],async path=>({image:path===packs.get(a).impulsePath?{naturalWidth:0}:images.get(path)}));
  assert.equal(wrong.get(a).impulse,undefined);
  assert.equal(wrong.get(a).impulsePath,null);
  for(let t=0;t<40;t++)assert.equal(jump.sequence(wrong.get(a),t).image.path,packs.get(a).path);
  assert.equal(jump.sequence(null,5),undefined);
});

const ink={drawImage(...values){this.values=values;}};
function registration(c,p){
  const {w,h,pivot}=space.shape(p);
  host.VeilbreakPoses.draw(ink,c,w,h,pivot);
  const [image,x,y,sw,sh,left,top,dw,dh]=ink.values;
  assert.equal(image,c.image);
  assert.deepEqual([x,y,sw,sh],[c.x,c.y,c.w,c.h]);
  assert.ok(Math.abs(dw/sw-dh/sh)<1e-8);
  assert.ok(Math.abs(left-pivot*w+c.sole*dh/sh)<1e-8);
  assert.ok(Math.abs(top+dh-h)<1e-8);
  assert.ok(left-pivot*w>=-112&&left-pivot*w+dw<=112,image.path+' '+c.phase+' '+(left-pivot*w)+' '+(left-pivot*w+dw));
  if(p.onGround)assert.equal(c.tuck,0);
}
function advance(s){motion.advance(s,engine.onField(s));}
function duel(f,looks){
  const veilbreakBounds=Object.fromEntries(looks.map(({bounds:[x,y,w,h],pivot},slot)=>
    [slot+':'+f.id,{x,y,w,h,pivot}]));
  return engine.create(f,f,{training:true,veilbreakBounds});
}
for(const f of data.fighters)test(f.name+' • the viewer and the game consume the exact same jumps on both sides',()=>{
  for(const [i,look] of f.costumes.entries()){
    const pair=[look,f.costumes[(i+1)%8]];
    const s=duel(f,pair),control=duel(f,pair);
    advance(s);
    for(let t=1;t<=56;t++){
      const input=()=>({...engine.empty(),jump:t===1,dash:t===43});
      for(const state of [s,control])engine.step(state,[input(),input()]);
      advance(s);
      for(const p of [s.a,s.b]){
        const path=pair[p.slot].sprite,pack=packs.get(path);
        const get=reduced=>motion.pose(p,{path},{jump:packs},reduced);
        const cell=get(false);
        assert.equal(get(true),null);
        assert.equal(get(false),cell);
        if(t<=39){
          const ref=jump.sequence(pack,t);
          assert.equal(cell?.phase,ref.phase,path+' @'+t);
          assert.equal(cell.image,ref.image);
          assert.equal(cell.mobility,t<13?'rise':t<22?'apex':t<34?'fall':'land');
          assert.ok(Math.abs((engine.FLOOR-p.y)-Math.max(0,12.6*t-.36*t*(t+1)))<1e-7);
        }else if(t>=43&&t<50){
          assert.equal(cell?.phase,t<46?'spring':'sprint');
          assert.equal(cell?.mobility,'dash');
        }else assert.equal(cell,null);
        if(cell)registration(cell,p);
        const other=p.slot?control.b:control.a;
        for(const k of ['x','y','vx','vy','life','face','onGround','cool','hit'])assert.equal(p[k],other[k]);
      }
    }
  }
});

test('Interruptions, team relay and a missing selection suppress old aerial poses',()=>{
  const [f]=data.fighters, s=duel(f,f.costumes.slice(0,2));
  advance(s);
  engine.step(s,[{...engine.empty(),jump:true},engine.empty()]);advance(s);
  const art={path:f.costumes[0].sprite};
  const get=()=>motion.pose(s.a,art,{jump:packs});
  assert.equal(get().phase,'spring');
  assert.equal(motion.pose(s.a,{path:paths[9]},{jump:packs}),null);
  for(const change of [{hit:2},{life:0},{attack:{name:'heavy'}},{blockstun:1}]){
    const keep={...s.a};Object.assign(s.a,change);assert.equal(get(),null);Object.assign(s.a,keep);
  }
  s.teams=[{pending:{}}];assert.equal(get(),null);
  delete s.teams;s.a.hit=1;advance(s);s.a.hit=0;
  assert.equal(get(),null);
});
