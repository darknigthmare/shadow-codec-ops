import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const versus=read('modules/unified-versus-v055.html');
const h=createContext({});
h.window=h;
for(const name of ['impacts','eclats-fin'])runInContext(read('src/cqc-'+name+'.js'),h);
const accents=h.CQC_ECLATS_FIN;

function brush(){
  const ink=[],stack=[];
  const c={ink,globalAlpha:1,save(){stack.push(c.globalAlpha);},
    restore(){assert(stack.length);c.globalAlpha=stack.pop();},
    balanced(){assert.equal(stack.length,0);assert.equal(c.globalAlpha,1);}};
  for(const name of ['translate','rotate','scale','moveTo','lineTo','quadraticCurveTo','rect','arc','ellipse',
    'beginPath','closePath','clip','stroke','strokeRect','fill','fillRect','createRadialGradient','createLinearGradient']){
    c[name]=(...a)=>{
      assert(a.every(Number.isFinite));
      assert(c.globalAlpha>=0&&c.globalAlpha<=1);
      ink.push([name,...a,c.globalAlpha]);
      if(name.startsWith('create'))return {addColorStop(){}};
    };
  }
  c.fillText=()=>{};
  return c;
}
const draw=(phase,u=.3,options={})=>{
  const c=brush();
  const scene={fin:{phases:['enter',phase,'finish','pose'],family:'ballistic'},phase,t:(1+u)/4,
    dir:1,ax:600,vx:760,vy:568,winner:{uid:'w'},loser:{uid:'l'},zoom:1,col:'#ffb861',
    noFlash:false,reducedMotion:false,spray:true,...options};
  const snap=JSON.stringify(scene);
  const done=accents.draw(c,scene);
  assert.equal(JSON.stringify(scene),snap);c.balanced();
  return {ink:c.ink,done};
};
const marks=ink=>ink.filter(([k])=>['stroke','fill','strokeRect','fillRect'].includes(k));
const glow=ink=>ink.some(([k])=>k==='createRadialGradient');

test('each active beat moves on its own clock and repeats at the same tick',()=>{
  const names=('aim mark steady lock scan bait stalk approach dash advance flank retreat lure grapple restrain disarm secure '+
    'extract counter throw shot volley barrage impact confirm crush takedown core charge focus ignite lift orbit distort '+
    'release howl arc overload jam disable stun deal chain costlock discard crosscut pounce fracture freeze sheath arm '+
    'plant place trigger blast inferno sweep shatter fall drop shutdown clear embers mist repair').split(' ');
  for(const name of names){
    const a=draw(name,.25);
    assert(a.done&&marks(a.ink).length,name);
    assert.deepEqual(draw(name,.25),a,name);
    assert.notDeepEqual(draw(name,.58).ink,a.ink,name);
  }
  for(const name of ['fade','pose','unknown']){
    const q=draw(name);assert.equal(q.done,false);assert.equal(marks(q.ink).length,0);
  }
  for(const data of [{t:NaN},{t:.96},{dir:0},{zoom:0},{fin:null},{loser:null}]){
    assert.equal(draw('aim',.4,data).done,false);
  }
});

test('quiet and reduced effects omit luminous pulses and keep their local pose steady',()=>{
  assert(glow(draw('impact').ink));
  assert(!glow(draw('impact',.3,{noFlash:true}).ink));
  for(const name of ['aim','orbit','counter','impact','deal','charge','blast','arc','restrain']){
    const a=draw(name,.12,{reducedMotion:true});
    assert(!glow(a.ink));assert.deepEqual(draw(name,.93,{reducedMotion:true}),a,name);
  }
  for(const name of ['blast','deal','shatter','shutdown']){
    assert(marks(draw(name,.45,{spray:false}).ink).length<marks(draw(name,.45).ink).length);
  }
});

test('the scene transform follows the winner, a lifted body and the current camera',()=>{
  const calls=[];
  h.CQC_PASS19_WORLD_SCALE={worldBounds(f,point,side){calls.push([f.uid,side]);return {width:160,height:200};}};
  const shifts=ink=>ink.filter(([k])=>k==='translate');
  const focus={zoom:.625,vx:520,ax:680,dir:-1};
  const floor=draw('orbit',.25,focus).ink;
  assert.deepEqual(calls,[['w',-1],['l',1]]);
  const gain=floor.find(([k])=>k==='scale');
  assert(gain[1]===-gain[2]&&gain[2]>0);
  assert.equal(shifts(floor)[0][1],680);
  const raised=draw('orbit',.25,{...focus,vy:424}).ink;
  const delta=(shifts(floor)[1][2]-shifts(raised)[1][2])*gain[2];
  assert(Math.abs(delta-144)<1e-6);
  const clip=floor.find(([k])=>k==='rect');
  assert.equal(clip[2]+clip[4],568);
  assert.equal(568-clip[4]*focus.zoom,132);
  delete h.CQC_PASS19_WORLD_SCALE;
});

