/* Observe the actual sprite crops and transforms, then play local duels.
 * CQC_CAPTURE=/path/to/dir also exports the in-game canvases. --maree includes all eight suits. */
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[],dir=process.env.CQC_CAPTURE;
// Landmarks measured on the artwork before any combat transforms.
// Each side has a barrel tip (x,y) and a short and extended beacon centre (x).
const marks={
  ressac:[[405,114.5,473,386],[620,114.5,725,628]],
  nextgen:[[425,141,486,400],[598,141,707,618]],
  cyborg:[[417,127,482,407],[606,127,718,588]],
  survive:[[406,114,484,388],[617,114,721,628]],
  metalgear:[[423,140,484,400],[600,140,762,621]],
  tuxedo:[[427,134,473,415],[596,134,712,586]],
  zombie:[[447,135,476,418],[576,135,735,599]],
  furry:[[404,144,480,400],[620,143,739,611]]
};
// Original atlas regions, before the additional wind-up and recovery drawings.
const impact={
  ressac:[[12,33,487,459],[525,34,486,458],[778,523,349,494],[790,527,340,489]],
  nextgen:[[15,29,480,462],[527,30,480,461],[742,522,364,493],[778,525,348,492]],
  cyborg:[[20,30,476,465],[528,31,477,461],[748,520,348,490],[763,522,349,493]],
  survive:[[18,30,475,465],[532,30,476,465],[764,518,353,500],[786,522,339,493]],
  metalgear:[[16,44,480,445],[529,44,479,445],[738,532,363,473],[774,528,356,473]],
  tuxedo:[[17,30,477,465],[531,32,477,463],[745,519,346,499],[769,526,355,490]],
  zombie:[[14,28,481,469],[529,29,481,468],[767,521,361,495],[780,524,349,492]],
  furry:[[12,25,487,474],[525,26,486,473],[743,508,351,503],[781,515,354,496]],
};
async function check(costume){
  const legacy=costume==='ressac';
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  await page.evaluate(({costume,landmarks})=>{
    const uid='oc__parallaxe',game=__CQC055Versus,draws=[];
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      const url=image?.src||'';
      if(url.includes('/'+costume+'/')||url.includes('/oc__parallaxe/')){
        const {a,b,c,d,e,f}=this.getTransform();
        draws.push({id:this.canvas.id,file:url.split('/').pop(),args,a,b,c,d,e,f});
      }
      return draw.call(this,image,...args);
    };
    window.qaRessac={uid,game,draws,costume,landmarks};
    game.select(uid,uid);
  },{costume,landmarks:marks[costume]});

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
  const selected=await portraits(costume,['droite.png','gauche.png']);
  console.log('Selection',JSON.stringify({original,selected}));
  for(const [i,p] of selected.entries()){
    assert.equal(p.costume,costume);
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
      if([s.a,s.b].some(p=>p.f.uid!==uid||p.f.costume!==qaRessac.costume))throw Error('Costume did not carry over');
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
    await writeFile(join(dir,costume+'-'+name+'.webp'),Buffer.from(data.split(',')[1],'base64'));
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
      const tipX=e+a*(dx+(qaRessac.landmarks[i][0]-sx)*dw/sw);
      const tipY=f+d*(dy+(qaRessac.landmarks[i][1]-sy)*dh/sh);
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
    assert.equal(shot.source,legacy?'assets/ressac/balise.png':'assets/maree/'+costume+'/balise.png');
    assert.deepEqual(shot.rect,shot.drawnRect);
    assert.ok(shot.worldError<.001&&shot.pixelError<(legacy ? .1 : 1));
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
  assert.deepEqual(contact.frames.map(d=>d[0]),['contact.png','gauche.png']);
  if(legacy)assert.deepEqual(contact.frames,[['contact.png',12,33,487,459],['gauche.png',58,526,314,490]]);
  await capture('contact');
  {
    // At range both actors can finish their clips without hit stop. Observe
    // real keyboard inputs, the simulation clock and both atlas rectangles.
    for(const [slot,keys,span,expected] of [
      ['light',['KeyJ','KeyF'],[7,3,13],6],
      ['heavy',['KeyK','KeyG'],[16,5,28],8]
    ]){
      const trace=await page.evaluate(async({slot,keys})=>{
        const {game,start,input,redraw,draws}=qaRessac;
        game.abort();
        const s=await start('tanker_deck'),result=[];
        input(1,...keys);
        for(let i=0;i<80&&s.a.attack;i++){
          if([s.a,s.b].some(p=>p.attack?.name!==slot||p.attack.t!==s.a.attack.t))throw Error('Unsynchronised '+slot);
          redraw();
          const cells=draws.sort((a,b)=>a.e-b.e).map(d=>[d.file,...d.args.slice(0,4)]);
          result.push([s.a.attack.t,...cells]);
          input(1);
        }
        return result;
      },{slot,keys});
      const [startup,active,recovery]=span;
      assert.equal(trace.length,startup+active+recovery-1);
      for(const side of [0,1]){
        const seen=new Set();
        const expectedContact=slot==='light'?['contact.png',...impact[costume][side]]:
          [side?'gauche.png':'droite.png',...impact[costume][2+side]];
        for(const [i,row] of trace.entries()){
          assert.equal(row.length,3);
          const t=row[0],cell=row[1+side];
          assert.equal(t,i+1);
          if(t>=startup&&t<startup+active)assert.deepEqual(cell,expectedContact);
          else assert.notDeepEqual(cell,expectedContact);
          if(['direct.png','coude.png'].includes(cell[0]))assert.equal(cell[2]>=512,side===1);
          seen.add(cell.join(','));
        }
        assert.equal(seen.size,expected);
      }
      console.log(slot,trace.length,'ticks',expected,'drawings per side');
    }
  }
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
  assert.deepEqual(march.at(-1).map(d=>d[0]),['appuis.png','appuis.png']);
  if(legacy)assert.deepEqual(march.at(-1),[['appuis.png',117,11,401,650],['appuis.png',708,13,386,648]]);
  await capture('marche');
  for(const extended of [false,true]){
    const decoys=await page.evaluate(async extended=>{
      const {game,input,redraw,draws}=qaRessac;
      if(extended){game.abort();await qaRessac.start('tanker_deck');}
      const s=game.getState();
      if(extended)s.a.meter=s.b.meter=100;
      input(2);
      if(extended)input(1,'KeyO','KeyY');else input(1,'KeyI','KeyT');
      input(s.a.attack.def.startup-1);
      redraw();
      const sprites=draws.sort((a,b)=>a.e-b.e);
      const zoom=(sprites[1].e-sprites[0].e)/(s.b.x-s.a.x);
      return [s.a,s.b].map((p,i)=>{
        const trap=s.traps.find(t=>t.owner===p.slot);
        const {file,args,a,e}=sprites[i];
        const [sx,,sw,,dx,,dw]=args;
        const x=e+a*(dx+(qaRessac.landmarks[i][extended?3:2]-sx)*dw/sw);
        return {file,rect:args.slice(0,4),action:p.attack.name,age:trap.age,
          reach:p.face*(trap.x-p.x),centerError:x-e-(trap.x-p.x)*zoom};
      });
    },extended);
    console.log('Leurres',JSON.stringify(decoys));
    for(const [i,d] of decoys.entries()){
      assert.equal(d.file,extended?'balise.png':'appuis.png');
      if(legacy&&!extended)assert.deepEqual(d.rect,i?[683,767,512,471]:[52,768,462,473]);
      assert.equal(d.action,extended?'super':'special');
      assert.equal(d.age,1);
      assert.equal(d.reach,extended?120:72);
      assert.ok(Math.abs(d.centerError)<1);
    }
    await capture(extended?'charges':'leurres');
  }
  await page.close();
}
try{
  const single=process.argv.find(a=>a.startsWith('--tenue='))?.slice(8);
  const suits=single?[single]:process.argv.includes('--maree')?Object.keys(marks):['ressac'];
  for(const id of suits)await check(id);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  server.close();
}
