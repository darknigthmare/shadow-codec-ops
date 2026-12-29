import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Drive the public selector with a frame clock. Record the canvas clip and
// opacity at each actual draw call, without depending on a GPU or PNG decode.
function selector(sheet){
  let now=0,motion=true,frames=[];
  const layers=new Set(),calls=[],timers=new Set();
  const noop=()=>{};
  const host={offsetWidth:288,append:n=>layers.add(n)};
  function node(){
    return {dataset:{},style:{setProperty:noop},parentElement:host,width:288,height:431,
      offsetWidth:288,setAttribute:noop,removeAttribute:noop,getAnimations:()=>[],
      remove(){layers.delete(this)},animate:noop,cloneNode:node,
      getContext(){
        return {canvas:this,globalAlpha:1,drawImage:noop,clearRect:noop,fillRect:noop,translate:noop,
          createRadialGradient:()=>({addColorStop:noop}),beginPath:noop,clip:noop,
          rect(x,y,w,h){this.range=[y,y+h]},save(){},restore(){this.range=null}};
      }};
  }
  const screen={classList:{contains:()=>false},querySelectorAll:()=>[],animate:noop};
  const elements={selectScreen:screen};
  for(const id of ['p1Portrait','p2Portrait']){
    elements[id]=Object.assign(node(),{id,dataset:{artState:'ready'}});
  }
  function drawFitted(c,f,box,face,pose){
    const {dataset,height}=c.canvas;
    calls.push({uid:f.uid,costume:f.costume,face,pose,alpha:c.globalAlpha,range:c.range||[0,height],
      style:dataset.style,duration:dataset.duration});
    return true;
  }
  const context=vm.createContext({
    performance:{now:()=>now},requestAnimationFrame:fn=>frames.push(fn),
    setTimeout(fn,delay){const task={fn,at:now+delay};timers.add(task);return task},
    clearTimeout:task=>timers.delete(task),queueMicrotask:noop,addEventListener:noop,
    MutationObserver:class{observe(){}},matchMedia:()=>({addEventListener:noop}),
    document:{getElementById:id=>elements[id],createElement:node,addEventListener:noop},
    CQC_COMBAT_SPRITES:{getEntry:()=>null,previewGeometry:()=>null,drawFitted},
    CQC_PASS18_MACHINES:{hasComposite:f=>!!f.machine,physical:noop,bounds:noop,drawFitted}
  });
  for(const name of ['gestes','rituels-match','rituels-selection']){
    const file=new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url);
    vm.runInContext(readFileSync(file,'utf8'),context,{filename:name+'.js'});
  }
  const {CQC_RITUELS_SELECTION:ui,CQC_RITUELS_MATCH:rituals}=context;
  context.CQC_RITUELS_MATCH={durations:rituals.durations,beats:rituals.beats,
    eligible:()=>false,machinePose:rituals.machinePose,drawMachineFitted:drawFitted,accent:noop};
  if(sheet){
    const frame={file:'guard.png',rect:[0,0,80,200],pivot:[.5,.95]};
    const entry={facing:1,displayHeight:200,archiveActionFrame:frame};
    Object.assign(context.CQC_COMBAT_SPRITES,{
      getEntry:()=>entry,selectFrame:()=>({action:'guard',frame}),status:()=>({ready:true}),
      selectionGestureAxis:()=>40,
      previewGeometry:()=>({x:144,y:391,bodyX:sheet.axis,floor:391,standingHeight:200,scale:1})
    });
    context.CQC_RITUELS_MATCH.pose=()=>({animationActive:true,moveSlot:'utility',motion:false,frame:0});
    context.CQC_CADENCE={lookup:()=>sheet.registered};
  }
  ui.mount({motion:()=>motion,face:c=>c.id==='p1Portrait'?1:-1,tone:noop});
  return {
    equip(side,costume,opts={},status='ready'){
      const canvas=elements['p'+side+'Portrait'];
      const f={uid:'core__meryl_mgs1',costume,...opts};
      ui.before(canvas,f);ui.after(canvas,f,status);
      return state=>ui.after(canvas,f,state);
    },
    tick(time){
      now=time;calls.length=0;
      const queue=frames;frames=[];
      for(const task of [...timers])if(task.at<=now&&timers.delete(task))task.fn();
      for(const draw of queue)draw(now);
      return calls;
    },
    reduce(){motion=false},
    count:()=>[...layers].filter(n=>n.className.startsWith('cqc-transition')).length
  };
}

