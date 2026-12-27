import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
async function tab(path){
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  await page.goto(base+path,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
    const failures=[],machines=new Set(),poses=new Set();
    let tested=0,bursts=0;
    const lens=document.createElement('canvas');
    lens.width=lens.height=128;
    const preview=lens.getContext('2d',{willReadFrequently:true});
    window.rigControl={
      report:()=>({machines:machines.size,poses:poses.size,tested,bursts,failures}),
      breakAll(s,p){
        for(const slot of ['heavy','low','light'])CQC_PASS19_VERSUS_SPATIAL.recordDamage(s,p,{slot,tag:'rocket'},3000);
        p.life=p.max*.12;
        CQC_MACHINES_DEGATS.prepare(s);
      },
      set(s,p,n,face,origin){
        p.face=face;p.vx=n>0&&n<=6?face*3:0;p.x=origin+face*3*Math.min(6,n);
        p.block=n>=7&&n<9;p.hit=n===18?6:0;
        const name=n>=9&&n<13?'heavy':n>=13&&n<18?'special':null;
        const m=p.f.combat.moves[name],step=n-(name==='heavy'?9:13);
        p.attack=m?{name,def:m,t:[Math.floor(m.startup*.66),m.startup,m.startup+m.active-1,
          m.startup+m.active,m.startup+m.active+Math.floor(m.recovery*.5)][step],id:'sample'}:null;
        p.testPose=n;
      },
      inspect(c,a){
        const p=a.actor,id=p.f.uid||p.f.id,n=p.testPose;
        if(n===undefined)return;
        if(n===-1){
          const armor=CQC_OPTIQUE_BLINDAGE;
          const fx=armor.paint(c,a,{damage:true});
          if(fx?.bursts?.length!==3)throw Error(id+' missing release');
          const zones=armor.status(p);
          for(const burst of fx.bursts){
            const pt=zones.find(z=>z.key===burst.key);
            if(!pt||Math.hypot(burst.x-pt.x,burst.y-pt.y)>1e-4)throw Error(id+' detached plume '+burst.key);
            preview.clearRect(0,0,128,128);
            armor.emit(preview,{...fx,chips:null,sparks:null,smoke:null,bursts:[{...burst,x:64,y:64}]});
            const alpha=preview.getImageData(0,0,128,128).data;
            if(!alpha.some((v,i)=>i%4===3&&v>50))throw Error(id+' invisible release '+burst.key);
            bursts++;
          }
          return;
        }
        machines.add(id);poses.add(id+'/'+p.face+'/'+n);
        const distinct=new Set();
        for(const zone of CQC_MACHINES_DEGATS.hull(a)){
          tested++;
          const {x,y}=zone.socket||{},i=Math.floor(x),j=Math.floor(y);
          const alpha=Number.isFinite(i+j)?c.getImageData(i,j,1,1).data[3]:0;
          const key=i+','+j;
          if(alpha<160||distinct.has(key))failures.push([id,p.face,n,zone.key,alpha,key]);
          distinct.add(key);
        }
      }
    };
  });
  return page;
}
async function versus(){
  const page=await tab('modules/unified-versus-v055.html?original=parallaxe');
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:100000});
  const result=await page.evaluate(async()=>{
    const game=__CQC055Versus,sys=CQC_MACHINES_DEGATS;
    const machines=game.fighters.filter(f=>CQC_PASS18_MACHINES.physical(f,1)||
      f.visual?.kind==='machine'||f.combat?.passive?.machine);
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    window.CQC_MACHINES_DEGATS={...sys,draw(c,a){
      sys.draw(c,a);if(!(a.actor.slot===1&&a.actor.f.uid===machines[0].uid))rigControl.inspect(c,a);
    }};
    for(let i=0;i<machines.length;i+=2){
      const p1=machines[i].uid,p2=machines[(i+1)%machines.length].uid;
      if(!await game.startExternal({p1,p2,stage:game.stages[0].name,mode:'local',machineDamage:true}))throw Error(p1+' / '+p2);
      game.pause(true);
      const s=game.getState();
      s.phase='fight';s.phaseT=0;s.frame=310;
      const start=[s.a.x,s.b.x];
      for(const p of [s.a,s.b])rigControl.breakAll(s,p);
      for(const p of [s.a,s.b])p.testPose=-1;
      game.draw();
      s.frame+=100;
      for(const face of [1,-1])for(let n=0;n<20;n++){
        s.frame++;
        rigControl.set(s,s.a,n,face,start[face===1?0:1]);
        rigControl.set(s,s.b,n,-face,start[face===1?1:0]);
        game.draw();
      }
      game.abort();
    }
    return rigControl.report();
  });
  await page.close();
  return result;
}
async function veilbreak(){
  const page=await tab('originals/veilbreak/battle.html?mode=training&fighterId=vb_latch&opponentId=vb_pale_current');
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot().phase==='fight');
  const result=await page.evaluate(async()=>{
    const roster=await fetch('../../data/veilbreak-content.json').then(r=>r.json());
    const all=[...roster.enemies,...roster.bosses].filter(f=>f.visual.kind==='machine');
    const canvas=document.createElement('canvas'),source=document.createElement('canvas');
    canvas.width=1280;canvas.height=720;
    const c=canvas.getContext('2d',{willReadFrequently:true}),read=source.getContext('2d',{willReadFrequently:true});
    const load=async path=>{const image=new Image();image.src='../../'+path;await image.decode();return {image};};
    const packs=await VeilbreakMachinery.load(all.map(f=>f.id),load);
    for(const f of all){
      const {image}=await load(f.sprite);
      const w=source.width=image.width,h=source.height=image.height;
      read.drawImage(image,0,0);
      const data=read.getImageData(0,0,w,h).data;
      let l=w,t=h,r=0,b=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(data[(y*w+x)*4+3]<=24)continue;
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
      }
      const bounds={x:l,y:t,w:r-l+1,h:b-t+1};
      const s=CQCCombat048Pass8.create(roster.fighters[0],f,{machineDamage:true,skipIntro:true,
        veilbreakBounds:{['1:'+f.id]:bounds}});
      const p=s.b,shape=VeilbreakSpace.shape(p),z=shape.zoom;
      const width=shape.w*z,height=shape.h*z,feet=568-shape.lift*z;
      const view={toX:x=>x*z,toY:y=>568+(y-568)*z,zoom:z};
      s.frame=300;p.x=640/z;p.face=1;
      rigControl.breakAll(s,p);
      for(const face of [1,-1])for(let n=face===1?-1:0;n<20;n++){
        if(n===-1){p.face=face;p.testPose=-1;}
        else{
          if(n===0&&face===1)s.frame+=100;
          s.frame++;
          rigControl.set(s,p,n,face,640/z);
        }
        VeilbreakMachinery.advance(s,[p]);
        const x=p.x*z;
        const a={state:s,view,actor:p,fighter:p.f,machine:true,face,pivot:shape.pivot,x,y:feet,width,height};
        c.clearRect(0,0,1280,720);
        c.save();c.translate(x,feet);c.scale(face*z,z);c.translate(-shape.pivot*shape.w,-shape.h);
        if(!VeilbreakMachinery.draw(c,packs,p,{image,bounds},shape.w,shape.h,s.frame,0,false))throw Error(f.id);
        c.restore();
        CQC_MACHINES_DEGATS.draw(c,a);
        rigControl.inspect(c,a);
      }
    }
    return rigControl.report();
  });
  await page.close();
  return result;
}
try{
  for(const [name,count,run] of [['Versus',33,versus],['Veilbreak',19,veilbreak]]){
    if(process.argv.includes('--vb')&&run===versus||process.argv.includes('--vs')&&run===veilbreak)continue;
    const {machines,poses,tested,bursts,failures}=await run();
    console.log(name,machines,'machines',poses,'poses',tested,'anchors',bursts,'releases',failures.length,'issues');
    if(failures.length){
      const stats={};for(const [id,,n,key] of failures)(stats[id+'/'+key]??=[]).push(n);
      console.log(JSON.stringify(stats).slice(0,1600));console.log(failures.slice(0,5));
    }
    assert.equal(machines,count);assert.equal(poses,count*40);assert.equal(tested,3*poses);assert.equal(bursts,count*3);
    if(failures.length)process.exitCode=1;
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();server.close();
}
