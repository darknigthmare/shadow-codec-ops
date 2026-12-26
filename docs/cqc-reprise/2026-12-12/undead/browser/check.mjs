/* Run against the unmodified public game through a loopback-only origin.
   The queue, the published wardrobe and the eight original creature aliases
   are independent baselines. No generated catalogue is used as the oracle. */
import assert from 'node:assert/strict';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

const here=name=>new URL(name,import.meta.url);
const read=name=>readFile(here(name),'utf8');
const sha=value=>createHash('sha256').update(value).digest('hex');
const choice='zombie-archive';
const baseData='../../../../../public/cqc/';
const queue=await read('../../kinetics/archive/queue.csv');
const wanted=queue.split(/\r?\n/).filter(r=>r.split(',')[1]==='zombie').map(r=>r.split(',')[0]).sort();
assert.equal(wanted.length,333);
assert.equal(new Set(wanted).size,333);
const baseline=JSON.parse(await read('../../field/archive/catalogue.json')).keys;
const previous=baseline.filter(r=>r[3]==='zombie');
const originals=JSON.parse(await read(baseData+'data/costume-archives-p50-20261210.json'))
  .aliasesCoveredByOriginal.filter(r=>r.family==='zombie').map(r=>r.uid).sort();
assert.equal(originals.length,8);
assert.equal(previous.length,66);
assert.equal(new Set(previous.map(r=>r[1])).size,40);
const roster=[...new Set([...wanted,...originals,...previous.map(r=>r[1])])].sort();
assert.equal(roster.length,381);
// A later admission has its own OC pose. Keep the historical set and the
// new key independent so neither can silently count toward the other.
const addition={uid:'archive__xof_hospital_1984',id:'oc-zombie-atelier'};
assert.ok(!roster.includes(addition.uid));
const originalCore=previous.filter(r=>r[0]==='core').map(r=>r[1]);
const extraCore=previous.filter(r=>r[0]==='versus'&&r[1].startsWith('core__')&&!originalCore.includes(r[1])).map(r=>r[1]).sort();
assert.equal(extraCore.length,11);
const files=['src/cqc-zombie-pages.js','src/cqc-zombie-archive.js','src/cqc-sprite-renderer.js',
  'src/cqc-zombie-core-idles.js','src/cqc-zombie-core-pages.js',
  'src/cqc-xof-1984.js','src/cqc-complement-pages.js',
  'src/cqc-pass17-costumes.js','src/cqc-pass17-costumes.css','src/cqc-pass17-core-costumes.js','src/cqc-pass19-costumes.js',
  'src/cqc-pass19-native-wardrobe-ui.js','modules/unified-versus-v055.html','modules/core-v032.html'];
const hashes=Object.fromEntries(await Promise.all(files.map(async name=>[name,sha(await read(baseData+name))])));
const leads=['core__amanda_pw','core__ed_mgs4'];
const reserves=['core__campbell_mpo','core__jonathan_mgs4'];
const related=['core__meryl_mgs1','core__meryl_mgs4'];
const sessions={};
const list=process.argv.find(s=>s.startsWith('--mode='))?.split('=')[1];
if(list)assert.ok(['core','versus'].includes(list));
const reduced=process.argv.includes('--sample');
const capture=process.argv.includes('--capture');
if(list||reduced)assert.ok(!process.argv.includes('--write'),'Use both clients with full coverage before writing the receipt.');

