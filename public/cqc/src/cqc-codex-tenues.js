/* Inspect the same fighter, wardrobe and move timing as the embedded duel.
 * No selections, inputs or match state are written from the viewer. */
(()=>{
  'use strict';
  const dialog=document.getElementById('tenues'),frame=document.getElementById('fightFrame');
  const el=id=>document.getElementById('tenue-'+id);
  const title=el('title'),list=el('fighter'),look=el('look'),move=el('move'),search=el('search');
  const timeline=el('tick'),play=el('play'),notice=el('notice'),phase=el('phase');
  const walk=el('walk'),jump=el('jump'),course=el('course'),cues=el('cues');
  const portrait=el('head'),head=portrait.getContext('2d'),canvas=el('plan'),c=canvas.getContext('2d');
  const art=window.CQC_CODEX_PORTRAITS,images=new Map();
  // A reaction has its own timeline. It never writes to the selected
  // command or sends a hit to the fighters inside the match iframe.
  const reply=el('reaction'),actions=el('actions'),responses=el('responses');
  let studyAction=null,commandTick=null;
  function showReactions(on){
    move.hidden=on;reply.hidden=!on;
    actions.setAttribute('aria-pressed',String(!on));
    responses.setAttribute('aria-pressed',String(on));
  }
  function studyReaction(t){
    const source=studyAction[t];
    const p={...source,face,frame:t,time:t/60,entityKey:'codex-'+fighter.uid+'-'+face,
      nativeSpriteMotion:{worldX:420,velocityX:0,nativeWorldScale:1.12,source:'codex'}};
    if(p.defense)p.defense={...p.defense,face};
    if(p.impact)p.impact={...p.impact,face};
    if(reduced.matches||!runtime.CQC_COMBAT_SPRITES.strideEnabled()){
      p.reducedMotion=true;
      delete p.impact;delete p.defense;
    }
    return p;
  }
  function respond(playBack,at){
    if(!ready||!runtime.CQC_CHOC||!runtime.CQC_GARDE)return;
    const def=reply.value;
    const action=runtime.CQC_CHOC.study(def);
    if(!action)return;
    stop();setWalk(null);studyAction=action.frames;
    showReactions(true);
    timeline.max=studyAction.length-1;
    el('note').textContent=action.note;
    showCues(action.labels,action.cues);
    render(Math.min(+timeline.max,at??0));
    if(playBack&&!reduced.matches)start();
  }
  responses.onclick=()=>{
    if(!ready||!reply.hidden)return;
    commandTick=heldTick??+timeline.value;
    respond(true);
  };
  actions.onclick=()=>{
    if(!ready||reply.hidden)return;
    showReactions(false);studyAction=null;
    technique(false,commandTick??0);commandTick=null;
  };
  reply.onchange=()=>respond(true);

  // Effects are opt-in. The actor remains the only source for portraits,
  // silhouette measurements and the filmstrip. Never sample this overlay.
  const sight=el('effects'),veil=el('overlay');
  const sound=window.CQC_CODEX_ECOUTE?.bind(el('ecoute'),dialog);
  let on=false,ink=null,mark=0,loaded=null,preferences,limit=false,warming=false;
  function noFlash(){
    try{
      const data=localStorage.getItem('cqc-v044-profile');
      if(preferences!==data){
        const settings=JSON.parse(data||'{}').settings||{};
        limit=!!(settings.noFlash||settings.noFlash55||settings.flashes===false);
        preferences=data;
      }
    }catch{return true;}
    return limit;
  }
  function buttons(){
    sight.setAttribute('aria-pressed',String(on));
    sight.title=on?'Masquer les effets des techniques':'Montrer départs, trajectoires et balayages';
    veil.hidden=!on;
  }
  function erase(){
    if(ink)ink.clearRect(0,0,veil.width,veil.height);
  }
  function cancelWarmup(){
    warming=false;
    sight.removeAttribute('aria-busy');
  }
  function prepare(){
    const view=runtime?.CQC_CODEX_VISEE;
    if(!on||!view||!ready||loaded===fighter)return;
    const token=++mark;
    const subject=loaded=fighter;
    // Only the overlay waits for the VFX bridge. Its requests already
    // settle on success, error or timeout. Never swap a partially loaded
    // shell on a paused pose. The character can still play and seek.
    warming=true;
    sight.setAttribute('aria-busy','true');
    function reveal(){
      if(token!==mark)return;
      cancelWarmup();
      if(on&&ready&&dialog.open&&!playing)render(+timeline.value);
    }
    Promise.resolve().then(()=>token===mark&&view.prepare(subject)).then(reveal,()=>{
      if(token===mark){loaded=null;reveal();}
    });
  }
  function toggle(value){
    on=value;mark++;cancelWarmup();loaded=null;erase();buttons();
    if(on)prepare();
    if(ready&&dialog.open)render(+timeline.value);
  }
  sight.onclick=()=>toggle(!on);
  function paintEffects(p,box,t,frame,transform){
    if(!on||warming||!p.versusMove||!runtime.CQC_CODEX_VISEE)return;
    const quiet=reduced.matches||runtime.CQC_COMBAT_SPRITES.strideEnabled()===false;
    if(!ink)ink=veil.getContext('2d');
    if(!ink)return;
    ink.save();
    try{
      runtime.CQC_CODEX_VISEE.draw(ink,{fighter,slot:p.moveSlot,tick:t,face,
        pose:p,box,transform,frame,canvas,noFlash:quiet||noFlash(),reducedMotion:quiet});
    }finally{ink.restore();}
  }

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
  let rig=false,fullPortrait,camera,studyCamera,flightCamera,shifts;
  // A recoil can reach behind the idle arm while a long attack fills
  // the opposite half of the frame. Use a single transform throughout
  // each defensive sequence, including the return to standing. Keep
  // these wide poses safe when the optional camera list is unavailable.
  const reactionFrames={
    'completion44__gru_heavy_44:original':[.922,13,0],
    'core__teliko:cyborg':[.95,6,0],
    'core__fortune:cyborg':[.934,-6,0],
    'core__bigboss_mg1:oc-metalgear-archive':[1,72,0],
    'core__owl:original':[.93,-79,20],
    'roster50__boris_mgr:original':[.91,4,0],
    'roster50__courtney_mgr:original':[1,0,0],
    'pass19__stun_box_pw:oc-metalgear-archive':[1,0,0]
  };
  // Extra reach in the articulated follow-through, in pixels facing right.
  // Shift the full command, including wind-up and recovery, at its usual scale.
  const commandShifts={
    'completion__little_gray_mgs4:original':{specialBack:38},
    'core__fox:official--visiere-ouverte':{super:-20}
  };
  function fitStudy(uid,costume){
    const key=uid+':'+costume;
    camera=window.CQC_CODEX_CADRAGES?.[key];
    const views=window.CQC_CODEX_MOUVEMENTS;
    const pair=views?.[key]||views?.[uid];
    studyCamera=pair?.[0]||reactionFrames[key];
    const [k,x,y]=camera||[1,0,0];
    flightCamera=pair?.[1]||[.69*k,.69*x,.69*y+65];
    shifts=commandShifts[key];
  }
  let gait,heldTick=null,flight=false,direction=0;
  // Suspension half-strokes use the native units of the model. The same
  // gait function drives the return stroke and contact duration in combat.
  const drives={
    core__khamsin:[84,12,'L’exosquelette avance sous le poids de la hache. Les deux mains restent sur le manche.'],
    archive__dwalker:[52,8,'Les deux jambes alternent leurs appuis sous le viseur mobile.'],
    archive__walker_gear:[62,8,'Les vérins du marcheur se replient au passage du pied opposé.'],
    completion__mk2_mgs4:[44,5,'La caméra suit la progression du robot sur ses deux petites jambes.'],
    completion__mk3_mgs4:[48,5,'Le mât optique balaie le terrain au rythme des appuis.'],
    completion__gekko_mgs4:[60,8,'Les jambes organiques absorbent la charge pendant le transfert d’appui.'],
    completion__dwarf_gekko_mgs4:[42,6,'Deux paumes portent la coque. Le troisième bras équilibre la marche.'],
    pass19__gekko_suicide_mgs4:[52,8,'Le capteur surveille le terrain entre deux foulées.'],
    pass19__gekko_missile_mgs4:[66,8,'Le lanceur reste solidaire de la coque pendant la marche.'],
    pass19__gekko_mgr:[48,8,'La jambe arrière se replie avant de reprendre appui.'],
    pass19__dwarf_gekko_trenchcoat_mgs4:[64,8,'Sous le manteau, les unités se coordonnent pour imiter un passant.'],
    pass19__dwarf_gekko_humanoid_mgr:[56,8,'Les bras compensent le transfert de poids de l’unité inférieure.']
  };
  function machineCycle(uid){
    const row=drives[uid];
    if(row){
      const [ticks,stride,note]=row;
      const travel=runtime.CQC_PASS34_LIGHT_ARTICULATION?.gait?.(0,0,stride,0)?.cycle;
      if(travel>0)return {ticks,travel,stride,note};
    }
    if(uid==='pass19__fenrir_mgr')return {ticks:54,note:'Les pattes se relaient en diagonale sous le rail du canon.'};
    if(uid==='core__cunningham')return {ticks:126,label:'Survol',note:'La plateforme tient son altitude pendant que ses armes corrigent leur visée.'};
    if(uid==='pass19__hammerhead_mgr')return {ticks:80,label:'Survol',note:'Les plans canards compensent le tangage. Le canon suit sa ligne de mire.'};
    if(uid==='archive__virgil_at9')return {ticks:94,label:'Balayage',note:'Le viseur parcourt sa glissière pendant l’ouverture des évents du terminal.'};
    if(/^npc53__(reptile|avian|arthropod|mammal)_pod_pw$/.test(uid))
      return {ticks:80,label:'Analyse',note:'Le voyant et les circuits de la nacelle suivent un cycle de détection.'};
    if(/^npc53__(al|gw|jd|tj|tr)_ai_mgs4$/.test(uid))
      return {ticks:96,label:'Signal',note:'Le signal parcourt les liaisons de cette projection fixe.'};
  }
  function cyclePose(base,t){
    const phase=t/gait.ticks;
    const p={...base,action:'walk',walk:true,stridePhase:phase};
    if(!gait.machine)return p;
    // Keep the rider on the platform. Its height regulator runs at
    // three radians per second on the native 60 Hz presentation clock.
    if(fighter.uid==='core__cunningham'){
      p.frame=40*Math.PI*phase;
      p.nearWeaponAimDegrees=face*7*Math.sin(phase*2*Math.PI);
      p.farWeaponAimDegrees=face*5*Math.sin(phase*2*Math.PI-.47);
    }else p.frame=t;
    p.machineMotion={codexPhase:phase,direction:face};
    if(gait.travel)p.machineMotion.travelX=phase*face*gait.travel;
    return p;
  }
  // Scrubbing can visit points out of order. Feed the native, stateless
  // solver one full set of contacts per tick. The two diagonal pairs
  // exchange support on the same 100-unit cycle.
  function pawCycle(model,side,phase){
    const facing=side===1?'right':'left',position=[0,0],feet={};
    const t=2*Math.PI*phase;
    const neutral=model.sample({position,facing});
    for(const {name,foot} of neutral.feet){
      const front=name.startsWith('front'),far=name.endsWith('far');
      const q=(phase+(front!==far?0:.5))%1,u=Math.max(0,(q-.62)/.38);
      const slide=100*(.31-q+u*u*(3-2*u));
      feet[name]={position:[foot[0]+side*slide,foot[1]-(front?29:26)*Math.sin(Math.PI*u)**2],contact:q<=.62};
    }
    return model.sample({position,facing,feet,time:.084*Math.sin(2*t+.13),velocityX:side*100/.9,
      target:[side*600,-210+5*Math.sin(t-.36)]});
  }
  // Fenrir owns a special renderer with two separate views. While this
  // dossier is open the native renderer checks all the original file pins,
  // sharing the three decoded plates between the views.
  let pursuit=null;
  async function openPursuit(signal){
    const native=runtime.CQC_PASS40_FENRIR_CANDIDATE,data=runtime.CQC_PASS40_FENRIR_DATA;
    const images=new Map(),transfers=new Map();
    const options={
      // Each plate occurs in both view manifests. Split its response
      // before either view consumes it. Both loaders still check the pins.
      async fetch(url,init){
        const copy=transfers.get(url);
        if(copy){transfers.delete(url);return (await copy)[1];}
        const pair=runtime.fetch(url,init).then(r=>[r,r.clone()]);
        transfers.set(url,pair);
        return (await pair)[0];
      }
    };
    if(typeof createImageBitmap==='function'){
      options.decode=(bytes,source)=>{
        if(!images.has(source.sha256))images.set(source.sha256,createImageBitmap(new Blob([bytes],{type:'image/png'})));
        return images.get(source.sha256);
      };
    }
    const registry=runtime.CQC_MACHINE_PARTS.create(data.catalog,options);
    signal.addEventListener('abort',()=>{registry.dispose();images.clear();transfers.clear();},{once:true});
    await Promise.all(registry.ids().map(id=>registry.load(id,{signal})));
    if(!signal.aborted)pursuit={native,registry,rigs:runtime.CQC_MACHINE_PARTS.normalizeCatalog(data.catalog)};
  }
  function drawPursuit(p,box){
    const {native,registry}=pursuit,model=native.controller,rig=runtime.CQC_PASS18_MACHINES.physical(fighter.uid,face);
    const pose=p.walk?pawCycle(model,face,p.stridePhase):native.sample(p.entityKey,face,p);
    if(p.walk)p.codexPaws=pose.feet;
    const b=native.neutralBounds(face),pad=box.padding;
    const sc=Math.min((box.width-pad*2)/b.width,(box.height-pad*2)/b.height);
    c.save();
    try{
      c.translate(box.x+box.width/2-sc*(b.left+b.width/2),box.y+box.height-pad-sc*b.bottom);
      c.scale(sc,sc);c.translate(-pose.root[0],-pose.root[1]);
      const state={origin:[pose.root[0],-pose.root[1]],channels:model.channels(pose),flags:pose.flags};
      const drawn=registry.draw(c,rig,state);
      if(drawn&&p.nativeSpriteMotion&&p.attackPhase==='active'&&p.versusMove?.kind==='melee')
        runtime.CQC_FRAPPE_MACHINES?.capture(c,{...p,face},pursuit.rigs.get(rig),runtime.CQC_MACHINE_PARTS,state);
      return drawn;
    }finally{c.restore();}
  }

  // Describe the movement of this outfit. An alternate chassis may
  // travel on wheels even when the regular uniform walks on two feet.
  function movement(){
    const item=runtime.CQC_APPUIS?.get(fighter.uid+':'+fighter.costume)?.rig[6];
    if(!item)return;
    const p=item.propulse;
    if(p?.rotor)return {label:'Survol',note:'Le rotor tourne au-dessus de la cellule. Le canon suit sa propre ligne de mire.'};
    if(p?.wings)return {label:'Vol',note:'Les volets corrigent l’assiette pendant que les réacteurs orientent la poussée.'};
    if(p?.talon)return {note:'Les pointes portent la charge à tour de rôle. Les articulations se replient pour dégager le sol.'};
    if(p?.walker)return {note:'Les vérins prennent le relais à chaque appui.'};
    if(p?.wheel)return {label:'Roulage',note:p.grip?
      'La main entraîne la roue puis relâche la jante entre deux poussées.':
      'Le levier commande la progression du fauteuil motorisé.'};
    if(p?.display)return {label:'Signal',note:'Le signal se propage dans les circuits de la projection.'};
    if(p?.eye)return {label:'Balayage',note:'L’optique parcourt le secteur. Les capteurs se réorientent à son passage.'};
    if(p?.eye===null)return {label:'Analyse',note:'La nacelle reste en place pendant le cycle de ses panneaux mobiles.'};
    if(item.metal?.legs.some(leg=>leg.axles))return {label:'Roulage',note:'Le châssis repose sur ses essieux. Les roues suivent la progression au sol.'};
    if(item.skates)return {label:'Glisse',note:'Un patin porte le poids du corps pendant que l’autre revient sous la hanche.'};
    if(item.brace)return {label:'Appuis',note:item.brace.knee?
      'Le genou reste au sol pendant le transfert du poids vers l’avant.':
      'La poussée rapproche le bassin du point d’appui.'};
    if(item.staff)return {note:'La pointe reste au sol pendant que le bras accompagne le pas.'};
    if(item.threads)return {note:'Les fils suivent la main qui porte la marionnette.'};
    if(item.gown)return {note:'La main relève les plis de la robe pour dégager le pas.'};
  }
  // Only offer a single-cell cycle for its calibrated source hash.
  function cycle(){
    if(rig||runtime.CQC_PASS21_MACHINE_COSTUME_RUNTIME?.has(fighter)){
      const spec=runtime.CQC_COMBAT_SPRITES.strideEnabled()&&machineCycle(fighter.uid);
      if(spec)return {...spec,machine:true};
      return;
    }
    // load() has already decoded this costume. Reading the private entry
    // is enough to time the preview, without equipping it on either side.
    const sprites=runtime.CQC_COMBAT_SPRITES,entry=sprites.getPlayableEntry(fighter.uid,fighter);
    const clip=entry?.actions.walk;
    if(!clip?.frames.length)return;
    if(clip.frames.length===1){
      if(sprites.hasStride(fighter,clip.frames[0])&&sprites.strideEnabled())return {ticks:36,articulated:true,...movement()};
    }else if(clip.loop&&clip.fps>0){
      return {ticks:Math.ceil(60*clip.frames.length/clip.fps),articulated:false};
    }
  }
  // The range includes the last planted pose, 33 airborne poses and
  // the first contact. The engine updates vy before advancing y.
  function airborne(t){
    const launch=12.6,gravity=.72;
    const velocity=face*direction*4.4*Math.max(.78,Math.min(1.2,fighter.speed||1));
    const dx=t*velocity;
    const height=gravity*t*(34-t)/2;
    const jump=t>0&&t<34;
    // The trench coat's second idle drawing plants the back foot. Land
    // on the same pair of feet used to take off, keeping the flight clock.
    const replant=t===34&&fighter.uid==='pass19__dwarf_gekko_humanoid_mgr'&&fighter.costume==='trenchcoat';
    return {action:jump?'jump':'idle',jump,codexJump:true,frame:t,airSpeed:launch,
      actionTime:replant?0:t/60,
      airVelocity:jump?gravity*t-launch:undefined,dx,height,
      nativeSpriteMotion:{worldX:420+dx,velocityX:velocity,nativeWorldScale:1.12,source:'codex'}};
  }
  function showCues(labels,ticks){
    cues.hidden=!ticks;
    if(!ticks)return;
    for(const [i,button] of Array.from(cues.children).entries()){
      const at=ticks[i];
      button.textContent=labels[i];
      button.disabled=at>+timeline.max;
      button.dataset.tick=at;
      button.setAttribute('aria-label',labels[i]+' · image '+(at+1));
      button.onclick=()=>{stop();render(at);};
    }
  }
  function setCourse(n){
    direction=n;
    for(const button of course.children)button.setAttribute('aria-pressed',String(+button.value===n));
  }
  function setWalk(tick,rising=false){
    heldTick=tick;flight=rising;
    const stride=tick!==null&&!rising;
    walk.toggleAttribute('data-active',stride);
    walk.setAttribute('aria-pressed',String(stride));
    walk.textContent=stride?'Retour au geste':gait?.label||'Marche';
    jump.setAttribute('aria-pressed',String(rising));
    jump.textContent=rising?'Retour au geste':'Saut';
    course.hidden=!rising;
  }
  function enable(active){
    for(const id of ['enlarge','face','move','actions','responses','reaction','speed','prev','next','tick','play'])el(id).disabled=!active;
  }
  function stop(){
    sound?.stop();
    cancelAnimationFrame(raf);playing=false;play.textContent='Lire';
  }
  function clear(){
    stop();request?.abort();ready=false;pursuit=null;studyAction=null;
    mark++;cancelWarmup();loaded=null;erase();
    gait=null;setWalk(null);walk.hidden=jump.hidden=cues.hidden=true;setCourse(0);
    enable(false);el('retry').hidden=true;
    canvas.dataset.ready='false';portrait.dataset.ready='false';delete portrait.dataset.kind;
    delete portrait.dataset.uid;delete portrait.dataset.costume;delete portrait.dataset.file;
    portrait.removeAttribute('aria-label');
    fullPortrait=null;
    c.clearRect(0,0,canvas.width,canvas.height);head.clearRect(0,0,424,424);
    phase.textContent='';notice.textContent='';
  }
  // A full cycle includes the shorter glance between breaths. Align its
  // end to the native sheet without changing the speed of its drawings.
  function restLength(){
    const sprites=runtime.CQC_COMBAT_SPRITES;
    if(!sprites.strideEnabled()||rig||runtime.CQC_PASS21_MACHINE_COSTUME_RUNTIME?.has(fighter))return 90;
    const cycle=runtime.CQC_CADENCE?.restTicks?.(fighter.uid);
    if(!cycle)return 90;
    const clip=sprites.getPlayableEntry(fighter.uid,fighter)?.actions.idle;
    if(!clip?.loop||!(clip.frames.length>1&&clip.fps>0))return cycle;
    const length=60*clip.frames.length/clip.fps;
    return Math.max(1,Math.round(length*Math.max(1,Math.round(cycle/length))));
  }
  function pose(t){
    const slot=move.value,m=fighter.combat.moves[slot];
    const base={time:t/60,actionTime:t/60,face,entityKey:'codex-'+fighter.uid+'-'+face};
    if(flight)return {...base,...airborne(t)};
    if(heldTick!==null)return cyclePose(base,t);
    if(studyAction)return studyReaction(t);
    if(!m){
      if(!runtime.CQC_COMBAT_SPRITES.strideEnabled())return {...base,action:'idle'};
      if(rig||runtime.CQC_PASS21_MACHINE_COSTUME_RUNTIME?.has(fighter))return {...base,action:'idle',frame:t};
      const cycle=runtime.CQC_CADENCE?.restTicks?.(fighter.uid);
      if(!cycle)return {...base,action:'idle'};
      return {...base,action:'idle',frame:t,restFrame:Math.floor(t*cycle/(Number(timeline.max)+1)),
        nativeSpriteMotion:{worldX:420,velocityX:0,nativeWorldScale:1.12,source:'codex'}};
    }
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
  // The two views of a machine can differ in width, especially with a
  // raised weapon. The narrower view must retain the other view’s scale.
  function fitMachineStudy(box){
    const rigs=runtime.CQC_PASS18_MACHINES;
    if(fighter.uid==='core__cunningham'||!rigs.bounds)return;
    const a=rigs.bounds(rigs.physical(fighter.uid,1));
    const b=rigs.bounds(rigs.physical(fighter.uid,-1));
    if(!a||!b)return;
    const border=2*box.padding;
    const height=border+(box.width-border)*Math.min(a.height/a.width,b.height/b.width);
    if(height<box.height){
      box.y+=(box.height-height)/2;
      box.height=height;
    }
  }
  function render(t,before){
    if(!ready)return;
    erase();
    const p=pose(t);
    if(on&&p.versusMove?.kind==='projectile'){
      const view=runtime.CQC_CODEX_VISEE;
      p.nativeSpriteMotion=view?.motion?.(fighter,p.moveSlot,face)||{};
      if(rig&&p.versusMove.aimAtBody&&!reduced.matches&&runtime.CQC_COMBAT_SPRITES.strideEnabled())
        Object.assign(p,view?.orient?.(fighter,p.moveSlot,t,face));
    }
    if(on&&p.versusMove?.kind==='melee'&&p.attackPhase==='active')p.nativeSpriteMotion={source:'codex'};
    const box={x:0,y:0,width:840,height:780,padding:rig?64:95,selection:!!(p.walk&&gait.articulated)};
    c.clearRect(0,0,840,780);
    // The combat camera centres the reach of long attacks. Single-cell
    // movement has its own bounds for the whole step in selectionGeometry.
    // Combining both offsets can push the other end of the chassis out.
    const shift=shifts?.[p.moveSlot];
    const dx=shift&&runtime.CQC_CADENCE&&runtime.CQC_COMBAT_SPRITES.strideEnabled()?shift:0;
    // A walk can interrupt a reaction without closing its tab.
    const reaction=heldTick===null&&studyAction;
    if(rig&&!pursuit&&(flight||reaction)&&window.CQC_CODEX_MOUVEMENTS?.[fighter.uid])fitMachineStudy(box);
    const view=flight?flightCamera:(reaction&&studyCamera)||camera;
    const framing=!box.selection&&(view||dx);
    if(framing){
      const [k,x,y]=view||[1,0,0];
      // The jump still travels the whole ballistic arc. The camera never
      // follows the feet or refits itself when the knees fold at the apex.
      const travel=flight?1.23*(p.dx-17*(p.nativeSpriteMotion.velocityX||0)):0;
      const rise=flight?1.23*p.height:0;
      c.save();
      c.setTransform(k,0,0,k,420*(1-k)+face*(x+dx)+travel,390*(1-k)+y-rise);
    }
    const transform=on&&p.versusMove?c.getTransform():null;
    let painted;
    try{
      const riding=p.walk&&fighter.uid==='core__cunningham';
      painted=pursuit?drawPursuit(p,box):
        rig?runtime.CQC_PASS18_MACHINES.drawFitted(c,fighter.uid,box,face,riding?{...p,action:'idle',walk:false}:p):
        runtime.CQC_NATIVE_WARDROBE.known(fighter.uid,fighter.costume)?
          runtime.CQC_NATIVE_WARDROBE.drawPreview(c,fighter,box,face,p):
          runtime.CQC_COMBAT_SPRITES.drawFitted(c,fighter,box,face,p);
    }finally{if(framing)c.restore();}
    if(!painted){failed();return;}
    paintEffects(p,box,t,painted,transform);
    timeline.value=t;
    const name=p.study||(flight?(t===0?'Appui':t<17?'Montée':t<19?'Sommet':t<34?'Descente':'Réception'):
      p.walk?gait.label||'Marche':{startup:'Préparation',active:'Action',recovery:'Reprise'}[p.attackPhase]||'Repos');
    phase.textContent=name+'  ·  '+(t+1)+' / '+(+timeline.max+1);
    timeline.setAttribute('aria-valuetext',phase.textContent);
    if(!cues.hidden){
      let current=0;
      for(const b of cues.children)if(!b.disabled&&+b.dataset.tick<=t)current=b;
      for(const b of cues.children){
        if(b===current)b.setAttribute('aria-current','step');
        else b.removeAttribute('aria-current');
      }
    }
    canvas.dataset.ready='true';canvas.dataset.pose=p.study?'reaction':flight?'jump':p.walk?'walk':p.attackPhase||'idle';
    if(before!==undefined&&playing)sound?.step(runtime,fighter,p,t,before,+timeline.max,gait,studyAction);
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
    const action=heldTick===null&&!studyAction&&fighter.combat.moves[move.value];
    if(action&&before<action.startup&&progress>=action.startup+action.active)progress=action.startup;
    if(flight&&before<max&&progress>=max+1)progress=max;
    if(progress>=max+1){progress=0;}
    const tick=Math.floor(progress);
    if(before!==tick)render(tick,before);
    if(playing)raf=requestAnimationFrame(advance);
  }
  function start(){
    if(!ready)return;
    progress=Number(timeline.value);playing=true;play.textContent='Pause';
    if(!progress)sound?.step(runtime,fighter,pose(0),0,-1,+timeline.max,gait,studyAction);
    stamp=performance.now();raf=requestAnimationFrame(advance);
  }
  function technique(auto,tick){
    if(!reply.hidden){respond(auto,tick);return;}
    stop();setWalk(null);
    const m=fighter.combat.moves[move.value];
    el('role').textContent=[fighter.ep,look.selectedOptions[0]?.textContent].filter(Boolean).join(' · ');
    timeline.max=m?Math.max(0,m.startup+m.active+m.recovery-1):restLength()-1;
    el('note').textContent=m?m.counterplay||fighter.role:'';
    showCues(['Préparation','Action','Reprise'],m?[0,m.startup,m.startup+m.active]:null);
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
    fitStudy(uid,costume);
    rig=costume==='original'&&parts.hasComposite(uid);
    const loading=setTimeout(()=>{if(!own.signal.aborted)notice.textContent='Ouverture du dossier…';},220);
    try{
      const painting=art.lookup(uid,costume);
      const decoded=painting&&decode(painting.file);
      const library=runtime.CQC_NATIVE_WARDROBE;
      if(rig&&uid===runtime.CQC_PASS40_FENRIR_CANDIDATE?.uid){
        await openPursuit(own.signal);
      }else if(rig){
        if(!await parts.whenReadyComposite(uid,{retry:true})||!parts.ready(uid,{face}))throw Error('Machine indisponible');
      }else if(library.known(uid,costume)){
        await library.ensure(uid,costume,{retry:true,signal:own.signal});
      }else if(!await runtime.CQC_COMBAT_SPRITES.whenReady(uid,{...fighter,retry:true}))throw Error();
      if(own.signal.aborted||!dialog.open)return;
      notice.textContent='';ready=true;enable(true);prepare();
      gait=cycle();walk.hidden=!gait;
      jump.hidden=!runtime.CQC_ENVOL||!runtime.CQC_COMBAT_SPRITES.strideEnabled();
      canvas.dataset.uid=uid;canvas.dataset.costume=costume;
      canvas.setAttribute('aria-label',fighter.name+' · '+look.selectedOptions[0].textContent);
      const slot=move.value;move.value='idle';studyAction=null;render(0);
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
    commandTick=null;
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
  // Magnify the whole sequence, keeping the cursor and phase landmarks
  // available and preserving the same sampling rectangle throughout.
  const focus=el('focus'),details=dialog.querySelector('.tn-info');
  function study(value){
    details.hidden=value;
    dialog.toggleAttribute('data-study',value);
    focus.setAttribute('aria-pressed',String(value));
    focus.textContent=value?'Réduire':'Agrandir';
    focus.title=value?'Afficher le dossier et les techniques':'Voir le mouvement en grand';
  }
  focus.onclick=()=>study(!details.hidden);
  dialog.addEventListener('cancel',e=>{
    if(details.hidden){e.preventDefault();study(false);focus.focus();}
  });
  const panel=dialog.querySelector('.tn-stage');
  panel.addEventListener('dblclick',e=>{
    if(e.target.closest('button'))return;
    if(ready)study(!details.hidden);
  });
  dialog.addEventListener('keydown',e=>{
    // Collapse the study view before the browser dismisses the modal.
    // Repeated native cancel events can lose their cancelable flag.
    if(e.key==='Escape'&&details.hidden&&!e.defaultPrevented){
      e.preventDefault();study(false);focus.focus();return;
    }
    if(!ready||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select,textarea'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      stop();
      const direction=e.key==='ArrowLeft'?-1:1;
      render(Math.max(0,Math.min(+timeline.max,+timeline.value+direction)));
    }else if(e.key==='Home'||e.key==='End'){
      e.preventDefault();stop();render(e.key==='Home'?0:+timeline.max);
    }else if(e.key.toLowerCase()==='l'&&!e.repeat){
      e.preventDefault();play.click();
    }
  });

  function open(){
    runtime=frame.contentWindow;
    const game=runtime.__CQC055Versus;
    if(!game)return;
    sight.hidden=!runtime.CQC_CODEX_VISEE;
    el('ecoute').hidden=!sound||!runtime.CQC_BRUITAGES?.preview;
    responses.disabled=!runtime.CQC_CHOC?.study||!runtime.CQC_GARDE;
    showReactions(false);commandTick=null;
    roster=game.fighters;
    search.value='';face=1;
    const selected=window.__CQC053Roster.getPicks();
    const actor=selected.at(-1)||window.__CQC053Roster.fighters.find(f=>f.name===document.querySelector('#roster b')?.textContent)?.uid;
    study(false);dialog.showModal();filter(actor);details.scrollTop=0;el('close').focus();
  }
  el('open').onclick=open;
  el('close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{clear();toggle(false);});
  search.oninput=()=>filter(list.value);
  list.onchange=()=>show();look.onchange=load;el('retry').onclick=load;
  move.onchange=()=>{
    studyAction=null;commandTick=null;showReactions(false);technique(!reduced.matches);
  };
  function travel(rising){
    if(!ready||(!rising&&!gait))return;
    if(heldTick!==null&&flight===rising){technique(false,heldTick);return;}
    stop();setWalk(heldTick??+timeline.value,rising);
    timeline.max=rising?34:gait.ticks-1;
    el('note').textContent=rising?'Choisis un élan pour observer le décollage et le retour au sol.':
      gait.note||'Un cycle sur place. Avance image par image pour examiner les appuis.';
    if(rising)showCues(['Départ','Sommet','Réception'],[0,17,34]);
    else showCues(null,null);
    render(0);
    if(!reduced.matches)start();
  }
  walk.onclick=()=>travel(false);
  jump.onclick=()=>travel(true);
  for(const button of course.children)button.onclick=()=>{
    if(!ready||!flight)return;
    setCourse(+button.value);render(+timeline.value);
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
    jump.hidden=!runtime.CQC_ENVOL||!runtime.CQC_COMBAT_SPRITES.strideEnabled();
    if(heldTick!==null&&(flight?jump.hidden:!next))technique(false,heldTick);
    gait=next;walk.hidden=!gait;
    if(on&&!studyAction&&heldTick===null&&move.value!=='idle')render(+timeline.value);
    if(heldTick===null&&studyAction){respond(false,+timeline.value);return;}
    if(heldTick===null){
      setWalk(null);
      if(move.value==='idle')technique(false,Math.min(+timeline.value,restLength()-1));
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
