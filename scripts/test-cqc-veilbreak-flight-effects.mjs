import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const data=JSON.parse(read('data/veilbreak-content.json'));
const actors=[...data.fighters,...data.enemies,...data.bosses];
const host=vm.createContext({});
for(const file of ['src/cqc-p74-tag-team.js','src/cqc-pass8-combat-engine.js',
  'originals/veilbreak/flight-effects.js','originals/veilbreak/prop-states.js']){
  vm.runInContext(read(file),host,{filename:file});
}
const flight=host.VeilbreakFlight,engine=host.CQCCombat048Pass8;
const muted=[{reducedMotion:true},{noFlash:true}];
const image={image:'wake',bounds:{x:1,y:2,w:240,h:120},baseFacing:-1};
function render(draw){
  const ops=[],stack=[];
  const c={globalAlpha:.85,save(){stack.push(this.globalAlpha);},restore(){
    assert.ok(stack.length);this.globalAlpha=stack.pop();
  }};
  for(const name of ['arc','ellipse','moveTo','lineTo','fill','stroke','translate','rotate','scale',
    'beginPath','closePath','drawImage','rect','fillRect','clip','setLineDash','quadraticCurveTo']){
    c[name]=(...args)=>{
      for(const value of args)if(typeof value==='number')assert.ok(Number.isFinite(value),name);
      assert.ok(c.globalAlpha>=0&&c.globalAlpha<=1);
      ops.push([name,...args]);
    };
  }
  draw(c);
  assert.equal(stack.length,0);assert.equal(c.globalAlpha,.85);
  return ops;
}
function start(actor,move){
  const s=engine.create(actor,actors[0],{training:true,freeMeter:true,freeResource:true});
  for(let n=0;n<move.startup;n++)engine.step(s,[{...engine.empty(),slot:n?null:move.slot},engine.empty()]);
  return s;
}
test('10 original procedural tracks cover all 84 target frames without changing the PNG ledger',()=>{
  assert.equal(data.vfx.length,10);
  const frames=new Set();
  for(const row of data.vfx){
    const {id,frameCountTarget:count}=row;
    assert.equal(flight.tracks[id],count);
    assert.equal(row.frameFilePattern,null);
    const draw=(age,v)=>render(c=>flight.paint(c,id,age,21,34,v));
    assert.deepEqual(draw(-1),[]);assert.deepEqual(draw(count),[]);
    for(let i=0;i<count;i++){
      const frame=draw(i);
      assert.ok(frame.some(([op])=>op==='fill'||op==='stroke'),id);
      assert.deepEqual(draw(i),frame);
      for(const view of muted)assert.deepEqual(draw(i,view),[]);
      frames.add(JSON.stringify(frame));
    }
  }
  assert.equal(frames.size,84);
});
test('all eight real commands emit the three profiles only at live coordinates, including delayed rounds',()=>{
  let commands=0,delayed=0;
  const ids=new Set(),users=new Set(),hulls=new Set();
  for(const f of actors)for(const m of Object.values(f.combat.moves)){
    if(!flight.widths[m.asset_id])continue;
    commands++;users.add(f.id);ids.add(m.asset_id);
    const s=start(f,m),[first,...waiting]=s.projectiles;
    const before=JSON.stringify(s);
    assert.equal(first?.age,1,m.id);
    const draw=(q,v)=>render(c=>flight.body(c,q,image,v));
    const visible=draw(first);
    assert.deepEqual(visible[0],['translate',first.x,first.y]);
    // At launch the big hull can still cover the entire wake.
    const wake=draw({...first,age:3});
    assert.ok(wake.some(([op])=>op==='drawImage'),m.id);
    for(const v of muted){
      const still=draw(first,v);
      assert.equal(still.some(([op])=>op==='drawImage'),false);
      assert.ok(still.some(([op])=>op==='fill'));
      if(m.fuse){
        const quiet=render(c=>assert.equal(flight.trail(c,first,v),true));
        assert.equal(quiet.filter(([op])=>op==='arc').length,2,'timer remains visible');
        assert.equal(quiet.some(([op])=>op==='fill'),false);
      }
      hulls.add(JSON.stringify(still.slice(3)));
    }
    assert.deepEqual(draw({...first,dead:true}),[]);
    for(const q of waiting){
      delayed++;
      assert.deepEqual(draw(q),[]);
      assert.deepEqual(draw({...q,delay:0}),[],'the countdown reaches zero before actual emission');
    }
    const reversed=draw({...first,vx:-12,vy:4},{zoom:.21});
    assert.deepEqual(reversed[1],['rotate',Math.atan2(-4,12)]);
    assert.deepEqual(reversed[2],['scale',-2,2]);
    assert.equal(JSON.stringify(s),before);
  }
  assert.equal(commands,8);assert.equal(users.size,4);assert.equal(hulls.size,3);assert.ok(delayed>0);
  assert.deepEqual([...ids].sort(),Object.keys(flight.widths).sort());
  for(const row of data.projectiles.filter(row=>!ids.has(row.id))){
    assert.deepEqual(render(c=>assert.equal(flight.body(c,{age:1,def:{asset_id:row.id}},image),false)),[]);
  }
});
test('muzzle origin survives velocity, facing and camera scale, and does not repeat on deflection',()=>{
  for(const vx of [-17,17]){
    const q={age:4,x:340,y:415,vx,vy:0,def:{asset_id:'vb_proj_pdw_round',tag:'ballistic'}};
    const draw=(q,v)=>render(c=>flight.trail(c,q,v));
    const calls=draw(q,{zoom:.25});
    assert.deepEqual(calls.filter(([op])=>op==='translate'),[['translate',340,415],['translate',-34,0]]);
    for(const delayed of [{age:0},{delay:1},{dead:true},{age:5},{reflections:1}]){
      assert.ok(!draw({...q,...delayed}).some(([op])=>op==='fill'));
    }
    for(const v of muted)assert.deepEqual(draw(q,v),[]);
  }
});
test('pressure and coolant wakes end after their respective ten and twelve combat ticks',()=>{
  const counts=[];
  for(const f of actors)for(const m of Object.values(f.combat.moves)){
    if(!['vb_proj_pressure_capsule','vb_proj_coolant_canister'].includes(m.asset_id))continue;
    const q=start(f,m).projectiles[0];
    const count=m.asset_id==='vb_proj_pressure_capsule'?10:12;
    const draw=(age,v)=>render(c=>flight.trail(c,{...q,age},v));
    assert.ok(draw(count).some(([op])=>op==='fill'));
    assert.equal(draw(count+1).some(([op])=>op==='fill'),false);
    for(const v of muted)assert.deepEqual(draw(1,v),[]);
    counts.push(count);
  }
  assert.deepEqual(counts.sort(),[10,10,10,10,12,12]);
});
test('only actual heat recovery vents, on both eligible actors and never during startup',()=>{
  let actorsSeen=0;
  for(const f of actors.filter(f=>f.combat.resource.kind==='heat')){
    const m=f.combat.moves.utility,s=start(f,m);
    const renderFrame=(t,v)=>render(c=>flight.behind(c,{...s,a:{...s.a,attack:{...s.a.attack,t}}},
      'vb_stage_ceramic_kiln',v));
    assert.deepEqual(renderFrame(m.startup-1),[]);
    assert.ok(renderFrame(m.startup).length);
    assert.ok(renderFrame(m.startup+19).length);assert.deepEqual(renderFrame(m.startup+20),[]);
    for(const v of muted)assert.deepEqual(renderFrame(m.startup,v),[]);
    actorsSeen++;
  }
  assert.equal(actorsSeen,2);
});
test('salt spray remains on the background plane at three exposed waterfront sites',()=>{
  const s={phase:'fight',frame:0,a:{},b:{}};
  const exposed=data.stages.filter(stage=>render(c=>flight.behind(c,s,stage.id)).length);
  assert.deepEqual(exposed.map(x=>x.id),['vb_stage_customs_causeway','vb_stage_ferry_terminal','vb_stage_relay_bridge']);
  const draw=(frame,v)=>render(c=>flight.behind(c,{...s,frame},exposed[0].id,v));
  assert.deepEqual(draw(0,{zoom:.25}).slice(0,2),[['translate',632,296],['scale',4,4]]);
  assert.deepEqual(draw(24),[]);
  for(const v of muted)assert.deepEqual(draw(0,v),[]);
});
test('probe, reflector and relay cues attach to the live illustrated contacts and stop on time',()=>{
  for(const [id,count] of [['ground_probe',6],['reflector_lure',5],['signal_relay',9]]){
    const t={x:200,y:568,age:40,arm:40,def:{asset_id:'vb_prop_'+id}};
    const draw=(age,tail=false,v={},trap=t)=>render(c=>flight.device(c,trap,50,80,age,tail,v));
    assert.ok(draw(count-1).length);assert.deepEqual(draw(count),[]);
    assert.deepEqual(draw(0,false,{}, {...t,age:39}),[]);
    for(const v of muted)assert.deepEqual(draw(0,false,v),[]);
    if(id==='signal_relay'){
      assert.deepEqual(draw(60),draw(0));
      assert.ok(draw(7,true).length);assert.deepEqual(draw(8,true),[]);
      const s={frame:40,round:1,traps:[t],fx:[]};
      host.VeilbreakProps.advance(s);
      s.traps=[];s.frame++;host.VeilbreakProps.advance(s);
      const images=new Map([[t.def.asset_id,image]]);
      const marks=render(c=>host.VeilbreakProps.drawTraps(c,s,images,{}));
      assert.ok(marks.some(([op,x])=>op==='translate'&&Math.abs(x-(200+.26*51))<.001));
    }else assert.deepEqual(draw(0,true),[]);
  }
});
test('contacts stay on the original plate through recoil, with a six-effect budget and no combat writes',()=>{
  host.VeilbreakSpace={shape:()=>({radius:84})};
  const hit={x:601,y:425,kind:'hit',tag:'ballistic',t:40,max:40};
  const s={fx:[hit],a:{x:338},b:{x:601,f:{visual:{kind:'machine'}}}};
  const draw=(s,v)=>render(c=>flight.impacts(c,s,v));
  const before=JSON.stringify(s),initial=draw(s);
  assert.equal(JSON.stringify(s),before);
  assert.deepEqual(initial[0],['translate',517,425]);
  s.b.x+=8;assert.deepEqual(draw(s),initial);
  for(const v of muted)assert.deepEqual(draw(s,v),[]);
  const many={...s,fx:Array.from({length:42},()=>({...hit}))};
  assert.equal(draw(many).filter(([op])=>op==='translate').length,6);
  for(const [tag,limit] of [['electric',6],['blade',8]]){
    const at=i=>draw({...s,fx:[{...hit,kind:'guard',tag,t:40-i}]});
    assert.ok(at(limit-1).length);assert.deepEqual(at(limit),[]);
  }
});
