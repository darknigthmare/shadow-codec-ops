// Compare the projected warning with the actual first live projectile,
// including guided missiles before their first in-flight velocity change.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const args=['--disable-gpu','--disable-webgl'];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.setDefaultTimeout(120000);
 page.on('pageerror',err=>errors.push(err.message));
 await page.route(/^https:/,pinned);
 await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
 await page.evaluate(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
 });

 const r=await page.evaluate(async()=>{
  const E=__CQC055Versus.engine,all=__CQC055Versus.fighters,spatial=CQC_PASS19_VERSUS_SPATIAL,V=CQC_VISEE;
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  c.canvas.width=490;c.canvas.height=260;
  const stages=__CQC055Versus.stages,dummy=all.find(f=>f.uid==='oc__parallaxe');
  const out=[],bad=[],freq={};let checked=0,blades=0,samples=0,probes=0,maxY=0,maxX=0,maxAngle=0,peak=0,total=0;
  const view={toX:x=>x*.37,toY:y=>y*.37,zoom:.37};
  function render(s,p,calm=false){
    c.clearRect(0,0,490,260);
    c.globalAlpha=.87;c.setLineDash([3,5]);c.strokeStyle='#ff0000';
    const ok=V.draw(c,s,p,E,{...view,noFlash:calm,reducedMotion:calm},'#f0e090');
    if(!ok||c.globalAlpha!==.87||c.getLineDash().join(',')!=='3,5'||c.strokeStyle!=='#ff0000'||!c.getTransform().isIdentity)return 0;
    const px=new Uint32Array(c.getImageData(0,0,490,260).data.buffer);
    let hash=0;for(let i=0;i<px.length;i++)hash=Math.imul(hash^px[i],16777619);
    return hash;
  }
  let costumes=0,expected=0;
  for(const base of all){
    if(!Object.values(base.combat.moves).some(x=>x.telegraph))continue;
    const ids=[...new Set(['original',...CQC_COSTUMES_PASS17.optionsFor(base.uid).map(o=>o.id),...CQC_NATIVE_WARDROBE.availableFor(base.uid).map(o=>o.id)])];
    expected+=2*ids.length*Object.values(base.combat.moves).filter(x=>x.telegraph).length;
    for(const id of ids){
      const who=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(base,0,id);
      const prepared=await CQC_NATIVE_WARDROBE.prepareSlots([who,dummy],{owner:'test-visee'});
      const f=prepared.fighters[0];
      if(!prepared.ready||!f||(f.costume||'original')!==id){bad.push([base.uid,id,prepared.reason,prepared.error]);continue}
      costumes++;

      const moves=Object.values(f.combat.moves).filter(x=>x.telegraph);
      for(const m of moves)for(const side of ['a','b']){
        const stage=stages[3];
        const identity=m.id+':'+id+'@'+side+'#'+stage.id;
        const s=E.create(side==='a'?f:dummy,side==='a'?dummy:f,{skipIntro:true});s.stage=stage;
        const p=s[side],other=p===s.a?s.b:s.a;const dist=22;
        s.a.x=spatial.actorLimits(s,s.a).left+dist;s.b.x=spatial.actorLimits(s,s.b).right-dist;
        p.meter=100;
        if(!E.start(s,p,m.slot)){bad.push([identity,'denied']);continue}
        const signatures=new Set(),calm=new Set(),times=new Set();let line,bb,edge,born;
        for(let t=0;t<m.startup;t++){
          const a=p.attack;
          if(!a||a.t!==t){bad.push([identity,'stun',t,a?.t]);break}
          CQC_PASS19_NATIVE_AIM.prepare(p,m,E.box(other),{frame:s.frame});
          const once=t===0||t===m.startup-1||t===V.verrou(m.startup);
          const snapshot=once?JSON.stringify([s.events,s.projectiles,p]):null;
          const t0=performance.now();
          line=V.path(s,p,E);
          const cost=performance.now()-t0;total+=cost;peak=Math.max(peak,cost);probes++;
          if(!line){bad.push([identity,'missing line',t]);break}
          if(line!==V.path(s,p,E))bad.push([identity,'cache']);
          if(once){
            const normal=render(s,p),hash=render(s,p,true);
            signatures.add(normal);calm.add(hash);
            if(!normal||!hash||normal!==render(s,p))bad.push([identity,'canvas',t,normal,hash]);
            if(snapshot!==JSON.stringify([s.events,s.projectiles,p]))bad.push([identity,'state',t]);
            samples+=3;
            times.add(JSON.stringify(line));
          }
          if(t===m.startup-1){
            const pool=s.projectiles,append=pool.push;
            pool.push=function(q){born={x:q.x,y:q.y,vx:q.vx,vy:q.vy};return append.call(this,q)};
          }
          E.step(s);
        }
        if(!line)continue;
        if(V.path(s,p,E))bad.push([identity,'late']);
        if(signatures.size===1||calm.size>1||times.size>1)bad.push([identity,'stability',signatures.size,calm.size,times.size]);
        if(m.kind==='melee'){
          bb=E.hitbox(p);edge=b=>p.face>0?b.x+b.w:b.x;
          const first=edge(bb),y=bb.y+bb.h/2;
          for(let i=1;i<m.active;i++)E.step(s);
          const last=edge(E.hitbox(p));
          if([Math.abs(first-line.first),Math.abs(last-line.end),Math.abs(y-line.y)].some(d=>d>.001))bad.push([identity,'blade',first,last,line,y]);
          blades++;out.push({identity,line,slot:m.slot,first,last});
        }else{
          const q=s.projectiles.find(q=>q.age===1);
          if(!q){bad.push([identity,'no shot']);continue}
          if(!born)throw Error(identity+' no sample');
          const {x,y,vx,vy}=born;
          if(Math.hypot(q.x-x-vx,q.y-y-vy)>.001)bad.push([identity,'step']);
          const dx=Math.abs(x-line.start),dy=Math.abs(y-line.y),an=Math.abs(Math.atan(vy/vx)-Math.atan(line.slope));
          maxY=Math.max(maxY,dy);maxX=Math.max(maxX,dx);maxAngle=Math.max(maxAngle,an);
          if(dx>.001||dy>.001||an>1e-6)bad.push([identity,'shot',dx,dy,an,x,y,line]);
          checked++;out.push({identity,line,slot:m.slot,x,y,dx,dy,angle:an});
        }
        freq[m.tag]=(freq[m.tag]||0)+1;
      }
    }
  }
  return {expected,costumes,checked,blades,bad,samples,probes,maxX,maxY,maxAngle,peak,total,freq,out};
 });

 if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,'axes.json'),JSON.stringify(r));
 const {bad,out,...short}=r;
 console.log(short,bad.slice(0,5),errors);
 assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 assert.equal(r.checked+r.blades,r.expected);
 assert.equal(out.length,r.expected);
 assert.ok(r.costumes>=191&&r.checked>=642&&r.blades>=22);
}finally{await browser.close();server.close()}