test('a closing grip drops with the directional KO cell from the current costume',()=>{
  const loser={uid:'l',costume:'alternate'};
  const targetPose={ko:true,actionTime:.54};
  const cell={file:'ko',rect:[0,0,180,90],pivot:[.5,.9]};
  const ko={frames:[cell]};
  h.CQC_COMBAT_SPRITES={
    getPlayableEntry(uid,f){
      assert.equal(uid,loser.uid);assert.equal(f.costume,loser.costume);
      return {baseFrameHeight:200,sourceFrameHeights:{ko:270},facing:1,
        actions:{},oppositeActions:{ko}};
    },
    selectFrame(entry,pose){
      assert.equal(entry.actions.ko,ko);assert.deepEqual(pose,targetPose);
      return {action:'ko',frame:cell};
    }
  };
  try{
    const q=draw('extract',.5,{targetPose,loser});
    const origin=q.ink.filter(([k])=>k==='translate')[1];
    const scale=q.ink.find(([k])=>k==='scale')[2];
    assert(Math.abs(origin[2]*scale+200*1.17*.5*81/270)<1e-6);
  }finally{delete h.CQC_COMBAT_SPRITES;}
});

test('fire, claw and deck accents change shape between successive beats',()=>{
  for(const [a,b] of [['sweep','inferno'],['pounce','takedown'],['chain','costlock']]){
    assert.notDeepEqual(draw(a).ink,draw(b).ink);
  }
});

test('repair stays with the winner and different volleys retain their own material',()=>{
  const family=(family,phases=['aim','volley','impact','pose'])=>({fin:{family,phases}});
  const fx=kind=>draw('volley',.25,family(kind)).ink;
  for(const kind of ['cqc','beast','mechanical','sniper'])assert.notDeepEqual(fx('ballistic'),fx(kind));
  const lock=draw('lock',.25,family('mechanical',['scan','lock','repair','pose']));
  assert(lock.ink.filter(([k])=>k==='translate')[1][1]<60);
  const q=h.CQC_IMPACTS;
  delete h.CQC_IMPACTS;
  try{assert(marks(draw('impact').ink).length);}finally{h.CQC_IMPACTS=q;}
});

const stage=runInContext('(()=>{'+versus.slice(versus.indexOf('function familyColor46('),
  versus.indexOf('function openFinishers46('))+';return drawFinisher46;})()',h);
function render({native=false,present=true,cinema=true,quiet=true,reduced=false,age=.31}={}){
  const c=brush(),poses=[],fx=[],body={a:{f:{uid:'w'}},b:{f:{uid:'l'}},frame:73,options:{noFlash55:quiet}};
  const fin={phases:['aim','volley','impact','pose'],family:'ballistic',name:'test'};
  Object.assign(h,{state:body,finishScene46:{frame:age*100,duration:100,winner:0,loser:1,fin},
    $:()=>({getContext:()=>c}),shorten45:(c,s)=>s,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
    finishSettings46:{mode:cinema?'cinematic':'quick'},drawStage(){},stageMotionReprise:()=>!reduced,
    CQC_RITUELS_MATCH:{finish:(c,f,d,x,y,t,p,pose)=>pose},
    CQC_PASS10_COMBAT_FIDELITY:{finisherPose(){},hasSourceFinisher:()=>native},
    CQC_ECLATS_FIN:present?{draw(c,s){fx.push(s);accents.draw(c,s);},matte:accents.matte}:undefined,
    drawFighter(c,...args){poses.push(JSON.stringify(args));if(poses.length===2)c.ink.length=0;}});
  const snap=JSON.stringify(body);stage();c.balanced();
  assert.equal(poses.length,2);assert.equal(JSON.stringify(body),snap);
  assert(!c.ink.some(([k,x,y,w,z])=>k==='fillRect'&&!x&&!y&&w===1280&&z===720));
  return {poses,fx,ink:c.ink};
}
test('the live victory path preserves native finishes and poses with or without the optional module',()=>{
  assert(versus.includes('src/cqc-eclats-fin.js'));
  const current=render({reduced:true}),authored=render({native:true}),bare=render({present:false});
  assert.equal(current.fx.length,1);assert(current.fx[0].reducedMotion&&current.fx[0].noFlash);
  assert.equal(authored.fx.length,0);assert.equal(bare.fx.length,0);
  assert.deepEqual(current.poses,authored.poses);assert.deepEqual(current.poses,bare.poses);
});

test('cinematic bars are stationary, below the title and outside the central action',()=>{
  const bands=ink=>ink.filter(([k,x,y,w])=>k==='fillRect'&&x===0&&w===1280&&y>=120);
  const a=bands(render({age:.17}).ink),b=bands(render({age:.71,quiet:false,native:true}).ink);
  assert.deepEqual(a,b);assert.equal(a.length,2);
  assert(a[0][2]+a[0][4]<=210&&a[1][2]>=600);
  assert.equal(bands(render({cinema:false}).ink).length,0);
});
