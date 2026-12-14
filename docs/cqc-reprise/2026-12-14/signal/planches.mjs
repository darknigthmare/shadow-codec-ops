// TMPDIR=/dev/shm CQC_SIGNAL_SHEET=/tmp/tenues.png node docs/cqc-reprise/2026-12-14/signal/planches.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const cases=[
  ['core__boss','oc-tuxedo-collection','collection-002'],
  ['core__snake','oc-tuxedo-archive','gala-001'],
  ['core__fortune','oc-cyborg-collection','collection-004'],
  ['core__vamp','oc-survive-archive','oc-058'],
  ['core__viper','oc-survive-archive','oc-037'],
  ['core__solid','oc-metalgear-collection','collection-013']
];
const output=process.env.CQC_SIGNAL_SHEET;
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disk-cache-size=1000000']});
  for(const core of [false,true]){
    const mode=core?'core-v032':'unified-versus-v055';
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    page.setDefaultTimeout(150000);
    const errors=[],responses=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',res=>{
      const file=new URL(res.url()).pathname.slice(1);
      if(file.startsWith('assets/wardrobe-archive/'))responses.push({res,file});
    });
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await page.goto(base+'modules/'+mode+'.html',{waitUntil:'domcontentloaded'});
    const report=await page.evaluate(review,{cases,core});
    for(const [file,hash] of Object.entries(report.assets)){
      const rows=responses.filter(r=>r.file===file);
      assert.equal(rows.length,1,mode+' / '+file+' request count');
      assert.equal(rows[0].res.status(),200,file);
      assert.equal(createHash('sha256').update(await rows[0].res.body()).digest('hex'),hash,file);
    }
    assert.equal(Object.keys(report.assets).length,12);
    assert.equal(report.distinct,42);
    assert.equal(report.bindings,core?134:120);
    delete report.assets;
    console.log(JSON.stringify({mode,browser:browser.version(),...report}));
    if(output&&!core){
      await page.setViewportSize({width:1280,height:1692});
      await page.evaluate(showcase,cases);
      await page.locator('#duels').screenshot({path:output,type:'png'});
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{
  await browser?.close();
  server.close();
}

async function review({cases,core}){
  const renderer=CQC_COMBAT_SPRITES, wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
  // Observe one real menu frame to use Core's own private move catalogue.
  let hooks;
  if(core){
    const costume=CQC_PASS17_CORE_COSTUMES, render=costume.drawActor;
    costume.drawActor=function(...args){hooks=args[4];return render.apply(this,args);};
    try{CQC.renderer.draw(CQC.match,{menu:true,reducedMotion:true});}
    finally{costume.drawActor=render;}
    if(!hooks?.getMove)throw Error('Core move catalogue not reached');
  }
  const actions=['idle','walk','guard','crouch','attack','hit','ko'];
  const animations=['idle','walkForward','guard','crouch','idle','hurt','down'];
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=576;
  const x=canvas.width/2,floor=500,ctx=canvas.getContext('2d',{willReadFrequently:true});
  const draw=ctx.drawImage.bind(ctx),hashes=new Set(),sizes=[],assets={};
  let stamps=[],bindings=0;
  ctx.drawImage=function(img,sx,sy,sw,sh,dx,dy,dw,dh){
    stamps.push({file:new URL(img.src).pathname.slice(1),width:img.naturalWidth,height:img.naturalHeight,
      rect:[sx,sy,sw,sh],dx,dy,dw,dh,matrix:this.getTransform()});
    return draw(img,sx,sy,sw,sh,dx,dy,dw,dh);
  };
  function measure(pixels){
    let l=canvas.width,t=canvas.height,r=-1,b=-1,area=0;
    for(let i=3;i<pixels.length;i+=4){
      if(pixels[i]<64)continue;
      const j=i>>2,u=j%canvas.width,v=Math.floor(j/canvas.width);
      l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);area++;
    }
    return {l,r,t,b,height:b-t+1,area};
  }
  function command(uid,slot,kind,tag){
    if(uid==='core__viper'&&kind==='trap'&&tag==='wire')return 'attack';
    if(kind==='stationaryMine')return 'crouch';
    if(kind==='mobility')return 'walk';
    if(kind==='heal'||kind==='trap'||slot==='low'||(slot==='specialDown'&&kind==='melee')||
        (slot==='utility'&&uid==='core__viper'))return 'crouch';
    if(['parry','recover','reload','buff'].includes(kind))return 'guard';
    return 'attack';
  }
  for(const [n,[uid,id,atlas]] of cases.entries()){
    const check=(ok,msg)=>{if(!ok)throw Error([core?'Core':'Versus',uid,id,msg].join(' / '));};
    const links=CQC_RELEVE_ACTIONS.filter(row=>row.uid===uid&&row.id===id);
    check(links.length===1,'unique sheet');
    const {source,sourceSHA256,sheet}=links[0];
    const idle=[...CQC_WARDROBE_PAGES,...CQC_COLLECTION_PAGES].find(r=>r.uid===uid&&r.id===id);
    check(source==='assets/wardrobe-archive/'+atlas+'.png'&&source===idle.file&&idle.sha256===sourceSHA256,'idle atlas');
    check(sheet.file==='assets/wardrobe-archive/releve-actions-00'+(n+4)+'.png','sheet number');
    assets[source]=sourceSHA256;assets[sheet.file]=sheet.sha256;
    const fighter=core?window.CQC.roster[uid.slice(6)]:window.__CQC055Versus.fighters.find(f=>f.uid===uid);
    check(fighter&&wardrobe.availableFor(uid).some(o=>o.id===id),'selectable');
    const entry=renderer.getEntry(uid,{costume:id});
    check(entry?.archiveActionFrame&&entry.facing===1&&entry.mirror,'right-facing sheet');
    check(await renderer.whenReady(uid,{costume:id,action:'idle'}),'idle decode');
    check(!renderer.status(uid,{costume:id}).ready,'eager loading of actions');
    const sides=[];
    const commands=core?['light','medium','heavy','launcher','sweep','throw','airLight','airHeavy','super',
      fighter.special,fighter.secondary,fighter.backSpecial].filter(Boolean).map(name=>{
      const move=hooks.getMove(fighter,name);
      check(Number.isFinite(move.startup),'unknown Core move '+name);
      const expected=move.parry||move.utility==='field'?'guard':
        move.utility==='reload'?(uid==='core__viper'?'crouch':'guard'):
        move.level==='low'?'crouch':'attack';
      return {name,moveSlot:name,expected,t:move.startup};
    }):Object.entries(fighter.combat.moves).map(([moveSlot,m])=>({
      moveSlot,attack:true,animationActive:true,attackPhase:'active',moveKind:m.kind,moveTag:m.tag
    }));
    if(!core)check(commands.length===10,'command count');
    for(const slot of [0,1]){
      const face=slot?-1:1,bounds={},model={...fighter,uid};
      const pick=await wardrobe.select(slot,uid,id,{getFighter:()=>model});
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(model,slot);
      check(pick.committed&&actor.costume===id&&renderer.status(uid,actor).ready,'selection J'+(slot+1));
      for(const pose of [...actions.map(k=>({[k]:true})),...commands]){
        const key=pose.moveSlot||Object.keys(pose)[0],label='J'+(slot+1)+' '+key;
        const action=pose.expected||(pose.moveSlot?command(uid,key,pose.moveKind,pose.moveTag):key);
        const cell=action==='idle'?idle:sheet.cells[action];
        const file=action==='idle'?source:sheet.file;
        stamps=[];
        ctx.clearRect(0,0,canvas.width,canvas.height);
        if(core){
          const state={...actor,slot,facing:face,animKey:pose.moveSlot?'idle':animations[actions.indexOf(action)],health:10,vigilance:10};
          if(pose.moveSlot||action==='attack')state.attack={name:pose.name||'light',t:pose.t??2};
          ctx.save();ctx.translate(x,floor);
          check(CQC_PASS17_CORE_COSTUMES.drawActor(ctx,state,0,{},hooks),'Core draw '+label);
          ctx.restore();
        }else check(renderer.draw(ctx,actor,x,floor,face,1,pose),'draw '+label);
        const s=stamps[0];
        check(stamps.length===1&&s.file===file&&s.rect.join()===[cell.x,cell.y,cell.w,cell.h].join(),'source '+label);
        check(cell.x+cell.w<=s.width&&cell.y+cell.h<=s.height,'out of image '+label);
        if(action!=='idle')check(s.width===sheet.width&&s.height===sheet.height,'sheet dimensions '+label);
        const {a,b,c,d,e,f}=s.matrix;
        const anchorX=e+a*(s.dx+s.dw*cell.pivot[0]),anchorY=f+d*(s.dy+s.dh*cell.pivot[1]);
        check(Math.sign(a)===face&&d>0&&Math.abs(Math.abs(a)-d)<1e-5&&b===0&&c===0,'direction '+label);
        check(Math.abs(anchorX-x)<.01&&Math.abs(anchorY-floor)<.01,'pivot '+label);
        const height=action==='idle'?entry.baseFrameHeight:sheet.standingHeight;
        check(Math.abs(s.dh*height/cell.h-entry.displayHeight)<.01&&
          Math.abs(s.dw*cell.h-s.dh*cell.w)<.01,'proportions '+label);
        if(pose.moveSlot){bindings++;continue;}
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const v=bounds[key]=measure(pixels);
        check(v.area>100&&v.l>0&&v.r<canvas.width-1&&v.t>0&&v.b<canvas.height-1,'clipping '+label);
        check(Math.abs(v.b-(floor-1))<=2,'floor '+label+' '+v.b);
        if(slot===0){
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).join();
          check(!hashes.has(hash),'duplicate '+label);
          hashes.add(hash);
        }
      }
      // A bent guard and a walking stride are intentionally shorter than idle.
      for(const k of ['walk','guard'])check(Math.abs(bounds[k].height/bounds.idle.height-1)<.08,'stature '+k);
      for(const k of ['crouch','ko'])check(bounds[k].height<bounds.idle.height,'stretched '+k);
      sides.push(bounds);
      check(CQC_COSTUMES_PASS17.select(slot,uid,'original'),'restore');
    }
    for(const key of actions){
      const a=sides[0][key],b=sides[1][key];
      check(Math.abs(a.l+b.r-(canvas.width-1))<=2&&Math.abs(a.r+b.l-(canvas.width-1))<=2&&
        Math.abs(a.t-b.t)<=2&&Math.abs(a.b-b.b)<=2,'mirror '+key);
    }
    sizes.push({uid,heights:actions.map(k=>sides[0][k].height),
      bottoms:sides.map(side=>[...new Set(actions.map(k=>side[k].b))])});
  }
  return {assets,distinct:hashes.size,bindings,actions,sizes};
}

