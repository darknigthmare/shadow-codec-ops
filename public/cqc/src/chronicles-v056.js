(()=>{'use strict';
const D=window.CQC55_DATA,C=window.CQC55_CORE,A=window.CQC55_ART,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],BY=Object.fromEntries(D.fighters.map(f=>[f.uid,f])),ST=Object.fromEntries(D.stages.map(s=>[s.id,s])),KEY='cqc.chronicles055',PAGE=18;
let storage;try{storage=localStorage}catch{storage={getItem:()=>null,setItem:()=>{throw Error('Stockage indisponible')}}}
const loaded=C.loadSlots(D,storage,KEY);let profile=loaded.profile,revision=loaded.revision,volatile=false,screen='menu',page=0,replay=null,ready=false,pending=null,pingTimer=0,slowTimer=0,launchTimer=0,autoTimer=0,paused=false,dialogResume=false,toastTimer=0,lastDraw=0,lastPad=0,lastNavigate=0,audioContext=null;const held=new Map(),padPrevious=new Set(),diag={accepted:0,rejected:0,starts:0,ready:0,timeouts:0,saves:0};
function snapshot(){return JSON.parse(JSON.stringify(profile))}
function toast(t){$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3800)}
function save(){try{const v=revision+1,blob=C.envelope(D,profile,v),slot=KEY+'.'+(v%2?'a':'b');storage.setItem(slot,blob);if(storage.getItem(slot)!==blob)throw Error('Écriture non confirmée');revision=v;volatile=false;diag.saves++;}catch(e){if(!volatile)toast('Progression en mémoire seulement. Exportez votre sauvegarde.');volatile=true;}updateSaveLabel();}
function updateSaveLabel(){const complete=profile.unlocked.length;$('#saveStatus').textContent=volatile?'Mémoire temporaire · export conseillé':`${complete} / ${D.fighters.length} dossiers validés · sauvegarde locale doublée`;}
function tone(){if(!profile.settings.audio)return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const o=audioContext.createOscillator(),g=audioContext.createGain();o.frequency.value=460;g.gain.setValueAtTime(.025,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.09);o.connect(g).connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+.1)}catch{}}
function settings(){document.documentElement.style.setProperty('--text',profile.settings.text+'px');document.body.dataset.motion=profile.settings.motion?'on':'off';}
function setScreen(next){
  clearTimeout(autoTimer);
  if(screen==='gallery'&&next!=='gallery')clearGallery();
  screen=next;
  for(const id of ['menu','scene','gallery','fight'])$('#'+id).hidden=id!==next;
  const gallery=$('#galleryBtn');
  gallery.disabled=next==='fight'||next==='gallery';
  gallery.title=next==='fight'?'La galerie sera disponible après le duel.':'';
}
function send(data){$('#engine').contentWindow?.postMessage(data,'*');}
function press(code,down,source='keyboard'){if(down&&!pending?.started)return;const before=held.get(code)?.size||0;let owners=held.get(code)||new Set();if(down)owners.add(source);else owners.delete(source);if(owners.size)held.set(code,owners);else held.delete(code);if(!!before!==!!owners.size&&pending&&ready)send({type:'cqc55.input',token:pending.token,code,down:!!owners.size});}
function release(){if(pending&&ready)for(const code of held.keys())send({type:'cqc55.input',token:pending.token,code,down:false});held.clear();$$('[data-key]').forEach(b=>b.classList.remove('held'));}
function abort(){
  release();
  stopWaiting();
  if(pending?.sent)send({type:'cqc55.abort'});
  pending=null;
  paused=false;
  waitControls(false);
  if(profile.active?.phase==='fight'){profile.active.phase='pre';save();}
}
function pause(){if(!pending||screen!=='fight')return;paused=true;release();$('#engine').inert=true;send({type:'cqc55.pause',token:pending.token});}
function resume(){if(pending&&screen==='fight'){paused=false;$('#engine').inert=false;send({type:'cqc55.resume',token:pending.token});}}
function dialog(title,body,buttons,stayPaused=false){clearTimeout(autoTimer);$('#modal').classList.remove('art-modal');$('#artNavigation').hidden=true;if(screen==='fight'){pause();dialogResume=!stayPaused;}else dialogResume=false;$('#modalTitle').textContent=title;const box=$('#modalContent');box.replaceChildren();if(typeof body==='function')body(box);else{const p=document.createElement('p');p.textContent=body;box.append(p)}const bar=$('#modalActions');bar.replaceChildren();for(const def of buttons){const b=document.createElement('button');b.textContent=def.text;if(def.primary)b.className='gold';b.onclick=()=>{const again=dialogResume;dialogResume=false;$('#modal').close();def.action?.();if(again&&!$('#modal').open)resume();else if(screen==='scene'&&!$('#modal').open)scheduleAuto();};bar.append(b)}if(!$('#modal').open)$('#modal').showModal();bar.querySelector('button')?.focus();}
$('#modal').addEventListener('cancel',e=>{e.preventDefault();$('#modal').close();if(dialogResume)resume();dialogResume=false;if(screen==='scene')renderScene()});
const searchKey=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('fr');
function filtered(){
  const q=searchKey($('#search').value.trim()),f=$('#filter').value;
  return D.fighters.filter(x=>{
    const s=D.stories[x.uid];
    if(q&&!searchKey([x.name,x.ep,x.role,s.title,s.group].join(' ')).includes(q))return false;
    switch(f){
      case 'all':return true;
      case 'individual':case 'simulation':return s.edition===f;
      case 'favorites':return profile.favorites.includes(x.uid);
      case 'finished':return profile.unlocked.includes(x.uid);
      case 'new':return !profile.introSeen.includes(x.uid);
      default:return s.game===f;
    }
  });
}
function locateStory(uid){
  let index=filtered().findIndex(item=>item.uid===uid);
  if(index<0){
    $('#filter').value='all';
    $('#search').value='';
    index=D.fighters.findIndex(item=>item.uid===uid);
  }
  page=Math.floor(Math.max(0,index)/PAGE);
  profile.selected=uid;
}
function choose(uid){
  if(!Object.hasOwn(D.stories,uid))return;
  locateStory(uid);save();renderMenu();tone();
}
function resumeLabel(a){
  const chapter={intro:'Prologue',outro:'Épilogue',finished:'Fin',post:'Victoire',defeat:'Défaite'}[a.phase];
  const step=chapter||('Duel '+(a.index+1)+'/8');
  return 'Reprendre · '+BY[a.uid].name+' · '+step;
}
function renderMenu(){
  const list=filtered(),pages=Math.ceil(list.length/PAGE);
  page=Math.max(0,Math.min(page,pages-1));
  const visible=list.slice(page*PAGE,(page+1)*PAGE);
  const selected=visible.find(item=>item.uid===profile.selected)||visible[0];
  const host=$('#roster'),restore=host.contains(document.activeElement);
  host.replaceChildren();
  $('#count').textContent=list.length+' / '+D.fighters.length;
  $('#pageCount').textContent=pages?(page+1)+' / '+pages:'—';
  $('#prevPage').disabled=page===0;
  $('#nextPage').disabled=page>=pages-1;
  $('#resumeBtn').hidden=!profile.active;
  $('#resumeBtn').textContent=profile.active?resumeLabel(profile.active):'Reprendre';
  $('#clearFilters').hidden=!!selected;
  $('#beginBtn').disabled=!selected;
  for(const el of $$('#heroArt,#heroGroup,#heroTitle,.hero .badges,#beginBtn,#favoriteBtn,.bottom-info'))el.hidden=!selected;
  updateSaveLabel();
  if(!selected){
    $('#heroName').textContent='Aucun récit trouvé';
    $('#heroTease').textContent='Essaie un autre nom, un autre épisode ou retire les filtres.';
    return;
  }
  profile.selected=selected.uid;
  const s=D.stories[selected.uid],favorite=profile.favorites.includes(selected.uid);
  $('#heroName').textContent=selected.name;
  $('#heroTitle').textContent=s.title;
  $('#heroGroup').textContent=s.group;
  $('#heroStatus').textContent=s.status;
  $('#heroEdition').textContent=s.edition==='individual'?'Récit individuel':s.edition==='simulation'?'Simulation de combat':'Adaptation structurée';
  $('#heroTease').textContent=s.intro[0].paragraphs?.[0]||s.intro[0].text;
  $('#favoriteBtn').textContent=favorite?'★':'☆';
  $('#favoriteBtn').setAttribute('aria-pressed',String(favorite));
  $('#favoriteBtn').setAttribute('aria-label',favorite?'Retirer des favoris':'Ajouter aux favoris');
  let active;
  for(const item of visible){
    const b=document.createElement('button');
    b.className='fighter';
    b.dataset.uid=item.uid;
    if(selected.uid===item.uid){active=b;b.classList.add('active');b.setAttribute('aria-current','true')}
    const cv=document.createElement('canvas');cv.width=110;cv.height=120;b.append(cv);
    const txt=document.createElement('div'),name=document.createElement('b'),hint=document.createElement('small');
    name.textContent=item.name;
    hint.textContent=D.stories[item.uid].group;
    txt.append(name,hint);b.append(txt);
    if(profile.unlocked.includes(item.uid)){
      const mark=document.createElement('span');mark.className='seal';mark.textContent='✓';b.append(mark);
    }
    b.onclick=()=>choose(item.uid);host.append(b);A.drawPortrait(cv,item);
  }
  if(restore)active.focus({preventScroll:true});
  const area=host.getBoundingClientRect(),row=active.getBoundingClientRect();
  if(row.top<area.top)host.scrollTop+=row.top-area.top-3;
  else if(row.bottom>area.bottom)host.scrollTop+=row.bottom-area.bottom+3;
  drawScene($('#heroArt'),s,'intro',0,0);
}
function menu(){abort();replay=null;gallerySource=null;setScreen('menu');renderMenu()}
function begin(uid=profile.selected){if(screen==='menu'&&$('#beginBtn').disabled)return;const go=()=>{abort();profile=C.begin(D,profile,uid);replay=null;save();renderScene()};if(profile.active)dialog('Commencer une nouvelle histoire ?',`Le parcours de ${BY[profile.active.uid].name} restera abandonné au profit du nouveau. Les scènes déjà débloquées ne seront pas effacées.`,[{text:'Conserver le parcours'},{text:'Commencer',primary:true,action:go}]);else go();}
function resumeStory(){if(!profile.active)return;abort();replay=null;profile=C.checkpoint(D,profile);save();renderScene();}
function current(){const a=replay||profile.active;if(!a)return null;const s=D.stories[a.uid],phase=replay?replay.phase:a.phase;return{a,s,phase,index:a.index||0,page:a.page||0};}
function renderScene(){const v=current();if(!v){menu();return;}if(!replay&&v.phase==='fight'){if(!pending){profile.active.phase='pre';save();}else return;}setScreen('scene');const {a,s,phase,index,page:p}=current(),m=s.route[index];$('#sceneName').textContent=s.name;$('#sceneTitle').textContent=s.title;$('#sceneMeta').textContent=s.status+(replay?' · GALERIE':` · ${a.won}/8 victoires · ${a.continues} reprises`);let text='',speaker='NARRATION',label='',next='Suite →',panels=1;
 if(phase==='intro'||phase==='outro'){text=s[phase][p].text;label=phase==='intro'?'PROLOGUE':'ÉPILOGUE';panels=s[phase].length;next=p===panels-1?(replay?'Fermer la scène':phase==='intro'?'Entrer dans le parcours →':'Terminer le récit →'):'Suite →';}
 if(phase==='pre'){label=`DUEL ${index+1} / 8 · ${m.label}`;text=m.before+'\n\n« '+m.challenge+' »';speaker=BY[m.opponent].name;next='Combattre →';}
 if(phase==='post'){label=`VICTOIRE · DUEL ${index+1} / 8`;text=m.after;next=index===7?'Voir l’épilogue →':'Prochain adversaire →';}
 if(phase==='defeat'){label=`DÉFAITE · DUEL ${index+1} / 8`;text=a.continues?`Le combat contre ${BY[m.opponent].name} n’est pas validé. Il reste ${a.continues} reprise${a.continues>1?'s':''}. Le prochain essai commencera avec toutes les ressources.`:'Les trois reprises sont épuisées. Cette tentative ne débloque aucune fin. Les scènes déjà découvertes restent dans la galerie.';next=a.continues?'Utiliser une reprise →':'Retour aux histoires';}
 if(phase==='finished'){label='HISTOIRE TERMINÉE';text=`« ${s.title} » rejoint la galerie.\n\n${a.spent===0?'Parcours achevé sans utiliser de reprise.':'Reprises utilisées : '+a.spent+'.'} Les huit adversaires ont été vaincus.`;next='Retour aux histoires';}
 const narrativeCard=['intro','outro'].includes(phase)?s[phase][p]:null;$('#sceneKind').textContent=label+(narrativeCard?' · '+(p+1)+' / '+panels:'');$('#sceneTitle').textContent=narrativeCard?.title||s.title;$('#scenePlace').textContent=narrativeCard?.place||m.stageName;$('#skipBtn').textContent=replay?'Retour à la galerie':'Passer la scène';$('#prevBtn').hidden=!narrativeCard;$('#illustrationBtn').hidden=!narrativeCard;$('#prevBtn').disabled=p===0;$('#speaker').textContent=speaker;$('#narrative').textContent=text;$('#narrative').scrollTop=0;$('#nextBtn').textContent=next;$('#skipBtn').hidden=!['intro','outro'].includes(phase);$('#pips').replaceChildren();for(let i=0;i<panels;i++){const q=document.createElement('i');q.className=i<=p?'on':'';$('#pips').append(q)}const steps=$('#routeSteps');steps.replaceChildren();if(!replay&&['pre','post','defeat'].includes(phase))for(let i=0;i<8;i++){const e=document.createElement('span');e.className=(i<a.won?'passed':'')+(i===index?' current':'');e.textContent=String(i+1).padStart(2,'0');steps.append(e)}drawScene($('#sceneArt'),s,phase,index,p);scheduleAuto();}

