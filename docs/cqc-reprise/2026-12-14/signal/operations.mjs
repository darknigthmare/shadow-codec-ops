// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/signal/operations.mjs
// Optional CAPTURES directory receives full frames from the running game.
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';

const root=fileURLToPath(new URL('../../../../',import.meta.url));
const cacheDir=mkdtempSync(join(tmpdir(),'operations-'));
const out=process.env.CAPTURES;
const scenes=[
 ['Mgs1ShadowMosesScene','Shadow Moses Operation'],
 ['SideOpsScene','Tanker Hold Sabotage'],
 ['Mg1OuterHeavenScene','Operation Intrude N313'],
 ['VRTrainingScene','VR']
];

// Read the launcher's game reference. The test never writes to Phaser objects,
// replaces a loader or forces an alert. All inputs go through the live UI.
function runningScene(name){
 const node=document.querySelector('#sideops-phaser-root,#vr-phaser-root');
 if(!node)return false;
 const key=Object.keys(node).find(k=>k.startsWith('__reactFiber$'));
 for(let fiber=node[key];fiber;fiber=fiber.return){
  for(let hook=fiber.memoizedState;hook;hook=hook.next){
   const s=hook.memoizedState?.current?.scene?.keys?.[name];
   if(s?.player?.active)return s;
  }
 }
 return false;
}

async function observe(s,capture){
 const canvas=s.game.canvas,ctx=canvas.getContext('2d'),seen={};
 const units=s.guards||s.hazards||[...(s.actors||[]),...(s.cameraProbes||[])];
 const start=performance.now();
 let faded=false;
 while(performance.now()-start<75000){
  await new Promise(requestAnimationFrame);
  // The first alert on Tanker pauses the mission for a second Codec call.
  if(s.scene.isPaused())document.querySelector('.sideops-codec-toast button')?.click();
  const visible=s.children.list.filter(x=>x.visible&&['signalAlert','signalDoubt'].includes(x.texture?.key));
  if(seen.signalAlert&&!visible.length)faded=true;
  for(const obj of visible){
   const key=obj.texture.key;
   const x=Math.round(obj.x-s.cameras.main.scrollX),y=Math.round(obj.y-s.cameras.main.scrollY);
   if(seen[key]||x<13||x>947||y<40||y>540)continue;
   // Check actual canvas pixels under the graphic. A loaded but transparent
   // texture or an off-screen sprite does not constitute a successful render.
   const data=ctx.getImageData(x-11,y-33,22,33).data;
   let pixels=0;
   for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2];
    if(key==='signalAlert'?(r>145&&r>g*2&&r>b*2):(r>140&&b>=r&&g>145))pixels++;
   }
   if(pixels<22)continue;
   const nearest=units.filter(u=>u.sprite?.active).sort((a,b)=>Math.abs(obj.x-a.sprite.x)-Math.abs(obj.x-b.sprite.x))[0]?.sprite;
   const above=nearest.y-nearest.displayOriginY*Math.abs(nearest.scaleY)-obj.y;
   seen[key]={x,y,pixels,dx:Math.abs(nearest.x-obj.x),above,height:obj.displayHeight};
   if(capture)seen[key].png=canvas.toDataURL().split(',')[1];
  }
  if(s.scene.key==='SideOpsScene'?seen.signalDoubt&&seen.signalAlert:faded)break;
 }
 return {seen,faded};
}

let vite,browser;
try{
 if(out)mkdirSync(out,{recursive:true});
 vite=await createServer({root,cacheDir,server:{host:'127.0.0.1',port:0,watch:null,hmr:false}});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-webgl','--disable-gpu']});
 const p=await browser.newPage({viewport:{width:1060,height:760}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(vite.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:120000});
 await p.getByRole('button',{name:/^SIDE OPS:/}).click();
 for(const [name,title] of scenes){
  if(title==='VR'){
   await p.getByRole('button',{name:'Open main menu'}).click();
   await p.getByRole('button',{name:/^VR MISSIONS:/}).click();
   await p.getByRole('button',{name:'Launch Playable VR'}).click();
  }else if(name!=='Mgs1ShadowMosesScene'){
   await p.getByRole('button',{name:'Opérations',exact:true}).click();
   await p.locator('.mission-card-button').filter({hasText:title}).first().click();
  }
  console.log('Opening',name);
  const scene=await p.waitForFunction(runningScene,name,{timeout:130000,polling:200});
  assert.ok(await scene.evaluate(s=>s.textures.exists('signalAlert')&&s.textures.exists('signalDoubt')),name);
  if(title!=='VR'){
   await p.locator('.sideops-codec-toast button').first().waitFor({timeout:10000});
   for(let i=0;i<18;i++){
    const next=p.locator('.sideops-codec-toast button').first();
    if(!await next.isVisible())break;
    await next.click();
   }
  }
  await p.waitForFunction(s=>!s.scene.isPaused()&&s.time.now>0,scene,{timeout:10000});
  await p.waitForTimeout(330);
  await p.keyboard.down('ArrowRight');
  const checking=scene.evaluate(observe,Boolean(out));
  if(name==='SideOpsScene'){
   await p.waitForFunction(s=>s.player.x>245,scene,{timeout:40000});
   await p.keyboard.down('ArrowUp');
   await p.waitForTimeout(490);
   await p.keyboard.up('ArrowUp');
  }
  const {seen,faded}=await checking;
  await p.keyboard.up('ArrowRight');
  for(const [key,data] of Object.entries(seen)){
   if(out)writeFileSync(join(out,name+'-'+key+'.png'),Buffer.from(data.png,'base64'));
   delete data.png;
   console.log(name,key,data);
   assert.ok(data.dx<3&&data.above>=4.9&&data.height>=28&&data.height<=39,name+' anchor');
  }
  assert.ok(seen.signalAlert,name+' alert');
  if(name==='SideOpsScene')assert.ok(seen.signalDoubt,name+' doubt');
  else assert.ok(faded,name+' expired alert');
  await scene.dispose();
 }
 assert.deepEqual(errors,[]);
}finally{
 await browser?.close();
 await vite?.close();
 rmSync(cacheDir,{recursive:true,force:true});
}
