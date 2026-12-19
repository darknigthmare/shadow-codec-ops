/* QA at the combat canvas's native world scale, using the live registration. */
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { createHash } from 'node:crypto';
const sources=JSON.parse(await readFile(new URL('../../scale/qa/alpha-bounds.json',import.meta.url)));
const game=new URL('../../../../../public/cqc/',import.meta.url);
const {enemies}=JSON.parse(await readFile(new URL('data/veilbreak-content.json',game)));
const group=enemies.filter(f=>f.visual.kind==='machine'&&f.loreHeightMeters===.7);
assert.equal(group.length,8);
for(const f of group){
  const filename='originals/veilbreak/assets/enemies/'+f.id+'.png';
  assert.equal(createHash('sha256').update(await readFile(new URL(filename,game))).digest('hex'),sources[f.id].sha256);
}
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1296,height:940}});
  const failures=[];
  page.on('pageerror',err=>failures.push(err.message));
  await page.goto(base+'veilbreak.css');
  for(const name of ['battle-space','battle-machines','small-machines'])await page.addScriptTag({url:base+name+'.js'});
  const data=await page.evaluate(async({base,group})=>{
    const report={};
    const pack=await VeilbreakMachinery.load(group.map(f=>f.id),()=>{throw new Error('Unplanned load');});
    document.body.style='margin:0;background:#111b20;color:#fff';
    document.body.innerHTML='<canvas width="1296" height="940" style="display:block"></canvas>';
    const page=document.querySelector('canvas').getContext('2d');
    const off=document.createElement('canvas'),out=document.createElement('canvas');
    const view=out.getContext('2d',{willReadFrequently:true});
    out.width=216;out.height=112;
    const cases=[
      ['PNG',null],
      ['Déplacement',{frame:21,walk:.65,distance:7}],
      ['Retour',{frame:47,walk:2,direction:-1,distance:-11}],
      ['Préparation',{frame:70,windup:.82}],
      ['Garde',{frame:90,guard:true,brace:1}],
      ['Impact',{frame:112,hit:true,kick:1}]
    ];
    page.textAlign='center';page.font='bold 14px monospace';page.fillStyle='#cee8da';
    cases.forEach(([label],i)=>page.fillText(label,i*216+108,27));
    for(const [row,f] of group.entries()){
      const id=f.id;
      const image=new Image();image.src=base+'assets/enemies/'+id+'.png';await image.decode();
      const w=off.width=image.naturalWidth,h=off.height=image.naturalHeight;
      const c=off.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
      const rgba=c.getImageData(0,0,w,h).data;
      let minX=w,minY=h,maxX=0,maxY=0;
      for(let i=3;i<rgba.length;i+=4)if(rgba[i]>24){
        const x=(i>>2)%w,y=Math.floor((i>>2)/w);
        minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
      }
      const bounds={x:minX,y:minY,w:maxX+1-minX,h:maxY+1-minY};
      const {w:width,h:height}=VeilbreakSpace.measure(f,bounds);
      const module=pack.get(id)?.module;
      if(module!==VeilbreakSmall)throw new Error(id+' disconnected');
      const pose={id,width,height,walk:null,direction:1,frame:0,windup:0,strike:0,recover:0,guard:false,hit:false,dead:false,still:false,phase:0};
      const atFloor=104,x=(out.width-width)/2;
      function draw(extra){
        view.clearRect(0,0,out.width,out.height);
        view.save();view.translate(x,atFloor-height);
        if(extra)module.draw(view,image,bounds,{...pose,...extra});
        else view.drawImage(image,bounds.x,bounds.y,bounds.w,bounds.h,0,0,width,height);
        view.restore();
        return view.getImageData(0,0,out.width,out.height).data;
      }
      function change(a,b){
        let diff=0;
        for(let i=0;i<a.length;i+=4){
          if(Math.abs(a[i+3]-b[i+3])>16||Math.max(a[i+3],b[i+3])>32&&Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>54)diff++;
        }
        return diff;
      }
      const still=change(draw({still:true}),draw({...cases[1][1],still:true}));
      const dead=change(draw({dead:true}),draw({...cases[2][1],dead:true}));
      const baseSprite=draw(null);
      const changes=[];
      for(const [col,[,state]] of cases.entries()){
        const pixels=draw(state);
        if(col>0)changes.push(change(baseSprite,pixels));
        const left=col*out.width,top=40+row*out.height;
        page.fillStyle=(row+col)%2?'#253138':'#28383e';page.fillRect(left,top,out.width,out.height);
        page.fillStyle='#516566';page.fillRect(left,top+atFloor,out.width,1);
        page.drawImage(out,left,top);
      }
      let overflow=0,baseMovement=0;
      const opaque=baseSprite.reduce((n,x,i)=>n+(i%4===3&&x>24),0);
      for(let step=-18;step<=18;step++){
        const pixels=draw({frame:step+20,walk:Math.abs(step/3),distance:step*2,direction:Math.sign(step)||1});
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]>24){
          const col=(i>>2)%out.width,row=Math.floor((i>>2)/out.width);
          if(row>atFloor||row===0||col===0||col===out.width-1)overflow++;
        }
        if(f.controllerRequirements?.stationary){
          const lower=4*74*out.width;
          baseMovement+=change(pixels.subarray(lower),baseSprite.subarray(lower));
        }
      }
      report[id]={bounds,opaque,changedPixels:changes,reducedMotionDrift:still,defeatedDrift:dead,
        outsideCanvasOrBelowFloor:overflow,...(f.controllerRequirements?.stationary?{baseMovement}:{})};
    }
    return report;
  },{base,group});
  assert.deepEqual(failures,[]);
  await page.screenshot({path:new URL('contact.png',import.meta.url).pathname});
  const proof=JSON.stringify(data,null,2)+'\n';
  await writeFile(new URL('contact.json',import.meta.url),proof);
  for(const [id,p] of Object.entries(data)){
    assert.equal(p.bounds.w,sources[id].w,id);
    assert.equal(p.bounds.h,sources[id].h,id);
    assert.equal(p.outsideCanvasOrBelowFloor,0,id);
    assert.equal(p.reducedMotionDrift+p.defeatedDrift+(p.baseMovement||0),0,id);
    assert.ok(p.changedPixels.every(v=>v>4),id);
  }
  console.log('8 original sprites · 296 movement samples · 0 spill · static base, reduced motion and knockout stable');
}finally{
  await browser?.close();
  server.close();
}
