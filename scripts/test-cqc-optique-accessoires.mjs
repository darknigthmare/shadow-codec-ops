import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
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

function strideFixture(){
  class Image {
    set src(url){
      if(!url)return;
      this.naturalHeight=this.naturalWidth=3072;
      queueMicrotask(()=>this.onload());
    }
  }
  const context=createContext({Image,URL,CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{}}});
  context.window=context;
  for(const name of ['wardrobe-pages','collection-pages','releve-actions','sprite-renderer','zombie-archive','gestes','rituels-match']){
    const source=readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8');
    runInContext(source,context,{filename:name+'.js'});
  }
  return context;
}
const fixture=strideFixture();
const renderer=fixture.CQC_COMBAT_SPRITES;
const rigs=catalogue.filter(row=>row.walkSource==='single').flatMap(({key})=>{
  const [uid,costume]=key.split(':'),f={uid,costume};
  const frame=renderer.getPlayableEntry(uid,f)?.actions.walk.frames[0];
  return renderer.hasStride(f,frame)?[{f,frame}]:[];
});

function segments(f,face,worldX,pose={}){
  const stack=[],images=[];
  let m={a:1,b:0,c:0,d:1,e:0,f:0};
  const ctx={
    save(){stack.push({...m});},restore(){m=stack.pop();},
    getTransform(){return {...m};},
    translate(x,y){m.e+=x*m.a+y*m.c;m.f+=x*m.b+y*m.d;},
    scale(x,y){m.a*=x;m.b*=x;m.c*=y;m.d*=y;},
    rotate(rad){
      const {a,b,c,d}=m,s=Math.sin(rad),q=Math.cos(rad);
      m.a=a*q+c*s;m.b=b*q+d*s;m.c=c*q-a*s;m.d=d*q-b*s;
    },
    beginPath(){},arc(){},moveTo(){},lineTo(){},bezierCurveTo(){},rect(){},closePath(){},clip(){},
    drawImage(){images.push({...m});}
  };
  const motion=Object.freeze({worldX,nativeWorldScale:1,velocityX:face*4});
  const native=Object.freeze({walk:true,nativeSpriteMotion:motion,...pose});
  assert.ok(renderer.draw(ctx,f,worldX,376,face,1,native));
  assert.equal(stack.length,0);
  assert.deepEqual(ctx.getTransform(),{a:1,b:0,c:0,d:1,e:0,f:0});
  return images;
}

test('Stride joints require the reviewed walking sheet, cell and exact incarnation',()=>{
  assert.equal(rigs.length,8);
  assert.equal(new Set(rigs.map(r=>r.f.uid)).size,7);
  for(const {f,frame} of rigs){
    assert.equal(renderer.hasStride({...f,costume:'original'},frame),false);
    assert.equal(renderer.hasStride({...f,uid:'unknown'},frame),false);
    assert.equal(renderer.hasStride(f,{...frame,sha256:'0'.repeat(64)}),false);
    assert.equal(renderer.hasStride(f,{...frame,rect:[0,0,20,20]}),false);
    for(const face of [-1,1]){
      const poses=Array.from({length:26},(_,age)=>fixture.CQC_RITUELS_MATCH.pose(f,face,'selection',age));
      const samples=poses.filter(p=>Number.isFinite(p?.stridePhase));
      assert.ok(samples.length>=4,f.uid);
      assert.ok(samples.every(p=>p.walk));
      const reduced=fixture.CQC_RITUELS_MATCH.pose(f,face,'selection',0,true);
      assert.equal(reduced?.stridePhase,undefined);
    }
  }
});

test('Core derives stride from held input only on reviewed walks, without changing actor state',()=>{
  const fighter={uid:'core__snake_pw',costume:'official--miller-uniform'};
  const entry=renderer.getPlayableEntry(fighter.uid,fighter);
  let pose,reduced=false;
  const core=createContext({
    document:{body:{classList:{contains:name=>name==='reduced-motion'&&reduced}}},
    CQC_COMBAT_COSTUME_CATALOG:{entries:{core__snake_pw:{}}},
    CQC_COSTUMES_PASS17:{normalize:(uid,costume)=>costume},
    CQC_PASS16_CORE_SPRITES:{poseFor:()=>({walk:true})},
    CQC_COMBAT_SPRITES:{
      hasStride:renderer.hasStride,getPlayableEntry:()=>entry,
      draw(c,f,x,y,face,scale,options){pose=options;}
    }
  });
  runInContext(readFileSync(new URL('../public/cqc/src/cqc-pass17-core-costumes.js',import.meta.url),'utf8'),core);
  function draw(overrides={}){
    const actor=Object.freeze({id:'snake_pw',animKey:'walkForward',costume:fighter.costume,
      x:217.25,vx:0,speed:4.5,input:Object.freeze({right:true}),...overrides});
    pose=null;
    assert.ok(core.CQC_PASS17_CORE_COSTUMES.drawActor({save(){},restore(){}},actor,1));
    return pose;
  }
  const motion=draw().nativeSpriteMotion;
  assert.equal(motion.worldX,217);
  assert.equal(motion.velocityX,4.5);
  assert.equal(motion.source,'engine-core-costume');
  assert.equal(draw({input:{left:true},animKey:'walkBackward'}).nativeSpriteMotion.velocityX,-4.5);
  for(const animKey of ['dash','guard','jumpRise','hurt'])assert.equal(draw({animKey}).nativeSpriteMotion,undefined);
  assert.equal(draw({costume:'oc-tuxedo-archive'}).nativeSpriteMotion,undefined);
  reduced=true;
  assert.equal(draw().reducedMotion,true);
});

test('Planted shoe stays fixed in world coordinates with rigid leg segments on both sides',async()=>{
  for(const {f} of rigs){
    assert.ok(await renderer.whenReady(f.uid,f));
    for(const face of [-1,1]){
      const start=segments(f,face,2*face),next=segments(f,face,13*face);
      assert.equal(start.length,7);
      assert.equal(next.length,7);
      for(const field of ['a','b','c','d','e','f']){
        assert.ok(Math.abs(start[3][field]-next[3][field])<1e-8,'Foot slide '+f.uid+' '+field);
      }
      assert.notDeepEqual(start[0],next[0]);
      for(const {a,b,c,d} of next){
        assert.ok(Math.abs(a*c+b*d)<1e-8,'Shearing');
        assert.ok(Math.abs(a*a+b*b-c*c-d*d)<1e-8,'Non-uniform scale');
      }
      assert.deepEqual(start,segments(f,face,2*face));
      assert.equal(segments(f,face,2*face,{reducedMotion:true}).length,1);
      assert.equal(segments(f,face,2*face,{animationActive:true}).length,1);
      assert.equal(segments(f,face,2*face,{nativeSpriteMotion:null}).length,1);
    }
  }
});
