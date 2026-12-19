// From the project root: node docs/cqc-reprise/2026-12-12/encore/poses/test.mjs
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const read=file=>readFile(new URL(file,root));
const prefix='originals/veilbreak/';
const sheets=prefix+'assets/poses/';
const {fighters}=JSON.parse(await read('data/veilbreak-content.json'));
const files=await readdir(new URL(sheets,root));
const admitted=fighters.filter(f=>files.includes(f.id+'.png'));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';

// Find actual connected silhouettes rather than cutting at thirds. The x
// anchor is midway between the two soles, independently of the arm's reach.
async function measure(url){
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas'),W=canvas.width=image.naturalWidth,H=canvas.height=image.naturalHeight;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,0,0);
  const rgba=c.getImageData(0,0,W,H).data,N=W*H;
  const labels=new Int32Array(N),todo=new Int32Array(N),parts=[];
  const solid=i=>rgba[4*i+3]>24;
  let component=0,clear=0;
  for(let i=0;i<N;i++){
    if(!solid(i)){if(rgba[4*i+3]===0)clear++;continue;}
    if(labels[i])continue;
    let x0=W,y0=H,x1=0,y1=0,count=1;
    todo[0]=i;labels[i]=++component;
    for(let k=0;k<count;k++){
      const n=todo[k],x=n%W,y=(n-x)/W;
      x0=Math.min(x,x0);x1=Math.max(x,x1);
      y0=Math.min(y,y0);y1=Math.max(y,y1);
      for(let j=Math.max(0,y-1);j<=Math.min(H-1,y+1);j++){
        for(let l=Math.max(0,x-1);l<=Math.min(W-1,x+1);l++){
          const idx=j*W+l;
          if(!labels[idx]&&solid(idx)){labels[idx]=component;todo[count++]=idx;}
        }
      }
    }
    if(count<N*.01)continue;
    const w=x1-x0+1,h=y1-y0+1;
    const soles=[];
    for(let y=y1-Math.floor(h*.062);y<=y1;y++)for(let x=x0;x<=x1;x++){
      const n=y*W+x;
      if(labels[n]===component&&rgba[4*n+3]>128)soles.push(x+.5);
    }
    let left=x0,right=x1;
    for(let k=0;k<8;k++){
      let a=0,b=0,na=0,nb=0;
      for(const x of soles)if(x<(left+right)/2){a+=x;na++;}else{b+=x;nb++;}
      if(!na||!nb)break;
      left=a/na;right=b/nb;
    }
    parts.push({bounds:[x0,y0,w,h],feet:[left,right].map(n=>Math.round(n*10)/10),center:Math.round((left+right)*.5),spacing:Math.round((right-left)/h*1000)/1000,component});
  }
  for(const p of parts){
    const [x0,y0,w,h]=p.bounds;
    p.other=0;
    for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
      const id=labels[y*W+x];
      if(id>0&&id!==p.component&&parts.some(q=>q.component===id))p.other++;
    }
  }
  for(const p of parts)delete p.component;
  canvas.width=canvas.height=1;
  return {W,H,clear:Math.round(clear/N*1000)/1000,parts:parts.sort((a,b)=>a.center-b.center)};
}

