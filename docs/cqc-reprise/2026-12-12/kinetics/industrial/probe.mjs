import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';

const base = path.resolve(import.meta.dirname, '../../../../../public/cqc');
const modulePath = 'originals/veilbreak/industrial-machines.js';
const hash = async file => createHash('sha256').update(await readFile(path.join(base, file))).digest('hex');
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const host = 'http://127.0.0.1:' + server.address().port;
const data = JSON.parse(await readFile(path.join(base, 'data/veilbreak-content.json')));
const results = {
  moduleSHA256:await hash(modulePath), chromium:browser.version(),
  scope:'Canvas layers at single-opponent game scale. Left at rest, right during pressure release. No game simulation.',
  images:[],errors:[]
};
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror', err => results.errors.push(err.message));
  await page.goto(host + '/originals/veilbreak/battle.css');
  for(const file of ['originals/veilbreak/battle-space.js', modulePath]) await page.addScriptTag({url:host + '/' + file});
  for (const id of ['umbra_r1','cinder_pump','counterweight','spanbreaker']) {
    const boss = data.bosses.find(b => b.id==='vb_boss_'+id);
    const {view,...entry} = await page.evaluate(async ({boss,host}) => {
      const image = new Image();
      image.src = host + '/' + boss.sprite;
      await image.decode();
      const canvas = (w,h) => {
        const node = document.createElement('canvas');
        node.width = Math.ceil(w);
        node.height = Math.ceil(h);
        return node.getContext('2d',{willReadFrequently:true});
      };
      const {naturalWidth:w,naturalHeight:h} = image;
      const source = canvas(w,h);
      source.drawImage(image,0,0);
      const pixels = source.getImageData(0,0,w,h).data;
      let minX=w,minY=h,maxX=0,maxY=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(pixels[(y*w+x)*4+3]<=24) continue;
        minX=Math.min(minX,x); minY=Math.min(minY,y);
        maxX=Math.max(maxX,x); maxY=Math.max(maxY,y);
      }
      const bounds={x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};
      const shape=VeilbreakSpace.measure(boss,bounds);
      const zoom=Math.min(1,445/shape.h,806/shape.w,1080/(230+shape.w));
      const width=shape.w*zoom,height=shape.h*zoom;
      const idlePose={id:boss.id,width,height,walk:null,direction:1,frame:7,phase:0,windup:0,strike:0,recover:0,still:false,dead:false,guard:false,hit:false};
      const active={frame:46,walk:1.5,phase:2,recover:.46};
      const sample=canvas(width,height);
      const frame=opts=>{
        sample.clearRect(0,0,width+1,height+1);
        if(opts===null)sample.drawImage(image,minX,minY,bounds.w,bounds.h,0,0,width,height);
        else VeilbreakIndustrial.draw(sample,image,bounds,{...idlePose,...opts});
        return sample.getImageData(0,0,Math.ceil(width),Math.ceil(height)).data;
      };
      function diff(a,b,from=0){
        let n=0;
        for(let i=from;i<a.length;i+=4){
          if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3])>10)n++;
        }
        return n;
      }
      const rest=frame({}),still=frame({still:true}),dead=frame({dead:true}),native=frame(null);
      const checks={
        idle:diff(rest,frame({frame:25})),
        walk:diff(rest,frame({walk:1.5})),
        reverse:diff(frame({walk:1.5}),frame({walk:1.5,direction:-1})),
        charge:diff(rest,frame({windup:.98})),
        release:diff(rest,frame({recover:.49})),
        phase:diff(rest,frame({phase:2})),
        still:diff(still,frame({still:true,frame:44,walk:2.5,strike:.9})),
        dead:diff(dead,frame({...active,dead:true})),
        repeat:diff(rest,frame({})),
        floor:diff(native,frame(active),Math.floor(height*.943)*Math.ceil(width)*4)
      };
      const panelWidth=Math.ceil(width)+24;
      const panel=canvas(2*panelWidth,height+24);
      panel.fillStyle='#56717a';
      panel.fillRect(0,0,panel.canvas.width,panel.canvas.height);
      panel.translate(12,12);
      VeilbreakIndustrial.draw(panel,image,bounds,idlePose);
      panel.translate(panelWidth,0);
      VeilbreakIndustrial.draw(panel,image,bounds,{...idlePose,...active});
      return {id:boss.id,bounds,gamePixels:[Math.round(width),Math.round(height)],checks,view:panel.canvas.toDataURL('image/webp',.96)};
    },{boss,host});
    entry.spriteSHA256=await hash(boss.sprite);
    results.images.push(entry);
    console.log(entry.id,entry.checks);
    await writeFile(path.join(import.meta.dirname,entry.id+'.webp'),Buffer.from(view.split(',')[1],'base64'));
    for (const [k,v] of Object.entries(entry.checks)) {
      if(['still','dead','repeat','floor'].includes(k))assert.equal(v,0,entry.id+' '+k);
      else assert.ok(v>0,entry.id+' '+k);
    }
  }
  assert.deepEqual(results.errors,[]);
  await writeFile(path.join(import.meta.dirname,'probe.json'),JSON.stringify(results,null,2)+'\n');
} finally {
  await browser.close();
  server.close();
}
