// Exercise the live local match with the actual renderer, on both sides.
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
const here=file=>new URL(file,import.meta.url);
const root=here('../../../../../public/cqc/');
const source=path=>readFile(new URL(path,root));
const vb='originals/veilbreak/';
const {fighters}=JSON.parse(await source('data/veilbreak-content.json'));
const moduleSHA256=createHash('sha256').update(await source(vb+'battle-fx.js')).digest('hex');
const update=process.argv.includes('--write');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const errors=[],arena=[],slides=[];
const low=JSON.parse(await readFile(here('../low/report.json')));
const accepted=new Set(low.data.map(row=>row.key));

function init(){
  const schedule=requestAnimationFrame.bind(window);
  let loop;
  window.requestAnimationFrame=cb=>{
    if(cb.name!=='loop')return schedule(cb);
    loop=cb;return 1;
  };
  if(parent===window)return;
  Object.defineProperty(window,'CQCCombat048Pass8',{configurable:true,set(engine){
    delete window.CQCCombat048Pass8;
    window.CQCCombat048Pass8=engine;
    const create=engine.create;
    engine.create=(...args)=>window.duel=create(...args);
  }});
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};
  const W=360,H=280,x0=460,y0=300;
  const masks=[make(W,H),make(W,H)],ink=make(W,H);
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  let capture=false;
  const paths=[];
  CanvasRenderingContext2D.prototype.drawImage=function(image,...rest){
    // Draw the same source rectangles into transparent masks for coverage
    // tests. Exclude the background, the rival and all game overlays.
    if(capture&&this.canvas.id==='arena'&&rest.length===8&&/\/assets\/(?:low|defense)\//.test(image.src)){
      const matrix=this.getTransform();
      const side=matrix.a>0?0:1;
      if(Math.abs(Math.abs(matrix.a)-1)<.01&&Math.abs(matrix.b)<.01&&rest[7]<310&&rest[7]>50){
        const m=masks[side];m.save();m.translate(-x0,-y0);
        m.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f);
        draw.call(m,image,...rest);m.restore();
        paths[side]=new URL(image.src).pathname.split('/').slice(-2).join('/');
      }
    }
    return draw.call(this,image,...rest);
  };
  function signal(code,down){
    dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
  }
  window.checkSlide=()=>{
    const E=CQCCombat048Pass8,s=duel;
    E.reset(s);
    for(let i=0;i<100&&s.phase==='intro';i++)E.step(s);
    loop(0);
    signal('KeyS',true);signal('KeyI',true);
    const ticks=s.a.f.combat.moves.specialDown.startup;
    loop(ticks*1000/60+.001);
    signal('KeyI',false);signal('KeyS',false);
    const actor=VeilbreakBattle.snapshot().actors[0];
    const contacts=s.fx.filter(x=>['hit','guard'].includes(x.kind)).length;
    return {phase:actor.pose,contacts};
  };
  window.lowContact=(side,distance)=>{
    const E=CQCCombat048Pass8,F=VeilbreakFX,s=duel;
    E.reset(s);
    // Let the actual round introduction finish. Fix only the initial spacing.
    for(let i=0;i<100&&s.phase==='intro';i++)E.step(s);
    s.a.x=640-distance/2;s.b.x=640+distance/2;
    const [actor,rival]=side?[s.b,s.a]:[s.a,s.b];
    const pose=actor.f.combat.moves.low;
    let time=0;
    loop(0);
    const step=n=>{while(n>0){const count=Math.min(8,n);time+=count*1000/60+.001;loop(time);n-=count}};
    const keys=['KeyS','ArrowDown',side?'KeyQ':'Numpad0',side?'Numpad1':'KeyJ'];
    keys.forEach(key=>signal(key,true));
    step(pose.startup-1);
    paths.length=0;
    for(const c of masks)c.clearRect(0,0,W,H);
    capture=true;step(1);capture=false;
    const shot=VeilbreakBattle.snapshot();
    const events=s.events.filter(e=>e.frame===s.frame).map(e=>e.type);
    const f=s.fx.findLast(f=>f.kind==='guard');
    if(!f)throw Error('Missing low guard '+actor.f.id+' '+JSON.stringify(events));
    const anchors=[];
    const calls=new Proxy({
      translate:(x,y)=>anchors.push([x,y]),
      createRadialGradient:()=>({addColorStop(){}})
    },{get:(obj,key)=>obj[key]||(()=>{})});
    const isolate={a:null,b:null,fx:[f]};
    F.impacts(calls,isolate);
    const anchor=anchors[0];
    const alpha=masks.map(m=>m.getImageData(0,0,W,H).data);
    const attack=alpha[side],defense=alpha[1-side];
    let toe=actor.x,shoeTop=Infinity,shoeBottom=0;
    let attackTop=Infinity,attackBottom=0,guardTop=Infinity,guardBottom=0;
    const sign=actor.face;
    for(let i=3;i<attack.length;i+=4){
      if(attack[i]<96)continue;
      const x=x0+(i>>2)%W,y=y0+Math.floor((i>>2)/W);
      if(y>E.FLOOR-100&&(x-toe)*sign>0)toe=x;
    }
    for(let i=3;i<attack.length;i+=4){
      const x=x0+(i>>2)%W,y=y0+Math.floor((i>>2)/W);
      if(Math.abs(x-anchor[0])<5&&y>E.FLOOR-100){
        if(attack[i]>=96){attackTop=Math.min(attackTop,y);attackBottom=Math.max(attackBottom,y)}
        if(defense[i]>=96){guardTop=Math.min(guardTop,y);guardBottom=Math.max(guardBottom,y)}
      }
      if(attack[i]<96)continue;
      if(y>E.FLOOR-100&&Math.abs(x-toe)<18){shoeTop=Math.min(shoeTop,y);shoeBottom=Math.max(shoeBottom,y)}
    }
    const source=[...paths];
    const initialPose=[actor.attack?.name,actor.attack?.t,pose.startup];
    const coverage=[];
    let bottom=0,minimum=Infinity,maximum=-Infinity;
    for(let t=0;t<12;t+=2){
      if(t){
        // The coverage trace ages the original marker using simulation ticks.
        // Skip redundant scene paints after capturing the active contact.
        E.step(s);E.step(s);
      }
      ink.clearRect(0,0,W,H);ink.save();ink.translate(-x0,-y0);
      F.impacts(ink,isolate);ink.restore();
      const fx=ink.getImageData(0,0,W,H).data;
      let left=0,right=0;
      for(let i=3;i<fx.length;i+=4){
        if(fx[i]<8)continue;
        bottom=Math.max(bottom,y0+Math.floor((i>>2)/W));
        if(fx[i]<128)continue;
        if(t===0){const y=y0+Math.floor((i>>2)/W);minimum=Math.min(minimum,y);maximum=Math.max(maximum,y)}
        if(attack[i]>96)left++;
        if(defense[i]>96)right++;
      }
      coverage.push([left,right]);
      if(t===0&&distance===130)window.recordFrame?.(side);
    }
    keys.forEach(key=>signal(key,false));
    return {fighter:actor.f.id,side,distance,rival:rival.f.id,
      sprites:shot.actors.map(x=>x.sprite),poses:shot.actors.map(x=>x.pose),source,events,initialPose,
      anchor,toe:[toe,shoeTop,shoeBottom],leg:[attackTop,attackBottom],knee:[guardTop,guardBottom],overlapAttack:coverage[0][0],overlapGuard:coverage[0][1],
      peak:coverage[1],ink:[minimum,maximum],bottom,ground:E.FLOOR,errors:shot.errors};
  };
}
const looks=fighters.flatMap(f=>f.costumes.map(c=>({id:c.id,fighter:f.id,sprite:c.sprite})));
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url())});
  await page.addInitScript(init);
  await page.route(origin+'/probe',r=>r.fulfill({contentType:'text/html',body:
    '<body style="margin:0"><iframe width="1280" height="720" src="/'+vb+'battle.html"></iframe></body>'}));
  await page.goto(origin+'/probe');
  const frame=page.frames()[1];
  await frame.waitForFunction(()=>window.VeilbreakBattle?.snapshot().ready);
  await frame.evaluate(()=>{
    const sheet=document.createElement('canvas');
    const board=sheet.getContext('2d');sheet.width=360*5;sheet.height=280*4;
    window.serialize=()=>sheet.toDataURL('image/webp',.94);
    window.recordFrame=side=>{
      const i=window.index+side;
      const x=i%5*360,y=Math.floor(i%20/5)*280;
      board.drawImage(document.getElementById('arena'),460,300,360,280,x,y,360,280);
      board.fillStyle='#061117eb';board.fillRect(x,y,360,20);
      board.font='bold 12px monospace';board.fillStyle='#f0e2bd';
      board.fillText('J'+(1+side)+'  /  '+window.names[side],x+5,y+14);
    };
  });
  const control=async(a,b,index)=>{
    const token='fx-'+index;
    const config={mode:'local',fighterId:a.fighter,opponentId:b.fighter,stageId:'vb_stage_customs_causeway',
      outfits:{fighterId:a.id,opponentId:b.id}};
    await page.evaluate(({token,config})=>new Promise((resolve,reject)=>{
      const match=document.querySelector('iframe').contentWindow;
      const timer=setTimeout(()=>reject(Error('Arena timeout for '+token)),45000);
      function receive(e){
        if(e.source!==match||e.data.token!==token)return;
        if(e.data.type==='vb-load-error')reject(Error('Load failed for '+token));
        if(e.data.type==='vb-painted'){clearTimeout(timer);removeEventListener('message',receive);resolve()}
      }
      addEventListener('message',receive);
      match.postMessage({type:'vb-start',config,token},location.origin);
    }),{token,config});
    const rows=await frame.evaluate(({index,names})=>{
      window.index=index;window.names=names;
      return [0,1].map(side=>{
        const row=lowContact(side,130);
        const near=lowContact(side,98);
        row.near={anchor:near.anchor,overlapAttack:near.overlapAttack,overlapGuard:near.overlapGuard,
          peak:near.peak,bottom:near.bottom,events:near.events,leg:near.leg,knee:near.knee};
        return row;
      });
    },{index,names:[a.id,b.id]});
    if(a.fighter==='vb_switchback'&&accepted.has(a.id+'_specialDown')){
      const slide=await frame.evaluate(()=>checkSlide());
      assert.equal(slide.phase,'specialDown-active',a.id);
      assert.equal(slide.contacts,0,a.id);
      slides.push({id:a.id,...slide});
    }
    for(const row of rows){
      const look=row.side?b:a;
      assert.ok(accepted.has(look.id+'_low'),look.id);
      row.id=look.id;
      assert.equal(row.source[1-row.side],'defense/'+(row.side?a.id:b.id)+'.png',row.id);
      assert.deepEqual(row.sprites,[a.sprite,b.sprite],row.id);
      errors.push(...row.errors);delete row.errors;
      arena.push(row);
    }
    if(update&&index%20===18){
      const url=await frame.evaluate(()=>serialize());
      await writeFile(here('contacts-'+(Math.floor(index/20)+1)+'.webp'),Buffer.from(url.split(',')[1],'base64'));
    }
  };
  for(let i=0;i<8;i++){
    for(let n=0;n<10;n+=2){
      await control(looks[8*n+i],looks[8*(n+1)+i],i*10+n);
    }
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(low.pending,[]);
  assert.equal(arena.length,80);
  assert.equal(slides.length,8);
  assert.equal(new Set(arena.map(row=>row.id)).size,low.outfits);
  assert.equal(arena.length+slides.length,low.files);
  for(const row of arena){
    assert.deepEqual(row.initialPose,['low',row.initialPose[2],row.initialPose[2]],row.id);
    assert.equal(row.poses[row.side],'low-active',row.id);
    assert.equal(row.poses[1-row.side],'low-guard',row.id);
    assert.ok(row.source[row.side].endsWith(row.id+'_low.png'),row.id);
    for(const check of [row,row.near]){
      assert.ok(check.events.includes('block')&&check.events.includes('damage'),row.id);
      assert.ok(check.bottom>0&&check.bottom<row.ground,row.id);
      assert.ok(check.overlapAttack>0&&check.overlapGuard>0,row.id+' first exposure');
      assert.ok(check.peak.every(n=>n>0),row.id+' second exposure');
    }
  }
  console.log({tested:arena.length,blocks:arena.length*2,slides:slides.length,errors:errors.length});
  if(update)await writeFile(here('probe.json'),JSON.stringify({moduleSHA256,chromium:browser.version(),pending:low.pending,arena,slides,errors},null,2)+'\n');
}finally{await browser.close();server.close()}
