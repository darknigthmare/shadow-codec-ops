import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/cqc/src/cqc-optique-accessoires.js';
const {paint,catalogue}=globalThis.CQC_OPTIQUE_ACCESSOIRES;

function render({weather='storm',face=1,frame=14,lastHit=8,vx=0,vy=0,options=true,reducedMotion=false,
  nativePose={},fighter={uid:'core__snake'},costume,machine=false,cloak=false,
  obstacle=false,stride=false}={}){
  const width=200,height=155,pixels=new Uint8ClampedArray(width*height*4);
  const rect=(l,t,r,b,color)=>{
    for(let y=t;y<b;y++)for(let x=l;x<r;x++)
      pixels.set(color,4*(width*y+(face===1?x:width-1-x)));
  };
  if(stride){
    // In a wide step the trailing foot extends far behind the actual ribbon.
    rect(45,128,172,135,[32,46,74,255]);
    rect(95,36,154,130,[32,46,74,255]);
    rect(122,15,145,42,[180,141,111,255]);
    rect(103,23,126,27,[132,176,203,255]);
  }else{
    // The head and shoulder share columns with the tied strip.
    rect(96,15,129,42,[180,141,111,255]);
    rect(78,36,143,135,[32,46,74,255]);
    rect(48,24,105,29,[132,176,203,255]);
    rect(48,29,100,30,[132,176,203,102]);
    if(obstacle)rect(48,31,86,37,[211,121,62,255]);
  }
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
  assert.ok(catalogue.length>=300);
  assert.deepEqual(new Set(catalogue.flatMap(row=>row.parts.map(p=>p.kind))),
    new Set(['ribbon','tail','hair','hem','sash','plume']));
  const fighter={uid:'oc__vb_switchback',id:'vb_switchback'};
  const costume='originals/veilbreak/assets/costumes/vb_switchback_chassis.png';
  assert.ok(render({fighter,costume,nativePose:null}).touched);
  assert.equal(render({fighter,costume:'unknown.png',nativePose:null}).touched,0);
});

test('A shoulder inside the sweep blocks inward motion but leaves the return stroke free',()=>{
  for(const face of [-1,1]){
    let blocked=0,free=0;
    for(let frame=4;frame<=68;frame+=4){
      const {pixels,before}=render({obstacle:true,frame,face});
      const unobstructed=render({frame,face}).pixels;
      const column=face===1?52:147;
      const addr=y=>4*(200*y+column);
      if(unobstructed[addr(30)+3])blocked++;
      if(pixels[addr(23)+3]!==before[addr(23)+3])free++;
      assert.equal(pixels[addr(30)+3],0,'The contact gap was closed');
      for(let y=31;y<39;y++){
        assert.deepEqual(pixels.slice(addr(y),addr(y)+4),before.slice(addr(y),addr(y)+4));
      }
    }
    assert.ok(blocked&&free);
  }
});

test('Wide strides keep the crown fixed and release the trailing ends on both sides',()=>{
  for(const face of [-1,1]){
    const {before,pixels}=render({fighter:{uid:'core__old_snake'},stride:true,face,nativePose:{walk:true}});
    let changed=0;
    for(let i=0;i<before.length;i+=4)if(before[i+3]!==pixels[i+3]){
      const x=face===1?i/4%200:199-(i/4%200);
      assert.ok(x>=103&&x<122&&Math.floor(i/800)<36);
      changed++;
    }
    assert.ok(changed>4);
  }
});

test('Only registered clips can move a hanging part',()=>{
  const fighter={uid:'oc__vb_switchback',id:'vb_switchback'};
  const costume='originals/veilbreak/assets/costumes/vb_switchback_chassis.png';
  for(const phase of ['walk-1','walk-3','walk-5','walk-7']){
    assert.ok(render({fighter,costume,nativePose:{phase}}).touched);
  }
  for(const phase of ['walk-2','walk-9','walk','guard','attack']){
    assert.equal(render({fighter,costume,nativePose:{phase}}).touched,0);
  }
  assert.ok(render({nativePose:{crouch:true}}).touched);
  assert.ok(render({nativePose:{guard:true}}).touched);
});

test('All 300 outfits have a reviewed stride or a walking cycle',()=>{
  assert.ok(catalogue.filter(row=>row.walkSource==='cycle').length>=50);
  for(const {key,poses,walkSource} of catalogue){
    const walking=poses.filter(p=>p.startsWith('walk'));
    if(key.startsWith('oc__vb_')){
      assert.equal(walkSource,'cycle');
      assert.deepEqual(walking,key.endsWith('_service')?
        [1,2,3,4,5,6,7,8].map(n=>'walk-'+n):[1,3,5,7].map(n=>'walk-'+n));
    }else{
      assert.deepEqual(walking,['walk'],key);
      assert.ok(['cycle','single'].includes(walkSource));
    }
  }
});

test('On a single illustrated step the same ground travel gives the same motion',()=>{
  const fighter={uid:'core__snake_pw',costume:'official--miller-uniform'};
  const walk=(worldX,nativeWorldScale=1,velocityX=5,options={})=>render({
    fighter,weather:'clear',lastHit:-999,vx:velocityX,
    nativePose:{walk:true,nativeSpriteMotion:{worldX,nativeWorldScale,velocityX}},...options
  });
  const start=walk(32);
  assert.ok(start.touched);
  assert.notDeepEqual(start.pixels,walk(48).pixels);
  assert.deepEqual(start.pixels,walk(64,2).pixels);
  assert.deepEqual(start.pixels,walk(32).pixels);
  assert.deepEqual(walk(32,1,0).pixels,walk(65,1,0).pixels);
  assert.deepEqual(walk(32,0).pixels,walk(43,0).pixels);
  for(const override of [{options:false},{reducedMotion:true},{nativePose:{walk:true,attack:true}},
    {nativePose:{walk:true,jump:true}},{nativePose:{walk:true,crouch:true}}]){
    const result=walk(32,1,5,override);
    assert.equal(result.touched,0);
    assert.deepEqual(result.pixels,result.before);
  }
});
