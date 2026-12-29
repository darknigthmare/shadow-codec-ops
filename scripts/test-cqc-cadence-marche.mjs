import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const env=createContext({});
env.window=env;
const run=name=>runInContext(read('src/cqc-'+name+'.js'),env,{filename:name+'.js'});
for(const name of ['gestes','bruitages','cadence','cadence-reperes','cadence-repos','cadence-machine','cadence-machine-data'])run(name);
const {CQC_CADENCE:body,CQC_CADENCE_MACHINE:machines,CQC_BRUITAGES:audio}=env;
const load=Object.freeze({tilt:1.75,nod:-1.6,drop:1.1,arm:3});
let native,supplement,cells;
env.CQC_CADENCE_MACHINE={...machines,register(rows,append){
  if(append){supplement=rows;assert.equal(machines.register(rows,true),true);}
  else{native=rows;machines.register(rows);}
}};
run('cadence-machine-native');

// A rigid local transform can move the jacket. The first draw must still
// be the original legs, in the unmodified coordinates of the chosen cell.
function canvas(){
  const stack=[],images=[];
  let a=1,b=0,c=0,d=1,x=0,y=0;
  const state=()=>[a,b,c,d,x,y];
  return {images,state,locks:0,
    getTransform:state,
    setTransform(m){this.locks++;[a,b,c,d,x,y]=m;},
    save(){stack.push(state());},restore(){[a,b,c,d,x,y]=stack.pop();},
    beginPath(){},closePath(){},moveTo(){},lineTo(){},arc(){},rect(){},clip(){},
    translate(u,v){x+=a*u+c*v;y+=b*u+d*v;},
    scale(u,v){a*=u;b*=u;c*=v;d*=v;},
    rotate(t){
      const co=Math.cos(t),si=Math.sin(t);
      [a,b,c,d]=[a*co+c*si,b*co+d*si,c*co-a*si,d*co-b*si];
    },
    drawImage(_,sx,sy,sw,sh,u,v,w,h){
      const pose=[sx,sy,sw,sh,x+a*u+c*v,y+b*u+d*v,a*w,b*w,c*h,d*h];
      assert.ok(pose.every(Number.isFinite));
      images.push(pose);
    }};
}
function trace(){
  const poses=[];
  for(const [sha256,kind,...rows] of native)for(const row of rows){
    const c=canvas(),frame={sha256,rect:row.slice(0,4)},model={kind,width:200*row[2]/row[3]};
    assert.ok(machines.paint(c,{frame,model,velocity:load,sample(){c.images.push(c.state());}}));
    poses.push(c.images);
  }
  return poses;
}
const baseline=trace();
env.CQC_CADENCE={...body,register(rows,restOnly){
  assert.equal(restOnly,true);
  cells=rows;
  for(const [sha256,,, ...frames] of rows)for(const row of frames){
    assert.equal(body.lookup({sha256,rect:row.slice(0,4)}),null);
  }
  body.register(rows,true);
}};
run('cadence-marche');
const walk=env.CQC_CADENCE_MARCHE;

test('Les deux duels chargent les appuis après les assemblages natifs',()=>{
  for(const module of ['core-v032','unified-versus-v055']){
    const html=read('modules/'+module+'.html');
    const scripts=[...html.matchAll(/<script src="\.\.\/src\/cqc-([^"]+)\.js"/g)].map(m=>m[1]);
    const i=scripts.indexOf('cadence-marche');
    assert.ok(i>0);
    assert.equal(scripts.lastIndexOf('cadence-marche'),i);
    for(const name of ['cadence','cadence-reperes','cadence-repos','cadence-machine-native']){
      assert.ok(scripts.includes(name)&&scripts.indexOf(name)<i);
    }
  }
});

test('Les 32 appuis supplémentaires préservent les 735 dessins mécaniques et animaux existants',()=>{
  assert.equal(baseline.length,735);
  assert.equal(supplement.reduce((n,[,,...rows])=>n+rows.length,0),32);
  assert.deepEqual(trace(),baseline);
  const [sha,kind,row]=supplement[0],fresh=[-1,...row.slice(1)];
  assert.equal(machines.register(supplement,true),false);
  assert.equal(machines.register([['absent',kind,row]],true),false);
  assert.equal(machines.register([[sha,kind+'?',fresh]],true),false);
  assert.equal(machines.register([[sha,kind,fresh,row]],true),false);
  assert.equal(machines.register([[sha,kind,fresh,fresh]],true),false);
  assert.equal(machines.register([[sha,kind,fresh],[sha,kind,fresh]],true),false);
  assert.equal(machines.paint(canvas(),{frame:{sha256:sha,rect:fresh.slice(0,4)},model:{kind,width:200},
    velocity:load,sample(){assert.fail('ajout partiel');}}),false);
  assert.deepEqual(trace(),baseline);
});

