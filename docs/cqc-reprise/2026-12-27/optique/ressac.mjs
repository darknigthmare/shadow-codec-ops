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
// Measured independently on the paired recoil cells in each affut sheet.
const barrels={
  cyborg:[[309.5,412.81,-0.0158],[663.5,382.65,-0.1489],[818.5,413.55,-0.0],[1225.5,382.49,-0.2392]],
  tuxedo:[[304.5,416.4,0.05],[661.5,380.92,-0.1686],[838.5,419.44,0.0026],[1239.5,389.17,-0.1923]],
  survive:[[306.5,431.52,-0.0061],[676.5,399.55,-0.2192],[853.5,431.9,0.0123],[1250.5,398.96,-0.2284]],
  furry:[[308.5,424.46,-0.0219],[686.5,400.73,-0.1771],[847.5,423.78,-0.0535],[1237.5,401.94,-0.2309]],
  zombie:[[317.5,431.65,0.0368],[681.5,402.81,-0.16],[829.5,429.95,-0.0175],[1233.5,402.19,-0.1557]],
  metalgear:[[314.5,425.36,-0.0227],[667.5,395.92,-0.363],[838.5,430.72,0.007],[1243.5,402.64,-0.2458]],
  ressac:[[308.5,412.91,-0.0096],[670.5,387.25,-0.0831],[844.5,413.53,0.0175],[1249.5,386.35,-0.1472]],
  nextgen:[[314.5,416.62,0.007],[671.5,389.26,-0.117],[838.5,416.0,-0.0],[1240.5,383.34,-0.2192]]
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
  // A muzzle must follow the actual carbine drawing during recovery,
  // even when torso articulation or the material layer changes its transform.
  await page.emulateMedia({reducedMotion:'no-preference'});
  const tracked=await page.evaluate(points=>{
    const {game,input,draws,redraw}=qaRessac,s=game.getState();
    const fx=CQC_PASS18_VFX,paint=fx.drawMuzzle,flashes=[],results=[];
    const prior=s.options.noFlash55;
    fx.drawMuzzle=function(c,p,m,age,...args){
      const draw=c.drawImage;
      let first=true;
      c.drawImage=function(...values){
        if(first){first=false;const {a,b,e,f}=this.getTransform();flashes.push({slot:p.slot,age,a,b,e,f});}
        return draw.apply(this,values);
      };
      try{return paint.call(this,c,p,m,age,...args);}
      finally{delete c.drawImage;}
    };
    try{
      for(let age=1;age<=8;age++){
        input(1);
        for(const preset of ['classic','next']){
          CQC_OPTIQUE_OPTIONS.preset(preset);
          s.options.noFlash55=false;
          flashes.length=0;redraw();
          if(flashes.length!==2)throw Error('Missing muzzle at '+age+' '+preset+' '+JSON.stringify(flashes));
          [s.a,s.b].forEach((p,i)=>{
            const shot=flashes.find(t=>t.slot===p.slot);
            if(!shot||shot.age!==age)throw Error('Wrong shot clock at '+age);
            const [mx,my,angle]=points[2*i+Number(age<=5)];
            const body=draws.findLast(t=>{
              const [x,y,w,h]=t.args;
              return t.file==='affut.png'&&x<=mx&&mx<x+w&&y<=my&&my<y+h;
            });
            if(!body)throw Error('Missing barrel at '+age+' '+i+' '+JSON.stringify(draws.map(t=>[t.file,...t.args.slice(0,4)])));
            const {args,a,b,c,d,e,f}=body,[sx,sy,sw,sh,dx,dy,dw,dh]=args;
            const x=dx+(mx-sx)*dw/sw,y=dy+(my-sy)*dh/sh;
            const u=p.face*Math.cos(angle)*dw/sw,v=Math.sin(angle)*dh/sh;
            const delta=Math.atan2(b*u+d*v,p.face*(a*u+c*v))-Math.atan2(shot.b,p.face*shot.a);
            results.push([preset,age,i,Math.hypot(e+a*x+c*y-shot.e,f+b*x+d*y-shot.f),Math.abs(delta)]);
          });
        }
        flashes.length=0;s.options.noFlash55=true;redraw();
        if(flashes.length)throw Error('Flash bypassed accessibility setting');
      }
    }finally{
      fx.drawMuzzle=paint;s.options.noFlash55=prior;
    }
    return results;
  },barrels[costume]);
  assert.equal(tracked.length,32);
  const delta=Math.max(...tracked.map(r=>r[3])),angle=Math.max(...tracked.map(r=>r[4]));
  console.log('Recul',costume,tracked.length,'samples',delta,'px',angle,'rad');
  assert.ok(delta<.001&&angle<.00001);
  await page.emulateMedia({reducedMotion:'reduce'});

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
      ['heavy',['KeyK','KeyG'],[16,5,28],8],
      ['low',['ArrowDown','KeyJ','KeyS','KeyF'],[13,4,24],7],
      ['throw',['KeyU','KeyR'],[9,2,35],7],
      ['special',['KeyI','KeyT'],[30,1,27],8],
      ['specialDown',['ArrowDown','KeyI','KeyS','KeyT'],[12,1,18],6],
      ['specialForward',['ArrowRight','KeyI','KeyA','KeyT'],[18,1,29],9],
      ['specialBack',['ArrowLeft','KeyI','KeyD','KeyT'],[8,10,18],7],
      ['utility',['KeyL','KeyH'],[22,1,28],7],
      ['super',['KeyO','KeyY'],[38,1,34],12]
    ]){
      const trace=await page.evaluate(async({slot,keys})=>{
        const {game,start,input,redraw,draws}=qaRessac;
        game.abort();
        const s=await start('tanker_deck'),result=[];
        // Keep the full recoil on screen. At spawn distance the two bullets
        // interrupt the final recovery before the operator can sling the rifle.
        if(slot==='specialForward'){s.a.x=150;s.b.x=1130;}
        s.a.meter=s.b.meter=100;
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
          if(slot==='light'||slot==='heavy'){
            if(t>=startup&&t<startup+active)assert.deepEqual(cell,expectedContact);
            else assert.notDeepEqual(cell,expectedContact);
          }
          if(['direct.png','coude.png'].includes(cell[0]))assert.equal(cell[2]>=512,side===1);
          if(['prise.png','capteur.png','affut.png'].includes(cell[0])){
            assert.equal(Math.floor((cell[1]+cell[3]/2)/384)%4>=2,side===1,slot);
          }
          seen.add(cell.join(','));
        }
        assert.equal(seen.size,expected,slot+' '+side+' '+[...seen].join(' / '));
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