// Observe actual drawing calls, including the source rectangle and the canvas
// transform at the draw. This observer never changes their arguments or result.
function observe(){
  const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
  const seen=new WeakMap();
  window.__undeadSeen=canvas=>seen.get(canvas)??[];
  proto.drawImage=function(image,...args){
    const value=draw.call(this,image,...args);
    // Core draws both actors to an intermediate scene before presenting it.
    // Transfer only this frame's observations, never a previous menu preview.
    if(image instanceof HTMLCanvasElement&&this.canvas.id==='game'&&args.length===4){
      seen.set(this.canvas,seen.get(image)??[]);
      seen.delete(image);
    }
    const url=image?.currentSrc||image?.src;
    if(typeof url==='string'&&(url.includes('/assets/zombie-archive/')||url.includes('/zombie/'))&&args.length===8){
      const path=url.slice(url.indexOf('/assets/')+1);
      const rect=args.slice(0,4);
      const stamp={file:path,rect,face:Math.sign(this.getTransform().a)};
      const history=seen.get(this.canvas)??[];
      history.push(stamp);
      if(history.length>14)history.shift();
      seen.set(this.canvas,history);
    }
    return value;
  };
}

function inspect({choice,wanted,known,baseline,aliases,mode,addition}){
  const {CQC_COSTUMES_PASS17:choices,CQC_ZOMBIE_ARCHIVE:archive,CQC_ZOMBIE_PAGES:pages}=window;
  const ui=CQC_NATIVE_WARDROBE_UI.createSource();
  const fighters=window.__CQC055Versus?.fighters||Object.keys(CQC.roster).map(k=>({uid:'core__'+k}));
  const ids=fighters.map(f=>f.uid).sort(),live=new Set(ids);
  const controls=new Map(ids.map(uid=>[uid,{
    menu:choices.optionsFor(uid).map(o=>o.id),
    wardrobe:ui.availableFor(uid).map(o=>o.id)
  }]));
  const additions=[];
  if(mode==='versus'){
    const {uid,id}=addition,c=controls.get(uid);
    const zombies=ui.availableFor(uid).filter(o=>o.family==='zombie');
    if(!c || c.menu.filter(key=>key===id).length!==1 || zombies.length!==1 ||
       zombies[0].id!==id || zombies[0].provenance.sourceUID!==uid ||
       !zombies[0].provenance.originalDesign || archive.optionFor(uid,choice))
      throw Error('Separate zombie option missing or duplicated '+uid);
    additions.push({uid,id:zombies[0].id});
  }
  const older=[];
  for(const [client,uid,id,family,menu,wardrobe] of baseline){
    if(mode!==client)continue;
    const c=controls.get(uid),actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor({uid},0,id);
    if(!c||!c.menu.includes(id)&&!c.wardrobe.includes(id)||actor.uid!==uid||actor.costume!==id)
      throw Error('Option lost '+mode+' '+uid+' '+id);
    if(family!=='zombie')continue;
    if(!!menu&&!c.menu.includes(id)||!!wardrobe&&!c.wardrobe.includes(id))throw Error('Control lost '+uid);
    older.push(uid);
  }
  const eligible=wanted.filter(uid=>live.has(uid));
  const menu=[],wardrobe=[];
  for(const [uid,c] of controls){
    if(c.menu.includes(choice))menu.push(uid);
    if(c.wardrobe.includes(choice))wardrobe.push(uid);
    if(c.menu.filter(v=>v===choice).length>1||c.wardrobe.filter(v=>v===choice).length>1)
      throw Error('Duplicate '+uid);
    if(aliases.includes(uid)||known.includes(uid)){
      if(archive.optionFor(uid,choice))throw Error('Original or existing outfit replaced '+uid);
    }
  }
  const approved=archive.uids.slice().sort(),table=pages.map(r=>r.uid).sort();
  return {ids,eligible,menu,wardrobe,additions,older:older.sort(),approved,table,coreOnly:[...archive.coreOnly].sort()};
}

