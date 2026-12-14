// Render the three standing poses at a shared game scale, without the match HUD.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-component-update','--disk-cache-size=1000000','--disable-gpu']});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(120000);
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const {jpeg,results}=await page.evaluate(async()=>{
    const s=CQC_COMBAT_SPRITES,out=document.createElement('canvas'),results=[];
    out.width=1536;out.height=1080;
    const c=out.getContext('2d'),floor=912;
    const label=(title,x,y,size,color,weight=600)=>{
      c.font=weight+' '+size+'px system-ui';c.fillStyle=color;c.fillText(title,x,y);
    };
    c.fillStyle='#061314';c.fillRect(0,0,out.width,out.height);
    label('CQC    /    VERSUS LEGACY',48,55,22,'#95d8bd',700);
    c.textAlign='right';label('ADAPTATIONS     /     14 DÉCEMBRE 2026',1488,55,20,'#b2c5bd');
    c.textAlign='left';
    const titles=['Nage Pacifique','Pilote de ZEKE','Évasion VR'];
    for(const [index,row] of CQC_ADAPTATIONS_PAGES.entries()){
      const {uid,id}=row,actor={...__CQC055Versus.fighters.find(f=>f.uid===uid),costume:id};
      const entry=s.getPlayableEntry(uid,actor);
      if(!await s.whenReady(uid,actor))throw Error(id);
      const canvas=document.createElement('canvas');
      canvas.width=480;canvas.height=840;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const box={x:0,y:0,width:480,height:840,padding:12};
      for(const face of [-1,1]){
        const original=s.previewGeometry({...actor,costume:'original'},box,face);
        const preview=s.previewGeometry(actor,box,face);
        if(!original||!preview||Math.abs(original.floor-preview.floor)>.01||
            Math.abs(original.standingHeight-preview.standingHeight)>.01||
            Math.abs(preview.datum.sourceX-row.previewDatumX)>.01)throw Error('Alignement '+id);
        ctx.clearRect(0,0,480,840);
        ctx.imageSmoothingQuality='high';
        if(!s.draw(ctx,actor,240,820,face,3.8,{time:0}))throw Error(id);
        const data=ctx.getImageData(0,0,480,840).data;
        let l=480,r=0,t=840,b=0;
        for(let i=3;i<data.length;i+=4)if(data[i]>=64){
          const x=(i>>2)%480,y=Math.floor((i>>2)/480);
          l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
        }
        if(l<1||r>=479||t<1||Math.abs(b-819)>1||Math.abs(b-t+1-entry.displayHeight*3.8)>2)
          throw Error('Cadre '+JSON.stringify([id,face,l,r,t,b,entry.displayHeight]));
        results.push({id,face,height:b-t+1,foot:b,margin:Math.min(l,479-r)});
      }
      const x=24+index*500;
      const light=c.createRadialGradient(x+244,480,8,x+244,480,518);
      light.addColorStop(0,'#466860');light.addColorStop(1,'#0e2424');
      c.fillStyle=light;c.fillRect(x,88,488,854);
      c.fillStyle='#b7dcd913';
      for(let y=floor;y>=88;y-=44)c.fillRect(x,y,488,1);
      for(let u=x+24;u<x+488;u+=44)c.fillRect(u,88,1,854);
      c.fillStyle='#c2dfd8a8';c.fillRect(x,floor,488,1);
      c.fillStyle='#02141677';c.beginPath();c.ellipse(x+244,floor,166,12,0,0,2*Math.PI);c.fill();
      c.drawImage(canvas,x+4,floor-820);
      label(index===2?'X RAIDEN     /     VR':'PAZ     /     PEACE WALKER',x+20,987,19,'#9bcebd');
      label(titles[index],x+20,1037,35,'#f9f4e3',700);
    }
    return {results,jpeg:out.toDataURL('image/jpeg',.91).split(',')[1]};
  });
  assert.equal(results.length,6);
  assert.deepEqual(errors,[]);
  console.table(results);
  if(process.argv[2])await writeFile(process.argv[2],Buffer.from(jpeg,'base64'));
}finally{await browser?.close();server.close()}
