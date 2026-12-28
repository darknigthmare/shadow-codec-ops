// Fixed camera / moving camera symmetry and the real training switch.
// --all runs every integer spacing between 160 and 1000 game units.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const capture=process.env.CQC_CAPTURE;
const all=process.argv.includes('--all');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const errors=[],rows=[],screens=[];
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(75000);
  await page.route(/^https:/,pinned);
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(()=>{
    const game=__CQC055Versus,engine=game.engine;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const signals=CQC_SIGNALS;
    let guides=[];
    window.CQC_SIGNALS={...signals,drawTrajectories(...args){
      guides=signals.drawTrajectories(...args);
      return guides;
    }};
    window.loadCannon=async uid=>{
      game.select(uid,uid);
      if(!await game.start(uid,uid,3,'training'))throw Error('Missing tank '+uid);
      game.pause(true);CQC_OPTIQUE_OPTIONS.preset('classic');
      const s=game.getState();s.options.autoheal=false;
      if(!game.dojo.on||!s.options.training)throw Error('Training unavailable');
    };
    function fire(who,slot,distance,show){
      const s=game.getState();
      engine.reset(s);s.phase='fight';s.phaseT=0;s.frame=0;
      const p=s[who],target=who==='a'?s.b:s.a;
      s.a.x=640-distance/2;s.b.x=640+distance/2;
      p.meter=100;
      if(!engine.start(s,p,slot))throw Error('Cannot start '+slot);
      const {startup,count=1,interval=0,fuse,tag}=p.attack.def;
      const ticks=show?startup+19:startup+(count-1)*interval+fuse+12;
      const poses=[],plan=new Map();
      let drowsy=0,error=0,steps=0;
      for(let t=1;t<=ticks;t++){
        engine.step(s);
        drowsy=Math.max(drowsy,target.drowsy);
        for(const q of s.projectiles){
          if(q.dead||q.delay>0||q.age===0)continue;
          if(q.age===1||q.age%11===0){
            const g=signals.trajectory(s,q,engine.FLOOR);
            if(!g)throw Error('Untracked grenade');
            const prior=plan.get(t+g.ticks);
            if(prior)error=Math.max(error,Math.hypot(prior.x-g.x,prior.y-g.y));
            else plan.set(t+g.ticks,g);
            steps++;
          }
        }
        for(const f of s.fx)if(f.t===f.max&&(f.kind==='blast'||f.kind==='smoke-cloud')){
          const g=plan.get(t);
          if(!g)throw Error('Unpredicted blast');
          error=Math.max(error,Math.hypot(f.x-g.x,f.y-g.y));
          poses.push([Math.abs(p.x-f.x),f.y]);
        }
      }
      if(show){
        guides=[];game.draw();
        return {enabled:game.dojo.boxes,drawn:guides.length,active:s.projectiles.filter(q=>q.age>0).length};
      }
      return {tag,count,poses,damage:target.max-target.life,drowsy,error,ticks,steps};
    }
    window.guide=()=>fire('a','super',520,true);
    window.horizontal=(slot,distances)=>distances.map(distance=>{
      const a=fire('a',slot,distance),b=fire('b',slot,distance);
      return {distance,slot,tag:a.tag,count:a.count,shots:a.poses.length+b.poses.length,damage:[a.damage,b.damage],
        drowsy:[a.drowsy,b.drowsy],error:Math.max(a.error,b.error),ticks:a.ticks+b.ticks,probes:a.steps+b.steps,
        dx:Math.max(...a.poses.map(([x],i)=>Math.abs(x-b.poses[i][0]))),
        dy:Math.max(...a.poses.map(([,y],i)=>Math.abs(y-b.poses[i][1])))};
    });
  });
  const sizes=[[1440,900],[1024,768],[844,390],[667,375],[390,844],[360,740],[320,568],[1280,720]];
  const distances=all?Array.from({length:841},(_,i)=>i+160):[160,350,460,495,497,498,520,578,581,635,662,665,666,750,1000];
  for(const uid of ['pass19__box_tank_pw','pass19__box_tank_stun_pw','pass19__box_tank_smoke_pw']){
    await page.evaluate(uid=>loadCannon(uid),uid);
    if(!screens.length){
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        const toggle=page.locator('#dojoToggle'),boxes=page.locator('#boxes');
        await toggle.tap({timeout:5000});
        const measured=[];
        for(const enabled of [true,false]){
          await boxes.tap({timeout:5000});
          const g=await page.evaluate(()=>guide());
          assert.equal(g.enabled,enabled);assert.equal(g.active,2);assert.equal(g.drawn,enabled?2:0);
          measured.push(g.drawn);
          if(enabled&&capture&&[1280,390,844].includes(width)){
            await page.screenshot({path:join(capture,'dojo-controls-'+width+'.jpg'),quality:90});
            if(width===1280){
              const data=await page.locator('#game').evaluate(c=>c.toDataURL('image/webp',.95));
              await writeFile(join(capture,'dojo-guide.webp'),Buffer.from(data.split(',')[1],'base64'));
            }
          }
        }
        await toggle.tap({timeout:5000});
        screens.push({width,height,measured});console.log('dojo',width,height,...measured);
      }
    }
    for(const slot of ['special','super']){
      for(let i=0;i<distances.length;i+=40){
        const data=await page.evaluate(([slot,distances])=>horizontal(slot,distances),[slot,distances.slice(i,i+40)]);
        rows.push(...data);
        for(const row of data){
          const msg=JSON.stringify(row);
          assert.equal(row.damage[0],row.damage[1],msg);assert.equal(row.drowsy[0],row.drowsy[1],msg);
          assert.equal(row.shots,row.count*2,msg);
          assert.ok(row.dx<.01&&row.dy<3&&row.error<1e-6,msg);
        }
        console.log(uid,slot,rows.length,data.at(-1).distance);
      }
    }
  }
  assert.equal(rows.length,distances.length*6);assert.deepEqual(errors,[]);
  if(capture)await writeFile(join(capture,all?'distances.json':'distances-extrait.json'),JSON.stringify({screens,rows}));
}finally{await browser.close();server.close()}
