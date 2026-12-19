import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const vb='originals/veilbreak/';
const read=f=>readFileSync(new URL(f,root));
const src=JSON.parse(read('data/veilbreak-content.json'));
const files=JSON.parse(readFileSync(new URL('atlas.json',import.meta.url)));
const brief=src.production.reconciliationCadence;
const signs=src.production.generatedArtCounts;
const lib={};
for(const module of ['battle-signs','battle-cadence','battle-defense','battle-walk','battle-outfit-poses','battle-poses']){
  runInNewContext(read(vb+module+'.js').toString('utf8'),lib);
}
const {VeilbreakCadence:api,VeilbreakSigns:atlas}=lib;
const looks=src.fighters.flatMap(f=>f.costumes.map(c=>[f,c.sprite]));
const paths=looks.map(([,p])=>p);
const dimensions=new Map();
async function load(path){
  if(!dimensions.has(path)){
    const png=read(path);
    dimensions.set(path,{image:{path,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)}});
  }
  return dimensions.get(path);
}
const packs={};
for(const [id,module] of [['defense','Defense'],['poses','Poses'],['walk','Walk'],['signs','Cadence']]){
  packs[id]=await lib['Veilbreak'+module].load(paths,load);
}
const actor=(f,slot)=>({f,slot,x:slot?930:350,y:568,vx:0,face:slot?-1:1,life:10000,wins:0,onGround:true,buffs:{}});
const init=(f=src.fighters[0])=>({a:actor(f,0),b:actor(f,1),round:1,phase:'fight',frame:1,phaseT:0});
const inputs=(i={},j={})=>[i,j];

test('20 native sheets and 240 labelled poses match the eight exact costumes of each agent',()=>{
  assert.equal(brief.previousNativeImages,src.production.reconciliationRiptide.currentNativeImages);
  assert.equal(brief.currentNativeImages+signs.jumpSheets+signs.impulseSheets,signs.total);
  assert.equal(brief.currentNativeImages,brief.previousNativeImages+20);
  assert.equal(signs.attitudeSheets,files.length);
  assert.equal(files.length,20);
  assert.equal(brief.outfits,packs.signs.size);
  assert.equal(brief.attitudePoses,240);
  assert.deepEqual(Object.keys(atlas).sort(),[...paths].sort());
  assert.deepEqual(readdirSync(new URL(vb+'assets/cadence/',root)).sort(),files.map(f=>f.path.split('/').pop()).sort());
  assert.equal(new Set(files.map(x=>x.sha256)).size,20);
  for(const entry of files){
    const bytes=read(entry.path);
    assert.equal(bytes[25],6);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],entry.size);
    const cells=entry.cells.flat();
    assert.equal(cells.length,12);
    for(const [col,look] of entry.outfits.entries()){
      const [f,path]=looks.find(([a,s])=>a.costumes.some(c=>c.id===look&&s===c.sprite));
      const pack=packs.signs.get(path);
      assert.equal(pack.id,f.id);
      assert.equal(pack.path,entry.path);
      for(const [i,cell] of pack.cells.entries()){
        const {x,y,w,h,sole,ratio}=cell;
        assert.equal(cell.phase,['taunt','victory','defeat'][i]);
        assert.deepEqual([x,y,w,h,sole,ratio],entry.cells[col][i]);
        assert.ok(x>0&&y>0&&x+w<entry.size[0]&&y+h<entry.size[1]);
        assert.ok(sole>0&&sole<w&&ratio>=.54&&ratio<=1);
      }
    }
  }
});

test('Interrupted loads and unexpected dimensions never substitute another outfit',async()=>{
  const results=await api.load([paths[0],paths[1],paths[4],paths[8],'__proto__'],async path=>{
    if(path===atlas[paths[0]][1])throw Error('offline');
    if(path===atlas[paths[4]][1])return {image:{naturalWidth:1,naturalHeight:1}};
    return load(path);
  });
  assert.deepEqual([...results.keys()],[paths[8]]);
});

