/* CQC · Le répertoire et le duel partagent le même moteur de rendu.
 * Le lecteur peut parcourir la séquence sans modifier le résultat du match. */
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const query=new URLSearchParams(location.search);
  const original=query.get('uid')==='oc__parallaxe';
  const store='cqc-v046-finishers',options='cqc-v046-finisher-settings';
  const labels=window.CQC_LEGENDE_FIN;
  const frame=el('projector');
  const film=el('previewCanvas');
  const pad=x=>String(x).padStart(2,'0');
  const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
  const valid=(value,values,fallback)=>values.includes(value)?value:fallback;
  function read(key){
    try{const value=JSON.parse(localStorage.getItem(key));return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}
  }
  function save(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));return true;}
    catch{el('notice').textContent='La sauvegarde locale est indisponible.';return false;}
  }
  function tag(parent,type,text,cls){
    const node=document.createElement(type);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    parent.append(node);
    return node;
  }
  const settings=read(options);
  settings.window=valid(settings.window,[180,300,480],300);
  settings.mode=valid(settings.mode,['off','stylized','cinematic'],'stylized');
  settings.captions=settings.captions!==false;
  let progress=read(store);
  const completed=id=>!!progress.done?.[id];
  const noFlash=!!read('cqc-pass17-match-settings').noFlash;
  const portrait=window.CQC_CODEX_PORTRAITS;
  const sheets=new Map(),queue=new Set();
  let workers=0;
  function sheet(file){
    const old=sheets.get(file);
    if(old){sheets.delete(file);sheets.set(file,old);return old;}
    const source=new Image();
    source.decoding='async';source.src='../'+file;
    const pending=source.decode().then(()=>source,()=>{
      if(sheets.get(file)===pending)sheets.delete(file);
      return null;
    });
    sheets.set(file,pending);
    if(sheets.size>3)sheets.delete(sheets.keys().next().value);
    return pending;
  }
  async function paint(canvas){
    const uid=canvas.dataset.uid;
    const item=portrait.lookup(uid,'original');
    if(!item){canvas.dataset.ready='absent';return;}
    const image=await sheet(item.file);
    if(!canvas.isConnected||canvas.dataset.uid!==uid)return;
    if(!image){canvas.dataset.ready='error';return;}
    canvas.width=canvas.height=156;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,...portrait.crop(item,image),0,0,canvas.width,canvas.height);
    canvas.dataset.ready='true';
  }
  async function next(){
    if(workers>=2)return;
    workers++;
    try{
      while(queue.size){
        const canvas=queue.values().next().value;
        queue.delete(canvas);
        if(canvas.isConnected&&canvas.dataset.ready!=='true')await paint(canvas);
      }
    }finally{workers--;}
  }
  const visible=new IntersectionObserver(rows=>{
    for(const {isIntersecting,target} of rows){
      if(isIntersecting&&target.isConnected&&target.dataset.ready!=='true')queue.add(target);
      else queue.delete(target);
    }
    next();next();
  },{root:el('fighterList'),rootMargin:'135px 0px'});
  let runtime,engine,data,profiles,selected,slot=0,side=0,panel='catalogue';
  let reel=null,request=0,pending=null;
  let tick=0,lastPaint=-1,playing=true,slow=false,animation=0,lastTime=0;
  let audio=null,lastScene=null;
  const buttons=new Map();
  const scene=()=>selected.finishers[slot];
  const command=i=>engine.command(side,i);
  function shut(){
    audio?.silence();lastScene=null;
  }
  function stop(){
    if(animation)cancelAnimationFrame(animation);
    animation=lastTime=0;
    shut();
  }
  function wake(){
    if(animation||panel!=='catalogue'||!reel||document.hidden)return;
    animation=requestAnimationFrame(loop);
  }
  function broadcast(value){
    el('sound').setAttribute('aria-pressed',String(value));
    el('speaker').setAttribute('d',value?'M15 9q3 3 0 6M18 5q7 7 0 14':'M16 9l6 6m-6 0 6-6');
  }
  function toggleSound(event){
    if(audio){audio.close();audio=null;broadcast(false);return;}
    const source=runtime.CQC_BRUITAGES.preview(event);
    if(!source?.ready()){
      source?.close();
      el('sound').title='Bruitages coupés dans les réglages du jeu';
      el('sound').setAttribute('aria-label',el('sound').title);
      el('sound').setAttribute('disabled','');
      return;
    }
    audio=source;lastScene=null;broadcast(true);el('sound').title='Bruitages';
    tick=0;setPlaying(true);
  }
  function show(t){
    const fin=scene(),n=Math.floor(t);
    const total=fin.duration;
    el('position').value=n;
    el('time').textContent=pad(n+1)+' / '+total;
    if(lastPaint===n||!reel||panel!=='catalogue')return;
    const label=reel.draw(film,slot,n,side,settings.mode==='cinematic',noFlash);
    el('phase').textContent=labels.phase(label);
    el('phase').hidden=!settings.captions||!label;
    if(audio&&playing){
      if(!audio.ready()){audio.close();audio=null;broadcast(false);}
      else{
        if(!lastScene||lastScene.frame>n||lastScene.fin!==fin||lastScene.winner!==side)
          lastScene={fin,winner:side,duration:total,frame:n};
        lastScene.frame=n;
        audio.finisher(lastScene);
      }
    }
    lastPaint=n;
  }
  function loop(now){
    animation=0;
    if(document.hidden||panel!=='catalogue'||!reel)return;
    const dt=lastTime?Math.min(80,Math.max(0,now-lastTime)):0;
    lastTime=now;
    const total=scene().duration;
    const speed=(slow?.25:1)/(settings.mode==='cinematic'?1.18:1);
    // Keep the last drawing exposed before looping. Each fresh cycle has
    // its own identity in the sound graph, including after a long frame.
    if(playing)tick=(tick+dt*.06*speed)%total;
    show(tick);
    if(playing)wake();
  }
  function setPlaying(enabled){
    stop();
    playing=enabled;
    el('playPause').setAttribute('aria-label',enabled?'Pause':'Lecture');
    el('playIcon').setAttribute('d',enabled?'M8 5v14M16 5v14':'M6 4l13 8L6 20Z');
    lastPaint=-1;
    show(tick);
    if(enabled)wake();
  }
  function seek(n){
    tick=Math.max(0,Math.min(scene().duration-1,Math.trunc(n)));
    setPlaying(false);
  }
  function wait(message,retry=false){
    el('feedback').textContent=message;
    el('retry').hidden=!retry;
    el('phase').hidden=true;
    film.dataset.ready='false';
  }
  async function load(retry=false){
    const token=++request;
    stop();reel=null;lastPaint=-1;
    const rival=el('partner').value;
    wait('Préparation du duel…');
    el('site').textContent='';
    clearTimeout(pending);
    pending=setTimeout(()=>{
      if(request===token&&!reel)wait('Le chargement prend plus de temps que prévu.',true);
    },18000);
    try{
      const result=await engine.load(selected.uid,rival,retry);
      if(token!==request)return;
      if(!result)throw Error('Chargement interrompu');
      reel=result;
      el('partner').options[0].textContent='Auto · '+data.profiles[reel.opponent].fighterName;
      el('site').textContent=reel.stage;
      film.dataset.fighter=selected.uid;
      film.dataset.rival=reel.opponent;
      lastPaint=-1;
      show(tick);
      film.dataset.ready='true';
      if(playing)wake();
    }catch(error){
      if(token!==request)return;
      reel=null;
      console.warn('Lecture du duel',error);
      wait('Cette démonstration est indisponible.',true);
    }finally{if(token===request)clearTimeout(pending);}
  }
  function scope(){
    const search=fold(el('search').value);
    const ep=el('episode').value,fam=el('family').value,tone=el('tone').value;
    let count=0;
    for(const p of profiles){
      const on=(!ep||p.episode===ep)&&(!fam||p.family===fam)&&(!tone||p.tone===tone)&&
        (!search||fold(p.fighterName+' '+p.episode).includes(search));
      buttons.get(p.uid).hidden=!on;
      if(on)count++;
    }
    el('noMatches').hidden=count!==0;
    el('fighterList').scrollTop=0;
  }
  function clear(){
    for(const key of ['search','episode','family','tone'])el(key).value='';
    scope();
  }
  function fill(){
    const list=el('fighterList');
    const insert=(values,key,format)=>[...new Set(values)].sort((a,b)=>format(a).localeCompare(format(b),'fr'))
      .forEach(x=>el(key).add(new Option(format(x),x)));
    insert(profiles.map(p=>p.episode),'episode',v=>v);
    insert(profiles.map(p=>p.family),'family',labels.family);
    insert(profiles.map(p=>p.uid),'partner',uid=>data.profiles[uid].fighterName);
    for(const p of profiles){
      const b=tag(list,'button',null,'fighter');
      buttons.set(p.uid,b);
      b.dataset.uid=p.uid;b.title=p.fighterName+' · '+p.episode;
      b.setAttribute('aria-label',b.title);
      const canvas=tag(b,'canvas');
      canvas.width=canvas.height=1;
      canvas.dataset.uid=p.uid;
      canvas.setAttribute('aria-hidden','true');
      tag(b,'b',p.fighterName);
      b.onclick=()=>select(p.uid);
      visible.observe(canvas);
    }
  }
  function details(){
    const fin=scene();
    el('fighterMeta').textContent=selected.episode;
    el('fighterName').textContent=selected.fighterName;
    el('fighterBasis').textContent=selected.basis;
    el('side').textContent=side?'← J2':'J1 →';
    el('side').setAttribute('aria-label',side?'Joueur 2. Passer au joueur 1':'Joueur 1. Passer au joueur 2');
    const list=el('finisherList');
    const focus=list.contains(document.activeElement);
    list.replaceChildren();
    selected.finishers.forEach((f,i)=>{
      const b=tag(list,'button',null,'finisher');
      b.dataset.slot=i;b.setAttribute('aria-pressed',String(i===slot));
      const key=command(i);
      tag(b,'kbd',key);
      tag(b,'b',f.name);
      tag(b,'small',completed(f.id)?'✓ Exécutée':labels.family(f.family));
      b.onclick=()=>select(selected.uid,i);
    });
    if(focus)list.children[slot].focus({preventScroll:true});
    el('previewFamily').textContent=labels.family(fin.family)+' · '+labels.family(fin.tone);
    el('previewName').textContent=fin.name;
    el('finisherDesc').textContent=fin.description;
    el('position').max=fin.duration-1;
    film.setAttribute('aria-label',selected.fighterName+' · '+fin.name);
    lastPaint=-1;
    show(tick);
  }
  function select(uid,index=0,reveal=false){
    const p=data.profiles[uid];
    if(!p?.finishers?.[index])return;
    const refresh=selected!==p||!reel;
    stop();
    if(refresh)reel=null;
    if(selected)buttons.get(selected.uid)?.removeAttribute('aria-current');
    selected=p;slot=index;tick=0;
    const current=buttons.get(uid);
    current.setAttribute('aria-current','true');
    if(reveal){
      if(current.hidden)clear();
      const list=el('fighterList');
      list.scrollTop=current.offsetTop-list.clientHeight/2+current.offsetHeight/2;
    }
    details();
    setPlaying(true);
    if(refresh)load();
    if(matchMedia('(max-width:760px)').matches)el('catalogue').scrollTop=0;
  }
  function towers(){
    const box=el('towerGrid');box.replaceChildren();
    for(const tower of data.towers){
      const step=tower.requiredSlot;
      const entries=tower.route.map(id=>data.profiles[id]).filter(Boolean);
      const done=entries.filter(p=>completed(p.finishers[step].id)).length;
      const card=tag(box,'article');
      tag(card,'small',command(step)+' · '+done+' / '+entries.length);
      tag(card,'h3',tower.name);
      const bar=tag(card,'progress');
      bar.max=entries.length||1;bar.value=done;bar.setAttribute('aria-label',tower.name);
      const route=tag(card,'div',null,'route');
      for(const row of entries){
        const valid=completed(row.finishers[step].id);
        const item=tag(route,'button',(valid?'✓ ':'')+row.fighterName,valid?'done':'');
        item.onclick=()=>{showView('catalogue');select(row.uid,step,true);};
      }
    }
  }
  function records(){
    const totals=new Map();
    let done=0,all=0,full=0;
    for(const p of profiles){
      let count=0;
      for(const fin of p.finishers){
        all++;
        if(!completed(fin.id))continue;
        count++;done++;
        totals.set(fin.family,(totals.get(fin.family)||0)+1);
      }
      if(count===p.finishers.length)full++;
    }
    const fav=[...totals].sort((a,b)=>b[1]-a[1])[0];
    const grid=el('recordGrid'),list=el('recordList');
    grid.replaceChildren();list.replaceChildren();
    for(const [key,value]of [['Techniques exécutées',done],['Profils complets',full],
      ['Style favori',fav?labels.family(fav[0]):'—'],['À découvrir',all-done]]){
      const card=tag(grid,'article');
      tag(card,'small',key);tag(card,'strong',value);
    }
    const rows=Array.isArray(progress.history)?progress.history.slice(-25).reverse():[];
    for(const event of rows){
      const item=tag(list,'div',null,'record');
      tag(item,'b',event.fighter);tag(item,'span',event.name);
      tag(item,'small',new Date(event.date).toLocaleDateString('fr-FR'));
    }
    if(!rows.length)tag(list,'p','Aucune technique enregistrée en Versus.');
  }
  function showView(id){
    if(!el(id)?.classList.contains('view'))return;
    panel=id;
    for(const page of all('.view'))page.hidden=page.id!==id;
    for(const link of all('[data-view]')){
      if(link.dataset.view===id)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if(id==='catalogue'){
      if(selected)details();
      if(playing)wake();
    }else{
      stop();
      if(id==='trials')towers();
      if(id==='records')records();
    }
  }
  function settingsUI(){
    const match='cqc-pass17-match-settings';
    const current=read(match);
    settings.mode=valid(current.finishers,['off','stylized','cinematic'],settings.mode);
    if(typeof current.captions==='boolean')settings.captions=current.captions;
    el('mode').value=settings.mode;el('window').value=String(settings.window);
    el('captions').value=settings.captions?'on':'off';
    for(const key of ['mode','window','captions'])el(key).onchange=()=>{
      settings.mode=el('mode').value;
      settings.window=Number(el('window').value);
      settings.captions=el('captions').value==='on';
      const stored=save(options,settings);
      // The match settings panel also keeps a copy of the mode and
      // subtitles. Preserve all unrelated choices there.
      const linked=save(match,{...read(match),finishers:settings.mode,captions:settings.captions});
      if(stored&&linked)el('notice').textContent='Réglages enregistrés pour le prochain duel.';
      lastPaint=-1;
    };
    el('reset').onclick=()=>{
      if(!confirm('Réinitialiser uniquement la progression des techniques décisives ?'))return;
      const clean={done:{},history:[]};
      if(save(store,clean)){progress=clean;el('notice').textContent='Progression réinitialisée.';}
    };
  }
  function bind(){
    for(const b of all('[data-view]'))b.onclick=()=>showView(b.dataset.view);
    el('search').oninput=scope;
    for(const k of ['episode','family','tone'])el(k).onchange=scope;
    el('clear').onclick=clear;
    el('profilesLink').onclick=()=>el('search').scrollIntoView({block:'start'});
    el('retry').onclick=()=>load(true);
    el('partner').onchange=()=>{tick=0;load();};
    el('side').onclick=()=>{
      side=1-side;tick=0;stop();details();
      if(playing)wake();
    };
    el('sound').onclick=toggleSound;
    el('playPreview').onclick=()=>{tick=0;setPlaying(true);};
    el('playPause').onclick=()=>setPlaying(!playing);
    el('forward').onclick=()=>seek(tick+1);
    el('backward').onclick=()=>seek(tick-1);
    el('position').oninput=e=>seek(Number(e.target.value));
    el('toggleSlow').onclick=()=>{
      slow=!slow;
      el('toggleSlow').setAttribute('aria-pressed',String(slow));
      el('toggleSlow').textContent=slow?'× 0,25':'Ralenti';
    };
    el('openVersus').onclick=()=>{
      const own=selected.uid==='oc__parallaxe';
      try{localStorage.setItem('cqc-v046-selected-finisher-fighter',selected.uid);}catch{}
      stop();
      if(parent!==window)parent.postMessage({type:'cqc-open-module',module:own?'originalVersus':'unified'},'*');
      else location.href='unified-versus-v055.html'+(own?'?original=parallaxe':'');
    };
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)stop();
      else if(playing)wake();
    });
    window.addEventListener('pagehide',()=>{
      stop();audio?.close();audio=null;broadcast(false);
    });
    window.addEventListener('pageshow',()=>{if(playing)wake();});
    window.addEventListener('storage',e=>{
      if(e.key!==store&&e.key!==null)return;
      progress=read(store);
      showView(panel);
    });
  }
  function init(){
    if(engine)return;
    runtime=frame.contentWindow;
    const player=runtime?.CQC_RELECTURE;
    if(!player)return;
    engine=player;data=engine.catalog;
    profiles=Object.values(data.profiles);
    clearTimeout(opening);
    el('startup').hidden=true;
    document.body.dataset.ready='true';
    settingsUI();fill();bind();showView('catalogue');
    const shot=query.get('shot'),alias=shot==='snake'?'SOLID SNAKE':shot==='raiden'?'RAIDEN':'';
    const fallback=(alias&&profiles.find(f=>f.fighterName===alias))||profiles[0];
    const start=Object.hasOwn(data.profiles,query.get('uid'))?query.get('uid'):fallback.uid;
    select(start,0,true);
    if(shot==='trials'||shot==='records')showView(shot);
    window.__CQC053Finishers={data,profiles,showView,select:(uid,i=0)=>select(uid,i,true),version:'0.53'};
    window.__CQC046Finishers=window.__CQC053Finishers;
  }
  function open(){
    clearTimeout(opening);
    el('startup').textContent='Ouverture du répertoire…';
    opening=setTimeout(()=>{
      if(engine)return;
      el('startup').textContent='Le moteur tarde à répondre. ';
      tag(el('startup'),'button','Réessayer').onclick=open;
    },22000);
    frame.src='unified-versus-v055.html?embed=conclusions'+(original?'&original=parallaxe':'');
  }
  let opening;
  el('command').onclick=()=>{
    stop();
    if(parent!==window)parent.postMessage({type:'cqc-admin-close'},'*');
    else if(history.length>1)history.back();
    else location.href='../index.html';
  };
  frame.addEventListener('load',init);
  open();
})();
