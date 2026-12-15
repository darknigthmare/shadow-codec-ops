(function(root){
  'use strict';
  let api=null, panel=null, displayed=null;
  const document=root.document;
  const byId=id=>document.getElementById(id);
  function element(tag,className,text){const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;}
  // Draw only on demand, from the current match. Pause must not select
  // another costume, advance the simulation or reset the fighter's clock.
  function addSequence(article,player,slot){
    const fighter=player?.f,move=fighter?.combat?.moves?.[slot];
    const sprites=root.CQC_COMBAT_SPRITES;
    if(!move||!sprites)return;
    const entry=sprites.getPlayableEntry(fighter.uid,fighter);
    if(!entry?.versusBeats?.[slot]||!sprites.status(fighter.uid,fighter).ready)return;
    const face=player.face;
    const actions=(face!==entry.facing&&entry.oppositeActions)||entry.actions;
    const steps=[];
    let scale=1;
    for(const [phase,label] of [['startup','Départ'],['active','Action'],['recovery','Retour']]){
      const pose={moveSlot:slot,moveKind:move.kind,moveTag:move.tag,animationActive:true,
        attackPhase:phase,phaseProgress:0,attack:phase==='active',guard:move.kind==='parry',
        walk:move.kind==='mobility',crouch:!!move.lowProfile,actionTime:0,entityKey:'pause-'+player.slot};
      const action=sprites.selectFrame(entry,pose).action;
      const frame=actions[action]?.frames[0],duration=move[phase];
      if(!frame||!Number.isInteger(duration)||duration<1)return;
      const {rect:[,,w,h],pivot:[x,y]}=frame;
      const factor=entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
      // Use one scale and baseline for the whole technique, even on long lunges.
      scale=Math.min(scale,132/(factor*w*Math.max(x,1-x)),212/(factor*h*y),12/(factor*h*(1-y)));
      steps.push({pose,action,label,duration});
    }
    if(new Set(steps.map(s=>s.action)).size!==3||!(scale>0))return;
    const button=element('button','pass17-sequence-button','Voir les trois poses');
    const strip=element('div','pass17-sequence');
    strip.id='move-'+player.slot+'-'+slot;
    strip.hidden=true;
    button.type='button';
    button.setAttribute('aria-controls',strip.id);
    const updateLabel=()=>button.setAttribute('aria-label',
      button.textContent+' · '+move.name+' · J'+(player.slot+1));
    button.setAttribute('aria-expanded','false');
    updateLabel();
    button.onclick=()=>{
      if(!strip.childElementCount){
        const group=document.createDocumentFragment();
        for(const {pose,label,duration} of steps){
          const part=element('figure'),canvas=element('canvas');
          canvas.width=280;canvas.height=240;
          const context=canvas.getContext('2d');
          if(!context||!sprites.draw(context,fighter,140,224,face,scale,pose)){
            button.disabled=true;button.textContent='Aperçu indisponible';updateLabel();return;
          }
          canvas.setAttribute('aria-label',label+' · '+move.name);
          const caption=element('figcaption','',label);
          caption.appendChild(element('span','',duration+(duration===1?' image':' images')));
          part.append(canvas,caption);group.appendChild(part);
        }
        strip.appendChild(group);
      }
      strip.hidden=!strip.hidden;
      button.setAttribute('aria-expanded',String(!strip.hidden));
      button.textContent=strip.hidden?'Voir les trois poses':'Masquer les poses';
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
