/** Check actual compositing, including asymmetric planes and the floor under both fighters. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root=resolve(process.env.CQC_TEST_DIST==='1'?'dist':'public','cqc');
const {stages}=JSON.parse(await readFile(resolve(root,'data/veilbreak-content.json')));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined});
try{
  const page=await browser.newPage();
  const origin='http://localhost';
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<script src="/originals/veilbreak/stage-layers.js"></script>'});
    const file=resolve(root,url.pathname.slice(1));
    if(!file.startsWith(root+sep))return route.abort();
    await route.fulfill({path:file});
  });
  await page.goto(origin);
  const records=[];
  for(const scene of stages){
    const row=await page.evaluate(async scene=>{
      const c=document.createElement('canvas');
      c.width=1280;c.height=720;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const api=window.VeilbreakLayers;
      let reduced=false;
      window.VeilbreakFX={reducedMotion:()=>reduced};
      const planes=await api.load(scene,async path=>{
        const image=new Image();image.src='/'+path;await image.decode();return {image};
      });
      const draw=(items,frame,front)=>{
        ctx.clearRect(0,0,c.width,c.height);
        api.draw(ctx,items,frame,front);
      };
      function alphaRange(){
        const rgba=ctx.getImageData(0,568,1280,1).data;
        let lo=255,hi=0;
        for(let i=3;i<rgba.length;i+=4){lo=Math.min(lo,rgba[i]);hi=Math.max(hi,rgba[i]);}
        return [lo,hi];
      }
      const floor=planes.filter(p=>p.role==='floor');
      let support=255,cover=0,holes=0;
      const samples=[];
      for(const frame of [0,60,150,500,1300]){
        draw(floor,frame,false);support=Math.min(support,alphaRange()[0]);
        draw(planes,frame,true);cover=Math.max(cover,alphaRange()[1]);
        draw(planes,frame,false);api.draw(ctx,planes,frame,true);
        const rgba=ctx.getImageData(0,0,c.width,c.height).data;
        let hash=0;
        for(let i=3;i<rgba.length;i+=4){
          if(!rgba[i])holes++;
          if(i%52===3)hash=Math.imul(hash^rgba[i-2],16777619);
        }
        samples.push(hash);
        if(frame===500)reduced=true;
      }
      return {id:scene.id,support,cover,holes,reducedRest:samples[0]===samples.at(-1),movingFrames:new Set(samples.slice(0,4)).size};
    },scene);
    records.push(row);
  }
  console.log(JSON.stringify({chromium:browser.version(),sampleFrames:[0,60,150,500],reducedFrame:1300,records},null,2));
  assert.equal(records.length,20);
  for(const row of records){
    assert.ok(row.support>=250&&row.cover<=2&&!row.holes,row.id);
    assert.ok(row.reducedRest&&row.movingFrames===4,row.id);
  }
}finally{await browser.close();}
