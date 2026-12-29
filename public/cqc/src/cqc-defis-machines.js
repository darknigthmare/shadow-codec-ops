/* Shared presentation of the five stand-alone encounters. The simulators keep
 * ownership of time, hit boxes, choices and saves. Stage ground 598 → arena 590. */
(function(root){
  'use strict';
  const scenes=root.CQC_PASS27_ARSENAL_NATIVE_SCENES;
  const pilot=root.CQC_PASS27_ARSENAL_NATIVE_PLAYER;
  const fx=root.CQC_PASS18_ARSENAL_VFX;
  const optics=root.CQC_OPTIQUE;
  const options=root.CQC_OPTIQUE_OPTIONS;
  const shift=8, camera={tx:0,ty:-shift,zoom:1};
  const cards={
    ray:{id:'ray_mgR',cell:15,unit:'R-00',pilot:'Raiden · Corps standard'},
    grad:{id:'grad',cell:16,unit:'R-02',pilot:'Raiden · Corps custom'},
    excelsus:{id:'excelsus',cell:17,unit:'R-07',pilot:'Raiden · Corps custom'},
    kodoque:{id:'kodoque',cell:18,unit:'AC!D',pilot:'Snake · Nikita',ep:'AC!D',hero:'SNAKE',weapon:'cards'},
    chaioth:{id:'chaioth',cell:19,unit:'AC!D 2',pilot:'Snake · Stinger',ep:'AC!D 2',hero:'SNAKE',weapon:'cards'}
  };
  const views=new WeakMap();
  const durations={destroy:55,parry:30,hit:18,player:17};
  function clock(s){return Math.max(0,Math.floor(s.machineClock??((s.startedAt-s.t)*60)))}
  function view(s){
    if(!views.has(s))views.set(s,{def:cards[s.boss],frame:0,tick:0,player:{},stats:{},fx:[],bullets:[],wreckage:[]});
    return views.get(s);
  }
  function impact(s,point,kind='hit',part=s.target){
    if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return;
    root.CQC_BRUITAGES?.impact(kind,point.x,s,part);
    const owner=view(s),hit={x:point.x,y:point.y+shift,part,tick:clock(s),unit:0};
    owner.fx.push({...hit,kind,t:durations[kind]});
    if(kind==='destroy')owner.wreckage.push(hit);
  }
  function background(c,s,paused){
    const owner=view(s),p=s.player;
    owner.frame=owner.tick=clock(s);
    owner.stats.shots=s.shots||0;
    Object.assign(owner.player,{x:p.x,y:p.y+shift,face:1,hp:p.hp,vy:p.vy,crouch:p.crouch,
      card:p.card,reload:p.card==='reload'?1:0,cd:(p.action||0)*60});
    owner.fx=owner.fx.filter(f=>(f.t=durations[f.kind]-(owner.tick-f.tick))>0);
    owner.bullets=s.projectiles.filter(b=>!b.nativePending&&!(b.delay>0)).map(b=>({x:b.x,y:b.y+shift,
      kind:b.type==='nikita'||b.type==='stinger'?'missile':b.type||b.kind,owner:b.side==='boss'?'enemy':'player'}));
    const settings=optics.adapt(options.get(),owner,paused);
    const far=optics.backdrop(c,settings);
    far.save();far.translate(0,-shift);
    scenes.drawBackground(far,owner,c);
    owner.image=fx.prepare(far,owner,settings);
    far.fillStyle='#061116';far.fillRect(0,720,1280,shift);
    far.restore();
    if(far!==c)c.drawImage(far.canvas,0,0,1280,720);
    c.save();c.translate(0,-shift);
    fx.ground(c,owner,owner.image,camera);
    c.restore();
    if(owner.def.weapon==='cards')relay(c,p);
  }
  function relay(c,p){
    const here=p.grounded&&p.x<165;
    c.save();
    c.fillStyle=here?'#aaf4ce':'#ccdecc';c.fillRect(48,591,117,3);
    c.fillStyle='#031414dc';c.fillRect(44,599,125,31);
    c.font='bold 17px monospace';c.textAlign='center';c.fillStyle=here?'#aaf4ce':'#ccdecc';
    c.fillText(here?'↓ + I':'RELAIS',106,621);c.restore();
  }
  function operator(c,s){
    const owner=view(s),p=s.player;
    // A native human measures 200 in the Arsenal and 82 in these two episodes.
    c.save();c.translate(p.x,p.y);c.scale(p.h/200,p.h/200);
    c.translate(-p.x,-p.y-shift);
    if(p.inv>0)c.globalAlpha=.66;
    pilot.draw(c,owner);c.restore();
  }
  function foreground(c,s,point){
    const owner=view(s);
    c.save();c.translate(0,-shift);
    fx.emission(c,owner,owner.image);
    for(const f of owner.fx)fx.impact(c,f);
    c.restore();
    fx.sparks(c,owner,owner.image,camera);
    c.save();c.translate(0,-shift);scenes.drawForeground(c,owner);c.restore();
    // Readability pass stays at native resolution, after the two scenery planes.
    c.save();
    const shade=c.createLinearGradient(0,0,0,199);
    shade.addColorStop(0,'#020a11de');shade.addColorStop(.7,'#020a11a6');shade.addColorStop(1,'#020a1100');
    c.fillStyle=shade;c.fillRect(0,0,1280,199);
    if(point&&!(s.transitionT>0)){
      c.translate(point.x,point.y);c.beginPath();
      for(let i=0;i<4;i++){c.moveTo(9,19);c.lineTo(19,19);c.lineTo(19,9);c.rotate(Math.PI/2)}
      c.strokeStyle='#071012';c.lineWidth=5;c.stroke();
      c.strokeStyle='#ffe584';c.lineWidth=2.5;c.stroke();
    }
    c.restore();
  }
  // Keep the entire hit area visible without hiding the pilot. The side
  // markers close as the warning expires. They never shorten the hitbox.
  function threat(c,h,opts){
    const {x,y,w,h:height}=h,wait=h.warn??h.t??0,warning=wait>0;
    if(![x,y,w,height].every(Number.isFinite)||w<=0||height<=0)return;
    const ink=warning?'#ffd172':'#ff846b';
    const elapsed=opts.reducedMotion?1:1-Math.min(1,wait/Math.max(.01,h.initialWarn||1));
    c.save();
    const wash=c.createLinearGradient(0,y,0,y+height);
    wash.addColorStop(0,ink+'54');wash.addColorStop(.24,ink+'1c');
    wash.addColorStop(.76,ink+'13');wash.addColorStop(1,ink+'4f');
    c.fillStyle=wash;c.fillRect(x,y,w,height);
    if(!warning)root.CQC_PASS18_VFX?.drawBoxHazard(c,h,opts);
    c.lineWidth=1.5;c.strokeStyle=ink;
    c.setLineDash(warning?[10,8]:[]);
    c.strokeRect(x,y,w,height);c.setLineDash([]);
    const leg=Math.min(height/2,13),reach=Math.min(19,w/4);
    c.beginPath();
    for(const dir of [-1,1]){
      const start=dir===1?x:x+w;
      for(const sign of [-1,1]){
        const edge=sign===1?y:y+height;
        c.moveTo(start,edge+leg*sign);c.lineTo(start,edge);c.lineTo(start+reach*dir,edge);
      }
      if(warning){
        const left=start+dir*(reach+3);
        c.moveTo(left,y+height);c.lineTo(left+dir*(w/2-reach-3)*elapsed,y+height);
      }
    }
    c.lineWidth=6;c.strokeStyle='#130e07a8';c.stroke();
    c.lineWidth=3;c.strokeStyle=ink;c.stroke();
    if(warning&&w>=340){
      const cue=[h.low?'SAUT':h.high?'SE BAISSER':'',h.parryable?'PARADE':''].filter(Boolean).join('   /   ');
      if(cue){
        const cx=x+w*.42,cy=y-22;
        c.font='bold 17px monospace';c.textAlign='center';c.textBaseline='middle';
        const half=c.measureText(cue).width/2+17;
        c.fillStyle='#061017ef';c.fillRect(cx-half,cy-14,half*2,28);
        c.fillStyle=ink;c.fillRect(cx-half,cy-14,3,28);c.fillText(cue,cx,cy+1);
      }
    }
    c.restore();
  }
  function diagnostics(s){
    const v=s&&views.get(s);
    return {scene:scenes.diagnostics(),tick:v?.tick,files:v?.def.id,quality:v?.image?.settings.quality,
      wreckage:v?.wreckage.map(hit=>({...hit}))||[],impacts:v?.fx.length||0};
  }
  // Combine held keys and simultaneous touches. Releasing the same button on
  // one device must not release another finger or a physical keyboard key.
  function controls(rootEl,keys,callbacks){
    const held=new Map();
    const arrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'];
    const actions=['KeyI','KeyJ','KeyK','KeyL','KeyR','Escape'];
    let jump=false;
    const buttons=Array.from(rootEl.querySelectorAll('[data-action]'));
    function refresh(code){
      const on=[...held.values()].includes(code);
      if(on)keys.add(code);else keys.delete(code);
      for(const b of buttons)if(b.dataset.action===code)b.classList.toggle('pressed',on);
    }
    function release(id){
      const code=held.get(id);if(!code)return;
      held.delete(id);refresh(code);
    }
    function clear(){
      held.clear();jump=false;keys.clear();
      for(const b of buttons)b.classList.remove('pressed');
    }
    function press(id,code){
      if(held.has(id))return;
      if(code==='Escape'){clear();callbacks.pause();return}
      if(!callbacks.active())return;
      held.set(id,code);refresh(code);
      if(code==='ArrowUp')jump=true;
      if(actions.includes(code))callbacks.action(code);
    }
    function handle(e){
      if(e.type==='keyup'){release(e.code);return}
      if(e.altKey||e.ctrlKey||e.metaKey||!callbacks.running()||rootEl.hidden)return;
      if(!actions.includes(e.code)&&!arrows.includes(e.code))return;
      if(!callbacks.active()&&e.code!=='Escape')return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)press(e.code,e.code);
    }
    root.addEventListener('keydown',handle,true);
    root.addEventListener('keyup',handle,true);
    for(const b of buttons){
      b.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        e.preventDefault();
        if(b.hasPointerCapture?.(e.pointerId)===false&&e.isTrusted)b.setPointerCapture(e.pointerId);
        press(e.pointerId,b.dataset.action);
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>release(e.pointerId));
      b.addEventListener('click',e=>{
        if(e.detail!==0)return;
        press(b,b.dataset.action);release(b);
      });
    }
    function interrupt(){
      clear();
      if(callbacks.active())callbacks.pause();
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
    root.addEventListener('blur',interrupt);
    return {clear,jump(){
      const wantsJump=jump||keys.has('ArrowUp');
      jump=false;return wantsJump;
    }};
  }
  function install(mod,rootEl,ui){
    const acid=mod==='acid31', $=name=>document.getElementById(mod+'-'+name);
    const tiles=Array.from(rootEl.querySelectorAll('[data-'+mod+'-boss]'));
    const title=$('intro-title'),text=$('intro-text'),unit=rootEl.querySelector('.unit');
    const start=$('start'),launch=$('intro-start'),intro=ui.intro;
    const stage=rootEl.querySelector('.stage-name'),art=intro.querySelector('.portrait');
    const info=rootEl.querySelector('.operation'),cardID=b=>b.getAttribute('data-'+mod+'-boss');
    const consoleEl=rootEl.querySelector('.console');
    const panel=document.createElement('div');
    panel.className='intel';
    const health=document.createElement('strong'),target=document.createElement('span');
    const supplies=document.createElement('span'),countdown=document.createElement('b');
    panel.append(health,countdown,target,supplies);
    consoleEl.before(panel);
    const action=code=>consoleEl.querySelector('[data-action="'+code+'"]');
    const keys={fire:action('KeyI'),sub:action('KeyJ'),special:action('KeyK'),extra:action('KeyR')};
    const label=(btn,title)=>{
      if(btn.getAttribute('aria-label')===title)return;
      btn.setAttribute('aria-label',title);
      btn.querySelector('.key-label').textContent=title;
    };
    const set=(node,text)=>{if(node.textContent!==text)node.textContent=text};
    let previewID='';
    function image(node,id){
      const cell=cards[id].cell;
      node.style.backgroundPosition=((cell%7)*100/6)+'% '+(Math.floor(cell/7)*25)+'%';
    }
    for(const b of tiles)image(b.querySelector('.miniature'),cardID(b));
    options.mountDialog($('optique'));
    root.CQC_BRUITAGES?.mount($('resume'));
    function cancel(){
      root.CQC_BRUITAGES?.silence();
      scenes.cancelPending();pilot.cancelPendingLaunch();
      root.CQC_PASS16_ACID_ART?.cancel();root.CQC_PASS18_MACHINES.cancelPendingLaunch();
      root.CQC_PASS18_VFX.cancelPendingLaunch();
    }
    function preview(id,mode){
      previewID=id;
      const def=cards[id],record=scenes.bindings().find(r=>r.id===def.id);
      for(const b of tiles){
        const selected=cardID(b)===id;
        b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));
      }
      for(const b of rootEl.querySelectorAll('[data-'+mod+'-mode]')){
        const chosen=b.getAttribute('data-'+mod+'-mode')===mode;
        b.classList.toggle('active',chosen);b.setAttribute('aria-pressed',String(chosen));
      }
      const tile=tiles.find(b=>cardID(b)===id);
      rootEl.classList.remove('engaged');
      intro.hidden=false;ui.pause.hidden=ui.result.hidden=true;
      unit.textContent=def.unit+'  /  '+def.pilot;
      stage.textContent=record?.name||'';
      title.textContent=tile.querySelector('strong').textContent;
      text.textContent=tile.querySelector('.orders').textContent;
      const chain=mode==='chronicle'&&!acid;
      info.textContent=chain?'Enchaînez RAY, GRAD et EXCELSUS. Vos ressources reviennent entre les combats.':
        mode==='chronicle'?'Classez le résultat dans le dossier de cette mission.':'Affrontez uniquement la machine choisie.';
      start.textContent=launch.textContent=chain?'Commencer l’archive':'Lancer l’opération';
      image(art,id);
      const canvas=$('canvas');canvas.style.visibility='hidden';
      // A stale request can finish after a selection change. It must not paint
      // over the new choice, an active frame or the result screen.
      const show=()=>{
        if(id!==previewID||intro.hidden||!scenes.ready(def))return;
        const c=canvas.getContext('2d'),owner={def,tick:0};
        scenes.drawBackground(c,owner);scenes.drawForeground(c,owner);
        canvas.style.visibility='';
      };
      if(scenes.ready(def))show();else scenes.preload(def).then(show).catch(()=>{});
    }
    function wait(id,mode,resume){
      const def=cards[id];
      if(scenes.deferLaunch(def,mode,resume))return true;
      return acid&&pilot.deferLaunch(def,resume,mode);
    }
    function engage(id){
      previewID='';
      $('canvas').style.visibility='';
      rootEl.classList.add('engaged');intro.hidden=true;
      label(keys.sub,acid?(id==='kodoque'?'Chaff':'EMP'):'Parade');
      $('canvas').focus({preventScroll:true});
    }
    function sync(s,name,time,blade=false){
      const p=s.player,cut=p.bladeModeT>0;
      const near=p.grounded&&p.x<165;
      const parry=!acid&&!cut&&!p.parryT&&!p.parryCd&&!p.attackT&&!p.healT&&p.inv<.9&&
        s.hazards.some(h=>h.parryable&&!h.hit&&h.warn>0&&h.warn<.28);
      const priority=acid?(!p.ammo?keys.extra:null):cut?keys.fire:parry?keys.sub:blade&&p.fc>=25?keys.special:null;
      for(const b of [keys.extra,keys.fire,keys.special,keys.sub]){
        if(b.classList.contains('priority')!==(b===priority))b.classList.toggle('priority',b===priority);
      }
      label(keys.fire,acid?'Carte':cut?'Coupe':'Frappe');
      label(keys.special,acid?'Cible':s.boss==='grad'&&!cut&&!blade&&p.emp>0?'EMP':'Lame');
      set(health,(acid?'Snake':'Raiden')+' · '+Math.ceil(p.hp/p.maxHp*100)+' %');
      set(countdown,time);
      set(target,s.transitionT>0?'Phase '+s.nextPhase+' · '+s.transitionLabel:'Phase '+s.phase+' · '+name);
      set(supplies,acid?p.ammo+' cartes  /  '+p.sub+' '+(s.boss==='kodoque'?'chaff':'EMP')+'  /  '+p.rations+' rations':
        cut?'Coupe '+p.bladeCuts+' / '+p.bladeNeed:'FC '+Math.floor(p.fc)+'  /  '+p.nano+' soins');
      if(s.transitionT>0)set(ui.log,s.nextPhase===2?'Parez le balayage pour ouvrir la garde.':'Frappez le cœur puis passez en mode Lame.');
      else if(!(s.messageT>0)){
        const tip=acid?(!p.ammo?(near?'Rechargez votre main.':'Rejoignez le relais à gauche.'):p.cost>84?'Attendez la baisse du coût.':''):
          cut?'Répétez Coupe pour trancher.':blade?'Activez le mode Lame.':p.x<600?'Approchez-vous pour frapper.':
          s.boss==='excelsus'&&s.phase===2?(s.bladeOpenT>0?'Frappez la lame exposée.':'Parez le balayage pour exposer la lame.'):'';
        set(ui.log,tip);
      }
    }
    return {cancel,preview,wait,engage,sync};
  }
  root.CQC_DEFIS_MACHINES=Object.freeze({controls,install,impact,operator,background,foreground,threat,diagnostics});
})(globalThis);
