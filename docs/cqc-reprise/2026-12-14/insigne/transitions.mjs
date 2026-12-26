// Read-only check of live selector gestures across the portrait frames.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Keep a reference independent of runtime, including left-only poses and
// the second drawing of dual rests. Several costumes share one command set.
function register(name,hash){
 const data=readFileSync(new URL('../registre/'+name+'.csv',import.meta.url));
 assert.equal(createHash('sha256').update(data).digest('hex'),hash,name);
 return data.toString().trimEnd().split('\n').slice(1).map(line=>line.split(','));
}
const commands=register('commandes-insigne','0284749ab52d9ee874f53eb2de5dbf9fec448d7674f7fecb15309af387a8f1c7');
const utilityFor=new Map(commands.filter(([,slot])=>slot==='utility').map(([uid,,pose])=>[uid,pose]));
assert.equal(utilityFor.size,29);
const rests=register('repos-7264f42a','dccdd39b6c258be0735b6a8478f551a3b71d67327efedd0ec6e16073d17f327b');
assert.equal(rests.length,223);
const outfits=new Map();
for(const [uid,id,side,file,sha,...rect] of rests){
 const key=uid+'/'+id,facing=side==='D'?1:-1;
 assert.ok(['D','G'].includes(side));
 const rest={file,sha,rect:rect.map(Number)};
 if(outfits.has(key)){
  const pair=outfits.get(key);
  assert.ok(!pair.opposite&&pair.facing===1&&facing===-1,key);
  pair.opposite=rest;
 }else{
  const utility=utilityFor.get(uid);
  assert.ok(['guard','crouch'].includes(utility),key);
  outfits.set(key,{uid,id,utility,facing,main:rest});
 }
}
const plan=[...outfits.values()];
assert.equal(plan.length,202);
assert.equal(new Set(plan.map(row=>row.uid)).size,29);
const numbers=fn=>plan.flatMap((row,i)=>fn(row)?[1380+i]:[]);
const leftOnly=numbers(row=>row.facing===-1);
const paired=numbers(row=>row.opposite);
assert.deepEqual(leftOnly,[1394,1403,1406]);
assert.equal(paired.length,21);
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
 const summary=frames.map(({screen,frame})=>({screen,frame,pairs:0,cells:0,selection:0,retrait:0,failures:0,clamps:0,minMargin:Infinity,maxClamp:0,rests:0,restNulls:0,
   minHeight:Infinity,maxHeight:0,maxPanelShift:0,maxDatumShift:0,maxGestureShift:0,maxHeightDelta:0,maxAxisDelta:0}));
 const failures=[],clamps=[],actions={},unavailable=[],restIssues=[];
 let poses=0;
 const nativeLeft=[],leftSources=[],cameraIssues=[];
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 const same=(frame,file,sha,rect)=>frame?.file===file&&frame.sha256===sha&&frame.rect.join()===rect.join();
 if(CQC_INSIGNE_ACTIONS.length!==plan.length)throw Error('Incomplete Insigne catalog');
 for(const [i,{uid,id,utility,facing,main,opposite}] of plan.entries()){
  const n=1380+i,cameras=new Map();
  const fighter=game.fighters.find(f=>f.uid===uid);
  const record=CQC_INSIGNE_ACTIONS[i],sheet=record?.sheet;
  const dual=!!opposite;
  if(!fighter||record?.uid!==uid||record.id!==id||sheet?.file!=='assets/wardrobe-archive/releve-actions-'+n+'.png'||
    sheet.width!==1536||sheet.height!==1024||record.sourceFacing!==facing||!!record.oppositeSource!==dual||record.oppositeSheet)throw Error('Missing costume '+n);
  for(const [slot,face] of [1,-1].entries()){
   const key=n+'/J'+(slot+1);
   const pick=await source.select(slot,uid,id,{getFighter:()=>fighter});
   if(!pick.committed)throw Error('Cannot select '+key+' '+pick.reason);
   const f=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,slot);
   if(f.uid!==uid||f.costume!==id || CQC_PASS18_MACHINES.hasComposite(f))throw Error('Wrong selection '+key);
   const entry=api.getPlayableEntry?.(uid,f)||api.getEntry(uid,f);
   if(!entry||entry.combatRest||entry.archiveActionFrame?.file!==sheet.file||!R.eligible(f,face)){
    unavailable.push({n,face,uid,id,reason:'entry or gesture missing'}); continue;
   }
   const direction=entry.facing!==face&&entry.oppositeActions?{...entry,actions:entry.oppositeActions}:entry;
   const left=face!==facing&&dual,rest=direction.actions.idle.frames[0];
   const file=left?record.oppositeSource:record.source;
   const sha=left?record.oppositeSHA256:record.sourceSHA256;
   const rect=left?record.oppositeSourceRect:record.sourceRect;
   const expected=left?opposite:main;
   if(!same(rest,expected.file,expected.sha,expected.rect)||entry.facing!==facing||!!entry.oppositeActions!==dual||entry.mirror!==(!dual)||!same(rest,file,sha,rect)||
     rest.reflected||entry.actionMap.utility!==utility)throw Error('Wrong rest, side or utility '+key);
   if(left)nativeLeft.push(n);
   if(face===-1&&facing===-1)leftSources.push(n);
   const actionsFor={i:'idle',w:'walk',c:'crouch',g:'guard',u:utility};
   const pending=new Map(),loads=new Set(['idle']);
   for(const cue of ['selection','retrait']){
    for(let age=0;age<R.durations[cue];age++){
     const pose=R.pose(f,face,cue,age);
     const beat=R.beats(f,cue).findLast(b=>age>=b.start);
     if(!pose){unavailable.push({n,face,cue,age,reason:'no pose'});break;}
     const {action,frame}=api.selectFrame(direction,pose);
     const idle=beat.code==='i';
     const cell=sheet.cells[action];
     if(!frame||action!==actionsFor[beat.code]||(idle?frame!==rest:
       !cell||!same(frame,sheet.file,sheet.sha256,[cell.x,cell.y,cell.w,cell.h])||!!frame.reflected!==left)){
      unavailable.push({n,face,cue,age,action,expected:actionsFor[beat.code],reason:'unexpected frame'});break;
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
    if(!geometry||geometry.uid!==uid||geometry.costume!==id||geometry.face!==face)throw Error('Wrong geometry '+key);
    row.pairs++;
    // Use this direction's actual camera and ink datum. For a mirrored
    // idle the datum is already in screen coordinates. For a paired idle
    // the renderer measures a separate waist on each decoded side.
    const {bodyX,datum,standingHeight,staturePixels,floor}=geometry;
    const axis=dual?api.selectionGestureAxis(rest,true):datum.sourceX;
    const camera=bodyX+(axis-datum.sourceX)*frameScale(rest);
    const offset=(datum.sourceX-datum.pivotX)*frameScale(rest)*(face!==facing&&!dual?-1:1);
    const scaled=frameScale(entry.archiveActionFrame);
    if(!same(datum,file,sha,rect)||axis==null||!near(restAxis,camera)||!near(geometry.x+offset,bodyX)||
       ![scaled,standingHeight,staturePixels,floor].every(v=>Number.isFinite(v)&&v>0))
      cameraIssues.push({n,face,screen:row.screen,camera,restAxis,bodyX,offset,standingHeight,staturePixels});
    row.minHeight=Math.min(row.minHeight,standingHeight);
    row.maxHeight=Math.max(row.maxHeight,standingHeight);
    row.maxPanelShift=Math.max(row.maxPanelShift,Math.abs(bodyX-width/2));
    row.maxDatumShift=Math.max(row.maxDatumShift,Math.abs(restAxis-bodyX));
    if(face===1)cameras.set(row.screen,{standingHeight,staturePixels,floor,restAxis});
    else if(cameras.has(row.screen)){
     const right=cameras.get(row.screen);
     row.maxHeightDelta=Math.max(row.maxHeightDelta,Math.abs(right.standingHeight-standingHeight));
     row.maxAxisDelta=Math.max(row.maxAxisDelta,Math.abs(width-right.restAxis-restAxis));
     if(!near(standingHeight,right.standingHeight)||!near(staturePixels,right.staturePixels)||
        !near(floor,right.floor)||(!dual&&!near(width-right.restAxis,restAxis)))
       cameraIssues.push({n,face,screen:row.screen,right,standingHeight,staturePixels,floor,restAxis});
    }
    for(const {cue,action,frame,pose,idle} of pending.values()){
     const origin=place(pose);
     if(idle){
      row.rests++;
      if(!origin||!near(origin.x,geometry.x)||!near(origin.y,geometry.y)){
       row.restNulls++;restIssues.push([n,face,row.screen,cue]);
      }
      continue;
     }
     row[cue]++;row.cells++;
     actions[action]=(actions[action]||0)+1;
     const s=frameScale(frame),[,,w,h]=frame.rect,[x,py]=frame.pivot;
     const reflect=entry.facing!==face&&(!entry.oppositeActions||frame.reflected===true);
     const px=reflect?1-x:x;
     const axisX=api.selectionGestureAxis(frame);
     if(!Number.isFinite(axisX)||!near(axisX,frame.previewDatumX)||!near(s,scaled)||reflect!==(face!==facing))
      throw Error('Wrong axis, scale or reflection '+key+' '+action);
     const target=camera-(axisX-x*w)*(reflect?-1:1)*s;
     row.maxGestureShift=Math.max(row.maxGestureShift,Math.abs(target-camera));
     const room=[width-w*s,geometry.floor-py*h*s,height-geometry.floor-(1-py)*h*s];
     if(!origin||!Number.isFinite(origin.x+origin.y)){
       row.failures++;
       failures.push({n,uid,id,face,cue,action,screen:row.screen,ready:api.status(uid,{face,costume:id,action}).ready,room:room.map(x=>+x.toFixed(3)),span:+(w*s/geometry.standingHeight).toFixed(5)});
       continue;
     }
     if(!near(origin.y,floor))throw Error('Unstable floor '+key+' '+action);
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
 for(const r of summary)for(const k of Object.keys(r))if(typeof r[k]==='number')r[k]=+r[k].toFixed(4);
 const worst=new Map();
 for(const x of clamps.sort((a,b)=>b[5]-a[5]))if(!worst.has(x[0]))worst.set(x[0],x);
 return {summary,views:summary.reduce((a,r)=>a+r.pairs,0),poses:poses*frames.length,cells:summary.reduce((a,r)=>a+r.cells,0),actions,unavailable,
   failureCount:failures.length,affected:[...new Set(failures.map(x=>x.n))],failures:failures.slice(0,40),clampCount:clamps.length,worst:[...worst.values()],
   nativeLeft,leftSources,cameraIssueCount:cameraIssues.length,cameraIssues:cameraIssues.slice(0,40),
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
 const result=await page.evaluate('('+check.toString().replace('// LIVE_PLACEMENT',()=>live)+')('+JSON.stringify({frames,plan})+')');
 console.log(JSON.stringify({...result,errors}));
 assert.deepEqual(errors,[]);
 assert.deepEqual(result.unavailable,[]);
 assert.equal(result.views,frames.length*plan.length*2);
 assert.equal(result.failureCount,0);
 assert.deepEqual(result.idleAffected,[]);
 assert.equal(result.clampCount,0);
 assert.deepEqual(result.nativeLeft,paired);
 assert.deepEqual(result.leftSources,leftOnly);
 assert.equal(result.cameraIssueCount,0);
 assert.equal(result.cells,1612*frames.length);
 assert.equal(result.poses,12926*frames.length);
 for(const row of result.summary){
  assert.equal(row.pairs,404);
  assert.equal(row.rests,482);
  assert.equal(row.selection,670);
  assert.equal(row.retrait,942);
 }
 assert.deepEqual(result.actions,{guard:644*frames.length,walk:346*frames.length,crouch:622*frames.length});
} finally {
 await browser?.close();
 server.close();
}