test('Both costumes meet at a single pixel boundary on each side, even on a slow frame',()=>{
  const ui=selector();
  for(const side of [1,2]){
    const opts=side===2?{machine:true,uid:'core__blade_wolf'}:{};
    ui.equip(side,'original',opts);ui.equip(side,'tuxedo',opts);
  }
  assert.equal(ui.count(),4);
  let edge=431;
  for(const t of [50,96,124,170,208,260,300,319,320,500,965]){
    const calls=ui.tick(t);
    const rows=calls.filter(c=>c.face===1);
    assert.deepEqual(calls.filter(c=>c.face===-1).map(c=>c.range),rows.map(c=>c.range));
    assert.deepEqual(rows.map(c=>c.duration),t<96?[320]:t<320?[320,870]:[870]);
    assert.ok(calls.every(c=>c.alpha===1&&c.style==='relay'));
    const outgoing=rows.find(c=>c.costume==='original')?.range??[0,0];
    const incoming=rows.find(c=>c.costume==='tuxedo')?.range??[431,431];
    assert.deepEqual([outgoing[0],incoming[1]],[0,431]);
    assert.equal(outgoing[1],incoming[0],'gap or overlap at '+t+'ms');
    assert.ok(incoming[0]<=edge);
    edge=incoming[0];
    if(t===208)assert.equal(edge,216);
  }
  ui.tick(1010);
  assert.equal(ui.count(),0);
});

test('Interrupted relays never paint a stale selection or ignore reduced motion',()=>{
  const ui=selector();
  ui.equip(1,'original');ui.equip(1,'tuxedo');ui.tick(260);
  ui.equip(1,'cyborg');ui.equip(1,'original');
  assert.equal(ui.count(),1);
  assert.deepEqual(ui.tick(310).map(c=>[c.style,c.costume,c.duration]),[['quick','original',410]]);
  ui.tick(700);
  assert.equal(ui.count(),0);
  ui.equip(1,'tuxedo');ui.reduce();ui.tick(730);
  assert.equal(ui.count(),0);
  ui.equip(1,'original');
  assert.deepEqual(ui.tick(1000),[]);
  assert.equal(ui.count(),0);
});

test('A delayed frame advances both sides of the handoff on the original clock',()=>{
  const ui=selector();
  ui.equip(1,'original');
  ui.equip(1,'original',{uid:'core__raiden'});
  const calls=ui.tick(900);
  assert.equal(ui.count(),1);
  assert.deepEqual(calls.map(c=>[c.uid,c.alpha]),[['core__raiden',1]]);
  ui.tick(1800);
  assert.equal(ui.count(),0,'the delayed frame must not lengthen the entrance');
});

test('Pending art, a second player and an old decode cannot restart each other',()=>{
  const ui=selector();
  ui.equip(1,'original');ui.equip(2,'original');
  const late=ui.equip(1,'original',{uid:'core__ocelot'},'loading');
  ui.tick(1300);
  assert.equal(ui.count(),1,'keep the old portrait until its replacement is decoded');
  ui.equip(1,'original',{uid:'core__raiden'});
  ui.equip(2,'original',{uid:'core__solid'});
  late('ready');
  ui.equip(2,'original',{uid:'core__solid'});
  assert.equal(ui.count(),3);
  assert.deepEqual(ui.tick(1400).map(c=>[c.uid,c.face]),
    [['core__raiden',1],['core__meryl_mgs1',-1]]);
  ui.tick(1800);
  assert.equal(ui.count(),2);
  ui.tick(4000);
  assert.equal(ui.count(),0);
  const fail=ui.equip(1,'original',{uid:'core__ocelot'},'loading');
  fail('failed');
  assert.equal(ui.count(),0);
});

test('A registered archive guard can settle without changing the action or its scale',()=>{
  for(const sheet of [{axis:144,registered:true},{axis:285,registered:true},{axis:144,registered:false}]){
    const ui=selector(sheet);
    ui.equip(1,'original');ui.equip(1,'tuxedo');
    const pose=ui.tick(500)[0].pose;
    if(sheet.registered&&sheet.axis===144){
      assert.equal(pose.guard,true);
      assert.equal(pose.animationActive,false);
      assert.equal(pose.nativeSpriteMotion.nativeWorldScale,1);
      assert.equal(pose.nativeSpriteMotion.velocityX,0);
      assert.ok(pose.frame>0);
    }else{
      assert.equal(pose.motion,false);
      assert.equal(pose.nativeSpriteMotion,undefined);
    }
    ui.reduce();ui.tick(510);assert.equal(ui.count(),0);
  }
});

test('Mechanical joints interpolate inside each beat and stop at its endpoint',()=>{
  const ui=selector();
  ui.equip(1,'original');
  ui.equip(1,'original',{uid:'pass19__fenrir_mgr',machine:true});
  const samples=[];
  for(let t=0;t<2300;t+=1000/60){
    const pose=ui.tick(t).find(c=>c.uid==='pass19__fenrir_mgr')?.pose;
    if(pose?.phaseProgress==null)continue;
    assert.ok(pose.phaseProgress>=0&&pose.phaseProgress<=1);
    assert.ok(pose.frame>=(samples.at(-1)??0));
    samples.push(pose.frame);
  }
  assert.ok(new Set(samples).size>50);
  assert.equal(ui.count(),0);
});
