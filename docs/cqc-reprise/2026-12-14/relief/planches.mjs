// TMPDIR=/dev/shm CQC_RELIEF_SHEET=/tmp/tenues.jpg node docs/cqc-reprise/2026-12-14/relief/planches.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const cases=[
  ['core__snake_pw','oc-tuxedo-archive','gala-001'],
  ['core__kaz_pw','oc-cyborg-collection','collection-008'],
  ['core__sam','oc-tuxedo-collection','collection-009'],
  ['core__armstrong','oc-survive-archive','oc-021'],
  ['core__mistral','oc-tuxedo-archive','oc-034'],
  ['core__monsoon','oc-survive-archive','oc-053'],
  ['core__raiden_mgs2','oc-survive-archive','oc-020'],
  ['core__solidus','oc-cyborg-archive','oc-070'],
  ['core__wolf','oc-survive-collection','collection-005']
];
const output=process.env.CQC_RELIEF_SHEET;
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disk-cache-size=1000000']});
  for(const core of [true,false]){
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
    assert.equal(Object.keys(report.assets).length,18);
    assert.equal(report.distinct,63);
    assert.equal(report.bindings,core?212:180);
    delete report.assets;
    console.log(JSON.stringify({mode,browser:browser.version(),...report}));
    if(output&&!core){
      await page.setViewportSize({width:1824,height:1688});
      await page.evaluate(showcase,cases);
      await page.locator('#duels').screenshot({path:output,type:'jpeg',quality:94});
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
  function command({kind,level}){
    if(kind==='mobility')return 'walk';
    if(level==='low'||kind==='heal'||kind==='trap')return 'crouch';
    if(['parry','recover','reload','buff','mark'].includes(kind))return 'guard';
    return 'attack';
  }
  for(const [n,[uid,id,atlas]] of cases.entries()){
    const check=(ok,msg)=>{if(!ok)throw Error([core?'Core':'Versus',uid,id,msg].join(' / '));};
    const links=CQC_RELEVE_ACTIONS.filter(row=>row.uid===uid&&row.id===id);
    check(links.length===1,'unique sheet');
    const {source,sourceSHA256,sheet}=links[0];
    const idle=[...CQC_WARDROBE_PAGES,...CQC_COLLECTION_PAGES].find(r=>r.uid===uid&&r.id===id);
    check(source==='assets/wardrobe-archive/'+atlas+'.png'&&source===idle.file&&idle.sha256===sourceSHA256,'idle atlas');
    check(sheet.file==='assets/wardrobe-archive/releve-actions-0'+(n+10)+'.png','sheet number');
    assets[source]=sourceSHA256;assets[sheet.file]=sheet.sha256;
    const fighter=core?window.CQC.roster[uid.slice(6)]:window.__CQC055Versus.fighters.find(f=>f.uid===uid);
    check(fighter&&wardrobe.availableFor(uid).some(o=>o.id===id),'selectable');
    const entry=renderer.getEntry(uid,{costume:id});
    check(entry?.archiveActionFrame&&entry.facing===1&&entry.mirror,'right-facing sheet');
    check(await renderer.whenReady(uid,{costume:id,action:'idle'}),'idle decode');
    check(!renderer.status(uid,{costume:id}).ready,'eager loading of actions');
    const sides=[];
    const commands=core?['light','medium','heavy','launcher','sweep','throw','airLight','airHeavy','super',
      fighter.special,fighter.secondary,fighter.backSpecial,...(uid==='core__raiden_mgs2'?['socom','reload']:[])
    ].filter(Boolean).map(name=>{
      const stance=uid==='core__raiden_mgs2'&&['socom','reload'].includes(name)?'gun':fighter.initialStance;
      const move=hooks.getMove({...fighter,stance},name);
      check(Number.isFinite(move.startup),'unknown Core move '+name);
      const expected=move.level==='low'||move.utility==='nanoRepair'?'crouch':
        move.parry||move.utility?'guard':'attack';
      return {name,moveSlot:name,stance,expected,t:move.startup};
    }):Object.entries(fighter.combat.moves).map(([moveSlot,m])=>({
      moveSlot,expected:command(m),attack:true,animationActive:true,attackPhase:'active',moveKind:m.kind,moveTag:m.tag
    }));
    if(!core)check(commands.length===10,'command count');
    for(const slot of [0,1]){
      const face=slot?-1:1,bounds={},model={...fighter,uid};
      const pick=await wardrobe.select(slot,uid,id,{getFighter:()=>model});
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(model,slot);
      check(pick.committed&&actor.costume===id&&renderer.status(uid,actor).ready,'selection J'+(slot+1));
      for(const pose of [...actions.map(k=>({[k]:true})),...commands]){
        const key=pose.moveSlot||Object.keys(pose)[0],label='J'+(slot+1)+' '+key;
        const action=pose.expected||key;
        const cell=action==='idle'?idle:sheet.cells[action];
        const file=action==='idle'?source:sheet.file;
        stamps=[];
        ctx.clearRect(0,0,canvas.width,canvas.height);
        if(core){
          const state={...actor,slot,facing:face,stance:pose.stance||actor.initialStance,animKey:pose.moveSlot?'idle':animations[actions.indexOf(action)],health:10,vigilance:10};
          if(pose.moveSlot||action==='attack')state.attack={name:pose.name||'light',t:pose.t??2};
          ctx.save();ctx.translate(x,floor);
          check(CQC_PASS17_CORE_COSTUMES.drawActor(ctx,state,0,{},hooks),'Core draw '+label);
          ctx.restore();
        }else check(renderer.draw(ctx,actor,x,floor,face,1,pose),'draw '+label);
        const s=stamps[0];
        check(stamps.length===1&&s.file===file&&s.rect.join()===[cell.x,cell.y,cell.w,cell.h].join(),label+' expected '+action+' got '+s?.rect);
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

// Render each costume in a local stage, using its native pose and both stage layers.
async function showcase(cases){
  const rows=[
    ['mother_base','BIG BOSS','Peace Walker  /  Tenue de soirée','guard',1],
    ['costa_rica','KAZUHIRA MILLER','MSF  /  Soutien cybernétique','attack',1],
    ['p18_mgr_badlands_duel_sam','JETSTREAM SAM','Soirée sans armure','walk',-1],
    ['dite','STEVEN ARMSTRONG','Expédition Dité','attack',1],
    ['p18_mgr_abkhazie_cour_desperado','MISTRAL','Tenue de soirée','guard',1],
    ['dite_crystal_pit','MONSOON','Expédition Dité','attack',-1],
    ['big_shell','RAIDEN','MGS2  /  Expédition Dité','attack',1],
    ['federal_hall_rooftop','SOLIDUS SNAKE','Châssis cybernétique','guard',-1],
    ['shadow_heliport','SNIPER WOLF','Veille arctique','walk',-1]
  ];
  const scenes=CQC_STAGE_LAYERS,sprites=CQC_COMBAT_SPRITES;
  const board=document.createElement('canvas');
  board.id='duels';board.width=1824;board.height=1688;
  board.style.cssText='position:fixed;display:block;inset:0 auto auto 0;width:1824px;height:1688px;z-index:2147483647';
  const c=board.getContext('2d');
  c.fillStyle='#071315';c.fillRect(0,0,1824,1688);
  function caption(text,x,y,align,font,color){
    c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(text,x,y);
  }
  caption('CQC   /   VERSUS',28,68,'left','900 44px sans-serif','#f4f2e7');
  caption('TENUES ORIGINALES    •    14 DÉC. 2026',1796,64,'right','bold 23px monospace','#a6d5c0');
  for(const [i,[stage,who,outfit,action,face]] of rows.entries()){
    const [uid,costume]=cases[i],actor={...__CQC055Versus.fighters.find(f=>f.uid===uid),costume};
    await scenes.preload(stage);
    if(!await sprites.whenReady(uid,actor))throw Error('outfit '+uid);
    const left=24+596*(i%3),top=104+524*Math.floor(i/3);
    const opts={camera:0,time:3,zoom:1,motion:true,preview:false};
    c.save();c.beginPath();c.rect(left,top,584,436);c.clip();c.translate(left-348,top-165);
    if(!scenes.drawBackground(c,stage,opts))throw Error('stage '+stage);
    const x=640-face*(action==='attack'?36:10),y=scenes.coordinates.ground;
    c.fillStyle='rgba(0,0,0,.24)';c.beginPath();c.ellipse(x,y,129,13,0,0,2*Math.PI);c.fill();
    const scale=Math.min(1.65,380/CQC_PASS19_WORLD_SCALE.height(actor).pixels);
    if(!sprites.draw(c,actor,x,y,face,scale,{[action]:true}))throw Error(uid);
    if(!scenes.drawForeground(c,stage,opts))throw Error('foreground '+stage);
    c.restore();
    c.fillStyle='#122326';c.fillRect(left,top+436,584,74);
    c.fillStyle='#84d6ac';c.fillRect(left,top+436,5,74);
    caption(who,left+20,top+466,'left','bold 24px sans-serif','#eff6ee');
    caption(outfit,left+20,top+493,'left','19px sans-serif','#a8d9c8');
  }
  document.body.append(board);
}
