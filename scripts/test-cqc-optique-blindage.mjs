import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/cqc/src/cqc-optique-blindage.js',import.meta.url),'utf8');
const enabled={damage:true};
function setup(){
  const root=vm.createContext({});
  vm.runInContext(source,root);
  const a={actor:{slot:1,life:5000,max:10000,lastHit:75},state:{frame:78,round:1},
    machine:true,x:880,y:568,pivot:.43,face:-1,width:400,height:300,view:{}};
  return {...root.CQC_OPTIQUE_BLINDAGE,a};
}
function layer(alpha=()=>255){
  const calls=[],stack=[];
  const c={calls,canvas:{width:1280,height:720},globalAlpha:1,globalCompositeOperation:'source-over',
    getImageData(x,y,w,h){
      const data=new Uint8ClampedArray(w*h*4);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)data[4*(j*w+i)+3]=alpha(i+x,j+y);
      calls.push(['sample',w,h]);
      return {data};
    },
    save(){stack.push([this.globalCompositeOperation,this.globalAlpha]);},
    restore(){[this.globalCompositeOperation,this.globalAlpha]=stack.pop();},
    createRadialGradient(...args){calls.push(['gradient',...args]);return {addColorStop(){}};}
  };
  for(const name of ['stroke','fill','fillRect','moveTo','lineTo','closePath','beginPath','bezierCurveTo',
      'rotate','scale','translate','clip']){
    c[name]=(...args)=>{
      assert.ok(args.every(Number.isFinite));
      calls.push([name,...args,c.globalCompositeOperation]);
    };
  }
  return c;
}
const positions=c=>c.calls.filter(([name])=>name==='translate').map(row=>row.slice(1,3));
const ducts=c=>c.calls.filter(([name])=>name==='bezierCurveTo').length;

test('Disabled, intact, organic and cloaked actors have no painting or readback',()=>{
  const {paint,a}=setup(),c=layer();
  paint(c,a,{damage:false});
  paint(c,{...a,machine:false},enabled);
  paint(c,{...a,actor:{...a.actor,life:10000}},enabled);
  paint(c,{...a,actor:{...a.actor,buffs:{cloak:true}}},enabled);
  assert.deepEqual(c.calls,[]);
});

test('Persistent gouges expose two mechanisms progressively and preserve actor alpha',()=>{
  const {paint,a}=setup();
  let first;
  for(const [life,count,open] of [[9900,1,0],[6500,3,0],[5000,4,1],[1900,5,2],[0,6,2]]){
    const c=layer();
    a.actor.life=life;
    const before=JSON.stringify(a);
    paint(c,a,enabled);
    assert.equal(JSON.stringify(a),before);
    assert.equal(positions(c).length,count);
    assert.equal(ducts(c),open);
    first??=positions(c)[0];
    assert.deepEqual(positions(c)[0],first);
    for(const row of c.calls)if(['fillRect','fill','stroke'].includes(row[0]))assert.equal(row.at(-1),'source-atop');
    assert.equal(c.globalCompositeOperation,'source-over');
    assert.equal(c.globalAlpha,1);
  }
});

test('Marks follow a noncentral pivot, camera zoom and facing without another hull scan',()=>{
  const {paint,a}=setup();
  const first=layer(),next=layer();
  paint(first,a,enabled);
  const local=positions(first).map(([x,y])=>[(a.x-x)*.5,(a.y-y)*.5]);
  Object.assign(a,{face:1,x:320,y:452,width:200,height:150});
  paint(next,a,enabled);
  assert.deepEqual(positions(next),local.map(([dx,dy])=>[a.x+dx,a.y-dy]));
  assert.ok(next.calls.filter(row=>row[0]==='sample').every(row=>row[1]===1&&row[2]===1));
});

test('Coverage rejects gaps and hidden plates, including unreadable canvases',()=>{
  const {paint,a}=setup();
  a.actor.life=9000;
  const c=layer(x=>x<800?0:255);
  const fx=paint(c,a,enabled);
  assert.ok(fx.sparks.x>=800);
  assert.equal(paint(layer(()=>0),a,enabled),undefined);
  const empty=layer(()=>0);
  assert.equal(paint(empty,{...a,actor:{...a.actor}},enabled),undefined);
  assert.equal(positions(empty).length,0);
  const blocked=layer();blocked.getImageData=()=>{throw Error('SecurityError');};
  assert.equal(paint(blocked,{...a,actor:{...a.actor}},enabled),undefined);
});

test('Emissions follow simulation frames, pause deterministically and expire without wall time',()=>{
  const {paint,emit,a}=setup();
  a.actor.life=2900;
  const before=JSON.stringify(a);
  const first=layer(),second=layer();
  const fx=paint(layer(),a,enabled);
  assert.ok(fx.smoke&&fx.sparks);
  emit(first,fx);emit(second,paint(layer(),a,enabled));
  assert.deepEqual(first.calls,second.calls);
  assert.equal(first.globalAlpha,1);
  assert.equal(JSON.stringify(a),before);
  a.state.frame+=20;
  const after=paint(layer(),a,enabled);
  assert.ok(after.smoke&&!after.sparks);
  const third=layer();emit(third,after);
  assert.notDeepEqual(first.calls,third.calls);
  assert.equal(third.calls.filter(row=>row[0]==='stroke').length,0);
});

