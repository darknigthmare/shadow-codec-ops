import {bindMotionRoom} from './motion-room.js';
import {createSelectionMotion} from './selection-motion.js';
import {lookSheets} from './look-sheets.js';
import {SAVE_KEY,freshSave,sanitizeSave,profile,buildRoutes,encounterConfig,acceptResult,validMessage,ACT_NAMES} from './campaign.js';
const $=id=>document.getElementById(id);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const textOf=v=>typeof v==='string'?v:Array.isArray(v)?v.map(textOf).filter(Boolean).join(' · '):v&&typeof v==='object'?(v.text||v.description||v.name||v.summary||''):'';
const asset=p=>p?new URL('../../'+p,location.href).href:'';
const selection=createSelectionMotion(asset);
const imageOf=x=>x.sprite||x.backgroundAsset||x.asset||x.imageAsset||x.art?.asset||x.portrait||'';
const inputNames={light:'J',heavy:'K',low:'↓ + J',throw:'U',special:'I',specialDown:'↓ + I',specialForward:'AV + I',specialBack:'AR + I',super:'O',utility:'L'};
let data,save,routes,currentTab='stages',active=null,resultRun=null,storageOK=true,setupMode='cpu',story=null,loadTimer=null;
const all=()=>[...data.fighters,...data.enemies,...data.bosses,...data.stages,...data.props,...data.projectiles];
// A cosmetic choice belongs to the exact agent and side. Campaign progress
// stays in its own save and does not change when choosing an outfit.
const outfitKey='cqc.veilbreak.outfits.v1';
const wardrobe=new Map();
function readOutfits(){
 try{
  const saved=JSON.parse(localStorage.getItem(outfitKey)||'{}');
  for(const f of data.fighters)for(const side of [0,1]){
   const key=side+':'+f.id;
   if(f.costumes.some(c=>c.id===saved?.[key]&&c.sprite))wardrobe.set(key,saved[key]);
  }
 }catch{/* A corrupt local preference must never block the game. */}
}
function outfit(f,side=0){
 if(!f?.costumes?.length)return null;
 return f.costumes.find(c=>c.id===wardrobe.get(side+':'+f.id)&&c.sprite)||f.costumes[0];
}
function chooseOutfit(f,side,id){
 if(!f?.costumes?.some(c=>c.id===id&&c.sprite))return;
 wardrobe.set(side+':'+f.id,id);
 try{localStorage.setItem(outfitKey,JSON.stringify(Object.fromEntries(wardrobe)));}catch{/* Session only. */}
}
function fillOutfits(select,f,side){
 const current=outfit(f,side);
 if(!current)return;
 if(select.dataset.fighter!==f.id){
  select.replaceChildren(...f.costumes.filter(c=>c.sprite).map(c=>new Option(c.name,c.id)));
  select.dataset.fighter=f.id;
 }
 select.value=current.id;
}
// Roving focus keeps each illustrated strip one Tab stop. Direction keys
// select within it, while native selects remain available for direct access.
function navigateStrip(strip,columns=0){
 strip.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  const buttons=[...strip.querySelectorAll('button')],at=buttons.indexOf(event.target);
  if(at<0)return;
  const stride=columns||getComputedStyle(strip).gridTemplateColumns.split(' ').length;
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-stride,ArrowDown:stride,
   Home:-at,End:buttons.length-1-at}[event.key];
  if(step===undefined)return;
  event.preventDefault();
  const button=buttons[(at+step+buttons.length)%buttons.length];
  button.focus({preventScroll:true});
  button.scrollIntoView({block:'nearest',behavior:'instant'});
  button.click();
 });
}
function highlight(strip,current){
 for(const [index,b] of [...strip.children].entries()){
  const on=index===current;
  b.setAttribute('aria-pressed',String(on));
  b.tabIndex=on?0:-1;
 }
}
const numberOf=n=>String(n).padStart(2,'0');
let previewReserve=false;
function onDisplay(){
 return save.duo&&previewReserve?data.fighters.find(f=>f.id===save.reserve):selected();
}
function selectAgent(id){
 const swap=save.duo&&save.reserve===id;
 if(save.reserve===id)save.reserve=save.selected;
 save.selected=id;
 previewReserve=false;
 syncSelection(swap?'swap':undefined);
}
function bindField(){
 const deck=$('agentDeck');
 deck.innerHTML=data.fighters.map(f=>
  '<button type="button" aria-label="'+escape(f.name)+'" data-pick="'+escape(f.id)+'"><img alt="" decoding="async" src="'+escape(asset(f.portrait))+'"><span>'+escape(f.name)+'</span></button>'
 ).join('');
 deck.onclick=e=>{
  const button=e.target.closest('button');
  if(button)selectAgent(button.dataset.pick);
 };
 navigateStrip(deck,5);
 navigateStrip($('lookDeck'));
 $('lookDeck').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  chooseOutfit(onDisplay(),0,b.dataset.look);
  refreshOutfits();
 };
 $('lookLead').onclick=()=>{previewReserve=false;refreshOutfits();};
 $('lookReserve').onclick=()=>{previewReserve=true;refreshOutfits();};
 $('swapTeam').onclick=()=>{
  if(!save.duo)return;
  [save.selected,save.reserve]=[save.reserve,save.selected];
  previewReserve=false;
  syncSelection('swap');
 };
 $('heroDetails').onclick=()=>details(onDisplay().id);
 bindMotionRoom({asset,prefersStill:selection.reduced,view(){
   const agent=onDisplay();
   const sector=Math.floor(profile(save,selected().id).campaign/2);
   return {agent,look:outfit(agent),stage:data.stages[Math.min(data.stages.length-1,sector)]};
 },equip(agent,id){chooseOutfit(agent,0,id);refreshOutfits();}});
 const mount=$('heroFighter').parentElement;
 new ResizeObserver(()=>fitHero()).observe(mount);
 $('heroFighter').addEventListener('load',()=>fitHero());
}
function displayLooks(agent,look){
 const strip=$('lookDeck'),available=agent.costumes.filter(c=>c.sprite);
 if(strip.dataset.agent!==agent.id){
  strip.dataset.agent=agent.id;
  // One small request per agent. Resolve by costume ID even after a reorder.
  const sheet=lookSheets[agent.id];
  strip.replaceChildren(...available.map((c,i)=>{
   const button=document.createElement('button'),img=new Image(),label=document.createElement('span');
   button.type='button';
   button.dataset.look=c.id;
   button.setAttribute('aria-label',c.name);
   button.title=c.name;
   img.alt='';
   const cell=sheet?.ids.indexOf(c.id)??-1;
   if(cell>=0){
    img.className='look-sheet';
    img.style.width=(sheet.ids.length*100)+'%';
    img.style.transform='translateX('+(-100*cell/sheet.ids.length)+'%)';
    img.onerror=()=>{
     img.onerror=null;
     img.className='';
     img.removeAttribute('style');
     img.src=asset(c.sprite);
    };
    img.src=asset(sheet.file);
   }else img.src=asset(c.sprite);
   label.textContent=numberOf(i+1);
   button.append(img,label);
   return button;
  }));
 }
 const index=available.indexOf(look);
 highlight(strip,index);
 $('lookTitle').textContent=look.name;
 $('lookCounter').textContent=numberOf(index+1)+' / '+numberOf(available.length);
 $('lookTarget').hidden=!save.duo;
 $('lookLead').setAttribute('aria-pressed',String(!previewReserve));
 $('lookReserve').setAttribute('aria-pressed',String(previewReserve));
}
function refreshOutfits(reason){
 if(!save.duo)previewReserve=false;
 const lead=selected(),reserve=data.fighters.find(f=>f.id===save.reserve);
 fillOutfits($('leadOutfit'),lead,0);
 fillOutfits($('reserveOutfit'),reserve,0);
 $('reserveOutfitLabel').hidden=!save.duo;
 showArt($('leadOutfitArt'),outfit(lead).sprite);
 if(save.duo)showArt($('reserveOutfitArt'),outfit(reserve).sprite);
 const f=onDisplay(),current=outfit(f);
 $('heroPosition').textContent=(previewReserve?'Réserve':'Première ligne')+' / '+numberOf(data.fighters.indexOf(f)+1);
 $('heroName').textContent=f.name;
 $('heroRealName').textContent=f.realName;
 $('heroRole').textContent=f.role;
 $('heroFighter').alt=f.name+' · '+current.name;
 selection.show($('heroFighter'),{agent:f,look:current,path:current.sprite,reason,fit:fitHero});
 displayLooks(f,current);
 highlight($('agentDeck'),data.fighters.indexOf(lead));
 for(const b of $('agentDeck').children)b.classList.toggle('support',save.duo&&b.dataset.pick===save.reserve);
}
function renderMission(f){
 const p=profile(save,f.id),last=endingAvailable(f);
 const index=Math.min(data.stages.length-1,Math.floor(p.campaign/2)),stage=data.stages[index];
 $('missionSector').textContent=last?'Opération terminée':('Acte '+numberOf(stage.act)+' / secteur '+numberOf(index+1)+' · '+(p.campaign%2?'Boss':'Infiltration'));
 $('operationTitle').textContent=stage.name;
 showArt($('fieldStage'),stage.backgroundAsset);
 $('storyName').textContent=f.name;
 $('continueCampaign').innerHTML=(last?'Lire le dénouement':p.campaign?'Reprendre l’opération':'Ouvrir l’opération')+' <span>→</span>';
}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));storageOK=true;}catch{storageOK=false;}renderStatus();}
function renderStatus(){if(!save)return;const p=profile(save,save.selected);$('saveStatus').textContent=storageOK?'Progression personnelle · sauvegarde automatique':'Sauvegarde locale indisponible · progression conservée pour cette session';$('campaignCount').textContent=p.campaign+' / 40 rencontres';$('bossCount').textContent='Boss rush · '+p.bossrush+' / 20';}
function selected(){return data.fighters.find(f=>f.id===save.selected);}
function syncSelection(reason){
 const f=selected();if(!f)return;
 $('fighterSelect').value=f.id;
 if(save.reserve===f.id)save.reserve=data.fighters.find(x=>x.id!==f.id).id;
 $('reserveSelect').value=save.reserve;
 for(const o of $('reserveSelect').options)o.disabled=o.value===f.id;
 $('reserveSelect').disabled=!save.duo;$('duoToggle').checked=save.duo;$('difficultySelect').value=save.difficulty;
 refreshOutfits(reason);renderMission(f);persist();
 if(currentTab==='stages'){
  if(!$('catalog').querySelector('.stage-card'))renderCatalog();
  else updateSectors();
 }
}
function option(x){return '<option value="'+escape(x.id)+'">'+escape(x.name)+'</option>';}
function updateSectors(){
 const progress=profile(save,save.selected).campaign;
 for(const b of $('catalog').querySelectorAll('[data-stage]')){
  const index=Number(b.dataset.stage),at=index*2,done=progress>at+1;
  b.disabled=at>progress;
  b.closest('.stage-card').classList.toggle('current',Math.floor(progress/2)===index);
  b.innerHTML=(b.disabled?'EN ATTENTE':done?'REJOUER LE SECTEUR':progress===at+1?'AFFRONTER LE BOSS':'ENTRER EN OPÉRATION')+' <span>'+(done?'✓':b.disabled?'—':'→')+'</span>';
 }
}
function renderCatalog(){
 if(!data)return;const c=$('catalog');c.setAttribute('aria-labelledby','tab-'+currentTab);
 if(currentTab==='stages'){
  const actNames=data.campaign?.acts?.map(a=>a.name)||ACT_NAMES;
  c.innerHTML=actNames.map((name,act)=>{
   const cards=data.stages.slice(act*5,act*5+5).map((s,j)=>{
    const i=act*5+j,boss=data.bosses.find(b=>b.id===s.boss_id);
    return '<article class="stage-card"><div class="stage-image"><img src="'+escape(asset(imageOf(s)))+'" alt="'+escape(s.name)+'" loading="lazy" decoding="async" width="1536" height="1024"><span class="stage-number">'+numberOf(i+1)+'</span></div>'+
     '<div class="stage-info"><h4>'+escape(s.name)+'</h4><p>'+escape(boss?.name||'Cible de secteur')+'</p><button class="stage-action" data-stage="'+i+'"></button></div>'+
     '<button class="stage-details" data-detail="'+escape(s.id)+'" aria-label="Dossier : '+escape(s.name)+'">+</button></article>';
   }).join('');
   return '<div class="act-title"><small>ACTE '+numberOf(act+1)+'</small><h3>'+escape(name)+'</h3></div><div class="stage-grid">'+cards+'</div>';
  }).join('');
  updateSectors();
 }else{
  const items=currentTab==='arsenal'?[...data.props,...data.projectiles]:data[currentTab];
  c.innerHTML='<div class="roster-grid '+(currentTab==='arsenal'?'arsenal-grid':'')+'">'+items.map(x=>'<button class="roster-card" data-detail="'+escape(x.id)+'">'+(imageOf(x)?'<img class="'+(x.portrait?'roster-portrait':'')+'" src="'+escape(asset(x.portrait||imageOf(x)))+'" alt="'+escape(x.name)+'" loading="lazy" decoding="async" width="1024" height="1536">':'<div class="technical-art"><span>DOSSIER TECHNIQUE</span><small>Illustration non disponible</small></div>')+'<div><h3>'+escape(x.name)+'</h3><p>'+escape(textOf(x.role||x.function||x.combat?.role||x.category||x.type||'Équipement de terrain'))+'</p></div></button>').join('')+'</div>';
 }
}
function showTab(name,focus=false){if(!['stages','fighters','enemies','bosses','arsenal'].includes(name))return;currentTab=name;document.querySelectorAll('[data-tab]').forEach(b=>{const on=b.dataset.tab===name;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;if(on&&focus)b.focus();});renderCatalog();}
function list(title,values){const rows=(Array.isArray(values)?values:[values]).map(textOf).filter(Boolean);return rows.length?'<h3>'+escape(title)+'</h3><ul class="detail-list">'+rows.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ul>':'';}
function endingAvailable(fighter){
 return save.profiles[fighter.id]?.campaign===routes.campaign.length;
}
function rivalDialogue(fighter){
 const rival=fighter.story?.rival;
 const peer=data.fighters.find(f=>f.id===rival?.fighter_id);
 if(!peer||!rival.dialogue?.length)return '';
 const lines=rival.dialogue.map(({speaker,text})=>{
  // The other agent may open the exchange.
  const self=speaker===fighter.realName.split(' ')[0];
  return '<li class="'+(self?'agent':'peer')+'"><img loading="lazy" src="'+escape(asset((self?fighter:peer).portrait))+'" alt=""><div><strong>'+escape(speaker)+'</strong><p>'+escape(text)+'</p></div></li>';
 }).join('');
 return '<details class="rivalry"><summary>Face à '+escape(peer.name)+'</summary><ol>'+lines+'</ol></details>';
}
let gallerySound,galleryPlayer;
function reviewScene(shot){
 if(!shot)return;
 if(!galleryPlayer){
  gallerySound=window.VeilbreakAudio.create();
  galleryPlayer=window.VeilbreakFinale.create({
   assetURL:asset,sound:gallerySound,reduced:()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return true;
    try{
     const s=JSON.parse(localStorage.getItem('cqc-v044-profile'))?.settings||JSON.parse(localStorage.getItem('cqc-v044-shell'));
     return s?.reducedMotion===true||s?.motion===false;
    }catch{return false;}
   }
  });
 }
 gallerySound.unlock();
 galleryPlayer.play({...shot,preview:true});
}
function victoryGallery(agent){
 const block=$('dossierContent').querySelector('.victory-dossier');
 if(!block)return;
 const toggle=block.querySelector('[data-target]');
 let machine=false;
 toggle.onclick=()=>{
  machine=!machine;
  toggle.setAttribute('aria-pressed',String(machine));
  toggle.textContent=machine?'Cible · Machine':'Cible · Agent';
 };
 const controls=block.querySelector('.victory-settings');
 controls.prepend(window.VeilbreakFinale.selector(agent,0));
 for(const [index,n] of agent.neutralisations.entries()){
  const b=document.createElement('button');
  b.type='button';b.dataset.plate=String(index);b.textContent=numberOf(index+1)+' / '+n.name;
  b.setAttribute('aria-label','Aperçu de '+n.name);
  b.onclick=()=>{
   const foe=machine?data.bosses.find(f=>f.visual.kind==='machine'):data.fighters.find(f=>f.id!==agent.id);
   reviewScene(window.VeilbreakFinale.plan(agent,foe,index));
  };
  block.append(b);
 }
}
function bindFinalReplay(result,run){
 const button=$('reviewFinale');
 button.hidden=true;button.onclick=null;
 const clip=result?.clip;
 if(!clip||![0,1].includes(result.winner)||!Number.isInteger(clip.index))return;
 const {fighterId,reserveId,opponentId,opponentReserveId,duo}=run.config;
 const pair=(a,b)=>duo?[a,b]:[a];
 const sides=[pair(fighterId,reserveId),pair(opponentId,opponentReserveId)];
 if(!sides[result.winner].includes(clip.winner)||!sides[1-result.winner].includes(clip.foe))return;
 const agent=data.fighters.find(f=>f.id===clip.winner),other=all().find(f=>f.id===clip.foe);
 const shot=window.VeilbreakFinale.plan(agent,other,clip.index,result.winner);
 if(!shot)return;
 button.hidden=false;
 button.textContent='Revoir · '+shot.action.name;
 button.onclick=()=>reviewScene(shot);
}
function details(id){
 const x=all().find(x=>x.id===id);if(!x)return;const playable=data.fighters.includes(x),stage=data.stages.includes(x);
 const narrative=textOf(x.biography||x.description||x.loreFunction||x.narrativeRole||x.function||x.visualBrief);
 const moves=x.combat?.moves,resource=x.combat?.resource;
 let body='<div class="dossier-layout">'+(imageOf(x)?'<img class="dossier-art '+(stage?'stage-art':'')+'" src="'+escape(asset(imageOf(x)))+'" alt="'+escape(x.name)+'">':'<div class="technical-art dossier-art"><span>DOSSIER TECHNIQUE</span><small>Illustration non disponible</small></div>')+'<div class="dossier-copy"><p class="eyebrow">'+(playable?'AGENT ORIGINAL':stage?'ZONE D’OPÉRATION':data.bosses.includes(x)?'CIBLE PRIORITAIRE':data.enemies.includes(x)?'UNITÉ ADVERSE':'ARSENAL')+'</p><h2>'+escape(x.name)+'</h2>';
 if(x.portrait)body+='<img class="dossier-portrait" alt="" src="'+escape(asset(x.portrait))+'">';
 if(x.dossierEmblem)body+='<div class="dossier-emblem"><img alt="'+escape(x.dossierEmblem.alt)+'" src="'+escape(asset(x.dossierEmblem.asset))+'">'+escape(x.dossierEmblem.title)+'</div>';
 if(x.loreHeightMeters)body+='<span class="detail-tag">Hauteur · '+x.loreHeightMeters.toLocaleString('fr-FR')+' m</span>';
 if(x.realName)body+='<span class="detail-tag">'+escape(x.realName)+(x.age?' · '+x.age+' ans':'')+'</span>';
 if(x.role)body+='<span class="detail-tag">'+escape(x.role)+'</span>';
 body+='<p>'+escape(narrative)+'</p>';
 if(playable){
  const ending=endingAvailable(x)?'<button class="outline" data-story="'+escape(id)+'" data-chapter="ending">Lire le dénouement</button>':'';
  body+='<div class="dossier-actions"><button class="primary" data-select="'+escape(id)+'">Choisir '+escape(x.name)+' →</button><button class="outline" data-story="'+escape(id)+'" data-chapter="intro">Lire son dossier</button>'+ending+'</div>';
  body+='<div class="victory-dossier"><h3>Neutralisations</h3><div class="victory-settings"><button type="button" data-target aria-pressed="false">Cible · Agent</button></div><p>Choisissez une séquence pour la voir. Le réglage de victoire s’applique à J1.</p></div>'+rivalDialogue(x);
 }
 if(stage)body+=list('Objectif',x.campaignObjective)+list('Lecture du terrain',x.hazardPolicy);
 if(x.counterplay)body+=list('Contre-mesures',x.counterplay);
 if(x.combat?.limitations)body+=list('Points de vigilance',x.combat.limitations);
 if(x.loadout)body+=list('Équipement',x.loadout);
 if(resource)body+='<h3>'+escape(resource.name||'Ressource')+'</h3><p>'+escape(resource.description||resource.label||resource.kind)+' · Capacité '+escape(resource.max)+'</p>';
 if(moves)body+='<div class="moves"><h3>Répertoire de combat</h3>'+Object.entries(moves).map(([slot,m])=>'<div class="move"><kbd>'+escape(inputNames[slot]||slot)+'</kbd><div><strong>'+escape(m.name)+'</strong><small>'+escape(m.kind)+' · '+escape(m.damage||0)+' dégâts · '+escape(m.startup)+' / '+escape(m.active)+' / '+escape(m.recovery)+' frames'+(m.cost?' · coût '+m.cost:'')+(m.meter?' · jauge '+m.meter:'')+'</small></div></div>').join('')+'</div>';
 if(x.mechanics)body+=list('Lecture du boss',x.mechanics);
 body+='</div></div>';$('dossierContent').innerHTML=body;
 if(playable)victoryGallery(x);
 if(data.props.includes(x))window.VeilbreakProps.mount($('dossierContent'),x,selection.reduced);
 if(data.projectiles.includes(x))window.VeilbreakFlight.mount($('dossierContent'),x);
 $('dossierDialog').showModal();$('dossierDialog').scrollTop=0;
}
function showAbout(){
 $('dossierContent').innerHTML='<div class="dossier-copy"><p class="eyebrow">CQC / OPÉRATIONS ORIGINALES</p><h2>VEILBREAK.</h2><p>La dette des soldats est une extension originale du projet CQC, située à Port Nacre en 2016. Elle met en scène des personnages, lieux, ennemis et machines créés pour cette histoire. Elle ne revendique aucun statut officiel ou canonique.</p><p>Ses thèmes : la dépendance aux systèmes de maintenance, le travail militaire sous contrat et le droit de disposer de son propre corps. Les événements restent locaux ; ils ne ressuscitent aucun personnage et ne remplacent aucun événement de la saga.</p><h3>Dans cette version</h3><ul class="detail-list"><li>10 agents jouables, 20 zones, 20 unités ennemies, 20 boss.</li><li>40 rencontres de campagne et un parcours séparé de 20 boss, avec progression personnelle par agent.</li><li>Combat libre, entraînement et équipe 2v2 : tag, assist vulnérable, ressources séparées et relève après K.-O.</li><li>Portraits de sélection, effets de combat et décors à cinq plans de parallaxe.</li><li>Chaque agent a son récit illustré et un échange avec un rival. Son dénouement se débloque à la fin de sa campagne. Les fiches de combat donnent accès aux séquences illustrées de victoire. La pose en combat suit la tenue choisie, les illustrations de dossier montrent la tenue de service.</li></ul><h3>Commandes</h3><p>Les commandes de chaque joueur, les options d’entraînement et la pause sont accessibles pendant le combat. Les quatre spéciaux utilisent I avec la direction choisie. Une réserve devient disponible lorsque l’équipe 2v2 est activée.</p><h3>Repères d’univers</h3><ul class="source-links"><li><a href="https://www.konami.com/mg/history/jp/ja/mgs4" target="_blank" rel="noopener">KONAMI · Metal Gear Solid 4</a></li><li><a href="https://www.konami.com/mg/archive/mgr/jp/story/" target="_blank" rel="noopener">KONAMI · Metal Gear Rising</a></li><li><a href="https://www.platinumgames.com/official-blog/article/4527" target="_blank" rel="noopener">PlatinumGames · Staying True to Metal Gear</a></li></ul><p class="small-print">Conception originale et intégration : projet MGS Codec Simulator / CQC. Illustrations produites avec ImageGen, références conservées dans le suivi du projet. Les marques et personnages officiels appartiennent à leurs ayants droit.</p></div>';$('dossierDialog').showModal();
}
// Bookmarks are separate from encounter progress and never carry a launch callback.
const bookmarks=new Map();
function markStory(key,id){
 bookmarks.set(key,id);
 try{
  if(id)localStorage.setItem(key,id);
  else localStorage.removeItem(key);
 }catch{/* The session bookmark still works. */}
}
function openStory(fighter,kind='intro',onDone=null){
 if(story||!fighter||!(kind==='intro'||kind==='ending'&&endingAvailable(fighter)))return;
 const scenes=fighter.story?.[kind];
 if(!Array.isArray(scenes)||!scenes.length){onDone?.();return;}
 const key='cqc.veilbreak.story.v1.'+fighter.id+'.'+kind;
 let bookmark=bookmarks.get(key);
 if(bookmark===undefined)try{bookmark=localStorage.getItem(key);}catch{/* Fresh read. */}
 const index=Math.max(0,scenes.findIndex(s=>s.id===bookmark));
 story={fighter,kind,scenes,index,key,onDone,frames:new Map()};
 $('storyChapter').textContent=kind==='ending'?'Après l’opération':'Dossier personnel';
 $('storyTitle').textContent=fighter.name;
 renderStory();
 $('storyDialog').showModal();
 if(kind==='ending')window.VeilbreakStoryMusic?.open?.(fighter.id);
}
function storyFrame(reader,scene,priority){
 if(!scene.imageAsset)return Promise.resolve(null);
 if(!reader.frames.has(scene.id)){
  const image=new Image();
  image.alt=scene.imageBrief?.split(';')[0]||'';
  image.fetchPriority=priority;
  image.src=asset(scene.imageAsset);
  reader.frames.set(scene.id,image.decode().then(()=>image,()=>null));
 }
 return reader.frames.get(scene.id);
}
function renderStory(){
 const reader=story,{index,scenes}=reader,scene=scenes[index];
 const art=$('storyArt'),next=$('storyNext'),prev=$('storyPrev');
 const last=index===scenes.length-1;
 markStory(reader.key,scene.id);
 $('storyCount').textContent='Scène '+(index+1)+' / '+scenes.length;
 $('storyTrack').style.setProperty('--progress',100*(index+1)/scenes.length+'%');
 $('storyText').textContent=scene.text;
 $('storyText').parentElement.scrollTop=0;
 $('storyAction').textContent=last?(reader.onDone?'Entrer en combat':'Terminer'):'Scène suivante';
 if(last)next.removeAttribute('aria-keyshortcuts');
 else next.setAttribute('aria-keyshortcuts','ArrowRight');
 if(index===0&&document.activeElement===prev)next.focus({preventScroll:true});
 prev.disabled=index===0;

 // Keep a fixed frame while decoding. No fallback illustration, stale scene or broken image.
 art.replaceChildren();
 art.setAttribute('aria-busy','true');
 storyFrame(reader,scene,'high').then(image=>{
  if(story!==reader||reader.index!==index)return;
  art.setAttribute('aria-busy','false');
  if(image)art.replaceChildren(image);
  else{
   const notice=document.createElement('span');
   notice.textContent='Illustration indisponible';
   art.replaceChildren(notice);
  }
 });
 for(const adjacent of [scenes[index+1],scenes[index-1]]){
  if(adjacent)storyFrame(reader,adjacent,'low');
 }
}
function turnPage(direction){
 if(!story||!story.scenes[story.index+direction])return;
 story.index+=direction;
 renderStory();
}
function closeStory(finished=false,gesture){
 const reader=story;
 if(!reader)return;
 story=null;
 $('storyDialog').close();
 if(reader.kind==='ending')window.VeilbreakStoryMusic?.close?.();
 $('storyArt').replaceChildren();
 if(!finished)return;
 markStory(reader.key,null);
 profile(save,reader.fighter.id)[reader.kind]=true;
 persist();
 reader.onDone?.(gesture);
}
function bindStory(){
 const dialog=$('storyDialog'),art=$('storyArt');
 $('storyClose').onclick=()=>closeStory();
 $('storyPrev').onclick=()=>turnPage(-1);
 $('storyNext').onclick=e=>{
  if(!story)return;
  if(story.index===story.scenes.length-1)closeStory(true,e);
  else turnPage(1);
 };
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeStory();});
 dialog.addEventListener('close',()=>{if(!dialog.open)closeStory();});
 dialog.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();
  if(!e.repeat)turnPage(e.key==='ArrowRight'?1:-1);
 });
 // A swipe may turn a page, but cannot finish a chapter or launch a fight.
 art.onpointerdown=e=>{
  if(story&&e.isPrimary&&e.pointerType==='touch')story.touch={pointerId:e.pointerId,x:e.clientX,y:e.clientY};
 };
 art.onpointercancel=()=>{if(story)story.touch=null;};
 art.onpointerup=e=>{
  const start=story?.touch;
  if(!start||start.pointerId!==e.pointerId)return;
  story.touch=null;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.5))turnPage(dx<0?1:-1);
 };
}
function startRoute(mode,index,gesture){
 if(!routes[mode])return;
 const p=profile(save,save.selected),max=routes[mode].length;
 if(index===undefined)index=p[mode];
 if(index>=max){if(mode==='campaign')openStory(selected(),'ending');else{showTab('bosses');$('archiveTitle').scrollIntoView();}return;}
 if(!Number.isInteger(index)||index<0||index>p[mode])return;
 const begin=e=>launch(mode,index,{},e);
 if(mode==='campaign'&&index===0&&!p.intro)openStory(selected(),'intro',begin);else begin(gesture);
}
// Keep only the last requested illustration when advancing rapidly through sectors.
function showArt(img,path){
 const src=asset(path);
 if(img.dataset.requested===src)return;
 img.dataset.requested=src;
 const candidate=new Image();
 const ready=()=>{
  if(img.dataset.requested!==src)return;
  img.src=src;
  img.style.visibility='visible';
 };
 const failed=()=>{
  if(img.dataset.requested!==src)return;
  img.style.visibility='hidden';
  img.removeAttribute('src');
  delete img.dataset.requested;
 };
 candidate.src=src;
 candidate.decode().then(ready,failed);
}
// Fit the widest stance of this agent, then align every costume to its
// support point. Transparent PNG margins never move the soles or centre.
function fitPose(img,costume,boxWidth,baseline,mirror=false,source=img){
 const owner=data.fighters.find(f=>f.costumes.includes(costume));
 const span=Math.max(...owner.costumes.filter(c=>c.sprite).map(c=>
  2*Math.max(c.pivot,1-c.pivot)*c.bounds[2]/c.bounds[3]));
 const [x,y,bw,bh]=costume.bounds;
 const scale=Math.max(0,Math.min(baseline-4,boxWidth/span))/bh;
 const anchor=(x+costume.pivot*bw)*scale;
 const left=boxWidth*.5-(mirror?source.naturalWidth*scale-anchor:anchor);
 Object.assign(img.style,{width:source.naturalWidth*scale+'px',height:source.naturalHeight*scale+'px',left:left+'px',top:baseline-(y+bh)*scale+'px'});
 return {height:bh*scale,baseline,mirror};
}
function fitHero(source){
 const img=$('heroFighter'),box=img.parentElement;
 if(img.classList.contains('portrait-only')||(!source&&(!img.naturalWidth||img.currentSrc!==img.dataset.requested)))return;
 return fitPose(img,outfit(onDisplay()),box.clientWidth,box.clientHeight,false,source);
}
const previewOutfits=new WeakMap();
function fitPreview(img,source){
 const c=previewOutfits.get(img);
 if(!c||img.classList.contains('portrait-only')){for(const key of ['width','height','left','top'])img.style[key]='';return;}
 if(!source&&(!img.naturalWidth || img.currentSrc!==img.dataset.requested))return;
 const side=img.parentElement, w=side.clientWidth, h=side.clientHeight;
 const base=h-side.querySelector('strong').offsetHeight+4;
 return fitPose(img,c,w,base,side.classList.contains('rival'),source);
}
const fitOnResize=new ResizeObserver(items=>items.forEach(item=>fitPreview(item.target.querySelector('img'))));
for(const side of document.querySelectorAll('.match-side')){
 fitOnResize.observe(side);
 const img=side.querySelector('img');
 img.addEventListener('load',()=>fitPreview(img));
}
let rivalReserve=null;
function previewMatch(reason){
 const rival=all().find(f=>f.id===$('opponentSelect').value),lead=selected();
 const stage=data.stages[$('stageSelect').selectedIndex];
 const index=String($('stageSelect').selectedIndex+1).padStart(2,'0');
 $('previewAct').textContent='CARTE · ACTE '+stage.act+' / SECTEUR '+index;
 $('previewLocation').textContent=stage.name;
 showArt($('previewStage'),stage.backgroundAsset);
 fillOutfits($('matchLeadOutfit'),lead,0);
 fillOutfits($('matchRivalOutfit'),rival,1);
 $('matchRivalLabel').hidden=!rival.costumes?.length;
 $('opponentScale').hidden=!rival.loreHeightMeters;
 $('damageContract').hidden=rival.visual?.kind!=='machine';
 if($('damageContract').hidden)$('machineDamage').checked=false;
 $('opponentScale').textContent=rival.loreHeightMeters?'HAUTEUR  /  '+rival.loreHeightMeters.toLocaleString('fr-FR')+' m':'';
 const playable=data.fighters.includes(rival);
 if(!playable)rivalReserve=null;
 else if(!rivalReserve||rivalReserve===rival.id)rivalReserve=data.fighters.find(f=>f.id!==rival.id&&f.id!==lead.id).id;
 for(const [fighter,img,name] of [[lead,'previewLead','leadName'],[rival,'previewRival','rivalName']]){
  $(name).textContent=fighter.name;
  const second=img==='previewRival',who=second?'J2':'J1',costume=outfit(fighter,second?1:0);
  const reserve=save.duo&&data.fighters.find(f=>f.id===(second?rivalReserve:save.reserve));
  const note=$(second?'rivalBackup':'leadBackup'),pick=$(second?'pickRival':'pickLead');
  note.hidden=!reserve;
  note.textContent=reserve?'⇄ '+reserve.name:'';
  pick.setAttribute('aria-label','Choisir un agent '+who+' · '+fighter.name+(reserve?' · Réserve '+reserve.name:''));
  selection.show($(img),{agent:fighter,look:costume,path:costume?.sprite||fighter.sprite||fighter.portrait,
   reason:reason?.side===Number(second)?reason.type:undefined,fit:source=>{
    previewOutfits.set($(img),costume);
    $(img).classList.toggle('unit',!!costume||!!fighter.sprite);
    $(img).classList.toggle('outfit',!!costume);
    return fitPreview($(img),source);
   }});
 }
}
// Edit a draft so Escape, the close control and a cancelled touch leave
// the saved team untouched. The two sides retain independent wardrobes.
function bindAgentPicker(){
 const dialog=$('agentPicker'),deck=$('pickDeck');
 let side=0,slot=0,ids=[],initial=[];
 const byId=id=>data.fighters.find(f=>f.id===id);
 deck.replaceChildren(...[...$('agentDeck').children].map(original=>{
  const b=original.cloneNode(true);
  b.dataset.choice=b.dataset.pick;
  delete b.dataset.pick;
  return b;
 }));
 function paint(){
  const agent=byId(ids[slot]);
  $('pickName').textContent=agent.name+' · '+outfit(agent,side).name;
  $('pickCrew').hidden=!save.duo;
  for(const [index,b] of [$('pickFront'),$('pickReserve')].entries()){
   b.setAttribute('aria-pressed',String(index===slot));
   b.textContent=(index?'Réserve':'En tête')+' · '+byId(ids[index]).name;
  }
  highlight(deck,data.fighters.indexOf(agent));
  for(const b of deck.children)b.classList.toggle('support',save.duo&&b.dataset.choice===ids[1-slot]);
 }
 function open(which){
  side=which;slot=0;
  const rivalId=$('opponentSelect').value;
  const lead=side?(byId(rivalId)?.id||data.fighters.find(f=>f.id!==save.selected).id):save.selected;
  const backup=side?rivalReserve:save.reserve;
  ids=[lead,backup&&backup!==lead?backup:data.fighters.find(f=>f.id!==lead).id];
  initial=ids.slice();
  $('pickSide').textContent='EFFECTIF / J'+(side+1);
  $('pickTitle').textContent=save.duo?'Composer l’équipe':'Choisir un agent';
  paint();
  dialog.showModal();
  deck.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 $('pickLead').onclick=()=>open(0);
 $('pickRival').onclick=()=>open(1);
 $('pickFront').onclick=()=>{slot=0;paint();};
 $('pickReserve').onclick=()=>{slot=1;paint();};
 $('pickSwap').onclick=()=>{ids.reverse();slot=0;paint();};
 navigateStrip(deck,5);
 deck.onclick=e=>{
  const id=e.target.closest('button')?.dataset.choice;
  if(!id)return;
  if(ids[1-slot]===id)ids.reverse();
  else ids[slot]=id;
  paint();
 };
 $('pickApply').onclick=()=>{
  const swapped=save.duo&&initial[1]===ids[0]&&initial[0]===ids[1];
  const type=swapped?'swap':undefined;
  dialog.close();
  if(side){
   $('opponentSelect').value=ids[0];rivalReserve=ids[1];
  }else{
   [save.selected,save.reserve]=ids;previewReserve=false;
   syncSelection(type);
  }
  previewMatch({side,type});
 };
}
function cycleStage(step){
 const menu=$('stageSelect');
 menu.selectedIndex=(menu.selectedIndex+step+data.stages.length)%data.stages.length;
 previewMatch();
}
// The sector chooser is a draft. Escape returns without changing the match.
let pendingStage=0;
function inspectStage(index){
 const sites=data.stages,stage=sites[index];
 if(!stage)return;
 pendingStage=index;
 const act=Math.floor(index/5),strip=$('terrainSites');
 if(strip.dataset.act!==String(act)){
  strip.dataset.act=String(act);
  strip.innerHTML=sites.slice(act*5,act*5+5).map((s,i)=>
   '<button type="button" aria-label="'+escape(s.name)+'" data-site="'+(act*5+i)+'" title="'+escape(s.name)+'"><img alt="" decoding="async" fetchpriority="low" src="'+escape(asset(s.backgroundAsset))+'"><span>'+numberOf(act*5+i+1)+'</span></button>'
  ).join('');
 }
 highlight($('terrainActs'),act);
 highlight(strip,index%5);
 $('terrainCode').textContent='Secteur '+numberOf(index+1)+' · '+(data.campaign?.acts?.[act]?.name||ACT_NAMES[act]);
 $('terrainName').textContent=stage.name;
 $('terrainTrack').textContent=stage.musicTrack?'♫  '+stage.musicTrack:'';
 showArt($('terrainPainting'),stage.backgroundAsset);
}
function bindTerrain(){
 const dialog=$('terrainDialog'),acts=$('terrainActs'),sites=$('terrainSites');
 const names=data.campaign?.acts?.map(a=>a.name)||ACT_NAMES;
 acts.innerHTML=names.map((name,i)=>'<button type="button" data-act="'+i+'" title="'+escape(name)+'">Acte '+numberOf(i+1)+'</button>').join('');
 $('openTerrain').onclick=()=>{
  inspectStage($('stageSelect').selectedIndex);
  dialog.showModal();
  sites.children[pendingStage%5].focus({preventScroll:true});
 };
 acts.onclick=e=>{
  const button=e.target.closest('button');
  if(button)inspectStage(Number(button.dataset.act)*5+pendingStage%5);
 };
 sites.onclick=e=>{
  const button=e.target.closest('button');
  if(button)inspectStage(Number(button.dataset.site));
 };
 navigateStrip(acts);
 sites.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const count=data.stages.length;
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5,Home:-pendingStage,End:count-pendingStage-1}[e.key];
  if(delta===undefined)return;
  e.preventDefault();
  inspectStage((count+pendingStage+delta)%count);
  sites.children[pendingStage%5].focus({preventScroll:true});
 });
 $('applyTerrain').onclick=()=>{
  $('stageSelect').selectedIndex=pendingStage;
  previewMatch();
  dialog.close();
 };
 for(const b of document.querySelectorAll('[data-outfit-step]')){
  b.onclick=()=>{
   const select=b.parentElement.querySelector('select');
   select.selectedIndex=(select.selectedIndex+select.options.length+Number(b.dataset.outfitStep))%select.options.length;
   select.dispatchEvent(new Event('change'));
  };
 }
}
function launch(mode,index=0,extra={},gesture){
 if(active)return;const config=encounterConfig(data,save,mode,index,extra),token=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 if(!routes[mode]&&extra.machineDamage===true)config.machineDamage=true;
 if(config.duo&&!routes[mode]&&extra.opponentReserveId!==config.opponentId&&data.fighters.some(f=>f.id===extra.opponentReserveId)){
  config.opponentReserveId=extra.opponentReserveId;
 }
 selection.stop();
 config.outfits={};
 for(const [key,side] of [['fighterId',0],['opponentId',1],['reserveId',0],['opponentReserveId',1]]){
  const f=data.fighters.find(f=>f.id===config[key]),c=outfit(f,side);
  if(c)config.outfits[key]=c.id;
 }
 // The click happened before the arena iframe existed. Pass only an intent
 // for this launch. Its own audio context still needs browser permission.
 const launchSound=gesture?.isTrusted===true&&navigator.userActivation?.isActive===true&&
  !document.hidden&&!navigator.connection?.saveData;
 active={token,mode,index,fighterId:save.selected,config,launchSound,started:false,handled:false};
 const stage=data.stages.find(s=>s.id===config.stageId);
 showArt($('dispatchStage'),stage.backgroundAsset);
 $('dispatchNames').textContent=selected().name+' / '+all().find(f=>f.id===config.opponentId).name;
 $('battleLoading').querySelector('h2').textContent=stage.name;
 $('battleOverlay').hidden=false;$('battleLoading').hidden=false;document.body.style.overflow='hidden';
 $('battleFrame').src='battle.html?embedded=1';
 clearTimeout(loadTimer);loadTimer=setTimeout(()=>{if(active?.token===token&&!$('battleLoading').hidden){$('battleLoading').querySelector('h2').textContent='Le terrain met du temps à répondre.';}},15000);
}
function closeBattle(){
 clearTimeout(active?.finaleTimer);
 clearTimeout(loadTimer);$('battleFrame').src='about:blank';$('battleOverlay').hidden=true;$('battleLoading').hidden=false;$('battleLoading').querySelector('h2').textContent='Entrée sur le terrain…';document.body.style.overflow='';active=null;$('continueCampaign').focus();
}
function onResult(result,showFinale=false){
 if(!active||active.handled||!result||![-1,0,1].includes(result.winner)||!Number.isInteger(result.frames)||result.frames<1)return;
 active.handled=true;const run=active,advanced=acceptResult(save,run,result);resultRun={...run,result,advanced};persist();
 const reveal=()=>{
 if(active!==run)return;
 closeBattle();syncSelection();
 const win=result.winner===0,draw=result.winner===-1,route=routes[run.mode],done=win&&route&&run.index===route.length-1;
 // Older campaign clients may also send -1 on a broken contact.
 const tied=draw&&(!route||result.metrics?.drawnRounds>0);
 $('resultKicker').textContent=tied?'MATCH NUL':win?'OBJECTIF ATTEINT':draw?'CONTACT ROMPU':'REPLI TACTIQUE';
 $('resultTitle').textContent=tied?'Égalité.':done?(run.mode==='campaign'?'Le passage est ouvert.':'Les vingt verrous sont tombés.'):win?'Secteur sécurisé.':'Le contrat tient encore.';
 const e=route?.[run.index],opponent=all().find(f=>f.id===run.config.opponentId);
 $('resultText').textContent=(e?e.title+' · ':'')+(opponent?.name||'')+' — '+(draw?'Progression conservée. Rejouez cette rencontre.':advanced?'Progression enregistrée.':win&&route?'Rencontre rejouée ; progression conservée.':'Réorganise ton approche et reprends le combat.');
 if(!route){
  const local=run.mode==='local';
  if(local){
   $('resultKicker').textContent='VERSUS LOCAL';
   $('resultTitle').textContent=result.winner<0?'Égalité.':'Victoire du joueur '+(result.winner+1)+'.';
  }
  $('resultText').textContent=(all().find(f=>f.id===run.fighterId)?.name||'J1')+' / '+(opponent?.name||'J2')+' · '+Math.round(result.frames/60)+' s';
 }
 $('resultNext').hidden=!win||!route;$('resultNext').textContent=done?(run.mode==='campaign'?'Lire le dénouement →':'Retour aux cibles →'):'Rencontre suivante →';
 $('resultDialog').showModal();
 };
 if(showFinale&&result.winner>=0){
  run.reveal=reveal;
  // Recover only from a missing or stalled client. A paused or advancing
  // sequence still owns the screen, even after a late resume.
  let observed=-1;
  const checkFinale=()=>{
   if(active!==run)return;
   let scene;
   try{scene=$('battleFrame').contentWindow?.VeilbreakBattle?.snapshot()?.finale;}catch{/* Frame unloaded. */}
   if(scene?.paused||scene?.ms>observed){
    if(!scene.paused)observed=scene.ms;
    run.finaleTimer=setTimeout(checkFinale,6000);
   }else reveal();
  };
  run.finaleTimer=setTimeout(checkFinale,6000);
 }else reveal();
}
function setup(mode){
 rivalReserve=null;
 setupMode=mode;$('setupTitle').textContent=mode==='training'?'Terrain d’exercice.':'Préparer le combat.';
 $('opponentSelect').innerHTML='<optgroup label="Agents">'+data.fighters.map(option).join('')+'</optgroup><optgroup label="Unités ennemies">'+data.enemies.map(option).join('')+'</optgroup><optgroup label="Boss">'+data.bosses.map(option).join('')+'</optgroup>';
 $('opponentSelect').value=data.fighters.find(f=>f.id!==save.selected).id;$('stageSelect').innerHTML=data.stages.map(option).join('');$('controlLabel').hidden=mode==='training';$('setupDialog').showModal();$('setupDialog').scrollTop=0;previewMatch();
}
function bind(){
 document.querySelectorAll('a.brand').forEach(a=>a.addEventListener('click',e=>{if(parent!==window){e.preventDefault();parent.postMessage({type:'cqc-admin-close'},location.origin);}}));
 bindField();bindTerrain();bindAgentPicker();
 $('fighterSelect').onchange=e=>selectAgent(e.target.value);
 $('reserveSelect').onchange=e=>{save.reserve=e.target.value;previewReserve=true;refreshOutfits();persist();};
 $('leadOutfit').onchange=e=>{chooseOutfit(selected(),0,e.target.value);previewReserve=false;refreshOutfits();};
 $('reserveOutfit').onchange=e=>{chooseOutfit(data.fighters.find(f=>f.id===save.reserve),0,e.target.value);previewReserve=true;refreshOutfits();};
 $('matchLeadOutfit').onchange=e=>{chooseOutfit(selected(),0,e.target.value);previewReserve=false;refreshOutfits();previewMatch();};
 $('matchRivalOutfit').onchange=e=>{chooseOutfit(data.fighters.find(f=>f.id===$('opponentSelect').value),1,e.target.value);previewMatch();};
 $('difficultySelect').onchange=e=>{save.difficulty=e.target.value;persist();};
 $('duoToggle').onchange=e=>{save.duo=e.target.checked;syncSelection();};
 $('continueCampaign').onclick=$('campaignMode').onclick=e=>startRoute('campaign',undefined,e);
 $('bossMode').onclick=e=>startRoute('bossrush',undefined,e);
 $('readStory').onclick=()=>openStory(selected());$('versusMode').onclick=()=>setup('cpu');$('trainingMode').onclick=()=>setup('training');
 $('aboutButton').onclick=showAbout;$('creditsButton').onclick=showAbout;
 $('prevStage').onclick=()=>cycleStage(-1);
 $('nextStage').onclick=()=>cycleStage(1);
 $('stageSelect').onchange=previewMatch;
 $('opponentSelect').onchange=()=>{rivalReserve=null;previewMatch();};
 $('launchFree').onclick=e=>{const extra={machineDamage:!$('damageContract').hidden&&$('machineDamage').checked,opponentId:$('opponentSelect').value,opponentReserveId:rivalReserve,stageId:$('stageSelect').value},mode=setupMode==='training'?'training':$('controlSelect').value;$('setupDialog').close();launch(mode,0,extra,e);};
 $('catalog').onclick=e=>{const detail=e.target.closest('[data-detail]'),stage=e.target.closest('[data-stage]');if(detail)details(detail.dataset.detail);else if(stage&&!stage.disabled){const index=Number(stage.dataset.stage)*2,p=profile(save,save.selected).campaign;startRoute('campaign',p===index+1?p:index,e);}};
 $('dossierContent').onclick=e=>{const s=e.target.closest('[data-select]'),st=e.target.closest('[data-story]');if(s){$('dossierDialog').close();selectAgent(s.dataset.select);$('operation').scrollIntoView();}else if(st)openStory(data.fighters.find(f=>f.id===st.dataset.story),st.dataset.chapter);};
 document.querySelectorAll('[data-tab]').forEach(b=>{b.onclick=()=>showTab(b.dataset.tab);b.onkeydown=e=>{const tabs=[...document.querySelectorAll('[data-tab]')],i=tabs.indexOf(b);let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();showTab(tabs[n].dataset.tab,true);};});
 $('abortLoad').onclick=closeBattle;
 $('resultBack').onclick=()=>{$('resultDialog').close();resultRun=null;};
 $('resultRetry').onclick=e=>{const r=resultRun;$('resultDialog').close();resultRun=null;if(r)launch(r.mode,r.index,{machineDamage:r.config.machineDamage,opponentId:r.config.opponentId,opponentReserveId:r.config.opponentReserveId,stageId:r.config.stageId},e);};
 $('resultNext').onclick=e=>{const r=resultRun;$('resultDialog').close();resultRun=null;if(r?.result.winner===0&&routes[r.mode])startRoute(r.mode,r.index+1,e);};
 bindStory();
 window.addEventListener('message',e=>{
  const frame=$('battleFrame').contentWindow;if(!active||e.source!==frame||e.origin!==location.origin)return;
  if(e.data?.type==='vb-ready'&&!active.started){active.started=true;frame.postMessage({type:'vb-start',token:active.token,config:active.config,launchSound:active.launchSound},location.origin);}
  else if(validMessage(e,frame,location.origin,active.token,'vb-painted')){
   clearTimeout(loadTimer);
   $('battleLoading').hidden=true;
  }
  else if(e.data?.type==='vb-load-error'&&(!active.started||e.data.token===active.token)){
   clearTimeout(loadTimer);
   if(active.started){
    $('battleLoading').hidden=true;
   }else{
    $('battleLoading').querySelector('h2').textContent='Données du combat indisponibles.';
    $('abortLoad').focus();
   }
  }
  else if(validMessage(e,frame,location.origin,active.token,'vb-result')){
   if(!active.handled)bindFinalReplay(e.data.result,active);
   onResult(e.data.result,e.data.finale===true);
  }
  else if(validMessage(e,frame,location.origin,active.token,'vb-finale-end'))active.reveal?.();
  else if(validMessage(e,frame,location.origin,active.token,'vb-exit')){
   closeBattle();
   if(e.data.returnTo==='selection'){
    previewReserve=false;
    refreshOutfits();
    const agent=$('agentDeck').querySelector('[aria-pressed=true]');
    agent.focus({preventScroll:true});
    agent.scrollIntoView({block:'center',behavior:'instant'});
   }
  }
 });
}
async function boot(){
 try{
 const response=await fetch('../../data/veilbreak-content.json');if(!response.ok)throw Error('Dossier '+response.status);data=await response.json();
 if(data.fighters?.length!==10||data.stages?.length!==20||data.enemies?.length!==20||data.bosses?.length!==20)throw Error('Dossier incomplet');
 let raw=null;try{raw=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');}catch{storageOK=false;}
 save=sanitizeSave(raw,data.fighters.map(f=>f.id));routes=buildRoutes(data);
 $('fighterSelect').innerHTML=data.fighters.map(option).join('');$('reserveSelect').innerHTML=data.fighters.map(option).join('');
 $('fighterSelect').disabled=false;$('continueCampaign').disabled=false;$('readStory').disabled=false;
 readOutfits();bind();syncSelection();
 }catch(error){$('catalog').innerHTML='<p class="error-text">Le dossier ne peut pas être ouvert. Recharge la page lorsque la liaison est rétablie.</p>';$('saveStatus').textContent='Chargement interrompu';console.error('VEILBREAK',error);}
}
boot();
