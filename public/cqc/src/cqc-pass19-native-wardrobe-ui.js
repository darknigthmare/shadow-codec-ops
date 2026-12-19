/* Diegetic lazy wardrobe action. Produced/reviewed options only; private slot stays intact while linking. */
(function(root){'use strict';
 const styles=`.cqc-wardrobe-dialog{color:#e4eee6;background:#09110ff5;border:1px solid #719985;max-width:min(760px,94vw);padding:18px;box-shadow:0 24px 90px #000b}.cqc-wardrobe-dialog::backdrop{background:#000b}.cqc-wardrobe-dialog h2{font:700 19px monospace;letter-spacing:.14em;margin:0 0 16px}.cqc-wardrobe-content{display:grid;grid-template-columns:minmax(160px,1fr) minmax(190px,1.4fr);gap:18px}.cqc-wardrobe-list{display:flex;gap:7px;flex-direction:column;overflow:auto;max-height:56vh}.cqc-wardrobe-option,.cqc-wardrobe-action,.cqc-wardrobe-button{font:inherit;color:inherit;border:1px solid #517462;background:#14251b;padding:9px 12px;cursor:pointer}.cqc-wardrobe-option[aria-selected=true]{background:#31543d;border-color:#b8d1b8}.cqc-wardrobe-option:focus-visible,.cqc-wardrobe-action:focus-visible,.cqc-wardrobe-button:focus-visible{outline:2px solid #e6dd91;outline-offset:3px}.cqc-wardrobe-preview{width:100%;height:auto;max-height:52vh;object-fit:contain;background:radial-gradient(ellipse at 50% 70%,#263a30,#0b1511);border:1px solid #345944}.cqc-wardrobe-credit,.cqc-wardrobe-status{font:13px/1.5 monospace;min-height:22px}.cqc-wardrobe-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:16px}.cqc-wardrobe-action:disabled{opacity:.5;cursor:progress}@media(max-width:480px){.cqc-wardrobe-content{grid-template-columns:1fr}.cqc-wardrobe-list{max-height:20vh}.cqc-wardrobe-preview{max-height:37vh}}`;
 function installStyle(){if(root.document?.getElementById('cqc-native-wardrobe-style'))return;const style=root.document.createElement('style');style.id='cqc-native-wardrobe-style';style.textContent=styles;root.document.head.append(style);}
 function familyLabel(option){if(option.provenance.originalDesign){const names={cyborg:'Cyborg',survive:'Dité',metalgear:'Metal Gear',tuxedo:'Tenue de cérémonie',zombie:'Mort-vivant',furry:'Totem animal',retro:'Présentation rétro',nextgen:'Présentation moderne'};return'Création originale · '+(names[option.family]||option.label);}return'Apparence officielle';}
 function operatorName(fighter,config){
  const text=value=>typeof value==='string'&&value.trim()?value.trim():null,supplied=text(fighter?.name);if(supplied)return supplied;
  const host=config.root||root,uid=fighter?.uid,renderer=config.renderer||host.CQC_COMBAT_SPRITES,entry=renderer?.getEntry?.(uid,{costume:'original'});
  const profiles=[entry?.uid===uid?entry:null,host.CQC_COMBAT_SPRITE_CATALOG?.entries?.[uid],host.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[uid]];
  return profiles.filter(profile=>profile&&(!profile.uid||profile.uid===uid)).map(profile=>text(profile.name)).find(Boolean)||'Opérateur';
 }
 // The lazy index deliberately excludes accepted local costumes. Display those
 // existing native options alongside it, without turning a request into art or
 // allowing a local option to bypass a matching lazy descriptor's verification.
 function createSource(config={}){
  const host=config.root||root,library=config.library||host.CQC_NATIVE_WARDROBE,wardrobe=config.wardrobe||host.CQC_PASS19_COSTUMES,choices=config.choices||host.CQC_COSTUMES_PASS17,renderer=config.renderer||host.CQC_COMBAT_SPRITES;
  if(!library||!wardrobe||!choices||!renderer)throw Error('Vestiaire indisponible');
  const pending=new Map(),copy=value=>JSON.parse(JSON.stringify(value));
  const isLazy=(uid,id)=>library.known(uid,id)===true;
  const cancelled=()=>Object.assign(new Error('Liaison annulée'),{name:'AbortError'});
  function directOption(uid,id){
   if(!uid||!id||id==='original'||isLazy(uid,id))return null;
   const option=wardrobe.optionFor(uid,id),sprite=option?.sprite;
   // Only the exact sidecar object can select a mirrored archival pose.
   if(option && option===host.CQC_ZOMBIE_ARCHIVE?.optionFor(uid,id) && wardrobe.selectable(uid,id)
     && renderer.getEntry(uid,{costume:id})===sprite)return option;
   if(!option||!host.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options?.includes(option)||wardrobe.selectable(uid,id)!==true||wardrobe.appearanceAllowed(uid,option)!==true||option.provenance?.sourceUID!==uid||option.assetReview?.status!=='verified'||option.assetReview.independentArt!==true||sprite?.uid!==uid||sprite.review?.status!=='approved'||sprite.mirror===true||!sprite.actions?.idle||!sprite.oppositeActions?.idle||renderer.getEntry(uid,{costume:id})!==sprite)return null;
   return option;
  }
  function availableFor(uid){
   const options=new Map(library.availableFor(uid).map(option=>[option.id,option]));
   const candidates=[...(host.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options||[])];
   candidates.push(...(host.CQC_ZOMBIE_ARCHIVE?.optionsFor(uid)||[]));
   for(const candidate of candidates){
    if(options.has(candidate.id))continue;const option=directOption(uid,candidate.id);if(!option)continue;
    options.set(option.id,{uid,id:option.id,label:option.label,family:option.family,provenance:copy(option.provenance),preview:copy(option.sprite.actions.idle.frames[0]),ready:renderer.status(uid,{costume:option.id})?.ready===true});
   }
   return[...options.values()];
  }
  function untilCancelled(promise,signal){
   if(signal?.aborted)return Promise.reject(cancelled());
   return new Promise((resolve,reject)=>{let settled=false;const finish=(callback,value)=>{if(settled)return;settled=true;signal?.removeEventListener?.('abort',abort);callback(value);},abort=()=>finish(reject,cancelled());signal?.addEventListener?.('abort',abort,{once:true});Promise.resolve(promise).then(value=>finish(resolve,value),error=>finish(reject,error));});
  }
  async function ensure(uid,id,options={}){
   if(isLazy(uid,id))return library.ensure(uid,id,options);
   if(options.signal?.aborted)throw cancelled();const option=directOption(uid,id);if(!option)throw Error('Tenue native absente');
   const ready=await untilCancelled(renderer.whenReady(uid,{costume:id,retry:options.retry}),options.signal);
   if(options.signal?.aborted)throw cancelled();if(!ready||directOption(uid,id)!==option||renderer.status(uid,{costume:id})?.ready!==true)throw Error('Images natives indisponibles');
   return{uid,id,option,state:'ready',published:true,direct:true};
  }
  function cancelDirect(slot){const request=pending.get(slot);if(!request)return false;pending.delete(slot);request.controller.abort();return true;}
  function cancel(slot){const direct=cancelDirect(slot);return library.cancel(slot)||direct;}
  async function select(slot,uid,id,options={}){
   if(isLazy(uid,id)){cancelDirect(slot);return library.select(slot,uid,id,options);}
   if(![0,1].includes(slot)||!directOption(uid,id))return{committed:false,reason:'unavailable'};
   cancelDirect(slot);library.cancel(slot);const request={controller:new AbortController()};pending.set(slot,request);const forward=()=>request.controller.abort();options.signal?.addEventListener?.('abort',forward,{once:true});if(options.signal?.aborted)forward();
   try{
    await ensure(uid,id,{signal:request.controller.signal,retry:options.retry});if(pending.get(slot)!==request||request.controller.signal.aborted)return{committed:false,reason:'superseded'};
    const current=options.getFighter?.()||config.getFighters?.()?.[slot];if(current&&current.uid!==uid)return{committed:false,reason:'fighter-changed'};
    if(!choices.select(slot,uid,id))throw Error('Emplacement indisponible');const result={committed:true,slot,uid,id};try{config.onDirectCommit?.({...result,fighter:{...(current||{uid}),costume:id}});}catch{}return result;
   }catch(error){return{committed:false,reason:error.name==='AbortError'?'cancelled':'failed',...(error.name==='AbortError'?{}:{error:error.message})};}
   finally{options.signal?.removeEventListener?.('abort',forward);if(pending.get(slot)===request)pending.delete(slot);}
  }
  function drawPreview(context,fighter,box,face,pose={}){
   if(isLazy(fighter?.uid,fighter?.costume))return library.drawPreview(context,fighter,box,face,pose);
   if(!directOption(fighter?.uid,fighter?.costume)||renderer.status(fighter.uid,{costume:fighter.costume})?.ready!==true)return false;
   return renderer.drawFitted(context,fighter,box,face,pose);
  }
  return{availableFor,ensure,select,cancel,drawPreview,on:listener=>library.on(listener)};
 }
 function create(config={}){
  const library=config.library||root.CQC_NATIVE_WARDROBE;if(!library||!root.document)throw Error('Vestiaire indisponible');const source=createSource({...config,library});let dialog=null,controller=null,previewController=null,selected=null,previewSerial=0,disposed=false;const buttons=new Set();installStyle();
  function close(){previewSerial++;previewController?.abort();controller?.abort();previewController=controller=null;selected=null;if(dialog){if(dialog.open)dialog.close();dialog.remove();dialog=null;}}
  function element(tag,className,text){const node=root.document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;}
  async function paintPreview(option,canvas,status,fighter,slot){
   const serial=++previewSerial;previewController?.abort();const own=new AbortController();previewController=own;const activeDialog=dialog,context=canvas.getContext('2d');
   if(!context){status.textContent='Tenue indisponible. Réessayer.';return;}
   context.clearRect(0,0,canvas.width,canvas.height);status.textContent='Liaison du vestiaire…';
   try{
    await source.ensure(option.uid,option.id,{signal:own.signal,retry:true});
    if(serial!==previewSerial||own.signal.aborted||!dialog||dialog!==activeDialog)return;
    const actor={...fighter,uid:option.uid,costume:option.id},face=slot===1?-1:1;
    // Use the decoded native renderer's common stature and body axis. Preview
    // readiness is deliberately distinct from publishing or equipping a costume.
    const drawn=source.drawPreview(context,actor,{x:0,y:0,width:canvas.width,height:canvas.height,padding:20},face,{time:0,actionTime:0,entityKey:'wardrobe-preview:'+serial+':'+slot});
    if(!drawn)throw Error('Aperçu natif indisponible');
    status.textContent='';
   }catch(error){
    if(serial!==previewSerial||own.signal.aborted||error.name==='AbortError'||!dialog||dialog!==activeDialog)return;
    context.clearRect(0,0,canvas.width,canvas.height);status.textContent='Tenue indisponible. Réessayer.';
   }
  }
  function open(slot,fighter,callbacks={}){
   if(disposed||![0,1].includes(slot))return false;close();const options=source.availableFor(fighter?.uid);if(!options.length)return false;
   dialog=element('dialog','cqc-wardrobe-dialog');dialog.setAttribute('aria-labelledby','cqc-native-wardrobe-title');const title=element('h2',null,'Vestiaire');title.id='cqc-native-wardrobe-title';const name=element('p','cqc-wardrobe-credit',operatorName(fighter,config)),content=element('div','cqc-wardrobe-content'),list=element('div','cqc-wardrobe-list');list.setAttribute('role','listbox');list.setAttribute('aria-label','Tenues');const panel=element('div'),canvas=element('canvas','cqc-wardrobe-preview');canvas.width=384;canvas.height=480;canvas.setAttribute('aria-label','Aperçu de la tenue');const credit=element('p','cqc-wardrobe-credit'),status=element('p','cqc-wardrobe-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.append(canvas,credit,status);content.append(list,panel);const actions=element('div','cqc-wardrobe-actions'),cancel=element('button','cqc-wardrobe-action','Annuler'),equip=element('button','cqc-wardrobe-action','Équiper');cancel.type=equip.type='button';cancel.addEventListener('click',close);actions.append(cancel,equip);dialog.append(title,name,content,actions);root.document.body.append(dialog);
   const optionButtons=[];function choose(option){selected=option;for(const button of optionButtons)button.setAttribute('aria-selected',String(button.dataset.costume===option.id));credit.textContent=familyLabel(option);equip.disabled=false;paintPreview(option,canvas,status,fighter,slot);}
   for(const option of options){const button=element('button','cqc-wardrobe-option',root.CQC_COSTUMES_PASS17?.displayLabel?.(option)??option.label);button.type='button';button.dataset.costume=option.id;button.setAttribute('role','option');button.setAttribute('aria-selected','false');button.addEventListener('click',()=>choose(option));optionButtons.push(button);list.append(button);}
   list.addEventListener('keydown',event=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;event.preventDefault();const current=optionButtons.indexOf(root.document.activeElement),next=event.key==='Home'?0:event.key==='End'?optionButtons.length-1:(current+(event.key==='ArrowDown'?1:-1)+optionButtons.length)%optionButtons.length;optionButtons[next].focus();optionButtons[next].click();});
   equip.addEventListener('click',async()=>{if(!selected)return;const option=selected;controller?.abort();controller=new AbortController();const own=controller;equip.disabled=true;for(const button of optionButtons)button.disabled=true;status.textContent='Liaison du vestiaire…';const result=await source.select(slot,option.uid,option.id,{signal:own.signal,retry:true,getFighter:callbacks.getFighter});if(controller!==own||!dialog)return;if(result.committed){try{callbacks.onEquipped?.(result);}finally{close();}}else{equip.disabled=false;for(const button of optionButtons)button.disabled=false;status.textContent=result.reason==='cancelled'?'Liaison annulée.':'Tenue indisponible. Réessayer.';callbacks.onError?.(result);}});
   dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',()=>{if(dialog&&!dialog.open)close();});dialog.showModal();choose(options.find(option=>option.id===fighter.costume)||options[0]);optionButtons[0].focus();return true;
  }
  function mountSlot(container,slot,getFighter,callbacks={}){if(!container||![0,1].includes(slot)||typeof getFighter!=='function')throw Error('Emplacement du vestiaire absent');const button=element('button','cqc-wardrobe-button','Vestiaire');button.type='button';button.setAttribute('aria-haspopup','dialog');button.addEventListener('click',()=>open(slot,getFighter(),{...callbacks,getFighter}));container.append(button);buttons.add(button);const refresh=()=>{const fighter=getFighter();button.hidden=!source.availableFor(fighter?.uid).length;};refresh();const off=source.on(event=>{if(event.type==='index-ready')refresh();});return{button,refresh,remove(){off();buttons.delete(button);button.remove();}};}
  return{version:'native-wardrobe-ui/1',open,close,mountSlot,dispose(){disposed=true;close();for(const button of buttons)button.remove();buttons.clear();}};
 }
 root.CQC_NATIVE_WARDROBE_UI={create,createSource,version:'native-wardrobe-ui-factory/2'};
})(globalThis);
