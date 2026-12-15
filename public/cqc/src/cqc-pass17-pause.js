(function(root){
  'use strict';
  let api=null, panel=null, displayed=null;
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
  function preview(player,slot,move,steps){
    const fighter=player.f,sprites=root.CQC_COMBAT_SPRITES;
    if(!sprites)return;
    const entry=sprites.getPlayableEntry(fighter.uid,fighter);
    if(!entry?.versusBeats?.[slot]||!sprites.status(fighter.uid,fighter).ready)return;
    const face=player.face;
    const actions=(face!==entry.facing&&entry.oppositeActions)||entry.actions;
    const drawings=[];
    let scale=1;
    for(const {phase} of steps){
      const pose={moveSlot:slot,moveKind:move.kind,moveTag:move.tag,animationActive:true,
        attackPhase:phase,phaseProgress:0,attack:phase==='active',guard:move.kind==='parry',
        walk:move.kind==='mobility',crouch:!!move.lowProfile,actionTime:0,entityKey:'pause-'+player.slot};
      const action=sprites.selectFrame(entry,pose).action;
      const frame=actions[action]?.frames[0];
      if(!frame)return;
      const {rect:[,,w,h],pivot:[x,y]}=frame;
      const factor=entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
      scale=Math.min(scale,132/(factor*w*Math.max(x,1-x)),212/(factor*h*y),12/(factor*h*(1-y)));
      drawings.push({pose,action});
    }
    if(new Set(drawings.map(s=>s.action)).size!==3||!(scale>0))return;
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
      const episode=String(profile.episode||'').replace(/\s*\/\s*CONTENU \d+(?:\.\d+)*$/i,'');
      header.appendChild(element('p','',episode));
      side.appendChild(header);
      if(profile.note)side.appendChild(element('p','pass17-pause-note',profile.note));
      for(const move of profile.rows||[])row(side,move,player);
      if(!profile.rows?.length)side.appendChild(element('p','',panel==='finishers'?'Aucun finisher disponible pour cette incarnation.':'Aucune technique disponible.'));
    }
    byId('techFight45').setAttribute('aria-pressed',String(panel==='techniques'));
    byId('finishFight46').setAttribute('aria-pressed',String(panel==='finishers'));
  }
  function toggle(kind){if(!api)return;panel=panel===kind?null:kind;render();}
  function sync(on){
    if(!api)return;
    byId('pauseBtn').textContent=on?'▶':'Ⅱ';
    byId('pauseBtn').setAttribute('aria-label',on?'Reprendre le combat':'Mettre le combat en pause');
    byId('pauseBtn').setAttribute('title',on?'Reprendre · Échap':'Pause · Échap');
    byId('pause43').setAttribute('aria-hidden',String(!on));
    if(!on){panel=null;render();return;}
    // Blur and visibility changes also pause the game. Keep an open
    // inspection intact while both fighters are still the same.
    const match=displayed&&root.__CQC055Versus?.getState?.();
    if(!match||displayed[0]!==match.a.f||displayed[1]!==match.b.f)render();
    const returnButton=byId('leaveFight'),abandon=byId('abandonMatchPass17');
    returnButton.hidden=!api.canLeave();abandon.hidden=!api.canLeave();
    if(!byId('pause43').contains(document.activeElement))byId('resume43').focus();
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
    for(const button of [byId('resume43'),byId('leaveFight'),abandon,byId('techFight45'),byId('finishFight46'),byId('dojoToggle')])actions.appendChild(button);
    center.appendChild(actions);center.appendChild(byId('dojoPanel'));layout.appendChild(center);
    for(let who=0;who<2;who++){const side=element('aside','pass17-pause-side');side.id='pauseSidePass17'+who;side.dataset.pausePlayer=String(who);side.hidden=true;side.setAttribute('aria-label',who?'Techniques de l’adversaire':'Techniques du joueur 1');layout.appendChild(side);}
    if(old)old.remove();pause.appendChild(layout);fight.appendChild(byId('pauseBtn'));
    document.addEventListener('keydown',event=>{
      if(api.running()&&!api.legacyPanelOpen()&&!api.external()&&['F1','F2'].includes(event.code)){
        event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
        if(event.code==='F2'&&byId('finishFight46').hidden)return;
        const inspecting=document.activeElement?.closest?.('.pass17-pause-side');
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
