/** Reproduce from the repository root with Node and Playwright's Chromium.
 * --write stores a receipt only after every check finishes successfully. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,server } from '../../2026-12-12/scale/archive/local-browser.mjs';

const read=async file=>readFile(new URL(file,import.meta.url));
const register=JSON.parse(await read('registre.json'));
const generations=JSON.parse(await read('generations.json'));
const eligible=[...register.filter(r=>r.tenue),...generations.flatMap(r=>
  [r.child,r.elder].filter(q=>q.design).map(q=>({uid:r.uid,...q.design})))];
const animated=eligible.filter(r=>r.gestes);
const launchPages=JSON.parse(await read('tirs.json'));
const launches=launchPages.flatMap(p=>p.acteurs);
const orders=launches.flatMap(a=>a.commandes);
const arcade=JSON.parse(await read('gestes-arcade.json'));
const store=process.argv.includes('--write');
const digest=async file=>createHash('sha256').update(await read(file)).digest('hex');
const sources=['detail-lancers.json','accompagnements.json','accessoires.json','gestes-arcade.json','tirs.json','reprises.json','registre.json','planches.json','generations.json','planches-generations.json',
  ...['modules/costume-ages.html','modules/unified-versus-v055.html','modules/core-v032.html',
      'src/cqc-ages-appuis.js','src/cqc-ages-coups.js','src/cqc-ages-etude.js','src/cqc-cadence-marche.js',
      'src/cqc-envol.js','src/cqc-retombees.js','src/cqc-transfert.js','src/cqc-gestes.js',
      'src/cqc-ages.js','src/cqc-ages-generations.js','src/cqc-ages-memoire.js','src/cqc-ages-pages.js','src/cqc-ages-references.js','src/cqc-ages.css',
      'src/cqc-ages-commandes.js','src/cqc-ages-mains.js','src/cqc-ages-depart.js','src/cqc-ages-lancer.js','src/cqc-ages-suivi.js','src/cqc-ages-vol.js',
      'src/cqc-pass18-vfx-bridge.js','src/cqc-ages-objets.js','src/cqc-ages-accessoires.js','src/cqc-ages-core.js','src/cqc-pass17-core-costumes.js','src/cqc-ages-tirs.js','src/cqc-projectile-flight.js','src/cqc-cadence.js',
      'src/cqc-zombie-archive.js','src/cqc-pass17-costumes.js','src/cqc-sprite-renderer.js',
      'src/cqc-pass19-versus-spatial.js','src/cqc-pass19-world-scale.js'].map(f=>'../../../../public/cqc/'+f)];
async function checksums(){
  const stamps={};
  for(const file of sources)stamps[file.split('/').pop()]=await digest(file);
  return stamps;
}
const hashes=await checksums();

async function gallery() {
  const $=s=>document.querySelector(s),art=$('#art');
  const data=[...CQC_AGES.rows,...CQC_GENERATIONS.rows];
  const controls=[...document.querySelectorAll('#list button')];
  const actors=new Set(controls.map(b=>b.dataset.uid));
  let total=0,comparisons=0,poses=0,pilots=0,links=0,drawings=0,arcadeDrawings=0,onFoot=0,transitions=0,pairs=0,both=0;
  async function until(uid,pose,id) {
    const start=performance.now();
    while(art.dataset.uid!==uid||art.dataset.pose!==pose||art.dataset.costume!==id) {
      if(!$('#retry').hidden||performance.now()-start>12000)
        throw Error('Chargement '+uid+' '+pose+' '+$('#feedback').textContent);
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    const alpha=art.getContext('2d').getImageData(0,0,art.width,art.height).data;
    let visible=0;
    for(let i=3;i<alpha.length;i+=40)if(alpha[i]>=64)visible++;
    if(visible<24)throw Error(uid+' '+pose+' dessin vide');
  }
  async function paired(uid,id,target){
    const pair=$('#pair'),art=$('#pair-art'),stamp=performance.now();
    $('#side-by-side').click();
    while(!pair.open||art.dataset.first!==id||art.dataset.uid!==uid||
        !art.dataset.second||art.dataset.pose!=='attack'){
      if(!$('#pair-retry').hidden||performance.now()-stamp>12000)
        throw Error('Comparaison '+uid+' '+id+' '+$('#pair-error').textContent);
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    const right=art.dataset.second,choices=[...$('#partner').options].map(o=>o.value);
    const valid=data.filter(d=>d.uid===uid&&d.id!==id).map(d=>d.id);
    if(!choices.includes('original')||valid.length+1!==choices.length||!valid.every(v=>choices.includes(v))||
      !choices.includes(right)||target&&right!==target)
      throw Error('Tenue de comparaison '+uid+' '+id+' '+right);
    const alpha=art.getContext('2d').getImageData(0,0,art.width,art.height).data;
    const painted=[0,0];
    for(let i=3;i<alpha.length;i+=40)if(alpha[i]>=64)painted[Number(Math.floor(i/4)%art.width>=art.width/2)]++;
    if(Math.min(...painted)<24)throw Error('Comparaison vide '+uid+' '+id);
    const closed=new Promise(resolve=>pair.addEventListener('close',resolve,{once:true}));
    $('#leave-pair').click();
    await closed;
    if(target)both++;
    pairs++;
  }
  for(const uid of actors){
    const button=[...document.querySelectorAll('#list button')].find(b=>b.dataset.uid===uid);
    if(!button)throw Error('Absent '+uid);
    button.click();
    const menu=$('#related'),other=CQC_GENERATION_REFERENCES.known[uid]?.ids||[];
    if(menu.hidden!==!other.length||JSON.stringify([...menu.options].slice(1).map(o=>o.value))!==JSON.stringify(other))
      throw Error('Liens '+uid);
    links+=other.length;
    const entries=data.filter(row=>row.uid===uid);
    if($('#ages').hidden!==(entries.length<2))throw Error('Choix '+uid);
    let previous=false;
    for(const row of entries){
      const id=row.id;
      const choice=$('#ages [data-costume="'+id+'"]');
      if(!choice)throw Error('Option '+uid+' '+id);
      if(choice.getAttribute('aria-pressed')!=='true')choice.click();
      if(previous){
        await until(uid,'attack',id);
        const link=new URL(location.href).searchParams;
        if(link.get('geste')!=='attack'||link.get('pose')!=='4'||link.get('tenue')!==id)throw Error('Changement de tenue '+uid);
        transitions++;
        $('#motion').value='idle';$('#motion').dispatchEvent(new Event('change'));
      }
      await until(uid,'idle',id);total++;
      if(total%50===0)console.log('Tenues contrôlées',total,'/',data.length);
      if(!button.isConnected||button.getAttribute('aria-current')!=='true')throw Error('Répertoire '+uid);
      const url=new URL($('#trial').href);
      if(url.searchParams.get('essai')!==uid||url.searchParams.get('tenue')!==id||$('#trial').hidden===!!row.sheet)
        throw Error('Essai '+uid+' '+id);
      const dojo=new URL($('#dojo').href);
      if($('#dojo').hidden===!!(row.sheet&&uid.startsWith('core__'))||
          dojo.searchParams.get('essai')!==uid||dojo.searchParams.get('tenue')!==id||dojo.searchParams.get('mode')!=='training')
        throw Error('Entraînement '+uid+' '+id);
      $('#compare').click();await until(uid,'original',id);comparisons++;
      if(!$('#trial').hidden||!$('#dojo').hidden||!$('#studio').hidden)throw Error('Comparaison '+uid);
      $('#compare').click();await until(uid,'idle',id);
      if(!row.sheet)continue;
      for(const [i,name] of ['shoot','launch'].entries()){
        const match=(CQC_AGE_SHOTS[uid]||[]).filter(s=>s.id===id)[i];
        const option=$('#motion [value='+name+']');
        if(!option||option.disabled===!!match||option.hidden===!!match)throw Error('Liste des gestes '+uid+' '+id);
        if(!match)continue;
        if(!match.label||!option.textContent.startsWith(match.label))throw Error('Intitulé '+uid+' '+name);
        $('#motion').value=name;$('#motion').dispatchEvent(new Event('change'));
        $('#frames').children[2].click();await until(uid,name,id);drawings++;
        const help=$('#state').textContent;
        const arcade=(CQC_AGE_CORE[uid]?.commands||[]).filter(m=>m.from&&match.slots[m.from]===m.tag);
        if(!help.startsWith('Versus · ')||arcade.some(m=>!m.input||!help.includes(m.input)))throw Error('Touches '+uid+' '+id+' '+name);
      }
      const extras=(CQC_AGE_CORE[uid]?.extra||[]).filter(s=>s.id===id);
      const group=$('#arcade');
      if(group.disabled===!!extras.length||group.hidden===!!extras.length||group.children.length!==extras.length)
        throw Error('Gestes en arcade '+uid+' '+id);
      for(const [i,item] of extras.entries()){
        const name='arcade'+i;
        if(group.children[i].textContent!==item.label)throw Error('Libellé '+name);
        $('#motion').value=name;$('#motion').dispatchEvent(new Event('change'));
        $('#frames').children[2].click();await until(uid,name,id);arcadeDrawings++;
        if(!$('#state').textContent.includes(item.input))throw Error('Commande '+uid+' '+item.input);
      }
      if(row.pilot?.sheet){
        for(const [motion,index,tag] of [['walk',2,'stride'],['attack',3,'attack'],['hit',2,'ko']]){
          $('#motion').value='pilot-'+motion;$('#motion').dispatchEvent(new Event('change'));
          $('#frames').children[index].click();await until(uid,'pilot-'+tag,id);onFoot++;
        }
      }
      if(row.pilot){
        $('#motion').value='pilot';$('#motion').dispatchEvent(new Event('change'));
        await until(uid,'pilot',id);pilots++;
      }
      $('#motion').value='attack';$('#motion').dispatchEvent(new Event('change'));
      $('#frames').children[3].click();await until(uid,'attack',id);poses++;previous=true;
      await paired(uid,id,id==='oc-child'&&entries.some(s=>s.id==='oc-elder')?'oc-elder':null);
    }
  }
  if(actors.size!==controls.length||actors.size!==new Set(data.map(row=>row.uid)).size||total!==data.length)
    throw Error('Catalogue');
  async function visit(uid,target,age){
    document.querySelector('#list [data-uid="'+uid+'"]').click();
    const menu=$('#related');
    if(menu.hidden)throw Error('Autre fiche absente '+uid);
    menu.value=target;
    menu.dispatchEvent(new Event('change'));
    const record=data.find(r=>r.uid===target);
    await until(target,'original',record.id);
    const link=new URL(location.href);
    if(!$('#trial').hidden||link.searchParams.get('uid')!==target||link.searchParams.get('origine')!=='1'||
       $('#ages').hidden||$('#ages [aria-pressed=true]')||!$('#kind').textContent.includes(age))
      throw Error('Origine '+target);
    const x=$('#ages [data-costume="'+record.id+'"]');
    x.click();
    await until(target,'idle',record.id);
    if(new URL(location.href).searchParams.has('origine')||new URL($('#trial').href).searchParams.get('essai')!==target)
      throw Error('Retour à la tenue '+target);
  }
  await visit('core__liquid','archive__eli','Enfance');
  await visit('core__mantis','archive__tretij','Enfance');
  await visit('core__meryl_mgs1','core__meryl_mgs4','Fiche d’origine');
  await visit('core__snake_mgs2','core__old_snake','Âge avancé');
  return {total,comparisons,poses,pilots,links,drawings,arcadeDrawings,onFoot,visits:4,transitions,pairs,both};
}

function install() {
  const game=window.__CQC055Versus;
  const pool=game?.fighters || Object.keys(CQC.roster).map(k=>({uid:'core__'+k}));
  const roster=new Map(pool.map(f=>[f.uid,f]));
  const rows=new Map([...CQC_AGES.rows,...CQC_GENERATIONS.rows]
    .filter(r=>r.sheet&&roster.has(r.uid)).map(r=>[r.uid+':'+r.id,r]));
  const ui=CQC_NATIVE_WARDROBE_UI.createSource(), wardrobe=CQC_COSTUMES_PASS17, sprites=CQC_COMBAT_SPRITES;
  const field=document.getElementById('game'), seen=new WeakMap();
  const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage;
  proto.drawImage=function(image,...args) {
    const painted=draw.call(this,image,...args);
    if(image instanceof HTMLCanvasElement && this.canvas===field && args.length===4) {
      seen.set(field,seen.get(image)||[]); seen.delete(image);
    }
    const url=image.currentSrc||image.src;
    if(args.length!==8 || !url?.includes('/assets/ages/')) return painted;
    const file=url.slice(url.indexOf('/assets/')+1);
    const t=this.getTransform(), [x,y,w,h,dx,dy,dw,dh]=args;
    const p=t.transformPoint({x:dx,y:dy}), q=t.transformPoint({x:dx+dw,y:dy+dh});
    const bounds=[Math.min(p.x,q.x),Math.min(p.y,q.y),Math.max(p.x,q.x),Math.max(p.y,q.y)].map(Math.round);
    const list=seen.get(this.canvas)||[];
    list.push({file,rect:[x,y,w,h].join(),face:Math.sign(t.a),bounds});
    seen.set(this.canvas,list.slice(-18));
    return painted;
  };
  function stamp(canvas,row,face,k) {
    const correction=row.revisions?.[k];
    const cell=k==='idle'?row:(correction||row.sheet.cells[k]);
    const file=k==='idle'?row.file:(correction?.file||row.sheet.file);
    const shot=seen.get(canvas)?.find(s=>s.file===file&&s.face===face&&s.rect===[cell.x,cell.y,cell.w,cell.h].join());
    if(!shot)throw Error([row.uid,canvas.id,face,k,file,JSON.stringify(seen.get(canvas))].join(' '));
    return shot.bounds;
  }
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=384;canvas.height=348;canvas.id='essai';
  const box={x:0,y:0,width:canvas.width,height:canvas.height,padding:12};
  function clear(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    seen.delete(canvas);
  }
  function extent(){
    let l=canvas.width,t=canvas.height,r=-1,b=-1,count=0;
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    for(let i=3;i<pixels.length;i+=4) if(pixels[i]>=64) {
      const x=(i>>2)%canvas.width,y=Math.floor((i>>2)/canvas.width);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);count++;
    }
    return [l,t,r,b,count];
  }
  async function check(key) {
    const row=rows.get(key),{uid,id}=row,source=roster.get(uid), before=source.costume;
    function expect(ok,what){if(!ok)throw Error(uid+' · '+what);}
    const entry=sprites.getPlayableEntry(uid,{...source,costume:id});
    expect(entry?.uid===uid&&entry.mirror&&entry.facing===1&&entry.heightCm===row.heightCm,'admission');
    expect(ui.availableFor(uid).filter(o=>o.id===id).length===1,'vestiaire');
    expect(wardrobe.optionsFor(uid).filter(o=>o.id===id).length===1,'choix');
    const moveSlot=Object.keys(entry.actionMap).find(k=>entry.actionMap[k]==='attack'&&source.combat?.moves?.[k]?.kind==='melee')
      ||Object.keys(entry.actionMap).find(k=>entry.actionMap[k]==='attack');
    expect(moveSlot,'contact');
    const attack={moveSlot,animationActive:true,moveKind:'melee',attack:true};
    const poses={
      idle:{},walk:{walk:true,actionTime:.02},passing:{walk:true,actionTime:.12},stride:{walk:true,actionTime:.22},
      passingBack:{walk:true,actionTime:.32},jump:{jump:true},guard:{guard:true},crouch:{crouch:true},
      windup:{...attack,attackPhase:'startup',phaseProgress:.7},attack:{...attack,attackPhase:'active',phaseProgress:0},
      follow:{...attack,attackPhase:'recovery',phaseProgress:.2},hit:{hit:true},ko:{ko:true}
    };
    let releases=0,toys=0;
    function checkToy(draw,key) {
      clear();ctx.save();
      const ok=draw();
      ctx.restore();
      const bounds=extent();
      expect(ok&&bounds[4]>18&&bounds[1]>0&&bounds[3]<canvas.height-1,'accessoire '+key+' '+bounds);
      toys++;
    }

    const views=[],counts=[],state=!game&&CQC_PASS17_CORE_COSTUMES.applyActors({
      options:{costumes:[id,id]},fighters:[0,1].map(slot=>({id:uid.slice(6),slot,facing:slot?-1:1,animKey:'idle'}))
    });
    for(const slot of [0,1]) {
      const face=slot?-1:1;
      const selection=await ui.select(slot,uid,id,{getFighter:()=>source});
      expect(selection.committed&&wardrobe.chosen(slot,uid)===id,'équipement');
      if(!slot)expect(wardrobe.chosen(1,uid)==='original','indépendance');
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(source,slot);
      expect(actor.uid===uid&&actor.costume===id&&source.costume===before,'identité');
      if(game)expect(CQC_PASS19_WORLD_SCALE.simulationRatio(actor)===CQC_PASS19_WORLD_SCALE.simulationRatio(source),'collisions');
      clear();
      expect(ui.drawPreview(ctx,actor,box,face,{time:0,actionTime:0}),'aperçu');
      stamp(canvas,row,face,'idle');
      const v=extent();
      expect(v[4]>100&&v[0]>0&&v[1]>0&&v[2]<canvas.width-1&&v[3]<canvas.height-1,'cadrage '+v);
      views.push(v);
      if(game) {
        const portrait=document.getElementById(slot?'p2Portrait':'p1Portrait');
        seen.delete(portrait);game.drawPortrait(portrait,actor);stamp(portrait,row,face,'idle');
      }else{
        clear();ctx.save();ctx.translate(box.width/2,box.height);
        expect(state.fighters[slot].costume===id&&CQC_PASS17_CORE_COSTUMES.drawActor(ctx,state.fighters[slot],0,state),'Core');
        ctx.restore();stamp(canvas,row,face,'idle');
      }
      const heights=[];
      for(const [name,pose] of Object.entries(poses)) {
        clear();
        expect(sprites.draw(ctx,actor,192,310,face,.65,{time:0,...pose}),'pose '+name);
        const bounds=stamp(canvas,row,face,name);
        expect(bounds[2]>bounds[0]&&bounds[3]>bounds[1]&&bounds[0]<canvas.width&&bounds[3]>0,'visibilité '+name);
        heights.push(bounds[3]-bounds[1]);
      }
      if(game){
        const records=(CQC_AGE_SHOTS[uid]||[]).filter(s=>s.id===id);
        for(const m of Object.values(actor.combat.moves).filter(m=>m.kind==='projectile')){
          const key=m.slot,shot=records.find(s=>s.slots[key]===m.tag);
          expect(shot,'geste absent '+key);
          const motion={};
          clear();
          const launch={attack:true,animationActive:true,attackPhase:'active',phaseProgress:0,
            attackTime:m.startup/60,moveSlot:key,moveKind:m.kind,moveTag:m.tag,versusMove:m,
            time:0,actionTime:0,face,nativeSpriteMotion:motion};
          expect(sprites.draw(ctx,actor,192,310,face,.65,launch),'rendu '+key);
          stamp(canvas,shot,face,'idle');
          const point=CQC_PROJECTILE_FLIGHT.rack(actor,m,face);
          expect(point&&motion.drawnRelease&&motion.barrel,'repère '+key);
          const z=.65*CQC_PASS19_WORLD_SCALE.height(actor).ratio;
          const {x,y,angle}=motion.barrel;
          expect(Math.max(Math.abs(x-192-point.dx*z),Math.abs(y-310-point.dy*z),
            Math.abs(angle-shot.tip[2]))<=1e-4,'alignement '+key);
          if(id==='oc-child'){
            const q={x:192,y:160,def:m,owner:slot,age:8,reflections:0,vx:12*face,vy:-2,life:8};
            checkToy(()=>{
              ctx.translate(q.x,q.y);
              return CQC_AGE_PROPS.versus(ctx,q,{slot,f:actor},1,{reducedMotion:!!slot});
            },key);
          }
          releases++;
        }
      }else{
        const f=state.fighters[slot], def=CQC.roster[f.id];
        const {getMove,deckFor}=CQC.testing;
        const alternate=f.id==='raiden_mgs2'?['socom']:f.id==='snake_mg2'?['zgSpray']:[];
        for(const name of [...alternate,def.special,def.secondary,def.backSpecial,def.forwardSpecial,'super']){
          if(!name)continue;
          for(const cardKey of name==='acPlay'?new Set(deckFor(f.id)):[null]){
            const actor={...f,attack:{name,cardKey,t:0},health:100,vigilance:100};
            const move=getMove(actor,name);
            if(!move.projectile)continue;
            actor.attack.t=move.startup;
            const key=[name,cardKey,move.projectile.kind].join('/');
            const cue=CQC_AGE_CORE[uid]?.commands.find(c=>c.move===name&&c.card===cardKey&&c.kind===move.projectile.kind);
            expect(cue,'commande arcade '+key);
            const drawing=cue.from ? CQC_AGE_SHOTS[uid].find(s=>s.id===id&&s.slots[cue.from]===cue.tag)
              : CQC_AGE_CORE[uid].extra.find(s=>s.id===id&&s.kind===cue.kind);
            expect(drawing,'dessin arcade '+key);
            clear();ctx.save();ctx.translate(box.width/2,box.height);
            expect(CQC_PASS17_CORE_COSTUMES.drawActor(ctx,actor,0,state,{getMove}),'arcade '+key);
            ctx.restore();stamp(canvas,drawing,face,'idle');
            if(id==='oc-child'){
              const p={move:name,m:move,x:192,y:160,vx:11*face,vy:1,owner:slot,kind:move.projectile.kind,
                size:move.projectile.size,age:6};
              checkToy(()=>{
                // Core uses a floor origin and an upward Y axis.
                ctx.translate(0,310);
                return CQC_AGE_PROPS.core(ctx,p,actor,{reducedMotion:!!slot});
              },key);
            }
            releases++;
          }
        }
      }
      counts.push(heights);
    }
    const [a,b]=views;
    expect(Math.abs(a[1]-b[1])<=2&&Math.abs(a[3]-b[3])<=2,'hauteur recto/verso');
    for(const slot of [0,1])expect(wardrobe.select(slot,uid,'original')&&wardrobe.chosen(slot,uid)==='original','restauration');
    return {uid,id,views,counts,releases,toys};
  }
  async function match(keys) {
    const pair=keys.map(k=>rows.get(k)),uids=pair.map(r=>r.uid);
    for(const [slot,r] of pair.entries()) if(!wardrobe.select(slot,r.uid,r.id))throw Error(r.uid+' équipement de match');
    let timer;
    try {
      const stop=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(uids+' chargement')),35000);});
      if(!await Promise.race([game.start(...uids,0,'local'),stop]))throw Error(uids+' lancement');
    } finally {clearTimeout(timer);}
    const state=game.getState();
    seen.delete(field);game.draw();
    const actors=[];
    for(const [slot,p] of [state.a,state.b].entries()) {
      const row=pair[slot];
      if(p.f.uid!==row.uid||p.f.costume!==row.id||p.face!==(slot?-1:1))throw Error(row.uid+' acteur en match');
      const cue=state.phase==='intro'&&window.CQC_RITUELS_MATCH.stageCue(state,p);
      const pose=cue&&CQC_RITUELS_MATCH.pose(p.f,p.face,cue.type,cue.age);
      const action=pose?sprites.actionName(pose,sprites.getEntry(row.uid,{costume:row.id})):'idle';
      const bounds=stamp(field,row,p.face,action),[x,y,x1,y1]=bounds;
      if(!(x1>x&&y1>y&&x1>0&&y1>0&&x<field.width&&y<field.height))throw Error(row.uid+' hors champ');
      actors.push({uid:p.f.uid,id:row.id,action,bounds});
    }
    return actors;
  }
  window.ageQA={check,match};
  return [...rows.keys()];
}

async function actors(core) {
  const page=await openPage();
  if(core)await page.addInitScript(()=>{window.__CQC_TEST__=true;});
  const url=core?'core-v032.html':'unified-versus-v055.html?original=parallaxe';
  await page.goto(root+url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const keys=await page.evaluate(install);
  const scope=animated.filter(row=>!core||row.uid.startsWith('core__')).map(row=>row.uid+':'+row.tenue);
  assert.deepEqual([...keys].sort(),scope.sort());
  const attempts=[],duels=[];
  for(const uid of keys){
    attempts.push(await page.evaluate(k=>ageQA.check(k),uid));
    if(attempts.length%50===0)console.log(core?'Arcade':'Versus',attempts.length,'/',keys.length);
  }
  if(!core) {
    for(let i=0;i<keys.length;i+=2){
      duels.push(await page.evaluate(pair=>ageQA.match(pair),[keys[i],keys[(i+1)%keys.length]]));
      if(duels.length%50===0)console.log('Duels',duels.length,'/',Math.ceil(keys.length/2));
    }
  }
  await page.close();
  assert.equal(attempts.length,scope.length);
  assert.ok(attempts.every(r=>r.counts.length===2&&r.counts.every(heights=>heights.length===13)));
  if(!core)assert.equal(new Set(duels.flat().map(a=>a.uid+':'+a.id)).size,animated.length);
  console.log(url,attempts.length,'combattants',duels.length,'lancements');
  return {attempts,duels};
}

async function fitted() {
  const page=await openPage();
  await page.goto(root+'costume-archives-v074.html',{waitUntil:'domcontentloaded'});
  await page.locator('#open-ages').click();
  await page.waitForURL(/costume-ages/);
  await page.waitForFunction(()=>document.getElementById('art')?.dataset?.uid);
  await page.evaluate(()=>localStorage.setItem('cqc-v056-costumes',
    JSON.stringify({schema:'cqc.slot-costumes/1',slots:[{'roster50__sunny_mgs4':'original'},{}]})));
  await page.locator('#trial').click();
  await page.waitForURL(/essai=roster50/);
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const screens=[];
  for(const [width,height] of [[1366,768],[390,844]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>document.querySelector('.fighter-card.p1')?.dataset.uid==='roster50__sunny_mgs4'
      &&document.querySelector('#costume-p1-pass17')?.value==='oc-adult');
    const values=await page.evaluate(()=>{
      const uid='roster50__sunny_mgs4';
      return [CQC_COSTUMES_PASS17.chosen(0,uid),CQC_NATIVE_WARDROBE_LAUNCH.fighterFor({uid},0).costume,
        CQC_COSTUMES_PASS17.chosen(1,uid),JSON.parse(localStorage.getItem('cqc-v056-costumes')).slots[0][uid]];
    });
    assert.deepEqual(values,['oc-adult','oc-adult','original','original']);
    screens.push([width,height,...values]);
  }
  await page.close();
  return screens;
}

async function dojoTrial(){
  const page=await openPage();
  const uid='core__snake_acid2';
  await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    const painted=new WeakMap();
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      const value=draw.call(this,image,...args);
      if(this.canvas.closest?.('[data-player]'))painted.set(this.canvas,image.src||'canvas');
      return value;
    };
    window.rosterPaints=()=>{
      const buttons=[...document.querySelectorAll('#roster [data-player]')];
      return buttons.map(b=>painted.get(b.querySelector('canvas'))||'');
    };
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'costume-ages.html?uid='+uid+'&tenue=oc-child',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#art')?.dataset.costume==='oc-child');
  await page.selectOption('#motion','arcade0');
  await page.evaluate(uid=>localStorage.setItem('cqc-v056-costumes',
    JSON.stringify({schema:'cqc.slot-costumes/1',slots:[{[uid]:'oc-elder'},{}]})),uid);
  await page.locator('#dojo').click();
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.waitForFunction(()=>window.rosterPaints().length===Object.keys(CQC.roster).length&&
    window.rosterPaints().every(Boolean));
  const data=await page.evaluate(uid=>{
    const f=CQC.match.fighters[0];
    const grid=document.getElementById('roster'),box=grid.getBoundingClientRect();
    const card=grid.querySelector('[aria-pressed=true]'),actor=card.getBoundingClientRect();
    if(card.dataset.player!==f.id||actor.bottom>Math.min(innerHeight,box.bottom)+1||
       actor.top<Math.max(0,box.top)-1)throw Error('Fiche d’essai hors champ');
    if(!rosterPaints()[[...grid.querySelectorAll('[data-player]')].indexOf(card)].includes('/assets/ages/'))
      throw Error('Portrait de la tenue d’essai absent');
    return [document.querySelector('[data-mode][aria-pressed=true]')?.dataset.mode,
      f.id,f.costume,document.querySelector('#mobile-costume-p1-pass17')?.value,
      JSON.parse(localStorage.getItem('cqc-v056-costumes')).slots[0][uid]];
  },uid);
  assert.deepEqual(data,['training','snake_acid2','oc-child','oc-child','oc-elder']);
  await page.close();
  return data;
}

async function poseLinks(){
  const p=await openPage();
  await p.emulateMedia({reducedMotion:'reduce'});
  const load=(uid,tenue,geste,pose)=>p.goto(root+'costume-ages.html?uid='+uid+'&tenue='+tenue+'&geste='+geste+'&pose='+pose,{waitUntil:'domcontentloaded'});
  const step=(uid,id,pose)=>p.waitForFunction(([uid,id,pose])=>{
    const d=document.getElementById('art')?.dataset;
    return d?.uid===uid&&d?.costume===id&&d?.pose===pose;
  },[uid,id,pose],{timeout:17000});
  const meryl='core__meryl_mgs1',snake='core__snake_acid2',zad='archive__zadornov',pilot='core__khamsin';
  const swap=id=>p.click('#ages [data-costume='+id+']');
  try{
    await load(meryl,'oc-child','attack',4);
    await step(meryl,'oc-child','attack');
    assert.equal(await p.getAttribute('#play','aria-pressed'),'false');
    await swap('oc-elder');
    await step(meryl,'oc-elder','attack');
    await p.click('#compare');
    await step(meryl,'oc-elder','original');
    await p.reload({waitUntil:'domcontentloaded'});
    await step(meryl,'oc-elder','original');
    await p.click('#compare');
    await step(meryl,'oc-elder','attack');
    await p.selectOption('#category','oc-elder');
    await step(meryl,'oc-elder','idle');
    await p.selectOption('#motion','walk');
    await p.locator('#frames button').nth(1).click();
    await step(meryl,'oc-elder','passing');
    await swap('oc-child');
    await step(meryl,'oc-child','passing');
    await load(zad,'oc-elder','launch',3);
    await step(zad,'oc-elder','launch');
    await swap('oc-young');
    await step(zad,'oc-young','shoot');
    await p.setViewportSize({width:390,height:844});
    await load(snake,'oc-child','arcade0',3);
    await step(snake,'oc-child','arcade0');
    await swap('oc-elder');
    await step(snake,'oc-elder','arcade0');
    assert.match(await p.textContent('#state'),/MK22/);
    await load(pilot,'oc-child','pilot',1);
    await step(pilot,'oc-child','pilot');
    await p.click('#play');
    await step(pilot,'oc-child','pilot-walk');
    await p.click('#play');
    assert.equal(await p.inputValue('#motion'),'pilot-walk');
    await load(pilot,'oc-child','pilot-jump',3);
    await step(pilot,'oc-child','pilot-jump');
    await p.locator('#ages button:not([aria-pressed=true])').first().click();
    assert.equal(await p.inputValue('#motion'),'idle');
    await load(meryl,'oc-child','__proto__',-9);
    await step(meryl,'oc-child','idle');
    assert.ok(!new URL(p.url()).searchParams.has('geste'));
    await load(meryl,'oc-child','attack',4);
    await step(meryl,'oc-child','attack');
    await p.click('#side-by-side');
    const paired=(id,key)=>p.waitForFunction(([id,key])=>{
      const d=document.getElementById('pair-art')?.dataset;
      return d?.second===id&&d?.pose===key;
    },[id,key],{timeout:17000});
    await paired('oc-elder','attack');
    await p.keyboard.press('ArrowLeft');
    await paired('oc-elder','windup');
    await p.click('#pair-next');await paired('oc-elder','attack');
    await p.selectOption('#partner','original');
    await paired('original','attack');
    await p.reload({waitUntil:'domcontentloaded'});
    await paired('original','attack');
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!location.href.includes('duo='));
    await p.setViewportSize({width:390,height:844});
    await p.goto(root+'costume-ages.html?uid='+snake+'&tenue=oc-child&duo=oc-elder&geste=arcade0&pose=3',
      {waitUntil:'domcontentloaded'});
    await paired('oc-elder','arcade0');
    await p.selectOption('#partner','oc-young');
    await paired('oc-young','arcade0');
    assert.match(await p.textContent('#pair-view'),/Étoile/);
    await p.selectOption('#pair-motion','walk');
    await paired('oc-young','walk');
    await p.click('#pair-next');await paired('oc-young','passing');
    for(const [width,height] of [[320,602],[740,375],[1366,768]]){
      await p.setViewportSize({width,height});
      assert.ok(await p.evaluate(()=>{
        const d=document.getElementById('pair');
        return d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1;
      }));
    }
    await p.click('#leave-pair');await step(snake,'oc-child','passing');
    await p.evaluate(()=>localStorage.setItem('cqc-v048-bindings',JSON.stringify({p1:{special:'KeyV',super:'Space'},p2:{}})));
    await load(snake,'oc-child','shoot',3);
    await step(snake,'oc-child','shoot');
    assert.match(await p.textContent('#state'),/^Versus · V\n/);
    await load(snake,'oc-child','launch',3);
    await step(snake,'oc-child','launch');
    assert.match(await p.textContent('#state'),/^Versus · Bas \+ V ou Espace\n/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }finally{await p.close();}
}

async function openPage(){
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(139000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,route=>route.abort());
  return page;
}

const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const root='http://127.0.0.1:'+server.address().port+'/modules/';
try {
  const page=await openPage();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(root+'costume-ages.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('art')?.dataset?.uid);
  page.on('console',m=>{if(m.text().startsWith('Tenues contrôlées '))console.log(m.text());});
  const galleryChecks=await page.evaluate(gallery);
  await page.close();
  console.log('Galerie',galleryChecks);
  assert.deepEqual(galleryChecks,{total:eligible.length,comparisons:eligible.length,poses:animated.length,pilots:animated.filter(r=>r.pilote).length,links:500,drawings:launches.length,arcadeDrawings:arcade.planches.flatMap(p=>p.acteurs).length,onFoot:6,visits:4,transitions:eligible.length-new Set(eligible.map(a=>a.uid)).size,pairs:animated.length,both:241});
  await poseLinks();
  const trial=await fitted(),dojo=await dojoTrial();
  const versus=await actors(false),core=await actors(true);
  assert.deepEqual(errors,[]);
  assert.deepEqual(await checksums(),hashes,'Les sources ont changé pendant le contrôle');
  const launchesRendered=versus.attempts.reduce((n,r)=>n+r.releases,0);
  assert.equal(launchesRendered,2*orders.length);
  const arcadeRendered=core.attempts.reduce((n,r)=>n+r.releases,0);
  assert.equal(arcadeRendered,2*arcade.commandes.length);
  const props=JSON.parse(await read('accessoires.json'));
  const flying=[versus,core].map(d=>d.attempts.reduce((n,r)=>n+r.toys,0));
  assert.deepEqual(flying,[2*props.versus,2*props.arcade]);
  const results={browser:browser.version(),hashes,errors,galleryChecks,trial,dojo,
    versus:versus.attempts.length,core:core.attempts.length,duels:versus.duels.length,
    launchesRendered,arcadeRendered,flying,rendered:(versus.attempts.length+core.attempts.length)*26+launchesRendered+arcadeRendered};
  console.log('Contrôle terminé',results.rendered,'poses dessinées');
  if(store){
    const lines=['{',...Object.entries(results).map(([k,v])=>'  '+JSON.stringify(k)+': '+JSON.stringify(v)+',')];
    for(const [section,entries] of [['versusSamples',versus.attempts],['coreSamples',core.attempts],['matches',versus.duels]]){
      lines.push('  "'+section+'": [',entries.map(v=>'    '+JSON.stringify(v)).join(',\n'),section==='matches'?'  ]':'  ],');
    }
    const body=[...lines,'}',''].join('\n');
    assert.equal(JSON.parse(body).matches.length,results.duels);
    await writeFile(new URL('controle.json',import.meta.url),body);
  }
} finally {
  await browser.close();server.closeAllConnections();server.close();
}
