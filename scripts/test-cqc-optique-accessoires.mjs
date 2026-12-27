import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/cqc/src/cqc-optique-accessoires.js';
const {paint,catalogue}=globalThis.CQC_OPTIQUE_ACCESSOIRES;

function render({weather='storm',face=1,frame=14,lastHit=8,vx=0,vy=0,options=true,reducedMotion=false,
  nativePose={},fighter={uid:'core__snake'},costume,machine=false,cloak=false}={}){
  const width=200,height=155,pixels=new Uint8ClampedArray(width*height*4);
  const rect=(l,t,r,b,color)=>{
    for(let y=t;y<b;y++)for(let x=l;x<r;x++)
      pixels.set(color,4*(width*y+(face===1?x:width-1-x)));
  };
  // The head and shoulder share columns with the tied strip.
  rect(96,15,129,42,[180,141,111,255]);
  rect(78,36,143,135,[32,46,74,255]);
  rect(48,24,105,29,[132,176,203,255]);
  rect(48,29,100,30,[132,176,203,102]);
  const before=pixels.slice(),ctx={
    canvas:{width,height},
    getImageData:(...box)=>{assert.deepEqual(box,[0,0,width,height]);return{data:pixels};},
    putImageData:()=>{}
  };
  const info={fighter,costume,actor:{lastHit,life:100,vx,vy,buffs:{cloak}},state:{frame},
    nativePose,machine,view:{reducedMotion},face,x:100,y:135,height:120};
  const original=JSON.stringify(info);
  const touched=paint(ctx,info,{weather},{accessories:options});
  assert.equal(JSON.stringify(info),original);
  return {before,pixels,touched};
}

test('A ribbon moves on both sides, with head, shoulder, knot and feet unchanged',()=>{
  for(const face of [-1,1]){
    const {before,pixels,touched}=render({face});
    assert.ok(touched>0);
    let changes=0,translucent=0;
    for(let i=0;i<before.length;i+=4){
      const x=face===1?(i/4)%200:199-(i/4)%200,y=Math.floor(i/800);
      if(before[i+3]===pixels[i+3])continue;
      assert.ok(x<91&&y<36,`Unexpected motion at ${x},${y}`);
      if(pixels[i+3]>0&&pixels[i+3]<255){
        assert.deepEqual([...pixels.subarray(i,i+3)],[132,176,203]);
        translucent++;
      }
      changes++;
    }
    assert.ok(changes>4&&translucent>0);
  }
});

test('Simulation tick and impact age determine motion without wall time or frame history',()=>{
  const baseline=render();
  for(const variant of [{weather:'none'},{frame:51},{lastHit:-999},{vx:-9},{vy:7}]){
    assert.notDeepEqual(render(variant).pixels,baseline.pixels);
  }
  assert.deepEqual(render().pixels,baseline.pixels);
});

test('Classic mode, reduced motion, cloak, machines and unknown stances are untouched',()=>{
  for(const override of [{options:false},{reducedMotion:true},{cloak:true},{machine:true},
    {fighter:{uid:'core__snake',costume:'tuxedo'}},{nativePose:null},{nativePose:{ko:true}},
    {nativePose:{hit:true}},{nativePose:{jump:true}},{nativePose:{attack:true}},
    {fighter:{uid:'oc__vb_switchback',id:'vb_switchback'},costume:'vb_switchback_chassis.png',nativePose:{action:true}}]){
    const {before,pixels,touched}=render(override);
    assert.equal(touched,0);assert.deepEqual(before,pixels);
  }
});

test('Every attachment names a costume. Veilbreak service and alternative sprites stay distinct',()=>{
  assert.equal(catalogue.length,new Set(catalogue.map(row=>row.key)).size);
  assert.ok(catalogue.length>=120);
  assert.deepEqual(new Set(catalogue.flatMap(row=>row.parts.map(p=>p.kind))),
    new Set(['ribbon','tail','hair','hem','sash']));
  const fighter={uid:'oc__vb_switchback',id:'vb_switchback'};
  const costume='originals/veilbreak/assets/costumes/vb_switchback_chassis.png';
  assert.ok(render({fighter,costume,nativePose:null}).touched);
  assert.equal(render({fighter,costume:'unknown.png',nativePose:null}).touched,0);
});