test('Les semelles des 585 nouvelles cases restent sur leurs pivots et les attaques les ignorent',()=>{
  const keys=new Set();
  for(const [sha256,sign,kind,...rows] of cells)for(const row of rows){
    assert.match(sha256,/^[a-f0-9]{64}$/);
    const rect=Object.freeze(row.slice(0,4)),frame=Object.freeze({sha256,rect,pivot:[.37,.96]});
    const key=sha256+'/'+rect;
    assert.ok(!keys.has(key));keys.add(key);
    const model=body.lookup(frame);
    assert.ok(model.restOnly&&model.kind===kind&&model.sign===sign);
    const c=canvas(),factor=200/rect[3],w=rect[2]*factor;
    assert.equal(body.draw(c,{}, {frame},{},factor,{animationActive:true}),false);
    assert.ok(walk.paint(c,frame,{},factor,{},load));
    assert.deepEqual(c.state(),[1,0,0,1,0,0]);
    assert.ok(c.images.length>=2);
    assert.equal(c.locks,1,key);
    const lower=[...rect,-.37*w,-.96*200,w,0,0,200];
    assert.ok(c.images[0].every((n,i)=>Math.abs(n-lower[i])<1e-8),key);
    for(const image of c.images)assert.ok(rect.every((n,i)=>image[i]===n));
  }
  assert.equal(keys.size,585);
});

const entry=Object.freeze({uid:'core__meryl_mgs1'});
const gait=(n,fps,sha256='default')=>Object.freeze({frames:Array.from({length:n},()=>({sha256})),fps,loop:true});
const pose=(speed=4.5)=>({walk:true,nativeSpriteMotion:{worldX:400,velocityX:speed,nativeWorldScale:1.12}});
function sample(clip,time,p=pose(),face=1,actor=entry){
  const index=Math.floor(time*clip.fps)%clip.frames.length;
  return walk.sample(actor,clip,{action:'walk',index,frame:clip.frames[index]},p,face,time);
}
test('Les appuis partagent le repère du son et les épaules suivent le sens du pas',()=>{
  const clips=[gait(2,7),gait(3,9),gait(4,8),gait(4,10),
    gait(2,7,'a81ccbf5934576ff52712ad7c5a38f89f9220f42bec52f2ce9c1a388fa8be80d'),
    gait(3,9,'b3896cbcebac15a050eb0939ef3e77cabbf0563d1c95cb05190823ef7252e9cc'),
    gait(4,10,'3d4d191df2e703ed3f4c0e390748d263c6e77f32ce79d7ea49c1b7b1167649e5')];
  assert.deepEqual(clips.map(audio.plantIndex),[1,2,0,0,0,1,1]);
  for(const clip of clips){
    const n=clip.frames.length,plant=audio.plantIndex(clip),poses=new Set();
    for(let tick=0;tick<Math.ceil(n*60/clip.fps);tick++){
      const time=tick/60,forward=sample(clip,time),reverse=sample(clip,time,pose(-4.5));
      assert.ok(Object.values(forward).every(Number.isFinite));
      assert.deepEqual(sample(clip,time,pose(-4.5),-1),forward);
      assert.equal(forward.tilt,-reverse.tilt);assert.equal(forward.drop,reverse.drop);
      assert.deepEqual(sample(clip,time),forward);
      poses.add(JSON.stringify(forward));
    }
    assert.equal(poses.size,n*(clip.fps>=9?3:4));
    const heavy=sample(clip,plant/clip.fps);
    const light=sample(clip,(plant+(n===4?1:n/2))/clip.fps);
    assert.ok(heavy.drop>light.drop);
  }
});

