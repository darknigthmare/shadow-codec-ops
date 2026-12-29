import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const root=new URL('../public/cqc/src/',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const env=vm.createContext({});
const load=file=>vm.runInContext(read(file),env,{filename:file});
load('cqc-cadence.js');
load('cqc-cadence-reperes.js');
load('cqc-transfert.js');
const {prepare}=env.CQC_TRANSFERT;
const data=read('cqc-transfert-reperes.js');
let rows;
vm.runInNewContext(data,{CQC_TRANSFERT:{register:r=>{rows=r;}}});
load('cqc-transfert-reperes.js');

const at=([c,s,x,y],a,b)=>[x+c*a-s*b,y+s*a+c*b];
const error=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function transforms(legs){
  const stack=[],samples=[];
  let m=[1,0,0,0];
  const ctx={
    save(){stack.push(m);},restore(){m=stack.pop();},
    translate(x,y){m=[m[0],m[1],...at(m,x,y)];},
    rotate(a){m=[Math.cos(a),Math.sin(a),m[2],m[3]];},
    beginPath(){},closePath(){},clip(){},rect(){},
    moveTo(x,y){assert.ok(Number.isFinite(x+y));},
    lineTo(x,y){assert.ok(Number.isFinite(x+y));}
  };
  legs.paint(ctx,()=>samples.push(m));
  assert.equal(stack.length,0);
  assert.equal(samples.length,6);
  return samples;
}
function cell(sha,row){
  const frame={sha256:sha,rect:row.slice(0,4)};
  return {frame,model:env.CQC_CADENCE.lookup(frame)};
}

test('Both thighs meet the pelvis and shins at every load extreme, on either side',()=>{
  let cells=0;
  const sides=new Set(),keys=new Set();
  for(const [sha,...entries] of rows){
    for(const entry of entries){
      const {frame,model}=cell(sha,entry);
      const key=sha+':'+frame.rect.join(',');
      assert.ok(model&&!keys.has(key),key);
      keys.add(key);
      assert.ok([16,18,20,22].includes(entry.length),key);
      if(entry.length%4===2)assert.ok(entry.slice(-2).every(s=>Math.abs(s)<=7),key);
      const [level,,,ay]=entry.slice(4),hy=Math.abs(level)-6;
      assert.equal(model.sign,Math.sign(level));sides.add(model.sign);
      let flex=0;
      for(const [tilt,fall]of [[-7,4.5],[7,4.5],[-7,0],[7,0]]){
        const g=prepare(frame,model,{tilt},tilt*Math.PI/180,fall,{animationActive:true});
        assert.ok(g&&g.y>=0&&g.x*tilt>0,key);
        const m=transforms(g);
        for(let i=0;i<2;i++){
          const [hx,kx,ky,ax]=entry.slice(8+4*i);
          const thigh=m[1+2*i],shin=m[2+2*i];
          const hip=at(thigh,hx,hy),knee=at(thigh,kx,ky),ankle=at(shin,ax,ay);
          assert.ok(error(hip,at(m[0],hx,hy))<1e-8,key);
          assert.ok(error(knee,at(shin,kx,ky))<1e-8,key);
          assert.ok(error(ankle,[ax,ay])<1e-8,key);
          assert.ok(Math.abs(error(hip,knee)-Math.hypot(kx-hx,ky-hy))<1e-8,key);
          assert.ok(Math.abs(error(ankle,knee)-Math.hypot(kx-ax,ky-ay))<1e-8,key);
          const rest=(ax-hx)*(ky-hy)-(ay-hy)*(kx-hx);
          const live=(ax-hip[0])*(knee[1]-hip[1])-(ay-hip[1])*(knee[0]-hip[0]);
          assert.ok(rest*live>0&&error(knee,[kx,ky])<=6.00001,key);
          assert.equal(error(at(m[5],ax,198),[ax,198]),0,key);
          flex=Math.max(flex,error(knee,[kx,ky]));
        }
      }
      assert.ok(flex>1,key);
      cells++;
    }
  }
  assert.equal(sides.size,2);
  assert.ok(cells>0);
});

test('Fresh frames are deterministic and never replace a missing or ineligible plant',()=>{
  const [sha,row]=rows[0],{frame,model}=cell(sha,row);
  const draw=(f=frame,m=model,p={})=>prepare(f,m,{tilt:4},.07,2,p);
  assert.deepEqual(transforms(draw()),transforms(draw({...frame})));
  assert.equal(draw({...frame,sha256:sha+'0'}),undefined);
  assert.equal(draw({sha256:sha}),undefined);
  assert.equal(draw({...frame,rect:[0,0,0,0]}),undefined);
  assert.equal(draw(frame,{...model,sign:-model.sign}),undefined);
  assert.equal(draw(frame,{...model,kind:'wheel'}),undefined);
  assert.equal(draw(frame,{...model,body:[100,100,30,[[],90,86]]}),undefined);
  for(const key of ['jump','evade','dodge','ko','getup','reducedMotion']){
    assert.equal(draw(frame,model,{[key]:true}),undefined);
  }
  assert.equal(draw(frame,model,{motion:false}),undefined);
  assert.equal(prepare(frame,model,{tilt:0},0,0),undefined);
  assert.equal(prepare(frame,model,{tilt:1},NaN,2),undefined);
});

test('The cadence driver shares the transfer in all three phases and keeps launch frames intact',()=>{
  const [sha,row]=rows[0];
  const frame={...cell(sha,row).frame,pivot:[.5,1]};
  const entry={uid:'unit'};
  const move={kind:'melee',tag:'strike',startup:18,active:7,recovery:28};
  const base={moveSlot:'heavy',animationActive:true,versusMove:move,phaseProgress:.5};
  function render(pose,selected={frame}){
    let depth=0;
    const calls=[];
    const c={
      save(){depth++;},restore(){depth--;},scale(){},beginPath(){},closePath(){},
      rect(){},clip(){},moveTo(){},lineTo(){},
      translate(x,y){calls.push([x,y]);},rotate(a){calls.push(a);},drawImage(){calls.push('draw');}
    };
    const drawn=env.CQC_CADENCE.draw(c,entry,selected,{},1,pose);
    assert.equal(depth,0);
    assert.equal(drawn,!!calls.length);
    return calls;
  }
  for(const attackPhase of ['startup','active','recovery']){
    const pose={...base,attackPhase};
    const calls=render(pose);
    assert.ok(calls.filter(v=>v==='draw').length>=7);
    assert.deepEqual(render(pose,{frame:{...frame}}),calls);
  }
  const impact={...base,attackPhase:'active'};
  assert.deepEqual(render({...impact,phaseProgress:0}),[]);
  assert.deepEqual(render({...impact,reducedMotion:true}),[]);
  assert.deepEqual(render({...impact,versusMove:{...move,kind:'projectile'}}),[]);
  assert.deepEqual(render(impact,{frame,presentation:'unit-delayed-burst-source-frame'}),[]);
  const controller=env.CQC_TRANSFERT;
  try{
    env.CQC_TRANSFERT=undefined;
    const calls=render(impact);
    assert.ok(calls.length&&calls.filter(v=>v==='draw').length<7);
  }finally{env.CQC_TRANSFERT=controller;}
});

test('Holds share the exact same hip position and a strike transfers weight before contact',()=>{
  const [sha,row]=rows[0],{frame,model}=cell(sha,row);
  const move={kind:'melee',tag:'strike',startup:18,active:7,recovery:28};
  const hips=new Map();
  for(let t=0;t<move.startup;t++){
    const pose={animationActive:true,moveSlot:'heavy',versusMove:move,
      attackPhase:'startup',phaseProgress:t/move.startup};
    const v=env.CQC_CADENCE.score('unit',pose,{frame});
    const {x,y}=prepare(frame,model,v,v.tilt*Math.PI/180,v.drop,pose);
    const {i}=env.CQC_CADENCE.timing(pose);
    if(hips.has(i))assert.deepEqual([x,y],hips.get(i));
    hips.set(i,[x,y]);
  }
  assert.ok(hips.size>2);
  assert.ok(hips.get(0)[0]<0);
  assert.ok(hips.get(hips.size-1)[0]>0);
});

test('The belt joins the moving torso while either camera sees the original stance',()=>{
  const point=([a,b,c,d,x,y],u,v)=>[x+a*u+c*v,y+b*u+d*v];
  const checked=new Set();
  for(const [sha,...entries] of rows){
    for(const row of entries){
      const shape=Math.sign(row[4])*row.length;
      if(checked.has(shape))continue;
      checked.add(shape);
      const {frame,model}=cell(sha,row);
      frame.pivot=[.41,.97];
      const [,,w,h]=frame.rect,[px,py]=frame.pivot;
      const [bx,by]=model.body;
      const sourceX=x=>100+model.sign*(x-100);
      for(const face of [-1,1])for(const f of [.71,1.33]){
        const stack=[],maps=[];
        let m=[face,0,0,1,410.25,417.5];
        const ctx={
          save(){stack.push(m);},restore(){m=stack.pop();},
          translate(x,y){m=[...m.slice(0,4),...point(m,x,y)];},
          scale(s,t){const [a,b,c,d,x,y]=m;m=[a*s,b*s,c*t,d*t,x,y];},
          rotate(angle){
            const [a,b,c,d,x,y]=m,u=Math.cos(angle),v=Math.sin(angle);
            m=[a*u+c*v,b*u+d*v,c*u-a*v,d*u-b*v,x,y];
          },
          beginPath(){},rect(){},clip(){},moveTo(){},lineTo(){},closePath(){},stroke(){},quadraticCurveTo(){},
          drawImage(){maps.push(m);}
        };
        const v={tilt:-4.8,arm:4.5,nod:1.75,drop:3.5};
        assert.ok(env.CQC_CADENCE.paint(ctx,frame,{},f,model,v));
        assert.equal(stack.length,0);
        const belt=t=>point(maps[t],sourceX(bx),by);
        assert.ok(error(belt(0),belt(6))<1e-8);
        for(const x of [row[11],row[15]]){
          const expected=point(m,((.5-px)*w+(sourceX(x)-100)*h/200)*f,(.99-py)*h*f);
          assert.ok(error(point(maps[5],sourceX(x),198),expected)<1e-8);
        }
      }
    }
  }
  assert.ok([...checked].some(v=>v>0)&&[...checked].some(v=>v<0));
});

test('A guarded stance holds its load, releases it in the air and reacts to a hit',()=>{
  const [sha,row]=rows[0],{frame,model}=cell(sha,row);
  const hold={guard:true,nativeSpriteMotion:{},frame:4};
  function press(pose){
    const v=env.CQC_CADENCE.score('unit',pose,{frame});
    if(!v)return;
    const g=prepare(frame,model,v,v.tilt*Math.PI/180,v.drop,pose);
    if(g)return [g.x,g.y];
  }
  const load=press(hold);
  assert.ok(load&&load[1]>0);
  assert.deepEqual(press({...hold,frame:7}),load);
  assert.notDeepEqual(press({...hold,frame:8}),load);
  assert.equal(press({...hold,jump:true}),undefined);
  assert.equal(press({...hold,walk:true}),undefined);
  assert.equal(press({...hold,reducedMotion:true}),undefined);
  assert.equal(press({...hold,nativeSpriteMotion:null}),undefined);
  assert.equal(press({hit:true,hitTime:0}),undefined);
  assert.ok(press({hit:true,hitTime:4/60})[0]<0);
});
