import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function bench(){
  let now=0;
  const game=vm.createContext({performance:{now:()=>now}});
  for(const name of ['gestes','repliques','sprite-renderer','cadence','transfert','rituels-match','provocation']){
    const file=new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url);
    vm.runInContext(readFileSync(file,'utf8'),game,{filename:name+'.js'});
  }
  const {CQC_RITUELS_MATCH:R,CQC_COMBAT_SPRITES:S}=game;
  // A one-cell fixture keeps every change of posture independent of
  // animation from the atlas. Use the same action resolver as the game.
  const hash='1'.repeat(64),entries=new Map(),sample=[];
  const names=['idle','guard','walk','crouch','hit','ko','attack','recover'];
  function entry(uid){
    if(!entries.has(uid)){
      const actions=Object.fromEntries(names.map((name,i)=>[name,{fps:8,loop:true,frames:[{
        file:'assets/combat-sprites/'+uid+'/right-v1.png',sha256:hash,
        rect:[i*200,0,200,200],pivot:[.5,1]
      }]}]));
      entries.set(uid,{uid,actions,facing:1,mirror:true,review:{status:'approved'},
        actionMap:{light:'attack',utility:'recover'}});
    }
    return entries.get(uid);
  }
  const draw=(c,f,x,y,face,scale,pose)=>{sample.push(pose);return true;};
  game.CQC_COMBAT_SPRITES={...S,getEntry:entry,getPlayableEntry:entry,draw,
    status:()=>({ready:true}),drawFitted:(c,f,box,face,pose)=>draw(c,f,0,0,face,1,pose)};
  function picture(f,face,type,t,reduced=false,extra=0){
    sample.length=0;
    assert.ok(R.drawActor({},{f,face,slot:0},320,568,1,type,t,reduced,extra),f.uid+' '+type+' '+t);
    assert.equal(sample.length,1);
    return sample[0];
  }
  return {game,R,entry,picture,sample,time:value=>now=value};
}

test('Each score keeps its own drawings at the cut and articulates the held exposure',()=>{
  const {game,R,picture}=bench(),motifs=new Set();
  const profiles=game.CQC_GESTES,f={uid:'fixture'};
  // Run each score against the same controlled drawing, including
  // profiles whose real publication is pinned to particular files.
  game.CQC_GESTES={};
  for(const [uid,row] of Object.entries(profiles)){
    game.CQC_GESTES.fixture=row;
    const face=motifs.size%2?-1:1;
    motifs.add(row[1]);
    for(const type of ['intro','provocation','victoire','defaite','nul','ko','resultat']){
      const track=R.beats(f,type);
      let moving=false;
      for(const {start,end,code} of track){
        const age=Math.floor((start+end)/2);
        for(const t of [start,end-1])assert.equal(picture(f,face,type,t).ritual,undefined);
        const {ritual,inMatch,entityKey,...frame}=picture(f,face,type,age);
        assert.equal(inMatch,true);
        assert.deepEqual(frame,{...R.pose(f,face,type,age)});
        assert.equal(picture(f,face,type,age,true).ritual,undefined);
        if(code==='k'){assert.equal(ritual,undefined);continue;}
        if(!ritual)continue;
        moving=true;
        const {tilt,arm,nod,drop}=ritual;
        assert.ok(Math.abs(tilt)<=5.5&&Math.abs(arm)<=10&&Math.abs(nod)<=4&&drop>=0&&drop<=3.8,uid);
        assert.deepEqual(picture(f,-face,type,age).ritual,ritual);
      }
      assert.ok(moving,uid+' '+type);
    }
    for(const type of ['selection','retrait','repos','auSol','final']){
      assert.equal(picture(f,face,type,Math.floor(R.durations[type]/2)).ritual,undefined);
    }
  }
  assert.equal(motifs.size,24);
});

test('The registered cell is sampled through separate masks and unknown sources stay whole',()=>{
  const {game,R,entry,picture}=bench(),uid='core__meryl_mgs1',e=entry(uid);
  const pose=picture({uid},1,'intro',20),cell=e.actions.idle.frames[0];
  assert.ok(pose.ritual);
  const draw=(actor=e,frame=cell,view=pose)=>R.articulate(c,actor,frame,image,1,view);
  const image={},draws=[];
  let depth=0,clips=0;
  const c=new Proxy({save(){depth++;},restore(){assert.ok(depth>0);depth--;},clip(){clips++;},
    drawImage(source,...args){
      assert.equal(source,image);
      assert.deepEqual(args.slice(0,4),cell.rect);
      assert.ok(clips>(draws.at(-1)||0));
      draws.push(clips);
    }},{get:(target,key)=>target[key]||((...args)=>assert.ok(args.every(Number.isFinite)))});
  assert.equal(draw(),false);
  game.CQC_CADENCE.register([[cell.sha256,1,'roll',[...cell.rect,[100,113,22],[96,51,60,130],[136,81,62,107]]]]);
  assert.equal(draw({...e,pixelArt:true}),false);
  assert.equal(draw({...e,costumeParts:{}}),false);
  for(const override of [{ko:true},{getup:true},{inMatch:false},{reducedMotion:true},{ritual:null}]){
    assert.equal(draw(e,cell,{...pose,...override}),false);
  }
  assert.equal(draw(e,{...cell,sha256:'2'.repeat(64)}),false);
  assert.equal(draw(e,{...cell,rect:[200,0,200,200]}),false);
  assert.equal(draw(e,{...cell,clipPolygon:[[0,0],[1,0],[1,1]]}),false);
  assert.equal(draws.length,0);
  assert.ok(draw());
  assert.equal(draws.length,4);
  assert.equal(depth,0);
});

