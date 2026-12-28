// Alternate full and measured copies of an unchanged combat frame. Read the
// presented screen, including projected shadows, fog, splash and wet reflections.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.env.CQC_CAPTURE;
const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const errors=[],rows=[];
try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  p.on('pageerror',err=>errors.push(err.message));
  p.setDefaultTimeout(75000);
  await p.route(/^https:/,r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await p.evaluate(async()=>{
    const api=CQC_OPTIQUE,mats=CQC_OPTIQUE_MATIERES,v=__CQC055Versus,id='oc__parallaxe';
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const c=document.createElement('canvas'),canvas=document.getElementById('game');
    c.width=canvas.width;c.height=canvas.height;
    const g=c.getContext('2d',{willReadFrequently:true});
    let measured=false,tier=2,areas=[];
    window.CQC_OPTIQUE={...api,adapt:o=>({...o,quality:tier}),measure(...args){
      if(measured)api.measure(...args);
    }};
    window.CQC_OPTIQUE_MATIERES={...mats,shade(...args){
      const r=args[5];
      if(r)areas.push((r.right-r.left)*(r.bottom-r.top));
      return mats.shade(...args);
    }};
    CQC_OPTIQUE_OPTIONS.preset('next');
    await CQC_DEGATS_DECOR.preload?.();
    window.compare=async cost=>{
      for(const slot of [0,1]){
        if(!CQC_COSTUMES_PASS17.select(slot,id,cost))throw Error('Missing costume '+cost);
      }
      v.select(id,id);
      if(!await v.start(id,id,3,'local'))throw Error('Missing original duel');
      v.pause(true);
      const s=v.getState();
      if([s.a,s.b].some(p=>(p.f.costume||'original')!==cost))throw Error('Missing suit '+cost);
      s.phase='fight';s.phaseT=0;
      const engine=v.engine;
      const initial=[s.a.x,s.b.x];
      const read=flag=>{
        measured=flag;areas=[];v.draw();
        g.drawImage(canvas,0,0);
        return new Uint32Array(g.getImageData(0,0,c.width,c.height).data.buffer);
      };
      const traces=[];
      for(const q of [1,2]){
        tier=q;
        for(const [i,name] of ['idle','walk','guard','crouch','jump','cloak','flash','shot','wet','fall'].entries()){
          engine.reset(s);s.phase='fight';s.frame=200+i*34;s.phaseT=0;
          const {a,b}=s;
          for(const [k,p] of [a,b].entries()){
            p.x=initial[k]+(k?-1:1)*(.51+Math.sin(.85*i)*80);
            if(name==='walk')p.vx=p.face*4;
            if(name==='guard')p.block=true;
            if(name==='crouch')p.crouch=true;
            if(name==='jump')p.y-=132.41;
            if(name==='cloak')p.buffs.cloak={t:55,hits:1};
            if(name==='flash')p.flash=6;
            if(name==='fall')p.hit=12;
          }
          if(name==='shot'){
            if(!engine.start(s,a,'specialForward'))throw Error('Missing shot');
            const to=a.attack.def.startup;
            for(let t=0;t<to;t++)engine.step(s);
          }
          if(name==='wet')s.fx=[{kind:'blast',x:a.x+67,y:a.y-76,tag:'explosive',max:26,t:20}];
          read(false);
          const base=read(false),actual=read(true);
          let diff=0,max=0;
          for(let j=0;j<base.length;j++){
            if(base[j]===actual[j])continue;
            diff++;
            for(let k=0;k<32;k+=8)max=Math.max(max,Math.abs((base[j]>>>k&255)-(actual[j]>>>k&255)));
          }
          const stats=api.status();
          traces.push({cost,q,name,actors:areas.length,area:areas.reduce((v,n)=>v+n,0),diff,max,backend:stats.backend,wet:stats.wet});
        }
      }
      return traces;
    };
  });
  for(const cost of ['original','ressac','nextgen','cyborg','survive','metalgear','tuxedo','zombie','furry']){
    const trace=await p.evaluate(cost=>compare(cost),cost);
    rows.push(...trace);
    console.log(cost,trace.reduce((n,r)=>n+r.actors,0),trace.filter(r=>r.diff).map(r=>[r.name,r.diff,r.max]));
  }
  if(dir)await writeFile(join(dir,'projections.json'),JSON.stringify(rows,null,2));
  assert.equal(rows.length,180);assert.deepEqual(errors,[]);
  assert.ok(rows.every(r=>r.backend==='canvas2d'&&r.wet));
  assert.ok(rows.reduce((n,r)=>n+r.actors,0)>100);
  assert.deepEqual(rows.filter(r=>r.diff),[]);
}finally{await b.close();server.close()}