test('Opening steps finish at the spawn point before play. Both sides use their own mapped art',()=>{
  for(const [f,path] of looks){
    const s=init(f),c=api.create({});
    for(const p of [s.a,s.b]){
      const positions=[];
      s.phase='intro';
      for(let t=100;t>0;t--){
        s.phaseT=t;
        const a=c.pose(s,p,{path},packs,false);
        assert.equal(a.action,'intro');
        assert.equal(a.image.path.includes('/'+f.id),true);
        positions.push(a.dx*p.face);
        if(t<=45)assert.equal(a.dx,0);
        const still=c.pose(s,p,{path},packs,true);
        assert.equal(still.phase,'guard');assert.equal(still.dx,0);
      }
      assert.equal(positions[0],-116);
      assert.ok(positions.every((v,n)=>n===0||v>=positions[n-1]));
      s.phase='fight';
      assert.equal(c.pose(s,p,{path},packs,false),null);
    }
  }
});

test('Each fighter has an interruptible challenge on both sides, with no simulation changes',()=>{
  const timelines=new Set();
  for(const [f,path] of looks){
    const s=init(f),played=[],c=api.create({cue:(k,p)=>played.push([k,p.slot])});
    const before=JSON.stringify([s.a,s.b]);
    const timeline=[];
    for(let n=0;n<75;n++){
      s.frame++;
      c.advance(s,inputs({taunt:n===0},{taunt:n===0}));
      for(const p of [s.a,s.b]){
        const v=c.pose(s,p,{path},packs,false);
        if(!v)continue;
        assert.equal(v.action,'taunt');
        if(p.slot===0)timeline.push(v.phase);
        if(v.phase==='taunt')assert.equal(v.image.path,packs.signs.get(path).path);
        assert.equal(c.pose(s,p,{path},packs,true).phase,'taunt');
      }
    }
    assert.ok(timeline.includes('taunt'));
    assert.equal(c.event(s),null);
    assert.deepEqual(played,[['taunt',0],['taunt',1]]);
    assert.equal(before,JSON.stringify([s.a,s.b]));
    timelines.add(timeline.join(','));
  }
  assert.equal(timelines.size,10);
});

test('Guard, movement, attack, hitstun and team swap stop the gesture without restarting it',()=>{
  for(const stop of ['left','jump','guard','dash','slot','teamAction','hit','swap']){
    const s=init(),c=api.create({});
    c.advance(s,inputs({taunt:true}));
    assert.equal(c.event(s).kind,'taunt');
    s.frame++;
    if(stop==='hit')s.a.hit=7;
    if(stop==='swap')s.a=actor(src.fighters[1],0);
    c.advance(s,inputs({[stop]:true}));
    assert.equal(c.event(s),null);
    s.a.hit=0;s.frame++;
    c.advance(s,inputs({taunt:true}));
    assert.equal(c.event(s),null);
    c.reset();c.advance(s,inputs({taunt:true}));
    assert.equal(c.event(s).kind,'taunt');
  }
});

test('Round win and defeat, tied round, decisive outro and tied match render independently of art direction',()=>{
  for(const [f,path] of looks)for(const reduced of [true,false]){
    const s=init(f),c=api.create({}),art={path};
    s.phase='roundEnd';s.roundWinner=1;s.a.life=0;
    for(const [final,t,kind] of [[false,28,'win'],[true,47,'win'],[true,31,'outro']]){
      s.matchDecided=final;s.phaseT=t;
      const event=c.event(s);
      assert.equal(event.kind,kind);assert.equal(event.winner,1);
      const lost=c.pose(s,s.a,art,packs,reduced),won=c.pose(s,s.b,art,packs,reduced);
      assert.equal(lost.action,'defeat');assert.equal(lost.phase,'defeat');
      assert.equal(won.phase,'victory');assert.equal(lost.settle,1);
      assert.equal(won.image.path,lost.image.path);
    }
    s.roundWinner=-1;
    assert.equal(c.event(s).kind,'draw');
    for(const p of [s.a,s.b])assert.equal(c.pose(s,p,art,packs,reduced).action,'draw');
    s.b.wins=1;assert.equal(c.event(s).kind,'outro');assert.equal(c.event(s).winner,1);
  }
});
