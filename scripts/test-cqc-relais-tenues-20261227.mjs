import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Drive the public selector with a frame clock. Record the canvas clip and
// opacity at each actual draw call, without depending on a GPU or PNG decode.
function selector(){
  let now=0,motion=true,frames=[];
  const layers=new Set(),calls=[];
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
  function drawFitted(c,f,box,face){
    const {dataset,height}=c.canvas;
    calls.push({costume:f.costume,face,alpha:c.globalAlpha,range:c.range||[0,height],
      style:dataset.style,duration:dataset.duration});
  }
  const context=vm.createContext({
    performance:{now:()=>now},requestAnimationFrame:fn=>frames.push(fn),
    setTimeout:noop,clearTimeout:noop,queueMicrotask:noop,addEventListener:noop,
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
    eligible:()=>false,machinePose:()=>null,accent:noop};
  ui.mount({motion:()=>motion,face:c=>c.id==='p1Portrait'?1:-1,tone:noop});
  return {
    equip(side,costume,opts={}){
      const canvas=elements['p'+side+'Portrait'];
      const f={uid:'core__meryl_mgs1',costume,...opts};
      ui.before(canvas,f);ui.after(canvas,f,'ready');
    },
    tick(time){
      now=time;calls.length=0;
      const queue=frames;frames=[];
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
