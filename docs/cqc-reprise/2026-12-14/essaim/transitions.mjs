// Read-only check of live selector gestures across the portrait frames.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, server } from '../../2026-12-12/scale/archive/local-browser.mjs';
// Portrait measurements in CSS pixels from sillage/cadrage, plus touch layouts.
// Probe each distinct gesture at its final position, independently of the
// intentional off-screen movement during an entrance or departure.
const frames=[
  {screen:'1440x900',frame:[401, 531]},
  {screen:'1280x720',frame:[288, 351]},
  {screen:'1024x768',frame:[268, 399]},
  {screen:'1366x768',frame:[331, 399]},
  {screen:'1600x900',frame:[446, 531]},
  {screen:'1920x1080',frame:[536, 711]},
  {screen:'2560x1440',frame:[625, 1071]},
  {screen:'1280x1024',frame:[288, 655]},
  {screen:'960x540',frame:[268, 180]},
  {screen:'1920x600',frame:[536, 231]},
  {screen:'2560x800',frame:[625, 431]},
  {screen:'390x844',frame:[55,82]},{screen:'430x932',frame:[60,82]},{screen:'844x390',frame:[75,82]}
];
// Reuse the production fit/place functions, including the idle ink anchors.
// Fail if the renderer changes and this isolated placement check needs updating.
const src=readFileSync(new URL('../../../../public/cqc/src/cqc-rituels-selection.js',import.meta.url),'utf8');
const begin=src.indexOf('let start,width,height,colors,box,geometry,restAxis;');
const end=src.indexOf('function draw(){',begin);
assert.ok(begin>0&&end>begin);
const live=src.slice(begin,end);
assert.ok(live.includes('function place(pose)')&&live.includes('api.previewGeometry'));
async function check({frames,plan}){
 const R=CQC_RITUELS_MATCH,api=CQC_COMBAT_SPRITES,game=__CQC055Versus;
 const source=CQC_NATIVE_WARDROBE_UI.createSource();
 const layer=document.createElement('canvas'),c=layer.getContext('2d');
 const options={tone:()=> '#000'},machine=false;
 const summary=frames.map(({screen,frame})=>({screen,frame,pairs:0,cells:0,selection:0,retrait:0,failures:0,clamps:0,minMargin:Infinity,maxClamp:0,rests:0,restNulls:0}));
 const failures=[],clamps=[],actions={},unavailable=[],restIssues=[];
 let poses=0;
 for(const [i,[uid,id]] of plan.entries()){
  const n=1064+i;
  const fighter=game.fighters.find(f=>f.uid===uid);
  const sheet=CQC_ESSAIM_ACTIONS.find(row=>row.uid===uid&&row.id===id)?.sheet;
  if(!fighter||!sheet||!sheet.file.endsWith('releve-actions-'+n+'.png'))throw Error('Missing costume '+n);
  for(const [slot,face] of [1,-1].entries()){
   const key=n+'/J'+(slot+1);
   const pick=await source.select(slot,uid,id,{getFighter:()=>fighter});
   if(!pick.committed)throw Error('Cannot select '+key+' '+pick.reason);
   const f=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,slot);
   if(f.costume!==id || CQC_PASS18_MACHINES.hasComposite(f))throw Error('Wrong selection '+key);
   const entry=api.getPlayableEntry?.(uid,f)||api.getEntry(uid,f);
   if(!entry||entry.combatRest||entry.archiveActionFrame?.file!==sheet.file||!R.eligible(f,face)){
    unavailable.push({n,face,uid,id,reason:'entry or gesture missing'}); continue;
   }
   const direction=entry.facing!==face&&entry.oppositeActions?{...entry,actions:entry.oppositeActions}:entry;
   const pending=new Map(),loads=new Set(['idle']);
   for(const cue of ['selection','retrait']){
    for(let age=0;age<R.durations[cue];age++){
     const pose=R.pose(f,face,cue,age);
     const beat=R.beats(f,cue).findLast(b=>age>=b.start);
     if(!pose){unavailable.push({n,face,cue,age,reason:'no pose'});break;}
     const {action,frame}=api.selectFrame(direction,pose);
     const idle=beat.code==='i';
     if(!frame||(!idle&&frame.file!==sheet.file)||(idle&&action!=='idle')){
      unavailable.push({n,face,cue,age,action,reason:'unexpected frame'});break;
     }
     loads.add(action);
     const tag=[cue,action,frame.rect.join()].join('/');
     if(!pending.has(tag))pending.set(tag,{cue,action,frame,pose,idle});
     if(!idle)poses++;
    }
   }
   if(!(await Promise.all([...loads].map(action=>api.whenReady(uid,{face,costume:id,action})))).every(Boolean))throw Error('Decode failed '+key);
   for(const row of summary){
    const canvas={width:row.frame[0],height:row.frame[1]};
    // LIVE_PLACEMENT
    fit();
    if(!geometry)throw Error('Missing geometry '+key);
    row.pairs++;
    for(const {cue,action,frame,pose,idle} of pending.values()){
     const origin=place(pose);
     if(idle){
      row.rests++;
      if(!origin){row.restNulls++;restIssues.push([n,face,row.screen,cue]);}
      continue;
     }
     row[cue]++;row.cells++;
     actions[action]=(actions[action]||0)+1;
     const s=frameScale(frame),[,,w,h]=frame.rect,[x,py]=frame.pivot;
     const reflect=entry.facing!==face&&(!entry.oppositeActions||frame.reflected===true);
     const px=reflect?1-x:x;
     const target=restAxis-((api.selectionGestureAxis(frame)??x*w)-x*w)*(reflect?-1:1)*s;
     const room=[width-w*s,geometry.floor-py*h*s,height-geometry.floor-(1-py)*h*s];
     if(!origin||!Number.isFinite(origin.x+origin.y)){
       row.failures++;
       failures.push({n,uid,id,face,cue,action,screen:row.screen,ready:api.status(uid,{face,costume:id,action}).ready,room:room.map(x=>+x.toFixed(3)),span:+(w*s/geometry.standingHeight).toFixed(5)});
       continue;
     }
     const margin=Math.min(origin.x-px*w*s,width-origin.x-(1-px)*w*s,origin.y-py*h*s,height-origin.y-(1-py)*h*s);
     if(margin<-.00001)throw Error('Clipped '+key+' '+cue+' '+action+' '+margin);
     row.minMargin=Math.min(row.minMargin,margin);
     const delta=Math.abs(target-origin.x);
     if(delta>1e-6){
      row.clamps++;row.maxClamp=Math.max(row.maxClamp,delta);
      clamps.push([n,face,row.screen,cue,action,+delta.toFixed(3)]);
     }
    }
   }
  }
 }
 for(const r of summary){r.maxClamp=+r.maxClamp.toFixed(3);r.minMargin=+r.minMargin.toFixed(3);}
 const worst=new Map();
 for(const x of clamps.sort((a,b)=>b[5]-a[5]))if(!worst.has(x[0]))worst.set(x[0],x);
 return {summary,views:summary.reduce((a,r)=>a+r.pairs,0),poses:poses*frames.length,cells:summary.reduce((a,r)=>a+r.cells,0),actions,unavailable,
   failureCount:failures.length,affected:[...new Set(failures.map(x=>x.n))],failures:failures.slice(0,40),clampCount:clamps.length,worst:[...worst.values()],
   idleAffected:[...new Set(restIssues.map(x=>x[0]))]};
}
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 const base='http://127.0.0.1:'+server.address().port+'/';
 browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disk-cache-size=1000000']});
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];
 page.setDefaultTimeout(90000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_RITUELS_MATCH&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
 const plan=await page.evaluate(()=>CQC_ESSAIM_ACTIONS.map(({uid,id})=>[uid,id]));
 assert.equal(plan.length,126);
 const result=await page.evaluate('('+check.toString().replace('// LIVE_PLACEMENT',()=>live)+')('+JSON.stringify({frames,plan})+')');
 console.log(JSON.stringify({...result,errors}));
 assert.deepEqual(errors,[]);
 assert.deepEqual(result.unavailable,[]);
 assert.equal(result.views,frames.length*plan.length*2);
 assert.equal(result.failureCount,0);
 assert.deepEqual(result.idleAffected,[]);
 assert.equal(result.clampCount,0);
 assert.equal(result.cells,972*frames.length);
} finally {
 await browser?.close();
 server.close();
}
