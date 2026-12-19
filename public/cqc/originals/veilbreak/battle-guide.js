/* VEILBREAK · Read the active actor's current moves, including boss overrides.
   A practice marker observes accepted actions. It never writes to the engine. */
(function(root){
  'use strict';
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  };
  const pads={light:'1',heavy:'2',throw:'3',special:'4',utility:'5',super:'6'};
  const keys={light:'J',heavy:'K',throw:'U',special:'I',utility:'L',super:'O'};
  const controllers={light:'A',heavy:'B',throw:'Y',special:'X',utility:'RB',super:'RT'};
  const touch={light:'Léger',heavy:'Lourd',throw:'Saisie',special:'Spécial',utility:'Soutien',super:'Super'};
  const types={low:'Bas',mid:'Médian',high:'Haut',throw:'Saisie',overhead:'Surplomb'};
  function input(slot,actor,map){
    const base=slot==='low'?'light':slot.startsWith('special')?'special':slot;
    const direction=slot==='specialBack'?-actor.face:slot==='specialForward'?actor.face:0;
    const prefix=direction?(direction>0?'→ + ':'← + '):['specialDown','low'].includes(slot)?'↓ + ':'';
    return prefix+(map[base]||base);
  }
  function description(m,r){
    const values=[types[m.level],m.damage>0?m.damage+' dégâts':''];
    if(m.cost)values.push((r.kind==='heat'?'+':'−')+m.cost+' '+r.label.toLocaleLowerCase('fr'));
    if(m.meter)values.push('−'+m.meter+' de jauge');
    if(m.cooldown)values.push('Recharge '+(m.cooldown/60).toLocaleString('fr',{maximumFractionDigits:2})+' s');
    return values.filter(Boolean).join(' · ');
  }
  function create(assetURL){
    const dialog=$('battleDialog'),faces=$('guideFaces'),list=$('moveList'),tab=$('guideTab');
    let marker=null,mode='pause',using='keys';
    function head(actor,side){
      const item=el('article');
      const img=el('img');
      img.alt='';
      if(actor.f.portrait)img.src=assetURL(actor.f.portrait);
      else img.hidden=true;
      img.onerror=()=>{img.hidden=true;};
      const meta=el('span');
      meta.append(el('small',null,'J'+(side+1)+' · '+Math.ceil(actor.life)+' PV'),el('strong',null,actor.f.name));
      const life=el('meter');
      life.max=actor.max;life.value=Math.max(0,actor.life);
      life.setAttribute('aria-label','Vie de '+actor.f.name);
      meta.append(life);
      item.append(img,meta);return item;
    }
    function technique(actor,side,slot,move,labels,training){
      const row=el('div','guide-row'),info=el('details'),name=el('summary');
      const layout=using==='pad'?controllers:using==='touch'?touch:side?pads:keys;
      name.append(el('kbd',null,input(slot,actor,layout)),el('strong',null,move.name));
      const specs=el('p',null,description(move,actor.f.combat.resource));
      const timings=el('p','guide-time','Préparation '+move.startup+' · Action '+move.active+' · Reprise '+move.recovery);
      info.append(name,el('small',null,labels[slot]||slot),specs,timings);
      const links=(actor.f.combat.links||[]).filter(pair=>pair[0]===slot).map(pair=>actor.f.combat.moves[pair[1]]?.name).filter(Boolean);
      if(links.length)info.append(el('p',null,'Après contact → '+links.join(' / ')));
      if(training&&!side){
        const pin=el('button','guide-pin'),active=()=>marker?.fighter===actor.f.id&&marker?.slot===slot;
        const paint=()=>{pin.textContent=active()?'Retirer le repère':'Suivre au dojo';pin.setAttribute('aria-pressed',String(active()));};
        paint();pin.onclick=()=>{
          marker=active()?null:{fighter:actor.f.id,slot,count:0,attack:actor.attack};
          for(const b of list.querySelectorAll('.guide-pin')){b.textContent='Suivre au dojo';b.setAttribute('aria-pressed','false');}
          paint();$('practiceMark').hidden=true;
        };
        info.append(pin);
      }
      row.append(info);
      return row;
    }
    function render(kind,state,config,stage,labels){
      mode=kind;
      const active=!!state&&['pause','help','tech','finishers'].includes(kind);
      const detail=active&&kind!=='pause';
      dialog.dataset.guide=kind;
      faces.hidden=!active;tab.hidden=!detail;
      $('selectionButton').hidden=kind!=='pause';
      $('guideBack').hidden=!detail;
      $('finishersButton').hidden=kind!=='pause';
      $('retryButton').hidden=!config||detail;
      $('dialogExit').hidden=detail;
      $('guideDeck').hidden=!detail||kind==='help';
      $('guideInputs').hidden=kind!=='tech';
      $('dialogMessage').hidden=kind==='pause';
      $('practiceMark').hidden=true;
      faces.replaceChildren();list.replaceChildren();
      if(!active)return;
      const actors=[state.a,state.b];
      $('dialogEyebrow').textContent=stage.name+' / Manche '+state.round;
      if(kind==='pause')$('dialogTitle').textContent='Opération suspendue';
      faces.append(...actors.map(head));
      if(!detail)return;
      for(const b of tab.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.page===kind));
      if(kind==='help')return;
      $('guideHint').textContent=kind==='tech'?
        (using==='keys'?'J2 utilise le pavé numérique. ':'')+'Ouvrez une technique pour voir ses temps en images à 60 Hz.'+(config.mode==='training'?' Suivez un geste de J1 au dojo.':''):
        'Choisissez une séquence après victoire. Le choix reste associé à cet agent et à ce joueur.';
      for(const [side,p] of actors.entries()){
        const col=el('section');col.append(el('h3',null,'J'+(side+1)+' / '+p.f.name));
        if(kind==='tech'){
          const panels=root.VeilbreakPanels?.condition(p);
          if(panels){
            const plate=el('aside','guide-hull');
            plate.append(el('strong',null,panels.broken[0]?'Coque ouverte':'Coque'),
              el('span',null,'Les coups hauts et médians ouvrent la coque. Ils infligent ensuite '+panels.bonus+' % de dégâts en plus hors garde.'),
              el('strong',null,panels.broken[1]?'Appuis rompus':'Appuis'),
              el('span',null,'Les coups bas fragilisent les appuis. Leur rupture ralentit la marche et la course de '+panels.penalty+' %.'),
              el('strong',null,'Débris'),
              el('span',null,'Gardez pour repousser une plaque en vol. Elle rebondit sans vous blesser.'));
            const point=panels.weak;
            if(point)plate.append(el('strong',null,point.label+' · +'+point.bonus+' %'),
              el('span',null,'Après « '+point.action+' », '+(point.index?'frappez bas':'visez la coque')+
                ' lorsque le losange apparaît. Le premier impact hors garde profite de l’ouverture.'));
            col.append(plate);
          }
          for(const [slot,m] of Object.entries(p.f.combat.moves)){
            col.append(technique(p,side,slot,m,labels,config.mode==='training'));
          }
        }else{
          const opponent=actors[1-side].f,items=p.f.neutralisations||[];
          if(items.length){
            col.append(root.VeilbreakFinale.selector(p.f,side));
          }
          if(!items.length)col.append(el('p','guide-unavailable','Aucune neutralisation attribuée à cette unité.'));
          for(const [i,n] of items.entries()){
            const entry=el('article','guide-ending'),variant=opponent.visual.kind==='machine'?n.machineVariant:n.humanVariant;
            entry.append(el('strong',null,'0'+(i+1)+' / '+n.name),el('p',null,n.sequence),el('small',null,variant));
            col.append(entry);
          }
        }
        list.append(col);
      }
    }
    function tick(state,recording){
      if(!marker)return;
      const p=state.a,attack=p.attack;
      if(recording||p.f.id!==marker.fighter||p.life<=0||state.phase!=='fight'){
        $('practiceMark').hidden=true;
        return;
      }
      if(attack&&attack!==marker.attack&&attack.name===marker.slot){
        marker.count++;
        marker.attack=attack;
      }
      const node=$('practiceMark');
      const map=using==='pad'?controllers:using==='touch'?touch:keys;
      const line=input(marker.slot,p,map)+' · '+p.f.combat.moves[marker.slot].name+' × '+marker.count;
      if(node.textContent!==line)node.textContent=line;
      node.hidden=false;
      node.classList.toggle('executed',!!attack&&attack===marker.attack&&attack.name===marker.slot);
    }
    return Object.freeze({render,tick,
      change(value){using=value;},
      get detail(){return ['tech','help','finishers'].includes(mode);},
      clear(){marker=null;$('practiceMark').hidden=true;}
    });
  }
  root.VeilbreakGuide=Object.freeze({create,input,description});
})(globalThis);
