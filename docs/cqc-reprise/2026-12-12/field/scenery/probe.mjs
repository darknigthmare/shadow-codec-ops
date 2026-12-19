import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';

const base = path.resolve(import.meta.dirname, '../../../../../public/cqc');
const {stages} = JSON.parse(await readFile(path.join(base,'data/veilbreak-content.json')));
const modules = ['battle-fx.js','stage-atmosphere.js','scenery-motion.js','stage-layers.js'];
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH,args:['--disable-dev-shm-usage','--disk-cache-size=1048576']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const host = 'http://127.0.0.1:' + server.address().port;
const results = {
  scope:'Native 1280x720 background and foreground, same camera and weather at frame 117. Compare scenery at 117 and 305. No actors or HUD.',
  thresholds:'changed counts pixels with RGB difference sum > 9. repeat, still and floor (y >= 540) require exact matching RGBA.',
  chromium:browser.version(),sha256:{},desktop:[],touch:[],errors:[]
};
try {
  for (const name of modules) results.sha256[name] = createHash('sha256')
    .update(await readFile(path.join(base,'originals/veilbreak',name))).digest('hex');
  for(const mobile of [false,true]) {
    const page = await browser.newPage({viewport:mobile ? {width:812,height:375} : {width:1280,height:720},hasTouch:mobile});
    page.on('pageerror',err=>results.errors.push(err.message));
    page.on('response',res=>{if(res.status()>=400)results.errors.push(res.url())});
    await page.goto(host+'/originals/veilbreak/battle.css');
    for(const name of modules)await page.addScriptTag({url:host+'/originals/veilbreak/'+name});
    const {entries,view} = await page.evaluate(async ({stages,host,mobile})=>{
      const stageLayer = VeilbreakLayers, scenery = VeilbreakScenery;
      const canvas = (width,height)=>{
        const cv = document.createElement('canvas');
        cv.width=width;cv.height=height;
        return cv.getContext('2d',{willReadFrequently:true});
      };
      const target = canvas(1280,720), board = canvas(1280,900);
      const entries=[];
      function diff(a,b,from=0,threshold=0) {
        let n=0,lastY=-1;
        for(let i=from*1280*4;i<a.length;i+=4) {
          const d = Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3]);
          if(d>threshold){n++;lastY=Math.floor(i/(1280*4));}
        }
        return {n,lastY};
      }
      function setReduced(value) {
        localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{reducedMotion:value}}));
        window.dispatchEvent(new StorageEvent('storage',{key:'cqc-v044-profile'}));
        if(VeilbreakFX.reducedMotion()!==value)throw Error('profile');
      }
      for(const [index,stage] of stages.entries()){
        const planes = await stageLayer.load(stage,async path=>{
          const image = new Image();image.src=host+'/'+path;await image.decode();return {image};
        });
        if(planes?.length!==5)throw Error(stage.id+' missing planes');
        function render(frame=117) {
          target.clearRect(0,0,1280,720);
          stageLayer.draw(target,planes,frame,false);
          VeilbreakAtmosphere.draw(target,stage.id,frame,planes);
          stageLayer.draw(target,planes,frame,true);
          if(!target.getTransform().isIdentity||target.globalAlpha!==1||target.globalCompositeOperation!=='source-over')
            throw Error(stage.id+' canvas state');
          return target.getImageData(0,0,1280,720).data;
        }
        const first=render();
        if(!mobile)board.drawImage(target.canvas,index%4*320,Math.floor(index/4)*180,320,180);
        // Keep the five planes and ambient weather at the original frame. Only
        // change the new module's phase, including its hanging lift and tint.
        window.VeilbreakScenery={
          draw:(c,id,role,t,x,y)=>scenery.draw(c,id,role,305,x,y),
          lift:id=>scenery.lift(id,305)
        };
        const next=render(),changed=diff(first,next,0,9);
        window.VeilbreakScenery=undefined;
        const previous=render();
        window.VeilbreakScenery=scenery;
        const repeat=diff(first,render()).n;
        setReduced(true);
        const still=diff(render(),render(335)).n;
        setReduced(false);
        entries.push({id:stage.id,changed:changed.n,lastY:changed.lastY,
          visible:diff(first,previous,0,9).n,repeat,still,
          floor:diff(first,previous,540).n+diff(first,next,540).n});
      }
      return {entries,view:mobile ? null : board.canvas.toDataURL('image/webp',.86).split(',')[1]};
    },{stages,host,mobile});
    results[mobile?'touch':'desktop']=entries;
    if(view)await writeFile(path.join(import.meta.dirname,'sectors.webp'),Buffer.from(view,'base64'));
    await page.close();
  }
} finally {
  await browser.close();server.close();
}
await writeFile(path.join(import.meta.dirname,'probe.json'),JSON.stringify(results,null,2)+'\n');
assert.deepEqual(results.errors,[]);
for(const list of [results.desktop,results.touch]) {
  assert.equal(list.length,20);
  for(const row of list) {
    assert.ok(row.changed>=20 && row.visible>=20,row.id+' visible motion');
    assert.equal(row.still+row.repeat+row.floor,0,row.id+' repeat / reduced motion / floor');
  }
}
console.table(results.desktop);
console.info('20 desktop and 20 touch compositions verified');