function scheduleAuto(){
 clearTimeout(autoTimer);const v=current();
 if(!v||screen!=='scene'||$('#modal').open||!profile.settings.auto||replay||!['intro','outro'].includes(v.phase))return;
 const cards=v.s[v.phase];if(v.page>=cards.length-1)return;
 autoTimer=setTimeout(()=>{if(screen==='scene'&&!$('#modal').open)advance()},Math.max(7000,cards[v.page].text.length*55));
}
function discardIllustration(){
  const canvas=$('.art-viewer canvas');
  if(canvas){window.CQC56_PORTRAITS?.cancel(canvas);canvas.remove()}
}
// The cursor belongs to this dialog, never to the save or the replay.
function browseArt(count,start,back,paint){
  const prev=$('#artPrev'),next=$('#artNext'),modal=$('#modal');
  let cursor=start;
  function draw(index){
    if(index<0||index>=count)return;
    cursor=index;
    discardIllustration();
    const box=$('#modalContent');
    box.className='art-viewer';
    const canvas=document.createElement('canvas');
    canvas.setAttribute('role','img');
    box.replaceChildren(canvas);
    $('#modalTitle').textContent=paint(index,box,canvas);
    $('#artPosition').textContent=(index+1)+' / '+count;
    $('#artNavigation').hidden=count<2;
    prev.disabled=index===0;
    next.disabled=index===count-1;
  }
  dialog('',()=>draw(start),[{text:back,primary:true}]);
  modal.classList.add('art-modal');
  prev.onclick=()=>draw(cursor-1);
  next.onclick=()=>draw(cursor+1);
}
function showIllustration(){
  const v=current();
  if(screen!=='scene'||!v||!mayReplay(v.a.uid,v.phase))return;
  const pages=v.s[v.phase];
  browseArt(pages.length,v.page,'Revenir au récit',(index,box,canvas)=>{
    const card=pages[index];
    const full=card.visual.fullScene||window.CQC56_PLATE_CATALOG?.[card.visual.set]?.fullScene;
    const caption=document.createElement('p');
    caption.textContent=v.s.name+' · '+(v.phase==='intro'?'Prologue':'Épilogue')+' · '+(index+1)+' / '+pages.length+' — '+card.place;
    const toggle=document.createElement('button');
    toggle.id='artBackdrop';
    let backgroundOnly=false;
    function render(){
      const plate=full||backgroundOnly;
      canvas.width=plate?1672:1280;canvas.height=plate?941:720;
      canvas.setAttribute('aria-label',backgroundOnly?card.visual.environment:v.s.name+' · '+card.place);
      toggle.textContent=backgroundOnly?'Voir la scène':'Voir le décor seul';
      if(plate)window.CQC56_CINEMA.drawPlate(canvas,card.visual,{fit:'contain',motion:false});
      else window.CQC56_CINEMA.draw(canvas,v.s,v.phase,v.index,index,{viewer:true,motion:false,fighters:BY,stages:ST});
    }
    box.append(caption);
    if(!full&&v.s.edition!=='simulation'){
      toggle.onclick=()=>{backgroundOnly=!backgroundOnly;render()};
      caption.append(toggle);
    }
    render();
    return 'Illustration · '+card.title;
  });
}
$('#modal').addEventListener('keydown',e=>{
  if(!$('#modal').classList.contains('art-modal')||$('#artNavigation').hidden)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();$(e.key==='ArrowLeft'?'#artPrev':'#artNext').click();
  }
});
$('#modal').addEventListener('close',()=>{
  if($('#modal').open)return;
  discardIllustration();
  $('#artNavigation').hidden=true;
  $('#artPrev').onclick=$('#artNext').onclick=null;
});

