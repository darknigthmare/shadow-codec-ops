import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {pinned} from './sources.mjs';
// --extremes also opens every registered outfit, exercises each command
// against both walls and samples the original silhouette before decoration.
const extreme=process.argv.includes('--extremes'),results=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
async function tab(path){
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,extreme?pinned:r=>r.abort());
  await page.goto(base+path,{waitUntil:'domcontentloaded'});
  await page.evaluate(extreme=>{
    const failures=[],machines=new Set(),poses=new Set();
    let tested=0,bursts=0;
    const lens=document.createElement('canvas');
    lens.width=lens.height=128;
    const preview=lens.getContext('2d',{willReadFrequently:true});
    const rows=new Map(),sample=document.createElement('canvas'),portrait=document.createElement('canvas');
    const ink=sample.getContext('2d',{willReadFrequently:true}),menu=portrait.getContext('2d',{willReadFrequently:true});
    const edge=(c,x,y,w,h)=>{
      const pixels=c.getImageData(x,y,w,h).data;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>=165)return true;
      return false;
    };
    function clipped(c){
      const {width:w,height:h}=c.canvas;
      return edge(c,0,0,w,1)||edge(c,0,h-1,w,1)||edge(c,0,0,1,h)||edge(c,w-1,0,1,h);
    }
    window.rigControl={
      extreme,steps:extreme?37:20,
      report:()=>({machines:machines.size,poses:poses.size,tested,bursts,failures,rows:[...rows.values()]}),
      register(p,veilbreak=false){
        const {uid,id,costume='original'}=p.f;
        const key=(uid||id)+'/'+costume;
        if(rows.has(key))throw Error('Duplicate appearance '+key);
        const row={id:veilbreak?id:uid,costume,poses:0,anchors:0,bursts:0,portraits:0,clips:0,
          cells:0,solver:0,peakOffsetPx:0,minZoom:Infinity,maxZoom:0,
          source:veilbreak?'Veilbreak':CQC_PASS18_MACHINES.hasComposite(p.f)?'composite':'sprite'};
        rows.set(key,row);
        p.rigTest=row;
        if(!extreme||veilbreak)return;
        const height=CQC_PASS19_WORLD_SCALE.height(p.f).pixels;
        if(height!==CQC_PASS19_WORLD_SCALE.height({...p.f,costume:'original'}).pixels)throw Error('Height drift '+key);
        for(const [w,h] of [[440,540],[240,420]])for(const face of [1,-1]){
          portrait.width=w;portrait.height=h;portrait.dataset.side=face===1?'1':'2';
          const box={x:0,y:0,width:w,height:h,padding:Math.min(w,h)*.055,selection:true};
          const ok=row.source==='composite'?CQC_RITUELS_SELECTION.machinePortrait(portrait,p.f):
            CQC_COMBAT_SPRITES.drawFitted(menu,p.f,box,face,{time:0,actionTime:0});
          if(!ok||clipped(menu)||!edge(menu,0,0,w,h))throw Error('Invalid portrait '+key+' '+[face,w,h]);
          row.portraits++;
        }
      },
      sample(c,p){
        if(!extreme||!p.rigTest)return;
        const {width,height}=c.canvas;
        if(sample.width!==width||sample.height!==height){
          sample.width=width;sample.height=height;ink.globalCompositeOperation='copy';
        }
        ink.drawImage(c.canvas,0,0);
        if(clipped(ink)){
          p.rigTest.clips++;
          failures.push([p.rigTest.id,p.face,p.testPose,'edge',p.rigTest.costume]);
        }
      },
      breakAll(s,p){
        for(const slot of ['heavy','low','light'])CQC_PASS19_VERSUS_SPATIAL.recordDamage(s,p,{slot,tag:'rocket'},3000);
        p.life=p.max*.12;
        CQC_MACHINES_DEGATS.prepare(s);
      },
      set(s,p,n,face,origin){
        if(extreme){
          const names=Object.keys(p.f.combat.moves);
          if(names.length!==10)throw Error('Unexpected command count '+p.rigTest?.id);
          const name=names[Math.floor((n-6)/3)],m=p.f.combat.moves[name];
          p.face=face;p.vx=n===4?face*6:0;
          p.block=n===1;p.crouch=n===2;p.hit=n===5?6:0;
          p.attack=m?{name,def:m,id:'sample',t:[Math.floor(m.startup*.66),m.startup,
            m.startup+m.active+Math.floor(m.recovery*.5)][(n-6)%3]}:null;
          const jump=n===3&&(p.rigTest?.source!=='Veilbreak'||p.f.controllerRequirements?.jumpAllowed);
          p.onGround=!jump;p.vy=jump?-1:0;p.y=jump?463.96:568;
          p.life=n===36?0:p.max*.12;
          p.testPose=n;
          return;
        }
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
        const row=p.rigTest;
        if(!row||n===undefined)return;
        if(extreme&&row.source==='Veilbreak'){
          const live=VeilbreakMachinery.mounts(p,a.state.frame);
          if(live?.pose.phase!==2)throw Error('Stale boss phase '+id);
          if(!['vb_boss_stilt_04','vb_boss_drydock_goliath','vb_boss_custodian_k8'].includes(p.f.id)&&
             ![0,1,2].every(i=>live.pins[i]?.every(Number.isFinite)))throw Error('Unmeasured part '+id);
        }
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
            bursts++;row.bursts++;
          }
          return;
        }
        machines.add(id);poses.add([id,row.costume,p.face,n].join('/'));
        row.poses++;
        row.minZoom=Math.min(row.minZoom,a.view.zoom);row.maxZoom=Math.max(row.maxZoom,a.view.zoom);
        let marks;
        if(extreme){
          CQC_OPTIQUE_BLINDAGE.paint(c,a,{damage:true});
          marks=CQC_OPTIQUE_BLINDAGE.status(p);
          if(marks.length!==3)throw Error('Missing armour '+id+'/'+row.costume);
        }
        const distinct=new Set();
        for(const zone of CQC_MACHINES_DEGATS.hull(a)){
          tested++;row.anchors++;
          const {x,y}=zone.socket||{},i=Math.floor(x),j=Math.floor(y);
          const alpha=Number.isFinite(i+j)?(extreme?ink:c).getImageData(i,j,1,1).data[3]:0;
          if(extreme){
            const dx=x-a.x-a.face*(zone.u-(a.pivot??.5))*a.width,dy=y-a.y+zone.v*a.height;
            if(Number.isFinite(dx+dy))row.peakOffsetPx=Math.max(row.peakOffsetPx,Math.round(Math.hypot(dx,dy)*10)/10);
            const mark=marks.find(m=>m.key===zone.key);
            if(!mark||Math.hypot(x-mark.x,y-mark.y)>1e-4)failures.push([id,p.face,n,zone.key,'mark',row.costume]);
          }
          const key=i+','+j;
          if(alpha<160||distinct.has(key))failures.push([id,p.face,n,zone.key,alpha,key,row.costume]);
          distinct.add(key);
        }
      }
    };
  },extreme);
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
    const outfits=machines.flatMap(({uid})=>{
      const ids=new Set(['original']);
      if(rigControl.extreme){
        for(const v of CQC_COSTUMES_PASS17.optionsFor(uid))ids.add(v.id);
        for(const v of CQC_NATIVE_WARDROBE.availableFor(uid))ids.add(v.id);
      }
      return [...ids].map(costume=>({uid,costume}));
    });
    const sp=CQC_PASS19_VERSUS_SPATIAL;
    const cells=new WeakSet(),solver=new WeakSet();
    window.CQC_MACHINES_DEGATS={...sys,
      captureFrame(motion,...args){cells.add(motion);sys.captureFrame(motion,...args);},
      capture(motion,...args){solver.add(motion);sys.capture(motion,...args);},
      draw(c,a){
        const row=a.actor.rigTest,motion=a.nativePose?.nativeSpriteMotion;
        if(row&&a.actor.testPose>=0){
          if(cells.has(motion))row.cells++;
          if(solver.has(motion))row.solver++;
        }
        rigControl.sample(c,a.actor);
        sys.draw(c,a);rigControl.inspect(c,a);
      }
    };
    for(let i=0;i<outfits.length;i+=2){
      const {uid:p1,costume:a}=outfits[i],{uid:p2,costume:b}=outfits[(i+1)%outfits.length];
      const cfg={p1,p2,stage:game.stages[0].name,mode:'local',machineDamage:true,costumes:[a,b]};
      let timer;
      const failed=new Promise((_,no)=>timer=setInterval(()=>{
        if(game.getLoadingState()?.status==='failed')no(Error('Unavailable appearance '+JSON.stringify(cfg)));
      },100));
      try{if(!await Promise.race([game.startExternal(cfg),failed]))throw Error(JSON.stringify(cfg));}
      finally{clearInterval(timer);}
      game.pause(true);
      const s=game.getState();
      s.phase='fight';s.phaseT=0;s.frame=310;
      const start=[s.a.x,s.b.x];
      for(const [slot,p] of [s.a,s.b].entries()){
        if(i+slot<outfits.length){
          const wanted=outfits[i+slot];
          if(p.f.uid!==wanted.uid||(p.f.costume||'original')!==wanted.costume)throw Error('Wrong appearance '+JSON.stringify(cfg));
          rigControl.register(p);
        }
        rigControl.breakAll(s,p);p.testPose=-1;
      }
      game.draw();
      const initial=sp.camera(s);
      s.frame+=100;
      for(const face of [1,-1])for(let n=0;n<rigControl.steps;n++){
        s.frame++;
        rigControl.set(s,s.a,n,face,start[face===1?0:1]);
        rigControl.set(s,s.b,n,-face,start[face===1?1:0]);
        if(rigControl.extreme){
          for(const p of [s.a,s.b])p.x=sp.clampActor(s,p,p.face===1?-10000:10000);
          if(initial.cameraPolicy==='fixed-giant-arena'){
            const current=sp.camera(s);
            if(current.zoom!==initial.zoom||current.worldCenter!==initial.worldCenter)throw Error('Camera drift '+p1+' / '+p2);
          }
        }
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
      const width=shape.w*z,height=shape.h*z;
      const view={toX:x=>x*z,toY:y=>568+(y-568)*z,zoom:z};
      s.frame=300;p.x=640/z;p.face=1;
      rigControl.register(p,true);rigControl.breakAll(s,p);
      for(const face of [1,-1])for(let n=face===1?-1:0;n<rigControl.steps;n++){
        if(n===-1){p.face=face;p.testPose=-1;}
        else{
          if(n===0&&face===1)s.frame+=100;
          rigControl.set(s,p,n,face,640/z);
          if(rigControl.extreme)p.x=CQC_PASS19_VERSUS_SPATIAL.clampActor(s,p,face===1?-10000:10000);
        }
        const ticks=rigControl.extreme?(n===36?30:n===4?12:n===1?10:1):1;
        for(let j=0;j<ticks;j++){
          if(n!==-1){
            if(rigControl.extreme)p.x+=p.vx;
            s.frame++;
          }
          VeilbreakMachinery.advance(s,[p]);
        }
        const x=p.x*z,feet=view.toY(p.y-shape.lift);
        const a={state:s,view,actor:p,fighter:p.f,machine:true,face,pivot:shape.pivot,x,y:feet,width,height};
        c.clearRect(0,0,1280,720);
        c.save();c.translate(x,feet);c.scale(face*z,z);c.translate(-shape.pivot*shape.w,-shape.h);
        if(!VeilbreakMachinery.draw(c,packs,p,{image,bounds},shape.w,shape.h,s.frame,rigControl.extreme?2:0,false))throw Error(f.id);
        c.restore();
        rigControl.sample(c,p);CQC_MACHINES_DEGATS.draw(c,a);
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
    const {machines,poses,tested,bursts,failures,rows}=await run();
    results.push({name,machines,poses,tested,bursts,failures,rows});
    if(process.env.CQC_MACHINE_REPORT)await writeFile(process.env.CQC_MACHINE_REPORT,JSON.stringify(results));
    console.log(name,machines,'machines',poses,'poses',tested,'anchors',bursts,'releases',failures.length,'issues');
    if(failures.length){
      const stats={};for(const [id,,n,key] of failures)(stats[id+'/'+key]??=[]).push(n);
      console.log(JSON.stringify(stats).slice(0,1600));console.log(failures.slice(0,5));
    }
    const expected=extreme&&run===versus?247:count;
    assert.equal(machines,count);assert.equal(rows.length,expected);
    assert.equal(poses,expected*(extreme?74:40));assert.equal(tested,3*poses);assert.equal(bursts,expected*3);
    for(const row of rows){
      assert.equal(row.poses,extreme?74:40);assert.equal(row.anchors,row.poses*3);assert.equal(row.bursts,3);
      assert.equal(row.portraits,extreme&&run===versus?4:0);
      if(run===versus){
        const label=row.id+'/'+row.costume;
        if(row.source==='sprite'||row.id==='core__cunningham')assert.equal(row.cells,row.poses,label+' painted cells');
        if(row.costume==='original'&&row.id==='pass19__fenrir_mgr')assert.equal(row.solver,row.poses,label+' joints');
        if(row.costume==='original'&&row.id==='core__blade_wolf')assert.ok(row.solver>0,label+' joints');
      }
    }
    if(failures.length)process.exitCode=1;
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();server.close();
}