// Optional contact sheet rendered directly with the game's stage and costume layers.
async function showcase(cases){
  const rows=[
    ['flower_field','CHAMP DE FLEURS','THE BOSS','Gala de commandement','NAKED SNAKE','Tenue de soirée','attack','guard'],
    ['big_shell','BIG SHELL','FORTUNE','Conductrice blindée','VAMP','Expédition Dité','guard','attack'],
    ['shadow_heliport','SHADOW MOSES','BLACK ARTS VIPER','Expédition Dité','SOLID SNAKE','Carapace segmentée','attack','guard']
  ];
  const scenes=CQC_STAGE_LAYERS,sprites=CQC_COMBAT_SPRITES;
  const board=document.createElement('canvas');
  board.id='duels';board.width=1280;board.height=1692;
  board.style.cssText='position:fixed;display:block;inset:0 auto auto 0;width:1280px;height:1692px;z-index:2147483647';
  const c=board.getContext('2d');
  c.fillStyle='#0a1518';c.fillRect(0,0,1280,1692);
  function caption(text,x,y,align,font,color){
    c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(text,x,y);
  }
  caption('CQC   /   VERSUS',32,54,'left','900 34px sans-serif','#f4f2e7');
  caption('TENUES ORIGINALES     •     14 DÉC. 2026',1248,51,'right','bold 18px monospace','#a6d5c0');
  for(const [i,[stage,location,nameA,outfitA,nameB,outfitB,poseA,poseB]] of rows.entries()){
    await scenes.preload(stage);
    const top=84+i*536,opts={camera:0,time:3,zoom:1,motion:true,preview:false};
    c.save();c.beginPath();c.rect(0,top,1280,530);c.clip();c.translate(0,top-106);
    if(!scenes.drawBackground(c,stage,opts))throw Error('stage '+stage);
    for(const slot of [0,1]){
      const [uid,costume]=cases[2*i+slot],actor={...__CQC055Versus.fighters.find(f=>f.uid===uid),costume};
      if(!await sprites.whenReady(uid,actor))throw Error('outfit '+uid);
      const x=slot?852:428,y=scenes.coordinates.ground;
      c.fillStyle='rgba(0,0,0,.23)';c.beginPath();c.ellipse(x,y,138,14,0,0,2*Math.PI);c.fill();
      if(!sprites.draw(c,actor,x,y,slot?-1:1,1.65,{[slot?poseB:poseA]:true}))throw Error(uid);
    }
    if(!scenes.drawForeground(c,stage,opts))throw Error('foreground '+stage);
    c.restore();
    c.fillStyle='rgba(6,18,23,.87)';c.fillRect(0,top,1280,75);
    c.fillStyle='#84d6ac';c.fillRect(0,top,6,75);
    c.fillStyle='#f5be81';c.fillRect(1274,top,6,75);
    for(const [slot,who,outfit] of [[0,nameA,outfitA],[1,nameB,outfitB]]){
      const x=slot?1248:32,align=slot?'right':'left';
      caption(who,x,top+32,align,'bold 24px sans-serif',slot?'#f5be81':'#a8edcd');
      caption(outfit,x,top+58,align,'18px sans-serif','#e3e8e4');
    }
    caption(location,640,top+46,'center','bold 19px monospace','#efede1');
  }
  document.body.append(board);
}
