// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/machines.mjs
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const baseline=process.argv.includes('--baseline');
const groups=[["completion__mk2_mgs4","completion__mk3_mgs4","completion__dwarf_gekko_mgs4","core__khamsin"],["pass19__dwarf_gekko_humanoid_mgr","pass19__dwarf_gekko_trenchcoat_mgs4","pass19__hammerhead_mgr"]];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:700}}),errors=[];
  page.setDefaultTimeout(180000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
  });
  if(baseline)for(const script of ['pass28-vehicle-rig-fixes','pass18-machine-bridge','machine-parts-renderer-v1']){
    const name='cqc-'+script+'.js';
    const body=execFileSync('git',['--no-lazy-fetch','show','7cb8debf:public/cqc/src/'+name]);
    await page.route('**/'+name+'*',route=>route.fulfill({contentType:'text/javascript',body}));
  }
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const rows=await page.evaluate(async groups=>{
    const V=__CQC055Versus,M=CQC_PASS18_MACHINES;
    const canvas=document.createElement('canvas'),size=340;
    canvas.width=canvas.height=size;
    const c=canvas.getContext('2d',{willReadFrequently:true}),image=c.drawImage.bind(c);
    const empty=c.createImageData(size,size);
    const box={x:12,y:12,width:316,height:316,padding:0,alignBottom:true};
    const check=(ok,...args)=>{if(!ok)throw Error(args.join(' '))};
    const report=[];
    for(const uid of groups.flat()){
      const f=V.fighters.find(f=>f.uid===uid);
      for(const camera of M.originalRigSnapshot(uid).cameras){
        const {definition:{parts},face,sourceRigID:id}=camera;
        check(await M.whenReadyComposite(f,{face}),'Missing camera',id);
        const names=new Map(parts.map(p=>[String(p.rect),p.id]));
        const drone=uid.includes('hammerhead'),sphere=uid==='completion__dwarf_gekko_mgs4',coat=uid.includes('trenchcoat');
        const root=drone?'fuselage':sphere?'sphere':uid.includes('pass19')?'lower_unit':'hull';
        const feet=sphere?['arm0_hand','arm1_hand']:['near','far'].map(s=>s+(coat?'_lower':'_foot'));
        const joins=[];
        if(sphere)for(let i=0;i<3;i++){
          const prefix='arm'+i+'_';
          joins.push([root,prefix+'upper'],[prefix+'upper',prefix+'forearm'],[prefix+'forearm',prefix+'hand']);
        }else if(!drone){
          for(const side of ['near','far']){
            const upper=side+'_upper',lower=side+'_lower';
            joins.push([root,upper],[upper,lower]);
            if(!coat)joins.push([lower,side+'_foot']);
          }
          if(uid.includes('humanoid'))joins.push(['lower_unit','vertical_connector_upper'],['vertical_connector_upper','vertical_connector_forearm'],['vertical_connector_forearm','upper_unit']);
          if(uid.includes('__mk'))joins.push(['hull','camera_stalk'],['camera_stalk','camera']);
        }
        let masks={},matrices=[];
        c.drawImage=(source,...args)=>{
          const part=names.get(String(args.slice(0,4)));
          if(!part)return;
          const {a,b,c:v,d,e,f}=c.getTransform();
          matrices.push([part,a,b,v,d,e,f]);
          if(!joins.some(pair=>pair.includes(part))&&part!==root)return;
          image(source,...args);
          const data=c.getImageData(0,0,size,size).data;
          c.putImageData(empty,0,0);
          const set=masks[part]??=new Set();
          for(let i=3;i<data.length;i+=4)if(data[i]>=96)set.add(i>>2);
        };
        const draw=pose=>{
          masks={};matrices=[];
          check(M.drawFitted(c,uid,box,face,pose)&&masks[root]?.size,'Empty assembly',id);
          return matrices;
        };
        const stats={id,face,checks:0,broken:0,fail:{},floor:[]};
        draw({action:'idle',frame:0});
        if(!drone)stats.floor=feet.map(key=>Math.floor(Math.max(...masks[key])/size));
        for(const t of [0,4,8,12,16,20,24,28]){
          draw({action:'walk',frame:t,machineMotion:{travelX:t}});
          for(const [u,v] of joins){
            const a=masks[u],b=masks[v];
            let joined=false;
            for(const pos of a)if(b.has(pos)){joined=true;break}
            stats.checks++;
            if(!joined){
              stats.broken++;
              stats.fail[v]=(stats.fail[v]||0)+1;
            }
          }
        }
        const signature=p=>JSON.stringify(draw(p));
        const fixed=t=>JSON.stringify(draw({action:'walk',frame:t,machineMotion:{travelX:6}}).filter(([name])=>feet.includes(name)));
        if(!drone)stats.drift=fixed(8)!==fixed(57);
        const reduced=t=>signature({action:'walk',frame:t,reducedMotion:true});
        stats.reduced=reduced(1)!==reduced(47);
        stats.idle=signature({action:'idle',frame:10})!==signature({action:'idle',frame:44});
        if(drone){
          stats.rotors=new Set([0,2,4,6].map(frame=>draw({action:'idle',frame}).find(([key])=>key.startsWith('rotor'))?.[0])).size;
        }
        // In a pan, every local matrix must undergo the same translation.
        // A real world coordinate, never a viewport position, drives the legs.
        const shown=(dx,dy)=>{
          masks={};matrices=[];
          const actor={f,x:641,y:0,vx:1,face};
          check(M.drawPlayable(c,f,160+dx,294+dy,face,.5,{frame:31,action:'walk',
            machineMotion:M.motionContext(actor,1.12)}),'Terrain',id);
          return matrices;
        };
        const first=shown(0,0),next=shown(13,-8);
        check(first.length>0&&first.length===next.length&&first.every(([name,...matrix],i)=>
          name===next[i][0]&&matrix.every((n,k)=>Math.abs(next[i][k+1]-n-(k===4?13:k===5?-8:0))<.005)),
          'Camera drift',id);
        stats.world=CQC_PASS19_WORLD_SCALE.height(f,{originalPixels:camera.displayHeight}).pixels;
        report.push(stats);
      }
      M.dispose();
    }
    return report;
  },groups);
  const summary={
    baseline,cameras:rows.length,checks:rows.reduce((n,r)=>n+r.checks,0),
    disconnected:rows.reduce((n,r)=>n+r.broken,0),
    drift:rows.filter(row=>row.drift).length,
    reducedMotionFailures:rows.filter(row=>row.reduced).length,
    autonomous:rows.filter(row=>row.idle).length,
    maxFloorGap:Math.max(...rows.filter(row=>row.floor.length).map(row=>Math.abs(row.floor[0]-row.floor[1])))
  };
  console.log(JSON.stringify(summary));
  if(baseline||process.argv.includes('--details'))console.log(JSON.stringify(rows));
  assert.equal(summary.cameras,14);
  assert.equal(summary.checks,704);
  if(!baseline){
    assert.equal(summary.disconnected,0);
    assert.equal(summary.drift,0);
    assert.equal(summary.reducedMotionFailures,0);
    assert.equal(summary.autonomous,14);
    assert.ok(summary.maxFloorGap<=5);
    for(const [i,row] of rows.entries()){
      if(i%2)assert.equal(row.world,rows[i-1].world,row.id);
      if(row.floor.length)assert.ok(Math.max(...row.floor)>=320&&Math.max(...row.floor)<330,row.id);
      else assert.equal(row.rotors,4,row.id);
    }
  }
  if(process.env.CQC_RELIEF_PHOTOS){
    await page.evaluate(()=>{
      document.body.innerHTML='<canvas id="relief" width="1280" height="700" style="position:fixed;inset:0;z-index:9999"></canvas>';
    });
    for(const [i,group] of groups.entries()){
      await page.evaluate(async group=>{
        const c=document.getElementById('relief').getContext('2d');
        c.fillStyle='#22363e';c.fillRect(0,0,1280,700);
        const M=CQC_PASS18_MACHINES;
        for(const [index,uid] of group.entries()){
          const f=__CQC055Versus.fighters.find(f=>f.uid===uid);
          for(const face of [-1,1]){
            const x=160+index*320,y=face===1?680:330;
            c.fillStyle='#486060';c.fillRect(x-154,y,308,1);
            if(!await M.whenReadyComposite(f,{face}))throw Error(uid);
            M.drawFitted(c,uid,{x:x-154,y:y-305,width:308,height:305,padding:0,alignBottom:true},face,
              {action:'walk',frame:19,machineMotion:{travelX:19}});
          }
        }
        M.dispose();
      },i===1?[...group,'core__cunningham']:group);
      await page.screenshot({path:process.env.CQC_RELIEF_PHOTOS+'/'+(baseline?'avant':'apres')+i+'.jpg',quality:81});
    }
  }
  assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