// Drive the real wardrobe, launcher and renderer for each eligible UID.
// Views are painted on transparent canvases at the wardrobe's native size.
async function exercise({uids,choice}){
  const sprites=CQC_COMBAT_SPRITES,choices=CQC_COSTUMES_PASS17;
  const rows=[...CQC_ZOMBIE_PAGES,...(window.CQC_ZOMBIE_CORE_PAGES||[]),...(window.CQC_ZOMBIE_CORE_IDLES||[])];
  const ui=CQC_NATIVE_WARDROBE_UI.createSource(),pages=new Map(rows.map(v=>[v.uid,v]));
  const pool=window.__CQC055Versus?.fighters||Object.keys(CQC.roster).map(k=>({uid:'core__'+k}));
  const roster=new Map(pool.map(f=>[f.uid,f]));
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=480;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const box={x:0,y:0,width:384,height:480,padding:20};
  const results=[];
  for(const uid of uids){
    const check=(v,m)=>{if(!v)throw Error(uid+' '+m);};
    const row=pages.get(uid),source=roster.get(uid),before=source.costume;
    const option=CQC_ZOMBIE_ARCHIVE.optionFor(uid,choice);
    check(option?.family==='zombie'&&option.provenance.sourceUID===uid,'identity');
    const entry=sprites.getEntry(uid,{costume:choice});
    check(entry===option.sprite&&entry.uid===uid&&entry.facing===1&&entry.mirror===!row.left,'binding');
    const rect=[row.x,row.y,row.w,row.h];
    const frame=entry.actions.idle.frames[0];
    check(frame.file===row.file&&frame.rect.every((v,i)=>v===rect[i]),'archive rect');
    check([0,1].every(s=>choices.chosen(s,uid)==='original'),'default');
    const views=[];
    for(const slot of [0,1]){
      const face=slot?-1:1;
      const selection=await ui.select(slot,uid,choice,{getFighter:()=>source});
      check(selection.committed&&choices.chosen(slot,uid)===choice,'equip J'+(slot+1)+' '+JSON.stringify(selection));
      if(!slot)check(choices.chosen(1,uid)==='original','J2 followed J1');
      check(sprites.status(uid,{costume:choice,face,action:'idle'}).ready,'decode');
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(source,slot);
      check(actor.uid===uid&&actor.costume===choice&&source.costume===before,'fighter copy');
      ctx.clearRect(0,0,canvas.width,canvas.height);
      check(ui.drawPreview(ctx,actor,box,face,{time:0,actionTime:0}),'draw J'+(slot+1));
      const stamp=window.__undeadSeen(canvas).at(-1);
      const sourceFrame=slot&&row.left||row;
      const expected=[sourceFrame.x,sourceFrame.y,sourceFrame.w,sourceFrame.h];
      check(stamp&&stamp.file===sourceFrame.file&&stamp.rect.every((v,i)=>v===expected[i])&&stamp.face===(row.left?1:face),'canvas source or direction');
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1,area=0;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
        if(pixels[(y*canvas.width+x)*4+3]<64)continue;
        minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);area++;
      }
      check(area>50&&maxY>minY&&maxX>minX,'empty preview');
      views.push([minX,minY,maxX,maxY,area]);
    }
    const [a,b]=views;
    check(Math.abs(a[3]-b[3])<=2&&Math.abs(a[1]-b[1])<=2,'stature');
    check(choices.select(0,uid,'original')&&choices.chosen(0,uid)==='original'&&choices.chosen(1,uid)===choice,'restore J1');
    check(choices.select(1,uid,'original')&&choices.chosen(1,uid)==='original','restore J2');
    results.push([uid,...views]);
  }
  return results;
}

