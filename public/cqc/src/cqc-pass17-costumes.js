/* Independent cosmetic choices per slot and per fighter. Fighter data is never mutated. */
(function(root,factory){
  'use strict'; const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.CQC_COSTUMES_PASS17=api;
})(globalThis,function(root){
  'use strict';
  const KEY='cqc-v056-costumes',slots=[Object.create(null),Object.create(null)];
  let ui=null;
  const record=uid=>root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid];
  function optionsFor(uid){
    const options=(record(uid)?.options||[{id:'original',label:'Original'}]).filter(option=>root.CQC_PASS19_COSTUMES?.appearanceAllowed(uid,option)!==false);
    options.push(...(root.CQC_ZOMBIE_ARCHIVE?.optionsFor(uid)||[]));
    return options.map(({id,label})=>({id,label}));
  }
  function normalize(uid,id){return optionsFor(uid).some(option=>option.id===id)?id:'original';}
  // A link from Autres vies is a fitting, scoped to this page and J1.
  // Never write it into a save, including when J2 changes costume.
  let fitting=null;
  const ages=['oc-child','oc-young','oc-adult','oc-elder'];
  function tryAge(uid,id){
    if(id!=null&&!ages.includes(id))return false;
    const match=r=>r.uid===uid&&r.sheet&&(id==null||r.id===id);
    // Older links arrive without a costume. Prefer the original dossier.
    const row=root.CQC_AGES?.rows?.find(match)||root.CQC_GENERATIONS?.rows?.find(match);
    if(!row||!ages.includes(row.id)||
       !root.CQC_ZOMBIE_ARCHIVE?.optionFor(uid,row.id)||normalize(uid,row.id)!==row.id)return false;
    fitting={uid,id:row.id};return true;
  }
  function chosen(slot,uid){
    if(slot===0&&fitting&&fitting.uid===uid)return normalize(uid,fitting.id);
    return normalize(uid,slots[slot===1?1:0][uid]);
  }
  try{
    const saved=JSON.parse(root.localStorage?.getItem(KEY)||'null');
    if(saved?.schema==='cqc.slot-costumes/1'&&Array.isArray(saved.slots))for(let slot=0;slot<2;slot++){
      const values=saved.slots[slot];if(!values||typeof values!=='object'||Array.isArray(values))continue;
      // Registrars load after this controller; retain private IDs and normalize only when read.
      for(const [uid,id] of Object.entries(values))if(/^[a-z0-9]+__[a-z0-9_]+$/.test(uid)&&typeof id==='string'&&/^[a-z0-9_-]+$/.test(id))slots[slot][uid]=id;
    }
  }catch{}
  function snapshot(){return {schema:'cqc.slot-costumes/1',slots:slots.map(slot=>Object.fromEntries(Object.entries(slot).map(([uid,id])=>[uid,normalize(uid,id)])))};}
  function select(slot,uid,id){
    if(![0,1].includes(slot)||(!record(uid)&&!root.CQC_ZOMBIE_ARCHIVE?.optionsFor(uid).length)||normalize(uid,id)!==id)return false;
    if(slot===0&&fitting?.uid===uid)fitting=null;
    slots[slot][uid]=id;
    try{root.localStorage?.setItem(KEY,JSON.stringify(snapshot()));}catch{}
    return true;
  }
  function fighterFor(fighter,slot,override){
    if(!fighter)return fighter;
    const costume=override===undefined?chosen(slot,fighter.uid):normalize(fighter.uid,override);
    const copy={...fighter};if(costume==='nextgen')copy.costume=costume;else delete copy.costume;return copy;
  }
  function spriteOptions(fighter,options={}){return {...options,costume:normalize(fighter?.uid,fighter?.costume)};}
  // Some archived display names are family keys. Their registration
  // labels must stay identical to the signed catalogue.
  function displayLabel(option){
    if(option.label==='metalgear')return 'Metal Gear';
    if(option.label==='furry')return 'Furry';
    return option.label;
  }
  function makeControl(doc,slot,mobile){
    const label=doc.createElement('label');label.className='costume-choice-pass17';
    const caption=doc.createElement('span');caption.textContent=mobile?'J'+(slot+1)+' · COSTUME':'COSTUME';
    const select=doc.createElement('select');select.id=(mobile?'mobile-':'')+'costume-p'+(slot+1)+'-pass17';
    select.setAttribute('aria-label','Costume du joueur '+(slot+1));
    select.addEventListener('change',()=>{
      if(!ui)return;const f=ui.getFighters?.()?.[slot];
      if(f&&api.select(slot,f.uid,select.value)){ui.onChange?.({slot,uid:f.uid,costume:select.value});updateUI(ui.getFighters?.());}
    });
    label.append(caption,select);return {label,select};
  }
  function mount({document:doc=root.document,getFighters,onChange}={}){
    if(ui)return ui;if(!doc)return null;
    const controls=[0,1].map(slot=>makeControl(doc,slot,false));
    for(let slot=0;slot<2;slot++)doc.querySelector('#p'+(slot+1)+'Info')?.before(controls[slot].label);
    const bar=doc.createElement('div');bar.className='costume-mobile-pass17';bar.hidden=true;
    const mobile=[0,1].map(slot=>makeControl(doc,slot,true));mobile.forEach(control=>bar.append(control.label));
    doc.querySelector('#filters')?.after(bar);
    ui={document:doc,getFighters,onChange,controls,mobile,bar};updateUI(getFighters?.());return ui;
  }
  function mountCore({document:doc=root.document,getFighters,onChange}={}){
    if(ui)return ui;if(!doc)return null;
    const controls=[0,1].map(slot=>makeControl(doc,slot,true));
    const bar=doc.createElement('div');bar.className='costume-core-pass17';bar.hidden=true;
    controls.forEach(control=>bar.append(control.label));
    doc.querySelector('#menu .detail .settings-grid')?.before(bar);
    ui={document:doc,getFighters,onChange,controls,mobile:controls,bar};updateUI(getFighters?.());return ui;
  }
  function updateUI(fighters){
    if(!ui||!Array.isArray(fighters))return;
    let available=0;
    for(let slot=0;slot<2;slot++){
      const fighter=fighters[slot],options=optionsFor(fighter?.uid),active=options.length>1;
      if(active)available++;
      for(const control of [ui.controls[slot],ui.mobile[slot]]){
        control.label.hidden=!active;
        const current=chosen(slot,fighter?.uid);
        let title='';
        control.select.replaceChildren(...options.map(option=>{
          const node=ui.document.createElement('option');
          const full=displayLabel(option);
          node.value=option.id;
          // The name and its dossier remain in the wardrobe. Fit the age
          // choice on the two small controls beside each portrait.
          const age=ages.includes(option.id);
          node.textContent=age?full.split(' · ')[0]:full;
          if(age)node.title=full;
          if(current===option.id)title=full;
          return node;
        }));
        control.select.title=title;
        control.select.value=current;control.select.disabled=!active;
      }
    }
    ui.bar.hidden=!available;
  }
  const api={version:'pass17-costumes/1',displayLabel,optionsFor,normalize,chosen,tryAge,select,snapshot,fighterFor,spriteOptions,mount,mountCore,updateUI};
  return api;
});