function advance(){if($('#modal').open||screen!=='scene')return;tone();if(replay){if(replay.page<D.stories[replay.uid][replay.phase].length-1){replay.page++;renderScene()}else showGallery();return;}if(profile.active?.phase==='pre'){launch();return;}profile=C.next(D,profile);save();if(profile.active)renderScene();else menu();}
function skip(){const v=current();if(!v||!['intro','outro'].includes(v.phase))return;if(replay){showGallery();return;}profile.active.page=v.s[v.phase].length-1;save();advance();}
// Replays borrow the scene screen. They never replace the active checkpoint.
let gallerySource=null,galleryReturn=null;
function showGallery(){
  if(screen==='fight'||pending||screen==='gallery'||$('#modal').open)return;
  if(!replay){
    gallerySource=screen==='scene'&&profile.active?{
      uid:profile.active.uid,scene:$('#scene').scrollTop,text:$('#narrative').scrollTop
    }:null;
    galleryReturn=null;
  }
  replay=null;setScreen('gallery');
  $('#galleryBack').textContent=gallerySource?'Retour au récit':'Retour aux récits';
  renderGallery();
  if(galleryReturn){
    const {uid,phase,scroll}=galleryReturn;
    const card=$$('.gallery-card').find(el=>el.dataset.uid===uid);
    $('#gallery').scrollTop=scroll;
    card?.querySelector('[data-phase="'+phase+'"]')?.focus({preventScroll:true});
    galleryReturn=null;
  }
}
function closeGallery(){
  const from=gallerySource;gallerySource=null;
  if(from&&profile.active?.uid===from.uid){
    renderScene();
    $('#scene').scrollTop=from.scene;$('#narrative').scrollTop=from.text;
  }else menu();
  $('#galleryBtn').focus({preventScroll:true});
}
function mayReplay(uid,phase){
  if(phase==='intro')return profile.introSeen.includes(uid);
  return phase==='outro'&&profile.unlocked.includes(uid);
}
// Off-screen cards must not retain hundreds of decoded portraits or evict the active
// narrative frame. Each visible cover uses its own prologue cell, never an epilogue.
function clearCover(cover){
  const portrait=cover.querySelector('canvas');
  if(portrait)window.CQC56_PORTRAITS?.cancel(portrait);
  cover.replaceChildren();
}
function paintCover(cover){
  if(cover.firstChild||!cover.isConnected)return;
  const uid=cover.dataset.uid;
  const visual=uid?D.stories[uid].intro[0].visual:{set:cover.dataset.set,tile:Number(cover.dataset.tile)};
  const plate=window.CQC56_PLATE_CATALOG[visual.set];
  if(!plate)return;
  const img=new Image();img.decoding='async';img.alt='';
  img.onload=()=>{
    if(img.parentElement!==cover)return;
    const sw=img.naturalWidth/plate.cols,sh=img.naturalHeight/plate.rows;
    const inset=plate.inset??(plate.cols*plate.rows>1?2:0);
    const scale=Math.max(16/(sw-2*inset),9/(sh-2*inset));
    const col=visual.tile%plate.cols,row=Math.floor(visual.tile/plate.cols);
    img.style.width=100*img.naturalWidth*scale/16+'%';
    img.style.left=50-(col+.5)*sw*scale*100/16+'%';
    img.style.top=50-(row+.5)*sh*scale*100/9+'%';
    img.hidden=false;
  };
  img.hidden=true;cover.append(img);img.src='../'+plate.file;
  if(uid&&!plate.fullScene&&!visual.fullScene){
    const portrait=document.createElement('canvas');
    portrait.width=portrait.height=240;
    cover.append(portrait);
    const portraits=window.CQC56_PORTRAITS;
    const source=portraits?.status(uid)?.source;
    if(source==='native'||source==='native-assembled'){
      const paint=()=>{
        if(portrait.parentElement!==cover)return;
        const ready=portraits.draw(portrait.getContext('2d'),uid,0,0,240,240,{small:true});
        if(!ready)portraits.whenReady(portrait,[uid],paint);
      };
      paint();
    }else A.drawPortrait(portrait,BY[uid]);
  }
}
const galleryObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting}of entries){
    if(isIntersecting&&screen==='gallery')paintCover(target);
    else clearCover(target);
  }
},{root:$('#gallery'),rootMargin:'150px 0px'}):null;
function clearGallery(){
  galleryObserver?.disconnect();
  for(const cover of $$('.gallery-cover'))clearCover(cover);
}
function watchCover(cover){
  if(galleryObserver)galleryObserver.observe(cover);else paintCover(cover);
}
function galleryEmpty(grid,message){
  const empty=document.createElement('p');empty.textContent=message;empty.setAttribute('role','status');grid.append(empty);
}
function renderLocations(grid,q){
  const locations=[];
  for(const [set,plate] of Object.entries(window.CQC56_PLATE_CATALOG)){
    if(plate.fullScene)continue;
    plate.cells.forEach((label,tile)=>{
      if(!q||searchKey(label).includes(q))locations.push({set,tile,label});
    });
  }
  locations.forEach(({set,tile,label},i)=>{
    const card=document.createElement('button');card.type='button';card.className='gallery-card location-card';
    const cover=document.createElement('span');cover.className='gallery-cover';
    cover.setAttribute('aria-hidden','true');cover.dataset.set=set;cover.dataset.tile=String(tile);
    const name=document.createElement('span');name.textContent=label;
    card.append(cover,name);grid.append(card);watchCover(cover);
    card.onclick=()=>browseArt(locations.length,i,'Retour aux décors',(index,box,canvas)=>{
      const location=locations[index];
      canvas.width=1672;canvas.height=941;
      canvas.setAttribute('aria-label',location.label);
      window.CQC56_CINEMA.drawPlate(canvas,location,{fit:'contain',motion:false});
      return location.label;
    });
  });
  if(!grid.childElementCount)galleryEmpty(grid,'Aucun décor trouvé. Essayez un autre lieu.');
}
const storyHint=$('#galleryHint').textContent;
$('#galleryMode').onchange=()=>{$('#gallerySearch').value='';renderGallery();};
function renderGallery(){
  const q=searchKey($('#gallerySearch').value.trim()),g=$('#galleryGrid');
  clearGallery();g.replaceChildren();$('#gallery').scrollTop=0;
  const mode=$('#galleryMode').value;
  $('#galleryHint').textContent=mode==='art'?'Sélectionnez un lieu pour afficher le décor en grand.':storyHint;
  $('#gallerySearch').placeholder=mode==='art'?'Chercher un lieu':'Chercher un récit';
  if(mode==='art')return renderLocations(g,q);
  const seen=new Set(profile.introSeen),won=new Set(profile.unlocked);
  const rank=uid=>won.has(uid)?2:seen.has(uid)?1:0;
  for(const f of [...D.fighters].sort((a,b)=>rank(b.uid)-rank(a.uid))){
    const s=D.stories[f.uid];
    if((mode==='seen'&&!seen.has(f.uid))||(mode==='won'&&!won.has(f.uid)))continue;
    if(q&&!searchKey([f.name,f.ep,s.title,s.group].join(' ')).includes(q))continue;
    const card=document.createElement('article');card.className='gallery-card'+(won.has(f.uid)?' done':'');card.dataset.uid=f.uid;
    const cover=document.createElement('div');cover.className='gallery-cover';cover.dataset.uid=f.uid;
    cover.setAttribute('aria-hidden','true');
    const meta=document.createElement('small');meta.textContent=s.group;
    const h=document.createElement('h3');h.textContent=f.name;
    const p=document.createElement('p');p.textContent=s.title+(won.has(f.uid)?' · 8 victoires'+(profile.records[f.uid].bestContinues===0?' · sans reprise':''):'');
    const acts=document.createElement('div');acts.className='actions';
    for(const phase of ['intro','outro']){
      const b=document.createElement('button');
      b.textContent=phase==='intro'?'Prologue':'Épilogue';
      b.dataset.phase=phase;
      b.disabled=!mayReplay(f.uid,phase);
      b.hidden=!seen.has(f.uid);
      b.title=b.disabled?(phase==='intro'?'Commencez ce récit':'Gagnez ses huit duels'):'Revoir cette scène';
      b.onclick=()=>{
        if(screen!=='gallery'||!mayReplay(f.uid,phase))return;
        galleryReturn={uid:f.uid,phase,scroll:$('#gallery').scrollTop};
        replay={uid:f.uid,phase,page:0,index:phase==='intro'?0:s.route.length-1};renderScene();
      };
      acts.append(b);
    }
    if(!seen.has(f.uid)){
      const chooseStory=document.createElement('button');chooseStory.textContent='Choisir ce récit';
      chooseStory.onclick=()=>{profile.selected=f.uid;$('#search').value='';$('#filter').value='all';page=Math.floor(D.fighters.indexOf(f)/PAGE);save();menu();};
      acts.prepend(chooseStory);
    }
    card.append(cover,meta,h,p,acts);g.append(card);
    watchCover(cover);
  }
  if(!g.childElementCount){
    galleryEmpty(g,q?'Aucun récit trouvé. Essayez un autre nom ou épisode.':
      mode==='won'?'Terminez un parcours pour retrouver son épilogue ici.':'Commencez un récit pour le retrouver ici.');
  }
}
function log(){const v=current();if(!v)return;dialog('Journal du récit',box=>{box.className='read-log';const texts=[];if(replay)texts.push(...v.s[v.phase].slice(0,v.page+1).map(x=>x.text));else{if(v.phase==='intro')texts.push(...v.s.intro.slice(0,v.page+1).map(x=>x.text));else{texts.push(...v.s.intro.map(x=>x.text));for(let i=0;i<v.a.won;i++)texts.push(v.s.route[i].before+'\n« '+v.s.route[i].challenge+' »',v.s.route[i].after);if(['pre','fight','defeat'].includes(v.phase))texts.push(v.s.route[v.a.index].before+'\n« '+v.s.route[v.a.index].challenge+' »');if(['outro','finished'].includes(v.phase))texts.push(...v.s.outro.slice(0,v.phase==='finished'?v.s.outro.length:v.page+1).map(x=>x.text));}}for(const t of texts){const p=document.createElement('p');p.textContent=t;box.append(p)}},[{text:'Revenir au récit',primary:true,action:renderScene}]);}
function routeMap(){const v=current();if(!v)return;dialog('Parcours de '+v.s.name,box=>{const ul=document.createElement('ol');ul.className='route-list';for(const [i,m]of v.s.route.entries()){const li=document.createElement('li'),name=document.createElement('span'),tag=document.createElement('small');name.textContent=`${i+1}. ${BY[m.opponent].name}`;tag.textContent=replay?(profile.unlocked.includes(v.s.uid)?'TERMINÉ':''):(i<v.a.won?'VICTOIRE':i===v.a.index?'EN COURS':'À VENIR');li.append(name,tag);ul.append(li)}box.append(ul)},[{text:'Fermer',primary:true}]);}
// The child may take time to decode its roster. Pings only request readiness.
// Each pending token authorizes one start, even if several replies arrive.
const launchDeadline=60000;
const waitBox=$('#wait');
waitBox.setAttribute('role','status');
waitBox.setAttribute('aria-atomic','true');
function waitControls(active){
  $('#fight').classList.toggle('preparing',active);
  // The embedded game focuses its own loading controls. Keep Escape here.
  $('#engine').inert=active;
  $('#engine').setAttribute('aria-busy',String(active));
  waitBox.hidden=!active;
  $('#pauseBtn').disabled=active;
  $('#optionsBtn').disabled=active;
  $('#quitBtn').textContent=active?'Retour au chapitre':'Quitter';
}
function stopWaiting(){
  clearInterval(pingTimer);
  clearTimeout(slowTimer);
  clearTimeout(launchTimer);
}
function waitForPhase(title,detail){
  stopWaiting();
  const request=pending;
  waitBox.querySelector('b').textContent=title;
  const note=waitBox.querySelector('small');
  note.textContent=detail;
  slowTimer=setTimeout(()=>{
    if(pending===request&&!request.started)note.textContent='Le chargement continue. Vous pouvez revenir au chapitre sans perdre de reprise.';
  },8000);
  launchTimer=setTimeout(()=>{
    if(pending!==request||request.started)return;
    diag.timeouts++;
    const retryEngine=!request.loading;
    failure('Le combat tarde à démarrer. Votre chapitre est conservé et aucune reprise n’a été utilisée.');
    // A stalled or missing document needs a fresh request on the next attempt.
    if(retryEngine)resetEngine();
  },launchDeadline);
}
function resetEngine(){
  ready=false;
  const frame=$('#engine');
  delete frame.dataset.loaded;
  frame.removeAttribute('srcdoc');
  frame.removeAttribute('src');
}
function ensureEngine(){
  if(ready){startPending();return;}
  waitForPhase('Ouverture de l’arène','Préparation des combattants et des décors.');
  const frame=$('#engine');
  if(!frame.dataset.loaded){
    if(window.CQC55_ENGINE){
      const bytes=Uint8Array.from(atob(CQC55_ENGINE),c=>c.charCodeAt(0));
      frame.srcdoc=new TextDecoder().decode(bytes);
    }else frame.src='unified-versus-v055.html?embed=story55';
    frame.dataset.loaded='1';
  }
  const ping=()=>send({type:'cqc55.ping'});
  pingTimer=setInterval(ping,750);
  ping();
}
function token(){return 'story55-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));}
function launch(){
  const a=profile.active;
  if(!a||a.phase!=='pre'||pending)return;
  const m=D.stories[a.uid].route[a.index];
  // The saved chapter stays at "pre" until this exact duel has started.
  pending={token:token(),uid:a.uid,index:a.index,opponent:m.opponent,stage:m.stage,sent:false,started:false};
  setScreen('fight');
  waitControls(true);
  $('#fightLabel').textContent=`${BY[a.uid].name} · ${a.index+1}/8 · ${BY[m.opponent].name}`;
  try{ensureEngine();}
  catch{resetEngine();failure('Impossible de charger le combat. Votre chapitre reste disponible.');}
}
function startPending(){
  const p=pending,a=profile.active;
  if(!p||p.sent||screen!=='fight'||a?.phase!=='pre'||a.uid!==p.uid||a.index!==p.index)return;
  const m=D.stories[a.uid].route[a.index],r=a.rules;
  p.sent=true;
  waitForPhase('Préparation du duel',m.stageName);
  diag.starts++;
  send({type:'cqc55.start',token:p.token,config:{p1:a.uid,p2:m.opponent,stage:m.stage,
    rounds:r.rounds,seconds:99,finishers:r.finishers,difficulty:r.difficulty,
    eraHud55:r.eraHud,noFlash55:r.noFlash,seed:parseInt(C.checksum(a.uid+':'+a.index),16)}});
}
function cancelWait(){
  if(!pending||pending.started)return;
  abort();
  renderScene();
  $('#nextBtn').focus({preventScroll:true});
}
function failure(message){abort();renderScene();dialog('Connexion interrompue',message,[{text:'Retour au chapitre',primary:true}]);}
function acceptResult(d){const a=profile.active,p=pending;if(!p||!a||!p.started||a.phase!=='fight'||p.token!==d.token||a.uid!==p.uid||a.index!==p.index||p.stage!==d.stage){diag.rejected++;return false;}if(!((d.winner===p.uid&&d.loser===p.opponent)||(d.winner===p.opponent&&d.loser===p.uid))||!Array.isArray(d.rounds)||d.rounds.length!==2||!d.rounds.every(x=>Number.isInteger(x)&&x>=0&&x<=a.rules.rounds)||d.rounds[d.winner===p.uid?0:1]!==a.rules.rounds||d.rounds[d.winner===p.uid?1:0]>=a.rules.rounds||!Number.isFinite(d.life)||!Number.isFinite(d.maxLife)||d.maxLife<=0||d.life<0||d.life>d.maxLife||!Number.isFinite(d.timer)){diag.rejected++;return false;}release();pending=null;profile=C.result(D,profile,{winner:d.winner,loser:d.loser,life:d.life,maxLife:d.maxLife,seconds:d.timer/60});diag.accepted++;send({type:'cqc55.abort'});save();renderScene();return true;}
addEventListener('message',e=>{
  const engine=$('#engine').contentWindow;
  const d=e.data||{};
  if(e.source!==engine){if(typeof d.type==='string'&&d.type.startsWith('cqc55.'))diag.rejected++;return;}
  if(d.type==='cqc55.ready'){
    if(ready||d.version!=='0.55'||!window.CQC_MODE_ROSTER_LINKS.engineHas(engine,D.fighters.map(f=>f.uid)))return;
    diag.ready++;
    ready=true;
    startPending();
    return;
  }
  if(d.type==='cqc55.result'){acceptResult(d);return;}
  if(!['cqc55.loading','cqc55.started','cqc55.error','cqc55.pauseRequest'].includes(d.type))return;
  const p=pending;
  if(!p?.sent||d.token!==p.token){diag.rejected++;return;}
  if(d.type==='cqc55.pauseRequest'){pauseDialog();return;}
  if(p.started)return;
  if(d.type==='cqc55.error'){failure(d.message||'Le moteur a refusé la configuration.');return;}
  if(d.type==='cqc55.loading'){
    if(!p.loading){
      p.loading=true;
      waitForPhase('Mise en place du duel','Chargement des tenues et du décor.');
    }
    return;
  }
  p.started=true;
  stopWaiting();
  profile=C.next(D,profile);
  save();
  waitControls(false);
  if(document.hidden)pauseDialog();
});
function pauseDialog(){if(screen!=='fight'||$('#modal').open||!pending?.started)return;dialog('Combat suspendu','Les commandes et les finishers sont figés. Reprendre ne modifie ni les ressources ni le résultat.',[{text:'Reprendre',primary:true},{text:'Options',action:options},{text:'Quitter ce duel',action:menu}]);}
function quit(){if(pending&&!pending.started){cancelWait();return;}if(screen==='fight')dialog('Quitter le duel ?', 'Le chapitre sera conservé. Le combat recommencera avec toutes les ressources, sans consommer de reprise.',[{text:'Rester',primary:true},{text:'Quitter',action:menu}]);else if(screen==='scene'){if(replay)showGallery();else menu();}else if(screen==='gallery')closeGallery();else{abort();if(parent!==window)parent.postMessage({type:'cqc-admin-close'},'*');else if(window.CQC55_ENGINE)toast('Version autonome : ce fichier contient les histoires et leurs combats.');else location.href='../index.html';}}
function options(){dialog('Lecture & combat',box=>{box.className='';function opt(label,control){const l=document.createElement('label');l.className='option';l.append(document.createTextNode(label),control);box.append(l)}for(const [key,label]of [['motion','Mouvements des scènes'],['auto','Lecture automatique (pas les combats)'],['audio','Sons du menu'],['eraHud','HUD inspiré de l’époque'],['noFlash','Atténuer les flashes d’impact']]){const i=document.createElement('input');i.type='checkbox';i.checked=profile.settings[key];i.onchange=()=>{profile.settings[key]=i.checked;settings();save()};opt(label,i)}for(const [key,label,values]of [['text','Taille du texte',[[22,'22 px'],[24,'24 px'],[28,'28 px'],[32,'32 px']]],['difficulty','Difficulté', [['recruit','Découverte'],['normal','Normal'],['veteran','Vétéran'],['legend','Légende']]],['rounds','Manches à gagner',[[1,'1 manche'],[2,'2 manches'],[3,'3 manches']]],['finishers','Conclusions de combat',[['off','Désactivées'],['stylized','Stylisées'],['cinematic','Cinématiques']]]]){const sel=document.createElement('select');for(const [value,text] of values)sel.add(new Option(text,value));sel.value=String(profile.settings[key]);sel.onchange=()=>{profile.settings[key]=['text','rounds'].includes(key)?+sel.value:sel.value;settings();save()};opt(label,sel)}const p=document.createElement('p');p.textContent='Difficulté, manches, HUD et finishers sont fixés au lancement d’un parcours. Les options de lecture prennent effet immédiatement. Deux copies locales alternées protègent la reprise en cas de fichier endommagé.';box.append(p)},[{text:'Exporter',action:exportSave},{text:'Importer',action:()=>$('#importFile').click()},{text:'Fermer',primary:true,action:()=>{if(screen==='scene')renderScene()}}]);}
function exportSave(){const url=URL.createObjectURL(new Blob([C.envelope(D,profile,revision)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='CQC_Chroniques_056_progression.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
function importText(text){if(typeof text!=='string'||text.length>1000000)throw Error('Fichier trop volumineux');const slot=C.readSlot(D,text),next=C.checkpoint(D,slot.payload);dialogResume=false;if($('#modal').open)$('#modal').close();abort();profile=next;locateStory(profile.selected);save();settings();menu();toast('Progression importée. Aucun fichier des anciens modes n’a été modifié.');}
$('#importFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error('Fichier trop volumineux');importText(await f.text());}catch(err){toast('Import refusé : '+err.message);}e.target.value='';};
function drawScene(canvas,s,phase,index,p){if(window.CQC56_CINEMA){window.CQC56_CINEMA.draw(canvas,s,phase,index,p,{motion:profile.settings.motion,fighters:BY,stages:ST});return;}const c=canvas.getContext('2d'),card=['intro','outro'].includes(phase)?s[phase][p]:s.route[index],stage=ST[card.stage],time=profile.settings.motion?performance.now()/1000:0,cam=profile.settings.motion?Math.sin(time*.16)*95:0;A.drawStage(c,stage,time,cam,true);const portrait=canvas.clientWidth/canvas.clientHeight<.8;const two=['pre','post','defeat'].includes(phase);if(two){A.drawFighter(c,BY[s.uid],portrait?510:340,584,1,1.2,{time,guard:phase==='pre'});A.drawFighter(c,BY[s.route[index].opponent],portrait?810:1010,584,-1,1.2,{time,hit:phase==='post'});}else A.drawFighter(c,BY[s.uid],portrait?740:970,592,-1,1.6,{time,guard:false});c.fillStyle='#111b1217';c.fillRect(0,0,1280,720);}
function padFrame(t){if(t-lastPad<70)return;lastPad=t;let g;try{g=[...(navigator.getGamepads?.()||[])].find(x=>x?.connected);}catch{}const now=new Set();if(g){$('#inputMode').textContent='MANETTE STANDARD · A/J CONFIRMER · START PAUSE';g.buttons.forEach((b,i)=>{if(b.pressed)now.add(i)});if(g.axes[0]<-.5)now.add(14);if(g.axes[0]>.5)now.add(15);if(g.axes[1]<-.5)now.add(12);if(g.axes[1]>.5)now.add(13);}if(screen==='fight'&&!$('#modal').open&&pending?.started){const mapping={0:'KeyJ',1:'KeyK',2:'KeyI',3:'KeyU',4:'Space',5:'KeyO',6:'ShiftRight',7:'KeyL',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};for(const [b,key]of Object.entries(mapping))press(key,now.has(+b),'gamepad');if(now.has(9)&&!padPrevious.has(9))pauseDialog();}else{for(const [code,owners] of held)if(owners.has('gamepad'))press(code,false,'gamepad');if($('#modal').open&&$('#modal').classList.contains('art-modal')){
    const pressed=b=>now.has(b)&&!padPrevious.has(b);
    if(pressed(14))$('#artPrev').click();
    if(pressed(15))$('#artNext').click();
    if(pressed(0)||pressed(1))$('#modalActions button').click();
  }else if(!$('#modal').open){if(now.has(0)&&!padPrevious.has(0)){if(screen==='scene')advance();else if(screen==='menu')begin();}if(now.has(1)&&!padPrevious.has(1)&&screen!=='menu')quit();if(screen==='menu'&&t-lastNavigate>260&&[12,13,14,15].some(b=>now.has(b))){const list=filtered(),i=list.findIndex(f=>f.uid===profile.selected),n=Math.max(0,Math.min(list.length-1,i+(now.has(12)||now.has(14)?-1:1)));if(list[n]){page=Math.floor(n/PAGE);choose(list[n].uid);lastNavigate=t;}}}}padPrevious.clear();for(const b of now)padPrevious.add(b);}
function frame(t){if(t-lastDraw>65){lastDraw=t;if(screen==='menu'&&!$('#heroArt').hidden)drawScene($('#heroArt'),D.stories[profile.selected],'intro',0,0);else if(screen==='scene'){const v=current();if(v)drawScene($('#sceneArt'),v.s,v.phase,v.index,v.page);}}padFrame(t);requestAnimationFrame(frame);}
const fightCodes=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyI','KeyU','KeyO','Space','ShiftRight','KeyL','Enter']);addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea')||$('#modal').open)return;if(e.repeat&&e.code==='Escape')return;if(screen==='fight'){if(!pending?.started){if(e.code==='Escape'){e.preventDefault();cancelWait();}return;}if(e.code==='Escape'){e.preventDefault();pauseDialog();}else if(fightCodes.has(e.code)){e.preventDefault();press(e.code,true);}return;}if(e.code==='Escape'){e.preventDefault();quit();return;}if(screen==='scene'&&['Enter','Space'].includes(e.code)&&!e.repeat&&!e.target.closest('button')){e.preventDefault();advance();}});addEventListener('keyup',e=>{if(fightCodes.has(e.code))press(e.code,false);});addEventListener('blur',()=>{
  release();
  // Moving focus to the embedded game does not mean the player left this tab.
  if(document.activeElement===$('#engine')&&document.hasFocus())return;
  if(screen==='fight'&&pending?.started)pauseDialog();
});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(autoTimer);release();if(screen==='fight'&&pending?.started)pauseDialog();}else if(screen==='scene'&&!$('#modal').open)renderScene();});for(const b of $$('[data-key]')){const src='touch-'+b.dataset.key,up=e=>{press(b.dataset.key,false,src);b.classList.remove('held');if(e.pointerId!=null&&b.hasPointerCapture(e.pointerId))b.releasePointerCapture(e.pointerId)};b.onpointerdown=e=>{if($('#modal').open)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}b.classList.add('held');press(b.dataset.key,true,src)};b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up;}
$('#clearFilters').onclick=()=>{
  $('#search').value='';$('#filter').value='all';locateStory(profile.selected);renderMenu();$('#search').focus();
};
$('#beginBtn').onclick=()=>begin();$('#resumeBtn').onclick=resumeStory;$('#favoriteBtn').onclick=()=>{const u=profile.selected;profile.favorites=profile.favorites.includes(u)?profile.favorites.filter(x=>x!==u):[...profile.favorites,u];save();renderMenu()};$('#prevPage').onclick=()=>{page--;renderMenu()};$('#nextPage').onclick=()=>{page++;renderMenu()};$('#search').oninput=()=>{page=0;renderMenu()};$('#filter').onchange=()=>{page=0;renderMenu()};$('#nextBtn').onclick=advance;$('#prevBtn').onclick=()=>{const v=current();if(v&&['intro','outro'].includes(v.phase)&&v.page>0){if(replay)replay.page--;else{profile.active.page--;save();}renderScene();}};$('#loreBtn').onclick=()=>{const v=current();if(v)dialog('Repères · '+v.s.name,box=>{for(const [title,text]of [['Cadre du récit',v.s.continuity||v.s.status],['Ancrages dans la saga',v.s.anchor||v.s.group],['Lecture du récit',v.s.meta||'Récit original pour ce parcours.']]){const h=document.createElement('h3'),p=document.createElement('p');h.textContent=title;p.textContent=text;box.append(h,p)}},[{text:'Revenir au récit',primary:true,action:renderScene}]);};$('#illustrationBtn').onclick=showIllustration;$('#skipBtn').onclick=skip;$('#journalBtn').onclick=log;$('#mapBtn').onclick=routeMap;$('#galleryBtn').onclick=showGallery;$('#galleryBack').onclick=closeGallery;$('#gallerySearch').oninput=renderGallery;$('#exitBtn').onclick=quit;$('#optionsBtn').onclick=options;$('#pauseBtn').onclick=pauseDialog;$('#quitBtn').onclick=quit;
window.CQC_PASS17_CODEX_ORIGINALS?.mountChronicles(D,dialog);for(const g of D.groups)$('#filter').add(new Option(g.name,g.id));const q=new URLSearchParams(location.search);locateStory(Object.hasOwn(D.stories,q.get('uid'))?q.get('uid'):profile.selected);settings();renderMenu();if(loaded.recovered)toast('Copie de secours restaurée : la dernière sauvegarde était endommagée.');else if(loaded.errors.length)toast('Sauvegarde locale invalide. La version exportée peut être importée dans Options.');requestAnimationFrame(frame);
window.CQC56=window.CQC55={version:'0.56',data:D,core:C,snapshot:()=>({profile:snapshot(),screen,replay:replay?{...replay}:null,paused,pending:pending?{...pending}:null,ready,volatile,revision,diagnostics:{...diag}}),select:choose,begin,advance,menu,resume:resumeStory,showGallery,importText,exportSave,illustration:showIllustration,pause:pauseDialog,options};
})();
