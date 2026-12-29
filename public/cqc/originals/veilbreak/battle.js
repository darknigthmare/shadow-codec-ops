/* VEILBREAK client: renderer, inputs and authored boss controllers.
 * Simulation is the existing CQCCombat048Pass8 engine, with optional P74 teams. */
(function(){'use strict';
const Engine=window.CQCCombat048Pass8,Teams=window.CQC_P74_TEAMS,$=id=>document.getElementById(id),canvas=$('arena'),display=canvas.getContext('2d'),origin=location.origin;
const sound=window.VeilbreakAudio.create($('soundButton'));
const cadence=window.VeilbreakCadence.create(sound);
const music=window.VeilbreakMusic.create($('musicButton'));
const fx=window.VeilbreakFX, space=window.VeilbreakSpace,flight=window.VeilbreakFlight;
const image=window.CQC_OPTIQUE_OPTIONS, optics=window.CQC_OPTIQUE;
const systems=window.CQC_MACHINES_DEGATS;
systems.install(window.CQC_PASS19_VERSUS_SPATIAL);
const imageDialog=image.mountDialog($('optiqueBattle'));
addEventListener('cqc-optique-change',()=>{if(paused&&state&&!loading)draw();});
let signPacks=new Map(),jumpPacks=new Map();
let scenery=null, machinePacks=new Map(), posePacks=new Map(), walkPacks=new Map(), defensePacks=new Map(), lowPacks=new Map();
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),allMembers=s=>s.teams?s.teams.flatMap(t=>t.members):[s.a,s.b];
const labels={light:'Léger',heavy:'Lourd',low:'Bas',throw:'Saisie',special:'Spécial',specialDown:'Spécial ↓',specialForward:'Spécial avant',specialBack:'Spécial arrière',utility:'Soutien',super:'Super'};
const maps=[{KeyA:'left',KeyD:'right',KeyS:'down',KeyQ:'guard',KeyW:'jump',ShiftLeft:'dash',KeyJ:'light',KeyK:'heavy',KeyU:'throw',KeyI:'special',KeyL:'utility',KeyO:'super',KeyB:'tag',KeyV:'assist',KeyT:'taunt'},{ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',Numpad0:'guard',ArrowUp:'jump',NumpadDecimal:'dash',Numpad1:'light',Numpad2:'heavy',Numpad3:'throw',Numpad4:'special',Numpad5:'utility',Numpad6:'super',Numpad7:'tag',Numpad8:'assist',Numpad9:'taunt'}];
const held=[new Set(),new Set()],pulses=[new Set(),new Set()],padEdges=[[],[]],imageCache=new Map(),errors=[];
let catalog,actorsById,actorsByUid,stagesById,state=null,config=null,token=null,exitToken=null,stage=null,background=null,paused=false,loading=false,reported=false,dialogKind=null,activeTouchSide=0,requestVersion=0,lastTime=0,accumulator=0,showBoxes=false,lastFeedback='',lastNotice=null,bossState=new WeakMap(),stationaryAnchors=new WeakMap(),stationaryPresent=new Set(),phaseMessage=null,lastCpu=[Engine.empty(),Engine.empty()];
const hud=[0,1].map(side=>{const el=$('hud'+side);return Object.fromEntries([...el.querySelectorAll('[data-name],[data-wins],[data-life],[data-life-bar],[data-resource],[data-meter],[data-meter-bar],[data-guard],[data-hull],[data-reserve],[data-reserve-name],[data-reserve-status]')].map(n=>[Object.keys(n.dataset)[0],n]));});
function text(node,value){const s=String(value);if(node.textContent!==s)node.textContent=s;}
function post(type,extra={}){if(parent!==window)parent.postMessage({type,...extra},origin);}
function setLoading(value,message='CHARGEMENT DES ILLUSTRATIONS'){loading=value;$('loadStatus').hidden=!value;text($('loadText'),message);$('pauseButton').disabled=value||!state;}
function clearInputs(){held.forEach(s=>s.clear());pulses.forEach(s=>s.clear());padEdges[0]=[];padEdges[1]=[];document.querySelectorAll('.pressed').forEach(n=>n.classList.remove('pressed'));}
const dojo=window.VeilbreakDojo.create({
 empty:Engine.empty,clear:clearInputs,resume,
 ready:()=>config?.mode==='training' && !!state && !paused && !loading && !state.finished,
 pause(){paused=true;optics.adapt(image.get(),state,true);clearInputs();music.pause();sound.silence();return true;}
});
function fault(message){post('vb-load-error',{token:exitToken});errors.push(String(message));if(errors.length>20)errors.shift();setLoading(false);paused=true;showDialog('error','Combat indisponible',String(message));}
function assetURL(path){if(typeof path!=='string'||!path.startsWith('originals/veilbreak/assets/'))throw Error('Chemin d’illustration invalide.');const base=new URL('../../',location.href),url=new URL(path,base);if(url.origin!==origin||!url.pathname.startsWith(base.pathname+'originals/veilbreak/assets/'))throw Error('Illustration hors du contenu autorisé.');return url.href;}
function loadImage(path,alpha=false){const key=path+(alpha?'#alpha':'');if(imageCache.has(key))return imageCache.get(key);const task=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{try{let bounds={x:0,y:0,w:image.naturalWidth,h:image.naturalHeight};if(alpha){const off=document.createElement('canvas');off.width=image.naturalWidth;off.height=image.naturalHeight;const c=off.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);const rgba=c.getImageData(0,0,off.width,off.height).data;let minX=off.width,minY=off.height,maxX=-1,maxY=-1;for(let y=0;y<off.height;y++)for(let x=0;x<off.width;x++)if(rgba[(y*off.width+x)*4+3]>24){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}if(maxX<0)throw Error('Image entièrement transparente : '+path);bounds={x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};off.width=off.height=1;}resolve({image,bounds});}catch(e){reject(e);}};image.onerror=()=>reject(Error('Illustration introuvable : '+path));image.src=assetURL(path);});imageCache.set(key,task);task.catch(()=>imageCache.delete(key));return task;}
const finale=window.VeilbreakFinale.create({assetURL,sound,reduced:fx.reducedMotion});
const guide=window.VeilbreakGuide.create(assetURL);
const sprites=new Map(),objectArt=new Map();
function objectDefinitions(ids){const authored=new Map([...(catalog.props||[]),...(catalog.projectiles||[])].map(x=>[x.id,x]));const keys=new Set(ids.flatMap(id=>Object.values(actorsById.get(id).combat.moves).map(m=>m.asset_id).filter(Boolean)));return [...keys].map(id=>authored.get(id)).filter(x=>x?.asset&&/^(generated|available|verified)/.test(x.artStatus||''));}
function validate(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Configuration de combat invalide.');const c={fighterId:raw.fighterId,opponentId:raw.opponentId,stageId:raw.stageId,reserveId:raw.reserveId,opponentReserveId:raw.opponentReserveId,mode:raw.mode??'cpu',difficulty:raw.difficulty??'normal',duo:raw.duo===true,seed:raw.seed??450194};if(!['cpu','local','training'].includes(c.mode)||!['recruit','normal','veteran'].includes(c.difficulty))throw Error('Mode ou difficulté inconnue.');if(!Number.isInteger(c.seed)||c.seed<0||c.seed>0xffffffff)throw Error('Graine de simulation invalide.');for(const key of ['fighterId','opponentId'])if(typeof c[key]!=='string'||!actorsById.has(c[key]))throw Error('Combattant inconnu : '+key);if(!stagesById.has(c.stageId))throw Error('Terrain inconnu.');if(c.duo){for(const key of ['reserveId','opponentReserveId'])if(!actorsById.has(c[key]))throw Error('Réserve inconnue : '+key);if(c.fighterId===c.reserveId||c.opponentId===c.opponentReserveId)throw Error('Choisissez deux membres distincts dans chaque équipe.');}c.outfits={};
for(const slot of ['fighterId','opponentId','reserveId','opponentReserveId']){
 const fighter=actorsById.get(c[slot]), key=raw.outfits?.[slot];
 const outfit=fighter?.costumes?.find(v=>v.id===key && v.sprite && v.mechanicalChange===false);
 if(outfit)c.outfits[slot]=outfit.id;
}
if(raw.machineDamage===true)c.machineDamage=true;
return c;}
function defaultConfig(){const q=new URLSearchParams(location.search),f=catalog.fighters;return{machineDamage:q.get('machineDamage')==='1',outfits:{fighterId:q.get('costume'),opponentId:q.get('opponentCostume')},fighterId:q.get('fighterId')||f[0].id,opponentId:q.get('opponentId')||f[1].id,reserveId:q.get('reserveId')||f[2].id,opponentReserveId:q.get('opponentReserveId')||f[3].id,stageId:q.get('stageId')||catalog.stages[0].id,mode:q.get('mode')||'cpu',difficulty:q.get('difficulty')||'normal',duo:q.get('duo')==='1',seed:q.has('seed')?Number(q.get('seed')):450194};}
async function start(raw,nextToken){
 finale.cancel();
 if(raw!==config)guide.clear();
 dojo.reset(raw?.mode==='training',raw===config);
 music.stop();sound.silence();const version=++requestVersion;exitToken=nextToken||null;token=null;config=null;paused=true;clearInputs();closeDialog();setLoading(true);try{await dataReady;if(version!==requestVersion)return;const selected=validate(raw);config=selected;const selectedStage=stagesById.get(selected.stageId),ids=[selected.fighterId,selected.opponentId,...(selected.duo?[selected.reserveId,selected.opponentReserveId]:[])];const objects=objectDefinitions(ids);
const slotNames=['fighterId','opponentId','reserveId','opponentReserveId'];
const outfits=ids.map((id,i)=>{
 const f=actorsById.get(id);
 return f.costumes?.find(v=>v.id===selected.outfits[slotNames[i]])?.sprite||f.sprite;
});
const [art,planes,packs,poses,walks,defense,lows,signs,jumps]=await Promise.all([
 Promise.all([loadImage(selectedStage.backgroundAsset),...outfits.map(path=>loadImage(path,true)),...objects.map(x=>loadImage(x.asset,true))]),
 window.VeilbreakLayers.load(selectedStage,loadImage),
 window.VeilbreakMachinery.load(ids,loadImage),
 window.VeilbreakPoses.load(outfits,loadImage),
 window.VeilbreakWalk.load(outfits,loadImage),
 window.VeilbreakDefense.load(outfits,loadImage),
 window.VeilbreakLow.load(outfits,loadImage),
 window.VeilbreakCadence.load(outfits,loadImage),
 window.VeilbreakJump.load(outfits,loadImage),
 window.CQC_DEGATS_DECOR?.preload?.()
]);
if(version!==requestVersion)return;
sprites.clear();
ids.forEach((id,i)=>{
 const pose=art[i+1];
 const pivot=actorsById.get(id).costumes?.find(c=>c.sprite===outfits[i])?.pivot;
 sprites.set((i%2)+':'+id,{...pose,bounds:{...pose.bounds,pivot},path:outfits[i]});
});
scenery=planes;machinePacks=packs;posePacks=poses;walkPacks=walks;defensePacks=defense;lowPacks=lows;signPacks=signs;jumpPacks=jumps;
cadence.reset();
const retained=new Set([selectedStage.backgroundAsset,...outfits.map(path=>path+'#alpha'),...objects.map(x=>x.asset+'#alpha'),...(planes?.map(l=>l.asset)||[])]);
for(const pack of packs.values())for(const path of pack.paths)retained.add(path);
for(const pack of poses.values())retained.add(pack.path);
for(const pack of signs.values())retained.add(pack.path);
for(const pack of jumps.values()){
 retained.add(pack.path);
 if(pack.impulsePath)retained.add(pack.impulsePath);
}
for(const pack of defense.values())retained.add(pack.path);
for(const pack of lows.values())for(const slot of ['low','specialDown']){
 if(pack[slot])retained.add(pack[slot].path);
}
for(const pack of walks.values())for(const path of pack.paths)retained.add(path);
for(const key of imageCache.keys())if(!retained.has(key))imageCache.delete(key);
objectArt.clear();objects.forEach((x,i)=>objectArt.set(x.id,{...art[1+ids.length+i],baseFacing:x.orientation==='left'?-1:1}));background=art[0];stage=selectedStage;
$('arenaShell').style.setProperty('--stage-image','url("'+background.image.src+'")');
config=selected;token=nextToken||null;const [leadA,leadB,...reserves]=ids.map(id=>clone(actorsById.get(id)));const veilbreakBounds=Object.fromEntries([...sprites].map(([key,art])=>[key,art.bounds]));
state=Engine.create(leadA,leadB,{veilbreakBounds,veilbreakDraws:true,...(config.machineDamage?{machineDamage:true}:{}),mode:config.mode,training:config.mode==='training',autoheal:config.mode==='training',freeMeter:config.mode==='training',freeResource:false,seed:config.seed,rounds:config.mode==='local'?2:config.difficulty==='recruit'?1:config.difficulty==='veteran'?3:2,seconds:99,...(config.duo?{teams:[[leadA,reserves[0]],[leadB,reserves[1]]]}:{})});state.b.ai=config.mode==='cpu';reported=false;paused=false;bossState=new WeakMap();stationaryAnchors=new WeakMap();stationaryPresent=new Set();phaseMessage=null;lastCpu=[Engine.empty(),Engine.empty()];accumulator=0;lastTime=performance.now();$('fighterHUD').hidden=false;$('teamActions').hidden=!state.teams;$('trainingTools').hidden=config.mode!=='training';$('touchPlayer').hidden=config.mode!=='local';document.querySelectorAll('[data-team-touch]').forEach(n=>n.hidden=!state.teams);activeTouchSide=0;updateTouchLabel();$('dummySelect').value='idle';$('freeResource').checked=false;$('autoHeal').checked=true;text($('stageName'),stage.name);text($('stageCaption'),'ACTE '+stage.act+' / NACRE · 2016');text($('modeLabel'),config.mode==='training'?'ENTRAÎNEMENT':config.mode==='local'?'VERSUS LOCAL':config.duo?'ÉQUIPE 2v2':'OPÉRATION');text($('rulesLabel'),config.mode==='training'?'Cible réglable · jauge libre · ressources réelles':config.mode==='local'?'Deux joueurs · 2 manches gagnantes':config.difficulty==='recruit'?'Recrue · décision CPU / 6 images · 1 manche gagnante':config.difficulty==='veteran'?'Vétéran · règles identiques · 3 manches gagnantes':'Normal · 2 manches gagnantes · mêmes règles et dégâts');const view=space.view(state);
$('arenaShell').classList.toggle('wide-fight',view.zoom<1);
window.VeilbreakWalk.advance(state,Engine.onField(state));
window.VeilbreakMobility.advance(state,Engine.onField(state));
if(leadB.loreHeightMeters)text($('rulesLabel'),$('rulesLabel').textContent+' · '+leadB.name+' · '+leadB.loreHeightMeters.toLocaleString('fr-FR')+' m');lastFeedback='';lastNotice=null;setLoading(false);music.start(stage.act);updateBosses();draw();updateHUD();post('vb-painted',{token});canvas.focus({preventScroll:true});}catch(e){if(version===requestVersion)fault(e.message||e);}}
function showDialog(kind,title,message){
 if(kind==='pause'&&state)optics.adapt(image.get(),state,true);
 music.pause();
 if(kind!=='result')sound.silence();
 $('techniquesButton').hidden=kind!=='pause';
 $('optiqueBattle').hidden=kind!=='pause';
 $('battleDialog').scrollTop=0;
 dialogKind=kind;clearInputs();paused=true;$('dialogBackdrop').hidden=false;text($('dialogTitle'),title);text($('dialogMessage'),message);text($('dialogEyebrow'),kind==='result'?'VEILBREAK / RAPPORT DE COMBAT':kind==='error'?'VEILBREAK / CHARGEMENT INTERROMPU':'VEILBREAK / COMBAT SUSPENDU');$('helpContent').hidden=kind!=='help';$('resumeButton').hidden=!['pause','help','tech','finishers'].includes(kind)||!state||state.finished;$('retryButton').hidden=!config;$('dialogExit').hidden=false;
 guide.render(kind,state,config,stage,labels);
 if(kind==='pause'&&state?.options.machineDamage){
  const summary=[state.a,state.b].map((p,i)=>{
   const parts=systems.condition(p);
   if(!parts)return '';
   return 'J'+(i+1)+' · '+Object.values(parts).map(part=>
    part.name+' '+(part.broken?'HS · '+part.effect:part.integrity+' %')).join(' / ');
  }).filter(Boolean);
  if(summary.length){
   text($('dialogMessage'),summary.join(' • '));
   $('dialogMessage').hidden=false;
  }
 }
 $('battleDialog').focus({preventScroll:true});}
