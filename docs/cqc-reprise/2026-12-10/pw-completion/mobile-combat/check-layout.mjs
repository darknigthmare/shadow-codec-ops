/* Explicit browser regression: run against an already served CQC source tree. */
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const moduleOverride=process.env.CQC_PLAYWRIGHT_MODULE;
const {chromium}=await import(moduleOverride&&path.isAbsolute(moduleOverride)?pathToFileURL(moduleOverride).href:moduleOverride||'playwright');
const repository=new URL('../../../../../',import.meta.url);
const origin=process.env.CQC_TEST_ORIGIN||'http://127.0.0.1:8339';
const evidence=process.env.CQC_BROWSER_EVIDENCE?path.resolve(process.env.CQC_BROWSER_EVIDENCE):await mkdtemp(path.join(tmpdir(),'cqc-mobile-combat-'));
await mkdir(evidence,{recursive:true});
const html=await readFile(new URL('public/cqc/modules/unified-versus-v055.html',repository));
const report={schema:'cqc.mobile-combat-layout/1',htmlSHA256:createHash('sha256').update(html).digest('hex'),origin,evidence,cases:[],errors:[],status:'RUNNING'};
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,teams]of[[390,844,false],[1440,1000,false],[390,844,true],[1440,1000,true]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
  page.on('pageerror',error=>report.errors.push(error.message));
  await page.addInitScript(()=>{
   window.__layoutDraws=[];const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    const result=draw.call(this,image,...args);
    if(this.canvas.id==='game'&&image?.src?.includes('/pw-completion-20261210/')){
     const [a,b,c,d,e,f]=['a','b','c','d','e','f'].map(key=>this.getTransform()[key]);
     const [x,y,w,h]=args.length===8?args.slice(4):[args[0],args[1],args[2]||image.naturalWidth,args[3]||image.naturalHeight];
     const points=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([u,v])=>({x:a*u+c*v+e,y:b*u+d*v+f}));
     window.__layoutDraws.push({left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))});
     if(window.__layoutDraws.length>20)window.__layoutDraws.shift();
    }
    return result;
   };
  });
  await page.goto(origin+'/cqc/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PW_COMPLETION_COSTUMES_20261210?.accepted===11);
  assert.equal(await page.evaluate(teams=>__CQC055Versus.startExternal({p1:'core__snake_pw',p2:'core__mantis',costumes:['pw-swim-trunks','original'],stage:'mgs2_engine_room',mode:'training',dummy:'idle',seconds:0,finishers:'off',...(teams?{teams:[['core__snake_pw','core__meryl_mgs1'],['core__mantis','core__solid']]}:{})}),teams),true);
  await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight'&&window.__layoutDraws.length>0);
  const measure=()=>page.evaluate(()=>{
   const rect=node=>{const r=node.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
   const canvas=document.getElementById('game'),bounds=rect(canvas),draw=window.__layoutDraws.at(-1);
   const sprite={left:bounds.left+draw.left*bounds.width/canvas.width,right:bounds.left+draw.right*bounds.width/canvas.width,top:bounds.top+draw.top*bounds.height/canvas.height,bottom:bounds.top+draw.bottom*bounds.height/canvas.height};
   const hud=document.getElementById('responsiveFightHUD'),touch=document.getElementById('touch45'),team=document.getElementById('teamHudP74');
   return{canvas:bounds,wrap:rect(canvas.parentElement),hud:getComputedStyle(hud).display==='none'?null:rect(hud),touch:getComputedStyle(touch).display==='none'?null:rect(touch),team:team.hidden?null:rect(team),sprite,phase:__CQC055Versus.getState().phase};
  });
  const before=await measure();
  const entry={width,height,teams,before};report.cases.push(entry);
  await page.screenshot({path:path.join(evidence,`combat-${width}-${teams?'teams':'duel'}.png`)});
  if(before.hud){assert.ok(before.canvas.top>=before.hud.bottom-.5,'arena must start below mobile HUD');assert.ok(before.sprite.top>=before.hud.bottom-.5,'full native fighter must stay below HUD');}
  if(before.touch)assert.ok(before.canvas.bottom<=before.touch.top+.5,'arena must end above touch controls');
  if(before.team)assert.ok(before.canvas.bottom<=before.team.top+.5,'arena must end above the reserve HUD');
  assert.ok(before.sprite.top>=before.canvas.top-.5&&before.sprite.bottom<=before.canvas.bottom+.5,'native head and feet must fit inside the canvas');
  const x=await page.evaluate(()=>__CQC055Versus.getState().a.x);
  await page.keyboard.down('ArrowRight');await page.waitForFunction(x=>__CQC055Versus.getState().a.x>x+15,x);await page.keyboard.up('ArrowRight');
  entry.afterMovement=await measure();assert.deepEqual(entry.afterMovement.canvas,before.canvas,'player movement cannot move the viewport');
  await page.click('#pauseBtn');await page.waitForSelector('#pause43:not(.hidden)');
  const frame=await page.evaluate(()=>__CQC055Versus.getState().frame);await page.waitForTimeout(120);assert.equal(await page.evaluate(()=>__CQC055Versus.getState().frame),frame);
  await page.click('#resume43');await page.waitForFunction(frame=>__CQC055Versus.getState().frame>frame,frame);
  entry.afterResume=await measure();assert.deepEqual(entry.afterResume.canvas,before.canvas,'pause/resume cannot change the viewport');
  entry.status='PASS';await page.close();
 }
 assert.deepEqual(report.errors,[]);report.status='PASS';
}catch(error){report.status='FAIL';report.failure=error.stack;throw error;
}finally{await browser.close();await writeFile(path.join(evidence,'layout-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}
