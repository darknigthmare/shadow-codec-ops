/* VEILBREAK dojo. A take is a sequence of commands, never a state rewind.
   Only Pass8 simulation steps advance the tape, including its response delay. */
(function(root) {
  'use strict';
  const LIMIT=600;
  const labels={light:'Léger',heavy:'Lourd',low:'Bas',throw:'Saisie',special:'Spécial',
    specialDown:'Spécial bas',specialForward:'Spécial avant',specialBack:'Spécial arrière',
    utility:'Soutien',super:'Super',tag:'Relais',assist:'Assist'};
  const seconds=n=>(n/60).toFixed(1).replace('.',',');
  const action=i=>i.teamAction||i.slot||(i.jump?'jump':i.dash?'dash':i.guard?'guard':i.down?'down':
    i.left?'left':i.right?'right':i.tech?'tech':'');
  function describe(i) {
    const keys=[];
    if (i.left !== i.right) keys.push(i.right?'Avant':'Arrière');
    if (i.down) keys.push('↓');
    if (i.guard) keys.push('Garde');
    if (i.jump) keys.push('Saut');
    if (i.dash) keys.push('Esquive');
    if (i.slot) keys.push(labels[i.slot]);
    if (i.teamAction) keys.push(labels[i.teamAction]);
    if (i.tech && !i.dash && i.slot!=='throw') keys.push('Dégagement');
    return keys.join(' + ') || 'Neutre';
  }
  // Map screen directions to/from a right-facing reference. Directional
  // specials already carry a relative slot resolved for the controlled actor.
  function relative(i,face) {
    return face<0 ? {...i,left:i.right,right:i.left} : {...i};
  }
  function recorder(empty) {
    let tape=[], draft=null, mode='idle', playback='once', delay=0, remaining=0;
    let cursor=0, loops=0, contact=false, last='', lastAt=0;
    function reset(keep=false) {
      mode='idle';
      draft=null;
      remaining=cursor=loops=lastAt=0;
      contact=false;
      last='';
      if (!keep) { tape=[]; playback='once'; delay=0; }
    }
    function stop() {
      if (draft?.length) tape=draft;
      draft=null;
      mode='idle';
      remaining=0;
    }
    function record() { reset(true); draft=[]; mode='armed'; }
    function cue() {
      contact=false;
      cursor=0;
      remaining=delay;
      mode=playback==='reply'?'waiting':delay?'delay':'playing';
    }
    function play(kind=playback,ticks=delay) {
      if (!tape.length || draft) return false;
      reset(true);
      playback=['once','loop','reply'].includes(kind)?kind:'once';
      delay=Math.min(120,Math.max(0,ticks|0));
      cue();
      return true;
    }
    function inputs(state,input) {
      const b=state.b, idle=empty();
      if (draft) {
        if (!draft.length && !action(input)) return [idle,empty()];
        const command=relative(input,b.face);
        draft.push(command);
        mode='recording';
        cursor=draft.length;
        if (action(command)) { last=describe(command); lastAt=cursor; }
        if (cursor===LIMIT) stop();
        return [idle,{...input}];
      }
      if (mode==='delay' && playback==='reply' && (b.hit || b.blockstun)) {
        remaining=delay;
        mode='waiting';
      }
      if (mode==='waiting') {
        // Pass8 processes upkeep first. One tick of stun remaining means
        // the next command can be accepted by the actor on this very step.
        const stun=Math.max(b.hit,b.blockstun);
        if (stun>0) contact=true;
        if (!contact || stun>1) return [input,{...idle,guard:true}];
        mode=remaining?'delay':'playing';
      }
      if (mode==='delay') {
        if (remaining>0) { remaining--; return [input,idle]; }
        mode='playing';
      }
      if (mode!=='playing') return [input,idle];
      const command=tape[cursor++];
      if (action(command)) { last=describe(command); lastAt=cursor; }
      const result=[input,relative(command,b.face)];
      if (cursor===tape.length) {
        loops++;
        if (playback==='once') stop();
        else cue();
      }
      return result;
    }
    function timeline() {
      const rows=[];
      for (const [index,input] of tape.entries()) {
        const name=describe(input), prev=rows.at(-1);
        if (prev?.name===name) prev.ticks++;
        else rows.push({name,first:index+1,ticks:1});
      }
      return rows;
    }
    return {
      get recording(){return !!draft;}, get active(){return mode!=='idle';},
      get mode(){return mode;}, get length(){return tape.length;},
      get recent(){return lastAt && cursor>=lastAt && cursor-lastAt<18 ? last : '';},
      get position(){return mode==='delay'?remaining:cursor;},
      record,play,stop,reset,inputs,timeline,
      snapshot:()=>({mode,playback,delay,remaining,cursor,loops,length:tape.length,last,lastAt})
    };
  }

  // Pass8 reads controls before it advances an attack. At t=startup its
  // active window is already open. At t=startup+active+recovery the actor
  // drops the gesture, but cannot take a fresh input until the following tick.
  // Read only the two controlled actors, never an assist sharing the same side.
  function history() {
    const sides=[0,1].map(()=>({name:'',commands:[],gestures:[]}));
    let sampled=0, pending=null;
    function reset(){
      sampled=0;
      pending=null;
      for(const side of sides){
        side.name='';
        side.commands.length=side.gestures.length=0;
      }
    }
    function beforeStep(s,inputs){
      if(!s.options.training||s.phase!=='fight'||s.finished){pending=null;return;}
      pending=[s.a,s.b].map((p,i)=>{
        const input=inputs[i];
        return {actor:p,attack:p.attack,sequence:p.sequence,frame:s.frame+1,
          command:action(input)?describe(relative(input,p.face)):'Neutre',
          slot:input.slot,
          free:!p.attack&&Math.max(p.cool,p.hit,p.blockstun)<=1&&p.life>0&&!s.teams?.[i].pending};
      });
    }
    function observe(side,pre,now,frame){
      const p=pre.actor, started=p.sequence!==pre.sequence;
      const previous=side.commands[0];
      const accepted=pre.slot?started:null;
      const id=p.actorId||p.f.id;
      side.name=now.f.name;
      if(previous&&previous.id===id&&previous.name===pre.command&&previous.accepted===accepted&&
          !started&&previous.first+previous.ticks===frame){
        previous.ticks++;
      }else{
        side.commands.unshift({first:frame,ticks:1,id,actor:p.f.name,name:pre.command,accepted});
        if(side.commands.length>32)side.commands.pop();
      }
      let gesture=side.gestures[0];
      if(gesture&&!gesture.ready&&!gesture.replaced){
        if(pre.free&&gesture.end)gesture.ready=frame;
        else if(now!==p||gesture.id!==id||started){
          gesture.replaced=frame;
          gesture.end=started?'chain':'tag';
        }
      }
      if(started){
        const d=p.f.combat.moves[p.lastStarted];
        gesture={id,actor:p.f.name,sequence:p.sequence,name:d.name,slot:p.lastStarted,first:frame,
          startup:d.startup,active:d.active,recovery:d.recovery,
          elapsed:0,end:null,ready:null,replaced:null};
        side.gestures.unshift(gesture);
        if(side.gestures.length>8)side.gestures.pop();
      }
      if(!gesture||gesture.end)return;
      // The old attack object still records its final increment when contact
      // or the last tick has already cleared p.attack. Never retain it.
      const current=p.attack||(!started&&pre.attack);
      gesture.elapsed=current?current.t:1;
      if(now!==p){gesture.end='tag';gesture.replaced=frame;}
      else if(!p.attack){
        const length=gesture.startup+gesture.active+gesture.recovery;
        gesture.end=gesture.elapsed>=length?'complete':'cut';
      }
    }
    function afterStep(s){
      const old=pending;
      pending=null;
      if(!old||old[0].frame!==s.frame||s.frame<=sampled)return;
      sampled=s.frame;
      observe(sides[0],old[0],s.a,sampled);
      observe(sides[1],old[1],s.b,sampled);
    }
    function snapshot(){
      return {frame:sampled,sides:sides.map(side=>({
        name:side.name,commands:side.commands.map(c=>({...c})),gestures:side.gestures.map(g=>({...g}))
      }))};
    }
    return Object.freeze({beforeStep,afterStep,reset,snapshot,get frame(){return sampled;}});
  }

  function create({empty,pause,resume,clear,ready}) {
    const doc=root.document, byId=id=>doc.getElementById(id);
    const button=byId('dojoButton'), target=byId('dummySelect'), tape=recorder(empty);
    const log=history();
    let enabled=false, panel=null, review=null;
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
    function paint() {
      const mode=tape.mode;
      target.disabled=tape.active;
      byId('clock').classList.toggle('dojo-counter',tape.active);
      button.dataset.mode=mode;
      button.classList.toggle('has-take',tape.length>0);
      const label=tape.recording?'■ REC':mode==='waiting'?'■ GARDE':tape.active?'■ LIRE':'SÉQUENCE';
      const title=tape.recording?'Arrêter la prise de J2':tape.active?'Arrêter la lecture':
        tape.length?'Séquence du mannequin enregistrée':'Séquence du mannequin';
      set(button,label);
      button.title=title+' (M)';
      button.setAttribute('aria-label',title);
    }
    function reset(training=false,keep=false) {
      if(review?.open)review.close();
      log.reset();
      if (panel?.open) panel.close();
      tape.reset(keep && training);
      if (panel && !keep) {
        byId('dojoPlayMode').value='once';
        byId('dojoDelay').value='0';
      }
      enabled=training;
      paint();
    }
    function halt() { tape.stop(); clear(); paint(); }
    function begin(record) {
      if (record) tape.record();
      else if (!tape.play(byId('dojoPlayMode')?.value,Number(byId('dojoDelay')?.value||0))) return;
      clear();
      paint();
    }
    function close() {
      if (!panel?.open) return;
      panel.close();
      resume();
    }
    const duration=ticks=>(ticks*1000/60).toLocaleString('fr-FR',{maximumFractionDigits:2})+' ms';
    function field(tag,value){
      const node=doc.createElement(tag);
      node.textContent=value;
      return node;
    }
    function showGesture(g){
      const box=byId('dojoTiming'),bar=byId('dojoPhases'),chart=byId('dojoSteps');
      box.hidden=!g;
      if(!g)return;
      const total=g.startup+g.active+g.recovery;
      const parts=[
        ['Préparation',g.startup-1],
        ['Actif',g.active],
        ['Récupération',g.recovery],
        ['Sortie',1]
      ];
      chart.replaceChildren();
      bar.replaceChildren();
      let offset=0;
      for(const [name,length] of parts){
        const measured=Math.min(length,Math.max(0,g.elapsed-offset));
        const cell=field('div',''),slice=field('i','');
        slice.style.flexGrow=String(measured);
        const first=g.first+offset;
        const range=measured>0?'#'+first+(measured===1?'':' – '+(first+measured-1)):'—';
        cell.append(field('dt',name),field('dd',measured+' / '+length),field('dd',range));
        chart.append(cell);
        bar.append(slice);
        offset+=length;
      }
      const rest=field('i','');
      rest.style.flexGrow=String(total-g.elapsed);
      bar.append(rest);
      set(byId('dojoElapsed'),g.elapsed+' / '+total+' images · '+duration(g.elapsed));
      const note={chain:'Enchaînement à #'+g.replaced,tag:'Relais à #'+g.replaced,cut:'Geste interrompu',complete:'Geste terminé'};
      const delay=g.ready-g.first;
      set(byId('dojoReturn'),g.ready?(g.end==='cut'?'Interruption · ':'')+'Reprise à #'+g.ready+' · +'+delay+' images ('+duration(delay)+')':
        g.end?(note[g.end]+(g.replaced?'':' · reprise en attente')):'Geste en cours');
    }
    function reportSide(index){
      const state=log.snapshot(),side=state.sides[index],picker=byId('dojoGesture'),list=byId('dojoCommands');
      for(const [i,s] of state.sides.entries()){
        const button=byId('dojoSide'+i);
        set(button,(i?'J2 · ':'J1 · ')+(s.name||(i?'Mannequin':'Joueur')));
        button.setAttribute('aria-pressed',String(i===index));
      }
      set(byId('dojoStamp'),'DOJO / 60 Hz · #'+state.frame);
      picker.replaceChildren();
      picker.disabled=!side.gestures.length;
      if(picker.disabled)picker.append(field('option','Aucun geste engagé'));
      const relay=side.gestures.some(g=>g.actor!==side.name);
      for(const g of side.gestures)picker.append(field('option','#'+g.first+' · '+g.name+(relay?' · '+g.actor:'')));
      picker.onchange=()=>showGesture(side.gestures[picker.selectedIndex]);
      showGesture(side.gestures[0]);
      list.replaceChildren();
      const mixed=side.commands.some(c=>c.actor!==side.name);
      for(const c of side.commands){
        const row=field('li',''),label=field('span',c.name);
        if(mixed)label.append(field('small',c.actor));
        if(c.accepted===false)label.append(field('small','Non engagé'));
        row.append(field('span','#'+c.first),label,field('span',c.ticks+' im.'));
        list.append(row);
      }
      if(!side.commands.length)list.append(field('li','Aucune commande.'));
      list.scrollTop=0;
    }
    function closeReview(){
      if(!review?.open)return;
      review.close();
      if(!panel?.open)resume();
    }
    function buildReview(){
      review=doc.createElement('dialog');
      review.id='dojoReview';
      review.setAttribute('aria-labelledby','dojoReviewTitle');
      review.innerHTML=`
        <div class="dojo-controls">
          <header><div><small id="dojoStamp"></small><h2 id="dojoReviewTitle">Historique des commandes</h2></div>
            <button id="dojoReturnButton" aria-keyshortcuts="H" autofocus>Retour <kbd>H</kbd></button>
          </header>
          <div class="dojo-sides" role="group" aria-label="Combattant observé">
            <button id="dojoSide0"></button><button id="dojoSide1"></button>
          </div>
        </div>
        <div class="dojo-columns">
          <section aria-label="Mesure du geste">
            <label for="dojoGesture">Geste engagé</label>
            <select id="dojoGesture"></select>
            <div id="dojoTiming" aria-live="polite">
              <strong id="dojoElapsed"></strong>
              <div id="dojoPhases" aria-hidden="true"></div>
              <dl id="dojoSteps"></dl>
              <p id="dojoReturn"></p>
            </div>
            <p class="dojo-legend">Images mesurées / prévues. La reprise marque la première image libre après le geste, hors coût et délai propres à une technique.</p>
          </section>
          <section aria-label="Commandes reçues">
            <h3>Commandes récentes</h3>
            <ol id="dojoCommands" tabindex="0" aria-label="Commandes, de la plus récente à la plus ancienne"></ol>
            <p class="dojo-legend">Début et durée à 60 images par seconde. Avant et arrière suivent le regard du combattant.</p>
          </section>
        </div>`;
      doc.body.append(review);
      byId('dojoSide0').onclick=()=>reportSide(0);
      byId('dojoSide1').onclick=()=>reportSide(1);
      byId('dojoReturnButton').onclick=closeReview;
      review.addEventListener('cancel',e=>{e.preventDefault();closeReview();});
    }
    function inspect(){
      if(!enabled||review?.open)return;
      if(!panel?.open&&(!ready()||!pause()))return;
      if(!review)buildReview();
      reportSide(tape.recording?1:0);
      review.showModal();
      review.scrollTop=0;
    }

    function build() {
      panel=doc.createElement('dialog');
      panel.id='dojoPanel';
      panel.setAttribute('aria-labelledby','dojoTitle');
      panel.innerHTML=`
        <header><div><small>DOJO / J2</small><h2 id="dojoTitle">Séquence du mannequin</h2></div>
        <button id="dojoHistory" aria-keyshortcuts="H" aria-haspopup="dialog">Historique <kbd>H</kbd></button>
        <button id="dojoBack" aria-label="Retour au dojo" autofocus>Retour</button></header>
        <p>Pilotez J2 avec les commandes de J1. La prise débute au premier geste et dure au plus 10 s. Stop avec <b>■ REC</b><span class="dojo-keys"> ou <kbd>R</kbd></span>.</p>
        <div class="dojo-grid">
          <label>Lecture<select id="dojoPlayMode">
            <option value="once">Une fois</option><option value="loop">En boucle</option>
            <option value="reply">Riposte</option>
          </select></label>
          <label>Délai<select id="dojoDelay">
            <option value="0">Immédiat</option><option value="6">0,1 s</option>
            <option value="15">0,25 s</option><option value="30">0,5 s</option>
            <option value="60">1 s</option><option value="120">2 s</option>
          </select></label>
        </div>
        <p id="dojoHint"></p>
        <div class="dojo-grid">
          <button id="dojoRecord">Enregistrer <kbd>R</kbd></button>
          <button id="dojoPlay">Lire <kbd>P</kbd></button>
        </div>
        <section><div class="dojo-summary"><strong id="dojoCount" role="status"></strong>
          <button id="dojoErase">Effacer</button></div>
          <ol id="dojoLog" aria-label="Commandes enregistrées et durée"></ol>
        </section>
        <p class="dojo-note">Le bouton Réinitialiser replace les combattants et conserve la prise. Quitter le dojo l’efface.</p>`;
      doc.body.append(panel);
      byId('dojoBack').onclick=close;
      byId('dojoHistory').onclick=inspect;
      panel.addEventListener('cancel',e=>{ e.preventDefault(); close(); });
      byId('dojoRecord').onclick=()=>{ begin(true); close(); };
      byId('dojoPlay').onclick=()=>{ begin(false); close(); };
      byId('dojoErase').onclick=()=>{
        tape.reset();
        paint();
        summary();
        byId('dojoRecord').focus();
      };
      byId('dojoPlayMode').onchange=hint;
    }
    function hint() {
      const mode=byId('dojoPlayMode').value;
      set(byId('dojoHint'),mode==='reply'?'J2 garde puis riposte après chaque blocage ou impact. Le délai démarre quand il peut agir.' :
        mode==='loop'?'J2 répète la prise. Le délai précède chaque passage.' :
        'J2 joue la prise une fois puis reprend le comportement choisi dans Cible.');
    }
    function summary() {
      const rows=tape.timeline(), list=byId('dojoLog');
      byId('dojoPlay').disabled=byId('dojoErase').disabled=!tape.length;
      const duration=tape.length<6?(tape.length/60).toFixed(2).replace('.',','):seconds(tape.length);
      set(byId('dojoCount'),tape.length?duration+' s · '+tape.length+' image'+(tape.length>1?'s':'')+' à 60 Hz':'Aucune prise');
      list.replaceChildren();
      list.hidden=!rows.length;
      list.tabIndex=rows.length?0:-1;
      for (const row of rows) {
        const item=doc.createElement('li');
        for (const value of ['#'+row.first,row.name,row.ticks+(row.ticks===1?' image':' images')]) {
          const field=doc.createElement('span');
          field.textContent=value;
          item.append(field);
        }
        list.append(item);
      }
      list.scrollTop=0;
      hint();
    }
    function menu() {
      if (!enabled || !ready() || !pause()) return;
      if (tape.active) halt();
      if (!panel) build();
      summary();
      panel.showModal();
    }
    function key(e) {
      if (!enabled) return false;
      const open=!!panel?.open;
      const shortcut=e.key.toLowerCase()==='h'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
        !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
      if(review?.open){
        if(shortcut){e.preventDefault();if(!e.repeat)closeReview();}
        return true;
      }
      if(shortcut&&(open||ready())){
        e.preventDefault();
        if(!e.repeat)inspect();
        return true;
      }
      if ((!open && !ready()) || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return open;
      const letter=e.key.toLowerCase();
      if (!['m','r','p'].includes(letter)) return open;
      e.preventDefault();
      if (!e.repeat) {
        if (open) {
          if (letter==='m') close();
          else byId(letter==='r'?'dojoRecord':'dojoPlay').click();
        }
        else if (letter==='m') menu();
        else if (tape.active) halt();
        else if (letter==='p' && !tape.length) menu();
        else begin(letter==='r');
      }
      return true;
    }
    function inputs(state,input) {
      const previous=tape.mode, output=tape.inputs(state,input);
      if (previous!==tape.mode) {
        if (previous==='recording' && !tape.active) clear();
        paint();
      }
      return output;
    }
    button.addEventListener('click',menu);
    return Object.freeze({
      reset,key,inputs,beforeStep:log.beforeStep,afterStep:log.afterStep,
      get active(){ return enabled && tape.active; },
      get recording(){ return enabled && tape.recording; },
      get clock(){ return tape.mode==='waiting'?'…':seconds(tape.position); },
      get label(){
        const recent=tape.recent;
        if (recent && recent.length<=9) return recent.toUpperCase();
        return tape.mode==='armed'?'JOUEZ J2':tape.recording?'PRISE J2':tape.mode==='waiting'?'RIPOSTE':
          tape.mode==='delay'?'DÉLAI':'LECTURE J2';
      },
      snapshot:()=>enabled?{...tape.snapshot(),menu:!!panel?.open,review:!!review?.open,sampled:log.frame}:null
    });
  }
  root.VeilbreakDojo=Object.freeze({create,recorder,history});
})(globalThis);
