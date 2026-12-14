/* The normal canvases remain the source of truth. Temporary layers have a
 * separate lifetime per side, never change the selection, and own no images. */
(function(root){
  'use strict';
  const sides=new Map();
  const player=canvas=>canvas.id==='p1Portrait'?1:canvas.id==='p2Portrait'?2:0;
  const identity=f=>f.uid+'|'+(f.costume||'original');
  let screen,options;

  function enabled(){
    return screen&&!screen.classList.contains('hidden')&&!document.hidden&&options.motion()&&typeof screen.animate==='function';
  }
  function remove(s,node){
    if(!node)return;
    for(const animation of node.getAnimations())animation.cancel();
    node.remove();s.nodes.delete(node);
  }
  function stop(s){
    if(!s)return;
    s.pending=false;
    s.mobileFx?.cancel();s.mobileFx=null;
    for(const timer of s.timers)clearTimeout(timer);
    s.timers.clear();
    for(const node of s.nodes)remove(s,node);
    s.previous=null;
  }
  function later(s,delay,run){
    const timer=setTimeout(()=>{
      s.timers.delete(timer);
      if(sides.get(s.side)!==s)return;
      if(!enabled()){stop(s);return}
      run();
    },delay);
    s.timers.add(timer);
  }
  function layer(s,host,node){
    node.setAttribute('aria-hidden','true');
    node.dataset.player=String(s.side);
    host.append(node);s.nodes.add(node);
    return node;
  }
  function surface(s,kind){
    const node=s.canvas.cloneNode(false);
    node.removeAttribute('id');node.removeAttribute('role');node.removeAttribute('aria-label');
    node.className='cqc-transition '+kind;
    return layer(s,s.canvas.parentElement,node);
  }
  function cue(s,host,kind){
    if(!host?.offsetWidth)return;
    const node=document.createElement('span');
    node.className='cqc-selection-cue';node.dataset.kind=kind;
    layer(s,host,node);
    const release=kind==='release',time=release?300:650;
    const uid=release?s.leaving:s.uid;
    const color=root.CQC_MOTIFS?.ink[root.CQC_GESTES?.[uid]?.[1]];
    if(color)node.style.setProperty('--ink',color);
    const slice=s.side===1?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
    node.animate(release?[{opacity:.85,clipPath:'inset(0)'},{opacity:0,clipPath:slice}]:
      [{opacity:0},{opacity:.9,offset:.18},{opacity:.72,offset:.55},{opacity:0}],
      {duration:time,easing:'ease-out',fill:'both'});
    later(s,time,()=>remove(s,node));
  }
  function thumbnail(uid){
    return [...screen.querySelectorAll('#roster .fighter-card')].find(card=>card.dataset.uid===uid)?.querySelector('.fighter-portrait-pass10');
  }
  function before(canvas,f){
    const side=player(canvas);
    if(!side||!screen)return;
    const old=sides.get(side),key=identity(f),zoom=canvas.dataset.zoom;
    if(old?.key===key){
      if(old.zoom!==zoom){stop(old);old.zoom=zoom}
      return;
    }
    // A second choice can supersede a pending one before its first frame.
    const carry=old?.pending&&old.zoom===zoom&&enabled()&&canvas.offsetWidth?old.previous:null;
    if(carry)old.nodes.delete(carry);
    stop(old);
    const s={canvas,key,uid:f.uid,fighter:{...f},side,zoom,nodes:new Set(),timers:new Set(),pending:false};
    sides.set(side,s);
    if(!old||!enabled())return;
    s.leaving=old.uid;
    s.kind=old.uid===f.uid?'costume':'select';
    if(s.kind==='select')cue(s,thumbnail(old.uid),'release');
    cue(s,thumbnail(s.uid),s.kind);
    // The mobile layout replaces both large portraits with the loadout strip.
    const mobile=document.getElementById('mobile-costume-p'+side+'-pass17')?.closest('.cqc-wardrobe-slot-pass19');
    if(mobile?.offsetWidth){
      const score=root.CQC_RITUELS_MATCH?.beats(f,'selection');
      const ink=root.CQC_MOTIFS?.ink[root.CQC_GESTES?.[f.uid]?.[1]]||'#efcf82';
      const flashes=(score||[]).map(({start,code})=>({
        boxShadow:'inset 0 -'+({i:1,g:4,c:2,u:5,w:3}[code]||2)+'px '+ink,
        offset:start/root.CQC_RITUELS_MATCH.durations.selection
      }));
      if(flashes.length)s.mobileFx=mobile.animate([...flashes,{boxShadow:'inset 0 -2px transparent'}],{duration:460});
    }
    if(!canvas.offsetWidth)return;
    s.pending=true;
    // Keep the outgoing pixels in place while the new native sheet decodes.
    // No scaling, recolouring, or procedural replacement for a missing pose.
    if(carry){
      s.previous=carry;s.nodes.add(carry);
    }else if(['ready','legacy'].includes(canvas.dataset.artState)){
      s.previous=surface(s,'cqc-depart');
      s.previous.getContext('2d').drawImage(canvas,0,0);
      play(s,old.fighter,'retrait');
    }
    if(s.previous)later(s,1300,()=>{remove(s,s.previous);s.previous=null});
  }

  // A departure plays on the outgoing canvas. The next entrance only starts
  // once the normal portrait has decoded and confirmed the same incarnation.
  function play(s,f,type){
    const api=root.CQC_COMBAT_SPRITES,R=root.CQC_RITUELS_MATCH;
    if(!R?.beats(f,type))return;
    const canvas=s.canvas,face=options.face(canvas),{width,height}=canvas;
    const outgoing=type==='retrait',overlay=outgoing?s.previous:surface(s,'cqc-entree');
    const c=overlay.getContext('2d');
    const still=outgoing?canvas.cloneNode(false):null;
    if(still)still.getContext('2d').drawImage(overlay,0,0);
    const entry=api.getPlayableEntry?.(f.uid,f) || api.getEntry(f.uid,f);
    const box={x:0,y:0,width,height,padding:Math.min(width,height)*.055};
    const geometry=entry&&api.previewGeometry(f,box,face);
    const mirrored=entry&&entry.facing!==face&&!entry.oppositeActions&&entry.mirror;
    const direction=entry?.facing!==face&&entry?.oppositeActions?{...entry,actions:entry.oppositeActions}:entry;
    const rest=direction?.actions?.idle?.frames?.[0];
    const duration=R.durations[type];
    let started;
    const colors=c.createRadialGradient(width*.5,height*.35,0,width*.5,height*.35,Math.max(width,height)*.8);
    colors.addColorStop(0,options.tone(f.color,.15));colors.addColorStop(1,'#07110d');
    function fits(pose){
      if(!geometry||!pose||!rest)return false;
      const {action,frame}=api.selectFrame(direction,pose);
      if(!frame||frame.file===rest.file&&frame.rect.join()===rest.rect.join())return false;
      if(!api.status(f.uid,{action,face,costume:f.costume}).ready)return false;
      const [,,w,h]=frame.rect,[x,py]=frame.pivot,px=mirrored||frame.reflected?1-x:x;
      const scale=geometry.scale*entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
      return geometry.x-px*w*scale>=0&&geometry.x+(1-px)*w*scale<=width&&
        geometry.y-py*h*scale>=0&&geometry.y+(1-py)*h*scale<=height;
    }
    function draw(){
      if(!s.nodes.has(overlay)||sides.get(s.side)!==s)return;
      if(!enabled()||!canvas.offsetWidth){stop(s);return}
      // A new loadout can resize a portrait after the old canvas was copied.
      // Retire only the stale surface. Cancelling the whole side here would
      // also cancel the incoming fighter before its idle page finishes.
      if(canvas.width!==width||canvas.height!==height){
        remove(s,overlay);
        if(s.previous===overlay)s.previous=null;
        return;
      }
      const age=Math.floor((performance.now()-started)*.06);
      if(age>=duration){
        if(outgoing){c.clearRect(0,0,width,height);c.drawImage(still,0,0)}
        else remove(s,overlay);
        return;
      }
      c.clearRect(0,0,width,height);
      const assembly=R.machinePose(f,face,type,age);
      const pose=assembly||R.pose(f,face,type,age);
      let drawn=false;
      if(assembly){
        // Same inset as the bridge's normal portrait, including the platform.
        const padding=f.costume==='retro-msx'?box.padding:7;
        c.fillStyle=colors;c.fillRect(0,0,width,height);
        drawn=R.drawMachineFitted(c,f,{...box,padding},face,assembly);
        if(!drawn)c.clearRect(0,0,width,height);
      }else if(fits(pose)){
        c.fillStyle=colors;c.fillRect(0,0,width,height);
        drawn=api.drawFitted(c,f,box,face,{...pose,entityKey:type+'-'+s.side});
        if(!drawn)c.clearRect(0,0,width,height);
      }
      if(!drawn&&still)c.drawImage(still,0,0);
      R.accent(c,f,face,type,age,width/2,geometry?.floor??height*.94,geometry?.standingHeight??height*.8,false);
      requestAnimationFrame(draw);
    }
    function enter(){
      if(started!==undefined || !s.nodes.has(overlay))return;
      started=performance.now();
      draw();
    }
    // A loaded portrait only guarantees the idle page. Ask for the few
    // additional pages used on this side, never the entire combat catalogue.
    // The resting canvas stays visible while decoding. Stale promises cannot
    // restart a cancelled layer or paint over a more recent selection.
    if(!outgoing&&entry&&R.eligible(f,face)){
      const needed=new Set();
      for(const cue of ['selection','retrait'])for(const beat of R.beats(f,cue)){
        const image=R.pose(f,face,cue,beat.start);
        if(image)needed.add(api.actionName(image,direction));
      }
      const pending=[];
      for(const action of needed){
        const ask={action,face,costume:f.costume};
        if(!api.status(f.uid,ask).ready)pending.push(api.whenReady(f.uid,ask));
      }
      if(pending.length){
        later(s,1000,enter);
        Promise.allSettled(pending).then(enter);
        return;
      }
    }
    enter();
  }
  function after(canvas,f,status){
    const s=sides.get(player(canvas));
    if(!s?.pending||s.key!==identity(f)||status==='loading')return;
    if(!enabled()||status==='failed'||!canvas.offsetWidth){stop(s);return}
    s.pending=false;
    if(s.previous){
      const end=s.side===1?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
      s.previous.animate([{clipPath:'inset(0)'},{clipPath:end}],{delay:130,duration:190,easing:'cubic-bezier(.3,.05,.24,1)',fill:'both'});
      later(s,330,()=>{remove(s,s.previous);s.previous=null});
    }
    cue(s,canvas.parentElement,s.kind);
    if(status==='ready')later(s,s.previous?190:0,()=>play(s,f,'selection'));
  }
  function mount(hooks){
    options=hooks;screen=document.getElementById('selectScreen');
    const suspend=()=>{if(!enabled())for(const s of sides.values())stop(s)};
    new MutationObserver(suspend).observe(screen,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',suspend);
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',suspend);
    root.addEventListener('pagehide',()=>{for(const s of sides.values())stop(s)});
  }
  root.CQC_RITUELS_SELECTION=Object.freeze({mount,before,after});
})(globalThis);