function closeDialog(){if(imageDialog.open)imageDialog.close();dialogKind=null;$('dialogBackdrop').hidden=true;}
function resume(){if(!state||state.finished||loading)return;closeDialog();music.resume();paused=false;lastTime=performance.now();accumulator=0;clearInputs();canvas.focus({preventScroll:true});}
function togglePause(){if(!state||state.finished||loading)return;if(paused)resume();else showDialog('pause','Combat en pause','Le temps et les récupérations sont suspendus. Reprenez le combat lorsque vous êtes prêt.');}
function leave(event){finale.cancel();const selection=event==='selection';dojo.reset();music.stop();sound.silence();requestVersion++;paused=true;clearInputs();if(parent!==window)post('vb-exit',{token:exitToken,...(selection?{returnTo:'selection'}:{})});else location.href='index.html';}
function queue(side,action,hold=false){if(!state||paused||loading||state.finished||![0,1].includes(side))return;if(side===1&&config.mode!=='local')return;(hold?held[side]:pulses[side]).add(action);}
function gamepad(side){const pad=navigator.getGamepads?.()[side];if(!pad){padEdges[side]=[];return Engine.empty();}const b=pad.buttons.map(x=>x.pressed),rising=i=>b[i]&&!padEdges[side][i],i=Engine.empty();i.left=(pad.axes[0]||0)<-.3||!!b[14];i.right=(pad.axes[0]||0)>.3||!!b[15];i.down=(pad.axes[1]||0)>.3||!!b[13];i.guard=!!b[4];i.jump=rising(12)||((pad.axes[1]||0)<-.65&&!padEdges[side][20]);i.taunt=rising(8);i.dash=rising(6);i.tech=rising(3);for(const [idx,slot]of [[0,'light'],[1,'heavy'],[2,'special'],[3,'throw'],[5,'utility'],[7,'super']])if(rising(idx))i.slot=slot;i.teamAction=rising(10)?'tag':rising(11)?'assist':null;padEdges[side]=b;padEdges[side][20]=(pad.axes[1]||0)<-.65;return i;}
function playerInput(side){const p=side||dojo.recording?state.b:state.a,g=gamepad(side),h=held[side],e=pulses[side],i={...Engine.empty(),left:h.has('left')||g.left,right:h.has('right')||g.right,down:h.has('down')||g.down,guard:h.has('guard')||g.guard,jump:e.has('jump')||g.jump,dash:e.has('dash')||g.dash,taunt:!dojo.active&&(e.has('taunt')||g.taunt),tech:e.has('throw')||g.tech,slot:g.slot,teamAction:e.has('tag')?'tag':e.has('assist')?'assist':g.teamAction};for(const slot of ['light','heavy','throw','special','utility','super'])if(e.has(slot))i.slot=slot;if(i.down&&['light','heavy'].includes(i.slot))i.slot='low';if(i.slot==='special')i.slot=Engine.directionSlot(i,p.face);e.clear();return i;}
function constraints(p,input){const rules=p.f.controllerRequirements||{};if(rules.stationary){input.left=input.right=input.dash=false;}if(rules.jumpAllowed===false)input.jump=false;if(rules.blockAllowed===false)input.guard=false;return input;}
function cpuInput(side){
 const p=side?state.b:state.a, o=side?state.a:state.b;
 if(config.difficulty==='recruit'&&state.frame%6!==0){
  return {...lastCpu[side],slot:null,jump:false,dash:false,tech:false,teamAction:null};
 }
 const i=Engine.cpu(state,p,o), phase=bossState.get(p)?.phase;
 if(i.slot&&phase?.preferredSlots?.length&&!i.teamAction){
  const slot=phase.preferredSlots[Math.floor(state.frame/120)%phase.preferredSlots.length];
  const move=p.f.combat.moves[slot];
  if(move&&Engine.costAllowed(p,move)&&p.meter>=(move.meter||0)&&!(p.cooldowns[slot]>0))i.slot=slot;
 }
 // During decision delays keep closing a gap of about one metre. Blind Ledger
 // has no advancing melee special. Stopping early leaves only repeated retreats
 // between the two action ranges, so use the reach of the lead's light attack.
 const approach=p.f.id==='vb_blind_ledger'?p.f.combat.moves.light.reach:129;
 const free=!p.f.controllerRequirements?.stationary&&!p.attack&&!p.hit&&!p.blockstun;
 if(free&&!i.guard&&!i.jump&&!i.dash&&!i.slot&&!i.teamAction&&globalThis.CQC_PASS19_VERSUS_SPATIAL.bodyDistance(p,o)>approach){
  i.left=o.x<p.x;
  i.right=o.x>p.x;
 }
 lastCpu[side]={...i};
 return i;
}
// Short field transmissions for the arena. The technical phase descriptions
// and timing values remain in the catalogue for balancing and documentation.
function phaseCue(actor,index){
 const point=globalThis.VeilbreakPanels?.objective(actor,index);
 if(point)return {tell:point.label+' · après « '+point.action+' »',
   counter:point.index?'À l’éclat ambré, frappez bas.':'À l’éclat ambré, frappez la coque.'};
 const advice={
  vb_boss_gatekeeper_vey:['Vey verrouille le passage.','Attendez la fin de sa garde pour passer.'],
  vb_boss_stilt_04:['La pince couvre toute la travée.','Avancez après le pas du portique.'],
  vb_boss_deadweight_oren:['Le ballast revient vers Oren.','Sautez au retour et profitez du rembobinage.'],
  vb_boss_choir_marshal:['Le signal porte à courte distance.','Reculez, puis revenez après la sommation.'],
  vb_boss_umbra_r1:['Le réservoir est sous pression.','Attendez la fin de la purge pour approcher.'],
  vb_boss_dr_suture:['La sonde prolonge sa portée.','Passez à l’offensive pendant le soin.'],
  vb_boss_cinder_pump:['La pompe enchaîne deux purges.','Gardez vos distances jusqu’à la décompression.'],
  vb_boss_rail_warden:['La voie est occupée.','Esquivez la charge et revenez au freinage.'],
  vb_boss_kiln_saint:['Le volet se referme.','Saisissez pendant la garde.'],
  vb_boss_aerie_09:['L’appareil entame sa descente.','Laissez passer la rafale avant de vous avancer.'],
  vb_boss_counterweight:['Un bras du treuil se déploie.','Profitez du retour du bras pour avancer.'],
  vb_boss_notary:['La balise marque votre position.','Restez mobile jusqu’au retrait du bouclier.'],
  vb_boss_rime_cask:['Le circuit de froid se vide.','Revenez pendant la remise en pression.'],
  vb_boss_phase_clerk:['La sonde lit vos déplacements.','Changez de rythme pour la déjouer.'],
  vb_boss_drydock_goliath:['La grue balaie le quai.','Guettez la remontée de la pince.'],
  vb_boss_ash_receiver:['Le palet vous coupe la route.','Décalez-vous avant la pose du prochain relais.'],
  vb_boss_spanbreaker:['La travée se replie au ras du sol.','Sautez et profitez du transfert de poids.'],
  vb_boss_switch_queen:['La parade se referme sur le premier coup.','Retardez votre attaque.'],
  vb_boss_bellwether_vt6:['Le survol est imminent.','Baissez-vous et attendez la passe basse.'],
  vb_boss_custodian_k8:['La pince verrouille le pont.','Avancez quand elle se replie.']
 };
 const [tell,counter]=advice[actor.id]||[actor.phases[0].tell,actor.phases[0].counterplay];
 if(index===1)return {tell:'Le cycle s’accélère.',counter};
 if(index===2)return {tell:'Le contrôle automatique a lâché.',counter:'La maintenance dure plus longtemps. Profitez-en.'};
 return {tell,counter};
}
function contactPose(p){
 return typeof currentPose==='function'?currentPose(p,spriteFor(p))?.contact:null;
}
function updateBosses(){
 for(const p of allMembers(state)){
  const source=actorsByUid.get(p.f.uid);
  if(!source?.phases?.length)continue;
  const previous=bossState.get(p);
  // Only training recovery or a new round can restore the full opening cycle.
  const reset=!previous||previous.round!==state.round||
    (state.options.training&&p.life===p.max&&previous.index>0);
  const old=reset?-1:previous.index;
  let index=old;
  source.phases.forEach((phase,n)=>{
   if(p.life/p.max<=phase.trigger.healthRatioAtMost&&n>index)index=n;
  });
  if(index<=old)continue;
  const phase=source.phases[index],next=clone(source);
  for(let n=0;n<=index;n++){
   for(const [slot,overrides] of Object.entries(source.phases[n].combatOverrides||{})){
    if(next.combat.moves[slot])Object.assign(next.combat.moves[slot],overrides);
   }
  }
  p.f=next;
  bossState.set(p,{index,phase,round:state.round});
  if(old>=0){
   sound.phaseCue?.(state,p,index);
   globalThis.VeilbreakFlight?.phaseCue?.(state,p,index);
  }
  state.metrics.bossPhase=(state.metrics.bossPhase||0)+1;
  phaseMessage={name:p.f.name+' / '+phase.name,...phaseCue(source,index),until:state.frame+260};
 }
}
function finish(){
 if(reported)return;
 reported=true;paused=true;clearInputs();music.pause();
 const result={winner:state.winner,frames:state.frame,metrics:clone(state.metrics),mode:config.mode};
 const win=state.winner===0?state.a:state.winner===1?state.b:null;
 const shot=window.VeilbreakFinale.choose(state,config.mode);
 // Save a confirmed outcome before showing the optional illustration.
 // Closing, skipping or missing a scene cannot award a second victory.
 if(shot)result.clip={winner:shot.winner.id,foe:shot.opponent.id,index:shot.index};
 post('vb-result',{token,result,finale:!!shot});
 const report=()=>{
  if(shot)post('vb-finale-end',{token});
  showDialog('result',win?win.f.name+' — VICTOIRE':'ÉGALITÉ',Math.round(state.frame/60)+' s · '+(state.metrics.damage||0)+' impacts · '+(state.metrics.tagComplete||0)+' relais réussis. '+(state.teams?'Résultat confirmé pour l’ensemble de l’équipe.':'Fin de l’opération.'));
 };
 if(shot)finale.play(shot,report);
 else report();
}
function tick(){if(!state||paused||loading||state.finished)return;updateBosses();state.options.freeResource=config.mode==='training'&&$('freeResource').checked;state.options.autoheal=config.mode==='training'&&$('autoHeal').checked;let inputs=[playerInput(0),Engine.empty()];if(config.mode==='training'&&dojo.active)inputs=dojo.inputs(state,inputs[0]);else if(config.mode==='local')inputs[1]=playerInput(1);else if(config.mode==='cpu'||$('dummySelect').value==='cpu')inputs[1]=cpuInput(1);else if($('dummySelect').value==='guard')inputs[1].guard=true;inputs=inputs.map((i,side)=>constraints(side?state.b:state.a,i));const previous=Engine.onField(state);for(const p of previous)if(p.f.controllerRequirements?.stationary&&!stationaryPresent.has(p))stationaryAnchors.set(p,p.x);
 if(config.mode==='training')dojo.beforeStep?.(state,inputs);
 if(state.options.machineDamage)systems.prepare(state);
 Engine.step(state,inputs);
 window.VeilbreakProps.advance(state);
 window.CQC_DEGATS_DECOR?.record(state,stage);
 if(config.mode==='training')dojo.afterStep?.(state);
 fx.recordContacts(state,previous,contactPose);sound.tick(state);const present=Engine.onField(state);for(const p of present){if(p.f.controllerRequirements?.stationary){if(!previous.includes(p))stationaryAnchors.set(p,p.x);p.x=stationaryAnchors.get(p)??p.x;p.vx=0;p.y=Engine.FLOOR;p.vy=0;p.onGround=true;}}stationaryPresent=new Set(present);
 window.VeilbreakWalk.advance(state,present);
 window.VeilbreakMobility.advance(state,present);
 cadence.advance(state,inputs);
 sound.steps?.(state,stage.id);
 globalThis.VeilbreakMachinery?.advance(state,present);
 sound.machineSteps?.(state,stage.id,machinePacks,fx.reducedMotion());
 updateBosses();
 window.VeilbreakPanels.advance(state,present,machinePacks,sound,fx.reducedMotion(),p=>bossState.get(p)?.index,Engine.FLOOR,Engine.box);
 if(state.finished)finish();
}
function teamStatus(side,action){const t=state.teams?.[side],p=side?state.b:state.a;if(!t)return{disabled:true,text:''};const partner=t.members.find(m=>m!==p),cool=t[action==='tag'?'tagCooldown':'assistCooldown'];const busy=paused||loading||state.finished||state.phase!=='fight'||p.ai||partner.life<=0||p.life<=0||!p.onGround||p.attack||p.hit||p.blockstun||p.cool||t.pending||t.assist;return{disabled:!!busy||cool>0||(action==='assist'&&p.meter<Teams.RULES.assistMeter),text:partner.life<=0?'RÉSERVE K.O.':t.pending?'TRANSITION':t.assist?'EN COURS':cool?Math.ceil(cool/60)+' s':action==='assist'?'20 JAUGE':'PRÊT'};}
function showPortrait(side,fighter){
 const img=$('hud'+side).querySelector('.hud-portrait');
 if(img.dataset.actor===fighter.id)return;
 img.dataset.actor=fighter.id;
 img.hidden=true;
 if(!fighter.portrait){img.removeAttribute('src');return;}
 const src=assetURL(fighter.portrait);
 img.onload=()=>{if(img.currentSrc===src)img.hidden=false;};
 img.onerror=()=>{img.hidden=true;};
 img.src=src;
}
function showHull(node,p){
 const panels=window.VeilbreakPanels.condition(p);
 node.hidden=!panels;
 if(!panels)return;
 for(let i=0;i<2;i++){
  const item=node.children[i],lost=panels.broken[i];
  const remaining=Math.ceil((1-panels.wear[i])*100);
  const weak=panels.weak?.index===i?panels.weak:null;
  const key=weak?weak.phase+'-'+Number(weak.open):'';
  if(item.dataset.integrity===String(remaining)&&item.dataset.type===p.f.id&&item.dataset.window===key)continue;
  item.dataset.window=key;
  item.classList.toggle('weak',!!weak);
  item.classList.toggle('open',!!weak?.open);
  item.dataset.type=p.f.id;item.dataset.integrity=remaining;
  const stat=lost?(i?'−'+panels.penalty+'%':'+'+panels.bonus+'%'):remaining+'%';
  text(item.children[1],stat);
  item.title=lost?(i?'Appuis rompus · vitesse '+stat:'Coque ouverte · dégâts reçus '+stat):
   (i?'Appuis · ':'Coque · ')+remaining+'%';
  if(weak)item.title+=' · '+weak.label+' · '+(weak.open?'Ouverture':'Après '+weak.action)+' · +'+weak.bonus+' %';
  item.setAttribute('aria-label',item.title);
  item.classList.toggle('lost',lost);
  item.children[2].style.width=remaining+'%';
 }
}
function updateHUD(){if(!state)return;guide.tick(state,dojo.recording);
 $('tauntButton').disabled=state.phase!=='fight'||dojo.active||!(activeTouchSide?state.b:state.a).f.playable;
 [state.a,state.b].forEach((p,side)=>{const n=hud[side],r=p.f.combat.resource;showPortrait(side,p.f);showHull(n.hull,p);text(n.name,p.f.name);text(n.wins,'●'.repeat(p.wins)+'○'.repeat(Math.max(0,state.rounds-p.wins)));text(n.life,Math.max(0,Math.ceil(p.life))+' / '+p.max);text(n.resource,r.label+' '+Math.floor(p.r)+' / '+r.max);n.lifeBar.style.width=clamp(p.life/p.max*100,0,100)+'%';n.lifeBar.parentElement.setAttribute('aria-valuenow',Math.max(0,Math.round(p.life)));n.meterBar.style.width=clamp(p.meter,0,100)+'%';text(n.meter,'JAUGE '+Math.floor(p.meter));text(n.guard,'GARDE '+Math.floor(p.guard)+'%');n.reserve.hidden=!state.teams;if(state.teams){const t=state.teams[side],member=t.members.find(x=>x!==p);text(n.reserveName,member.f.name);text(n.reserveStatus,member.life<=0?'K.O.':t.assist?'ASSIST EN COURS':t.pending?'RELAIS…':Math.ceil(member.life)+' PV · '+Math.floor(member.r)+' '+member.f.combat.resource.label);}});text($('clock'),dojo.active?dojo.clock:state.timerStart?Math.max(0,Math.ceil(state.timer/60)).toString().padStart(2,'0'):'∞');text($('roundLabel'),dojo.active?dojo.label:'MANCHE '+state.round);for(const action of ['tag','assist']){const status=teamStatus(dojo.recording?1:activeTouchSide,action);$(action+'Button').disabled=status.disabled;text($(action+'Status'),status.text);}text($('frameStatus'),(config.mode==='training'?'DOJO · ':'')+(state.teams?'RELAIS':'DUEL'));const feedback=state.a.feedbackT>0?state.a.feedback:state.a.attack?state.a.attack.def.name:state.teams?'B / RELAIS · V / ASSIST · 20 DE JAUGE':'J LÉGER · K LOURD · I SPÉCIAL · Q GARDE';if(feedback!==lastFeedback){lastFeedback=feedback;text($('combatFeedback'),feedback);}const cue=cadence.event(state);
 const notice=cue?.kind==='outro'?cue.name+' · VICTOIRE':cue?.kind==='taunt'?cue.name+' · DÉFI':state.phase==='intro'?state.phaseT>45?'MANCHE '+state.round:'ENGAGEZ':state.phase==='roundEnd'?state.roundWinner<0?'ÉGALITÉ':(state.roundWinner===0?state.a:state.b).f.name+'\nMANCHE GAGNÉE':'';if(notice!==lastNotice){lastNotice=notice;text($('centerNotice'),notice);$('centerNotice').hidden=!notice;}$('phaseNotice').hidden=!phaseMessage||state.frame>phaseMessage.until;if(phaseMessage){text($('phaseName'),phaseMessage.name);text($('phaseTell'),phaseMessage.tell);text($('phaseCounter'),phaseMessage.counter);}}
