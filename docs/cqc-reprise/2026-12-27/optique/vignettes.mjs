// Render the neutral, supplied rigs into a single transparent contact sheet.
// The menu can show the full roster without reserving any combat atlas.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const cap=process.env.CQC_CAPTURE;
assert.ok(cap,'Set CQC_CAPTURE to a scratch directory');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 await page.route(/^https:/,route=>route.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/modules/arsenal-files-v044.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__CQC044Arsenal?.engine);
 await page.evaluate(()=>__CQC044Arsenal.show('records'));
 const snapshot=await page.evaluate(async()=>{
  const E=ArsenalEngine,M=CQC_PASS18_MACHINES,P=CQC_PASS28_ARSENAL_PRESENTATION;
  const w=360,h=216,cols=7,rows=5;
  const canvas=document.createElement('canvas'),out=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=w*cols;canvas.height=h*rows;
  const ids=[],checks=[];
  for(const [index,def]of __CQC044Arsenal.data.machines.entries()){
   const s=E.create(def,{mode:'practice'});
   if(!await M.whenReadyBoss(def.id))throw Error(def.id);
   const b=M.arsenalGeometry(s).framingBounds;
   const width=def.id==='bic'?Math.max(b.width,s.def.parts[2].x-s.def.parts[0].x+50):b.width;
   const z=Math.min((w-40)/width,(h-32)/b.height);
   const ox=index%cols*w,oy=Math.floor(index/cols)*h;
   out.save();
   out.setTransform(z,0,0,z,ox+w/2-(b.left+b.right)*z/2,oy+h/2-(b.top+b.bottom)*z/2);
   if(!M.drawArsenal(out,s,true))throw Error('Missing art '+def.id);
   P.drawLaunchClamps(out,s);
   out.restore();
   const pixels=out.getImageData(ox,oy,w,h).data;
   let ink=0,minX=w,maxX=0,minY=h,maxY=0;
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]>80){
    const x=(i>>>2)%w,y=Math.floor(i/(4*w));
    ink++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   }
   ids.push(def.id);checks.push({id:def.id,ink,margin:Math.min(minX,minY,w-maxX-1,h-maxY-1)});
  }
  return {ids,checks,webp:canvas.toDataURL('image/webp',.94).split(',')[1]};
 });
 assert.equal(new Set(snapshot.ids).size,35);
 await writeFile(join(cap,'registre-machines.json'),JSON.stringify(snapshot.checks,null,2)+'\n');
 await writeFile(join(cap,'registre-machines.webp'),Buffer.from(snapshot.webp,'base64'));
 assert.deepEqual(snapshot.checks.filter(row=>row.ink<800||row.margin<4),[]);
 console.log(snapshot.ids.join(' '));
}finally{await browser.close();server.close();}
