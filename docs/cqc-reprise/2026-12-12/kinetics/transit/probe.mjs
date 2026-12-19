import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir = import.meta.dirname, base = path.resolve(dir,'../../../../../public/cqc');
const moduleName = 'originals/veilbreak/transit-machines.js';
const source = await readFile(path.join(base,moduleName));
const roster = JSON.parse(await readFile(path.join(base,'data/veilbreak-content.json'),'utf8'));
const ids = ['aerie_09','bellwether_vt6','rail_warden','rime_cask'].map(s => 'vb_boss_'+s);
const sha256 = s => createHash('sha256').update(s).digest('hex');
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const origin = 'http://127.0.0.1:'+server.address().port;
const report = {moduleSHA256:sha256(source), chromium:browser.version(), images:[], battle:[], errors:[]};
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',err => report.errors.push(err.message));
  await page.goto(origin+'/originals/veilbreak/battle.css');
  await page.addScriptTag({url:origin+'/'+moduleName});
  await page.addScriptTag({url:origin+'/originals/veilbreak/battle-space.js'});
  for (const id of ids) {
    const boss = roster.bosses.find(b => b.id===id);
    const {full,pair,...item} = await page.evaluate(async ({boss,origin}) => {
      const image = new Image();
      image.src = origin+'/'+boss.sprite;
      await image.decode();
      const canvas = (w,h) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
      };
      const w=image.width,h=image.height, raw=canvas(w,h).getContext('2d',{willReadFrequently:true});
      raw.drawImage(image,0,0);
      const samples=raw.getImageData(0,0,w,h).data;
      let xmin=w,xmax=0,ymin=h,ymax=0;
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        if(samples[(y*w+x)*4+3]<=24) continue;
        xmin=Math.min(xmin,x);
        xmax=Math.max(xmax,x);
        ymin=Math.min(ymin,y);
        ymax=Math.max(ymax,y);
      }
      const b={x:xmin,y:ymin,w:xmax-xmin+1,h:ymax-ymin+1};
      const model=window.VeilbreakSpace.measure(boss,b);
      const zoom=Math.min(1,445/(model.h+model.lift+(boss.controllerRequirements.jumpAllowed?109:0)),806/model.w,1080/(230+model.w));
      const width=model.w*zoom,height=model.h*zoom;
      const defaultPose={id:boss.id,frame:7,walk:null,distance:0,direction:1,windup:0,strike:0,recover:0,
        phase:0,still:false,hit:false,guard:false,dead:false};
      const chart=canvas(Math.ceil(width+24)*2,Math.ceil(height+24));
      const chartCtx=chart.getContext('2d');
      chartCtx.fillStyle='#74878a';
      chartCtx.fillRect(0,0,chart.width,chart.height);
      const render=(ctx,pose,scaleW,scaleH) => {
        window.VeilbreakTransit.draw(ctx,image,b,{...defaultPose,...pose,width:scaleW,height:scaleH});
      };
      const second={frame:10,walk:1.2,distance:39,phase:2,strike:.3};
      chartCtx.translate(12,12);
      render(chartCtx,{},width,height);
      chartCtx.translate(chart.width/2,0);
      render(chartCtx,second,width,height);
      const pair=chart.toDataURL('image/webp',.94);
      const panel=canvas(w,h).getContext('2d',{willReadFrequently:true});
      panel.fillStyle='#81a6ab';
      panel.fillRect(0,0,w,h);
      panel.translate(b.x,b.y);
      render(panel,second,b.w,b.h);
      const full=panel.canvas.toDataURL('image/png');
      const reference=canvas(Math.ceil(width),Math.ceil(height)).getContext('2d',{willReadFrequently:true});
      const frame=pose => {
        reference.clearRect(0,0,width+1,height+1);
        render(reference,pose,width,height);
        return reference.getImageData(0,0,reference.canvas.width,reference.canvas.height).data;
      };
      const diff=(a,b) => {
        let n=0;
        for (let i=0;i<a.length;i+=4) if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3])>10) n++;
        return n;
      };
      const idle=frame({}),still=frame({still:true}),dead=frame({dead:true});
      reference.clearRect(0,0,width+1,height+1);
      reference.drawImage(image,b.x,b.y,b.w,b.h,0,0,width,height);
      const native=reference.getImageData(0,0,reference.canvas.width,reference.canvas.height).data;
      const checks = {
        untouchedOnDefeat:diff(native,dead),
        reducedMotion:diff(still,frame({frame:45,distance:25,walk:.5,still:true,strike:.7})),
        time:diff(idle,frame({frame:10})),
        travel:diff(idle,frame({distance:39})),
        reverse:diff(frame({distance:39}),frame({distance:-39})),
        phase:diff(idle,frame({phase:2})),
        repeat:diff(idle,frame({}))
      };
      return {id:boss.id,bounds:b,gamePixels:[Math.round(width),Math.round(height)],checks,full,pair};
    },{boss,origin});
    const save = async (target,data) => writeFile(target,Buffer.from(data.split(',')[1],'base64'));
    await save('/tmp/probe-'+id+'.png',full);
    await save(path.join(dir,id+'.webp'),pair);
    item.spriteSHA256=sha256(await readFile(path.join(base,boss.sprite)));
    report.images.push(item);
    console.log(item.id,item.gamePixels,item.checks);
    const checks=item.checks;
    assert.equal(checks.untouchedOnDefeat+checks.reducedMotion+checks.repeat,0);
    assert.ok(checks.phase>0);
    if (boss.controllerRequirements.jumpAllowed) assert.ok(checks.time>500);
    else assert.ok(checks.travel>300 && checks.reverse>300);
  }
  for (const id of ids) {
    const boss = roster.bosses.find(b => b.id===id);
    await page.goto(origin+'/originals/veilbreak/battle.html?mode=training&stageId='+boss.stage_id+'&opponentId='+id);
    await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot().frame>=96,null,{timeout:16000});
    const {screen,...result}=await page.evaluate(() => {
      const state=window.VeilbreakBattle.snapshot(), actor=state.actors[1];
      return {id:actor.id,rig:actor.rig,frame:state.frame,stage:state.config.stageId,
        phase:actor.phase,errors:state.errors,screen:document.getElementById('arena').toDataURL('image/webp',.9)};
    });
    console.log(result);
    assert.equal(result.id,id);
    assert.ok(result.rig);
    assert.equal(result.stage,boss.stage_id);
    assert.deepEqual(result.errors,[]);
    report.battle.push(result);
    await writeFile(path.join(dir,id+'-arena.webp'),Buffer.from(screen.split(',')[1],'base64'));
  }
  assert.deepEqual(report.errors,[]);
  await writeFile(path.join(dir,'probe.json'),JSON.stringify(report,null,2)+'\n');
} finally {
  await browser.close();
  server.close();
}