function cover(image,ctx){const scale=Math.max(1280/image.width,720/image.height),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(1280-w)/2,(720-h)/2,w,h);}
const tagColors={ballistic:'#efd48a',precision:'#b9dfed',tranq:'#83dbc0',rail:'#8ddce4',electric:'#93e4ef',emp:'#93e4ef',rocket:'#eda475',explosive:'#eda475',fire:'#ec9775',wire:'#dac6a1',snare:'#c6ae8c',blade:'#e5dfcd'};
function spriteFor(p){return sprites.get(p.slot+':'+p.f.id);}
function currentPose(p,art,still=fx.reducedMotion()){
 const packs={poses:posePacks,walk:walkPacks,defense:defensePacks,low:lowPacks,signs:signPacks,jump:jumpPacks};
 return cadence.pose(state,p,art,packs,still)||
   window.VeilbreakLow.frame(lowPacks,p,art,still)||
   window.VeilbreakDefense.frame(defensePacks,p,art,still)||
   window.VeilbreakPoses.frame(posePacks,p,art)||
   window.VeilbreakPosture?.frame(p,art,packs,still)||
   window.VeilbreakMobility.pose(p,art,packs,still)||
   window.VeilbreakWalk.frame(walkPacks,p,art,still);
}
function drawActor(p,ctx,view){
 const art=spriteFor(p);if(!art)return;
 const still=view.reducedMotion||fx.reducedMotion();
 const cell=currentPose(p,art,still);
 const b=Engine.box(p),s=space.shape(p),z=s.zoom,rect=space.visible(p,b);
 // Low poses are already crouching in their illustration. Keep the standing
 // reference for the artwork and the lower contact box for the simulation.
 const drawnHeight=cell?.low||cell?.defense||cell?.action||cell?.mobility;
 const {w,h}=drawnHeight?s:rect;
 const assist=state.teams?.[p.slot]?.assist;
 const helping=assist?.actor===p;
 ctx.save();
 // Only the rendered approach moves. Keep both support shadows on the actor.
 if(cell?.dx)ctx.translate(cell.dx,0);
 ctx.fillStyle='#0007';
 ctx.beginPath();
 ctx.ellipse(p.x,Engine.FLOOR+3,s.machine?s.radius:Math.min(100,w*.35),Math.min(12/z,Math.max(6,h*.06)),0,0,Math.PI*2);
 ctx.fill();
 if(!s.machine && z<.72 && !helping){
  // Identify the player against the industrial floor at long range.
  ctx.save();
  ctx.translate(p.x,Engine.FLOOR+4);ctx.scale(1/z,1/z);
  ctx.strokeStyle=p.slot?'#ff907a':'#83f0d7';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2;
  ctx.shadowColor='#030a0c';ctx.shadowBlur=5;
  ctx.beginPath();ctx.ellipse(0,0,Math.min(45,18+z*28),5,0,.1,Math.PI-.1);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-7,17);ctx.lineTo(0,10);ctx.lineTo(7,17);ctx.fill();
  ctx.restore();
 }
 ctx.translate(p.x,p.y-s.lift);
 if(cell?.tuck)ctx.translate(0,-cell.tuck*h);
 if(cell?.settle)ctx.translate(0,(Engine.FLOOR-p.y)*cell.settle);
 if(p.f.playable && z<.72 && !helping && p.life>0 && !p.buffs.cloak){
  // Separate a distant agent from the deck without changing the silhouette or the hitbox.
  ctx.shadowColor=p.slot?'#ffe9c9':'#c6fff4';
  ctx.shadowBlur=3;
  ctx.shadowOffsetY=-1;
  if(z<.5 && !p.attack){
   ctx.save();
   ctx.scale(1/z,1/z);
   ctx.translate(0,-(drawnHeight?cell.ratio*h:h)*z-20);
   ctx.shadowBlur=0;ctx.shadowOffsetY=0;
   ctx.fillStyle='#06110eef';
   ctx.fillRect(-18,-16,36,22);
   ctx.fillStyle=p.slot?'#ff907a':'#83f0d7';
   ctx.font='bold 17px ui-monospace,monospace';ctx.textAlign='center';
   ctx.fillText(p.slot?'J2':'J1',0,1);
   ctx.beginPath();ctx.moveTo(-7,6);ctx.lineTo(0,12);ctx.lineTo(7,6);ctx.fill();
   ctx.restore();
  }
 }
 ctx.scale(p.face,1);
 if(p.f.playable&&!p.buffs.cloak&&(cell?.action?(p.onGround||cell.settle===1):p.onGround&&p.life>0&&(drawnHeight||(!p.hit&&!p.crouch)))){
  ctx.save();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  if(cell?.sign||cell?.elevation){
   ctx.fillStyle='#06111688';ctx.beginPath();
   ctx.ellipse(0,0,Math.min(w*.46,h*cell.ratio*cell.w/cell.h*.43),h*.021,0,0,Math.PI*2);
   ctx.fill();
  }else window.VeilbreakGround.draw(ctx,art.path,cell,h);
  ctx.restore();
 }
 // Only the rig or pose casts a reflection. Keep markers, deck contacts and
 // attack cues on the action layer. The camera has already anchored the feet.
 const body=optics.actor(ctx);
 let pivot;
 if(body!==ctx){
  pivot=ctx.getTransform();
  body.save();body.setTransform(pivot);
  // Apply the distance halo once, on the action layer, outside the reflected silhouette.
 }
 if(s.machine){
  // Rigid machines keep their supporting feet on the floor, including in guard.
  if(p.life<=0)body.filter='brightness(.45) saturate(.35)';
 }else if(cell?.action){/* Profiles already contain their complete body pose. */}
 else if(p.life<=0){body.translate(0,-w/2);body.rotate(-Math.PI/2);}
 if(helping)body.globalAlpha=assist.phase==='attack'?.94:.68;
 if(p.buffs.cloak)body.globalAlpha*=.45;
 if(p.flash&&!cell?.action&&!view.noFlash&&!view.reducedMotion)body.filter='brightness(1.65) sepia(.2)';
 const src=art.bounds;
 body.translate(-s.pivot*w,-h);
 const rigged=s.machine&&window.VeilbreakMachinery.draw(body,machinePacks,p,art,w,h,state.frame,bossState.get(p)?.index,still);
 const articulated=!s.machine&&window.VeilbreakPosture?.draw(body,p,art,cell,w,h,s.pivot,state.frame,still);
 if(!rigged&&!articulated){
  if(cell)window.VeilbreakPoses.draw(body,cell,w,h,s.pivot);
  else body.drawImage(art.image,src.x,src.y,src.w,src.h,0,0,w,h);
 }
 if(body!==ctx){
  body.restore();
  ctx.save();ctx.resetTransform();
  const height=h*z*(cell?.ratio||1);
  optics.place(ctx,body,false,{
   actor:p,state,view,fighter:p.f,costume:art.path,nativePose:cell,
   pose:p.attack?.def?.tag||(p.crouch?'crouch':'idle'),
   machine:s.machine,weapon:p.f.visual?.weapon,face:p.face,pivot:s.pivot,
   x:pivot.e,y:pivot.f,height,width:cell?height*cell.w/cell.h:w*z
  });
  ctx.restore();
 }
 ctx.restore();
 if(p.buffs.barrier||p.buffs.armor){
  ctx.strokeStyle=p.buffs.barrier?'#8ec8dcaa':'#d4c7a3aa';ctx.lineWidth=3/z;
  ctx.beginPath();ctx.ellipse(rect.x+w/2,rect.y+h/2,w*.5+10,h*.52,0,0,Math.PI*2);ctx.stroke();
 }
 flight.actor?.(ctx,state,p,b,view);
 const hb=state.phase==='fight'&&Engine.hitbox(p);if(hb)fx.attack(ctx,p,hb,cell?.contact);
 if(p.attack&&p.life>0&&state.phase==='fight'){
  const a=p.attack,m=a.def,windup=a.t<m.startup;
  const label=(windup?'PRÉPARE · ':'')+m.name;
  ctx.save();
  ctx.scale(1/z,1/z);
  ctx.textAlign='center';ctx.font='600 13px ui-monospace,monospace';ctx.lineWidth=4;
  const margin=Math.min(635,ctx.measureText(label).width/2+8);
  const x=clamp(p.x*z,margin,1280-margin);
  const y=Math.max(Engine.FLOOR*z-Engine.FLOOR+184,rect.y*z-17);
  ctx.strokeStyle='#06110ee0';ctx.fillStyle=windup?'#edc889':'#d3e2cf';
  ctx.strokeText(label,x,y);ctx.fillText(label,x,y);
  if(windup){ctx.fillStyle='#111b19';ctx.fillRect(x-34,y+8,68,3);ctx.fillStyle='#edc889';ctx.fillRect(x-34,y+8,68*a.t/m.startup,3);}
  ctx.restore();
 }
 if(helping){ctx.font='700 '+11/z+'px ui-monospace,monospace';ctx.textAlign='center';ctx.fillStyle='#cae2c8';ctx.fillText('ASSIST',p.x,p.y+20/z);}
 if(showBoxes){
  ctx.strokeStyle=p.slot?'#f19e8a':'#83d4ac';ctx.lineWidth=1.5/z;ctx.strokeRect(b.x,b.y,b.w,b.h);
  if(hb){ctx.strokeStyle='#f0c36d';ctx.strokeRect(hb.x,hb.y,hb.w,hb.h);}
 }
}
function drawProjectile(q,ctx){const owner=Engine.owner(state,q),color=tagColors[q.def.tag]||owner.f.accent||'#d9d3ae',art=objectArt.get(q.def.asset_id);ctx.save();ctx.translate(q.x,q.y);if(art){const width=(['rocket','rail','explosive','wire'].includes(q.def.tag)?40:24)/Math.max(.5,space.view(state).zoom),height=width*art.bounds.h/art.bounds.w;const direction=Math.sign(q.vx)||q.face||owner.face;
ctx.rotate(Math.atan2((q.vy||0)*direction,Math.abs(q.vx)));
ctx.scale(direction*art.baseFacing,1);ctx.drawImage(art.image,art.bounds.x,art.bounds.y,art.bounds.w,art.bounds.h,-width/2,-height/2,width,height);ctx.restore();return;}ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=2;if(['rocket','explosive','fire'].includes(q.def.tag)){ctx.fillRect(-9,-4,18,8);ctx.globalAlpha=.6;ctx.beginPath();ctx.moveTo(-Math.sign(q.vx)*12,-5);ctx.lineTo(-Math.sign(q.vx)*30,0);ctx.lineTo(-Math.sign(q.vx)*12,5);ctx.fill();}else if(['electric','emp','wire','snare'].includes(q.def.tag)){ctx.beginPath();ctx.arc(0,0,q.radius||8,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.stroke();}else{ctx.beginPath();ctx.moveTo(-Math.sign(q.vx)*20,0);ctx.lineTo(4*Math.sign(q.vx),0);ctx.stroke();ctx.fillRect(-3,-2,6,4);}ctx.restore();}
// Ground response is authored separately from distant water and fog.
// The salvage basin, dry dock and cold store explicitly have dry decks.
function surfaceFor(id){
 const site=id.slice('vb_stage_'.length);
 // Use the precipitation and suspended particles of stage-atmosphere.js.
 // A wet runway does not imply falling rain. The cold hold has dry decking.
 const type=site==='relay_bridge'?'storm':
  ['ferry_terminal','marshalling_yard'].includes(site)?'rain':
  ['container_gantry','dry_dock'].includes(site)?'mist':
  ['paper_archive','prosthetic_ward','wind_tunnel'].includes(site)?'dust':
  site==='ceramic_kiln'?'embers':'clear';
 const wet=type==='rain'||type==='storm'||['customs_causeway','evac_runway'].includes(site);
 const indoor=['cable_intake','prosthetic_ward','desalination','ceramic_kiln','wind_tunnel',
  'service_lift','paper_archive','cold_hold','switchhouse'].includes(site);
 return {id,family:indoor?'indoor':'coast',wet,weather:{type}};
}
let surface;
function attenuateFlashes(){
 try{return JSON.parse(localStorage.getItem('cqc-pass17-match-settings'))?.noFlash===true;}
 catch{return false;}
}
let noFlash=attenuateFlashes();
addEventListener('storage',e=>{if(!e.key||e.key==='cqc-pass17-match-settings')noFlash=attenuateFlashes();});
function draw(){
 const options=state&&optics.adapt(image.get(),state,paused);
 const backdrop=options&&optics.backdrop?.(display,options)||display;
 let ctx=backdrop;
 ctx.clearRect(0,0,1280,720);if(scenery)window.VeilbreakLayers.draw(ctx,scenery,state?.frame||0,false);else if(background)cover(background.image,ctx);else{ctx.fillStyle='#081318';ctx.fillRect(0,0,1280,720);}if(state&&stage)window.VeilbreakAtmosphere.draw(ctx,stage.id,state.frame,scenery);const shade=ctx.createLinearGradient(0,0,0,720);shade.addColorStop(0,'#04101740');shade.addColorStop(.7,'#04101700');shade.addColorStop(1,'#03090dc0');ctx.fillStyle=shade;ctx.fillRect(0,0,1280,720);if(!state)return;
 music.intensity(Math.max((bossState.get(state.a)?.index??-1)+1,(bossState.get(state.b)?.index??-1)+1));
 const {zoom,width}=space.view(state);
 if(surface?.id!==stage.id)surface=surfaceFor(stage.id);
 // Background planes use a fixed lens, including against large machines.
 // Project effects into the same view as the fighters, exactly once.
 const view={
  zoom,toX:x=>x*zoom,toY:y=>Engine.FLOOR+(y-Engine.FLOOR)*zoom,
  noFlash,reducedMotion:fx.reducedMotion(),instancing:options.instancing
 };
 const lights=(options.lights||options.volumes)?window.CQC_OPTIQUE_LUMIERES.collect(state,view):[];
 ctx=optics.begin(display,surface,options,0,1,lights,{state,view,backdrop});
 ctx.save();
 ctx.translate(0,Engine.FLOOR*(1-zoom));
 ctx.scale(zoom,zoom);
 // Trap cues are attached to the illustrated devices, after the dash layer.
 fx.behind(ctx,state.traps.length?{...state,traps:[]}:state);
 flight.behind(ctx,state,stage.id,view);
 window.VeilbreakProps.drawTraps(ctx,state,objectArt,view);
 const actors=[...Engine.onField(state)].sort((a,b)=>Number(space.shape(b).solid)-Number(space.shape(a).solid)||a.y-b.y);
 // Debris belongs to the stage, even when its owner turns away or tags out.
 for(const p of actors)if(space.shape(p).solid)drawActor(p,ctx,view);
 // Both layers pass in front of the rig. The first bounce must not make
 // a plate vanish behind a foot. Pilots still draw in front of debris.
 window.VeilbreakPanels.debris(ctx,state,fx.reducedMotion(),true);
 window.VeilbreakPanels.debris(ctx,state,fx.reducedMotion(),false);
 for(const p of actors)if(!space.shape(p).solid)drawActor(p,ctx,view);
 for(const q of state.projectiles){
  // The simulation decrements delay to zero one frame before actual emission.
  if(q.dead||q.delay>0||!(q.age>0))continue;
  if(!flight.trail(ctx,q,view))fx.trail(ctx,q,actors);
  if(!flight.body(ctx,q,objectArt.get(q.def.asset_id),view))drawProjectile(q,ctx);
 }
 fx.impacts(ctx,state,view);
 flight.impacts(ctx,state,view);
 if(showBoxes){ctx.strokeStyle='#d5c18580';ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(0,568);ctx.lineTo(width,568);ctx.stroke();}
 ctx.restore();
 if(options.spray)window.CQC_OPTIQUE_PARTICULES.draw(ctx,state,view);
 ctx=optics.finish(ctx,surface,options);
 if(scenery)window.VeilbreakLayers.draw(ctx,scenery,state.frame,true);
 const cue=cadence.event(state);
 if(cue&&(cue.kind!=='taunt'||!phaseMessage||state.frame>phaseMessage.until))
  window.VeilbreakCards.draw(ctx,{...cue,reduced:fx.reducedMotion()});
}
function loop(time){const elapsed=Math.min(250,Math.max(0,time-lastTime));lastTime=time;if(!paused&&!loading&&state&&!state.finished){accumulator+=elapsed;let steps=0;while(accumulator>=1000/60&&steps<8){tick();accumulator-=1000/60;steps++;if(paused||state.finished)break;}if(steps===8)accumulator=0;if(steps){draw();updateHUD();}}else accumulator=0;requestAnimationFrame(loop);}
$('tauntButton').onclick=()=>queue(activeTouchSide,'taunt');
function updateTouchLabel(){$('tauntButton').title='Provocation J'+(activeTouchSide+1)+(activeTouchSide?' · Pavé 9':' · T');
 text($('touchPlayer'),'JOUEUR '+(activeTouchSide+1)+' ⇄');$('tagButton').querySelector('kbd').textContent=activeTouchSide?'7':'B';$('assistButton').querySelector('kbd').textContent=activeTouchSide?'8':'V';}
addEventListener('keydown',e=>{if(finale.active||imageDialog.open)return;if(dojo.key(e))return;if(e.code==='Escape'){e.preventDefault();if(dialogKind==='error')return;if(guide.detail&&dialogKind)openGuide('pause');else togglePause();return;}if(dialogKind||loading||!state)return;if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;for(let side=0;side<2;side++){const action=maps[side][e.code];if(!action)continue;e.preventDefault();if(e.repeat)return;queue(side,action,['left','right','down','guard'].includes(action));}});
addEventListener('keyup',e=>{for(let side=0;side<2;side++){const action=maps[side][e.code];if(action)held[side].delete(action);}});
addEventListener('blur',()=>{clearInputs();if(state&&!paused&&!state.finished&&!loading)togglePause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInputs();if(state&&!paused&&!state.finished&&!loading)togglePause();}});
document.querySelectorAll('[data-input]').forEach(button=>{button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);button.dataset.activeSide=String(activeTouchSide);button.classList.add('pressed');queue(activeTouchSide,button.dataset.input,button.hasAttribute('data-hold'));});const release=()=>{held[Number(button.dataset.activeSide||0)].delete(button.dataset.input);button.classList.remove('pressed');};button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);});
$('touchPlayer').onclick=()=>{clearInputs();activeTouchSide=1-activeTouchSide;updateTouchLabel();};$('tagButton').onclick=()=>queue(activeTouchSide,'tag');$('assistButton').onclick=()=>queue(activeTouchSide,'assist');$('pauseButton').onclick=togglePause;$('resumeButton').onclick=resume;$('retryButton').onclick=()=>config&&start(config,exitToken);$('exitButton').onclick=leave;$('dialogExit').onclick=leave;
function openGuide(page){
 const title={tech:'Techniques',finishers:'Neutralisations',help:'Commandes de terrain',pause:'Opération suspendue'}[page];
 showDialog(page,title,'');
}
$('helpButton').onclick=()=>openGuide('help');
$('techniquesButton').onclick=()=>openGuide('tech');
$('finishersButton').onclick=()=>openGuide('finishers');
$('selectionButton').onclick=()=>leave('selection');
$('guideBack').onclick=()=>openGuide('pause');
for(const button of $('guideTab').querySelectorAll('button'))button.onclick=()=>openGuide(button.dataset.page);
$('guideLayout').onchange=e=>{guide.change(e.target.value);openGuide('tech');$('guideLayout').focus();};
$('hitboxButton').onclick=()=>{showBoxes=!showBoxes;$('hitboxButton').setAttribute('aria-pressed',String(showBoxes));};$('trainingReset').onclick=()=>config&&start(config,exitToken);
document.addEventListener('keydown',e=>{if(e.code!=='Tab'||$('dialogBackdrop').hidden)return;const buttons=[...$('battleDialog').querySelectorAll('button,select,summary')].filter(b=>!b.disabled&&b.getClientRects().length);if(!buttons.length)return;const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('battleDialog'))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===$('battleDialog'))){e.preventDefault();first.focus();}});
addEventListener('message',e=>{if(e.source!==parent||parent===window||e.origin!==origin||e.data?.type!=='vb-start')return;if(typeof e.data.token!=='string'||!/^[A-Za-z0-9._:-]{1,160}$/.test(e.data.token)){fault('Identifiant de session invalide.');return;}
 if(e.data.launchSound===true&&navigator.userActivation?.hasBeenActive&&!navigator.connection?.saveData)sound.unlock();
 start(e.data.config,e.data.token);
});
const dataReady=fetch('../../data/veilbreak-content.json').then(r=>{if(!r.ok)throw Error('Données VEILBREAK indisponibles ('+r.status+').');return r.json();}).then(data=>{catalog=data;const all=[...data.fighters,...data.enemies,...data.bosses];actorsById=new Map(all.map(f=>[f.id,f]));actorsByUid=new Map(all.map(f=>[f.uid,f]));stagesById=new Map(data.stages.map(s=>[s.id,s]));if(actorsById.size!==all.length||all.some(f=>!f.combat?.moves||!f.combat?.resource))throw Error('Catalogue de combat incomplet ou doublonné.');return data;});
window.VeilbreakBattle=Object.freeze({version:'p74-veilbreak-client-v1',snapshot:()=>({audio:sound.snapshot(),music:music.snapshot(),cadence:state?cadence.snapshot(state):null,dojo:dojo.snapshot(),finale:finale.snapshot(),ready:!!catalog,loading,paused,dialog:dialogKind,config:config?clone(config):null,frame:state?.frame??0,phase:state?.phase??null,finished:state?.finished??false,winner:state?.winner??null,metrics:state?clone(state.metrics):{},debris:state?window.VeilbreakPanels.snapshot(state,fx.reducedMotion()):[],opponentPanels:window.VeilbreakPanels.condition(state?.b),playerPanels:window.VeilbreakPanels.condition(state?.a),camera:state?{...space.view(state)}:null,planes:scenery?.map(l=>l.role)||[],actors:state?allMembers(state).map(p=>({id:p.f.id,...(state.options.machineDamage?{systems:systems.condition(p)}:{}),rig:machinePacks.has(p.f.id),pieces:machinePacks.get(p.f.id)?.paths.length??0,sprite:spriteFor(p)?.path,pose:currentPose(p,spriteFor(p))?.phase??null,motion:currentPose(p,spriteFor(p))?.action??currentPose(p,spriteFor(p))?.mobility??null,box:Engine.box(p),bounds:space.visible(p,Engine.box(p)),meters:space.shape(p).meters,actorId:p.actorId,side:p.slot,active:p===(p.slot?state.b:state.a),life:p.life,resource:p.r,meter:p.meter,x:p.x,y:p.y,phase:bossState.get(p)?.index??null,attack:p.attack?.name??null})):[],teamCooldowns:state?.teams?.map(t=>({tag:t.tagCooldown,assist:t.assistCooldown,pending:t.pending?.kind||null,assisting:t.assist?.phase||null}))||null,assets:sprites.size+(background?1:0),objectAssets:[...objectArt.keys()],errors:[...errors]})});
dataReady.then(()=>{setLoading(false);post('vb-ready');if(parent===window)start(defaultConfig(),null);else{text($('centerNotice'),'EN ATTENTE DE MISSION');text($('loadText'),'PRÊT');}}).catch(e=>fault(e.message||e));lastTime=performance.now();requestAnimationFrame(loop);
})();
