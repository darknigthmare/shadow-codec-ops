import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir=import.meta.dirname, base=path.resolve(dir,'../../../../../public/cqc');
const moduleName='originals/veilbreak/transit-machines.js';
const {images}=JSON.parse(await readFile(path.resolve(dir,'../../kinetics/transit/probe.json')));
const roster=JSON.parse(await readFile(path.join(base,'data/veilbreak-content.json')));
const hash=async file=>createHash('sha256').update(await readFile(path.join(base,file))).digest('hex');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH,args:['--disable-dev-shm-usage','--disk-cache-size=1048576']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const report={moduleSHA256:await hash(moduleName),chromium:browser.version(),images:[],battle:[],errors:[]};
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',err=>report.errors.push(err.message));
  await page.goto(origin+'/originals/veilbreak/battle.css');
  await page.addScriptTag({url:origin+'/'+moduleName});
  for(const [index,row] of images.entries()){
    const boss=roster.bosses.find(m=>m.id===row.id);
    assert.equal(await hash(boss.sprite),row.spriteSHA256);
    const {view,...result}=await page.evaluate(async({boss,row,index,origin})=>{
      const image=new Image();image.src=origin+'/'+boss.sprite;await image.decode();
      const b=row.bounds,[w,h]=row.gamePixels,pad=26,W=w+pad*2,H=h+pad*2;
      function canvas(width,height){
        const node=document.createElement('canvas');
        node.width=width;node.height=height;
        return node.getContext('2d',{willReadFrequently:true});
      }
      const c=canvas(W,H);
      function render(p={},native=false){
        c.clearRect(0,0,W,H);
        c.save();c.translate(pad,pad);
        if(native)c.drawImage(image,b.x,b.y,b.w,b.h,0,0,w,h);
        else VeilbreakTransit.draw(c,image,b,{id:row.id,width:w,height:h,frame:7,phase:0,distance:0,walk:null,...p});
        const pose=c.getTransform();
        c.restore();
        if(pose.e!==pad||pose.f!==pad||pose.a!==1||pose.d!==1||pose.b||pose.c)throw Error('leaking transform');
        return c.getImageData(0,0,W,H).data;
      }
      function diff(a,b,region,threshold=10) {
        const [x0,y0,x1,y1]=region||[0,0,W,H];
        let n=0;
        for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
          const i=4*(y*W+x);
          if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3])>threshold)n++;
        }
        return n;
      }
      const rect=([x0,y0,x1,y1])=>[x0,y0,x1,y1].map((v,i)=>Math.round(pad+(i%2?(v-b.y)*h/b.h:(v-b.x)*w/b.w)));
      // At arena scale, find disconnected components in the alpha mask.
      function islands(data){
        const queue=new Int32Array(W*H),opaque=new Uint8Array(W*H),sizes=[];
        let foot=0;
        for(let i=0;i<opaque.length;i++)if(data[i*4+3]>64){opaque[i]=1;foot=Math.floor(i/W)}
        for(let i=0;i<opaque.length;i++){
          if(!opaque[i])continue;
          let n=1;
          queue[0]=i;opaque[i]=0;
          for(let head=0;head<n;head++){
            const start=queue[head];
            for(let d=-1;d<=1;d++)for(let k=-1;k<=1;k++){
              const p=start+d*W+k;
              if(opaque[p]){opaque[p]=0;queue[n++]=p}
            }
          }
          sizes.push(n);
        }
        sizes.sort((a,b)=>b-a);
        return {other:sizes[1]||0,foot:foot-pad};
      }
      const neutral=render(),active={frame:27,phase:2,strike:.34,actor:{y:466},distance:41};
      const native=render({},true),still=render({still:true});
      const roi=[
        [[120,53,550,320],[1350,290,1730,458],[506,674,1198,789]],
        [[10,12,984,222],[1030,190,1703,330],[459,748,1187,868]],
        [[120,598,487,715],[1000,629,1339,730],[369,201,708,490]],
        [[206,696,1004,750],[1130,614,1338,765],[268,201,757,532]]
      ][index];
      const moved=render(index<2?{frame:40,windup:1,actor:{y:455}}:{distance:41,strike:.34});
      const checks={
        untouchedOnDefeat:diff(native,render({...active,dead:true}),null,0),
        reducedMotion:diff(still,render({...active,phase:0,still:true}),null,0),
        reducedSignal:diff(still,render({...active,still:true})),
        repeat:diff(neutral,render(),null,0),time:diff(neutral,render({frame:11})),
        travel:diff(neutral,render({distance:41})),
        reverse:diff(render({distance:-41}),render({distance:41})),
        phase:diff(neutral,render({phase:2})),
        load:diff(neutral,render({windup:1})),
        areas:roi.map(box=>diff(neutral,moved,rect(box)))
      };
      const sweep=[];
      for(let i=0;i<18;i++){
        const frame=[0,5,12,25,36,49,60,78,94,111,126,133,145,152,189,207,225,249][i];
        const pose={frame,distance:(i-9)*7,kick:i%3===0?1:0,actor:{y:i%3===0?459:568},windup:i%2};
        sweep.push(islands(render(pose)));
      }
      const footRows=sweep.map(v=>v.foot);
      const geometry={native:islands(native),maxDetachedPixels:Math.max(...sweep.map(v=>v.other)),sampled:sweep.length,
        supportRows:[Math.min(...footRows),Math.max(...footRows)]};
      const board=canvas(W*2,H);
      board.fillStyle='#74878a';board.fillRect(0,0,W*2,H);
      render();board.drawImage(c.canvas,0,0);
      render(active);board.drawImage(c.canvas,W,0);
      return {id:row.id,gamePixels:[w,h],bounds:b,spriteSHA256:row.spriteSHA256,checks,geometry,
        view:board.canvas.toDataURL('image/webp',.94).split(',')[1]};
    },{boss,row,index,origin});
    report.images.push(result);
    console.log(result.id,result.checks,result.geometry);
    await writeFile(path.join(dir,row.id+'.webp'),Buffer.from(view,'base64'));
  }
  await page.close();
  for(const mobile of [false,true]){
    const p=await browser.newPage({viewport:mobile?{width:812,height:375}:{width:1280,height:720},hasTouch:mobile});
    p.on('pageerror',err=>report.errors.push(err.message));
    p.on('response',res=>{if(res.status()>=400)report.errors.push([res.status(),new URL(res.url()).pathname])});
    for(const {id} of images){
      const boss=roster.bosses.find(m=>m.id===id);
      await p.goto(origin+'/originals/veilbreak/battle.html?mode=training&stageId='+boss.stage_id+'&'+(mobile?'fighterId':'opponentId')+'='+id);
      await p.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.frame>=16,null,{timeout:15000});
      const result=await p.evaluate(mobile=>{
        const state=VeilbreakBattle.snapshot(),actor=state.actors[mobile?0:1];
        return {id:actor.id,rig:actor.rig,side:actor.side,stage:state.config.stageId,frame:state.frame,errors:state.errors};
      },mobile);
      report.battle.push({...result,mobile});
      assert.equal(result.id,id);assert.ok(result.rig);assert.equal(result.stage,boss.stage_id);assert.deepEqual(result.errors,[]);
    }
    await p.close();
  }
}finally{await browser.close();server.close()}
await writeFile(path.join(dir,'probe.json'),JSON.stringify(report,null,2)+'\n');
assert.deepEqual(report.errors,[]);
for(const [index,{id,checks:c,geometry:g}] of report.images.entries()){
  assert.equal(c.untouchedOnDefeat+c.reducedMotion+c.repeat,0,id);
  assert.ok(c.phase>0&&c.reducedSignal>0&&c.load>100&&c.areas.every(v=>v>20),id);
  if(index<2)assert.ok(c.time>500,id);
  else {
    assert.ok(c.travel>300&&c.reverse>300,id);
    assert.equal(g.supportRows[0],g.supportRows[1],id);
    assert.ok(g.supportRows[1]<=g.native.foot+1,id);
  }
  assert.ok(g.maxDetachedPixels<=8,id+' detached part');
}
