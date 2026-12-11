import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const require=createRequire('/workspace/shadow-codec-ops/package.json');
const {chromium}=require('playwright');
const ROOT='/workspace/shadow-codec-ops';
const folder=ROOT+'/docs/cqc-reprise/2026-12-10/cyborg20/qa-browser';
const artPath=ROOT+'/docs/cqc-reprise/2026-12-10/cyborg20/qa/art-review.json';
const sha=value=>createHash('sha256').update(value).digest('hex');
const reviewBytes=await readFile(artPath),review=JSON.parse(reviewBytes),artReviewSHA256=sha(reviewBytes);
const approved=review.costumes.filter(row=>row.status==='approved');
assert.ok(approved.length>0&&approved.length<=20,'A final nonempty approved costume set is required');
const approvedByUID=new Map(approved.map(row=>[row.uid,row]));
const sourceMetadataPins=[];
for(const group of ['a','b','c','d']){
 const dir=ROOT+'/docs/cqc-reprise/2026-12-10/cyborg20/'+group;
 for(const name of await readdir(dir)){
  if(!/^(handoff|geometry|references|GEOMETRY_MEASUREMENTS|REFERENCE_CONTRACT|SOURCE_PRESERVATION_CHECK|source-preservation|AUTHOR_FREEZE|GENERATION_LEDGER|generation-ledger)\.(json|jsonl)$/.test(name))continue;
  const path=dir+'/'+name;sourceMetadataPins.push({file:path,sha256:sha(await readFile(path))});
 }
}
const independentGeometryPath=ROOT+'/docs/cqc-reprise/2026-12-10/cyborg20/qa/geometry-verification.json';
const independentGeometryBytes=await readFile(independentGeometryPath),independentGeometry=JSON.parse(independentGeometryBytes);
assert.equal(independentGeometry.status,'PASS');
sourceMetadataPins.push({file:independentGeometryPath,sha256:sha(independentGeometryBytes)});
const independentlyMeasured=new Map(independentGeometry.results.map(row=>[row.uid+':'+row.direction,row]));
const privateTLSWorkaround=process.env.CQC_QA_IGNORE_HTTPS_ERRORS==='1';
const reports=[];
await mkdir(folder,{recursive:true});
const baselineSHA256={};
for(const scope of ['standard','optin'])baselineSHA256[scope]=sha(await readFile(folder+'/baseline-'+scope+'-runtime.json'));
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=2097152','--media-cache-size=1048576']});
const normalizeGeometry=(row,side)=>row.geometry?.[side]||row[side];
const expectedSHA=(row,side)=>row[side+'SHA256']||row[side]?.sha256;
function installObservation(){
 window.__cyborgQaDraws=[];window.__cyborgQaBlits=[];window.__cyborgQaOriginalDraws=[];
 function wrap(proto){
  if(!proto?.drawImage||proto.drawImage.__cyborgQaObserved)return;
  const original=proto.drawImage;
  function observed(img,...args){
   const url=img?.currentSrc||img?.src||'',canvas=this.canvas,t=this.getTransform();
   const surface={canvasId:canvas?.id||'',canvasClass:String(canvas?.className||''),canvasConnected:canvas?.isConnected===true,canvasWidth:canvas?.width,canvasHeight:canvas?.height};
   const transform={a:t.a,b:t.b,c:t.c,d:t.d,e:t.e,f:t.f};
   if(url.includes('/cyborg20-20261210/')){
    window.__cyborgQaDraws.push({...surface,url,args:args.slice(0,8),transform});
    if(window.__cyborgQaDraws.length>240)window.__cyborgQaDraws.splice(0,window.__cyborgQaDraws.length-240);
   }
   if(url.includes('/combat-sprites-pass18/core__jonathan_mpo/')){
    window.__cyborgQaOriginalDraws.push({...surface,url,args:args.slice(0,8),transform});
    if(window.__cyborgQaOriginalDraws.length>120)window.__cyborgQaOriginalDraws.splice(0,window.__cyborgQaOriginalDraws.length-120);
   }
   if(canvas?.id==='game'&&img&&(img instanceof HTMLCanvasElement||(typeof OffscreenCanvas!=='undefined'&&img instanceof OffscreenCanvas))){
    window.__cyborgQaBlits.push({...surface,sourceCanvasId:img.id||'',sourceCanvasClass:String(img.className||''),sourceWidth:img.width,sourceHeight:img.height,sourceConnected:img.isConnected===true,args:args.slice(0,8),transform});
    if(window.__cyborgQaBlits.length>80)window.__cyborgQaBlits.splice(0,window.__cyborgQaBlits.length-80);
   }
   return original.call(this,img,...args);
  }
  observed.__cyborgQaObserved=true;proto.drawImage=observed;
 }
 wrap(CanvasRenderingContext2D.prototype);
 if(typeof OffscreenCanvasRenderingContext2D!=='undefined')wrap(OffscreenCanvasRenderingContext2D.prototype);
}
async function decodeHTTPSource(page,url){
 return page.evaluate(async sourceURL=>{
  window.__cyborgQaDecoded=window.__cyborgQaDecoded||{};
  if(window.__cyborgQaDecoded[sourceURL])return window.__cyborgQaDecoded[sourceURL];
  const response=await fetch(sourceURL);if(!response.ok)throw Error('Native PNG HTTP '+response.status);
  const bytes=await response.arrayBuffer();
  const signature=Array.from(new Uint8Array(bytes,0,8));
  if(signature.join(',')!=='137,80,78,71,13,10,26,10')throw Error('Source is not PNG');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(bitmap,0,0);
  const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;
  let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1,zero=0,solid=0,borderAbove8=0,alphaMin=255,alphaMax=0;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const a=pixels[(y*canvas.width+x)*4+3];alphaMin=Math.min(alphaMin,a);alphaMax=Math.max(alphaMax,a);
   if(a===0)zero++;if(a>128)solid++;
   if(a>8){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);if(x===0||y===0||x===canvas.width-1||y===canvas.height-1)borderAbove8++;}
  }
  const result={url:sourceURL,httpStatus:response.status,contentType:response.headers.get('content-type'),bytes:bytes.byteLength,sha256:digest,dimensions:[canvas.width,canvas.height],pngSignature:true,decodedBy:'browser createImageBitmap + native canvas readback',alpha:{min:alphaMin,max:alphaMax,zeroPixels:zero,solidAbove128:solid,bboxAbove8:[minX,minY,maxX+1,maxY+1],nativeBorderAbove8:borderAbove8}};
  bitmap.close();canvas.width=canvas.height=1;window.__cyborgQaDecoded[sourceURL]=result;return result;
 },url);
}
async function captureExistingCanvas(page,selector,path){
 const result=await page.locator(selector).evaluate(canvas=>({width:canvas.width,height:canvas.height,dataURL:canvas.toDataURL('image/png')}));
 const bytes=Buffer.from(result.dataURL.split(',')[1],'base64');await writeFile(path,bytes);
 return{file:path,sha256:sha(bytes),dimensions:[result.width,result.height],method:'Unmodified existing product canvas exported at its native backing dimensions; source sprites are unchanged.'};
}
async function selectFighters(page,mode,a,b=a){
 if(mode==='versus')await page.evaluate(pair=>__CQC053Versus.select(pair[0],pair[1]),[a,b]);
 else{await page.locator('[data-player="'+a.replace(/^core__/,'')+'"]').click();await page.locator('#opponent').selectOption(b.replace(/^core__/,''));}
}
async function liveRegistry(page){
 return page.evaluate(()=>({
  cyborg:{requested:CQC_CYBORG20_COSTUMES_20261210.requested,approved:CQC_CYBORG20_COSTUMES_20261210.approved,accepted:CQC_CYBORG20_COSTUMES_20261210.accepted,blocked:CQC_CYBORG20_COSTUMES_20261210.blocked,keys:CQC_CYBORG20_COSTUMES_20261210.keys,pending:CQC_CYBORG20_COSTUMES_20261210.pending,independentReportSHA256:CQC_CYBORG20_COSTUMES_20261210.independentReportSHA256},
  bb:{accepted:CQC_BB_NEXTGEN_COSTUMES_20261210.accepted,approved:CQC_BB_NEXTGEN_COSTUMES_20261210.approved,keys:CQC_BB_NEXTGEN_COSTUMES_20261210.keys},
  pw:{accepted:CQC_PW_COMPLETION_COSTUMES_20261210.accepted,keys:CQC_PW_COMPLETION_COSTUMES_20261210.keys},
  reconciled:{accepted:CQC_RECONCILED_COMBAT_COSTUMES_20261210.accepted,keys:CQC_RECONCILED_COMBAT_COSTUMES_20261210.keys}
 }));
}
async function captureLayout(page){
 return page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,scrollWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth}));
}
async function flushReport(){
 const complete=reports.length===4&&reports.every(r=>r.status==='PASS');
 const result={schema:'cqc.cyborg20-live-ui/1',observedAtUTC:new Date().toISOString(),artReviewFile:artPath,artReviewSHA256,baselineSHA256,sourceMetadataPins,environment:{privateContextIgnoreHTTPSErrors:privateTLSWorkaround,reason:privateTLSWorkaround?'Root-authorized private QA workaround for ERR_CERT_AUTHORITY_INVALID on inherited raw.githubusercontent.com wardrobe previews. HTTP statuses, JS errors and pinned local PNG digests remain enforced.':'Default certificate validation; raw first attempt preserved.',productServerAndUserSecuritySettingsChanged:false},approvedCostumes:approved.length,expectedSelections:approved.length*4+approved.filter(r=>r.uid.startsWith('core__')).length*4,observedSelections:reports.reduce((n,r)=>n+r.wardrobeSelections.length,0),status:complete?'PASS':'INCOMPLETE',allPass:complete,cases:reports,qualification:'Actual headless browser UI, native PNG HTTP decode and digest, preview and Equip buttons, real keyboard movement and attacks. No position/gauge/HP/victory injection or campaign-completion claim. Observation wraps drawImage only to record sources/transforms and delegates every original call unchanged.'};
 await writeFile(folder+'/live-ui-report.json',JSON.stringify(result,null,2)+'\n');
}
try{
 for(const mode of ['versus','core'])for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
  const context=await browser.newContext({viewport,ignoreHTTPSErrors:privateTLSWorkaround}),page=await context.newPage();
  const errors=[],consoleErrors=[],badResponses=[],requestFailures=[],requestAborts=[];
  const report={mode,viewport,status:'RUNNING',wardrobeSelections:[],errors,consoleErrors,badResponses,requestFailures,requestAborts};
  reports.push(report);
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('console',msg=>{if(msg.type()==='error')consoleErrors.push(msg.text());});
  page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('/favicon.ico'))badResponses.push({url:response.url(),status:response.status()});});
  page.on('requestfailed',request=>{const row={url:request.url(),error:request.failure()?.errorText};if(/ERR_ABORTED/.test(row.error||''))requestAborts.push(row);else requestFailures.push(row);});
  await page.addInitScript(installObservation);
  try{
   const route=mode==='versus'?'/cqc/modules/unified-versus-v055.html':'/cqc/modules/core-v032.html';
   const navigation=await page.goto('http://127.0.0.1:8339'+route);
   assert.equal(navigation.status(),200);
   await page.waitForFunction(count=>window.CQC_CYBORG20_COSTUMES_20261210?.requested===20&&CQC_CYBORG20_COSTUMES_20261210.accepted===count&&CQC_CYBORG20_COSTUMES_20261210.approved===count&&window.CQC_BB_NEXTGEN_COSTUMES_20261210?.accepted===8&&window.CQC_PW_COMPLETION_COSTUMES_20261210?.accepted===11&&window.CQC_RECONCILED_COMBAT_COSTUMES_20261210?.accepted===6,approved.length,{timeout:60000});
   await page.waitForFunction(()=>!!window.CQC_NATIVE_WARDROBE&&!!window.CQC_NATIVE_WARDROBE_UI);
   if(mode==='versus')await page.waitForFunction(()=>!!window.__CQC053Versus?.select);else await page.waitForFunction(()=>!!window.CQC?.roster);
   report.registries=await liveRegistry(page);
   assert.equal(report.registries.cyborg.independentReportSHA256,artReviewSHA256);
   assert.equal(report.registries.cyborg.pending.length,0);
   report.bindingsBefore=await page.evaluate(mode=>mode==='versus'?__CQC053Versus.getBindings():CQC.getControls(),mode);
   const rows=approved.filter(row=>mode==='versus'||row.uid.startsWith('core__'));
   report.expectedSelections=rows.length*2;
   const desired=mode==='versus'?['core__fatman','core__snake_gz']:['core__fear','core__fury'];
   const fightUIDs=desired.every(uid=>rows.some(row=>row.uid===uid))?desired:rows.slice(0,2).map(row=>row.uid);
   assert.equal(fightUIDs.length,2,'Two approved combatants are needed');
   for(const row of rows){
    await selectFighters(page,mode,row.uid);
    if(row.uid==='core__jonathan_mpo'){
     await page.evaluate(async()=>{__cyborgQaOriginalDraws=[];await CQC_COMBAT_SPRITES.whenReady('core__jonathan_mpo',{costume:'original'});});
     await page.waitForTimeout(250);
     report.jonathanOriginalAlignment={qualification:'Inherited raw pivot is recorded without treating it as the presentation datum. Observe native Original source and the renderer actual previewDatum; no source/body offset is altered.',slots:[]};
    }
    for(const slot of [0,1]){
     const uid=row.uid,side=slot===0?'right':'left',g=normalizeGeometry(row,side);
     assert.ok(g?.rect&&expectedSHA(row,side),'Independent art review must contain native side geometry and SHA');
     await page.waitForFunction(uid=>CQC_COSTUMES_PASS17.optionsFor(uid).some(option=>option.id==='cyborg'),uid);
     const before=await page.evaluate(({uid,slot})=>CQC_COSTUMES_PASS17.chosen(slot,uid),{uid,slot});
     assert.equal(before,'original','Fresh context should keep original until Equip');
     let jonathanEvidence=null;
     if(uid==='core__jonathan_mpo'){
      const original=await page.evaluate(({uid,side})=>{
       const face=side==='right'?1:-1,entry=CQC_COMBAT_SPRITES.getEntry(uid,{costume:'original'}),frame=(face===entry.facing?entry.actions:entry.oppositeActions).idle.frames[0];
       return{datum:CQC_COMBAT_SPRITES.previewDatum({uid,costume:'original'},face),geometry:CQC_COMBAT_SPRITES.previewGeometry({uid,costume:'original'},{x:0,y:0,width:384,height:480,padding:20},face),frame:{file:frame.file,sha256:frame.sha256,rect:frame.rect,pivot:frame.pivot},observedDraws:__cyborgQaOriginalDraws.slice(-20)};
      },{uid,side});
      const originalURL=new URL('/cqc/'+original.frame.file,'http://127.0.0.1:8339').href;
      const originalDecode=await decodeHTTPSource(page,originalURL);assert.equal(originalDecode.sha256,original.frame.sha256);
      const screenshot=folder+'/jonathan-original-'+mode+'-'+viewport.width+'-slot'+slot+'.png';await page.screenshot({path:screenshot});
      jonathanEvidence={slot,side,beforeChoice:before,original,originalDecode,originalScreenshot:screenshot};
      jonathanEvidence.originalRenderedCanvas=await captureExistingCanvas(page,mode==='versus'?(slot===0?'#p1Portrait':'#p2Portrait'):'#game',folder+'/jonathan-canvas-original-'+mode+'-'+viewport.width+'-slot'+slot+'.png');
     }
     await page.evaluate(()=>{__cyborgQaDraws=[];});
     const buttons=page.locator('button.cqc-wardrobe-button:visible');
     assert.equal(await buttons.count(),2);assert.equal(await buttons.nth(slot).innerText(),'Vestiaire');
     await buttons.nth(slot).click();
     const dialog=page.locator('dialog.cqc-wardrobe-dialog[open]');await dialog.waitFor({state:'visible'});
     await dialog.locator('[data-costume="cyborg"]').click();
     await page.waitForFunction(({uid,side})=>__cyborgQaDraws.some(draw=>draw.canvasClass.includes('cqc-wardrobe-preview')&&draw.url.includes('/'+uid+'/')&&draw.url.endsWith('/'+side+'.png')),{uid,side},{timeout:45000});
     const draws=await page.evaluate(({uid,side})=>__cyborgQaDraws.filter(draw=>draw.canvasClass.includes('cqc-wardrobe-preview')&&draw.url.includes('/'+uid+'/')&&draw.url.endsWith('/'+side+'.png')),{uid,side});
     const draw=draws.at(-1);
     assert.deepEqual(draw.args.slice(0,4),g.rect);
     assert.ok(draw.transform.a>0&&draw.transform.d>0&&draw.transform.a*draw.transform.d-draw.transform.b*draw.transform.c>0,'Native side must not be mirrored');
     const entry=await page.evaluate(({uid,side})=>{
      const entry=CQC_COMBAT_SPRITES.getEntry(uid,{costume:'cyborg'}),actions=side==='right'?entry.actions:entry.oppositeActions,frame=actions.idle.frames[0];
      return{uid:entry.uid,facing:entry.facing,mirror:entry.mirror,displayHeight:entry.displayHeight,baseFrameHeight:entry.baseFrameHeight,sourceFrameHeights:entry.sourceFrameHeights,actions:Object.keys(actions),frame:{file:frame.file,sha256:frame.sha256,rect:frame.rect,pivot:frame.pivot,previewStatureBounds:frame.previewStatureBounds,previewDatumX:frame.previewDatumX}};
     },{uid,side});
     assert.equal(entry.mirror,false);assert.equal(entry.uid,uid);assert.equal(entry.frame.sha256,expectedSHA(row,side));assert.deepEqual(entry.frame.rect,g.rect);
     assert.equal(entry.displayHeight,row.displayHeight||g.displayHeight,'Original displayHeight remains exact');
     assert.deepEqual(entry.frame.pivot,g.pivot);assert.equal(entry.frame.previewDatumX,g.previewDatumX);
     assert.equal(entry.frame.previewStatureBounds.top,g.previewStatureBounds.top);assert.equal(entry.frame.previewStatureBounds.bottom,g.previewStatureBounds.bottom);
     assert.equal(entry.sourceFrameHeights[entry.frame.file],g.bodyHeight,'Native source stature is the independently reviewed bodyHeight');
     const decoded=await decodeHTTPSource(page,draw.url);
     assert.equal(decoded.sha256,expectedSHA(row,side));
     const measured=independentlyMeasured.get(uid+':'+side);assert.ok(measured&&measured.status==='PASS');
     assert.equal(measured.sha256,decoded.sha256);assert.deepEqual(decoded.dimensions,g.nativeDimensions||g.dimensions||measured.nativeDimensions);
     assert.deepEqual(decoded.alpha.bboxAbove8,measured.alpha8Bounds);
     assert.ok(decoded.alpha.zeroPixels>0&&decoded.alpha.solidAbove128>0);assert.equal(decoded.alpha.nativeBorderAbove8,0);
     const [ax,ay,bx,by]=decoded.alpha.bboxAbove8,[rx,ry,rw,rh]=g.rect;
     assert.ok(ax>=rx&&ay>=ry&&bx<=rx+rw&&by<=ry+rh,'Reviewed source rect encloses decoded PNG alpha>8');
     if(g.independentAlpha8Bounds)assert.deepEqual(decoded.alpha.bboxAbove8,g.independentAlpha8Bounds);
     await page.evaluate(async uid=>CQC_COMBAT_SPRITES.whenReady(uid,{costume:'original'}),uid);
     const alignment=await page.evaluate(({uid,side})=>{
      const face=side==='right'?1:-1,box={x:0,y:0,width:384,height:480,padding:20},take=g=>g&&({standingHeight:g.standingHeight,floor:g.floor,bodyX:g.bodyX,staturePixels:g.staturePixels});
      return{original:take(CQC_COMBAT_SPRITES.previewGeometry({uid,costume:'original'},box,face)),cyborg:take(CQC_COMBAT_SPRITES.previewGeometry({uid,costume:'cyborg'},box,face))};
     },{uid,side});
     assert.ok(alignment.original&&alignment.cyborg);
     for(const key of ['standingHeight','floor','bodyX','staturePixels'])assert.equal(alignment.original[key],alignment.cyborg[key],uid+' '+side+' preserves Original '+key);
     assert.equal(await page.evaluate(({uid,slot})=>CQC_COSTUMES_PASS17.chosen(slot,uid),{uid,slot}),before,'Preview must not equip');
     const layout=await captureLayout(page);assert.equal(layout.overflow,false);
     if(uid===fightUIDs[1]&&slot===1){
      report.wardrobeScreenshot=folder+'/wardrobe-'+mode+'-'+viewport.width+'.png';await page.screenshot({path:report.wardrobeScreenshot});
     }
     await dialog.getByRole('button',{name:'Équiper',exact:true}).click();await dialog.waitFor({state:'detached'});
     await page.waitForFunction(({uid,slot})=>CQC_COSTUMES_PASS17.chosen(slot,uid)==='cyborg'&&CQC_COMBAT_SPRITES.status(uid,{costume:'cyborg'}).ready,{uid,slot},{timeout:45000});
     if(jonathanEvidence){
      await page.waitForTimeout(180);
      const screenshot=folder+'/jonathan-cyborg-'+mode+'-'+viewport.width+'-slot'+slot+'.png';await page.screenshot({path:screenshot});
      jonathanEvidence.afterChoice='cyborg';jonathanEvidence.cyborgScreenshot=screenshot;jonathanEvidence.signedCyborgFrame=entry.frame;jonathanEvidence.sharedConvention=alignment;
      jonathanEvidence.cyborgRenderedCanvas=await captureExistingCanvas(page,mode==='versus'?(slot===0?'#p1Portrait':'#p2Portrait'):'#game',folder+'/jonathan-canvas-cyborg-'+mode+'-'+viewport.width+'-slot'+slot+'.png');
      jonathanEvidence.cyborgDatum=await page.evaluate(({uid,side})=>CQC_COMBAT_SPRITES.previewDatum({uid,costume:'cyborg'},side==='right'?1:-1),{uid,side});
      report.jonathanOriginalAlignment.slots.push(jonathanEvidence);
     }
     report.wardrobeSelections.push({uid,slot,direction:side,status:'PASS',nativeDraw:draw,nativeDecode:decoded,runtimeEntry:entry,alignment,layout,previewBeforeEquip:true,realEquipButton:true,selected:'cyborg'});
    }
   }
   assert.equal(report.wardrobeSelections.length,report.expectedSelections);
   await selectFighters(page,mode,fightUIDs[0],fightUIDs[1]);
   report.equippedSelectionScreenshot=folder+'/selection-equipped-'+mode+'-'+viewport.width+'.png';await page.screenshot({path:report.equippedSelectionScreenshot});
   if(mode==='versus'){
    await page.locator('#matchSettingsButtonPass17').click();await page.locator('#mode').selectOption('local');
    await page.locator('#matchSettingsPass17').getByRole('button',{name:'APPLIQUER',exact:true}).click();
    await page.locator('#launch').click();await page.locator('#stageConfirmPass17').click();
    await page.waitForFunction(()=>!!__CQC053Versus.getState()?.a&&__CQC053Versus.getState().frame>0,{timeout:45000});
   }else{
    await page.locator('#coreMatchSettingsButtonPass17').click();const local=page.locator('[data-mode="local"]');if(await local.count())await local.click();
    await page.locator('#coreMatchSettingsPass17 [data-core-close]').click();await page.locator('#start').click();await page.locator('#coreStageConfirmPass17').click();
    await page.waitForFunction(()=>CQC.playing&&CQC.match?.frame>0,{timeout:45000});
   }
   await page.waitForFunction(mode=>(mode==='versus'?__CQC053Versus.getState():CQC.match).phase==='fight',mode,{timeout:45000});
   const snap=()=>page.evaluate(mode=>{
    const match=mode==='versus'?__CQC053Versus.getState():CQC.match,actors=mode==='versus'?[match.a,match.b]:match.fighters;
    return{frame:match.frame,phase:match.phase,actors:actors.map(actor=>({uid:actor.f?.uid||actor.uid||('core__'+actor.id),costume:actor.costume||actor.f?.costume,x:actor.x,y:actor.y,facing:actor.facing??actor.face,life:actor.life??actor.hp,meter:actor.meter})),draws:__cyborgQaDraws.filter(draw=>draw.canvasId==='game'||(!draw.canvasId&&!draw.canvasClass)).slice(-8),blits:__cyborgQaBlits.slice(-4)};
   },mode);
   await page.evaluate(()=>{__cyborgQaDraws=[];__cyborgQaBlits=[];});await page.waitForTimeout(300);
   const before=await snap();
   await page.locator('#game').focus();
   await page.keyboard.down('ArrowRight');await page.waitForTimeout(600);await page.keyboard.up('ArrowRight');await page.waitForTimeout(150);
   const afterP1=await snap();
   await page.keyboard.down('KeyA');await page.waitForTimeout(350);await page.keyboard.up('KeyA');await page.waitForTimeout(150);
   for(let i=0;i<3;i++){await page.keyboard.press('KeyJ');await page.keyboard.press('KeyF');await page.waitForTimeout(100);}
   const after=await snap();
   assert.ok(after.frame>before.frame);assert.ok(Math.abs(afterP1.actors[0].x-before.actors[0].x)>1,'Actual P1 keyboard movement');
   assert.ok(Math.abs(after.actors[1].x-afterP1.actors[1].x)>1,'Actual P2 keyboard movement');
   assert.deepEqual(after.actors.map(actor=>actor.uid),fightUIDs);
   assert.ok(after.actors.every(actor=>actor.costume==='cyborg'),'Both equipped costumes reach real combat actors');
   const choices=await page.evaluate(uids=>uids.map((uid,slot)=>({uid,slot,costume:CQC_COSTUMES_PASS17.chosen(slot,uid)})),fightUIDs);assert.ok(choices.every(choice=>choice.costume==='cyborg'));
   const sceneNativeDraws=await page.evaluate(()=>__cyborgQaDraws.filter(draw=>draw.canvasId==='game'||(!draw.canvasId&&!draw.canvasClass)));
   assert.ok(sceneNativeDraws.some(draw=>draw.url.includes('/'+fightUIDs[0]+'/right.png')));
   assert.ok(sceneNativeDraws.some(draw=>draw.url.includes('/'+fightUIDs[1]+'/left.png')));
   for(const draw of sceneNativeDraws){const side=draw.url.endsWith('/left.png')?'left':'right',uid=fightUIDs.find(uid=>draw.url.includes('/'+uid+'/'));if(!uid)continue;assert.deepEqual(draw.args.slice(0,4),normalizeGeometry(approvedByUID.get(uid),side).rect);assert.ok(draw.transform.a>0&&draw.transform.d>0,'No mirrored game/scene drawing');}
   const blits=await page.evaluate(()=>__cyborgQaBlits);
   if(mode==='core'){assert.ok(sceneNativeDraws.some(draw=>!draw.canvasConnected),'Core native sprites drawn in actual offscreen scene');assert.ok(blits.length>0,'Actual offscreen scene is blitted to game canvas');}
   report.combatScreenshot=folder+'/combat-'+mode+'-'+viewport.width+'.png';await page.screenshot({path:report.combatScreenshot});
   report.combat={status:'PASS',realKeyboardInput:true,keys:['ArrowRight','KeyA','KeyJ','KeyF'],nativeDrawingSurface:mode==='core'?'offscreen-scene-then-game-canvas':'game-canvas',manuallyInjectedPositions:false,manuallyInjectedGaugeHPOrVictory:false,before,afterP1,after,choices,sceneNativeDraws,offscreenToGameBlits:blits,screenshot:report.combatScreenshot,campaignVictoryClaimed:false};
   report.bindingsAfter=await page.evaluate(mode=>mode==='versus'?__CQC053Versus.getBindings():CQC.getControls(),mode);assert.deepEqual(report.bindingsAfter,report.bindingsBefore);
   report.layout=await captureLayout(page);assert.equal(report.layout.overflow,false);
   assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);assert.deepEqual(requestFailures,[]);assert.deepEqual(consoleErrors,[]);
   report.status='PASS';console.log(JSON.stringify({mode,width:viewport.width,selections:report.wardrobeSelections.length,status:'PASS'}));
  }catch(error){
   report.status='FAIL';report.error=String(error);report.errorStack=error.stack;console.log(JSON.stringify({mode,width:viewport.width,status:'FAIL',error:String(error)}));
   await page.screenshot({path:folder+'/failure-'+mode+'-'+viewport.width+'.png'}).catch(()=>{});
  }finally{await context.close();await flushReport();}
 }
}finally{await browser.close();}
assert.equal(sha(await readFile(artPath)),artReviewSHA256,'Independent art report remains unchanged');
for(const pin of sourceMetadataPins)assert.equal(sha(await readFile(pin.file)),pin.sha256,'Source art/geometry metadata remains unchanged: '+pin.file);
for(const scope of ['standard','optin'])assert.equal(sha(await readFile(folder+'/baseline-'+scope+'-runtime.json')),baselineSHA256[scope],'Existing runtime baseline remains unchanged');
if(reports.length!==4||reports.some(report=>report.status!=='PASS'))process.exitCode=1;
