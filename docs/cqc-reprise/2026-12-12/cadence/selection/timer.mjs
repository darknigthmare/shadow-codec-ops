import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const src=readFileSync(new URL('../../../../../public/cqc/originals/veilbreak/veilbreak.js',import.meta.url),'utf8');
const handler=src.slice(src.indexOf('function onResult('),src.indexOf('\nfunction setup('));

function finale(){
 const run={mode:'local',fighterId:'vb_latch',config:{opponentId:'vb_switchback'}};
 const frames=[],effects={save:0,close:0,show:0},scene={paused:true,ms:340};
 const battle={snapshot:()=>({finale:scene})};
 const ctx={
  active:run,save:{},routes:{},all:()=>[],
  setTimeout(f,delay){assert.equal(delay,6000);frames.push(f);return frames.length;},
  acceptResult:()=>false,persist(){effects.save++;},
  closeBattle(){effects.close++;ctx.active=null;},syncSelection(){},
  $(id){return id==='battleFrame'?{contentWindow:{VeilbreakBattle:battle}}:{showModal(){effects.show++;}};}
 };
 runInNewContext(handler,ctx);
 ctx.onResult({winner:0,frames:182},true);
 return {effects,run,scene,ctx,battle,tick(){assert.ok(frames.length);frames.shift()();}};
}
test('A paused finale outlasts the fallback and can resume immediately before the deadline',()=>{
 const {tick,scene,run,effects}=finale();
 for(let i=0;i<5;i++)tick();
 scene.paused=false;
 tick();scene.ms+=800;tick();
 assert.deepEqual(effects,{save:1,close:0,show:0});
 run.reveal();tick();run.reveal();
 assert.deepEqual(effects,{save:1,close:1,show:1});
});
test('Stalled or missing clients release the screen',()=>{
 const {tick,scene,effects}=finale();
 scene.paused=false;
 tick();assert.equal(effects.close,0);
 tick();assert.deepEqual(effects,{save:1,close:1,show:1});
 const unloaded=finale();
 unloaded.battle.snapshot=()=>{throw new Error('unloaded');};
 unloaded.tick();
 assert.deepEqual(unloaded.effects,{save:1,close:1,show:1});
});
test('An obsolete timer or end event cannot close a different match',()=>{
 const {tick,run,ctx,effects}=finale();
 ctx.active={};
 tick();run.reveal();
 assert.deepEqual(effects,{save:1,close:0,show:0});
});
