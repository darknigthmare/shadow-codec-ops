// Isolated browser smoke check using the production sprite and stage renderers.
// It loads only this lot's existing costume records, never synthetic replacements.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const modulePath=process.env.CQC_PLAYWRIGHT_MODULE||'playwright';
const {chromium}=await import(modulePath.startsWith('/')?pathToFileURL(modulePath).href:modulePath);
const root=fileURLToPath(new URL('../public/cqc/',import.meta.url));
const output=resolve(process.env.CQC_RISING_OUTPUT||'/tmp/cqc-rising-browser');
await mkdir(output,{recursive:true});
const targets=[['core__raiden','mgr-custom-body-blue'],['core__raiden','mgr-custom-body-red'],
 ['core__raiden','mgr-custom-body-desperado'],['core__raiden','mgr-mariachi-uniform'],
 ['core__raiden','official--business-suit'],['core__raiden','official--epilogue-suit'],
 ['core__sam','official--dlc-original-right-arm']];
const source=await readFile(resolve(root,'src/cqc-lot4-static-costumes-20261203.js'),'utf8');
const native=JSON.parse(source.match(/const additions = (\[[\s\S]*?\n\]);/)[1])
 .filter(r=>targets.some(([uid,id])=>r.uid===uid&&r.option.id===id));
assert.equal(native.length,4);
const catalogs={CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{}},
 CQC_COMBAT_COSTUME_CATALOG:{schema:'cqc.combat-costumes/1',entries:{
 core__raiden:{default:'original',options:[{id:'original'},...native.map(r=>r.option)]},
 core__sam:{default:'original',options:[{id:'original'}]}}}};
const scripts=['cqc-wardrobe-pages','cqc-releve-actions','cqc-sprite-renderer','cqc-zombie-archive',
 'cqc-pass17-costumes','cqc-pass16-core-sprites','cqc-pass17-core-costumes',
 'cqc-stage-layers','cqc-rising-stage-completion-20261214'];