try{
  const page=await browser.newPage({viewport:{width:1250,height:780}});
  await page.goto(base+'data/veilbreak-content.json');
  const data=[];
  for(const f of admitted){
    const path=sheets+f.id+'.png';
    const original=await page.evaluate(measure,base+f.sprite);
    const sheet=await page.evaluate(measure,base+path);
    const body=await read(path);
    data.push({id:f.id,path,bytes:body.length,sha256:createHash('sha256').update(body).digest('hex'),original,sheet});
  }
  if(process.argv.includes('--measure')){
    await writeFile('/tmp/vb-poses.json',JSON.stringify(data,null,2));
    console.log(data.map(({id,sheet,original})=>[id,sheet.W,sheet.H,sheet.clear,original.parts[0]?.spacing,...sheet.parts.map(p=>p.bounds+' @'+p.center+' sp '+p.spacing+' other '+p.other)]));
    await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(2,1fr);background:#193239;color:wheat;font:16px monospace}div{text-align:center;border:1px solid #405858}img{width:615px;height:285px;object-fit:contain;display:block;margin:auto}</style>'+data.map(s=>'<div><img src="/'+s.path+'"/>'+s.id+'</div>').join(''));
    await page.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())));
    await page.screenshot({path:'/tmp/vb-poses-alpha.jpg',quality:90,fullPage:true});
  }else{
    const env=vm.createContext({});
    for(const file of ['src/cqc-p74-tag-team.js','src/cqc-pass8-combat-engine.js',prefix+'battle-poses.js']){
      vm.runInContext((await read(file)).toString(),env);
    }
    const api=env.VeilbreakPoses,engine=env.CQCCombat048Pass8;
    const outfits=fighters.flatMap(f=>f.costumes.map(c=>c.sprite));
    const requests=[];
    const packs=await api.load([...outfits,...outfits],async path=>{
      requests.push(path);
      const {W:naturalWidth,H:naturalHeight}=data.find(d=>d.path===path).sheet;
      return {image:{naturalWidth,naturalHeight}};
    });
    assert.deepEqual(requests.sort(),data.map(d=>d.path).sort());
    assert.equal(packs.size,data.length);
    assert.equal((await api.load(outfits,async()=>{throw Error('offline');})).size,0);
    assert.equal((await api.load(outfits,async()=>({image:{naturalWidth:15,naturalHeight:20}}))).size,0);
    const phases=['anticipation','active','recovery'];
    const checks=[];
    for(const f of admitted){
      const d=data.find(d=>d.id===f.id),pack=packs.get(f.sprite);
      const service=f.costumes[0],sole=d.original.parts[0],def=f.combat.moves.light;
      assert.equal(d.sheet.parts.length,3);
      assert.ok(d.sheet.clear>.25);
      assert.equal(pack.id,f.id);
      const h=230,w=h*service.bounds[2]/service.bounds[3],pivot=service.pivot;
      const xSource=(sole.feet.reduce((a,b)=>a+b)/2-service.bounds[0])/service.bounds[2]*w;
      const spans=[];
      for(const [i,cell] of pack.cells.entries()){
        const part=d.sheet.parts[i];
        assert.deepEqual([cell.x,cell.y,cell.w,cell.h],part.bounds);
        assert.equal(part.other,0);
        assert.ok(cell.x>0&&cell.y>0&&cell.x+cell.w<d.sheet.W&&cell.y+cell.h<d.sheet.H);
        assert.ok(cell.ratio>=.90&&cell.ratio<1.035);
        let render;
        api.draw({drawImage:(...args)=>{render=args;}},cell,w,h,pivot);
        const [image,sx,sy,sw,sh,x,y,width,height]=render;
        assert.equal(image,cell.image);
        assert.deepEqual([sx,sy,sw,sh],part.bounds);
        assert.ok(Math.abs(width/sw-height/sh)<1e-8);
        assert.ok(Math.abs(y+height-h)<1e-8);
        const feet=part.feet.map(v=>x+(v-sx)*width/sw);
        assert.ok(Math.abs((feet[0]+feet[1])/2-xSource)<.1);
        spans.push(Math.round((feet[1]-feet[0])*10)/10);
      }
      assert.ok(Math.max(...spans)-Math.min(...spans)<2,f.id+' · soles '+spans);
      const state=engine.create(f,admitted.find(other=>other!==f),{skipIntro:true,training:true});
      const p=state.a;
      const n=def.startup+def.active+def.recovery;
      for(let t=1;t<=n;t++){
        engine.step(state,[{...engine.empty(),slot:t===1?'light':null},engine.empty()]);
        const phase=t<def.startup?phases[0]:t<def.startup+def.active?phases[1]:t<n?phases[2]:null;
        const before=JSON.stringify(p.attack);
        assert.equal(api.frame(packs,p,{path:f.sprite})?.phase??null,phase);
        assert.equal(JSON.stringify(p.attack),before);
        for(const other of f.costumes.slice(1))assert.equal(api.frame(packs,p,{path:other.sprite}),null);
        for(const prop of [{hit:2},{life:0},{blockstun:1},{attack:{...p.attack,name:'heavy'}}]){
          assert.equal(api.frame(packs,{...p,...prop},{path:f.sprite}),null);
        }
      }
      checks.push({id:f.id,frames:n,spans});
    }
    await page.addScriptTag({url:base+prefix+'battle-poses.js'});
    const rows=Math.ceil(admitted.length/2);
    await page.setViewportSize({width:1720,height:rows*265+52});
    await page.evaluate(async list=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      document.body.replaceChildren(canvas);
      document.body.style.margin=0;
      canvas.width=innerWidth;canvas.height=innerHeight;
      ctx.fillStyle='#102229';ctx.fillRect(0,0,canvas.width,canvas.height);
      const load=async path=>{const image=new Image();image.src='/'+path;await image.decode();return {image};};
      const poses=window.VeilbreakPoses,packs=await poses.load(list.map(f=>f.sprite),load);
      for(let i=0;i<2;i++){
        ctx.fillStyle='#e3c991';ctx.font='bold 15px monospace';ctx.textAlign='center';
        ['Service','Préparation','Action','Reprise'].forEach((label,j)=>ctx.fillText(label,i*860+99+j*214,30));
      }
      for(const [i,f] of list.entries()){
        const [sx,sy,sw,sh]=f.costumes[0].bounds,pivot=f.costumes[0].pivot;
        const source=await load(f.sprite),pack=packs.get(f.sprite),h=214,w=h*sw/sh;
        const x=i%2*860,y=Math.floor(i/2)*265+297;
        ctx.fillStyle=i%2?'#203840':'#142e37';ctx.fillRect(x+4,y-251,852,261);
        ctx.fillStyle='#b9e8d9';ctx.font='bold 14px monospace';ctx.textAlign='left';ctx.fillText(f.name,x+16,y-231);
        ctx.fillStyle='#a5d6cd88';ctx.fillRect(x+4,y,852,1);
        for(let j=0;j<4;j++){
          ctx.save();
          ctx.translate(x+99+j*214-w*pivot,y-h);
          if(!j)ctx.drawImage(source.image,sx,sy,sw,sh,0,0,w,h);
          else poses.draw(ctx,pack.cells[j-1],w,h,pivot);
          ctx.restore();
        }
      }
    },admitted);
    await page.screenshot({path:join(import.meta.dirname,'poses.jpg'),quality:86});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    // Advance the game's own rAF callback with one 60 Hz simulation tick at
    // a time. Capture actual canvas commands, including the mirrored side.
    await page.addInitScript(()=>{
      let loop,time;
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='loop'?(loop=fn,1):raf(fn);
      window.stepMatch=()=>{
        time=time===undefined?performance.now():time+1000/60+.001;
        loop(time);
        return window.VeilbreakBattle.snapshot();
      };
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      window.posesDrawn=[];
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(image.src?.includes('/assets/poses/'))window.posesDrawn.push([image.src.split('/').pop(),this.getTransform().a,...args.slice(0,4)]);
        return draw.call(this,image,...args);
      };
    });
    assert.equal(admitted.length,fighters.length);
    await page.setViewportSize({width:1280,height:800});
    for(let n=0;n<admitted.length;n+=2){
      const duo=admitted.slice(n,n+2);
      await page.goto(base+prefix+'battle.html?mode=training&fighterId='+duo[0].id+'&opponentId='+duo[1].id);
      await page.waitForSelector('#fighterHUD');
      await page.focus('#arena');
      assert.ok(await page.evaluate(()=>{
        for(let i=0;i<190;i++)if(stepMatch().phase==='fight')return true;
      }));
      for(const [i,f] of duo.entries()){
        if(i)await page.keyboard.press('r');
        await page.keyboard.press('j');
        const observed=await page.evaluate(i=>{
          const seen=new Set();
          for(let n=0;n<45;n++){
            const phase=stepMatch().actors[i].pose;
            if(phase)seen.add(phase);
            else if(seen.size)break;
          }
          return [...seen];
        },i);
        assert.deepEqual(observed,phases);
        const actual=await page.evaluate(()=>window.posesDrawn.splice(0));
        const unique=new Map(actual.map(([file,a,...args])=>[JSON.stringify(args),{file,a,args}]));
        assert.equal(unique.size,3);
        const {sheet}=data.find(d=>d.id===f.id);
        for(const [j,draw] of [...unique.values()].entries()){
          assert.equal(draw.file,f.id+'.png');
          assert.equal(Math.sign(draw.a),i?-1:1);
          assert.deepEqual(draw.args,sheet.parts[j].bounds);
        }
      }
    }
    assert.deepEqual(errors,[]);
    const report={outfits:outfits.length,admitted:data.length,poses:3*data.length,errors,arena:admitted.map(f=>f.id),checks,data};
    await writeFile(join(import.meta.dirname,'report.json'),JSON.stringify(report,null,2)+'\n');
    console.log({checks,arena:report.arena,errors});
  }
}finally{
  await browser.close();
  server.close();
}
