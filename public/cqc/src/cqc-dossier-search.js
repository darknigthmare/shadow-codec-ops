/* Search only options admitted by the live wardrobe. The original controller
 * owns previews, asynchronous cancellation, verification and both loadouts. */
(function(root){
  'use strict';
  const categories={archive:'Archives',adaptation:'Adaptations',oc:'Créations OC',official:'Officielles',other:'Autres tenues'};
  const aliases={cyborg:'cyborg chassis cybernetique',survive:'dite survive',metalgear:'metal gear',tuxedo:'smoking tuxedo tenue de soiree',zombie:'zombie mort vivant',furry:'furry totem animal',retro:'retro',nextgen:'moderne next gen'};
  function fold(value){
    return value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9]+/g,' ').trim();
  }
  function words(query){return fold(query).split(' ').filter(Boolean)}
  function includes(text,part){return part==='oc'?text.split(' ').includes(part):text.includes(part)}
  function describe(option){
    const {id,label,provenance:p,family}=option;
    let kind='other';
    if(p.originalDesign)kind='oc';
    else if(p.canonicalAppearanceAttested)kind='official';
    else if(/\badaptation\b/i.test(label))kind='adaptation';
    else if(p.kind==='archived-static-costume')kind='archive';
    return {id,label,kind,text:fold([label,aliases[family],categories[kind]].join(' '))};
  }

  function create({fighterAt,displayName,onIndexReady}){
    const source=root.CQC_NATIVE_WARDROBE_UI.createSource();
    const catalog=new Map();
    // Keep only the text index. No atlas or combat sheet is loaded for a query.
    source.on(event=>{
      if(event.type!=='index-ready')return;
      catalog.clear();
      if(document.querySelector('#search')?.value)onIndexReady();
    });
    function options(uid){
      if(!catalog.has(uid))catalog.set(uid,source.availableFor(uid).map(describe));
      return catalog.get(uid);
    }
    function match(fighter,terms){
      if(!terms.length)return {};
      const dossier=root.CQC_SELECTION_DOSSIERS.dossier(fighter);
      const summary=fold([fighter.name,displayName(fighter),fighter.ep,fighter.role,dossier.title,dossier.episode].join(' '));
      const missing=terms.filter(part=>!includes(summary,part));
      if(!missing.length)return {};
      const hit=options(fighter.uid).find(o=>missing.every(part=>includes(o.text,part)));
      return hit?{label:hit.label,query:missing.join(' ')}:null;
    }
    // These buttons are mounted once by the two-slot controller, including
    // its mobile counterparts. The native click handler opens the dialog first.
    for(const group of document.querySelectorAll('#selectScreen .cqc-wardrobe-slot-pass19')){
      const trigger=group.querySelector('.cqc-wardrobe-button');
      const slot=group.querySelector('select').id.includes('-p2-')?1:0;
      trigger.addEventListener('click',()=>{
        const dialog=document.querySelector('dialog.cqc-wardrobe-dialog[open]');
        if(!dialog||dialog.querySelector('.wardrobe-tools'))return;
        const fighter=fighterAt(slot);
        const items=source.availableFor(fighter.uid).map(describe);
        catalog.set(fighter.uid,items);
        const hit=match(fighter,words(document.querySelector('#search').value));
        enhance(dialog,items,hit?.query||'',slot);
      });
    }
    return {match,words};
  }

  function enhance(dialog,items,initialQuery,slot){
    const list=dialog.querySelector('.cqc-wardrobe-list');
    const nodes=[...list.querySelectorAll('.cqc-wardrobe-option')];
    const credit=dialog.querySelector('.cqc-wardrobe-content .cqc-wardrobe-credit');
    const [cancel,equip]=dialog.querySelectorAll('.cqc-wardrobe-action');
    const byID=new Map(items.map(o=>[o.id,o]));
    const details=button=>byID.get(button.dataset.costume);
    if(nodes.some(button=>!details(button)))return;
    const bar=document.createElement('div');
    bar.className='wardrobe-tools';
    bar.innerHTML='<input type="search" placeholder="Filtrer les tenues" aria-label="Rechercher une tenue" autocomplete="off">'+
      '<select aria-label="Origine de la tenue"><option value="">Toutes les tenues</option></select>'+
      '<span role="status" aria-live="polite"></span>';
    dialog.querySelector('.cqc-wardrobe-content').before(bar);
    dialog.querySelector('h2').textContent='Vestiaire · J'+(slot+1);
    const [search,filter,status]=bar.children;
    const available=new Set(items.map(o=>o.kind));
    for(const [kind,label] of Object.entries(categories)){
      if(available.has(kind))filter.add(new Option(label,kind));
    }
    filter.disabled=available.size===1;
    search.value=initialQuery;
    let visible=nodes;
    const selected=()=>nodes.find(b=>b.getAttribute('aria-selected')==='true');
    function describePreview(){
      const button=selected();
      if(!button)return;
      const {kind}=details(button);
      if(kind==='adaptation')credit.textContent='Adaptation CQC';
      if(kind==='archive')credit.textContent='Tenue d’archives';
      if(kind==='other')credit.textContent='Interprétation CQC';
    }
    function apply(){
      const terms=words(search.value);
      visible=nodes.filter(button=>{
        const row=details(button);
        button.hidden=!!filter.value&&filter.value!==row.kind||!terms.every(word=>includes(row.text,word));
        return !button.hidden;
      });
      status.textContent=visible.length?visible.length+' / '+nodes.length:'Aucune tenue';
      dialog.classList.toggle('wardrobe-empty',!visible.length);
      equip.disabled=!visible.length;
      if(!visible.length)return;
      let current=selected();
      if(!current||current.hidden){current=visible[0];current.click()}
      describePreview();
      const bounds=list.getBoundingClientRect(),target=current.getBoundingClientRect();
      if(target.top<bounds.top)list.scrollTop+=target.top-bounds.top;
      if(target.bottom>bounds.bottom)list.scrollTop+=target.bottom-bounds.bottom;
    }
    list.addEventListener('click',describePreview);
    search.addEventListener('input',apply);
    filter.addEventListener('change',apply);
    // Skip filtered-out options. Keep focus in the input while typing.
    list.addEventListener('keydown',e=>{
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!visible.length)return;
      const index=visible.indexOf(document.activeElement),size=visible.length;
      const next=e.key==='Home'?0:e.key==='End'?size-1:(index+(e.key==='ArrowDown'?1:-1)+size)%size;
      visible[next].focus();visible[next].click();
    },true);
    search.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='Enter'){e.preventDefault();if(visible.length)selected()?.focus()}
    });
    dialog.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel.click()}
      if(e.key==='F1'||e.key==='F2')e.stopPropagation();
    });
    // The native controller locks the options while an equip request is pending.
    const lock=new MutationObserver(()=>{
      search.disabled=nodes[0].disabled;
      filter.disabled=nodes[0].disabled||available.size===1;
    });
    lock.observe(nodes[0],{attributes:true,attributeFilter:['disabled']});
    dialog.addEventListener('close',()=>lock.disconnect(),{once:true});
    apply();
    // A prefilled search can hide the initially equipped row and drop focus.
    selected()?.focus({preventScroll:true});
  }
  root.CQC_DOSSIER_SEARCH=Object.freeze({create});
})(globalThis);