const html='<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}canvas{display:block}</style><canvas width="1280" height="720"></canvas><script>Object.assign(window,'+JSON.stringify(catalogs).replaceAll('<','\\u003c')+')</script>'+scripts.map(s=>'<script src="/src/'+s+'.js"></script>').join('');
const misses=[];
const server=createServer(async(req,res)=>{try{
 const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
 if(pathname==='/review'){res.setHeader('content-type','text/html');res.end(html);return;}
 if(pathname==='/favicon.ico'){res.statusCode=204;res.end();return;}
 const file=resolve(root,'.'+pathname);if(!file.startsWith(resolve(root)+'/'))throw Error('outside root');
 res.setHeader('content-type',({'.js':'text/javascript','.png':'image/png','.json':'application/json','.html':'text/html'})[extname(file)]||'application/octet-stream');
 res.end(await readFile(file));
 }catch(e){misses.push(req.url);res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const report={scope:'production renderers with seven actual wardrobe records; not a full application build',
 errors:[],assets:{},costumes:[],stages:[],screenshots:[]};
const received=new Map();
try{
 browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,
 args:['--disable-gpu','--disable-dev-shm-usage']});report.browser=browser.version();
 const page=await browser.newPage({viewport:{width:1920,height:720}});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('response',response=>{
  const file=new URL(response.url()).pathname.slice(1);
  if(file.endsWith('.png'))received.set(file,response.body().then(b=>createHash('sha256').update(b).digest('hex')));
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/review',{waitUntil:'load'});
 for(const [uid,costume] of targets){
  const result=await page.evaluate(async({uid,costume})=>{
   const fighter={uid,costume},renderer=CQC_COMBAT_SPRITES;
   await renderer.whenReady(uid,{costume});
   const entry=renderer.getPlayableEntry(uid,{costume}),canvas=document.querySelector('canvas');
   canvas.width=1920;canvas.height=660;const ctx=canvas.getContext('2d');
   const names=['walk','guard','crouch','attack','hit','ko'],draws=[],assets={};
   ctx.fillStyle='#19242c';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.font='18px sans-serif';ctx.fillStyle='#f0e2b4';ctx.fillText(uid+' / '+costume,18,26);
   for(const [row,face] of [[0,1],[1,-1]]){
    const directional=face===entry.facing?entry.actions:entry.oppositeActions;
    for(let i=0;i<names.length;i++){
     const action=names[i],x=160+i*320,y=300+row*320;
     ctx.strokeStyle='#4b606b';ctx.beginPath();ctx.moveTo(i*320+12,y);ctx.lineTo(i*320+308,y);ctx.stroke();
     const frame=directional[action].frames[0],drawn=renderer.draw(ctx,fighter,x,y,face,1,{[action]:true,time:0,entityKey:costume+face+action});
     draws.push({action,face,drawn,file:frame.file,rect:frame.rect,reflected:frame.reflected===true});
     assets[frame.file]=frame.sha256;
     ctx.fillStyle='#cbd7dc';ctx.fillText((face===1?'D':'G')+' · '+action,i*320+12,y+25);
    }
   }
   return {uid,costume,draws,assets,status:renderer.status(uid,{costume})};
  },{uid,costume});
  assert.equal(result.draws.length,12);assert.ok(result.draws.every(r=>r.drawn&&!r.reflected));
  assert.equal(new Set(result.draws.map(r=>r.file)).size,2);
  Object.assign(report.assets,result.assets);delete result.assets;report.costumes.push(result);
  const file=costume+'.png';await page.locator('canvas').screenshot({path:resolve(output,file)});report.screenshots.push(file);
 }
 const ids=['mgr_wm_japanese_garden','mgr_wm_reception','mgr_pakistan_airfield_apron'];
 for(const id of ids)for(const camera of [0,-220,220]){
  const result=await page.evaluate(async({id,camera})=>{
   await CQC_STAGE_LAYERS.preload(id);const canvas=document.querySelector('canvas');canvas.width=1280;canvas.height=720;
   const ctx=canvas.getContext('2d'),o={camera,time:0,zoom:1,preview:true};
   const background=CQC_STAGE_LAYERS.drawBackground(ctx,id,o);
   const actors=[CQC_COMBAT_SPRITES.draw(ctx,{uid:'core__raiden',costume:'mgr-custom-body-blue'},410-camera,568,1,1,{guard:true}),
    CQC_COMBAT_SPRITES.draw(ctx,{uid:'core__sam',costume:'official--dlc-original-right-arm'},870-camera,568,-1,1,{attack:true})];
   const foreground=CQC_STAGE_LAYERS.drawForeground(ctx,id,o);
   const stage=CQC_RISING_STAGE_COMPLETION.stages.find(s=>s.id===id);
   return {id,camera,background,foreground,actors,status:CQC_STAGE_LAYERS.status(id),assets:Object.fromEntries(stage.layers.map(l=>[l.file,l.sha256]))};
  },{id,camera});
  assert.ok(result.background&&result.foreground&&result.actors.every(Boolean));
  assert.equal(result.status.state,'ready');assert.deepEqual(result.status.errors,[]);
  Object.assign(report.assets,result.assets);delete result.assets;report.stages.push(result);
  const file=id+'-'+camera+'.png';await page.locator('canvas').screenshot({path:resolve(output,file)});report.screenshots.push(file);
 }
 for(const [file,expected] of Object.entries(report.assets))assert.equal(await received.get(file),expected,'Delivered PNG SHA256: '+file);
 assert.deepEqual(report.errors,[]);assert.deepEqual(misses,[]);
 report.summary={costumes:report.costumes.length,distinctActionDraws:report.costumes.flatMap(r=>r.draws).length,
  stages:ids.length,stageViews:report.stages.length,verifiedPNGs:Object.keys(report.assets).length,missingRequests:misses};
 await writeFile(resolve(output,'browser-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({browser:report.browser,...report.summary,errors:report.errors}));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
