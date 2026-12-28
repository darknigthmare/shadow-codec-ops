/* Image preferences are local to the display and never part of a replay. */
(function(root){
  'use strict';
  const storageKey='cqc-optique-v1';
  const controls=[
    ['lighting','Éclairage du décor','Accorde les couleurs à la lumière du lieu.'],
    ['occlusion','Occlusion ambiante','Assombrit les creux des silhouettes et les points de contact au sol.'],
    ['shadows','Ombres projetées','Ancre les silhouettes au sol.'],
    ['gpuMaterials','Matières sur GPU','Calcule les lumières et reflets sur la carte graphique si WebGL2 est disponible.'],
    ['materials','Relief et matières','Fait ressortir les volumes et la texture des surfaces.'],
    ['subsurface','Diffusion sous-cutanée','Adoucit la lumière dans les zones de peau exposée.'],
    ['reflections','Reflets','Fait luire les sols mouillés, les armes et les blindages.'],
    ['lights','Éclairage interactif','Éclaire les alentours des tirs et des impacts.'],
    ['volumes','Lumière volumétrique','Révèle les faisceaux, le feu des explosions et les panaches de fumée.'],
    ['accessories','Vent et mouvement','Anime les mèches et pans de tissu compatibles avec la pose.'],
    ['sceneryDamage','Décors destructibles','Les tirs et les coups brisent le matériel du site. Les dégâts persistent entre les manches.'],
    ['weather','Météo dynamique','Anime les rafales du décor et dépose pluie, neige ou poussière sur les corps et le sol.'],
    ['damage','Usure des blindages','Révèle les dégâts, les étincelles et les mécanismes des machines.'],
    ['atmosphere','Brume atmosphérique','Adoucit les plans lointains.'],
    ['rays','Rayons de lumière','Laisse filtrer la lumière dans le décor.'],
    ['filmic','Rendu filmique','Module le contraste et les hautes lumières.'],
    ['spray','Particules d’impact','Projette des éclats lors des impacts.'],
    ['adaptive','Qualité adaptative','Vise 60 images/s en ajustant la résolution du décor et le détail des effets.'],
    ['instancing','Regroupement GPU','Dessine les particules d’impact en un seul appel si possible.']
  ];
  const keys=controls.map(([key])=>key);
  const names={classic:'Classique',next:'Nouvelle génération',custom:'Sur mesure'};
  const uniform=on=>Object.fromEntries(keys.map(key=>[key,on]));
  const normalise=(value,base)=>Object.fromEntries(keys.map(key=>
    [key,typeof value?.[key]==='boolean'?value[key]:base[key]]));
  // Only a complete saved preset qualifies for migration.
  // Editing seven fields in a current session is still a partial update.
  const legacy=['lighting','shadows','atmosphere','rays','spray','instancing','filmic'];
  const previous=[...legacy,'materials','reflections','lights'];
  const fourteen=[...previous,'adaptive','weather','subsurface','damage'];
  function restore(value){
    const full=value&&[legacy,previous,fourteen].some(fields=>Object.keys(value).length===fields.length&&fields.every(key=>value[key]===true));
    return full?uniform(true):normalise(value,uniform(false));
  }
  function profile(value=current){
    if(keys.every(key=>value[key]))return 'next';
    return keys.some(key=>value[key])?'custom':'classic';
  }
  let current=Object.freeze(uniform(false));
  try{
    current=Object.freeze(restore(JSON.parse(root.localStorage.getItem(storageKey))));
  }catch(_){/* A private session can still use every control. */}
  function apply(value,persist){
    const next=persist?normalise(value,current):restore(value);
    if(keys.every(key=>next[key]===current[key]))return current;
    current=Object.freeze(next);
    if(persist)try{root.localStorage.setItem(storageKey,JSON.stringify(current));}catch(_){}
    if(typeof root.CustomEvent==='function')
      root.dispatchEvent?.(new root.CustomEvent('cqc-optique-change',{detail:current}));
    return current;
  }
  const set=value=>apply(value,true);
  // The host, Versus and Veilbreak share preferences without echoing writes.
  root.addEventListener?.('storage',event=>{
    if(event.key!==storageKey&&event.key!==null)return;
    try{
      if(event.storageArea&&event.storageArea!==root.localStorage)return;
      apply(JSON.parse(event.newValue),false);
    }catch(_){}
  });
  function preset(id){
    return id==='classic'||id==='next'?set(uniform(id==='next')):current;
  }

  const doc=root.document;
  function style(){
    if(doc.getElementById('optiqueStyle'))return;
    const css=doc.createElement('style');css.id='optiqueStyle';
    css.textContent=`
    dialog.optique-standalone { width:min(720px,calc(100vw - 24px)); max-height:calc(100dvh - 24px); margin:auto; padding:0; border:1px solid #485d78; background:var(--panel,#0b111a); color:var(--ink,#f2f4ee); overflow:auto }
    dialog.optique-standalone::backdrop { background:#020408db }
    dialog.optique-standalone header { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:14px 22px; border-bottom:1px solid #35455b }
    dialog.optique-standalone header small { color:var(--optique-accent); letter-spacing:.16em }
    dialog.optique-standalone h2 { margin:4px 0 0; font-size:clamp(17px,4vw,25px) }
    dialog.optique-standalone button { min-height:44px; padding:9px; border:1px solid #3c4c62; background:#101824; font-weight:800 }
    dialog.optique-standalone :is(.primary,[aria-pressed=true]) { color:#101824; background:var(--optique-accent); border-color:var(--optique-accent) }
    dialog.optique-standalone .optique-list label { border-color:#35455b }
    dialog.optique-standalone .optique-list label:is(:hover,:focus-within) { background:#192537 }
    dialog.optique-standalone .optique-list b { color:var(--ink,#f2f4ee) }
    dialog.optique-standalone :is(.optique-list small,p) { color:#becbda }
    dialog.optique-standalone .match-settings-actions-pass17 { display:flex; justify-content:flex-end; gap:10px; background:var(--panel,#0b111a); border-color:#35455b; font-size:13px }
    dialog.optique-standalone{--optique-accent:var(--gold,var(--amber,var(--accent,#e3c86f)))}
    dialog.optique-standalone>form{position:static}
    dialog.optique-standalone header button{min-width:44px}
    .optique-options :is(button,input,label){touch-action:manipulation}
    .optique-options{overscroll-behavior:contain;scroll-padding-bottom:72px}
    .optique-options .match-settings-actions-pass17{position:sticky;bottom:0;padding:12px 20px;background:#0b1b14;border-top:1px solid #42583e}
    .optique-options .match-settings-grid-pass17[hidden],.optique-panel[hidden]{display:none}
    .optique-nav,.optique-profiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .optique-nav{gap:0;border-bottom:1px solid #52674e}
    .optique-options .optique-nav button{background:#0b1b14;border:0;border-bottom:3px solid transparent;color:#b8c5a6;letter-spacing:.1em}
    .optique-options .optique-nav [aria-pressed=true]{color:#f3d996;border-color:#dbc47c;background:#1a301f}
    .optique-options .optique-nav button:focus-visible{outline-offset:-4px}
    .optique-panel{padding:16px 22px 10px}
    .optique-profiles button{font-size:12px;line-height:1.35;padding:9px 5px}
    .optique-profiles [aria-pressed=true]{color:#12291b;background:#e4d59b;border-color:#e4d59b}
    .optique-status{font:600 13px/1.45 "Segoe UI",sans-serif;color:#d4cdad;margin:10px 0}
    .optique-rythme:not([hidden]){display:flex;align-items:center;gap:12px;padding:10px 12px;margin:10px 0 14px;background:#020b0e70;border-left:2px solid var(--optique-accent,#e4d59b);font:13px/1.3 "Segoe UI",sans-serif}
    .optique-rythme strong{display:block;color:#f1efd9;font-size:14px;font-variant-numeric:tabular-nums}
    .optique-rythme small{display:block;color:#baccc9;font-size:12px;margin-top:3px}
    .optique-rythme div{display:flex;align-items:flex-end;gap:2px;flex:0 0 clamp(58px,19vw,134px);height:30px;margin-left:auto;border-bottom:1px solid #6f8582}
    .optique-rythme i{flex:1;background:#a2e3bc}
    .optique-rythme i.bas{background:#e5ba79}
    .optique-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px}
    .optique-list label{min-width:0;display:flex;align-items:center;gap:12px;padding:12px 2px;cursor:pointer;border-top:1px solid #3c523b}
    .optique-list label:is(:hover,:focus-within){background:#1b3325}
    .optique-list input{width:20px;height:20px;flex-shrink:0;margin:0;accent-color:#e4d59b;cursor:pointer}
    .optique-list b{display:block;color:#f1efd9;font:700 14px/1.2 "Segoe UI",sans-serif}
    .optique-list small{display:block;font:12px/1.35 "Segoe UI",sans-serif;color:#b6c4ac;margin-top:3px}
    .optique-panel p{font:12px/1.4 "Segoe UI",sans-serif;color:#c0ccb8;margin:8px 0}
    @media(max-width:570px){
      .optique-panel{padding:12px 16px 6px}
      .optique-list{grid-template-columns:1fr}
      .optique-list label{padding:9px 2px}
      .optique-options .match-settings-actions-pass17{padding:10px 16px}
    }
    @media(max-height:500px){
      .optique-options header{padding:8px 14px}
      .optique-options h2{font-size:17px}
      .optique-options .match-settings-actions-pass17{padding:6px 12px}
    }`;
    doc.head.appendChild(css);
  }

  function editor(dialog){
    style();
    dialog.classList.add('optique-options');
    const panel=doc.createElement('section');
    panel.className='optique-panel';
    panel.setAttribute('aria-label','Image de CQC Versus et Veilbreak');
    panel.innerHTML='<div class="optique-profiles"><button type="button" data-optique-preset="classic">Classique</button><button type="button" data-optique-preset="next">Nouvelle génération</button></div><div class="optique-status" role="status"></div><div class="optique-list"></div><p></p>';
    const list=panel.querySelector('.optique-list'),status=panel.querySelector('.optique-status');
    const checks=controls.map(([key,title,help])=>{
      const label=doc.createElement('label'),input=doc.createElement('input'),text=doc.createElement('span');
      input.type='checkbox';input.dataset.optique=key;input.setAttribute('aria-label',title);
      const name=doc.createElement('b'),detail=doc.createElement('small');
      name.textContent=title;detail.textContent=help;detail.id=dialog.id+'-'+key;
      input.setAttribute('aria-describedby',detail.id);
      text.append(name,detail);label.append(input,text);list.appendChild(label);
      return input;
    });
    const presets=panel.querySelectorAll('[data-optique-preset]');
    const read=()=>Object.fromEntries(checks.map(input=>[input.dataset.optique,input.checked]));
    function update(){
      const selected=read(),id=profile(selected);
      for(const b of presets)b.setAttribute('aria-pressed',String(b.dataset.optiquePreset===id));
      status.textContent=names[id]+' · '+({
        classic:'Conserve les graphismes d’origine.',
        next:'Active tous les effets disponibles.',
        custom:'Les effets cochés seront appliqués au combat.'
      })[id];
      const scene=root.CQC_OPTIQUE?.status?.(),particles=root.CQC_OPTIQUE_PARTICULES?.status?.();
      const notes=[];
      if(scene?.lost||scene?.backend==='canvas2d')notes.push('Rendu simplifié du décor sur cet appareil.');
      if(selected.instancing&&!selected.spray)notes.push('Le regroupement GPU attend l’activation des particules d’impact.');
      else if(selected.instancing&&(particles?.lost||particles?.available===false))
        notes.push('Les particules restent disponibles sans regroupement GPU.');
      if(selected.gpuMaterials){
        const gpu=root.CQC_OPTIQUE_GPU?.status?.();
        if(gpu?.lost||gpu?.backend==='canvas2d')notes.push('Matières calculées sur le processeur.');
        if(!selected.materials&&!selected.subsurface&&!selected.reflections&&!selected.lights)
          notes.push('Activez une matière, un reflet ou un éclairage pour utiliser le GPU sur les combattants.');
      }
      if(selected.adaptive)notes.push('La qualité remonte après une période fluide. Le réglage ne modifie pas la vitesse du combat.');
      if(selected.spray)notes.push('Le mode Mouvement réduit masque les particules d’impact.');
      if(selected.lights||selected.volumes)notes.push('Mouvement réduit ou Atténuer les flashes coupe la lumière des attaques.');
      panel.querySelector('p').textContent='Réglages communs à CQC Versus et Veilbreak. '+notes.join(' ');
    }
    function reset(value){
      for(const input of checks)input.checked=value[input.dataset.optique];
      update();
    }
    let dirty=false;
    list.onchange=()=>{dirty=true;update();};
    for(const b of presets)b.onclick=()=>{dirty=true;reset(uniform(b.dataset.optiquePreset==='next'));};
    dialog.querySelector('.match-settings-actions-pass17').before(panel);
    root.addEventListener('cqc-optique-change',()=>{if(dialog.open&&!dirty)reset(current);});
    return {panel,reset:()=>{dirty=false;reset(current);},apply:()=>{if(dirty)set(read());}};
  }

  // Read only rising edges while a menu is open. A held attack must not
  // activate a menu item on the first frame after pausing.
  let poll=0;
  function gamepad(menu,back){
    root.cancelAnimationFrame?.(poll);
    if(!menu||!root.navigator?.getGamepads)return;
    let previous=null;
    function frame(){
      if(!menu.isConnected||!menu.getClientRects().length)return;
      let pad;
      try{pad=Array.from(root.navigator.getGamepads()).find(p=>p&&p.connected!==false);}catch(_){return;}
      const held=pad?.buttons.map(button=>button.pressed)||[];
      if(pad?.axes){
        held[12] ||= pad.axes[1]<-.6;held[13] ||= pad.axes[1]>.6;
        held[14] ||= pad.axes[0]<-.6;held[15] ||= pad.axes[0]>.6;
      }
      const press=i=>previous&&held[i]&&!previous[i];
      if(press(1)){back();return;}
      if(press(0)||press(12)||press(13)||press(14)||press(15)){
        const items=Array.from(menu.querySelectorAll('button,input,select,summary')).filter(el=>!el.disabled&&el.getClientRects().length);
        const focus=doc.activeElement,index=items.indexOf(focus);
        const step=press(12)||press(14)?-1:1;
        if(index<0)items[0]?.focus();
        else if(press(0))focus.click();
        else if(focus.tagName==='SELECT'&&(press(14)||press(15))){
          focus.selectedIndex=(focus.selectedIndex+step+focus.length)%focus.length;
          focus.dispatchEvent(new Event('change',{bubbles:true}));
        }else items[(index+step+items.length)%items.length].focus();
      }
      previous=held;
      if(menu.open||(menu.id==='pause43'&&!doc.querySelector('dialog[open]')))
        poll=root.requestAnimationFrame(frame);
    }
    poll=root.requestAnimationFrame(frame);
  }

  function mountMatch(dialog){
    const image=editor(dialog),fields=dialog.querySelector('.match-settings-grid-pass17');
    const nav=doc.createElement('div');nav.className='optique-nav';
    nav.innerHTML='<button type="button">DUEL</button><button type="button" id="optiqueMatch">IMAGE</button>';
    const [duel,visual]=nav.children;
    function page(show){
      image.panel.hidden=!show;fields.hidden=show;
      visual.setAttribute('aria-pressed',String(show));duel.setAttribute('aria-pressed',String(!show));
    }
    duel.onclick=()=>page(false);visual.onclick=()=>page(true);
    fields.before(nav);
    return {open(){
      page(false);image.reset();gamepad(dialog,()=>dialog.querySelector('[data-action="cancel"]').click());
    },apply:image.apply};
  }

  // Sample once when opening pause. Changing an unchecked draft must not
  // relabel an earlier measurement or write anything to saved preferences.
  function showCadence(panel){
    const data=root.CQC_OPTIQUE?.cadence?.(current);
    let readout=panel.querySelector('.optique-rythme');
    if(!data){if(readout)readout.hidden=true;return;}
    if(!readout){
      readout=doc.createElement('section');
      readout.className='optique-rythme';
      readout.setAttribute('aria-label','Fluidité du duel');
      readout.innerHTML='<span><strong></strong><small></small></span><div aria-hidden="true"></div>';
      panel.querySelector('.optique-status').after(readout);
    }
    readout.hidden=false;
    readout.querySelector('strong').textContent='Duel · '+Math.round(data.rate)+' images/s';
    const seconds=(data.ms/1000).toFixed(1).replace('.',',');
    readout.querySelector('small').textContent=names[profile()]+' · moyenne sur '+seconds+' s · cible 60';
    readout.querySelector('div').replaceChildren(...data.history.map(rate=>{
      const bar=doc.createElement('i');
      if(rate<50)bar.className='bas';
      bar.style.height=Math.max(4,Math.min(100,rate*100/60))+'%';
      return bar;
    }));
  }

  function mountDialog(button,standalone=true){
    button.setAttribute('aria-haspopup','dialog');
    const dialog=doc.createElement('dialog');dialog.id='optiqueDialog';dialog.className='match-settings-pass17';
    if(standalone)dialog.classList.add('optique-standalone');
    dialog.setAttribute('aria-labelledby','optiqueTitle');button.setAttribute('aria-controls',dialog.id);
    dialog.innerHTML='<header><div><small>CQC VERSUS · VEILBREAK</small><h2 id="optiqueTitle">RÉGLAGES DE L’IMAGE</h2></div><button type="button" aria-label="Fermer">✕</button></header><form method="dialog"><div class="match-settings-actions-pass17"><button type="button" data-action="cancel">ANNULER</button><button type="submit" class="primary">APPLIQUER</button></div></form>';
    const image=editor(dialog);
    doc.body.append(dialog);
    const cancel=()=>dialog.close();
    button.onclick=()=>{
      if(dialog.open)return;
      image.reset();
      if(button.id==='optiquePause'||button.id==='optiqueBattle')showCadence(image.panel);
      dialog.showModal();dialog.scrollTop=0;
      image.panel.querySelector('[data-optique-preset]').focus();gamepad(dialog,cancel);
    };
    dialog.querySelector('header button').onclick=dialog.querySelector('[data-action="cancel"]').onclick=cancel;
    dialog.querySelector('form').onsubmit=event=>{event.preventDefault();image.apply();dialog.close();};
    dialog.onkeydown=event=>event.stopPropagation();
    return dialog;
  }
  function mountShell(button){
    const dialog=mountDialog(button);
    const refresh=()=>{
      button.textContent=names[profile()]+' ›';
      button.setAttribute('aria-label','Image de CQC Versus et Veilbreak · '+names[profile()]);
    };
    refresh();
    root.addEventListener('cqc-optique-change',refresh);
    return dialog;
  }
  function mountPause(pause,actions){
    const button=doc.createElement('button');button.id='optiquePause';button.type='button';
    button.textContent='RÉGLAGES DE L’IMAGE';actions.append(button);
    const dialog=mountDialog(button,false);
    const watch=()=>gamepad(pause,()=>doc.getElementById('resume43').click());
    dialog.onclose=()=>{if(!pause.classList.contains('hidden')){button.focus();watch();}};
    return {get open(){return dialog.open;},sync(on){
      if(!on){if(dialog.open)dialog.close();gamepad(null);}
      else if(!dialog.open)watch();
    }};
  }
  root.CQC_OPTIQUE_OPTIONS=Object.freeze({get:()=>current,set,preset,profile,mountMatch,mountPause,mountShell,mountDialog});
})(globalThis);
