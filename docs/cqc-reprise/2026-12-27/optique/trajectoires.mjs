// Exercise both launch directions with the real roster and projectile clocks.
// Read the wake on a transparent surface to separate it from sprites and HUD.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(120000);
  await page.route('https://**',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',
    {waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');

  const result=await page.evaluate(async()=>{
    const game=__CQC055Versus,E=game.engine,V=CQC_PASS18_VFX,F=CQC_PROJECTILE_FLIGHT;
    const spatial=CQC_PASS19_VERSUS_SPATIAL,all=game.fighters,dummy=all.find(f=>f.uid==='oc__parallaxe');
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    if(!await V.whenReady(all))throw Error('Missing projectile sources');
    const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    c.canvas.width=256;c.canvas.height=144;
    const profile={noFlash:false,reducedMotion:false,rotationHandled:true};
    function ink(q,p,s,opts=profile){
      c.clearRect(0,0,256,144);c.save();c.translate(128,72);
      F.versus(c,q,p,1,opts,s);c.restore();
      const pixels=new Uint32Array(c.getImageData(0,0,256,144).data.buffer);
      let h=0;
      for(let i=0;i<pixels.length;i++)if(pixels[i])h=Math.imul(h^pixels[i]^i,16777619);
      return h;
    }
    function body(q,p,opts=profile){
      c.clearRect(0,0,256,144);c.save();c.translate(128,72);
      try{
        const prop=opts.reducedMotion?{...q,age:0}:q;
        if(CQC_PASS9_PROJECTILE_ART.drawProjectile(c,prop,1,p))return true;
        c.rotate(Math.atan2(q.vy,q.vx));
        return CQC_PASS4_PROJECTILE_ART.draw(c,prop,1)||CQC_PASS5_PROP_ART.drawProjectile(c,prop,1)||
          CQC_PASS6_PROP_ART.drawProjectile(c,prop,1)||CQC_PASS7_COMBAT_FIDELITY.drawChaffProjectile(c,prop,1)||
          V.drawProjectile(c,q,1,p,opts);
      }finally{c.restore();}
    }
    const seen=new Set(),routes=new Set(),frames={},bad=[];
    let commands=0,fighters=0,expected=0,shots=0,held=0;
    for(const f of all){
      const moves=Object.values(f.combat.moves).filter(m=>m.kind==='projectile'||m.kind==='chaff');
      if(!moves.length)continue;
      fighters++;commands+=moves.length;
      for(const m of moves)for(const side of ['a','b']){
        const s=E.create(side==='a'?f:dummy,side==='a'?dummy:f,{skipIntro:true});
        s.stage=game.stages[3];
        s.a.x=spatial.actorLimits(s,s.a).left+22;s.b.x=spatial.actorLimits(s,s.b).right-22;
        const p=s[side];p.meter=100;
        if(!E.start(s,p,m.slot))throw Error('Start '+m.id);
        const count=m.count||1,last=m.startup+(count-1)*(m.interval||0);
        expected+=count;
        let sample,label;
        for(let step=1;step<=last+15;step++){
          E.step(s);
          for(const q of s.projectiles.concat(CQC_PASS7_COMBAT_FIDELITY.chaffProjectiles(s))){
            if(q.age===0&&q.delay===0){
              if(F.effect(q,p))bad.push(['pending',m.id]);
              held++;
            }
            if(q.age!==1)continue;
            shots++;
            const id=F.effect(q,p);
            if(!id||!body(q,p)||!body(q,p,{...profile,reducedMotion:true}))bad.push(['missing',m.id]);
            routes.add(id);
            if(m.kind!=='chaff'&&F.release(p,s.projectiles).age!==0)bad.push(['late',m.id]);
            if(!sample&&side==='a'){
              const key=id+(['bind','voice','object'].includes(m.tag)?'/'+m.tag:'');
              if(!seen.has(key)){sample=q;label=key;seen.add(key);frames[key]=new Set();}
            }
          }
          if(!sample||sample.age>16||sample.dead)continue;
          const before=JSON.stringify(sample),pixels=ink(sample,p,s);
          if(pixels)frames[label].add(pixels);
          if(sample.age===9){
            if(!pixels||ink(sample,p,s)!==pixels)bad.push(['unstable',label]);
            if(ink(sample,p,s,{...profile,reducedMotion:true}))bad.push(['motion',label]);
            if(ink(sample,p,s,{...profile,noFlash:true})===pixels)bad.push(['flash',label]);
          }
          if(JSON.stringify(sample)!==before)bad.push(['mutation',label]);
        }
      }
    }
    const poses=Object.fromEntries(Object.entries(frames).map(([id,f])=>[id,f.size]));
    return {roster:all.length,fighters,commands,expected,shots,held,routes:routes.size,poses,bad};
  });
  assert.deepEqual(result.bad,[]);
  assert.ok(result.commands>=664&&result.roster>=382&&result.fighters>=249);
  assert.equal(result.shots,result.expected);
  assert.equal(result.held,result.expected-result.commands*2);
  assert.ok(result.routes>=35);
  for(const [id,n] of Object.entries(result.poses))assert.equal(n,16,id+' '+n);
  console.log(result);

  // Now use the actual match renderer, including wrappers and the optical pass.
  await page.evaluate(async()=>{
    const game=__CQC055Versus,id='core__meryl_mgs1',F=CQC_PROJECTILE_FLIGHT;
    game.select(id,id);
    if(!await game.start(id,id,3,'local'))throw Error('Meryl');
    game.pause(true);
    let list=[],gas=0;
    window.CQC_PROJECTILE_FLIGHT={...F,
      versus(c,q,...args){list.push([q.id,q.age]);F.versus(c,q,...args);},
      muzzle(c,m,age,...args){if(age===0)gas++;F.muzzle(c,m,age,...args);}
    };
    window.fireBurst=(side,mode)=>{
      const s=game.getState(),E=game.engine;
      E.reset(s);s.phase='fight';s.phaseT=0;s.frame=0;s.options.noFlash55=mode==='noFlash';
      s.a.x=134;s.b.x=1146;
      const p=s[side];p.meter=100;gas=0;
      if(!E.start(s,p,'super'))throw Error('Burst');
      const {startup,count,interval}=p.attack.def,path=[];
      let launched=0;
      for(let step=1;step<=startup+(count-1)*interval+60;step++){
        E.step(s);
        const shots=s.projectiles,active=shots.filter(q=>!q.dead&&q.age>0&&q.delay<=0);
        path.push([s.a.life,s.b.life,p.r,p.meter,shots.map(q=>[q.x,q.y,q.vx,q.vy,q.age,q.delay])]);
        launched+=active.filter(q=>q.age===1).length;
        if(!shots.some(q=>!q.delay&&q.age<=1))continue;
        list=[];game.draw();
        if(JSON.stringify(list)!==JSON.stringify(active.map(q=>[q.id,q.age])))throw Error('Displayed a future round');
      }
      return {launched,count,gas,path};
    };
  });
  for(const side of ['a','b']){
    let path;
    for(const mode of ['normal','noFlash','reduced']){
      await page.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'});
      const row=await page.evaluate(args=>fireBurst(...args),[side,mode]);
      assert.equal(row.launched,row.count);
      assert.equal(row.gas,mode==='normal'?row.count:0);
      if(path)assert.deepEqual(row.path,path);
      path=row.path;
      console.log(side,mode,row.launched,'shots',row.gas,'muzzle starts');
    }
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  server.close();
}