function pick(pair){
  if(window.__CQC055Versus)window.__CQC055Versus.select(...pair);
  else{
    document.querySelector('[data-player="'+pair[0].slice(6)+'"]').click();
    const opponent=document.getElementById('opponent');
    opponent.value=pair[1].slice(6);opponent.dispatchEvent(new Event('change'));
  }
}
function settings(pair){
  return pair.map((uid,slot)=>{
    const chosen=CQC_COSTUMES_PASS17.chosen(slot,uid);
    const control=document.getElementById('mobile-costume-p'+(slot+1)+'-pass17');
    return [uid,chosen,control.value];
  });
}
async function setPair(page,pair,choice){
  await page.evaluate(pick,pair);
  const expected=pair.map(uid=>[uid,choice,choice]);
  await page.waitForFunction(({pair,choice})=>pair.every((uid,i)=>
    CQC_COSTUMES_PASS17.chosen(i,uid)===choice&&document.getElementById('mobile-costume-p'+(i+1)+'-pass17').value===choice),{pair,choice});
  assert.deepEqual(await page.evaluate(settings,pair),expected);
}
async function boot(page,mode){
  const route=mode==='versus'?'unified-versus-v055.html?original=parallaxe':'core-v032.html';
  await page.goto(base+'modules/'+route,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
}
async function wardrobe(page,mode){
  if(mode==='versus')await page.locator('#filters [data-dossier="dossier-peace-walker"]').click();
  await setPair(page,leads,'original');
  const dialogs=[];
  for(const [slot,uid] of leads.entries()){
    await page.locator('button.cqc-wardrobe-button:visible').nth(slot).click();
    const modal=page.locator('dialog.cqc-wardrobe-dialog[open]');
    await modal.locator('[data-costume="'+choice+'"]').click();
    await page.waitForFunction(({uid,slot})=>{
      const c=document.querySelector('dialog[open] .cqc-wardrobe-preview');
      const row=CQC_ZOMBIE_PAGES.find(v=>v.uid===uid),view=c&&window.__undeadSeen(c).at(-1);
      return view?.file===row.file&&view.rect.join()===[row.x,row.y,row.w,row.h].join()&&view.face===(slot?-1:1);
    },{uid,slot});
    const stamp=await modal.locator('canvas').evaluate(canvas=>window.__undeadSeen(canvas).at(-1));
    dialogs.push({uid,slot,...stamp});
    await modal.getByRole('button',{name:'Équiper',exact:true}).click();
    await modal.waitFor({state:'detached'});
    await page.waitForFunction(({uid,slot,choice})=>CQC_COSTUMES_PASS17.chosen(slot,uid)===choice,{uid,slot,choice});
  }
  if(mode==='versus'){
    await page.waitForFunction(pair=>pair.every((uid,i)=>{
      const canvas=document.getElementById('p'+(i+1)+'Portrait');
      const view=window.__undeadSeen(canvas).at(-1),row=CQC_ZOMBIE_PAGES.find(v=>v.uid===uid);
      return canvas.dataset.artState==='ready'&&view?.file===row.file&&
        view.rect.join()===[row.x,row.y,row.w,row.h].join()&&view.face===(i?-1:1);
    }),leads);
  }
  if(capture&&mode==='core'){
    await page.locator('#roster-filter').selectOption('pw');
    await page.waitForFunction(uid=>{
      const card=document.querySelector('[data-player="'+uid.slice(6)+'"]');
      return !card.hidden&&window.__undeadSeen(card.querySelector('canvas')).length>0;
    },leads[0]);
    // Let neighbouring cards finish painting before recording the screen.
    await page.evaluate(async()=>{
      const cards=[...document.querySelectorAll('[data-player]:not([hidden])')];
      await Promise.all(cards.map(card=>{
        const uid='core__'+card.dataset.player;
        const costume=CQC_COSTUMES_PASS17.chosen(0,uid);
        return CQC_COMBAT_SPRITES.whenReady(uid,{costume,action:'idle',face:1});
      }));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
  }
  if(capture)await page.screenshot({path:here(mode+'-choice.jpg').pathname,quality:84});
  await setPair(page,reserves,'original');
  await setPair(page,leads,choice);
  await boot(page,mode);
  await setPair(page,leads,choice);
  // One side changes its mind; the other side must retain its choice.
  const input=page.locator('#mobile-costume-p1-pass17');
  for(const id of ['original',choice]){
    await input.evaluate((el,id)=>{
      el.value=id;el.dispatchEvent(new Event('change',{bubbles:true}));
    },id);
    assert.deepEqual(await page.evaluate(settings,leads),[[leads[0],id,id],[leads[1],choice,choice]]);
  }
  return dialogs;
}

async function battle(page,mode,pair=leads,shot=mode+'-fight'){
  if(mode==='versus'){
    await page.evaluate(({reserves,choice})=>{
      for(const [i,uid] of reserves.entries())if(!CQC_COSTUMES_PASS17.select(i,uid,choice))
        throw Error('Cannot equip reserve '+uid);
    },{reserves,choice});
    await page.locator('#matchSettingsButtonPass17').click();
    await page.locator('#mode').selectOption('local');
    await page.locator('.cqc-team-select summary').click();
    await page.locator('#teamEnabledP74').check();
    for(const [side,uid] of reserves.entries())await page.locator('#teamReserveP74_'+side).selectOption(uid);
    await page.locator('#matchSettingsPass17 [type=submit]').click();
    assert.deepEqual(await page.evaluate(()=>__CQC055Versus.getTeamSelection()),leads.map((uid,i)=>[uid,reserves[i]]));
    await page.locator('#launch').click();
    await page.locator('#stageConfirmPass17').click();
    await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight'||__CQC055Versus.getLoadingState()?.status==='failed');
    assert.equal(await page.evaluate(()=>__CQC055Versus.getState()?.phase),'fight');
  }else{
    await page.evaluate(()=>{CQC.start();});
    await page.waitForFunction(()=>CQC.playing&&CQC.match?.fighters?.length===2&&CQC.match.phase==='fight');
  }
  // Core replaces the stamps every frame. Snapshot the actors and the
  // validated draws together before another frame can change the receipt.
  const snapshot=await page.waitForFunction(pair=>{
    const stamps=window.__undeadSeen(document.getElementById('game'));
    const sources=[...CQC_ZOMBIE_PAGES,...(window.CQC_ZOMBIE_CORE_PAGES||[]),...(window.CQC_ZOMBIE_CORE_IDLES||[])];
    if(!pair.every((uid,i)=>{
      const pose=sources.find(r=>r.uid===uid);
      const row=i&&pose.left||pose;
      return stamps.some(s=>s.file===row.file&&s.rect.join()===[row.x,row.y,row.w,row.h].join()&&
        s.face===(i&&!pose.left?-1:1));
    }))return false;
    const vs=window.__CQC055Versus,state=vs?vs.getState():CQC.match;
    const actors=vs?[state.a,state.b]:state.fighters;
    const players=actors.map(p=>vs?[p.f.uid,p.f.costume,p.face]:['core__'+p.id,p.costume,p.facing]);
    const teams=state.teams?.map(t=>t.members.map(p=>[p.f.uid,p.f.costume]))??null;
    return {players,teams,drawn:[...new Map(stamps.map(s=>[s.file+'#'+s.rect,s])).values()]};
  },pair);
  const observed=await snapshot.jsonValue();
  await snapshot.dispose();
  assert.ok(observed.drawn.length>=pair.length);
  assert.deepEqual(observed.players,pair.map((uid,i)=>[uid,choice,i?-1:1]));
  if(mode==='versus')assert.deepEqual(observed.teams,leads.map((uid,i)=>[[uid,choice],[reserves[i],choice]]));
  if(capture)await page.screenshot({path:here(shot+'.jpg').pathname,quality:84});
  return observed;
}
async function secondCoreFight(page){
  await page.evaluate(()=>{CQC.menu();});
  await setPair(page,related,'original');
  for(const [slot,uid] of related.entries()){
    const select=page.locator('#mobile-costume-p'+(slot+1)+'-pass17');
    await select.selectOption(choice);
    await page.waitForFunction(({uid,slot,choice})=>CQC_COSTUMES_PASS17.chosen(slot,uid)===choice,{uid,slot,choice});
  }
  assert.deepEqual(await page.evaluate(settings,related),related.map(uid=>[uid,choice,choice]));
  return battle(page,'core',related,'core-related');
}

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-component-update','--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for(const mode of list?[list]:['versus','core']){
    const errors=[],failed=[];
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    page.setDefaultTimeout(25000);
    page.on('pageerror',err=>{errors.push(err.message);console.error(mode,err.message);});
    page.on('response',r=>{if(r.url().includes('/assets/zombie-archive/')&&!r.ok())failed.push([r.url(),r.status()]);});
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await page.addInitScript(observe);
    try{
      await boot(page,mode);
      const extra=mode==='core'?extraCore:[];
      const expected=[...wanted,...extra].sort();
      const inventory=await page.evaluate(inspect,{choice,wanted:expected,known:previous.filter(r=>r[0]===mode).map(r=>r[1]),baseline,aliases:originals,mode,addition});
      const {ids,eligible,menu,wardrobe:available,additions,older,approved,table,coreOnly}=inventory;
      console.log(mode,ids.length,'fighters',eligible.length,'archive',older.length,'previous');
      assert.deepEqual(table,wanted);
      assert.deepEqual(approved,expected);
      assert.deepEqual(coreOnly,extra);
      assert.deepEqual(menu,eligible);
      assert.deepEqual(available,eligible);
      assert.deepEqual(additions,mode==='versus'?[addition]:[]);
      if(mode==='versus')assert.deepEqual(ids,[...roster,addition.uid].sort());
      else assert.deepEqual(eligible,expected.filter(s=>s.startsWith('core__')));
      assert.deepEqual(older,previous.filter(r=>r[0]===mode).map(r=>r[1]).sort());
      const actorList=reduced?leads:eligible,views=[];
      for(let i=0;i<actorList.length;i+=24){
        views.push(...await page.evaluate(exercise,{uids:actorList.slice(i,i+24),choice}));
        if(views.length%96===0)console.log(mode,'drawn',views.length);
      }
      assert.equal(views.length,actorList.length);
      const dialogs=await wardrobe(page,mode);
      const {players,teams,drawn}=await battle(page,mode);
      const second=mode==='core'?await secondCoreFight(page):null;
      assert.deepEqual(errors,[]);
      assert.deepEqual(failed,[]);
      const edgeContact=views.filter(([,a,b])=>[a,b].some(r=>!r[0]||!r[1]||r[2]===383||r[3]===479)).map(r=>r[0]);
      assert.deepEqual(edgeContact,[]);
      sessions[mode]={roster:ids.length,ids,additions,coreOnly,priorChoices:baseline.filter(r=>r[0]===mode).length,older,
        views,edgeContact,dialogs,slotsRestored:true,combat:players.map(p=>p[0]),teams,drawn,second,errors,failed};
      console.log(mode,'OK',views.length*2,'previews',edgeContact.length,'edge contacts',players);
    }catch(error){
      const reason=await page.evaluate(()=>({
        ready:window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase,
        dialog:document.querySelector('dialog[open] .cqc-wardrobe-status')?.textContent,
        buttons:[...document.querySelectorAll('button.cqc-wardrobe-button')].map(b=>[b.hidden,b.offsetWidth]),
        phase:window.__CQC055Versus?.getState()?.phase||window.CQC?.match?.phase,
        loading:window.__CQC055Versus?.getLoadingState?.(),
        stamps:window.__undeadSeen?.(document.getElementById('game'))?.slice(-3)
      })).catch(()=>null);
      console.error(mode,reason,failed);
      throw error;
    }finally{await page.close();}
  }
  if(process.argv.includes('--write')){
    for(const [name,hash] of Object.entries(hashes))
      assert.equal(sha(await read(baseData+name)),hash,name+' changed during the checks');
    const report={browser:browser.version(),hashes,originals,sessions};
    const temp=here('report.'+process.pid+'.tmp');
    await writeFile(temp,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    await rename(temp,here('report.json'));
  }
}finally{await browser?.close();server.close();}