test('Un arrêt, une esquive, un tir ou une réduction de mouvement rendent la main au dessin natif',()=>{
  const clip=gait(2,7);
  for(const extra of [{walk:false},{motion:false},{reducedMotion:true},{jump:true},{dash:true},
    {guard:true},{getup:true},{hit:true},{ko:true},{crouch:true},{attack:true},{animationActive:true},
    {moveSlot:'special'},{versusMove:{}},{versusAttack:{}},{machineAim:{}},{evade:true},{dodge:true},
    pose(0),pose(NaN),{nativeSpriteMotion:undefined},{nativeSpriteMotion:{velocityX:5}}]){
    assert.equal(sample(clip,.23,{...pose(),...extra}),undefined);
  }
  for(const blocked of [gait(1,7),{...clip,loop:false},{...clip,fps:0}]){
    assert.equal(sample(blocked,.23),undefined);
  }
  for(const flag of ['pixelArt','costumeParts']){
    assert.equal(sample(clip,.23,pose(),1,{...entry,[flag]:true}),undefined);
  }
  const cue={...pose(),ritual:load,motion:false};
  assert.equal(sample(clip,.23,cue),undefined);
  assert.equal(sample(clip,.23,{...cue,inMatch:true}),load);
  assert.equal(sample(clip,.23,{...cue,inMatch:true,reducedMotion:true}),undefined);
  assert.equal(walk.sample(entry,clip,{action:'walk',index:0,frame:clip.frames[0]},pose(),1,.23),undefined);
});

test('Les boîtes restent sur les bottes des porteurs et refusent de pencher pendant un tir',()=>{
  run('pass35-pw-box-articulation');
  const box=env.CQC_PASS35_PW_BOX_ARTICULATION;
  const actors=new Set();
  for(const row of box.layouts()){
    if(row.ko)continue;
    const [file,r]=row.key.split('#');
    const frame={file,sha256:row.sha256,rect:r.split(',').map(Number),pivot:row.sourcePivot};
    for(const uid of row.uids){
      const parts=pose=>{
        const c=canvas();
        assert.ok(box.drawSourceParts(c,{entry:{uid},image:{},frame,pose,requested:'walk',factor:1,walkMotion:load}));
        return c.images;
      };
      const quiet=parts({walk:true}),armed=parts({walk:true,boxFireAge:1});
      assert.equal(quiet.length,2);
      assert.equal(armed.length,1);
      assert.deepEqual(quiet[0],armed[0]);
      assert.notDeepEqual(quiet[1],quiet[0]);
      actors.add(uid);
    }
  }
  assert.equal(actors.size,box.ids.length);
});

test('Core distingue la marche du dash sans modifier son temps ni sa vitesse',()=>{
  run('pass16-core-sprites');
  let last;
  env.CQC_COMBAT_SPRITES={has:()=>true,draw(c,f,x,y,face,scale,pose){last=pose;return true;}};
  const actor={id:'meryl_mgs1',slot:0,x:415,vx:-13,speed:5.1,health:600,vigilance:500,
    input:{left:true},animFrame:7,facing:-1};
  const render=animKey=>{
    assert.ok(env.CQC_PASS16_CORE_SPRITES.drawActor(canvas(),{...actor,animKey},50,{phase:'fight'}));
    assert.equal(last.actionTime,7/60);
    return last;
  };
  const walk=render('walkForward');
  assert.equal(walk.nativeSpriteMotion.velocityX,-5.1);
  assert.ok(sample(gait(2,7),7/60,walk,-1));
  const dash=render('dash');
  assert.equal(dash.nativeSpriteMotion.velocityX,-13);
  assert.equal(sample(gait(2,7),7/60,dash,-1),undefined);
});

test('Une planche commune suit la direction du dessin même quand ses repères partagent un axe',()=>{
  const examples=[
    ['28adc4be6104af6e0f65a82798cffde9604d70771d712d58b821cd79d09a1279',[707,6,431,676],-1],
    ['5ba44746568f75de53641cf528795f579a80f17d6007cba8b1d0c9df5cad854d',[117,11,401,650],1]
  ];
  for(const [sha256,rect,side] of examples){
    const c=canvas(),frame={sha256,rect,pivot:[.54,.998]};
    assert.ok(body.lookup(frame));
    assert.ok(walk.paint(c,frame,{},200/rect[3],{},load,side));
    assert.equal(c.images[0][7],0);
    assert.equal(Math.sign(c.images[1][7]),side);
  }
});
