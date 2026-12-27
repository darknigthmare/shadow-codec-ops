/* Inspect the same fighter, wardrobe and move timing as the embedded duel.
 * No selections, inputs or match state are written from the viewer. */
(()=>{
  'use strict';
  const dialog=document.getElementById('tenues'),frame=document.getElementById('fightFrame');
  const el=id=>document.getElementById('tenue-'+id);
  const title=el('title'),list=el('fighter'),look=el('look'),move=el('move'),search=el('search');
  const timeline=el('tick'),play=el('play'),notice=el('notice'),phase=el('phase');
  const portrait=el('head'),head=portrait.getContext('2d'),canvas=el('plan'),c=canvas.getContext('2d');
  const ids=['original','nextgen','cyborg','survive','metalgear','tuxedo','zombie','furry'];
  const sheet=new Image(),sea=new Image(),sites=new Image();
  const cutout=document.createElement('canvas');
  cutout.width=cutout.height=424;
  const labels={light:'Frappe rapide',heavy:'Frappe lourde',low:'Frappe basse',throw:'Prise',
    special:'Spécial',specialDown:'Spécial bas',specialForward:'Spécial avant',
    specialBack:'Spécial arrière',super:'Ultime',utility:'Soutien'};
  const normalize=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let runtime,roster=[],fighter,ready=false,face=1,request,raf=0,stamp=0,playing=false,progress=0;
  let rig=false;
  function enable(active){
    for(const id of ['enlarge','face','move','speed','prev','next','tick','play'])el(id).disabled=!active;
  }
  function stop(){
    cancelAnimationFrame(raf);playing=false;play.textContent='Lire';
  }
  function clear(){
    stop();request?.abort();ready=false;
    enable(false);el('retry').hidden=true;
    canvas.dataset.ready='false';portrait.dataset.ready='false';delete portrait.dataset.kind;
    c.clearRect(0,0,canvas.width,canvas.height);head.clearRect(0,0,424,424);
    phase.textContent='';notice.textContent='';
  }
  function pose(t){
    const slot=move.value,m=fighter.combat.moves[slot];
    const base={time:t/60,actionTime:t/60,face,entityKey:'codex-'+fighter.uid+'-'+face};
    if(!m)return {...base,action:'idle'};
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
    const box={x:0,y:0,width:840,height:780,padding:rig?64:95,selection:false};
    c.clearRect(0,0,840,780);
    const painted=rig?runtime.CQC_PASS18_MACHINES.drawFitted(c,fighter.uid,box,face,p):
      runtime.CQC_NATIVE_WARDROBE.known(fighter.uid,fighter.costume)?
        runtime.CQC_NATIVE_WARDROBE.drawPreview(c,fighter,box,face,p):
        runtime.CQC_COMBAT_SPRITES.drawFitted(c,fighter,box,face,p);
    if(!painted){failed();return;}
    timeline.value=t;
    const name={startup:'Préparation',active:'Action',recovery:'Reprise'}[p.attackPhase]||'Repos';
    phase.textContent=name+'  ·  '+(t+1)+' / '+(+timeline.max+1);
    timeline.setAttribute('aria-valuetext',phase.textContent);
    canvas.dataset.ready='true';canvas.dataset.pose=p.attackPhase||'idle';
  }
  function failed(){
    clear();notice.textContent='Illustration indisponible pour cette tenue.';
    el('retry').hidden=false;
  }
  // These are illustrated settings. The figure itself comes from the
  // selected costume, including the correct incarnation and equipment.
  function site(f,full){
    const ep=f.ep.toUpperCase();
    if(/survive|zombie/.test(f.costume)||ep.includes('SURVIVE'))return 8;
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
  let locationIndex;
  function compose(){
    if(!ready||!dialog.open)return;
    const i=fighter.uid==='oc__parallaxe'?ids.indexOf(fighter.costume):-1;
    head.clearRect(0,0,424,424);
    if(fighter.uid==='oc__parallaxe'&&fighter.costume==='ressac'&&sea.naturalWidth){
      head.drawImage(sea,0,0,424,424);portrait.dataset.kind='painting';
    }else if(i>=0&&sheet.naturalWidth){
      const w=sheet.naturalWidth/4,h=sheet.naturalHeight/2;
      head.drawImage(sheet,i%4*w+3,Math.floor(i/4)*h+3,w-6,h-6,0,0,424,424);
      portrait.dataset.kind='painting';
    }else{
      if(sites.naturalWidth){
        const w=sites.naturalWidth/4,h=sites.naturalHeight/3;
        head.drawImage(sites,(locationIndex%4)*w+2,Math.floor(locationIndex/4)*h+2,w-4,h-4,0,0,424,424);
      }
      const shade=head.createLinearGradient(0,0,0,424);
      shade.addColorStop(0,'#050e1744');shade.addColorStop(1,'#051017d9');
      head.fillStyle=shade;head.fillRect(0,0,424,424);
      head.save();head.shadowColor='#080c11df';head.shadowBlur=14;head.shadowOffsetY=6;
      head.drawImage(cutout,0,0);head.restore();
      portrait.dataset.kind=sites.naturalWidth?'scene':'uniform';
    }
    portrait.dataset.ready='true';
    portrait.setAttribute('aria-label',fighter.name+' · '+look.selectedOptions[0].textContent);
    if(el('print').open)detail();
  }
  function detail(){
    el('detail').getContext('2d').drawImage(portrait,0,0);
    el('caption').textContent=portrait.getAttribute('aria-label');
  }
  el('enlarge').onclick=()=>{
    stop();detail();el('print').showModal();
  };
  el('restore').onclick=()=>el('print').close();
  el('print').onclick=e=>{if(e.target===el('print'))el('print').close();};
  function drawPortrait(){
    const crop=cutout.getContext('2d');
    crop.clearRect(0,0,424,424);
    locationIndex=site(fighter,false);
    if(fighter.uid!=='oc__parallaxe'||(!sheet.naturalWidth&&fighter.costume!=='ressac')||
        (fighter.costume==='ressac'&&!sea.naturalWidth)){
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
    }
    compose();
  }
  function advance(now){
    if(!ready||!playing||!dialog.open)return;
    if(document.hidden){stop();return;}
    const before=Math.floor(progress);
    progress+=Math.min(100,now-stamp)*.06*Number(el('speed').value);
    stamp=now;
    const max=+timeline.max;
    // The contact drawing of a one-tick move must survive a slow display.
    const action=fighter.combat.moves[move.value];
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
  function technique(auto){
    stop();
    const m=fighter.combat.moves[move.value];
    el('role').textContent=[fighter.ep,look.selectedOptions[0]?.textContent].filter(Boolean).join(' · ');
    timeline.max=m?Math.max(0,m.startup+m.active+m.recovery-1):89;
    el('note').textContent=m?m.counterplay||fighter.role:'';
    if(ready){render(auto?0:m?.startup||0);if(auto&&!reduced.matches)start();}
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
    rig=costume==='original'&&parts.hasComposite(uid);
    const loading=setTimeout(()=>{if(!own.signal.aborted)notice.textContent='Ouverture du dossier…';},220);
    try{
      if(uid==='oc__parallaxe'&&costume==='ressac'){
        if(!sea.src)sea.src='../assets/ressac/portrait.webp';
      }else if(uid!=='oc__parallaxe'){
        if(!sites.src)sites.src='../assets/ressac/lieux.webp';
      }else if(!sheet.src)sheet.src='../assets/costumes-parallaxe-20261203/portraits.webp';
      const library=runtime.CQC_NATIVE_WARDROBE;
      if(rig){
        if(!await parts.whenReadyComposite(uid,{retry:true})||!parts.ready(uid,{face}))throw Error('Machine indisponible');
      }else if(library.known(uid,costume)){
        await library.ensure(uid,costume,{retry:true,signal:own.signal});
      }else if(!await runtime.CQC_COMBAT_SPRITES.whenReady(uid,{...fighter,retry:true}))throw Error();
      if(own.signal.aborted||!dialog.open)return;
      notice.textContent='';ready=true;enable(true);
      canvas.dataset.uid=uid;canvas.dataset.costume=costume;
      canvas.setAttribute('aria-label',fighter.name+' · '+look.selectedOptions[0].textContent);
      const slot=move.value;move.value='idle';render(0);
      if(ready)drawPortrait();
      move.value=slot;
      technique(false);
    }catch{if(!own.signal.aborted)failed();}
    finally{clearTimeout(loading);}
  }
  sheet.onload=sea.onload=sites.onload=compose;
  function show(){
    const f=roster.find(f=>f.uid===list.value);
    look.disabled=!f;list.disabled=!f;
    title.textContent=f?.name||'Aucun dossier';
    el('role').textContent=f?[f.ep,f.role].filter(Boolean).join(' · '):'';
    el('note').textContent='';
    look.replaceChildren();move.replaceChildren();
    if(!f){clear();notice.textContent='Essaie un autre nom ou épisode.';return;}
    for(const o of options(runtime,f.uid))look.add(new Option(o.label,o.id));
    move.add(new Option('Repos','idle'));
    for(const [slot,label] of Object.entries(labels)){
      const m=f.combat.moves[slot];if(m)move.add(new Option(label+' · '+m.name,slot));
    }
    load();
  }
  function filter(preferred){
    const q=normalize(search.value.trim());
    const rows=roster.filter(f=>!q||normalize([f.name,f.ep,f.role].join(' ')).includes(q));
    list.replaceChildren(...rows.map(f=>new Option(f.name+' · '+f.ep,f.uid)));
    if(rows.some(f=>f.uid===preferred))list.value=preferred;
    show();
  }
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
  list.onchange=show;look.onchange=load;el('retry').onclick=load;
  move.onchange=()=>technique(!reduced.matches);
  timeline.oninput=()=>{stop();render(+timeline.value);};
  el('prev').onclick=()=>{stop();render(Math.max(0,+timeline.value-1));};
  el('next').onclick=()=>{stop();render(Math.min(+timeline.max,+timeline.value+1));};
  el('face').onclick=()=>{face=-face;render(+timeline.value);};
  play.onclick=()=>playing?stop():start();
  reduced.addEventListener?.('change',()=>{if(reduced.matches)stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
