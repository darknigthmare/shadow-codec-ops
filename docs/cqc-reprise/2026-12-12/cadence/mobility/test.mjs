import test from 'node:test';
import assert from 'node:assert/strict';
import {open,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const base=resolve(import.meta.dirname,'../../../../../public/cqc');
const scripts=['../../src/cqc-p74-tag-team','battle-space','../../src/cqc-pass8-combat-engine',
  'battle-outfit-poses','battle-poses','battle-walk','battle-defense','battle-low','battle-ground','battle-mobility'];
for(const name of scripts)await import(resolve(base,'originals/veilbreak',name+'.js'));
const {fighters}=JSON.parse(await readFile(resolve(base,'data/veilbreak-content.json'),'utf8'));
const engine=globalThis.CQCCombat048Pass8,motion=globalThis.VeilbreakMobility;
const files={poses:VeilbreakPoses,walk:VeilbreakWalk,defense:VeilbreakDefense,low:VeilbreakLow};

async function size(path){
  const file=await open(resolve(base,path));
  try{
    const b=Buffer.alloc(24);
    await file.read(b,0,24,0);
    assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
    return {image:{path,naturalWidth:b.readUInt32BE(16),naturalHeight:b.readUInt32BE(20)}};
  }finally{await file.close();}
}

async function sheets(looks){
  const outfits=looks.map(o=>o.sprite),packs={};
  for(const [name,system] of Object.entries(files)){
    packs[name]=await system.load(outfits,size);
    assert.equal(packs[name].size,outfits.length);
  }
  return packs;
}
function duel(f,looks){
  const veilbreakBounds=Object.fromEntries(looks.map(({bounds:[x,y,w,h],pivot},slot)=>
    [slot+':'+f.id,{x,y,w,h,pivot}]));
  return engine.create(f,f,{training:true,veilbreakBounds});
}
const observe=state=>{
  const present=engine.onField(state);
  VeilbreakWalk.advance(state,present);
  motion.advance(state,present);
};
const ink={save(){},restore(){},translate(){},scale(){},fillRect(){},
  createRadialGradient(){return {addColorStop(){}}},drawImage(...values){this.values=values;}};
function registration(cell,p,sprite){
  const {w,h,pivot}=VeilbreakSpace.shape(p);
  VeilbreakPoses.draw(ink,cell,w,h,pivot);
  const [image,x,y,sw,sh,left,top,dw,dh]=ink.values;
  assert.ok(x>=0&&y>=0&&x+sw<=image.naturalWidth&&y+sh<=image.naturalHeight);
  assert.ok(Math.abs(dw/sw-dh/sh)<1e-8);
  assert.ok(Math.abs(left-pivot*w+cell.sole*dh/sh-cell.offset*h)<1e-8);
  // Fighter centres can approach within 112 units of either arena wall.
  assert.ok(left-pivot*w>=-112&&left-pivot*w+dw<=112,sprite+" "+cell.phase);
  assert.ok(Math.abs(top+dh-h)<1e-8);
  assert.ok(cell.tuck>=0&&cell.tuck<.4);
  if(p.onGround){
    assert.equal(cell.tuck,0);
    assert.ok(VeilbreakGround.draw(ink,sprite,cell,h)>0);
  }else assert.ok(cell.ratio+cell.tuck>=.94&&cell.ratio+cell.tuck<1.03);
  for(const k of ['contact','slot','low','defense'])assert.equal(k in cell,false);
  assert.ok(!cell.phase.includes('active'));
}

test('80 native outfits on both sides, actual jump physics, ground registration and dash',async()=>{
  let actors=0;
  for(const f of fighters){
    const packs=await sheets(f.costumes);
    for(const [i,outfit] of f.costumes.entries()){
      const looks=[outfit,f.costumes[(i+1)%f.costumes.length]];
      const state=duel(f,looks),control=duel(f,looks);
      const seen=[[],[]],distinct=[new Set(),new Set()];
      observe(state);
      for(let tick=0;tick<58;tick++){
        const pad=()=>({...engine.empty(),jump:tick===0,dash:tick===42});
        for(const s of [control,state])engine.step(s,[pad(),pad()]);
        observe(state);observe(state);
        for(const p of [state.a,state.b]){
          const {sprite}=looks[p.slot],art={path:sprite};
          const c=motion.pose(p,art,packs);
          assert.equal(motion.pose(p,art,packs,true),null);
          assert.equal(c,motion.pose(p,art,packs));
          const turns=seen[p.slot],phase=c?.mobility??null;
          if(turns.at(-1)!==phase)turns.push(phase);
          if(!c)continue;
          registration(c,p,sprite);
          assert.equal(VeilbreakWalk.motion(p),null);
          const origin=Object.values(packs).find(pack=>{
            const sheet=pack.get(sprite);
            return (sheet.low||sheet).cells.some(source=>source.image===c.image&&source.phase===c.phase);
          });
          assert.ok(origin);
          distinct[p.slot].add(c.mobility+' '+c.phase);
        }
      }
      for(const [side,phases] of seen.entries()){
        assert.deepEqual(phases,['rise','apex','fall','land',null,'dash',null]);
        assert.equal(distinct[side].size,10);
        actors++;
      }
      // Includes all physical coordinates, cooldowns, contact state, RNG and events.
      assert.deepEqual(state,control);
    }
  }
  assert.equal(actors,160);
});

test('Priority, interruptions, stale ticks and wrong textures',async()=>{
  const [f]=fighters,looks=f.costumes.slice(0,2),packs=await sheets(looks);
  const art={path:looks[0].sprite};
  function launch(input={jump:true}){
    const s=duel(f,looks);observe(s);
    engine.step(s,[{...engine.empty(),...input},engine.empty()]);observe(s);
    return s;
  }
  const s=launch();
  assert.equal(motion.pose(s.a,art,packs).mobility,'rise');
  assert.equal(motion.pose(s.a,{path:'another.png'},packs),null);
  assert.equal(motion.pose(s.a,art,{}),null);
  const wrong=new Map([[art.path,{...packs.walk.get(art.path),id:fighters[1].id}]]);
  assert.equal(motion.pose(s.a,art,{walk:wrong}),null);
  for(const change of [{hit:1},{blockstun:1},{block:true},{crouch:true},{attack:{name:'heavy'}},
    {life:0},{f:{...f,playable:false}},{f:{...f,visual:{kind:'machine'}}}]){
    const t=launch();
    Object.assign(t.a,change);
    assert.equal(motion.pose(t.a,art,packs),null);
    observe(t);
    Object.assign(t.a,s.a);
    assert.equal(motion.pose(t.a,art,packs),null);
  }
  for(const change of [{phase:'intro'},{phase:'roundEnd'},{finished:true},{round:2},{frame:3}]){
    const t=launch();
    Object.assign(t,change);
    assert.equal(motion.pose(t.a,art,packs),null);
    observe(t);
    assert.equal(motion.pose(t.a,art,packs),null);
  }
  s.teams=[{assist:{actor:s.a}}];
  assert.equal(motion.pose(s.a,art,packs),null);
});

test('No ghost motion from knockback, walls, cooldowns, a reversal or an interrupted dash',async()=>{
  const [f]=fighters,looks=f.costumes.slice(0,2),packs=await sheets(looks);
  const art={path:looks[0].sprite};
  const s=duel(f,looks),p=s.a;
  observe(s);
  function tick(change,event){
    s.frame++;
    Object.assign(p,change);
    if(event)s.events.push({frame:s.frame,actor:p.slot,type:event});
    observe(s);
    return motion.pose(p,art,packs)?.mobility??null;
  }
  assert.equal(tick({onGround:false,vy:-10}),null);
  assert.equal(tick({onGround:true,vy:0,cool:12,vx:8,x:p.x+8}),null);
  assert.equal(tick({},'dash'),null); // stuck at a wall
  assert.equal(tick({x:p.x+8},'dash'),'dash');
  assert.equal(tick({x:p.x+6,face:-1}),null);
  assert.equal(tick({x:p.x+4,face:1}),null);
  assert.equal(tick({x:p.x+8},'dash'),'dash');
  assert.equal(tick({x:p.x+8,attack:{name:'light'}}),null);
  assert.equal(tick({x:p.x+6,attack:null}),null);
});

test('Directional touchdown hands off to walking on the next tick',async()=>{
  const [f]=fighters,looks=f.costumes.slice(0,2),packs=await sheets(looks);
  const s=duel(f,looks),art={path:looks[0].sprite};
  observe(s);
  for(let i=0;i<42;i++){
    engine.step(s,[{...engine.empty(),jump:i===0,right:true},engine.empty()]);observe(s);
    if(!s.a.onGround)continue;
    assert.equal(motion.pose(s.a,art,packs).mobility,'land');
    engine.step(s,[{...engine.empty(),right:true},engine.empty()]);observe(s);
    assert.equal(motion.pose(s.a,art,packs),null);
    assert.ok(VeilbreakWalk.frame(packs.walk,s.a,art));
    return;
  }
  assert.fail('No touchdown');
});
