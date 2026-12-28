import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

// Inspect actual draws, including the registry's frozen detachment matrices.
// Phase/HP events here are synthetic. operations-machines.mjs exercises gameplay.
const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const results=[];
try{
  for(const reduced of [false,true]){
    const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:reduced?'reduce':'no-preference'});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    await p.route(/^https:/,route=>route.abort());
    await p.goto('http://127.0.0.1:'+server.address().port+'/modules/revengeance-machines-v032.html',{waitUntil:'domcontentloaded'});
    await p.evaluate(()=>CQC_MGR_MACHINES_V032.startBoss('excelsus'));
    await p.waitForFunction(()=>CQC_MGR_MACHINES_V032.getState()?.t<239.9);
    const report=await p.evaluate(reduced=>{
      const g=CQC_MGR_MACHINES_V032,R=CQC_PASS18_MACHINES;
      g.debug.freeze();
      const base=g.getState(),m=R.mgrPresentation(base);
      const machine=CQC_MACHINE_PARTS.normalizeCatalog(CQC_MACHINE_PARTS_CATALOG).get(m.id);
      // The ankle and shin use complementary masks on the same rectangle.
      // The pivot in the destination rectangle identifies the drawn link.
      const source=new Map(machine.parts.map(e=>[[...e.rect,...e.pivot.map(x=>-x*e.imageScale)].join(),e.id]));
      const size=new Map(machine.parts.map(e=>[e.id,e]));
      const canvas=document.createElement('canvas');
      canvas.width=1280;canvas.height=720;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const paint=c.drawImage.bind(c),joints=new Map();
      c.drawImage=(img,...args)=>{
        const id=source.get(args.slice(0,6).join());
        if(id)joints.set(id,c.getTransform());
        paint(img,...args);
      };
      const paths=[],misses=new Set();
      let probes=0,poses=0,tips=0,links=0,maxFloor=0,maxDrift=0,maxTear=0,minTip=Infinity,maxTip=0;
      const check=(v,key)=>{if(!v)misses.add(key)};
      const reset=()=>({...structuredClone(base),eventLog:[],machineEvents:[],machineClock:0,hazards:[],phase:1});
      function draw(s){
        poses++;
        c.clearRect(0,0,1280,720);joints.clear();
        check(R.drawMGR(c,s,s.boss),'render');
        const pose=R.mgrPresentation(s).pose;
        check(pose.reducedMotion===reduced,'motion setting');
        check(joints.has('hull'),'hull');
        // Scan alpha around and below the ground, independently of rig bounds.
        const pixels=c.getImageData(0,575,1280,145).data;
        let floor=0;
        for(let i=pixels.length-1;i>=0;i-=4)if(pixels[i]>45){floor=575+Math.floor(i/5120);break}
        maxFloor=Math.max(maxFloor,floor);
        check(floor<=590,'under floor '+floor);
        return {pose,floor};
      }
      function destroy(s,part,tick){
        (part<4?s.legs:s.blades)[part%4]=0;
        s.eventLog.push({event:'destroy',part,tick});
      }
      function* orders(ids){
        if(!ids.length)yield [];
        for(const id of ids)for(const rest of orders(ids.filter(v=>v!==id)))yield [id,...rest];
      }
      const signature=()=>Array.from(joints,([id,m])=>[id,m.a,m.b,m.c,m.d,m.e,m.f]);
      const relative=(root,part)=>joints.get(root).inverse().multiply(joints.get(part));
      const delta=(m,r)=>Math.max(...['a','b','c','d','e','f'].map(k=>Math.abs(m[k]-r[k])));
      // Test every support order and both blade orders, including skipped frames.
      for(const legs of orders([0,1,2,3]))for(const blades of [[4,5],[5,4]]){
        const s=reset(),series=[];
        draw(s);
        const initial=joints.get('hull');
        let frame=1;
        for(const part of [...legs,...blades]){
          const last=part===legs[3];
          const contact='part'+part+'Destroyed';
          const sockets=machine.parts.filter(e=>size.get(e.parent)?.detachment?.when===contact);
          const old=sockets.map(e=>relative(e.parent,e.id));
          destroy(s,part,frame);
          if(last)s.phase=2;
          if(part===blades[1])s.phase=3;
          for(const age of last?[0,14,32,42,48,54,75,92]:[0,25,66,92]){
            s.machineClock=frame+age;
            const {pose,floor}=draw(s),hull=joints.get('hull');
            check(pose.channels['destroy'+part+'Frames']===age,'break clock');
            if(age<90)for(const [i,e]of sockets.entries()){
              if(!joints.has(e.parent)||!joints.has(e.id)){check(false,'missing '+e.id);continue;}
              const diff=delta(relative(e.parent,e.id),old[i]);
              links++;maxTear=Math.max(maxTear,diff);
              check(diff<.001,'detached socket '+e.id);
            }
            if(s.phase>1&&(reduced||!last||age===42||age>=54))check(floor>=588,'floating hull '+floor);
            if(last){
              series.push({age,drop:hull.f-initial.f,floor});
              if(age===32){
                const sig=signature();
                s.player.x+=317;
                draw(s);
                s.player.x-=317;
                check(JSON.stringify(sig)===JSON.stringify(signature()),'player drift');
                probes++;
              }
            }
            maxDrift=Math.max(maxDrift,Math.abs(hull.e-initial.e));
            if(age>=90)for(const link of sockets)check(!joints.has(link.id),'uncleared '+link.id);
          }
          frame+=100;
        }
        check(joints.size===2,'last pose');
        const fall=series.map(a=>a.drop);
        check(Math.abs(fall.at(-1)-222*m.basis[3])<.001,'final contact');
        check(reduced?fall.every(x=>x===fall.at(-1)):fall[0]===0&&fall[1]>0&&fall[1]<fall[2]&&fall[2]<fall[3]&&fall[4]<fall[3],'fall and rebound');
        paths.push({legs,blades,series});
      }
      // Follow each wrist through a complete warning, contact and recovery.
      // Measure the tip in the original PNG, without using the aim reticle.
      const strokes=[];
      for(let side=0;side<2;side++){
        const s=reset(),sample=[];
        draw(s);
        for(let i=0;i<4;i++)destroy(s,i,0);
        s.phase=2;s.machineClock=95;s.target=side;
        draw(s);
        const id=side?'far_blade':'near_blade',other=side?'near_blade':'far_blade';
        const rest=joints.get(id),inactive=joints.get(other),part=size.get(id);
        const y=side?525:395,h=side?58:110;
        const tip=side?[1,154]:[1,141];
        for(let t=0;t<=96;t++){
          s.machineClock=100+t;
          s.hazards=t<78?[{id:'blade-sweep',side,x:70,y,w:820,h,warn:Math.max(0,57-t)/60,
            initialWarn:.95,initialActive:.35,active:(21-Math.max(0,t-57))/60}]:[];
          s.machineEvents=t<78?[]:[{kind:'sweep',id:'blade-sweep',side,sources:[4+side],
            startedFrame:177,warn:0,active:1,recovery:18}];
          const {pose,floor}=draw(s);
          check(floor>=588,'unsupported swing');
          const arm=joints.get(id),otherArm=joints.get(other);
          check(delta(otherArm,inactive)<.001,'inactive blade');
          const xy=arm.transformPoint(new DOMPoint((tip[0]-part.pivot[0])*part.imageScale,(tip[1]-part.pivot[1])*part.imageScale));
          const pointer=R.mgrTargetPoint(s);
          check(pointer?.part===id&&pointer.sourcePartIndex===side+4,'weapon target');
          if(t>=57&&t<78){
            tips++;
            check(xy.y>=y&&xy.y<=y+h,'contact lane '+side+' '+xy.y);
            check(pose.motionEvent?.sources?.[0]===side+4,'wrong source');
            minTip=Math.min(minTip,xy.y);maxTip=Math.max(maxTip,xy.y);
          }
          if(t===96)check(delta(arm,rest)<.001,'recovery');
          sample.push({t,x:xy.x,y:xy.y});
        }
        check(Math.max(...sample.map(r=>r.y))-Math.min(...sample.map(r=>r.y))>64,'still wrist');
        strokes.push(sample);
      }
      return {reduced,orders:paths.length,poses,probes,links,tips,maxFloor,maxDrift,maxTear,minTip,maxTip,misses:[...misses],fall:paths[0].series,strokes};
    },reduced);
    results.push(report);
    const {strokes,...totals}=report;
    console.log(JSON.stringify(totals));
    await p.close();
    assert.deepEqual(errors,[]);
    assert.deepEqual(report.misses,[]);
    assert.equal(report.maxDrift,0);
    assert.equal(report.orders,48);
    assert.equal(report.tips,42);
  }
  if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,'appuis-excelsus.json'),JSON.stringify(results)+'\n');
}finally{await b.close();server.close()}
