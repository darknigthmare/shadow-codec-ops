/* Inspect the same fighter, wardrobe and move timing as the embedded duel.
 * No selections, inputs or match state are written from the viewer. */
(()=>{
  'use strict';
  const dialog=document.getElementById('tenues'),frame=document.getElementById('fightFrame');
  const el=id=>document.getElementById('tenue-'+id);
  const title=el('title'),list=el('fighter'),look=el('look'),move=el('move'),search=el('search');
  const timeline=el('tick'),play=el('play'),notice=el('notice'),phase=el('phase');
  const walk=el('walk');
  const portrait=el('head'),head=portrait.getContext('2d'),canvas=el('plan'),c=canvas.getContext('2d');
  const art=window.CQC_CODEX_PORTRAITS,images=new Map();
  // Keep the last two sheets. Switching back to a neighbour costs no decode.
  function decode(file){
    const cached=images.get(file);
    if(cached){images.delete(file);images.set(file,cached);return cached;}
    const image=new Image();
    image.decoding='async';image.src='../'+file;
    const task=image.decode().then(()=>image,()=>{
      if(images.get(file)===task)images.delete(file);
      return null;
    });
    images.set(file,task);
    if(images.size>2)images.delete(images.keys().next().value);
    return task;
  }
  const cutout=document.createElement('canvas');
  cutout.width=cutout.height=424;
  const labels={light:'Frappe rapide',heavy:'Frappe lourde',low:'Frappe basse',throw:'Prise',
    special:'Spécial',specialDown:'Spécial bas',specialForward:'Spécial avant',
    specialBack:'Spécial arrière',super:'Ultime',utility:'Soutien'};
  const normalize=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function designation(f){
    const episode=f.ep.split(' / ')[0];
    return f.name.includes(episode)?f.name:f.name+' · '+episode;
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let runtime,roster=[],fighter,ready=false,face=1,request,raf=0,stamp=0,playing=false,progress=0;
  let rig=false,fullPortrait,camera;
  let gait,heldTick=null;
  // Only offer the cycle supplied by this outfit. A static walk tile
  // needs a calibrated pair of legs, including the correct source hash.
  function cycle(){
    if(rig)return;
    // load() has already decoded this costume. Reading the private entry
    // is enough to time the preview, without equipping it on either side.
    const sprites=runtime.CQC_COMBAT_SPRITES,entry=sprites.getPlayableEntry(fighter.uid,fighter);
    const clip=entry?.actions.walk;
    if(!clip?.frames.length)return;
    if(clip.frames.length===1){
      if(sprites.hasStride(fighter,clip.frames[0])&&sprites.strideEnabled())return {ticks:36,articulated:true};
    }else if(clip.loop&&clip.fps>0){
      return {ticks:Math.ceil(60*clip.frames.length/clip.fps),articulated:false};
    }
  }
  function setWalk(tick){
    heldTick=tick;
    walk.toggleAttribute('data-active',tick!==null);
    walk.textContent=tick===null?'Marche':'Retour au geste';
  }
  function enable(active){
    for(const id of ['enlarge','face','move','speed','prev','next','tick','play'])el(id).disabled=!active;
  }
  function stop(){
    cancelAnimationFrame(raf);playing=false;play.textContent='Lire';
  }
  function clear(){
    stop();request?.abort();ready=false;
    gait=null;setWalk(null);walk.hidden=true;
    enable(false);el('retry').hidden=true;
    canvas.dataset.ready='false';portrait.dataset.ready='false';delete portrait.dataset.kind;
    delete portrait.dataset.uid;delete portrait.dataset.costume;delete portrait.dataset.file;
    portrait.removeAttribute('aria-label');
    fullPortrait=null;
    c.clearRect(0,0,canvas.width,canvas.height);head.clearRect(0,0,424,424);
    phase.textContent='';notice.textContent='';
  }
  function pose(t){
    const slot=move.value,m=fighter.combat.moves[slot];
    const base={time:t/60,actionTime:t/60,face,entityKey:'codex-'+fighter.uid+'-'+face};
    if(heldTick!==null)return {...base,action:'walk',walk:true,stridePhase:t/gait.ticks};
    if(!m)return {...base,action:'idle'};
    // The scrubber can jump directly to a delayed round or run backwards.
    // Reconstruct that instant from the move, without starting a real attack.
    const boxes=runtime.CQC_PASS35_PW_BOX_ARTICULATION;
    if(boxes?.tankUIDs.includes(fighter.uid)){
      const attack={name:slot,t,def:m};
      base.versusAttack=attack;
      base.boxFireAge=boxes.fireAge({f:fighter,attack,life:1,hit:0});
    }
    const start=m.startup,hit=start+m.active;
    const k=t<start?0:t<hit?1:2;
    const attackPhase=['startup','active','recovery'][k];
    const offset=t-[0,start,hit][k],duration=[start,m.active,m.recovery][k];
    return {...base,versusMove:m,moveSlot:slot,moveKind:m.kind,moveTag:m.tag,
      attackPhase,animationActive:true,attackTime:t/60,attack:k===1,
      phaseProgress:offset/Math.max(1,duration),actionTime:offset/60};
  }
  function render(t){
    if(!ready)return;
    const p=pose(t);
    const box={x:0,y:0,width:840,height:780,padding:rig?64:95,selection:!!(p.walk&&gait.articulated)};
    c.clearRect(0,0,840,780);
    // Use one measured frame for the whole repertoire. The horizontal
    // offset follows the incoming side, including separately painted views.
    if(camera){
      const [k,x,y]=camera;
      c.save();
      c.setTransform(k,0,0,k,420*(1-k)+face*x,390*(1-k)+y);
    }
    let painted;
    try{
      painted=rig?runtime.CQC_PASS18_MACHINES.drawFitted(c,fighter.uid,box,face,p):
        runtime.CQC_NATIVE_WARDROBE.known(fighter.uid,fighter.costume)?
          runtime.CQC_NATIVE_WARDROBE.drawPreview(c,fighter,box,face,p):
          runtime.CQC_COMBAT_SPRITES.drawFitted(c,fighter,box,face,p);
    }finally{if(camera)c.restore();}
    if(!painted){failed();return;}
    timeline.value=t;
    const name=p.walk?'Marche':{startup:'Préparation',active:'Action',recovery:'Reprise'}[p.attackPhase]||'Repos';
    phase.textContent=name+'  ·  '+(t+1)+' / '+(+timeline.max+1);
    timeline.setAttribute('aria-valuetext',phase.textContent);
    canvas.dataset.ready='true';canvas.dataset.pose=p.walk?'walk':p.attackPhase||'idle';
  }
  function failed(){
    clear();notice.textContent='Gestes indisponibles pour cette tenue.';
    el('retry').hidden=false;
    // A dossier can have a local painting even when its combat atlas
    // lives on another host. Keep it legible during an outage.
    const item=art.lookup(fighter.uid,fighter.costume);
    if(!item)return;
    const retry=request=new AbortController();
    decode(item.file).then(image=>{
      if(image&&!retry.signal.aborted&&dialog.open)compose(item,image,true);
    });
  }
  // These are illustrated settings. The figure itself comes from the
  // selected costume, including the correct incarnation and equipment.
  function site(f,full){
    const ep=f.ep.toUpperCase();
    if(/survive|zombie/.test(f.costume)||ep.includes('SURVIVE'))return 8;
    if(/__(slider_mgr|hammerhead_mgr)$/.test(f.uid))return 12;
    if(/metalgear/.test(f.costume)||rig||full&&f.visual?.kind==='machine')return 10;
    if(/cyborg/.test(f.costume)||/MGR|REVENGEANCE/.test(ep))return 7;
    if(/AC!D|VR |TRAINING/.test(ep))return 9;
    if(/MGS1|TWIN SNAKES/.test(ep))return 0;
    if(/MGS3|DELTA|PORTABLE OPS|MPO/.test(ep))return 1;
    if(/TANKER|GROUND ZEROES|^GZ/.test(ep))return 3;
    if(/MGS2/.test(ep))return 2;
    if(/MGSV|TPP/.test(ep))return 4;
    if(/MGS4/.test(ep))return 5;
    if(/PEACE WALKER|^PW/.test(ep))return 6;
    return 11;
  }
  function compose(item,image,painted){
    head.clearRect(0,0,424,424);
    if(image){
      head.drawImage(image,...art.crop(item,image),0,0,424,424);
      portrait.dataset.file=item.file;
    }
    if(painted){
      fullPortrait={image,rect:art.crop(item,image)};
      portrait.dataset.kind='painting';
    }else{
      const shade=head.createLinearGradient(0,0,0,424);
      shade.addColorStop(0,'#050e1744');shade.addColorStop(1,'#051017d9');
      head.fillStyle=shade;head.fillRect(0,0,424,424);
      head.save();head.shadowColor='#080c11df';head.shadowBlur=14;head.shadowOffsetY=6;
      head.drawImage(cutout,0,0);head.restore();
      portrait.dataset.kind=image?'scene':'uniform';
    }
    portrait.dataset.uid=fighter.uid;portrait.dataset.costume=fighter.costume;
    portrait.dataset.ready='true';el('enlarge').disabled=false;
    portrait.setAttribute('aria-label',fighter.name+' · '+look.selectedOptions[0].textContent);
    if(el('print').open&&el('pages').hidden)detail();
  }
  function detail(full=fullPortrait,label=portrait.getAttribute('aria-label')){
    const canvas=el('detail');
    // Use the entire source resolution when enlarging a painted portrait.
    const size=full?Math.floor(full.rect[2]):portrait.width;
    canvas.width=canvas.height=size;
    const c=canvas.getContext('2d');
    if(full)c.drawImage(full.image,...full.rect,0,0,size,size);
    else c.drawImage(portrait,0,0);
    el('print').style.setProperty('--portrait-size',(size+2)+'px');
    el('caption').textContent=label;
  }
  el('enlarge').onclick=()=>{
    stop();el('pages').hidden=true;detail();el('print').showModal();
  };
  el('restore').onclick=()=>el('print').close();
  el('print').onclick=e=>{if(e.target===el('print'))el('print').close();};
  function frameIdle(){
    const crop=cutout.getContext('2d');
    crop.clearRect(0,0,424,424);
    let locationIndex=site(fighter,false);
    // Frame the head and shoulders from the actual outfit at rest. Keep
    // the whole silhouette for machines, vehicles and low-profile units.
    const pixels=c.getImageData(0,0,840,780).data;
    let top=780,bottom=0,left=840,right=0;
    for(let y=0;y<780;y+=3)for(let x=0;x<840;x+=3){
      if(pixels[(840*y+x)*4+3]<80)continue;
      top=Math.min(y,top);bottom=Math.max(y,bottom);
      left=Math.min(x,left);right=Math.max(x,right);
    }
    const h=bottom-top,w=right-left;
    if(h>0&&w>0){
      const full=rig||w>h*.87||fighter.visual?.kind==='machine'||/metal.?gear/.test(fighter.costume);
      const size=full?Math.max(h,w)*1.12:h*.56;
      let center=(left+right)/2;
      if(!full){
        let mass=0,total=0;
        for(let y=top;y<top+h*.2;y+=3)for(let x=left;x<=right;x+=3){
          if(pixels[(840*y+x)*4+3]>=80){mass+=x;total++;}
        }
        if(total)center=mass/total;
      }
      locationIndex=site(fighter,full);
      crop.drawImage(canvas,center-size/2,full?(top+bottom-size)/2:top-size*.08,size,size,0,0,424,424);
    }
    return art.location(locationIndex);
  }
  async function finishPortrait(signal,item,painting,backdrop){
    const image=await painting;
    if(signal.aborted||!ready||!dialog.open)return;
    if(image){compose(item,image,true);return;}
    // Airborne dossiers share a plate with their landing pad. If that
    // request failed, use the hangar without fetching the broken sheet twice.
    if(item?.file===backdrop.file)backdrop=art.location(10);
    const scene=await decode(backdrop.file);
    if(!signal.aborted&&ready&&dialog.open)compose(backdrop,scene,false);
  }
  function advance(now){
    if(!ready||!playing||!dialog.open)return;
    if(document.hidden){stop();return;}
    const before=Math.floor(progress);
    progress+=Math.min(100,now-stamp)*.06*Number(el('speed').value);
    stamp=now;
    const max=+timeline.max;
    // The contact drawing of a one-tick move must survive a slow display.
    const action=heldTick===null&&fighter.combat.moves[move.value];
    if(action&&before<action.startup&&progress>=action.startup+action.active)progress=action.startup;
    if(progress>=max+1){progress=0;}
    const tick=Math.floor(progress);
    if(before!==tick)render(tick);
    if(playing)raf=requestAnimationFrame(advance);
  }
  function start(){
    if(!ready)return;
    progress=Number(timeline.value);playing=true;play.textContent='Pause';
    stamp=performance.now();raf=requestAnimationFrame(advance);
  }
  function technique(auto,tick){
    stop();setWalk(null);
    const m=fighter.combat.moves[move.value];
    el('role').textContent=[fighter.ep,look.selectedOptions[0]?.textContent].filter(Boolean).join(' · ');
    timeline.max=m?Math.max(0,m.startup+m.active+m.recovery-1):89;
    el('note').textContent=m?m.counterplay||fighter.role:'';
    if(ready){render(tick??(auto?0:m?.startup||0));if(auto&&!reduced.matches)start();}
  }
  function options(r,uid){
    const all=[{id:'original',label:'Original'},...r.CQC_COSTUMES_PASS17.optionsFor(uid),...r.CQC_NATIVE_WARDROBE.availableFor(uid)];
    return [...new Map(all.map(a=>[a.id,a])).values()];
  }
  async function load(){
    clear();
    const original=roster.find(f=>f.uid===list.value);
    if(!original||!look.value)return;
    const own=request=new AbortController();
    fighter={...original,costume:look.value};
    const {uid,costume}=fighter,parts=runtime.CQC_PASS18_MACHINES;
    camera=window.CQC_CODEX_CADRAGES?.[uid+':'+costume];
    rig=costume==='original'&&parts.hasComposite(uid);
    const loading=setTimeout(()=>{if(!own.signal.aborted)notice.textContent='Ouverture du dossier…';},220);
    try{
      const painting=art.lookup(uid,costume);
      const decoded=painting&&decode(painting.file);
      const library=runtime.CQC_NATIVE_WARDROBE;
      if(rig){
        if(!await parts.whenReadyComposite(uid,{retry:true})||!parts.ready(uid,{face}))throw Error('Machine indisponible');
      }else if(library.known(uid,costume)){
        await library.ensure(uid,costume,{retry:true,signal:own.signal});
      }else if(!await runtime.CQC_COMBAT_SPRITES.whenReady(uid,{...fighter,retry:true}))throw Error();
      if(own.signal.aborted||!dialog.open)return;
      notice.textContent='';ready=true;enable(true);
      gait=cycle();walk.hidden=!gait;
      canvas.dataset.uid=uid;canvas.dataset.costume=costume;
      canvas.setAttribute('aria-label',fighter.name+' · '+look.selectedOptions[0].textContent);
      const slot=move.value;move.value='idle';render(0);
      if(ready){
        el('enlarge').disabled=true;
        // A failed painting must still show this costume at rest, even if the
        // player has since changed the technique, facing or playback speed.
        finishPortrait(own.signal,painting,decoded,frameIdle());
      }
      move.value=slot;
      technique(false);
    }catch{if(!own.signal.aborted)failed();}
    finally{clearTimeout(loading);}
  }
  function show(preferredLook){
    const f=roster.find(f=>f.uid===list.value);
    look.disabled=!f;list.disabled=!f;
    title.textContent=f?.name||'Aucun dossier';
    el('role').textContent=f?[f.ep,f.role].filter(Boolean).join(' · '):'';
    el('note').textContent='';
    look.replaceChildren();move.replaceChildren();
    if(!f){clear();notice.textContent='Essaie un autre nom ou épisode.';return;}
    for(const o of options(runtime,f.uid))look.add(new Option(o.label,o.id));
    if(typeof preferredLook==='string')look.value=preferredLook;
    move.add(new Option('Repos','idle'));
    for(const [slot,label] of Object.entries(labels)){
      const m=f.combat.moves[slot];if(m)move.add(new Option(label+' · '+m.name,slot));
    }
    load();
  }
  function filter(preferred,preferredLook){
    const q=normalize(search.value.trim());
    const rows=roster.filter(f=>!q||normalize([f.name,f.ep,f.role].join(' ')).includes(q));
    list.replaceChildren(...rows.map(f=>new Option(designation(f),f.uid)));
    if(rows.some(f=>f.uid===preferred))list.value=preferred;
    show(preferredLook);
  }
  // Page through paintings without touching the duel, loading the fighters
  // or changing the dossier until an explicit "Voir les gestes".
  const gallery=el('gallery'),wall=el('wall'),series=el('series'),query=el('query'),print=el('print');
  const pageSize=8;
  let catalog,entries=[],page=0,index=0,batch=0,zoom=0,delay;
  function collect(){
    const rows=[];
    for(const f of roster)for(const o of options(runtime,f.uid)){
      const item=art.lookup(f.uid,o.id);
      if(!item)continue;
      const title=designation(f);
      const group=o.id==='original'?'original':o.id.includes('metalgear')?'metal':o.id.includes('nextgen')?'next':'other';
      const aliases=group==='next'?' nouvelle génération next gen':'';
      rows.push({uid:f.uid,id:o.id,item,group,title,label:o.label,match:normalize(title+' '+o.label+aliases)});
    }
    return rows;
  }
  async function inspect(i){
    const row=entries[i];
    if(!row)return;
    const token=++zoom;
    index=i;
    const label=row.title+' · '+row.label;
    el('pages').hidden=false;
    el('prior').disabled=i===0;el('after').disabled=i===entries.length-1;
    const canvas=el('detail');
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    el('caption').textContent=label;
    if(!print.open)print.showModal();
    const image=await decode(row.item.file);
    if(token!==zoom||!print.open)return;
    if(image)detail({image,rect:art.crop(row.item,image)},label);
    else el('caption').textContent=label+' · Image indisponible';
  }
  function display(next,focus=-1){
    const token=++batch;
    clearTimeout(delay);
    page=Math.max(0,Math.min(next,Math.ceil(entries.length/pageSize)-1));
    const start=page*pageSize,end=Math.min(entries.length,start+pageSize);
    const jobs=[];
    wall.replaceChildren();
    for(let i=start;i<end;i++){
      const row=entries[i],button=document.createElement('button');
      button.type='button';
      button.dataset.uid=row.uid;button.dataset.costume=row.id;
      button.onclick=()=>inspect(i);
      const canvas=document.createElement('canvas'),name=document.createElement('b'),label=document.createElement('span');
      canvas.width=canvas.height=360;
      canvas.setAttribute('aria-hidden','true');
      name.textContent=row.title;label.textContent=row.label;
      button.title=row.title+' · '+row.label;
      button.append(canvas,name,label);wall.append(button);
      jobs.push({button,canvas,item:row.item});
    }
    el('back').disabled=page===0;el('more').disabled=end===entries.length;
    el('position').textContent=entries.length?(start+1)+' – '+end+' / '+entries.length:'Aucun portrait';
    if(focus>=start&&focus<end)wall.children[focus-start].focus();
    else gallery.scrollTop=0;
    // At most two decodes per page at once, even when each entry comes
    // from a separate atlas. Drop work on detached pages and crop locally.
    async function worker(){
      while(jobs.length&&batch===token&&gallery.open){
        const {button,canvas,item}=jobs.shift(),image=await decode(item.file);
        if(batch!==token||!gallery.open)return;
        if(!image){button.dataset.ready='false';continue;}
        canvas.getContext('2d').drawImage(image,...art.crop(item,image),0,0,360,360);
        button.dataset.ready='true';
      }
    }
    worker();worker();
  }
  function refine(center=false){
    const terms=normalize(query.value.trim()).split(/\s+/);
    entries=catalog.filter(r=>(series.value==='all'||series.value===r.group)&&terms.every(t=>r.match.includes(t)));
    const current=center?entries.findIndex(r=>r.uid===list.value&&r.id===look.value):0;
    display(Math.floor(current/pageSize));
  }
  el('browse').onclick=()=>{
    stop();
    catalog??=collect();
    query.value='';series.value='all';gallery.showModal();refine(true);el('return').focus();
  };
  el('return').onclick=()=>gallery.close();
  el('back').onclick=()=>display(page-1);el('more').onclick=()=>display(page+1);
  series.onchange=()=>refine();
  query.oninput=()=>{clearTimeout(delay);delay=setTimeout(()=>refine(),120);};
  el('prior').onclick=()=>inspect(index-1);el('after').onclick=()=>inspect(index+1);
  el('follow').onclick=()=>{
    const row=entries[index];
    print.close();gallery.close();
    search.value='';filter(row.uid,row.id);look.focus();
  };
  function arrow(e){
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return 0;
    return e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  }
  gallery.onkeydown=e=>{
    const d=arrow(e);
    if(!d||e.target===query||e.target===series)return;
    e.preventDefault();display(page+d);
  };
  print.onkeydown=e=>{
    const d=arrow(e);
    if(d&&!el('pages').hidden){e.preventDefault();inspect(index+d);}
  };
  print.onclose=()=>{
    zoom++;
    if(el('pages').hidden)return;
    el('pages').hidden=true;
    if(!gallery.open)return;
    const target=Math.floor(index/pageSize);
    if(page!==target)display(target,index);
    else wall.children[index%pageSize]?.focus();
  };
  gallery.onclose=()=>{batch++;clearTimeout(delay);wall.replaceChildren();};
  async function connect(){
    const registration=frame.contentWindow?.CQC_PASS21_NATIVE_MACHINE_REGISTRATION;
    if(registration?.ready)await registration.ready.catch(()=>{});
    if(frame.contentWindow?.__CQC055Versus){
      el('open').disabled=false;
      el('open').textContent='Tenues et gestes';
    }else el('open').textContent='Dossiers indisponibles';
  }
  el('open').disabled=true;
  el('open').textContent='Accès aux tenues…';
  frame.addEventListener('load',connect);
  if(frame.contentWindow?.__CQC055Versus)connect();
  function open(){
    runtime=frame.contentWindow;
    const game=runtime.__CQC055Versus;
    if(!game)return;
    roster=game.fighters;
    search.value='';face=1;
    const selected=window.__CQC053Roster.getPicks();
    const actor=selected.at(-1)||window.__CQC053Roster.fighters.find(f=>f.name===document.querySelector('#roster b')?.textContent)?.uid;
    dialog.showModal();filter(actor);dialog.scrollTop=0;el('close').focus();
  }
  el('open').onclick=open;
  el('close').onclick=()=>dialog.close();
  dialog.addEventListener('close',clear);
  search.oninput=()=>filter(list.value);
  list.onchange=()=>show();look.onchange=load;el('retry').onclick=load;
  move.onchange=()=>technique(!reduced.matches);
  walk.onclick=()=>{
    if(!ready||!gait)return;
    if(heldTick!==null){technique(false,heldTick);return;}
    stop();setWalk(+timeline.value);
    timeline.max=gait.ticks-1;
    el('note').textContent='Un cycle sur place. Avance image par image pour examiner les appuis.';
    render(0);
    if(!reduced.matches)start();
  };
  timeline.oninput=()=>{stop();render(+timeline.value);};
  el('prev').onclick=()=>{stop();render(Math.max(0,+timeline.value-1));};
  el('next').onclick=()=>{stop();render(Math.min(+timeline.max,+timeline.value+1));};
  el('face').onclick=()=>{face=-face;render(+timeline.value);};
  play.onclick=()=>playing?stop():start();
  reduced.addEventListener?.('change',()=>{
    if(!ready)return;
    if(reduced.matches)stop();
    const next=cycle();
    if(!next&&heldTick!==null)technique(false,heldTick);
    gait=next;walk.hidden=!gait;
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
