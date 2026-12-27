/* Observe the actual sprite crops and transforms, then play two local duels.
 * CQC_CAPTURE=/path/to/dir also exports the two in-game canvases. */
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[],dir=process.env.CQC_CAPTURE;
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:85000});
  await page.evaluate(()=>{
    const uid='oc__parallaxe',game=__CQC055Versus,draws=[];
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      const url=image?.src||'';
      if(url.includes('/ressac/')||url.includes('/oc__parallaxe/')){
        const {a,b,c,d,e,f}=this.getTransform();
        draws.push({id:this.canvas.id,file:url.split('/').pop(),args,a,b,c,d,e,f});
      }
      return draw.call(this,image,...args);
    };
    window.qaRessac={uid,game,draws};
    game.select(uid,uid);
  });

  async function portraits(costume,files){
    for(const slot of ['p1','p2'])await page.selectOption('#costume-'+slot+'-pass17',costume);
    await page.waitForFunction(files=>files.every((file,i)=>qaRessac.draws.some(d=>d.id==='p'+(i+1)+'Portrait'&&d.file===file)),files);
    return page.evaluate(({costume,files})=>{
      const {uid,game,draws}=qaRessac;
      return files.map((file,i)=>{
        const slot='p'+(i+1),id=slot+'Portrait',face=i?-1:1;
        const {width,height}=document.getElementById(id);
        const box={x:0,y:0,width,height,padding:Math.min(width,height)*.055,selection:true};
        const fighter={...game.fighters.find(f=>f.uid===uid),costume};
        const geometry=CQC_COMBAT_SPRITES.previewGeometry(fighter,box,face);
        const {args,a,b,c,d,e}=draws.findLast(x=>x.id===id&&x.file===file);
        const [,,sw,,dx,,dw,dh]=args;
        return {slot,costume:CQC_COSTUMES_PASS17.chosen(slot,uid),file,unflipped:a>0&&d>0&&!b&&!c,
          centerError:e+a*(dx+geometry.datum.sourceX*dw/sw)-width/2,
          standingHeight:geometry.standingHeight,drawnHeight:d*dh,floor:geometry.floor};
      });
    },{costume,files});
  }
  const original=await portraits('original',['right-idle-walk-guard-v1.png','left-idle-walk-guard-v1.png']);
  const ressac=await portraits('ressac',['droite.png','gauche.png']);
  console.log('Selection',JSON.stringify({original,ressac}));
  for(const [i,p] of ressac.entries()){
    assert.equal(p.costume,'ressac');
    assert.equal(original[i].costume,'original');
    assert.equal(p.standingHeight,original[i].standingHeight);
    assert.ok(Math.abs(p.drawnHeight/original[i].drawnHeight-1)<.02);
    assert.ok(Math.abs(p.drawnHeight/p.standingHeight-1)<.01);
    assert.equal(p.floor,original[i].floor);
    for(const card of [original[i],p]){
      assert.ok(card.unflipped&&Math.abs(card.centerError)<.01,card.file);
    }
  }

  await page.evaluate(()=>{
    const {game,uid,draws}=qaRessac;
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    CQC_OPTIQUE_OPTIONS.preset('next');
    function step(n){for(let i=0;i<n;i++)game.advance(1000/60);}
    qaRessac.start=async id=>{
      const stage=game.stages.findIndex(s=>s.id===id);
      if(stage<0||!await game.start(uid,uid,stage,'local'))throw Error('Missing local duel on '+id);
      step(130);
      const s=game.getState();
      if([s.a,s.b].some(p=>p.f.uid!==uid||p.f.costume!=='ressac'))throw Error('Costume did not carry over');
      return s;
    };
    qaRessac.input=(n,...codes)=>{
      const keys=type=>codes.forEach(code=>dispatchEvent(new KeyboardEvent(type,{code,cancelable:true})));
      keys('keydown');step(n);keys('keyup');
    };
    qaRessac.redraw=()=>{draws.length=0;game.draw();};
  });
  async function capture(name){
    if(!dir)return;
    const data=await page.evaluate(()=>document.getElementById('game').toDataURL('image/webp',.9));
    assert.match(data,/^data:image\/webp;base64,/);
    await mkdir(dir,{recursive:true});
    await writeFile(join(dir,'ressac-'+name+'.webp'),Buffer.from(data.split(',')[1],'base64'));
  }

  const shots=await page.evaluate(async()=>{
    const {game,start,input,redraw,draws}=qaRessac;
    const s=await start('tanker_deck');
    input(22,'ArrowRight','KeyA');
    input(2);
    input(1,'ArrowRight','KeyI','KeyA','KeyT');
    input(17);
    redraw();
    const sprites=draws.filter(d=>d.file==='balise.png').sort((a,b)=>a.e-b.e);
    if(sprites.length!==2||s.projectiles.length!==2)throw Error('Expected two rifles and two shots');
    const zoom=(sprites[1].e-sprites[0].e)/(s.b.x-s.a.x);
    return [s.a,s.b].map((p,i)=>{
      const shot=s.projectiles.find(q=>q.owner===p.slot);
      const point=CQC_PASS19_VERSUS_SPATIAL.projectilePoint(p,p.attack.def,game.engine.box(p),{frame:s.frame});
      const {args,a,b,c,d,e,f}=sprites[i];
      const [sx,sy,sw,sh,dx,dy,dw,dh]=args;
      // Independent muzzle landmarks on the source sheet in absolute pixels.
      const tipX=e+a*(dx+((i?620:405)-sx)*dw/sw);
      const tipY=f+d*(dy+(114.5-sy)*dh/sh);
      const x=shot.x-shot.vx,y=shot.y-shot.vy;
      return {slot:p.slot,action:p.attack.name,age:shot.age,direction:Math.sign(shot.vx),
        unflipped:a>0&&d>0&&!b&&!c,source:point.origin.sourceFile,rect:point.origin.sourceRect,
        drawnRect:args.slice(0,4),scaledOnce:point.origin.sourceScaleAppliedOnce,
        worldError:Math.hypot(x-point.x,y-point.y),
        pixelError:Math.hypot(e+(x-p.x)*zoom-tipX,f+(y-p.y)*zoom-tipY)};
    });
  });
  console.log('Carabines',JSON.stringify(shots));
  for(const [i,shot] of shots.entries()){
    assert.equal(shot.action,'specialForward');
    assert.equal(shot.direction,i?-1:1);
    assert.equal(shot.age,1);
    assert.ok(shot.unflipped&&shot.scaledOnce);
    assert.equal(shot.source,'assets/ressac/balise.png');
    assert.deepEqual(shot.rect,shot.drawnRect);
    assert.ok(shot.worldError<.001&&shot.pixelError<.1);
  }
  await capture('carabines');
  const contact=await page.evaluate(async()=>{
    const {game,start,input,redraw,draws}=qaRessac;
    game.abort();
    const s=await start('mother_base');
    input(52,'ArrowRight','KeyA');
    input(7,'KeyQ','KeyJ');
    redraw();
    return {action:s.a.attack?.name,frames:draws.sort((a,b)=>a.e-b.e).map(d=>[d.file,...d.args.slice(0,4)])};
  });
  console.log('Contact',JSON.stringify(contact));
  assert.equal(contact.action,'light');
  assert.deepEqual(contact.frames,[['contact.png',12,33,487,459],['gauche.png',58,526,314,490]]);
  await capture('contact');
  const march=await page.evaluate(async()=>{
    const {game,start,input,redraw,draws}=qaRessac;
    game.abort();
    await start('tanker_deck');
    // The animation clock starts on the first rendered frame of the stride.
    return [1,8,8,8].map(duration=>{
      input(duration,'ArrowRight','KeyA');
      redraw();
      return draws.sort((a,b)=>a.e-b.e).map(d=>[d.file,...d.args.slice(0,4)]);
    });
  });
  console.log('Marche',JSON.stringify(march));
  for(const i of [0,1])assert.equal(new Set(march.map(pair=>JSON.stringify(pair[i]))).size,4);
  assert.deepEqual(march.at(-1),[['appuis.png',117,11,401,650],['appuis.png',708,13,386,648]]);
  await capture('marche');
  const decoys=await page.evaluate(()=>{
    const {game,input,redraw,draws}=qaRessac;
    const s=game.getState();
    input(2);
    input(1,'KeyI','KeyT');
    input(s.a.attack.def.startup-1);
    redraw();
    const sprites=draws.sort((a,b)=>a.e-b.e);
    const zoom=(sprites[1].e-sprites[0].e)/(s.b.x-s.a.x);
    return [s.a,s.b].map((p,i)=>{
      const trap=s.traps.find(t=>t.owner===p.slot);
      const {file,args,a,e}=sprites[i];
      const [sx,,sw,,dx,,dw]=args;
      const x=e+a*(dx+((i?726:472)-sx)*dw/sw);
      return {file,rect:args.slice(0,4),action:p.attack.name,age:trap.age,
        reach:p.face*(trap.x-p.x),centerError:x-e-(trap.x-p.x)*zoom};
    });
  });
  console.log('Leurres',JSON.stringify(decoys));
  for(const [i,d] of decoys.entries()){
    assert.equal(d.file,'appuis.png');
    assert.deepEqual(d.rect,i?[683,767,512,471]:[52,768,462,473]);
    assert.equal(d.action,'special');
    assert.equal(d.age,1);
    assert.equal(d.reach,72);
    assert.ok(Math.abs(d.centerError)<1);
  }
  await capture('leurres');
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  server.close();
}
