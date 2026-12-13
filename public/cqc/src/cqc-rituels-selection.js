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
    const release=kind==='release',time=release?260:520;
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
    const s={canvas,key,uid:f.uid,side,zoom,nodes:new Set(),timers:new Set(),pending:false};
    sides.set(side,s);
    if(!old||!enabled())return;
    s.kind=old.uid===f.uid?'costume':'select';
    if(s.kind==='select')cue(s,thumbnail(old.uid),'release');
    cue(s,thumbnail(s.uid),s.kind);
    // The mobile layout replaces both large portraits with the loadout strip.
    const mobile=document.getElementById('mobile-costume-p'+side+'-pass17')?.closest('.cqc-wardrobe-slot-pass19');
    if(mobile?.offsetWidth){
      s.mobileFx=mobile.animate([{boxShadow:'inset 0 -2px '+(side===1?'#efcf82':'#80e1d9')},{boxShadow:'inset 0 -2px transparent'}],{duration:400});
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
    }
    if(s.previous)later(s,1300,()=>{remove(s,s.previous);s.previous=null});
  }

  function nativeFrames(s,f){
    const api=root.CQC_COMBAT_SPRITES,entry=api?.getEntry(f.uid,f);
    const face=options.face(s.canvas);
    if(!entry||!root.CQC_RITUELS_MATCH?.eligible(f,face))return;
    const mirrored=entry.facing!==face&&!entry.oppositeActions&&entry.mirror===true;
    const actions=entry.facing===face||mirrored?entry.actions:entry.oppositeActions;
    const rest=actions?.idle?.frames?.[0];
    if(!rest)return;
    const {width,height}=s.canvas,box={x:0,y:0,width,height,padding:Math.min(width,height)*.055};
    const geometry=api.previewGeometry(f,box,face);
    if(!geometry)return;
    const frameKey=frame=>frame.file+':'+frame.rect.join(',');
    const seen=new Set([frameKey(rest)]),poses=[];
    // Use only genuine, decoded cells for this exact outfit and facing. The
    // common idle envelope must also accommodate the complete temporary pose.
    for(const [action,index] of [['guard',0],['guard',1],['idle',1]]){
      const track=actions[action],frame=track?.frames[index];
      if(!frame||seen.has(frameKey(frame))||!api.status(f.uid,{action,face,costume:f.costume}).ready)continue;
      const [,,w,h]=frame.rect,[x,py]=frame.pivot,px=mirrored?1-x:x;
      const scale=geometry.scale*entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
      if(geometry.x-px*w*scale<0||geometry.x+(1-px)*w*scale>width||
         geometry.y-py*h*scale<0||geometry.y+(1-py)*h*scale>height)continue;
      seen.add(frameKey(frame));
      poses.push({guard:action==='guard',actionTime:index/(track.fps||1),time:0,entityKey:'selection-'+s.side});
    }
    if(!poses.length)return;
    let overlay;
    poses.forEach((pose,index)=>later(s,115+index*100,()=>{
      if(!s.canvas.offsetWidth||s.canvas.width!==width||s.canvas.height!==height){stop(s);return}
      if(!overlay)overlay=surface(s,'cqc-entree');
      const c=overlay.getContext('2d');
      const g=c.createRadialGradient(width*.5,height*.35,0,width*.5,height*.35,Math.max(width,height)*.8);
      g.addColorStop(0,options.tone(f.color,.15));g.addColorStop(1,'#07110d');
      c.fillStyle=g;c.fillRect(0,0,width,height);
      if(!api.drawFitted(c,f,box,face,pose)){remove(s,overlay);overlay=null}
    }));
    later(s,Math.max(320,120+poses.length*100),()=>remove(s,overlay));
  }
  function after(canvas,f,status){
    const s=sides.get(player(canvas));
    if(!s?.pending||s.key!==identity(f)||status==='loading')return;
    if(!enabled()||status==='failed'||!canvas.offsetWidth){stop(s);return}
    s.pending=false;
    if(s.previous){
      const end=s.side===1?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
      s.previous.animate([{clipPath:'inset(0)'},{clipPath:end}],{duration:210,easing:'cubic-bezier(.3,.05,.24,1)',fill:'both'});
      later(s,220,()=>{remove(s,s.previous);s.previous=null});
    }
    cue(s,canvas.parentElement,s.kind);
    if(status==='ready')nativeFrames(s,f);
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