test('No-flash suppresses sparks and reduced motion retains only static damage',()=>{
  const {paint,a}=setup();
  a.actor.life=2100;
  a.view.noFlash=true;
  const fx=paint(layer(),a,enabled);
  assert.ok(fx.smoke&&!fx.sparks);
  a.view={reducedMotion:true};
  const c=layer();
  assert.equal(paint(c,a,enabled),undefined);
  assert.equal(ducts(c),2);
});

test('Impact height is local to the hit target and resets on repair, rewind and a new round',()=>{
  const {paint,a}=setup();
  a.actor.life=9100;
  const hit={type:'damage',slot:'low',frame:75,target:1};
  a.state.events=[hit];
  function y(){const c=layer();paint(c,a,enabled);return positions(c)[0]?.[1];}
  const low=y();
  hit.slot='specialUp';
  assert.equal(y(),low);
  a.state.round++;
  const high=y();
  assert.ok(high<low-75);
  hit.slot='low';a.state.frame=76;
  assert.equal(y(),low);
  a.actor.life=10000;
  assert.equal(y(),undefined);
  a.actor.life=9100;hit.target=0;
  const other=y();
  assert.ok(high<other&&other<low);
});

function rig(material='steel'){
  let coating=material,wear=.71,impact='blade',u=.7;
  const root=vm.createContext({
    CQC_MACHINES_DEGATS:{hull(){return [{key:'weapon',material:coating,u,v:.6,angle:-.27,
      wear,broken:wear===1,hit:{frame:75,x:780,y:568,face:-1,tag:impact,amount:900}}];}},
    document:{createElement(){return {getContext:()=>({setTransform(){},drawImage(){},clearRect(){}})};}}
  });
  vm.runInContext(source,root);
  const a=setup().a;
  Object.assign(a.actor,{x:880,y:568});
  Object.assign(a.view,{toX:x=>x,toY:y=>y,zoom:1});
  function render(){
    const c=layer();
    c.transform=(...m)=>c.calls.push(['matrix',...m]);c.drawImage=()=>c.calls.push(['patch']);
    const fx=root.CQC_OPTIQUE_BLINDAGE.paint(c,a,enabled);
    return {fx,c,zone:root.CQC_OPTIQUE_BLINDAGE.status(a.actor)[0]};
  }
  return {a,render,change(values){
    coating=values.material??coating;wear=values.wear??wear;impact=values.tag??impact;u=values.u??u;
  },...root.CQC_OPTIQUE_BLINDAGE};
}

test('All four facets share a displaced centre without moving outer edges or changing the actor',()=>{
  const {render,a,change}=rig();
  const before=JSON.stringify(a),{c}=render();
  assert.equal(JSON.stringify(a),before);
  const matrices=c.calls.filter(v=>v[0]==='matrix');
  assert.equal(matrices.length,4);
  assert.equal(c.calls.filter(v=>v[0]==='patch').length,4);
  for(const [i,[,m,n,o,p,dx,dy]] of matrices.entries()){
    const [x,y]=[[0,1],[1,0],[0,-1],[-1,0]][i];
    assert.ok(Math.abs(m*x+o*y+dx-x)<1e-8);
    assert.ok(Math.abs(n*x+p*y+dy-y)<1e-8);
    assert.ok(m*p-n*o>0);
    assert.deepEqual([dx,dy],matrices[0].slice(5));
  }
  change({wear:1});
  const exposed=render();
  assert.equal(exposed.zone.phase,'break');
  assert.ok(!exposed.c.calls.some(v=>v[0]==='patch'));
});

test('Local receipts drive six stages and failure independently from global health',()=>{
  const {render,change,a,status}=rig();
  a.view.reducedMotion=true;
  const samples=new Set();
  for(const [i,wear] of [.07,.2,.4,.52,.71,.85,1].entries()){
    change({wear});
    const {c,zone,fx}=render();
    assert.equal(zone.level,i+1);
    assert.equal(zone.amount,wear);
    assert.equal(fx,undefined);
    samples.add(JSON.stringify(c.calls));
    zone.amount=0;
    assert.equal(status(a.actor)[0].amount,wear);
  }
  assert.equal(samples.size,7);
  a.actor.life=a.actor.max;
  assert.equal(render().zone,undefined);
});

test('Five surface responses distinguish lenses, projections and three structural coatings',()=>{
  const {render,change}=rig();
  const marks=new Set();
  for(const material of ['steel','alloy','composite','lens','projection']){
    change({material});
    const {c,zone,fx}=render();
    assert.equal(zone.material,material);
    assert.equal(!!fx.smoke,!['lens','projection'].includes(material));
    assert.equal(!!fx.chips,material!=='projection');
    assert.equal(!!fx.sparks,true);
    marks.add(JSON.stringify(c.calls));
  }
  assert.equal(marks.size,5);
});

test('Flying chips stay in arena space while an articulated, smoking mount turns and retreats',()=>{
  const {render,change,a,emit}=rig();
  const call=render(),first=call.fx;
  change({u:.53});
  a.x+=115;a.actor.x+=115;a.face=1;
  const second=render().fx;
  assert.deepEqual(first.chips,second.chips);
  assert.equal(second.face,-1);
  assert.notDeepEqual(first.smoke,second.smoke);
  a.view.toX=x=>x*.75+21;a.view.zoom=.75;
  a.view.noFlash=true;
  const moved=render().fx;
  assert.equal(moved.chips.x,first.chips.x*.75+21);
  assert.equal(moved.sparks,null);
  const one=layer(),two=layer();
  emit(one,moved);emit(two,moved);
  assert.deepEqual(one.calls,two.calls);
  a.state.frame+=28;
  assert.ok(!render().fx.chips);
});
