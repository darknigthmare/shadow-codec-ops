(function(root){
  'use strict';
  let api=null, panel=null, displayed=null, image=null;
  const document=root.document;
  const byId=id=>document.getElementById(id);
  function element(tag,className,text){const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;}
  // The simulator increments t before drawing. The first active tick is
  // move.startup, and the terminal tick already belongs to the idle state.
  function timing(move){
    if(!move)return null;
    const {startup,active,recovery}=move;
    if(![startup,active,recovery].every(n=>Number.isInteger(n)&&n>0)||startup<2)return null;
    return [
      {phase:'startup',label:'Départ',first:1,last:startup-1},
      {phase:'active',label:'Action',first:startup,last:startup+active-1},
      {phase:'recovery',label:'Retour',first:startup+active,last:startup+active+recovery-1}
    ];
  }
  // Inspect the current match without equipping a costume or advancing its clock.
  function preview(player,slot,move,steps,withRest=false){
    const fighter=player.f,sprites=root.CQC_COMBAT_SPRITES;
    if(!sprites)return;
    const entry=sprites.getPlayableEntry(fighter.uid,fighter);
    if(!(entry?.versusBeats?.[slot]||entry?.techniqueFrames?.[slot])||!sprites.status(fighter.uid,fighter).ready)return;
    const face=player.face;
    const actions=(face!==entry.facing&&entry.oppositeActions)||entry.actions;
    const directional=actions===entry.actions?entry:{...entry,actions};
    const drawings=[];
    let scale=1;
    for(const {phase} of withRest?[...steps,{}]:steps){
      const pose=phase?{moveSlot:slot,moveKind:move.kind,moveTag:move.tag,animationActive:true,
        attackPhase:phase,phaseProgress:0,attack:phase==='active',guard:move.kind==='parry',
        walk:move.kind==='mobility',crouch:!!move.lowProfile,actionTime:0,entityKey:'pause-'+player.slot}
        :{inMatch:true,actionTime:0,entityKey:'pause-'+player.slot};
      const {action,frame}=sprites.selectFrame(directional,pose);
      if(!frame)return;
      const {rect:[,,w,h],pivot:[x,y]}=frame;
      const factor=entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
      scale=Math.min(scale,132/(factor*w*Math.max(x,1-x)),212/(factor*h*y),12/(factor*h*(1-y)));
      drawings.push({pose,action});
    }
    if(new Set(drawings.slice(0,3).map(s=>s.action)).size!==3||!(scale>0))return;
    return (context,index)=>sprites.draw(context,fighter,140,224,face,scale,drawings[index].pose);
  }
  function addSequence(article,player,slot){
    const move=player.f?.combat?.moves?.[slot],steps=timing(move);
    if(!steps)return;
    const draw=preview(player,slot,move,steps);
    const open=draw?'Voir les trois poses':'Voir le rythme';
    const button=element('button',draw?'pass17-sequence-button':'pass17-rhythm-button',open);
    const strip=element('div',draw?'pass17-sequence':'pass17-rhythm');
    const who=' · '+move.name+' · J'+(player.slot+1);
    strip.id='move-'+player.slot+'-'+slot;
    strip.hidden=true;
    button.type='button';
    button.setAttribute('aria-controls',strip.id);
    const updateLabel=()=>button.setAttribute('aria-label',button.textContent+who);
    button.setAttribute('aria-expanded','false');
    updateLabel();
    button.onclick=()=>{
      if(!strip.childElementCount){
        const group=document.createDocumentFragment(),parts=[];
        for(const [index,{label,first,last}] of steps.entries()){
          const part=element('figure');
          if(draw){
            const canvas=element('canvas');
            canvas.width=280;canvas.height=240;
            const context=canvas.getContext('2d');
            if(!context||!draw(context,index)){
              button.disabled=true;button.textContent='Aperçu indisponible';updateLabel();return;
            }
            canvas.setAttribute('aria-label',label+who);
            part.appendChild(canvas);
          }
          const caption=element('figcaption'),jump=element('button','pass17-phase',label);
          const range=first===last?'Image '+first:'Images '+first+'–'+last;
          jump.type='button';
          jump.setAttribute('aria-label',label+' · '+range+who);
          jump.appendChild(element('span','',range));
          // Give even a one-tick action a full, keyboard-accessible target.
          jump.onclick=()=>seek(first);
          jump.onkeydown=event=>{
            if(event.key===' '||event.key==='Enter')event.stopPropagation();
          };
          caption.appendChild(jump);part.appendChild(caption);
          parts.push({part,jump});group.appendChild(part);
        }
        const controls=element('div','pass17-clock');
        const bar=element('div','pass17-ticks'),slider=element('input'),status=element('output');
        bar.setAttribute('aria-hidden','true');
        for(const {first,last} of steps){
          const band=element('span');
          band.style.flex=String(last-first+1);
          bar.appendChild(band);
        }
        const end=steps[2].last;
        slider.type='range';slider.min='1';slider.max=String(end);slider.step='1';
        slider.id=strip.id+'-tick';
        slider.setAttribute('aria-label','Image de la technique'+who);
        status.setAttribute('for',slider.id);
        function seek(tick){
          slider.value=String(tick);
          const i=steps.findIndex(s=>tick<=s.last);
          parts.forEach(({part,jump},j)=>{
            part.classList.toggle('is-current',i===j);
            jump.setAttribute('aria-current',String(i===j));
          });
          status.textContent=steps[i].label+' · '+tick+' / '+end;
          slider.setAttribute('aria-valuetext',steps[i].label+', image '+tick+' sur '+end);
        }
        slider.oninput=()=>seek(slider.valueAsNumber);
        slider.onkeydown=event=>{
          if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key))
            event.stopPropagation();
        };
        seek(steps[1].first);
        controls.append(bar,slider,status);group.appendChild(controls);strip.appendChild(group);
      }
      strip.hidden=!strip.hidden;
      button.setAttribute('aria-expanded',String(!strip.hidden));
      button.textContent=strip.hidden?open:draw?'Masquer les poses':'Masquer le rythme';
      updateLabel();
    };
    article.append(button,strip);
  }
  // Delay only the faster preview when aligning active frames. The match stays paused.
  let stopComparison=null;
  function compare(box,profiles){
    const result=element('strong'),pictures=element('div','pass17-pair');
    const slider=element('input'),position=element('output'),jumps=element('div','pass17-jumps');
    const controls=element('div','pass17-jumps pass17-playback');
    const align=element('button','','Aligner les actions'),play=element('button');
    const note=element('small');
    align.type=play.type='button';
    align.setAttribute('aria-pressed','false');
    controls.append(align,play);
    let aligned=false,timer=null;
    function stop(){
      root.clearTimeout(timer);timer=null;
      play.textContent='Revoir au ralenti';
      play.setAttribute('aria-label','Revoir depuis le début au quart de la vitesse');
    }
    stopComparison=stop;
    stop();
    play.onclick=()=>{
      if(timer!==null){stop();return;}
      play.textContent='Arrêter';
      play.setAttribute('aria-label','Arrêter la lecture du ralenti');
      let tick=1;
      // One tick per callback keeps even a one-frame technique visible on a slow device.
      function advance(){
        if(box.hidden||!box.isConnected||document.hidden){stop();return;}
        seek(tick);
        if(tick>=Number(slider.max)){stop();return;}
        tick++;
        timer=root.setTimeout(advance,1000/15);
      }
      advance();
    };
    align.onclick=()=>{
      aligned=!aligned;
      align.setAttribute('aria-pressed',String(aligned));
      align.textContent=aligned?'✓ Actions alignées':'Aligner les actions';
      align.title=aligned?'Revenir au départ commun':'Décaler le geste le plus rapide';
      refresh();
    };
    result.setAttribute('role','status');
    pictures.setAttribute('aria-hidden','true');
    slider.type='range';slider.min='1';slider.step='1';slider.id='pass17-duel-tick';
    slider.setAttribute('aria-label','Image commune aux deux techniques');
    position.setAttribute('for',slider.id);
    const tracks=profiles.map(({player,name,moves},index)=>{
      const who='J'+(index+1),label=element('label','',who+' · '+name),select=element('select');
      for(const {slot,command,name} of moves){
        const option=element('option','',[command,name].filter(Boolean).join(' · '));
        option.value=slot;select.appendChild(option);
      }
      const signature=moves.findIndex(m=>m.slot===(index?'specialForward':'special'));
      select.selectedIndex=signature<0?Math.min(index,moves.length-1):signature;
      select.onchange=refresh;
      label.appendChild(select);box.appendChild(label);
      const jump=element('button'),canvas=element('canvas'),phase=element('span');
      jump.type='button';jumps.appendChild(jump);
      canvas.width=280;canvas.height=240;pictures.appendChild(canvas);
      const rail=element('div','pass17-ticks'),heading=element('div','pass17-track');
      rail.setAttribute('aria-hidden','true');
      heading.append(element('b','',who),phase);
      return {player,who,select,jump,canvas,phase,rail,heading};
    });
    function seek(tick){
      slider.value=String(tick);
      const text='Image '+tick+' sur '+slider.max;
      position.textContent=text;
      const phases=tracks.map(track=>{
        const {steps,phase,rail,canvas,draw}=track;
        const local=tick-track.offset;
        const i=local<=0?-1:steps.findIndex(s=>local<=s.last);
        phase.textContent=local<=0?'Attente':i<0?'Repos':steps[i].label;
        rail.style.setProperty('--cursor',100*(tick-.5)/slider.max+'%');
        if(!pictures.hidden&&i!==track.shown){
          const context=canvas.getContext('2d');
          context?.clearRect(0,0,canvas.width,canvas.height);
          if(!context||!draw(context,i<0?3:i))pictures.hidden=true;
        }
        track.shown=i;
        return track.who+' '+phase.textContent;
      });
      slider.setAttribute('aria-valuetext',[text,...phases].join(', '));
    }
    function refresh(){
      stop();
      const starts=tracks.map(({player,select})=>player.f.combat.moves[select.value].startup);
      const common=Math.max(...starts);
      tracks.forEach(track=>{
        const {player,select,jump,who}=track,slot=select.value;
        const move=player.f.combat.moves[slot],steps=timing(move);
        track.steps=steps;track.shown=null;
        track.draw=preview(player,slot,move,steps,true);
        track.offset=aligned?common-move.startup:0;
        const tick=move.startup+track.offset;
        jump.textContent=who+' · Image '+tick;
        jump.setAttribute('aria-label','Activation de '+who+' à l’image '+tick);
        jump.onclick=()=>{stop();seek(tick);};
      });
      pictures.hidden=!tracks.every(t=>t.draw);
      const end=Math.max(...tracks.map(t=>t.offset+t.steps[2].last));
      slider.max=String(end);
      for(const {rail,steps,offset} of tracks){
        rail.replaceChildren();
        for(const {first,last} of steps){
          const band=element('span');
          if(first===1)band.style.marginLeft=100*offset/end+'%';
          band.style.width=100*(last-first+1)/end+'%';
          rail.appendChild(band);
        }
      }
      const diff=starts[1]-starts[0],gap=Math.abs(diff);
      const faster=diff>0?'J1':'J2',slower=diff>0?'J2':'J1';
      const delay=gap+' image'+(gap===1?'':'s');
      result.textContent=!gap?'Activation simultanée':aligned?faster+' attend '+delay+' avant de démarrer':
        faster+' s’active '+delay+' avant '+slower;
      note.textContent=(aligned?'Actions alignées':'Départ commun')+
        ' · Le jaune indique l’action. La portée et les contacts ne sont pas simulés.';
      seek(aligned?common:Math.min(...starts));
    }
    // Home on frame one or tapping the thumb can leave the value unchanged.
    // Stop playback on intent even if the browser emits no input event.
    slider.onpointerdown=stop;
    slider.onkeydown=event=>{
      if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key)){
        stop();event.stopPropagation();
      }
    };
    slider.oninput=()=>{stop();seek(slider.valueAsNumber);};
    box.append(result,pictures);
    for(const {heading,rail} of tracks)box.append(heading,rail);
    box.append(slider,position,jumps,controls,note);
    refresh();
  }
  function row(target,row,player){
    const article=element('article');
    if(row.command)article.appendChild(element('kbd','',row.command));
    article.appendChild(element('h4','',row.name||'Technique'));
    if(row.detail)article.appendChild(element('p','',row.detail));
    if(row.description)article.appendChild(element('p','',row.description));
    if(row.counterplay)article.appendChild(element('p','',row.counterplay));
    if(player&&row.slot)addSequence(article,player,row.slot);
    target.appendChild(article);
  }
  function render(){
    if(!api)return;
    const match=panel==='techniques'&&root.__CQC055Versus?.getState?.();
    const profiles=[];
    displayed=match?[match.a.f,match.b.f]:null;
    for(let who=0;who<2;who++){
      const side=byId('pauseSidePass17'+who);
      side.hidden=!panel;
      side.replaceChildren();
      if(!panel)continue;
      const profile=api.profile(who,panel),header=element('header');
      header.appendChild(element('small','',who?'ADVERSAIRE / JOUEUR 2':'JOUEUR 1'));
      header.appendChild(element('h3','',profile.name));
      const player=match&&(who?match.b:match.a);
      if(player){
        const moves=(profile.rows||[]).filter(r=>timing(player.f?.combat?.moves?.[r.slot]));
        if(moves.length)profiles.push({player,name:profile.name,moves});
      }
      const episode=String(profile.episode||'').replace(/\s*\/\s*CONTENU \d+(?:\.\d+)*$/i,'');
      header.appendChild(element('p','',episode));
      side.appendChild(header);
      if(profile.note)side.appendChild(element('p','pass17-pause-note',profile.note));
      for(const move of profile.rows||[])row(side,move,player);
      if(!profile.rows?.length)side.appendChild(element('p','',panel==='finishers'?'Aucun finisher disponible pour cette incarnation.':'Aucune technique disponible.'));
    }
    byId('techFight45').setAttribute('aria-pressed',String(panel==='techniques'));
    byId('finishFight46').setAttribute('aria-pressed',String(panel==='finishers'));
    const button=byId('comparePass17'),box=byId('duelPass17');
    function expand(open){
      if(!open)stopComparison?.();
      box.hidden=!open;
      button.closest('.pass17-pause-center').classList.toggle('is-comparing',open);
      button.setAttribute('aria-expanded',String(open));
      button.textContent=open?'RETOUR AUX TECHNIQUES':'COMPARER LES RYTHMES';
    }
    expand(false);stopComparison=null;box.replaceChildren();button.hidden=profiles.length!==2;
    button.onclick=()=>{
      if(!box.childElementCount)compare(box,profiles);
      expand(box.hidden);
      if(!box.hidden)box.querySelector('select').focus();
    };
  }
  function toggle(kind){if(!api)return;panel=panel===kind?null:kind;render();}
  function sync(on){
    if(!api)return;
    byId('pauseBtn').textContent=on?'▶':'Ⅱ';
    byId('pauseBtn').setAttribute('aria-label',on?'Reprendre le combat':'Mettre le combat en pause');
    byId('pauseBtn').setAttribute('title',on?'Reprendre · Échap':'Pause · Échap');
    byId('pause43').setAttribute('aria-hidden',String(!on));
    image?.sync(on);
    if(!on){panel=null;render();return;}
    if(document.hidden||document.hasFocus?.()===false)stopComparison?.();
    // Blur and visibility changes also pause the game. Keep an open
    // inspection intact while both fighters are still the same.
    const match=displayed&&root.__CQC055Versus?.getState?.();
    if(!match||displayed[0]!==match.a.f||displayed[1]!==match.b.f)render();
    const returnButton=byId('leaveFight'),abandon=byId('abandonMatchPass17');
    returnButton.hidden=!api.canLeave();abandon.hidden=!api.canLeave();
    if(!image?.open&&!byId('pause43').contains(document.activeElement))byId('resume43').focus();
  }
  function mount(hooks){
    if(api)return;api=hooks;
    const fight=byId('fightScreen'),pause=byId('pause43'),old=pause.firstElementChild;
    fight.classList.add('pass17-pause');pause.classList.add('pass17-pause-dialog');
    pause.setAttribute('role','dialog');pause.setAttribute('aria-modal','true');pause.setAttribute('aria-label','Combat en pause');pause.setAttribute('aria-hidden','true');
    const layout=element('div','pass17-pause-layout'),center=element('div','pass17-pause-center'),actions=element('div','pass17-pause-actions');
    center.appendChild(element('h2','','PAUSE'));
    center.appendChild(element('p','','Le combat et son chronomètre sont suspendus.'));
    byId('leaveFight').textContent='RETOUR À LA SÉLECTION DES PERSONNAGES';
    const abandon=element('button','','ABANDONNER LE MATCH');abandon.id='abandonMatchPass17';abandon.type='button';abandon.onclick=()=>api.abandon();
    byId('techFight45').textContent='TECHNIQUES · F1';byId('techFight45').onclick=()=>toggle('techniques');
    byId('finishFight46').textContent='FINISHERS · F2';byId('finishFight46').onclick=()=>toggle('finishers');
    byId('techFight45').setAttribute('aria-controls','pauseSidePass170 pauseSidePass171');byId('finishFight46').setAttribute('aria-controls','pauseSidePass170 pauseSidePass171');
    const comparison=element('button'),box=element('section','pass17-compare');
    comparison.type='button';comparison.id='comparePass17';box.id='duelPass17';
    comparison.setAttribute('aria-controls',box.id);
    box.setAttribute('aria-label','Comparaison des rythmes');
    for(const button of [byId('resume43'),byId('leaveFight'),abandon,byId('techFight45'),comparison,box,byId('finishFight46'),byId('dojoToggle')])actions.appendChild(button);
    image=root.CQC_OPTIQUE_OPTIONS?.mountPause(pause,actions);
    center.appendChild(actions);center.appendChild(byId('dojoPanel'));layout.appendChild(center);
    for(let who=0;who<2;who++){const side=element('aside','pass17-pause-side');side.id='pauseSidePass17'+who;side.dataset.pausePlayer=String(who);side.hidden=true;side.setAttribute('aria-label',who?'Techniques de l’adversaire':'Techniques du joueur 1');layout.appendChild(side);}
    if(old)old.remove();pause.appendChild(layout);fight.appendChild(byId('pauseBtn'));
    document.addEventListener('keydown',event=>{
      if(image?.open)return;
      if(api.running()&&!api.legacyPanelOpen()&&!api.external()&&['F1','F2'].includes(event.code)){
        event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
        if(event.code==='F2'&&byId('finishFight46').hidden)return;
        const inspecting=document.activeElement?.closest?.('.pass17-pause-side,.pass17-compare,#comparePass17');
        api.pause(true);toggle(event.code==='F1'?'techniques':'finishers');
        if(inspecting)byId(event.code==='F1'?'techFight45':'finishFight46').focus();
        return;
      }
      if(event.code==='Tab'&&!pause.classList.contains('hidden')){
        const buttons=[...pause.querySelectorAll('button,select,input')].filter(node=>!node.disabled&&!node.hidden&&node.getClientRects().length);
        if(!buttons.length)return;
        const first=buttons[0],last=buttons[buttons.length-1],focused=document.activeElement;
        if(event.shiftKey&&(focused===first||!pause.contains(focused))){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&(focused===last||!pause.contains(focused))){event.preventDefault();first.focus();}
      }
    },true);
    sync(false);
  }
  root.CQC_PAUSE_PASS17=Object.freeze({mount,sync});
})(globalThis);
