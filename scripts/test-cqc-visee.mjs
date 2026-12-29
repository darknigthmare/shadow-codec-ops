import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');

function example(tag='rail',face=1){
  const area={left:-100,right:1400};
  const calls=[];
  const game=createContext({
    CQC_PASS19_VERSUS_SPATIAL:{
      arena:()=>area,ratio:()=>1.25,
      clampActor:(s,p,x)=>Math.min(area.right,Math.max(area.left,x)),
      projectilePoint(p,m,b,{frame}){
        calls.push([p.attack.t,frame,b.h]);
        return {x:p.x+p.face*36,y:p.y-148};
      }
    },
    CQC_PASS19_NATIVE_AIM:{solve:(p,m)=>({valid:true,velocity:{vx:p.face*m.speed,vy:-2}})}
  });
  runInContext(read('src/cqc-visee.js'),game);
  const blade=tag==='blade';
  const m={kind:blade?'melee':'projectile',tag,telegraph:true,startup:30,active:5,
    travel:blade?7:0,speed:14,life:80,homing:tag==='rocket' ? .05 : 0};
  const p={x:550,y:568,face,life:250,f:{uid:'test'},attack:{t:3,def:m}};
  const s={frame:40};
  const e={box(){return {h:250}},hitbox(p){return {x:p.face>0?p.x:p.x-126,y:p.y-170,w:126,h:120}}};
  return {game,v:game.CQC_VISEE,e,s,p,m,calls,area};
}
function draw(row,opts={}){
  const {s,p,e,v}=row,ops=[],stack=[];
  const view={zoom:1,toX:x=>x+21,toY:y=>y-10,...opts};
  const ctx=new Proxy({globalAlpha:.9},{
    get(c,k){
      if(k in c)return c[k];
      return (...args)=>{
        if(k==='save')stack.push({...c});
        if(k==='restore'){assert.ok(stack.length);Object.assign(c,stack.pop())}
        for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));
        ops.push([k,...args.flat()]);
      };
    },
    set(c,k,val){ops.push([k,val]);c[k]=val;return true}
  });
  const result=v.draw(ctx,s,p,e,view,'#835');
  assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,.9);
  return {ops,result};
}
test('Fire points are sampled on the active pose and keep the live attack unchanged',()=>{
  for(const face of [-1,1]){
    const x=example('precision',face),{v,p,m,s,e,calls,area}=x;
    const before=JSON.stringify([p,s]);
    const line=v.path(s,p,e);
    assert.deepEqual(calls,[[30,67,200]]);
    assert.equal(line.start,550+face*36);assert.equal(line.y,420);
    assert.equal(line.slope,-2/(face*14));
    assert.equal(line.end,face>0?area.right+35:area.left-35);
    const {ops,result}=draw(x);
    assert.equal(result,true);
    assert.deepEqual(ops.find(o=>o[0]==='translate'),['translate',line.start+21,410]);
    assert.ok(Math.abs(ops.find(o=>o[0]==='rotate')[1]-Math.atan2(-2,face*14))<1e-10);
    assert.equal(before,JSON.stringify([p,s]));
    for(;p.attack.t<m.startup;p.attack.t++,s.frame++)assert.equal(v.path(s,p,e),line);
    assert.equal(calls.length,1);assert.deepEqual(draw(x),{ops:[],result:false});
  }
});
test('One scope follows the shooter but never reacquires the opponent, including on rewind',()=>{
  const {v,p,s,e,calls}=example();
  const origin=v.path(s,p,e);
  s.b={x:1210,y:300};
  assert.equal(v.path(s,p,e),origin);
  p.x+=7;assert.equal(v.path(s,p,e).start,origin.start+7);
  p.face=-1;assert.equal(v.path(s,p,e).start,origin.start-65);
  p.attack.pass19BodyAimTarget={x:886,y:154};v.path(s,p,e);
  p.f.costume='second';v.path(s,p,e);
  s.frame-=8;v.path(s,p,e);
  assert.equal(calls.length,6);assert.equal(calls.at(-1)[1],59);
});
test('Startup, interruption, defeat and missing attacks cannot leave stale indicators',()=>{
  for(const set of [p=>p.hit=2,p=>p.life=0,p=>p.attack=null,p=>p.attack.activated=true,
    p=>p.attack.t=-1,p=>p.attack.def.telegraph=false,p=>p.attack.def.kind='utility']){
    const x=example();assert.ok(draw(x).result);set(x.p);
    assert.deepEqual(draw(x),{ops:[],result:false});
  }
  const x=example();
  x.p.x=x.area.right;assert.equal(draw(x).result,false);
});
test('Swing warning projects first and last active reach, clamped to the stage',()=>{
  for(const side of [1,-1]){
    const {s,p,e,v,area}=example('blade',side);
    const before=JSON.stringify(p),q=v.path(s,p,e);
    assert.equal(q.start,p.x);assert.equal(q.end,p.x+side*(35+126));
    assert.equal(q.first,p.x+side*(7+126));assert.equal(q.y,458);
    assert.equal(JSON.stringify(p),before);
    const x=side>0?area.right:area.left;
    p.x=x-side*10;
    assert.equal(v.path(s,p,e).end,x+side*126);
  }
});
test('A homing rocket only shows its initial bearing and horizon, never an impact point',()=>{
  const {v,p,e,s,m}=example('rocket');
  const q=v.path(s,p,e);assert.equal(q.end-q.start,22*14);
  p.attack={t:0,def:{...m,life:3}};
  const short=v.path(s,p,e);assert.equal(short.end-short.start,3*14);
  const result=draw({v,p,e,s});assert.ok(result.result);
  assert.equal(result.ops.filter(o=>o[0]==='translate').length,1);
});
test('Seven warning signs remain distinguishable without flashes or motion',()=>{
  const shapes=new Set();
  for(const tag of ['rail','precision','laser','ballistic','electric','rocket','blade']){
    const x=example(tag),normal=draw(x),calm=draw(x,{reducedMotion:true});
    const {m,p,s,v}=x,lock=v.verrou(m.startup);
    assert.equal(lock,24);
    s.frame+=lock-p.attack.t;p.attack.t=lock;
    assert.notDeepEqual(draw(x),normal);
    assert.deepEqual(draw(x,{reducedMotion:true}),calm);
    assert.equal(draw(x,{noFlash:true}).ops.find(o=>o[0]==='globalAlpha')[1],.9*.8);
    shapes.add(JSON.stringify(calm.ops));
  }
  assert.equal(shapes.size,7);
});
test('The independent Hammerhead prediction keeps the private target on the attack copy',()=>{
  const x=example('ballistic'),{game,p,m}=x;
  runInContext(read('src/cqc-pass28-hammerhead-actions.js'),game);
  const h=game.CQC_PASS28_HAMMERHEAD_ACTIONS;
  assert.equal(h.installAim(),true);
  const aim=game.CQC_PASS19_NATIVE_AIM;
  assert.equal(aim.releaseActor(p,m),null);
  p.f.uid=h.audit.uid;m.aimAtBody=true;m.slot='special';m.id=p.f.uid+'::special';
  // This minimal rig gives a fixed axis. The first target is retained
  // privately, even if prepare is called again with a different box.
  const part={pin:{source:{file:'panel',sha256:'sample'}},nativeXY:[8,2]};
  Object.assign(game,{
    CQC_PASS18_MACHINES:{physical:()=>h.audit.uid,ready:()=>true,bounds:()=>({left:0,top:0,height:120,width:150})},
    CQC_MACHINE_PARTS:{normalizeCatalog:()=>new Map([[h.audit.uid,{}]])},
    CQC_MACHINE_PARTS_CATALOG:{},
    CQC_PASS28_RIG_SETUP:{descriptor:()=>part,presentationPose:(id,pose)=>pose},
    CQC_PASS19_WORLD_SCALE:{height:()=>({ratio:1})},
    CQC_PASS19_MACHINE_SOURCE_POINTS:{resolve:(parts,machine,pose,record)=>({visible:true,x:record===part?115:95,y:80})},
    CQC_PASS18_MACHINE_DATA:{states:{[h.audit.uid]:{displayHeight:120}}}
  });
  const first=aim.prepare(p,m,{x:884,y:344,w:42,h:88});
  const next=aim.releaseActor(p,m);assert.notEqual(next.attack,p.attack);
  assert.equal(next.attack.t,m.startup);assert.equal(p.attack.t,3);
  assert.ok(first?.valid);
  assert.deepEqual(aim.prepare(next,m,{x:1000,y:0,w:4,h:4}).target,first.target);
  assert.equal(aim.solve({...p,attack:{...p.attack}},m),null);
});
test('Versus, audio and image markers share the live attack clock',()=>{
  const html=read('modules/unified-versus-v055.html');
  assert.ok(html.indexOf('src/cqc-visee.js')>0&&html.indexOf('src/cqc-visee.js')<html.indexOf('src/cqc-bruitages.js'));
  assert.ok(html.indexOf('CQC_PASS19_NATIVE_AIM?.prepare')<html.indexOf('CQC_VISEE.draw('));
  assert.match(read('src/cqc-bruitages.js'),/CQC_VISEE\?\.verrou\(m\.startup\)/);
  const {v}=example();
  for(let n=16;n<=55;n++)assert.equal(n-v.verrou(n),Math.max(6,Math.min(11,Math.round(n/5))));
});
