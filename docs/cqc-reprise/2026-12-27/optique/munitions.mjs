// Exercise the three box cannons at actual release, in flight and at the fuse.
// Compare every physics step across graphics options and inspect real draw calls.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const capture=process.env.CQC_CAPTURE;
const costumes=process.argv.includes('--tenues')
  ?['original','zombie-archive','oc-cyborg-archive','oc-furry-archive','oc-retro-archive','oc-survive-archive','oc-tuxedo-archive','oc-metalgear-archive']
  :['original'];
const gpu=process.argv.includes('--gpu');
const args=gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu','--disable-webgl'];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const errors=[],rows=[];
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(75000);
  await page.route(/^https:/,pinned);
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(()=>{
    const game=__CQC055Versus,engine=game.engine;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const v=CQC_PASS18_VFX,rig=CQC_PASS35_PW_BOX_ARTICULATION;
    let selected=[],flash=[],impact=[],collect=false,tube=null,tips=[];
    window.CQC_PASS35_PW_BOX_ARTICULATION={...rig,drawSourceParts(c,b){
      if(collect&&b.pose.boxFireAge===0){
        tube=rig.inspect(b.entry.uid,b.frame,b.pose,b)?.barrel;
        if(!tube&&b.costume&&b.costume!=='original'){
          const mount=rig.archiveMount(b.entry,b.face,b.pose,b.costume);
          if(mount)tube={emitterAdmitted:true,...mount};
        }
      }
      try{return rig.drawSourceParts(c,b);}finally{tube=null;}
    }};
    const native=CanvasRenderingContext2D.prototype.drawImage;
    let muzzle=false;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(tube?.emitterAdmitted&&args.length===8){
        const [rx,ry,w,h,dx,dy,dw,dh]=args,[u,v]=tube.sourceTipXY;
        if(tube.frame&&[rx,ry,w,h].join()!==tube.frame.rect.join())throw Error('Unexpected cannon source');
        const p=this.getTransform().transformPoint({x:dx+dw*u/w,y:dy+dh*v/h});
        tips.push([p.x,p.y,tube.frame?.sha256]);
      }
      if(collect&&muzzle&&image.src?.includes('ballistics-native-pass18')){
        const t=this.getTransform();
        flash.push([t.e,t.f,Math.atan2(t.b,t.a)]);
      }
      return native.call(this,image,...args);
    };
    window.CQC_PASS18_VFX={...v,drawProjectile(c,q,...args){
      const ok=v.drawProjectile(c,q,...args);
      if(collect){
        const t=c.getTransform();
        selected.push([q.id,q.age,ok&&v.diagnostics().lastSelection?.effect,t.e,t.f,args[0]]);
      }
      return ok;
    },drawMuzzle(...args){
      muzzle=true;
      try{return v.drawMuzzle(...args);}finally{muzzle=false;}
    },drawFX(c,f,...args){
      const ok=v.drawFX(c,f,...args);
      if(collect&&(f.kind==='smoke-cloud'||f.kind==='blast'))impact.push(ok&&v.diagnostics().lastSelection?.effect);
      return ok;
    }};
    window.loadCannon=async ([uid,costume])=>{
      for(const player of [0,1])if(!CQC_COSTUMES_PASS17.select(player,uid,costume))throw Error('Missing costume '+uid+':'+costume);
      game.select(uid,uid);
      if(!await game.start(uid,uid,3,'local'))throw Error('Missing tank '+uid);
      game.pause(true);
      const s=game.getState();
      if([s.a,s.b].some(p=>p.f.uid!==uid||!CQC_PASS35_PW_BOX_ARTICULATION.ownsProjectile(p,p.f.combat.moves.special)))throw Error('Wrong tank');
    };
    window.fire=({who,slot,mode,save})=>{
      const s=game.getState(),muted=mode==='noFlash'||mode==='reduced',options=CQC_OPTIQUE_OPTIONS;
      options.preset(mode==='classic'?'classic':'next');
      engine.reset(s);s.phase='fight';s.phaseT=0;s.frame=0;s.options.noFlash55=mode==='noFlash';
      const p=s[who],target=who==='a'?s.b:s.a;
      p.meter=100;
      if(!engine.start(s,p,slot))throw Error('Cannot start '+slot);
      const m=p.attack.def,{startup,count=1,interval=0,fuse,tag}=m;
      const shell={smoke:'smoke-shell',tranq:'stun-shell',explosive:'launcher-grenade'}[tag];
      const burst={smoke:'smoke-cloud',tranq:'guard-impact',explosive:'explosion'}[tag];
      const path=[],frames=[],bad=[],seen=new Set(),hits=new Set();
      let maxError=0,maxAngle=0,maxTip=0,draws=0,shots=0,flashes=0,staged=0,projectiles=0,bursts=0,drowsy=0;
      const ranges=[],predicted=[];
      const stop=startup+(count-1)*interval+fuse+(tag==='smoke'?245:32);
      for(let t=1;t<=stop;t++){
        engine.step(s);
        const j=t-startup,qs=s.projectiles,fx=s.fx.filter(f=>f.kind==='blast'||f.kind==='smoke-cloud');
        drowsy=Math.max(drowsy,target.drowsy);
        path.push([qs.map(q=>[q.age,q.delay,q.x,q.y,q.vx,q.vy]),fx.map(f=>[f.kind,f.x,f.y,f.t]),target.life,target.drowsy]);
        const pending=qs.filter(q=>q.age===0&&q.delay===0);
        const release=qs.find(q=>q.age===1);
        for(const f of fx)if(!hits.has(f)){
          const expected=predicted.shift();
          if(!expected||Math.hypot(f.x-expected.x,f.y-expected.y)>1e-6||expected.end!==t||
            (expected.smoke&&(f.radius!==expected.radius||f.verticalRadius!==expected.verticalRadius)))
            bad.push(['prediction',j,f.x,f.y,expected]);
          hits.add(f);ranges.push(Math.abs(p.x-f.x));
        }
        const fresh=fx.some(f=>f.t===f.max);
        const sample=release||pending.length||fresh||[5,18,30,44,55,59,68,85,110,190,290].includes(j);
        if(!sample)continue;
        staged+=pending.length;
        selected=[];flash=[];impact=[];tips=[];collect=true;
        game.draw();collect=false;draws++;
        const live=qs.filter(q=>!q.dead&&q.age>0&&q.delay<=0);
        projectiles+=selected.length;bursts+=impact.length;
        if(live.length!==selected.length||selected.some(([id,age,art])=>art!==shell||!live.some(q=>q.id===id&&q.age===age)))
          bad.push(['shell',j,selected,live.map(q=>q.id)]);
        if(impact.length!==fx.length||impact.some(effect=>effect!==burst))bad.push(['impact',j,impact,burst]);
        if(muted&&flash.length)bad.push(['flash',j,flash]);
        if(release){
          shots++;
          if(seen.has(release.id)||!release.pass35BoxEmission)bad.push(['socket',j]);
          seen.add(release.id);
          const guide=CQC_SIGNALS.trajectory(s,release,engine.FLOOR);
          if(guide)predicted.push({...guide,end:t+guide.ticks});
          const [,,,sx,sy,zoom]=selected.find(q=>q[0]===release.id);
          const {launchVelocity:[vx,vy],sourceAngle:a}=release.pass35BoxEmission;
          if(tips.length===2&&tips[1][2]&&(tips[1][2]!==release.pass35BoxEmission?.sourceSHA256||
             release.pass35BoxEmission?.emissionQualification!=='archive-telescopic-carriage'))bad.push(['wrong mount',j,tips]);
          if(tips.length!==2)bad.push(['shell and tube',j,tips]);
          else maxTip=Math.max(maxTip,Math.hypot(sx-vx*zoom-tips[1][0],sy-vy*zoom-tips[1][1]));
          if(!muted){
            flashes+=flash.length;
            if(flash.length!==1)bad.push(['missing flash',j,flash]);
            else if(release.pass35BoxEmission){
              // Undo the first step of flight in screen space, using the
              // projectile's actual zoom and projected centre.
              const [x,y,angle]=flash[0];
              maxError=Math.max(maxError,Math.hypot(sx-vx*zoom-x,sy-vy*zoom-y));
              maxAngle=Math.max(maxAngle,Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a))));
            }
          }
        }
        if(save&&[18,55,68,85].includes(j)){
          const c=document.createElement('canvas');c.width=1280;c.height=720;
          c.getContext('2d').drawImage(document.getElementById('game'),0,0);
          frames.push([tag+'-'+j,c.toDataURL('image/webp',.94)]);
        }
      }
      return {row:{tag,who,slot,mode,count,ticks:stop,draws,shots,flashes,staged,projectiles,bursts,
        impacts:hits.size,maxError,maxAngle,maxTip,ranges,damage:target.max-target.life,drowsy,bad},path,frames};
    };
  });
  for(const uid of ['pass19__box_tank_pw','pass19__box_tank_stun_pw','pass19__box_tank_smoke_pw']){
    const reference=new Map();
    for(const costume of costumes){
      await page.evaluate(pair=>loadCannon(pair),[uid,costume]);
      assert.deepEqual(await page.evaluate(()=>{
        const {a,b}=__CQC055Versus.getState();
        return [a,b].map(p=>p.f.costume||'original');
      }),[costume,costume]);
      for(const slot of ['special','super'])for(const who of ['a','b']){
        let baseline;
        for(const mode of ['classic','next','noFlash','reduced']){
          await page.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'});
          const save=!!capture&&costume==='original'&&mode==='next'&&slot==='super'&&who==='a';
          const {row,path,frames}=await page.evaluate(opts=>fire(opts),{who,slot,mode,save});
          row.costume=costume;
          console.log(JSON.stringify(row));
          if(!baseline){
            const key=slot+'-'+who;
            if(costume==='original')reference.set(key,path);
            else assert.deepEqual(path,reference.get(key),key+' '+uid+' '+costume);
            baseline=path;
          }
          else assert.deepEqual(path,baseline);
          for(const [name,url] of frames)
            await writeFile(join(capture,'salve-'+name+'.webp'),Buffer.from(url.split(',')[1],'base64'));
          assert.deepEqual(row.bad,[]);
          assert.equal(row.count,slot==='special'?1:3);
          assert.equal(row.shots,row.count);
          assert.equal(row.impacts,row.count);
          assert.equal(row.staged,row.count-1);
          assert.equal(row.flashes,['classic','next'].includes(mode)?row.count:0);
          assert.ok(row.maxError<.01&&row.maxAngle<1e-5&&row.maxTip<.01);
          if(who==='b'){
            const opposite=rows.find(r=>r.costume===costume&&r.tag===row.tag&&r.slot===slot&&r.mode===mode&&r.who==='a');
            assert.equal(row.damage,opposite.damage);assert.equal(row.drowsy,opposite.drowsy);
            row.ranges.forEach((v,i)=>assert.ok(Math.abs(v-opposite.ranges[i])<.01));
          }
          assert.ok(row.projectiles>0&&row.bursts>0);
          if(row.tag==='smoke')assert.equal(row.damage,0);
          rows.push(row);
        }
      }
    }
  }
  assert.equal(rows.length,48*costumes.length);assert.deepEqual(errors,[]);
  if(capture)await writeFile(join(capture,(costumes.length>1?'affuts-':'')+(gpu?'munitions-gl.json':'munitions.json')),JSON.stringify(rows,null,2));
}finally{await browser.close();server.close()}
