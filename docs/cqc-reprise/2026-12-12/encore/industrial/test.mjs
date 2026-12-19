// Run from the repository root. Add --write to refresh the four proof sheets.
import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';

const base = path.resolve(import.meta.dirname, '../../../../../public/cqc');
const js = 'originals/veilbreak/';
const hash = async file => createHash('sha256').update(await readFile(path.join(base,file))).digest('hex');
const write = process.argv.includes('--write');
const {bosses} = JSON.parse(await readFile(path.join(base,'data/veilbreak-content.json')));
const browser = await chromium.launch({
  executablePath:process.env.CQC_BROWSER_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const host = 'http://127.0.0.1:'+server.address().port;
const results = {
  moduleSHA256:await hash(js+'industrial-machines.js'),
  driverSHA256:await hash(js+'battle-machines.js'),
  chromium:browser.version(),
  scope:'Canvas Chromium, à l’échelle de combat face à un agent. Repos puis trois phases de pas. Sur le contrepoids, la dernière vue montre la prise en charge.',
  images:[],errors:[]
};
try {
  const page=await browser.newPage();
  page.on('pageerror',err=>results.errors.push(err.message));
  await page.goto(host+'/'+js+'battle.css');
  for(const name of ['battle-space','industrial-machines','battle-machines']){
    await page.addScriptTag({url:host+'/'+js+name+'.js'});
  }
  for(const [name,count] of Object.entries({umbra_r1:4,cinder_pump:4,counterweight:2,spanbreaker:6})){
    const boss=bosses.find(b=>b.id==='vb_boss_'+name);
    const {view,...entry}=await page.evaluate(async({boss,host,count,write})=>{
      const {id}=boss;
      const check=(ok,what)=>{if(!ok)throw Error(id+' '+what)};
      const image=new Image();
      image.src=host+'/'+boss.sprite;
      await image.decode();
      function canvas(w,h){
        const node=document.createElement('canvas');
        node.width=Math.ceil(w);
        node.height=Math.ceil(h);
        return node.getContext('2d',{willReadFrequently:true});
      }
      const {naturalWidth:w,naturalHeight:h}=image;
      const source=canvas(w,h);
      source.drawImage(image,0,0);
      const alpha=source.getImageData(0,0,w,h).data;
      let minX=w,minY=h,maxX=0,maxY=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(alpha[(y*w+x)*4+3]<=24)continue;
        minX=Math.min(minX,x); minY=Math.min(minY,y);
        maxX=Math.max(maxX,x); maxY=Math.max(maxY,y);
      }
      const bounds={x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};
      const machine=VeilbreakMachinery, rig=VeilbreakIndustrial;
      const packs=await machine.load([id],()=>{throw Error('unexpected extra asset')});
      check(packs.get(id)?.module===rig,'registration');
      const actor={slot:1,face:-1,f:boss,life:100};
      const state={a:{slot:0,face:1,f:{id:'probe'}},b:actor,round:1,phase:'fight',frame:0,
        options:{veilbreakBounds:{['1:'+id]:bounds}}};
      CQC_PASS19_VERSUS_SPATIAL.placeRound(state);
      const shape=VeilbreakSpace.shape(actor),width=shape.w*shape.zoom,height=shape.h*shape.zoom;
      const rest={id,width,height,walk:null,direction:1,settle:1,frame:0,phase:0};
      const crank=id==='vb_boss_counterweight';
      const shapes=1+3*count+(crank?5:0), tau=Math.PI*2;
      const {abs,sin,cos,hypot,max}=Math;
      const home=rig.layout(rest,bounds);
      check(home.legs.length===count,'support count');
      const checks={steps:0,contacts:0,maxSlip:0,maxPinError:0,maxLift:0,settled:false,frames:0,
        nativeLoss:0,largestDetached:0,coveredPivots:0,walkPixels:0,reversePixels:0,loadPixels:0};
      // Both directions use the actual distance clock, including the 16 frame stop.
      for(const direction of [1,-1]){
        state.round++;
        actor.x=shape.w;
        let old;
        for(let i=0;i<=376;i++){
          state.frame++;
          if(i>0&&i<=360)actor.x+=actor.face*direction*.16*shape.h/180;
          machine.advance(state,[actor]);
          const p=machine.pose(actor,width,height,state.frame,0,false);
          const s=rig.layout(p,bounds);
          if(i===90)check(abs(p.walk-Math.PI)<1e-8,'gait clock');
          check(s.legs.some(l=>l.pad.planted),'all feet lifted');
          s.legs.forEach(({a,b,pad,yaw,extension,x,y,angle},j)=>{
            const base=home.legs[j],length=hypot(base.a-base.x,base.b-base.y)+extension;
            const error=hypot(a-x-length*cos(angle+yaw),b-y-length*sin(angle+yaw));
            checks.maxPinError=max(checks.maxPinError,error);
            checks.maxLift=max(checks.maxLift,-pad.y);
            check(pad.y<=0&&length>0,'extension');
            if(i<=360&&pad.planted&&old?.legs[j].pad.planted){
              checks.maxSlip=max(checks.maxSlip,abs(a-old.legs[j].a+direction*.16*bounds.h/180));
              checks.contacts++;
            }
          });
          old=s;
          checks.steps++;
        }
        check(old.legs.every(l=>l.pad.x===0&&l.pad.y===0),'settle');
      }
      checks.settled=true;
      check(checks.contacts>400&&checks.maxSlip<1e-6&&checks.maxLift>5,'foot contact');
      const pad=32,ctx=canvas(width+2*pad,height+2*pad);
      const W=ctx.canvas.width,H=ctx.canvas.height;
      const draws=[],drawImage=ctx.drawImage.bind(ctx);
      ctx.drawImage=(...args)=>{draws.push(ctx.getTransform());drawImage(...args)};
      const at=(matrix,x,y)=>matrix.transformPoint({x,y});
      const pin=(first,second,x,y,pixels)=>{
        const a=at(first,x,y),b=at(second,x,y);
        checks.maxPinError=max(checks.maxPinError,hypot(a.x-b.x,a.y-b.y));
        const alpha=pixels[(Math.floor(a.x)+Math.floor(a.y)*W)*4+3];
        check(alpha>140,'exposed pin '+x+' '+y+' alpha '+alpha);
        checks.coveredPivots++;
      };
      // A detached foot, a loose fragment or a broken arm creates another island.
      const islands=rgba=>{
        const mask=new Uint8Array(W*H),stack=new Uint32Array(W*H);
        for(let j=0;j<mask.length;j++)mask[j]=Number(rgba[4*j+3]>100);
        let largest=0,second=0;
        for(let k=0;k<mask.length;k++){
          if(!mask[k])continue;
          let n=1;
          mask[k]=0;stack[0]=k;
          for(let head=0;head<n;head++){
            const p=stack[head];
            for(let d=-W;d<=W;d+=W)for(let q=p+d-1;q<=p+d+1;q++){
              if(mask[q]){stack[n++]=q;mask[q]=0}
            }
          }
          if(n>largest){second=largest;largest=n}
          else if(n>second)second=n;
        }
        return second;
      };
      const frame=opts=>{
        const p={...rest,...opts};
        draws.length=0;
        ctx.clearRect(0,0,W,H);
        ctx.save();
        ctx.translate(pad,pad);
        rig.draw(ctx,image,bounds,p);
        check(ctx.getTransform().e===pad&&ctx.getTransform().f===pad,'state leak');
        ctx.restore();
        const pixels=ctx.getImageData(0,0,W,H).data;
        if(p.still||p.dead){
          check(draws.length===1,'freeze');
          return pixels;
        }
        check(draws.length===shapes,'mask count');
        for(const m of draws){
          check(abs(hypot(m.a,m.b)-width/bounds.w)<1e-6&&abs(m.a-m.d)+abs(m.b+m.c)<1e-6,'non-rigid transform');
        }
        for(const [i,l] of home.legs.entries()){
          const j=shapes-3*count+i*3;
          pin(draws[0],draws[j],l.x,l.y,pixels);
          pin(draws[j+1],draws[j+2],l.a,l.b,pixels);
          check(draws[j+2].b===0&&draws[j+2].c===0,'sole tilt');
        }
        if(crank){
          [[1133,304],[1229,371],[190,665],[318,616]].forEach(([x,y],i)=>pin(draws[0],draws[2+i],x,y,pixels));
          check(draws[1].e===draws[0].e,'traveller off rail');
          if(p.strike)check(draws[0].f-draws[1].f>8,'traveller did not rise');
        }
        checks.largestDetached=max(checks.largestDetached,islands(pixels));
        checks.frames++;
        return pixels;
      };
      const diff=(a,b)=>{
        let n=0;
        for(let j=0;j<a.length;j+=4){
          if(abs(a[j]-b[j])+abs(a[j+1]-b[j+1])+abs(a[j+2]-b[j+2])+abs(a[j+3]-b[j+3])>10)n++;
        }
        return n;
      };
      const native=frame({still:true}),idle=frame({});
      for(let i=3;i<idle.length;i+=4)if(native[i]>245&&idle[i]<120)checks.nativeLoss++;
      const poses=[{}, {walk:1.55,settle:0,frame:7}, {walk:4.7,settle:0,frame:25},
        crank?{strike:1,frame:44,phase:2}:{walk:3.18,settle:0,frame:44}];
      const board=canvas(W*2,H*2);
      board.fillStyle='#54737c';
      board.fillRect(0,0,W*2,H*2);
      for(const [i,pose] of poses.entries()){
        frame(pose);
        board.drawImage(ctx.canvas,i%2*W,Math.floor(i/2)*H);
      }
      const walk=frame(poses[1]),back=frame({...poses[1],direction:-1});
      checks.walkPixels=diff(idle,walk);
      checks.reversePixels=diff(walk,back);
      checks.loadPixels=diff(idle,frame({strike:1}));
      for(let i=0;i<24;i++)frame({frame:i+35,walk:tau*(1+i/24),settle:0,windup:i/24});
      for(const flag of ['still','dead'])check(!diff(frame({[flag]:true}),frame({[flag]:true,walk:5,frame:44,strike:1})),'frozen');
      check(!diff(idle,frame({})),'repeat');
      check(checks.walkPixels>100&&checks.reversePixels>100&&checks.loadPixels>100,'inert mask');
      check(checks.maxPinError<1e-4,'detached pin');
      return {id,bounds,legs:count,shapes,checks,view:write?board.canvas.toDataURL('image/webp',.9):null};
    },{boss,count,host,write});
    console.log(entry.id,entry.checks);
    assert.ok(entry.checks.nativeLoss<8,'lost opaque pixels');
    assert.ok(entry.checks.largestDetached<16,'detached fragment');
    entry.spriteSHA256=await hash(boss.sprite);
    results.images.push(entry);
    if(write)await writeFile(path.join(import.meta.dirname,entry.id+'.webp'),Buffer.from(view.split(',')[1],'base64'));
  }
  assert.deepEqual(results.errors,[]);
  if(write)await writeFile(path.join(import.meta.dirname,'probe.json'),JSON.stringify(results,null,2)+'\n');
} finally {
  await browser.close();
  server.close();
}
