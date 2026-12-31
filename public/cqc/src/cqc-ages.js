/* Autres vies. A dossier can be read before its combat poses are released.
 * Trying a costume passes the actor and costume to Versus, which owns admission. */
(function(root){
  'use strict';
  const $=id=>document.getElementById(id);
  const fields=['search','category','episode'];
  const phone=matchMedia('(max-width:960px)');
  const fold=s=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const catalog=root.CQC_AGES, operations=root.CQC_SELECTION_DOSSIERS;
  const expansion=root.CQC_GENERATION_REFERENCES;
  const references=new Map([...root.CQC_AGE_REFERENCES,...expansion.actors].map(r=>[r.uid,r]));
  const periods=['oc-child','oc-young','oc-adult','oc-elder'];
  const byActor=new Map();
  // A directory entry is still one fighter from one episode. Alternate
  // periods are separate costumes within that entry, including in deep links.
  const rows=[...catalog.rows,...root.CQC_GENERATIONS.rows].map(look=>{
    const ref=references.get(look.uid);
    const dossier=operations.dossier(ref);
    const [age,...subtitle]=look.label.split(' · ');
    const shots=(root.CQC_AGE_SHOTS?.[look.uid]||[])
      .filter(s=>s.id===look.id&&s.source===look.sha256);
    const extras=(root.CQC_AGE_CORE?.[look.uid]?.extra||[])
      .filter(s=>s.id===look.id&&s.source===look.sha256);
    const entry={...ref,look,age,title:subtitle.join(' · '),dossier,shots,extras};
    entry.note=expansion.notes[look.uid+':'+look.id]??catalog.notes[look.uid];
    entry.text=fold([ref.name,ref.ep,dossier.title,dossier.episode,look.label].join(' '));
    if(!byActor.has(look.uid))byActor.set(look.uid,[]);
    byActor.get(look.uid).push(entry);
    return entry;
  }).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  for(const [uid,looks] of byActor) {
    const source=expansion.heightCm[uid];
    if(!source)continue;
    const stature=look=>look.bodyCm||(look.id==='oc-adult'?look.heightCm:source);
    const tallest=Math.max(source,...looks.map(v=>stature(v.look)));
    for(const entry of looks){
      entry.relativeHeight=stature(entry.look)/tallest;
      entry.original={...entry.original,relativeHeight:entry.original.portrait?1:source/tallest};
    }
  }
  const poses={
    idle:'Au repos',pilot:'Hors du cockpit',shoot:'À distance',launch:'Second lancer',walk:'Premier appui',passing:'Premier passage',stride:'Second appui',passingBack:'Second passage',
    windup:'Préparation',attack:'Contact',follow:'Accompagnement',guard:'Garde',crouch:'Accroupi',jump:'En l’air',hit:'Recul',ko:'À terre'
  };
  const tracks={
    idle:[['idle',500]],pilot:[['pilot',500]],
    shoot:[['idle',310],['guard',130],['shoot',280],['guard',190]],
    launch:[['idle',310],['windup',165],['launch',240],['follow',150],['guard',160]],
    walk:[['walk',115],['passing',105],['stride',115],['passingBack',105]],
    attack:[['idle',280],['guard',150],['windup',170],['attack',110],['follow',155],['guard',180]],
    guard:[['idle',250],['guard',340],['crouch',370],['guard',270]],
    jump:[['idle',240],['crouch',140],['jump',330],['crouch',135],['guard',150]],
    hit:[['guard',260],['hit',220],['ko',640],['crouch',260],['idle',350]]
  };
  // A pilot can be examined on foot, while Versus always takes the vehicle.
  function onFoot(key){return key==='pilot'||key.startsWith('pilot-');}
  function poseName(key){return key.startsWith('pilot-')?'À pied · '+poses[key.slice(6)]:poses[key];}
  const cache=new Map();
  // A pair can span eleven atlas pages. Keep only the pages that can be
  // used by this loop, and return to six entries as soon as playback stops.
  let sequence=null,retryPlayback=false;
  function trimImages(){
    if(sequence){
      for(const file of cache.keys())if(!sequence.files.has(file))cache.delete(file);
    }
    const limit=sequence?Math.min(14,sequence.files.size):6;
    while(cache.size>limit)cache.delete(cache.keys().next().value);
  }
  function plan(){
    const other=pair.open?pairOther():null;
    const files=new Set();
    for(const [pose,,tick] of track){
      const cells=pair.open?[pairFrame(current,pose),pairFrame(other,pose)]:[atlasCell(current,pose)];
      for(const c of cells){
        files.add(c.file);
        if(tick==null||!c.shot)continue;
        const {gear,atlas,poses}=c.shot;
        if(gear||atlas)files.add(gear?gear.page.file:atlas.file);
        for(const p of poses)files.add(p.file);
      }
    }
    sequence={files};
    trimImages();
  }
  function bitmap(file){
    if(cache.has(file)){
      const hit=cache.get(file);
      cache.delete(file);cache.set(file,hit);
      return hit;
    }
    const image=new Image();
    image.decoding='async';image.src=new URL('../'+file,location.href).href;
    const pending=image.decode().then(()=>image).catch(error=>{
      if(cache.get(file)===pending)cache.delete(file);
      throw error;
    });
    cache.set(file,pending);
    trimImages();
    return pending;
  }
  let results=rows,current,track=tracks.idle,index=0,timer=0,playing=false,serial=0;
  let compare=false,flip=false,zoom=false;
  const canvas=$('art'),ctx=canvas.getContext('2d');
  function atlasCell(row,key,source=compare){
    if(source){
      const o=row.original,[x,y,w,h]=o.rect;
      return {...o,x,y,w,h,pivot:[.5,1],stature:h};
    }
    const {look}=row;
    if(key==='shoot'||key==='launch'||key.startsWith('arcade')){
      const shot=key.startsWith('arcade')?row.extras[Number(key.slice(6))]:row.shots[key==='shoot'?0:1];
      return {...shot,stature:shot.standingHeight,shot:flight.inspect(shot,order)};
    }
    if(key==='pilot')return {...look.pilot,stature:look.pilot.h};
    if(onFoot(key)){
      const {sheet}=look.pilot;
      return {...sheet.cells[key.slice(6)],file:sheet.file,stature:sheet.standingHeight};
    }
    if(key==='idle')return {...look,stature:look.h};
    const revision=look.revisions?.[key];
    if(revision)return {...revision,stature:revision.standingHeight};
    const sheet=look.sheet;
    return {...sheet.cells[key],file:sheet.file,sha256:sheet.sha256,stature:sheet.standingHeight};
  }
  const flight=root.CQC_AGE_FLIGHT_PREVIEW;
  function envelope(all){
    let left=0,right=0,head=0;
    for(const f of all){
      const extents=flight.margins(f);
      left=Math.max(left,extents.left);
      right=Math.max(right,extents.right);
      head=Math.max(head,extents.head);
    }
    const distance=all.some(c=>c.shot);
    const span=distance?(left+right)/2:Math.max(left,right);
    return {left,right,head,span,offset:distance?(left-right)/2:0};
  }
  function stamp(ctx,c,image,scale,center,y,x,detail,row,part){
    ctx.save();ctx.translate(center,y);ctx.scale(flip?-scale:scale,scale);ctx.translate(-x,0);
    try{
      if(row&&part&&rehearsal.draw(ctx,row.uid,c,image,part))return;
      if(!detail||!flight.illustrate(ctx,c,image,detail)){
        ctx.save();
        if(c.clipPolygon){
          ctx.beginPath();
          c.clipPolygon.forEach(([u,v],i)=>i?ctx.lineTo(u*c.w,v*c.h):ctx.moveTo(u*c.w,v*c.h));
          ctx.closePath();ctx.clip();
        }
        ctx.drawImage(image,c.x,c.y,c.w,c.h,0,0,c.w,c.h);
        ctx.restore();
      }
      if(detail)flight.fly(ctx,c,detail);
    }finally{ctx.restore();}
  }
  function momentLabel(key,step=index){
    const tag=track[step]?.[3];
    return tag||poseName(key);
  }
  function draw(row,key,c,image,detail){
    const ratio=Math.min(2,Math.max(1,devicePixelRatio||1));
    const W=Math.round(canvas.clientWidth*ratio),H=Math.round(canvas.clientHeight*ratio);
    if(W<1||H<1)return;
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    // Fit the whole sequence once. A landing, a hit and a step keep their
    // shared scale, so a change of pose cannot enlarge a crouching body.
    const all=compare?[c]:track.map(([pose])=>atlasCell(row,pose));
    const {span,head,offset}=envelope(all);
    const relative=compare?c.relativeHeight:onFoot(key)?1:row.relativeHeight;
    const size=Math.min(.895*H/head,.451*W/span)*(zoom?1.69:relative||1);
    const scale=size/c.stature;
    const baseline=c.portrait?H/2+c.h*scale/2:H*.953;
    const x=c.previewDatumX??c.pivot[0]*c.w;
    const lift=!compare&&(key==='jump'||key==='pilot-jump')?Math.min(.115*H,Math.max(0,baseline-c.h*scale-H*.02)):0;
    const top=baseline-c.pivot[1]*c.h*scale-lift;
    const y=zoom?Math.max(.018*H,top):top;
    const center=W/2+(flip?-1:1)*size*offset;
    const show=part=>{
      ctx.clearRect(0,0,W,H);
      stamp(ctx,c,image,scale,center,y+lift*(1-(part?.rise??1)),x,detail,row,part);
      canvas.dataset.exposure=String(sub);
    };
    show(sample());
    canvas.dataset.order=compare?'':order;
    canvas.dataset.phase=detail?String(detail.tick):'';
    canvas.dataset.uid=row.uid;canvas.dataset.costume=row.look.id;canvas.dataset.pose=compare?'original':key;
    canvas.setAttribute('aria-label',row.name+' · '+$('view').textContent);
    return show;
  }
  // One decoded pose can have several authored joint exposures. Keep
  // its source and framing until the next drawing, including in a duo.
  const rehearsal=root.CQC_AGE_STUDY;
  let sub=0,slow=1;
  function speed(factor){
    slow=[1,2,4].includes(factor)?factor:1;
    for(const id of ['speed','pair-speed']){
      const button=$(id),next=slow===4?1:slow*2;
      button.textContent=slow===1?'1×':slow===2?'½×':'¼×';
      const title=f=>f===1?'vitesse normale':f===2?'demi-vitesse':'quart de vitesse';
      button.title='Lecture à '+title(slow)+'. Passer à '+title(next)+'.';
      button.setAttribute('aria-label',button.title);
      button.classList.toggle('slower',slow!==1);
    }
  }
  for(const id of ['speed','pair-speed'])$(id).onclick=()=>{
    speed(slow===4?1:slow*2);viewLink();paint();
  };
  // A labelled button changes the drawing. This jog control reaches the
  // timing samples inside that drawing, with the same index on both sides.
  const bars=[$('inspect'),$('pair-inspect')];
  let moments=[],starts=[];
  function prepareMoments(){
    moments=[];starts=[];
    for(const [i,part] of track.entries()){
      starts.push(moments.length);
      const n=part[4]?.length||1;
      for(let j=0;j<n;j++)moments.push([i,j]);
    }
    for(const bar of bars)bar.max=String(moments.length-1);
  }
  function locate(){
    const at=starts[index]+sub;
    const label=momentLabel(track[index][0])+' · image '+(at+1)+' sur '+moments.length;
    for(const bar of bars){
      const hide=compare||moments.length===track.length;
      if(bar.hidden!==hide)bar.hidden=hide;
      if(hide)continue;
      if(bar.valueAsNumber!==at)bar.value=String(at);
      bar.style.setProperty('--elapsed',100*at/(moments.length-1)+'%');
      bar.setAttribute('aria-valuetext',label);
      bar.title=label;
    }
  }
  for(const bar of bars){
    bar.oninput=()=>{
      const point=moments[bar.valueAsNumber];
      if(!point||compare)return;
      playState(false);
      [index,sub]=point;
      paint();
    };
    bar.onchange=()=>viewLink();
  }
  function sample(){
    return !compare&&track[index][4]?.[sub];
  }
  function advance(ticket,render,due){
    if(!playing||compare||ticket!==serial||document.hidden||!sequence)return;
    const [,duration,,,samples]=track[index];
    const now=performance.now();
    const span=((samples?.[sub+1]?.at??duration)-(samples?.[sub]?.at??0))*slow;
    // A cold start can extend the first pose. Every subsequent joint
    // exposure is presented in order even when rendering runs behind.
    const next=Math.max(due+span,now+span*.8);
    timer=setTimeout(()=>{
      if(!playing||ticket!==serial||document.hidden||!sequence)return;
      if(samples?.[sub+1]){
        sub++;locate();
        render(sample());advance(ticket,render,next);
      }else{
        sub=0;index=(index+1)%track.length;paint(next);
      }
    },Math.max(0,next-performance.now()));
  }
  function playState(yes){
    clearTimeout(timer);playing=yes;
    sequence=null;retryPlayback=false;
    if(!yes)trimImages();
    for(const id of ['play','pair-play']){
      $(id).setAttribute('aria-pressed',String(yes));$(id).textContent=yes?'Pause':'Lire';
    }
  }
  async function paint(due=0){
    if(!current||document.hidden)return;
    clearTimeout(timer);
    const row=current,request=++serial,[key,,tick]=track[index];
    locate();
    const c=atlasCell(row,key);
    const view=compare?(c.portrait?'Portrait d’origine':'Tenue d’origine'):momentLabel(key);
    $('view').textContent=tick!=null&&c.shot?view+' · '+c.shot.label:view;
    $('retry').hidden=true;$('feedback').textContent='';
    for(const [i,button] of [...$('frames').children].entries())button.setAttribute('aria-current',i===index?'step':'false');
    if(canvas.dataset.uid!==row.uid||canvas.dataset.costume!==row.look.id||compare!==(canvas.dataset.pose==='original')){
      ctx.clearRect(0,0,canvas.width,canvas.height);delete canvas.dataset.uid;
    }
    const feedback=pair.open?$('pair-error'):$('feedback');
    $('pair-retry').hidden=true;$('pair-error').textContent='';
    if(pair.open){
      pairMotion.value=$('motion').value;
      $('pair-prev').disabled=$('pair-next').disabled=track.length<2;
    }
    let buffering=false;
    const pending=setTimeout(()=>{
      if(request===serial)feedback.textContent=buffering?'Préparation du geste…':'Ouverture du dessin…';
    },250);
    try{
      if(playing&&!compare&&!document.hidden&&!sequence)plan();
      let render;
      if(pair.open)render=await drawPair(row,key,request);
      else{
        const [image,detail]=await Promise.all([bitmap(c.file),flight.prepare(c,tick,bitmap)]);
        if(request!==serial)return;
        render=draw(row,key,c,image,detail);
      }
      if(request!==serial)return;
      feedback.textContent='';
      if(render&&playing&&!compare&&!document.hidden&&sequence){
        // Show the first pose immediately and decode the rest before
        // advancing. A late response cannot restart a paused or replaced loop.
        buffering=true;
        const start=performance.now();
        if(!sequence.ready)sequence.ready=Promise.all([...sequence.files].map(bitmap));
        await sequence.ready;
        if(request!==serial||!sequence||document.hidden)return;
        buffering=false;feedback.textContent='';
        advance(request,render,Number.isFinite(due)&&due||start);
      }
    }catch{
      if(request!==serial)return;
      playState(false);
      if(buffering){
        retryPlayback=true;
        feedback.textContent='Geste incomplet. La lecture est en pause.';
        $(pair.open?'pair-retry':'retry').hidden=false;
        return;
      }
      ctx.clearRect(0,0,canvas.width,canvas.height);
      delete canvas.dataset.uid;delete canvas.dataset.pose;
      feedback.textContent='Dessin indisponible.';
      if(pair.open){
        pairCtx.clearRect(0,0,pairArt.width,pairArt.height);delete pairArt.dataset.pose;
        $('pair-retry').hidden=false;
      }else $('retry').hidden=false;
    }finally{clearTimeout(pending);}
  }
  function retry(){
    if(retryPlayback&&!compare&&track.length>1)playState(true);
    paint();
  }
  function viewLink(){
    const view=new URL(location.href);
    view.searchParams.set('uid',current.uid);
    view.searchParams.set('tenue',current.look.id);
    if(compare)view.searchParams.set('origine','1');
    else view.searchParams.delete('origine');
    const name=$('motion').value;
    if(name&&name!=='idle')view.searchParams.set('geste',name);
    else view.searchParams.delete('geste');
    if(!compare&&order)view.searchParams.set('ordre',order);
    else view.searchParams.delete('ordre');
    if(index>0&&!playing&&name!=='idle')view.searchParams.set('pose',String(index+1));
    else view.searchParams.delete('pose');
    if(!playing&&!compare&&name==='technique'&&track[index]?.[5]==='active')view.searchParams.set('phase','active');
    else view.searchParams.delete('phase');
    if(sub&&!playing&&!compare)view.searchParams.set('instant',String(sub+1));
    else view.searchParams.delete('instant');
    if(slow!==1)view.searchParams.set('ralenti',String(slow));
    else view.searchParams.delete('ralenti');
    if(pair.open)view.searchParams.set('duo',partner.value);
    else view.searchParams.delete('duo');
    if(view.href===location.href)return;
    try{history.replaceState(null,'',view);}catch{}
  }
  // Existing ages belong to their own roster entry. Offer a direct visit
  // to that entry without ever admitting its sprite as the current outfit.
  const sourceAge=uid=>expansion.known[uid]?.age||'';
  const originalAges={'source-child':'Enfance','source-elder':'Âge avancé'};
  const selectedSource=()=>originalAges[$('category').value]||'';
  function shortcut(row){
    const choices=expansion.known[row.uid]?.ids||[];
    const known=choices.filter(uid=>sourceAge(uid)&&byActor.has(uid));
    // When several releases show the same age, favour the principal
    // presentation over a portable reprise. All remain in the selector.
    const ref=known.find(uid=>['core__old_snake','core__liquid_ocelot',
      'completion__big_boss_epilogue','npc53__zero_2014_mgs4'].includes(uid))||known[0];
    const button=$('canonical');
    button.hidden=!!sourceAge(row.uid)||!ref;
    button.dataset.uid=button.hidden?'':ref;
    if(button.hidden)return;
    const target=byActor.get(ref)[0];
    const label=sourceAge(ref)+' · '+target.name;
    $('canonical-title').textContent=label;
    button.title='Ouvrir la fiche d’origine · '+label+' · '+target.dossier.short;
    button.setAttribute('aria-label',button.title);
  }
  $('canonical').onclick=()=>{
    if($('canonical').hidden)return;
    $('related').value=$('canonical').dataset.uid;
    $('related').dispatchEvent(new Event('change'));
  };
  function showIncarnations(row){
    shortcut(row);
    const select=$('related');
    const others=(expansion.known?.[row.uid]?.ids||[]).filter(uid=>byActor.has(uid));
    select.hidden=!others.length;
    const hint=new Option('Autres incarnations','');
    hint.disabled=true;
    select.replaceChildren(hint,...others.map(uid=>{
      const actor=byActor.get(uid)[0];
      const stage=expansion.known[uid].age;
      return new Option([stage,actor.name,actor.dossier.short].filter(Boolean).join(' · '),uid);
    }));
    select.value='';
  }
  $('related').onchange=()=>{
    const uid=$('related').value;
    if(!expansion.known?.[current.uid]?.ids.includes(uid))return;
    const other=byActor.get(uid)?.[0];
    if(!other)return;
    // Visit the other fighter's original drawing, without equipping it here.
    if($('episode').value!==other.dossier.id)$('episode').value='';
    $('category').value='';
    const words=terms();
    const next=byActor.get(uid).find(r=>words.every(w=>r.text.includes(w)));
    if(!next)$('search').value='';
    current=next||other;
    search(true);
    $('compare').focus({preventScroll:true});
  };
  function setCompare(on){
    compare=on;playState(false);
    const age=expansion.known?.[current.uid]?.age;
    $('kind').textContent=on?['Fiche d’origine',age].filter(Boolean).join(' · '):'Création CQC · '+current.age;
    $('costume').textContent=on?current.ep:current.title;
    $('note').textContent=on?'Cette incarnation a sa propre fiche de combat.':current.note;
    $('ages').hidden=!on&&$('ages').children.length<2;
    for(const b of $('ages').children)b.setAttribute('aria-pressed',String(!on&&b.dataset.costume===current.look.id));
    $('side-by-side').hidden=on;
    $('compare').textContent=on?'Voir la création':age||'Voir l’original';
    const comparison=!on&&age?'Voir l’original · '+age:$('compare').textContent;
    $('compare').title=comparison;
    $('compare').setAttribute('aria-label',comparison);
    $('compare').setAttribute('aria-pressed',String(on));
    $('studio').hidden=on||!current.look.sheet;
    $('trial').hidden=on||!current.look.sheet;
    $('dojo').hidden=$('trial').hidden||!current.uid.startsWith('core__');
    trialHint();
    viewLink();
  }
  // Versus and the Dojo can use the same drawing with different inputs.
  // Read only player 1's bindings. An absent profile uses the game defaults.
  function keyLabels(){
    function settings(key){
      try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
    }
    const duel=settings('cqc-v048-bindings'),controls=settings('cqc-versus.profile.v1')?.controls;
    const vs=duel?.p1&&duel.p2?duel.p1:null;
    const core=controls?.schema===1&&controls.players?.length===2?controls.players[0]:null;
    const fr={KeyA:'Q',KeyQ:'A',KeyW:'Z',KeyZ:'W',KeyM:',',Semicolon:'M',Comma:';',Period:':',Slash:'!'};
    const names={Space:'Espace',ArrowUp:'↑',ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓',ShiftLeft:'Maj gauche',ShiftRight:'Maj droite'};
    function key(code,normal,french=false){
      if(typeof code!=='string'||!/^[a-zA-Z0-9]{1,14}$/.test(code))return normal;
      return (french&&Object.hasOwn(fr,code)&&fr[code])||(Object.hasOwn(names,code)&&names[code])||
        code.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Pavé ');
    }
    const special=key(vs?.special,'I'),azerty=controls?.layout==='azerty';
    const light=key(vs?.light,'J');
    return {light,low:'Bas + '+light,heavy:key(vs?.heavy,'K'),throw:key(vs?.throw,'U'),utility:key(vs?.utility,'L'),
      special,specialDown:'Bas + '+special,specialForward:'Avant + '+special,specialBack:'Arrière + '+special,
      super:key(vs?.super,'O'),D:key(core?.d,'I',azerty),Super:key(core?.super,'O',azerty)};
  }
  const keys=keyLabels();
  let order='';
  function recordFor(row,name){
    if(name==='shoot'||name==='launch')return row.shots[name==='shoot'?0:1];
    if(name.startsWith('arcade'))return row.extras[Number(name.slice(6))];
  }
  function orderName(o){
    if(o.slot)return 'Versus · '+keys[o.slot]+' · '+o.title;
    const card={pistol:'SOCOM',precision:'PSG-1',tranq:'MK22',burst:'Rafale',grenade:'Grenade',
      shotgun:'Dispersion',carbine2:'Carabine double',shuriken2:'Shurikens'}[o.cmd.card];
    if(card)return 'Dojo · '+card+' · ↓ + '+keys.D+' puis '+keys.D;
    const binding=o.input?.replace(/\b(Super|D)\b/g,key=>keys[key])||'';
    return binding.startsWith('Mission')?binding:'Dojo · '+binding;
  }
  function showOrders(name,wanted){
    const s=recordFor(current,name),choices=name==='technique'?rehearsal.choices(current.uid):s?flight.orders(s):[];
    order=choices.find(o=>o.code===wanted)?.code||choices[0]?.code||'';
    for(const select of [$('order'),$('pair-order')]){
      select.replaceChildren(...choices.map(o=>new Option(orderName(o),o.code)));
      select.hidden=choices.length<2;
      select.value=order;
      select.title=select.selectedOptions[0]?.textContent||'';
    }
  }
  function changeOrder(wanted){
    const name=$('motion').value;
    if(name!=='technique'&&!recordFor(current,name))return;
    const at=index,active=playing;
    playState(false);
    chooseTrack(name,wanted);
    index=name==='technique'?0:at;
    if(active)playState(true);
    viewLink();paint();
  }
  $('order').onchange=event=>changeOrder(event.target.value);
  $('pair-order').onchange=event=>changeOrder(event.target.value);
  function trialHint(){
    const name=$('motion').value;
    const special=name.startsWith('arcade')&&current.extras[Number(name.slice(6))];
    const shot=(name==='shoot'||name==='launch')&&current.shots[name==='shoot'?0:1];
    const core=(root.CQC_AGE_CORE?.[current.uid]?.commands||[]).filter(m=>shot&&m.from&&shot.slots[m.from]===m.tag);
    const alts=[...new Set(core.map(m=>m.input).filter(Boolean))];
    const input=special?.input||alts.join(alts.some(x=>x.includes('puis'))?' / ':' ou ');
    const dojo=input&&!input.startsWith('Mission');
    const hints=[];
    if(name==='technique'){
      const choice=rehearsal.choices(current.uid).find(o=>o.code===order);
      if(choice)hints.push('Versus · '+keys[choice.slot]+' · '+choice.title);
    }
    if(shot)hints.push('Versus · '+Object.keys(shot.slots).map(k=>keys[k]).join(' ou '));
    if(input){
      const legends=['D','Super'].filter(action=>input.split(' ').includes(action)).map(action=>action+'\u00a0sur\u00a0'+keys[action]);
      hints.push((dojo?'Dojo · ':'')+input+(legends.length?' ('+legends.join(', ')+')':''));
    }
    $('dojo').parentElement.classList.toggle('arcade',!!special&&!!dojo);
    $('state').textContent=compare?'Choisis une création pour découvrir ses gestes et l’essayer en duel.':
      hints.length?hints.join('\n')+'\nEssai sur J1 sans sauvegarde.':
      current.look.sheet?'Essai sur J1. Ta tenue enregistrée reste intacte.':'Dessin disponible. Les mouvements de cette tenue sont en préparation.';
  }
  function chooseTrack(name,wanted){
    const choice=[...$('motion').options].find(o=>o.value===name&&!o.disabled);
    if(!choice)name='idle';
    showOrders(name,wanted);
    track=name.startsWith('pilot-') ? tracks[name.slice(6)].map(([key,ms])=>[key==='idle'?'pilot':'pilot-'+key,ms]) : tracks[name];
    if(name==='shoot'||name==='launch'||name.startsWith('arcade')){
      const s=atlasCell(current,name,false).shot;
      const drop=s.anchored;
      track=[...track.slice(0,2),[name,174],
        [name,65,0,drop?'Pose au sol':'Départ'],
        [name,76,2,drop?'Lâcher':'En vol'],
        [name,85,5,'Accompagnement'],
        [name,92,8,'Reprise'],...track.slice(3)];
    }
    track=rehearsal.study(current.uid,name,track,order,flight.settings().reducedMotion);
    $('motion').value=name;index=0;sub=0;prepareMoments();
    $('speed').hidden=track.length<2;
    $('pair-speed').hidden=track.length<2;
    $('frames').replaceChildren(...track.map(([key],i)=>{
      const b=document.createElement('button');b.type='button';
      b.title=momentLabel(key,i);b.setAttribute('aria-label','Pose '+(i+1)+' · '+b.title);
      b.addEventListener('click',()=>{playState(false);sub=0;index=i;viewLink();paint();});
      return b;
    }));
    $('frames').hidden=track.length<2;
    trialHint();
  }
  function zoomState(value){
    zoom=value;$('zoom').setAttribute('aria-pressed',String(zoom));
    $('zoom').title=zoom?'Revoir en entier':'Agrandir le dessin';
    $('zoom').setAttribute('aria-label',$('zoom').title);
  }
  function directory(open,focus){
    if(!open&&!results.length&&phone.matches){for(const id of fields)$(id).value='';search();}
    $('directory').dataset.open=String(open);
    $('directory-toggle').setAttribute('aria-expanded',String(open));
    if(open){
      revealSelected();if(focus)$('search').focus();
    }else if(focus&&phone.matches)$('directory-toggle').focus();
  }
  function revealSelected(){
    const list=$('list'),selected=list.querySelector('[aria-current=true]');
    if(!selected)return;
    const rect=selected.getBoundingClientRect(),box=list.getBoundingClientRect();
    if(rect.top<box.top||rect.bottom>box.bottom)list.scrollTop+=rect.top-box.top-Math.floor((box.height-rect.height)/2/rect.height)*rect.height;
  }
  function pick(row,original=false,moment){
    if(!row)return;
    current=row;
    const pilot=$('motion').querySelector('[value=pilot]');
    pilot.disabled=pilot.hidden=!row.look.pilot;
    const foot=$('motion').querySelector('optgroup');
    foot.hidden=foot.disabled=!row.look.pilot?.sheet;
    for(const option of foot.children)option.disabled=foot.disabled;
    for(const [i,name] of ['shoot','launch'].entries()){
      const option=$('motion').querySelector('[value='+name+']');
      const shot=row.shots[i];
      option.hidden=option.disabled=!shot;
      if(shot){
        const name=shot.label,duplicate=row.shots.some(s=>s!==shot&&s.label===name);
        poses[option.value]=name;
        option.textContent=name+(duplicate?' · '+keys[Object.keys(shot.slots)[0]]:'');
      }
    }
    const arcade=$('arcade');
    arcade.replaceChildren();
    arcade.hidden=arcade.disabled=!row.extras.length;
    for(const [i,item] of row.extras.entries()){
      const key='arcade'+i;
      poses[key]=item.label;
      tracks[key]=[['idle',310],['windup',155],[key,250],['follow',170],['guard',180]];
      arcade.append(new Option(item.label,key));
    }
    changePeriod(row);showIncarnations(row);
    zoomState(!!moment?.zoom);
    chooseTrack(moment?.name||'idle',moment?.order);
    if(moment?.name===$('motion').value&&Number.isInteger(moment.step)&&moment.step>=0&&moment.step<track.length)
      index=moment.step;
    if(moment?.phase==='active'&&moment.name==='technique'&&moment.order===order){
      const contact=track.findIndex(part=>part[5]==='active');
      if(contact>=0)index=contact;
    }
    if(Number.isInteger(moment?.sub)&&moment.sub>=0&&track[index][4]?.[moment.sub]&&moment?.name===$('motion').value)sub=moment.sub;
    setCompare(original);
    if(moment?.playing&&!compare&&track.length>1)playState(true);
    for(const b of $('list').children){
      const on=b.dataset.uid===row.uid;
      if(b.getAttribute('aria-current')!==String(on)){
        b.setAttribute('aria-current',String(on));b.tabIndex=on?0:-1;
      }
    }
    $('mission').textContent=row.dossier.title;
    $('name').textContent=row.name;
    const url=new URL('unified-versus-v055.html',location.href);
    url.searchParams.set('essai',row.uid);
    url.searchParams.set('tenue',row.look.id);
    if(row.uid==='oc__parallaxe')url.searchParams.set('original','parallaxe');
    $('trial').href=url.href;
    const dojo=new URL('core-v032.html',location.href);
    dojo.searchParams.set('mode','training');
    dojo.searchParams.set('essai',row.uid);
    dojo.searchParams.set('tenue',row.look.id);
    $('dojo').href=dojo.href;
    revealSelected();paint();
  }
  function move(amount,focus=false){
    if(results.length<2)return;
    const n=(results.indexOf(current)+amount+results.length)%results.length;
    pick(results[n],!!selectedSource());if(focus)$('list').children[n].focus({preventScroll:true});
  }
  // Keep the moment of the movement across age changes. Sheet order alone is
  // ambiguous, e.g. a paired card can share the other gesture in one costume.
  function sameMoment(choice){
    const was=$('motion').value;
    let name=was;
    if(recordFor(current,was)){
      // Match the exact input across ages, even if a different drawing
      // is used for it on the other side. An absent input stays at rest.
      const names=['shoot','launch',...choice.extras.map((_,i)=>'arcade'+i)];
      name=names.find(key=>{
        const shot=recordFor(choice,key);
        return shot&&flight.orders(shot).some(o=>o.code===order);
      });
    }
    if(!name)return;
    const step=name===was||index<=6?index:1;
    return {name,step,sub,playing,zoom,order};
  }
  function changePeriod(row){
    const choices=byActor.get(row.uid).slice().sort((a,b)=>periods.indexOf(a.look.id)-periods.indexOf(b.look.id));
    const box=$('ages');
    box.replaceChildren(...choices.map(choice=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=choice.age;b.title=choice.title;
      b.dataset.costume=choice.look.id;
      b.setAttribute('aria-pressed',String(choice===row));
      b.addEventListener('click',()=>{
        if(row===choice&&!compare)return;
        const moment=sameMoment(choice);
        if(!$('category').value&&!terms().length){
          results[results.indexOf(current)]=choice;
          pick(choice,false,moment);
          box.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
          return;
        }
        // Switching periods is explicit. Keep the operation and remove
        // only filters that would hide the new costume.
        if($('category').value)$('category').value=choice.look.id;
        if(!terms().every(w=>choice.text.includes(w)))$('search').value='';
        current=choice;
        search(false,moment);
        box.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      });
      return b;
    }));
  }
  // Pair only costumes of this exact fighter. An original portrait is a
  // separate reference, never a body to which we can assign a height.
  const pair=$('pair'),partner=$('partner'),pairArt=$('pair-art'),pairMotion=$('pair-motion');
  const pairCtx=pairArt.getContext('2d');
  const pairOther=()=>byActor.get(current.uid).find(row=>row.look.id===partner.value);
  function pairFrame(row,key){
    if(!row)return atlasCell(current,key,true);
    if(onFoot(key)&&!row.look.pilot)return atlasCell(row,'idle');
    if(key==='shoot'||key==='launch'||key.startsWith('arcade')){
      const target=row===current?key:sameMoment(row)?.name;
      return atlasCell(row,target||'idle');
    }
    return atlasCell(row,key);
  }
  function fitPair(other){
    return [current,other].map(row=>{
      const cells=track.map(([pose])=>pairFrame(row,pose));
      const c=cells[index],foot=!!row?.look.pilot&&onFoot(track[index][0]);
      const relative=!row?c.relativeHeight:foot?row.look.heightCm/expansion.heightCm[row.uid]*row.relativeHeight:row.relativeHeight;
      // Use full width including asymmetrical silhouettes and extended arms.
      const dims=envelope(cells),r=relative||1,{left,right}=dims;
      return {c,r,width:(left+right)*r,head:dims.head*r,offset:(left-right)*r/2};
    });
  }
  async function drawPair(row,key,ticket){
    const other=pairOther(),both=fitPair(other);
    const tick=track[index][2];
    const images=await Promise.all(both.map(({c})=>Promise.all([bitmap(c.file),flight.prepare(c,tick,bitmap)])));
    if(ticket!==serial||!pair.open)return;
    const density=Math.min(2,Math.max(1,devicePixelRatio||1));
    const W=Math.round(pairArt.clientWidth*density),H=Math.round(pairArt.clientHeight*density);
    if(W<1||H<1)return;
    if(pairArt.width!==W||pairArt.height!==H){pairArt.width=W;pairArt.height=H;}
    pairCtx.imageSmoothingEnabled=true;pairCtx.imageSmoothingQuality='high';
    const fit=({head,width})=>Math.min(.86*H/head,.46*W/width);
    const actors=both.filter(a=>!a.c.portrait);
    const scale=Math.min(...actors.map(fit));
    const floor=Math.min(H*.93,H*.5+scale*Math.max(...actors.map(a=>a.head))*.5);
    pairArt.parentElement.style.setProperty('--floor',100*floor/H+'%');
    const painters=[];
    for(const [side,entry] of both.entries()){
      const {c,r,offset}=entry;
      const size=c.portrait?fit(entry):scale;
      const factor=size*r/c.stature;
      const base=c.portrait?(H+c.h*factor)/2:floor;
      const jumping=(!side||other)&&(key==='jump'||key==='pilot-jump'&&(!side||other.look.pilot));
      const rise=jumping?Math.min(.115*H,Math.max(0,base-c.h*factor-H*.02)):0;
      const x=c.previewDatumX??c.pivot[0]*c.w;
      const mid=W*(side ? .75 : .25)+offset*size*(flip?-1:1);
      const actor=side?other:row;
      painters.push(part=>stamp(pairCtx,c,images[side][0],factor,mid,
        base-c.pivot[1]*c.h*factor-rise*(part?.rise??1),x,images[side][1],actor,part));
    }
    const render=part=>{
      pairCtx.clearRect(0,0,W,H);
      for(const display of painters)display(part);
      pairArt.dataset.exposure=String(sub);
    };
    render(sample());
    const original=other?null:both[1].c;
    const idleRight=other&&(onFoot(key)&&!other.look.pilot||
      (key==='shoot'||key==='launch'||key.startsWith('arcade'))&&!sameMoment(other));
    const displayed=other&&!idleRight&&both[1].c.shot?both[1].c.label:null;
    $('pair-view').textContent=momentLabel(key)+(tick==null&&displayed&&displayed!==poseName(key)?' / '+displayed:'');
    const names=[...new Set(both.map(side=>side.c.shot?.label).filter(Boolean))].join(' / ');
    $('pair-note').textContent=original?.portrait?'Portrait d’origine hors échelle.':
      original?'Original au repos.':idleRight?'Cette tenue reste au repos pour ce geste.':
      tick!=null?names+' · Trajet abrégé.':'Même échelle, même ligne de sol.';
    pairArt.dataset.order=order;
    pairArt.dataset.phase=tick==null?'':String(tick);
    pairArt.dataset.uid=row.uid;pairArt.dataset.first=row.look.id;
    pairArt.dataset.second=partner.value;pairArt.dataset.pose=key;
    pairArt.setAttribute('aria-label',[row.name,row.age,other?.age||'Original',$('pair-view').textContent].join(' · '));
    return render;
  }
  function preparePair(){
    sequence=null;
    const other=pairOther();
    $('pair-second').textContent=other?.title||current.ep;
    pairCtx.clearRect(0,0,pairArt.width,pairArt.height);
    delete pairArt.dataset.second;
    viewLink();paint();
  }
  function openPair(wanted){
    if(compare||pair.open||!current)return;
    const rest=byActor.get(current.uid).filter(r=>r!==current)
      .sort((a,b)=>periods.indexOf(a.look.id)-periods.indexOf(b.look.id));
    const original=new Option(current.original.portrait?'Portrait original':'Tenue d’origine','original');
    partner.replaceChildren(...rest.map(r=>new Option(r.age,r.look.id)),original);
    if(wanted==='original'||rest.some(r=>r.look.id===wanted))partner.value=wanted;
    else if(rest.length)partner.value=(current.look.id==='oc-elder'?rest[0]:rest.at(-1)).look.id;
    partner.disabled=!rest.length;
    $('pair-mission').textContent=current.dossier.title;
    $('pair-title').textContent=current.name;
    $('pair-age').textContent=current.age;
    $('pair-first').textContent=current.title;
    pairMotion.replaceChildren(...[...$('motion').options].filter(o=>!o.disabled&&!o.hidden).map(o=>o.cloneNode(true)));
    pairMotion.value=$('motion').value;
    pair.showModal();
    preparePair();
  }
  function stepPair(delta){
    if(track.length<2)return;
    playState(false);sub=0;index=(index+delta+track.length)%track.length;
    viewLink();paint();
  }
  $('side-by-side').onclick=()=>openPair();
  $('pair-retry').onclick=retry;
  $('leave-pair').onclick=()=>pair.close();
  partner.onchange=preparePair;
  pairMotion.onchange=()=>{
    $('motion').value=pairMotion.value;
    $('motion').dispatchEvent(new Event('change'));
  };
  $('pair-prev').onclick=()=>stepPair(-1);
  $('pair-next').onclick=()=>stepPair(1);
  $('pair-play').onclick=()=>$('play').click();
  pair.addEventListener('close',()=>{
    playState(false);viewLink();paint();
  });
  new ResizeObserver(()=>{if(pair.open)paint();}).observe(pairArt.parentElement);
  function terms(){
    return fold($('search').value).split(' ').filter(Boolean);
  }
  function search(original=false,moment){
    const words=terms();
    const category=$('category').value,mission=$('episode').value;
    const found=new Map(),source=selectedSource();
    for(const row of rows){
      if(mission&&row.dossier.id!==mission)continue;
      if(source?sourceAge(row.uid)!==source:category&&row.look.id!==category)continue;
      const label=source?fold([row.name,row.ep,row.dossier.title,row.dossier.episode,source].join(' ')):row.text;
      if(!words.every(w=>label.includes(w)))continue;
      if(!found.has(row.uid)||current===row)found.set(row.uid,row);
    }
    results=[...found.values()];
    $('list').replaceChildren(...results.map((row,i)=>{
      const button=document.createElement('button'),name=document.createElement('b'),brief=document.createElement('small');
      name.textContent=row.name;
      const ages=byActor.get(row.uid).slice().sort((a,b)=>periods.indexOf(a.look.id)-periods.indexOf(b.look.id)).map(c=>c.age);
      const originalAge=sourceAge(row.uid);
      if(originalAge==='Enfance')ages.unshift(originalAge+' d’origine');
      if(originalAge==='Âge avancé')ages.push(originalAge+' d’origine');
      brief.textContent=row.dossier.short+' · '+(source?'Original · '+source:category||words.length?row.age:ages.join(' / '));
      button.type='button';button.dataset.uid=row.uid;button.append(name,brief);
      button.addEventListener('click',()=>{pick(results[i],!!source);directory(false,true);});
      return button;
    }));
    $('prev').disabled=$('next').disabled=results.length<2;
    $('found').textContent=results.length>1?results.length+' personnages':results.length?'Un personnage':'Aucun personnage';
    $('empty').hidden=!!results.length;
    if(results.length){
      pick(results.includes(current)?current:results[0],original===true||!!source,moment);
    }else{
      playState(false);$('file').hidden=!phone.matches;
    }
    if(results.length)$('file').hidden=false;
    if(!results.length){
      if(phone.matches)directory(true,false);
    }
  }
  for(const entry of operations.dossiers){
    if(!rows.some(r=>r.dossier.id===entry.id))continue;
    $('episode').add(new Option(entry.short,entry.id));
  }
  for(const id of fields)$(id).addEventListener(id==='search'?'input':'change',search);
  $('reset').onclick=()=>{for(const id of fields)$(id).value='';search();$('search').focus();};
  $('list').addEventListener('keydown',event=>{
    if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
    event.preventDefault();
    const relative=event.key==='Home'?-results.indexOf(current):event.key==='End'?results.length-1-results.indexOf(current):event.key==='ArrowDown'?1:-1;
    move(relative,true);
  });
  $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
  $('retry').onclick=retry;
  $('compare').onclick=()=>{
    if(compare&&selectedSource()){
      $('category').value=current.look.id;
      if(!terms().every(w=>current.text.includes(w)))$('search').value='';
      search();return;
    }
    setCompare(!compare);paint();
  };
  $('face').onclick=()=>{flip=!flip;$('face').setAttribute('aria-pressed',String(flip));paint();};
  $('zoom').onclick=()=>{zoomState(!zoom);paint();};
  $('motion').onchange=()=>{
    chooseTrack($('motion').value);
    playState(track.length>1&&!flight.settings().reducedMotion);viewLink();paint();
  };
  $('play').onclick=()=>{
    if(track.length===1)chooseTrack($('motion').value==='pilot'?'pilot-walk':'walk');
    playState(!playing);viewLink();paint();
  };
  $('directory-toggle').onclick=()=>directory($('directory').dataset.open!=='true',true);
  $('command').onclick=event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||root.parent===root||location.origin==='null')return;
    event.preventDefault();root.parent.postMessage({type:'cqc-admin-close'},location.origin);
  };
  document.addEventListener('keydown',event=>{
    if(pair.open){
      if(!event.target.matches('select,input')&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&
        (event.key==='ArrowRight'||event.key==='ArrowLeft')){
        event.preventDefault();stepPair(event.key==='ArrowRight'?1:-1);
      }
      return;
    }
    if(event.key==='Escape'&&$('directory').dataset.open==='true'){event.preventDefault();directory(false,true);return;}
    if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||event.target.matches('input,select'))return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
      event.preventDefault();move(event.key==='ArrowRight'?1:-1,$('list').contains(event.target));
    }else if(event.key==='Escape'&&compare)$('compare').click();
  });
  document.addEventListener('visibilitychange',()=>{
    clearTimeout(timer);
    if(document.hidden){serial++;sequence=null;trimImages();}
    else paint();
  });
  phone.addEventListener('change',()=>{directory(false,false);$('file').hidden=!phone.matches&&!results.length;revealSelected();});
  new ResizeObserver(()=>paint()).observe(canvas.parentElement);
  const params=new URLSearchParams(location.search);
  speed(Number(params.get('ralenti')));
  const versions=byActor.get(params.get('uid'))||[];
  current=versions.find(r=>r.look.id===params.get('tenue'))||versions[0]||
    rows.find(r=>r.uid==='roster50__sunny_mgs4')||rows[0];
  const moment=versions.includes(current)&&current.look.id===params.get('tenue')?
    {name:params.get('geste'),order:params.get('ordre'),phase:params.get('phase'),sub:Number(params.get('instant'))-1,step:Number(params.get('pose'))-1}:null;
  search(versions.length>0&&params.get('origine')==='1',moment);
  const partnerId=params.get('duo');
  if(moment&&(partnerId==='original'||versions.some(r=>r!==current&&r.look.id===partnerId)))openPair(partnerId);
})(globalThis);