test('First entrance reaches the first input frame without rewinding the mechanism',()=>{
  const {game,R,sample}=bench(),f={uid:'completion__mk2_mgs4'};
  const actor={f,face:1,slot:0};
  game.CQC_PASS18_MACHINES={hasComposite:()=>true,ready:()=>true,motionContext:()=>null,
    drawPlayable(...args){sample.push(args.at(-1));return true;}};
  for(const round of [1,2]){
    const duration=round===1?100:90;
    const s={round,phase:'intro',a:actor};
    let previous=-1;
    for(let age=0;age<duration;age++){
      s.phaseT=duration-age;
      assert.ok(R.actor({},s,actor,0,0,1,y=>y,false));
      const {frame,cueLevel}=sample.at(-1);
      assert.ok(frame>previous);
      assert.ok(cueLevel>=0&&cueLevel<=1);
      if(age<90)assert.equal(frame,R.machinePose(f,1,'intro',age).frame);
      if(age===99)assert.equal(cueLevel,0);
      previous=frame;
      assert.ok(R.actor({},s,actor,0,0,1,y=>y,true));
      assert.equal(sample.at(-1).frame,R.machinePose(f,1,'intro',0,true).frame);
    }
    s.phase='fight';
    assert.equal(R.actor({},s,actor,0,0,1,y=>y,false),false);
  }
});

test('Result waits for the selected art, freezes over pause and resets for a new match',()=>{
  const {game,R,sample,time}=bench();
  const c=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})});
  const canvas={width:860,height:230,getContext:()=>c};
  const match={finished:true,winner:0,a:{f:{uid:'core__meryl_mgs1'},slot:0,life:100},
    b:{f:{uid:'core__olga_mgs2'},slot:1,life:0}};
  const initial=structuredClone(match);
  const show=(t,paused=false)=>{time(t);R.result(canvas,match,false,paused);};
  show(0);assert.equal(sample.length,2);
  assert.equal(sample[1].ko,true);
  show(100);assert.equal(sample.length,4);
  show(200,true);show(800,true);show(1000);
  assert.equal(sample.length,4);
  show(1020);assert.equal(sample.length,6);
  assert.deepEqual(match,initial);
  const again=structuredClone(match);
  const sprites=game.CQC_COMBAT_SPRITES,status=sprites.status;
  sprites.status=()=>({ready:false,states:['loading']});
  R.result(canvas,again,true);
  assert.equal(canvas.hidden,true);
  sprites.status=status;
  R.result(canvas,again,true);
  assert.equal(canvas.hidden,false);
  assert.equal(sample.length,8);
  assert.equal(sample[6].ritual,undefined);
  R.result(canvas,again,true);
  assert.equal(sample.length,8);
});

test('Only Elsie’s two verified cells pivot the cap and both cords above the collar',()=>{
  const uid='npc53__elsie_frances_acid';
  const {game,R,entry,picture}=bench(),e=entry(uid);
  for(const [side,face,sha256,rect,body] of [
    ['left',-1,'d1a5abeabe9f51761cf8e65264deda2934ee087d4f0c37bf41c3effad4ad5a7d',[100,19,169,327],[97,113,31,[],42]],
    ['right',1,'159118635365e0f2eb2bd5dd005fe80bbace81f2e8977e939be47e50a55cccf6',[97,16,155,302],[101,103,25,[],50]]
  ]){
    const file='assets/combat-sprites-pass18/'+uid+'/'+side+'-v1.png';
    const frame={file,sha256,rect,pivot:[.5,1]},image={};
    const pose=picture({uid},face,'victoire',27);
    game.CQC_CADENCE.register([[sha256,face,'roll',[...rect,body]]]);
    const angles=[],draws=[];
    let depth=0,clips=0;
    const c=new Proxy({save(){depth++;},restore(){assert.ok(depth>0);depth--;},
      clip(){clips++;},rotate(angle){assert.ok(Number.isFinite(angle));angles.push(angle);},
      drawImage(source,...args){
        assert.equal(source,image);
        assert.deepEqual(args.slice(0,4),rect);
        assert.ok(clips>(draws.at(-1)||0));
        draws.push(clips);
      }},{get:(target,key)=>target[key]||((...args)=>assert.ok(args.every(Number.isFinite)))});
    const paint=(actor=e,cell=frame,p=pose)=>R.articulate(c,actor,cell,image,1,p);
    assert.ok(paint());
    assert.equal(depth,0);
    assert.equal(draws.length,5);
    assert.equal(angles.length,4);
    assert.ok(angles.slice(1).every(angle=>angle&&Math.abs(angle)<=Math.PI/36));
    assert.notEqual(angles[2],angles[3]);
    draws.length=0;
    assert.equal(paint(e,frame,{...pose,reducedMotion:true}),false);
    assert.equal(paint(e,{...frame,sha256:'2'.repeat(64)}),false);
    assert.equal(paint(e,{...frame,rect:[0,0,rect[2],rect[3]]}),false);
    assert.equal(draws.length,0);
    assert.ok(paint({...e,uid:'fixture'}));
    assert.equal(draws.length,2);
    assert.equal(depth,0);
  }
});
