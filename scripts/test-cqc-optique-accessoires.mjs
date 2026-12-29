import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import '../public/cqc/src/cqc-optique-accessoires.js';
const {paint,catalogue}=globalThis.CQC_OPTIQUE_ACCESSOIRES;

function render({weather='storm',face=1,frame=14,lastHit=8,vx=0,vy=0,options=true,reducedMotion=false,
  nativePose={},fighter={uid:'core__snake'},costume,machine=false,cloak=false,
  obstacle=false,stride=false,tail=false}={},simulate=paint){
  const width=200,height=155,pixels=new Uint8ClampedArray(width*height*4);
  const rect=(l,t,r,b,color)=>{
    for(let y=t;y<b;y++)for(let x=l;x<r;x++)
      pixels.set(color,4*(width*y+(face===1?x:width-1-x)));
  };
  if(tail){
    // At mid-stride the tail and leg touch. There is no gap in alpha
    // from which the accessory renderer could infer the moving boundary.
    rect(96,15,129,42,[180,141,111,255]);
    rect(78,36,143,135,[32,46,74,255]);
    rect(45,84,83,125,[132,176,203,255]);
    rect(62,74,80,135,[211,121,62,255]);
  }else if(stride){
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
  const touched=simulate(ctx,info,{weather},{accessories:options});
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
  for(const override of [{options:false},{reducedMotion:true},{nativePose:{reducedMotion:true}},{cloak:true},{machine:true},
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

test('A tail touching the passing shin leaves its pixels intact, even without an alpha gap',()=>{
  const context=createContext({CQC_COMBAT_SPRITES:{strideBounds:m=>m?.bounds}});
  runInContext(readFileSync(new URL('../public/cqc/src/cqc-optique-accessoires.js',import.meta.url),'utf8'),context);
  for(const face of [-1,1]){
    const measure=protect=>{
      const shin=face===1?70:129;
      const bounds={left:45,right:154,height:120,top:15,phase:.42,cyclesPerTick:.05,
        radius:8,limbs:protect?[[shin,75,shin,98,shin,131]]:undefined};
      const nativeSpriteMotion={bounds,worldX:42,velocityX:5,nativeWorldScale:1};
      return render({tail:true,face,fighter:{uid:'core__viper',costume:'oc-furry-archive'},
        nativePose:{walk:true,nativeSpriteMotion}},context.CQC_OPTIQUE_ACCESSOIRES.paint);
    };
    const guarded=measure(true),unguarded=measure(false);
    assert.ok(guarded.touched>0);
    let exposed=0;
    for(let i=0;i<guarded.pixels.length;i+=4){
      const x=face===1?i/4%200:199-i/4%200;
      if(x<62)continue;
      if(unguarded.pixels[i]!==unguarded.before[i])exposed++;
      assert.equal(guarded.pixels[i],guarded.before[i]);
    }
    assert.ok(exposed>0);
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
  const [sx,sy,sw,sh]=renderer.getPlayableEntry(f.uid,f).actions.walk.frames[0].rect;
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
    fill(){images.firstLeg??=images.length;},
    drawImage(image,x,y,w,h){
      if(images.firstLeg!==undefined&&w<sw-2&&h<sh-2){
        // A coat can hide a knee. Its replacement material must come
        // from the same walking cell, never the neighbouring gesture.
        assert.ok(x>=sx&&x+w<=sx+sw&&y>=sy&&y+h<=sy+sh);
        images.lining=true;
        return;
      }
      images.push({...m});
    }
  };
  const motion=Object.freeze({worldX,nativeWorldScale:1,velocityX:face*4});
  const native=Object.freeze({walk:true,nativeSpriteMotion:motion,...pose});
  assert.ok(renderer.draw(ctx,f,worldX,376,face,1,native));
  assert.equal(stack.length,0);
  assert.deepEqual(ctx.getTransform(),{a:1,b:0,c:0,d:1,e:0,f:0});
  images.bounds=renderer.strideBounds(native.nativeSpriteMotion);
  return images;
}

test('Stride joints require the reviewed walking sheet, cell and exact incarnation',()=>{
  assert.equal(rigs.length,250);
  assert.equal(rigs.length,catalogue.filter(row=>row.walkSource==='single').length);
  assert.equal(new Set(rigs.map(r=>r.f.uid)).size,218);
  for(const {f,frame} of rigs){
    assert.equal(renderer.getPlayableEntry(f.uid,f).actions.walk.frames.length,1);
    assert.equal(renderer.hasStride({...f,costume:'original'},frame),false);
    assert.equal(renderer.hasStride({...f,uid:'unknown'},frame),false);
    assert.equal(renderer.hasStride(f,{...frame,sha256:'0'.repeat(64)}),false);
    assert.equal(renderer.hasStride(f,{...frame,rect:[0,0,20,20]}),false);
    assert.equal(renderer.hasStride(f,{...frame,rect:null}),false);
    const rituals=fixture.CQC_RITUELS_MATCH;
    for(const face of [-1,1])for(const type of ['selection','retrait']){
      const poses=Array.from({length:rituals.durations[type]},(_,age)=>rituals.pose(f,face,type,age));
      const samples=poses.filter(p=>Number.isFinite(p?.stridePhase));
      assert.ok(samples.length>=(type==='selection'?4:3),f.uid);
      assert.ok(samples.every(p=>p.walk&&p.stridePhase>=0&&p.stridePhase<=1));
      for(let age=0;age<poses.length;age++)assert.equal(rituals.pose(f,face,type,age,true)?.stridePhase,undefined);
    }
  }
});

test('Core derives stride from held input only on reviewed walks, without changing actor state',()=>{
  const fighter={uid:'core__snake_pw',costume:'official--miller-uniform'};
  const entry=renderer.getPlayableEntry(fighter.uid,fighter);
  let pose,reduced=false;
  const core=createContext({
    document:{addEventListener(){},body:{classList:{contains:name=>name==='reduced-motion'&&reduced}}},
    CQC_COMBAT_COSTUME_CATALOG:{entries:{core__snake_pw:{}}},
    CQC_COSTUMES_PASS17:{normalize:(uid,costume)=>costume},
    CQC_COMBAT_SPRITES:{
      ...renderer,getPlayableEntry:()=>entry,
      draw(c,f,x,y,face,scale,options){pose=options;}
    }
  });
  for(const name of ['pass16-core-sprites','pass17-core-costumes']){
    runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),core);
  }
  function draw(overrides={},phase='fight'){
    const actor=Object.freeze({id:'snake_pw',animKey:'walkForward',costume:fighter.costume,
      x:217.25,vx:0,speed:4.5,input:Object.freeze({right:true}),...overrides});
    pose=null;
    assert.ok(core.CQC_PASS17_CORE_COSTUMES.drawActor({save(){},restore(){}},actor,1,{phase},{renderOptions:{}}));
    return pose;
  }
  const motion=draw().nativeSpriteMotion;
  assert.equal(motion.worldX,217);
  assert.equal(motion.velocityX,4.5);
  assert.equal(motion.source,'engine-core-costume');
  assert.equal(draw({input:{left:true},animKey:'walkBackward'}).nativeSpriteMotion.velocityX,-4.5);
  for(const animKey of ['dash','jumpRise','hurt'])assert.equal(draw({animKey}).nativeSpriteMotion,undefined);
  // The actual owner supplies its stationary guard clock independently of the costume.
  const guard=draw({animKey:'guard'}).nativeSpriteMotion;
  assert.equal(guard.source,'engine-core-owner');
  assert.equal(guard.worldX,217.25);
  assert.equal(guard.velocityX,0);
  assert.equal(draw({costume:'oc-tuxedo-archive'}).nativeSpriteMotion,undefined);
  assert.equal(draw({},'intro').nativeSpriteMotion,undefined);
  assert.equal(draw({input:{left:true,right:true}}).nativeSpriteMotion,undefined);
  reduced=true;
  assert.equal(draw().reducedMotion,true);
  assert.equal(draw().nativeSpriteMotion,undefined);
});

test('Planted shoe stays fixed in world coordinates with rigid leg segments on both sides',async()=>{
  let forearms=0,supports=0,lined=0;
  for(const {f} of rigs){
    assert.ok(await renderer.whenReady(f.uid,f));
    for(const face of [-1,1]){
      const start=segments(f,face,2*face),next=segments(f,face,13*face);
      assert.ok(start.length>=7&&start.length<=11);
      assert.equal(next.length,start.length);
      // The first underlay marks the first leg. A staff may precede the
      // legs, independent sleeves and held equipment may follow them.
      const shoe=start.firstLeg+3;
      assert.equal(next.firstLeg,start.firstLeg);
      if(face===1){
        if(start.firstLeg)supports++;
        if(start.lining)lined++;
        forearms+=start.length-start.firstLeg-7;
      }
      const {limbs,radius,phase,cyclesPerTick}=start.bounds;
      assert.equal(limbs.length,2);
      assert.ok(limbs.flat().every(Number.isFinite)&&radius>0);
      const distance=4/Math.abs(cyclesPerTick);
      assert.ok(Math.abs(phase-2/distance)<1e-8);
      const rear=segments(f,face,face*distance*.58),past=segments(f,face,face*distance*.91);
      for(const [i,[hx,hy,kx,ky,ax,ay]] of limbs.entries()){
        const thigh=Math.hypot(kx-hx,ky-hy),shin=Math.hypot(ax-kx,ay-ky);
        for(const sample of [start,next,rear,past]){
          const [x,y,j,k,u,v]=sample.bounds.limbs[i];
          assert.ok(Math.abs(Math.hypot(j-x,k-y)-thigh)<1e-8,'Thigh stretch '+f.uid);
          assert.ok(Math.abs(Math.hypot(u-j,v-k)-shin)<1e-8,'Shin stretch '+f.uid);
          assert.ok(face*((j-x)*(v-y)-(k-y)*(u-x))>0,'Reversed knee '+f.uid);
        }
      }
      for(const field of ['a','b','c','d','e','f']){
        assert.ok(Math.abs(start[shoe][field]-next[shoe][field])<1e-8,'Foot slide '+f.uid+' '+field);
        assert.ok(Math.abs(rear[shoe-3][field]-past[shoe-3][field])<1e-8,'Rear foot slide '+f.uid+' '+field);
      }
      assert.notDeepEqual(start[shoe-3],next[shoe-3]);
      assert.notDeepEqual(rear[shoe],past[shoe]);
      for(const {a,b,c,d} of next){
        assert.ok(Math.abs(a*c+b*d)<1e-8,'Shearing');
        assert.ok(Math.abs(a*a+b*b-c*c-d*d)<1e-8,'Non-uniform scale');
      }
      assert.deepEqual(start,segments(f,face,2*face));
      assert.equal(segments(f,face,2*face,{reducedMotion:true}).length,1);
      assert.equal(segments(f,face,2*face,{animationActive:true}).length,1);
      assert.equal(segments(f,face,2*face,{nativeSpriteMotion:null}).length,1);
      assert.equal(segments(f,face,2*face,{nativeSpriteMotion:{worldX:10,nativeWorldScale:1,velocityX:0}}).length,1);
      assert.equal(segments(f,face,2*face,{nativeSpriteMotion:{worldX:10,nativeWorldScale:0,velocityX:4}}).length,1);
      assert.equal(segments(f,face,2*face,{guard:true}).length,1);
    }
  }
  assert.equal(supports,3);
  assert.equal(forearms,221);
  assert.equal(lined,4);
});

test('Changing direction or world scale preserves the stride and a blocked frame releases its anchors',async()=>{
  const f={uid:'core__viper',costume:'oc-furry-archive'};
  assert.ok(await renderer.whenReady(f.uid,f));
  for(const face of [-1,1]){
    const motion=Object.freeze({worldX:73,nativeWorldScale:1,velocityX:face*4});
    const forward=segments(f,face,73,{nativeSpriteMotion:motion});
    const scaled=segments(f,face,73,{nativeSpriteMotion:{worldX:146,nativeWorldScale:2,velocityX:face*8}});
    const back=segments(f,face,73,{nativeSpriteMotion:{...motion,velocityX:-motion.velocityX}});
    assert.deepEqual(scaled,forward);
    assert.deepEqual([...back],[...forward]);
    assert.equal(back.bounds.cyclesPerTick,-forward.bounds.cyclesPerTick);
    for(const override of [{guard:true},{jump:true},{ko:true},{crouch:true},{reducedMotion:true}]){
      segments(f,face,73,{nativeSpriteMotion:motion});
      assert.ok(renderer.strideBounds(motion));
      segments(f,face,73,{nativeSpriteMotion:motion,...override});
      assert.equal(renderer.strideBounds(motion),undefined);
    }
  }
});

test('The system and game motion settings also stop the articulated previews',async()=>{
  const f={uid:'archive__snake_vr',costume:'oc-survive-archive'};
  assert.ok(await renderer.whenReady(f.uid,f));
  const pose={nativeSpriteMotion:null,stridePhase:.42};
  try{
    assert.ok(segments(f,1,0,pose).length>=7);
    fixture.matchMedia=()=>({matches:true});
    assert.equal(segments(f,1,0,pose).length,1);
    fixture.matchMedia=()=>({matches:false});
    for(const settings of [{motion:false},{reducedMotion:true}]){
      fixture.localStorage={getItem:()=>JSON.stringify({settings})};
      assert.equal(segments(f,1,0,pose).length,1);
    }
  }finally{
    delete fixture.matchMedia;
    delete fixture.localStorage;
  }
});

function walkingSheets(){
  const env=createContext({});
  env.window=env;
  const source=name=>readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8');
  for(const name of ['releve-actions','terrain-pages','appuis'])runInContext(source(name),env);
  const atlas=new Map();
  for(const [name,rows] of Object.entries(env)){
    if(!/^CQC_.*_(ACTIONS|PAGES)$/.test(name))continue;
    for(const row of rows)if(row.sheet?.cells?.walk)atlas.set(row.uid+':'+row.id,row);
  }
  // Inspect the same pure solver that paints both screens. Keep these
  // diagnostics out of the public drawing API.
  const text=source('sprite-renderer');
  runInContext(text.replace('  function walkDraw(',`  root.solvers={
    solve:walkBones,staffPose,metalPose,faunaPose,bracePose,gownPose,
    propulseTalonPose,propulseArms,propulseStep,draw:walkDraw
  };
  function walkDraw(`),env);
  return {api:env.CQC_COMBAT_SPRITES,rows:env.CQC_APPUIS,atlas,env,...env.solvers};
}

const walking=walkingSheets();

test('The extra hinges belong to this exact cell, including separately painted opposite sheets',()=>{
  const {api,rows,atlas}=walking;
  assert.equal(rows.size,2454);
  let paired=0,reverse=0;
  for(const [key,profile] of rows){
    const row=atlas.get(key);
    assert.ok(row,key);
    const f={uid:row.uid,costume:row.id};
    assert.equal(!!profile.opposite,!!row.oppositeSheet,key);
    if(profile.opposite)paired++;
    for(const [p,s] of [[profile,row.sheet],[profile.opposite,row.oppositeSheet]]){
      if(!p)continue;
      const {x,y,w,h}=s.cells.walk,frame={sha256:s.sha256,rect:[x,y,w,h]};
      assert.equal(p.sha,s.sha256,key);
      assert.deepEqual([...p.rect],frame.rect,key);
      assert.equal(api.hasStride(f,frame),true,key);
      assert.equal(api.hasStride({uid:row.uid},frame),row.id==='original',key);
      assert.equal(api.hasStride({...f,costume:'unassigned'},frame),false);
      assert.equal(api.hasStride({...f,uid:'unassigned'},frame),false);
      assert.equal(api.hasStride(f,{...frame,sha256:'0'.repeat(64)}),false);
      assert.equal(api.hasStride(f,{...frame,rect:[x+1,y,w,h]}),false);
      if(p.rig[6].reverse)reverse++;
      assert.equal(p.rig[6].reach.length,3,key);
      assert.ok(p.rig[6].reach.every(n=>n>0&&Number.isFinite(n)),key);
      if(p===profile.opposite){
        assert.ok(p.rig[6].reverse);
        assert.notEqual(p.sha,profile.sha);
        assert.equal(api.hasStride(f,{...frame,rect:profile.rect}),false);
      }
    }
  }
  assert.equal(paired,7);
  assert.equal(reverse,12);
});

test('Selection reserves the whole step even when the archive supplies the walk separately',()=>{
  const {api,rows,env}=walking;
  const fighter={uid:'archive__harab',costume:'oc-retro-archive'};
  const profile=rows.get(fighter.uid+':'+fighter.costume);
  const idle={file:'idle.png',rect:[0,0,180,300],pivot:[.5,1],previewDatumX:90};
  const base={uid:fighter.uid,facing:1,mirror:true,displayHeight:292,
    actions:{idle:{frames:[idle]}}};
  const cell={file:'walk.png',sha256:profile.sha,rect:profile.rect};
  const step={...base,sourceFrameHeights:{'walk.png':417},
    actions:{...base.actions,walk:{frames:[cell]}}};
  env.CQC_ZOMBIE_ARCHIVE={optionFor:()=>({sprite:base}),supplement:()=>step};
  try{
    const [left,right,top]=profile.rig[6].reach;
    for(const [width,height]of [[480,420],[184,320],[840,780]]){
      for(const face of [-1,1]){
        const box={x:11,y:7,width,height,selection:true};
        const view=api.previewGeometry(fighter,box,face);
        const unit=cell.rect[3]/200*view.scale*step.displayHeight/417;
        const inset=Math.min(width,height)*.025;
        assert.ok(view.floor-top*unit>=box.y+inset-1e-6);
        assert.ok((left+right)*unit<=width-2*inset+1e-6);
        assert.equal(view.bodyX,box.x+width/2);
      }
    }
    assert.equal(base.actions.walk,undefined);
  }finally{delete env.CQC_ZOMBIE_ARCHIVE;}
});

test('Rolling from heel to toe keeps contact without stretching a thigh, shin or boot',()=>{
  const {rows,atlas,solve}=walking;
  const steps=192;
  let walks=0,partial=0,skates=0;
  for(const [key,profile] of rows){
    const row=atlas.get(key);
    for(const [p,s] of [[profile,row.sheet],[profile.opposite,row.oppositeSheet]]){
      if(!p)continue;
      const {rig}=p,ground=s.cells.walk.pivot[1]*200;
      if(!rig[6].roll)continue;
      walks++;
      partial+=rig[5].filter(leg=>leg.length===2).length;
      if(rig[6].skates)skates++;
      const last=[null,null];
      let previous;
      for(let k=0;k<=steps;k++){
        const phase=k/steps,{body,joints}=solve(rig,phase,ground);
        assert.ok(Number.isFinite(body)&&(!k||Math.abs(body-previous)<.5),key);
        previous=body;
        for(const [i,{hx,hy,jx,jy,tx,ty,a,b,pitch,partial}] of joints.entries()){
          if(partial){
            assert.equal(key,'roster50__kaz_mgsv:oc-tuxedo-collection');
            assert.equal(i,0);
            assert.equal(tx,undefined);
            continue;
          }
          assert.ok(Math.abs(Math.hypot(jx-hx,jy-hy)-a)<1e-7,key);
          assert.ok(Math.abs(Math.hypot(tx-jx,ty-jy)-b)<1e-7,key);
          assert.ok((jx-hx)*(ty-hy)>(jy-hy)*(tx-hx),key);
          const time=(phase+(i?0:.5))%1;
          const tilt=pitch-rig[5][i][6]*Math.PI/180,points=rig[6].roll[i];
          let bottom=-Infinity,contact;
          for(let j=0;j<points.length;j+=2){
            const x=points[j],y=points[j+1];
            const depth=x*Math.sin(tilt)+y*Math.cos(tilt);
            if(depth<=bottom)continue;
            bottom=depth;
            contact={j,x:4*rig[0]*phase+tx+x*Math.cos(tilt)-y*Math.sin(tilt)};
          }
          const clearance=ground-(body+ty+bottom);
          if(rig[6].skates){
            const [radius]=rig[6].skates;
            assert.ok(Math.abs(4*rig[0]-6*Math.PI*radius)<1e-8,key);
            assert.ok(time>.6?clearance>0:Math.abs(clearance)<1e-7,key);
            continue;
          }
          if(time>.5){
            assert.ok(clearance>0,key);
            last[i]=null;
          }else{
            assert.ok(Math.abs(clearance)<1e-7,key);
            // Compare a fixed point on the sole only while that same
            // point bears the load. Contact moves along a curved boot.
            if(last[i]?.j===contact.j)assert.ok(Math.abs(last[i].x-contact.x)<.03,key);
            last[i]=contact;
          }
        }
      }
      assert.deepEqual(solve(rig,0,ground),solve(rig,-1,ground),key);
    }
  }
  assert.deepEqual({walks,partial,skates},{walks:1847,partial:1,skates:6});
});

test('Carried equipment and forearms have independent pivots and complete outlines',()=>{
  let sleeves=0,parts=0;
  for(const [key,profile] of walking.rows)for(const p of [profile,profile.opposite]){
    if(!p)continue;
    const {arms=[],gear=[]}=p.rig[6];
    // Two poses carry a mechanical tail with the second elbow. In those
    // two cells the arms turn the same way, at different amplitudes.
    if(['core__mistral:oc-tuxedo-archive','core__mistral:oc-furry-archive'].includes(key)){
      assert.equal(arms.length,2);
      assert.notEqual(arms[0][3],arms[1][3]);
      assert.ok(gear.some(g=>g[0]===arms[1][0]&&g[1]===arms[1][1]&&g[2]===arms[1][3]),key);
    }else assert.equal(new Set(arms.map(a=>Math.sign(a[3]))).size,arms.length,key);
    for(const arm of arms){
      assert.ok(arm[2]>0&&arm[3]&&arm.length>=10&&arm.length%2===0&&arm.every(Number.isFinite),key);
      sleeves++;
    }
    for(const part of gear){
      assert.ok(part[2]&&part.length>=9&&part.length%2===1&&part.every(Number.isFinite),key);
      parts++;
    }
  }
  assert.equal(sleeves,2291);
  assert.equal(parts,977);
  const tail=walking.rows.get('completion44__wanderer_bomber_44:oc-furry-archive').rig[6].gear;
  assert.equal(tail.length,1);
  assert.deepEqual([...tail[0].slice(0,3)],[72,127,-9]);
});

function* articulated(kind){
  for(const [key,{rig}] of walking.rows){
    const model=rig[6][kind];
    if(model)yield {key,rig,model,floor:walking.atlas.get(key).sheet.cells.walk.pivot[1]*200};
  }
}
function near(a,b,key){
  assert.ok(Math.abs(a-b)<1e-7,key);
}
function distance([x,y],[u,v]){
  return Math.hypot(u-x,v-y);
}

test('Walking sticks stay rigid and remain planted throughout the supporting stride',()=>{
  let count=0;
  for(const {key,rig,model,floor} of articulated('staff')){
    count++;
    const [ex,ey,gx,gy,fx,fy]=model;
    let previous;
    for(let i=0;i<=96;i++){
      const phase=i/96,{body}=walking.solve(rig,phase,floor);
      const lean=rig[6].balance[3]*(.017*Math.cos(phase*2*Math.PI)+.008*Math.sin(phase*4*Math.PI));
      const {x,y,hx,hy,tx,ty,handle}=walking.staffPose(rig,phase,floor,body,lean);
      near(Math.hypot(hx-x,hy-y),Math.hypot(gx-ex,gy-ey),key);
      near(hx+(fx-gx)*Math.cos(handle)-(fy-gy)*Math.sin(handle),tx,key);
      near(hy+(fx-gx)*Math.sin(handle)+(fy-gy)*Math.cos(handle),ty,key);
      if(phase>=.5){
        near(ty+body,floor-.75,key);
        const point=tx+4*rig[0]*phase;
        if(previous!==undefined)near(point,previous,key);
        previous=point;
      }
    }
  }
  assert.equal(count,16);
});

test('The 1,127 mechanical supports neither flip nor slip, including rolling axles',()=>{
  let total=0,bars=0;
  for(const {key,rig,model,floor} of articulated('metal')){
    const bends=model.legs.map(()=>[]);
    total+=model.legs.length;
    for(const leg of model.legs)bars+=leg.lengths.length;
    for(let k=0;k<96;k++){
      const phase=k/96;
      const {legs}=walking.metalPose(rig,phase,floor);
      let planted=0;
      for(const [id,{joints,t,spin}] of legs.entries()){
        const {lengths,step,axles}=model.legs[id];
        const [,duty,mid,sole,lift,,,depth]=step;
        assert.equal(joints.length,lengths.length+1,key);
        for(let j=1;j<joints.length;j++){
          const [x,y]=joints[j],[ax,ay]=joints[j-1];
          near(Math.hypot(x-ax,y-ay),lengths[j-1],key);
          if(j<lengths.length){
            const [bx,by]=joints[j+1];
            const side=Math.sign((x-ax)*(by-y)-(y-ay)*(bx-x));
            bends[id][j]??=side;
            assert.ok(side&&bends[id][j]===side,key);
          }
        }
        if(t<=duty||(axles&&!lift)){
          const [x,y]=joints.at(-1);
          near(y+sole+depth,floor,key);
          if(!depth)planted++;
          // The axle needs the wheel's travel as well as that of the hull.
          if(axles)near(x+4*rig[0]*phase-spin*2*rig[0]/Math.PI,mid,key);
          else near(x+4*rig[0]*t,mid+2*duty*rig[0],key);
        }
      }
      assert.ok(planted>0,key);
    }
  }
  assert.deepEqual({total,bars},{total:1127,bars:2643});
});

test('Contact stays in world space for articulated paws, hooves and tentacles',()=>{
  let total=0;
  for(const {key,rig,model,floor} of articulated('fauna')){
    const [,,,,stance,legs]=model;
    total+=legs.length;
    for(let i=0;i<96;i++){
      const phase=i/96,{chains}=walking.faunaPose(rig,phase,floor);
      let planted=0;
      for(const [id,{joints}] of chains.entries()){
        const [points,,start,mid,,depth]=legs[id],t=(phase+start)%1;
        for(let j=2;j<joints.length;j+=2){
          const q=3*(j/2-1);
          near(Math.hypot(joints[j]-joints[j-2],joints[j+1]-joints[j-1]),
            Math.hypot(points[q+3]-points[q],points[q+4]-points[q+1]),key);
        }
        if(t<=stance){
          near(joints.at(-2)+4*rig[0]*t,mid+2*rig[0]*stance,key);
          near(joints.at(-1),floor-depth,key);
          planted++;
        }
      }
      assert.ok(planted,key);
    }
  }
  assert.equal(total,247);
});

test('Crawling and seated movement load the painted knee, foot or hand',()=>{
  let count=0;
  for(const {key,rig,model,floor} of articulated('brace')){
    count++;
    const {knee,axis,limbs,seat}=model;
    for(let i=0;i<144;i++){
      const phase=i/144,{chains,center,parts}=walking.bracePose(rig,phase,floor);
      let contacts=0;
      function plant(point,x,h,start){
        const t=(phase+start)%1;
        if(t>.55)return;
        near(point[1],floor-h,key);
        near(point[0]+4*rig[0]*t,x+rig[0]*1.1,key);
        contacts++;
      }
      if(knee){
        const [u,v]=chains[0];
        near(distance(u,v),distance(axis,knee),key);
        plant(v,knee[0],knee[2],0);
      }else if(seat)plant(center,axis[0],axis[2],0);
      for(const [j,[,start,x,y,a,b,g,h,sole]] of limbs.entries()){
        const [u,v,w]=chains[j+Number(!!knee)];
        near(distance(u,v),Math.hypot(a-x,b-y),key);
        near(distance(v,w),Math.hypot(g-a,h-b),key);
        if(Number.isFinite(start))plant(w,g,sole,start);
        else assert.ok(parts[start],key);
      }
      assert.ok(contacts>0,key);
    }
  }
  assert.equal(count,4);
  for(const {key,rig,floor} of articulated('gown')){
    for(let k=0;k<96;k++){
      const {parts}=walking.gownPose(rig,k/96,floor);
      const [[x,y],[u,v],a]=parts.sleeve,[[hx,hy],destination]=parts.lift;
      near(destination[0],u+(hx-x)*Math.cos(a)-(hy-y)*Math.sin(a),key);
      near(destination[1],v+(hx-x)*Math.sin(a)+(hy-y)*Math.cos(a),key);
    }
  }
});

test('Wheel travel, control arms, pistons and talons stay in reach on the supplied planes',()=>{
  let manual=0,motor=0,pistons=0,talons=0;
  for(const {key,rig,model,floor} of articulated('propulse')){
    const {wheel,arm,grip,walker,talon}=model;
    if(wheel){
      if(grip)manual++;
      else motor++;
      assert.ok(Math.abs(4*rig[0]-2*Math.PI*wheel[2])<.00001,key);
    }
    if(walker)pistons+=walker.length;
    if(talon)talons+=talon.legs.length;
    for(let i=0;i<96;i++){
      const phase=i/96,t=phase*2*Math.PI;
      if(wheel){
        const {x,y,j,l,u,v,attached}=walking.propulseArms(model,t);
        near(Math.hypot(j-x,l-y),Math.hypot(arm[2]-arm[0],arm[3]-arm[1]),key);
        near(Math.hypot(u-j,v-l),Math.hypot(arm[4]-arm[2],arm[5]-arm[3]),key);
        if(attached){
          const [cx,cy,a,b,k=0]=wheel;
          const radius=(x,y)=>Math.hypot((x-cx-k*(y-cy))/a,(y-cy)/b);
          near(radius(u,v),radius(arm[4],arm[5]),key);
        }
      }
      if(walker){
        let contact=0;
        for(const leg of walker){
          const {tx,ty,planted}=walking.propulseStep(leg,t,rig[0]);
          if(!planted)continue;
          contact++;
          const p=phase+leg[4];
          near(tx+4*rig[0]*(p-Math.floor(p)),leg[2]+4*rig[0]*.295,key);
          near(ty,leg[3]+leg[5],key);
        }
        assert.ok(contact,key);
      }
      if(talon){
        const {steps}=walking.propulseTalonPose(talon,t,rig[0],floor);
        assert.ok(steps.some(q=>q.planted),key);
        for(const [j,{hx,hy,kx,ky,mx,my,tx,ty,level,planted}] of steps.entries()){
          const p=talon.legs[j].points;
          const points=[hx,hy,kx,ky,mx,my,tx,ty];
          for(let m=2;m<8;m+=2)near(Math.hypot(points[m]-points[m-2],points[m+1]-points[m-1]),
            Math.hypot(p[m]-p[m-2],p[m+1]-p[m-1]),key);
          if(planted)near(level,floor-.34,key);
        }
      }
    }
  }
  assert.deepEqual({manual,motor,pistons,talons},{manual:11,motor:6,pistons:12,talons:10});
});

test('Moving parts never sample a neighbouring atlas cell or leak a transform',()=>{
  const noop=()=>{};
  let depth=0,painted=0;
  const c={
    moveTo:noop,lineTo:noop,clip:noop,beginPath:noop,closePath:noop,fill:noop,stroke:noop,
    rect:noop,arc:noop,ellipse:noop,rotate:noop,translate:noop,transform:noop,scale:noop,
    save(){depth++;},restore(){assert.ok(depth>0);depth--;},
    drawImage({x,y,w,h,key},a,b,width,height,...dest){
      assert.ok(width>0&&height>0&&dest.length===4&&dest.every(Number.isFinite),key);
      assert.ok(a>x+.99&&b>y+.99&&a+width<x+w-.99&&b+height<y+h-.99,key);
      painted++;
    }
  };
  let frames=0;
  for(const [key,record] of walking.rows){
    const row=walking.atlas.get(key);
    for(const [p,s] of [[record,row.sheet],[record.opposite,row.oppositeSheet]]){
      if(!p)continue;
      const [x,y,w,h]=p.rect;
      const frame={rect:p.rect,pivot:s.cells.walk.pivot};
      for(const cycle of [-.63,3.8]){
        painted=0;
        walking.draw(c,{x,y,w,h,key},frame,p.rig,cycle,.71,null);
        assert.equal(depth,0,key);
        assert.ok(painted>0,key);
        frames++;
      }
    }
  }
  assert.equal(frames,4922);
});
