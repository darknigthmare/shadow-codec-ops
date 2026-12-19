import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const module=await readFile(new URL('../../../../../public/cqc/originals/veilbreak/battle-cards.js',import.meta.url));
const sandbox={Path2D:class {moveTo(){}lineTo(){}closePath(){}}};
runInNewContext(String(module),sandbox);
const {draw}=sandbox.VeilbreakCards;

function record(props){
  const marks=[],type=[],frames=[];
  const ctx={
    globalAlpha:.86,letterSpacing:'2px',direction:'rtl',textAlign:'end',textBaseline:'bottom',
    save(){frames.push({...ctx})},
    restore(){assert.ok(frames.length);Object.assign(ctx,frames.pop())},
    clip(){marks.push('clip')},
    fill(){marks.push(['shape',ctx.fillStyle])},
    fillRect(...p){marks.push(['rect',...p,ctx.fillStyle])},
    translate(...p){marks.push(['translate',...p])},
    rotate(...p){marks.push(['rotate',...p])},
    scale(...p){marks.push(['scale',...p])},
    createLinearGradient(...p){
      marks.push(['gradient',...p]);
      return {addColorStop(...stop){marks.push(['stop',...stop])}};
    },
    measureText(){return {actualBoundingBoxAscent:22,actualBoundingBoxDescent:2}},
    fillText(s,x,y,w){type.push({s,x,y,w,color:ctx.fillStyle,alpha:ctx.globalAlpha})}
  };
  Object.assign(ctx,{font:'16px Arial',fillStyle:'#af5'});
  const before={...ctx};
  assert.equal(draw(ctx,Object.freeze({progress:.4,...props})),true);
  assert.equal(frames.length,0);
  assert.deepEqual(ctx,before);
  return {type,text:type.map(t=>t.s),marks:JSON.parse(JSON.stringify(marks))};
}

test('Presentation is opt-in and does not touch the frame for invalid cues',()=>{
  assert.equal(draw(null),false);
  assert.equal(draw(null,{kind:'restart'}),false);
  assert.equal(draw(null,{kind:'__proto__'}),false);
});

test('The round number gives way to the engage sign on the exact HUD tick',()=>{
  for(const [round,cut] of [[1,.55],[2,.5],[12,.5]]){
    const base={round,kind:'intro',name:'Breakwater',winner:1};
    assert.deepEqual(record({...base,progress:cut-.001}).text,[String(round).padStart(2,'0'),'MANCHE']);
    assert.deepEqual(record({...base,progress:cut}).text,['ENGAGEZ']);
  }
  assert.deepEqual(record({kind:'intro',round:0}).text,['01','MANCHE']);
  assert.deepEqual(record({kind:'draw',name:'Breakwater',winner:1,round:2,final:true}).text,['ÉGALITÉ']);
});

test('Full names stay upright, with the player, name, and victory mark mirrored as a group',()=>{
  const base={kind:'win',name:'   Morrow-6  '};
  const a=record({...base,winner:0}),b=record({...base,winner:1});
  assert.deepEqual(a.text,['J1','MORROW-6','MANCHE GAGNÉE']);
  assert.deepEqual(b.text,['J2','MORROW-6','MANCHE GAGNÉE']);
  for(let i=0;i<3;i++)assert.equal(a.type[i].x,-b.type[i].x);
  assert.notEqual(a.type[1].color,b.type[1].color);
  assert.deepEqual(record({...base,winner:0,final:true}).text,['J1','MORROW-6','VICTOIRE']);
  assert.deepEqual(record({...base,kind:'outro',name:' ',winner:-1}).text,['VICTOIRE']);
});

test('The small taunt follows the player but omits their number',()=>{
  const base={kind:'taunt',name:' pale  current '};
  const a=record({...base,winner:0}),b=record({...base,winner:1});
  assert.deepEqual(a.text,['PROVOCATION','PALE CURRENT']);
  assert.equal(a.type[1].x,-b.type[1].x);
  assert.notEqual(a.type[1].color,b.type[1].color);
  const name='A'.repeat(256);
  const long=record({kind:'taunt',winner:0,name});
  assert.equal(long.type[1].s,name);
  assert.ok(long.type[1].w<300);
});

test('Animation endpoints are empty, reduced cues remain visible and stationary',()=>{
  for(const kind of ['intro','win','draw','outro','taunt']){
    const base={kind,name:'Morrow-6',winner:0,round:1};
    for(const progress of [-1,0,1,1.3])assert.deepEqual(record({...base,progress}).marks,[]);
    const still=progress=>record({...base,reduced:true,progress});
    assert.deepEqual(still(0),still(.4));
    assert.deepEqual(still(.61),still(1));
    if(kind!=='intro')assert.deepEqual(still(0),still(1));
    assert.ok(still(.4).type.every(t=>t.alpha===.86));
    assert.ok(record({...base,progress:.04}).type.every(t=>t.alpha>0&&t.alpha<.86));
  }
});

test('The browser evidence corresponds to the current renderer',async()=>{
  const evidence=JSON.parse(await readFile(new URL('report.json',import.meta.url)));
  assert.equal(evidence.sha256,createHash('sha256').update(module).digest('hex'));
  assert.ok(evidence.limits.top>568&&evidence.limits.bottom<=662);
  assert.ok(evidence.samples>=300&&evidence.reduced===6);
  assert.ok(evidence.minTextGap>0);
  assert.equal(evidence.viewports.length,6);
  assert.ok(evidence.viewports.every(v=>v.clear));
});
