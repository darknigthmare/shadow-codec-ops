import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const env=vm.createContext({});
vm.runInContext(read('../../../../../public/cqc/originals/veilbreak/transit-machines.js'),env);
const {images}=JSON.parse(read('../../kinetics/transit/probe.json'));
const nativeImage={},texture={};
const {cos,sin}=Math;
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' / '+b);
function at([a,b,c,d,x,y],[u,v]){return [a*u+c*v+x,b*u+d*v+y]}
function same(a,b){near(a[0],b[0]);near(a[1],b[1])}
function render(index,pose={}) {
  const {id,bounds:b}=images[index], stack=[], hulls=[], pieces=[];
  let m=[1,0,0,1,b.x,b.y],fill;
  const canvas={
    globalAlpha:1,
    get fillStyle(){return fill},set fillStyle(value){fill=value},
    save(){stack.push([m,fill,this.globalAlpha])},
    restore(){[m,fill,this.globalAlpha]=stack.pop()},
    transform(a,b,c,d,x,y){
      const [u,v,w,h]=m;
      m=[u*a+w*b,v*a+h*b,u*c+w*d,v*c+h*d,...at(m,[x,y])];
      assert.ok(m.every(Number.isFinite));
    },
    translate(x,y){this.transform(1,0,0,1,x,y)},
    scale(x,y){this.transform(x,0,0,y,0,0)},
    rotate(a){this.transform(cos(a),sin(a),-sin(a),cos(a),0,0)},
    drawImage(image){assert.equal(image,nativeImage);hulls.push(m)},
    createPattern(image,repeat){assert.equal(image,nativeImage);assert.equal(repeat,'no-repeat');return texture},
    createRadialGradient(){return {addColorStop(){}}},
    fill(){if(fill===texture)pieces.push(m)},
    fillRect(){this.fill()}
  };
  const ctx=new Proxy(canvas,{get:(obj,key)=>key in obj?obj[key]:(...args)=>{
    assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)));
  }});
  env.VeilbreakTransit.draw(ctx,nativeImage,b,{id,width:b.w,height:b.h,phase:0,walk:null,distance:0,frame:7,...pose});
  assert.equal(stack.length,0);
  assert.deepEqual(m,[1,0,0,1,b.x,b.y]);
  assert.equal(hulls.length,1);
  return {pieces,hull:hulls[0]};
}
const loaded={frame:53,actor:{y:466},strike:.34,phase:2,distance:87};
test('Aerie · both shrouds pivot on the wing and carry all five blades, three shackles have fixed hinge pins',()=>{
  const {pieces}=render(0,loaded);
  assert.equal(pieces.length,15);
  for(const [index,mount,axis] of [[5,[444,365],[319,218]],[11,[1556,489],[1555,389]]]){
    same(at(pieces[index],mount),mount);
    const centre=at(pieces[index],axis);
    for(let i=index-5;i<index;i++)same(at(pieces[i],axis),centre);
    assert.notDeepEqual(centre,axis);
    near(Math.hypot(...pieces[index].slice(0,2)),1);
  }
  for(const [i,pin] of [[554,722],[782,707],[1178,683]].entries())same(at(pieces[12+i],pin),pin);
});
test('Bellwether · four blades per mast, two articulated struts and two independent shoes',()=>{
  const {pieces}=render(1,loaded);
  assert.equal(pieces.length,12);
  for(let i=0;i<8;i++){
    const axis=i<4?[514,116]:[1406,247];
    same(at(pieces[i],axis),axis);
  }
  for(const [i,knee,ankle] of [[8,[613,764],[566,823]],[10,[1038,767],[1093,832]]]) {
    const leg=pieces[i],shoe=pieces[i+1];
    same(at(leg,knee),knee);
    same(at(leg,ankle),at(shoe,ankle));
    assert.ok(Math.abs(leg[1])>.35&&Math.abs(shoe[1])<.09);
    assert.ok(at(shoe,ankle)[1]<ankle[1]-20);
  }
});
for(const [index,centres,segments] of [
  [2,[[200,637],[403,638],[1061,655],[1285,657]],6],
  [3,[[266,696],[387,698],[517,700],[651,701],[784,703],[916,706],[1047,709]],3]
])test(images[index].id+' · rigid suspension above fixed axle centres and reversible wheels',()=>{
  const moving=render(index,{distance:80});
  assert.deepEqual(moving,render(index,{frame:976,distance:80,walk:null}));
  assert.notDeepEqual(moving.pieces,render(index,{distance:-80}).pieces);
  assert.deepEqual(moving.hull,render(index,{distance:-80}).hull);
  const loaded=render(index,{distance:80,windup:1});
  near(loaded.hull[5]-moving.hull[5],4);
  near(loaded.hull[4],moving.hull[4]);
  for(const [i,axis] of centres.entries())for(let j=0;j<segments;j++){
    const k=1+i*segments+j;
    same(at(moving.pieces[k],axis),axis);
    assert.deepEqual(moving.pieces[k],loaded.pieces[k]);
  }
  if(index===3){
    assert.ok(moving.pieces.length>65);
    for(const [n,p] of [[2,[535,454]],[1,[1169,435]]]){
      const [x,y]=at(loaded.pieces.at(-n),p);
      near(x,p[0]);near(y,p[1]+loaded.hull[5]-images[index].bounds.y);
    }
  }
});
test('the original hull is sufficient during reduced motion and defeat, with no animated samples',()=>{
  for(let i=0;i<4;i++){
    const first=render(i,loaded);
    for(const state of [{still:true},{dead:true}]){
      assert.deepEqual(render(i,{...loaded,...state}).pieces,[]);
      assert.deepEqual(render(i,state),render(i,{...loaded,...state}));
    }
    assert.deepEqual(first,render(i,loaded));
  }
});
