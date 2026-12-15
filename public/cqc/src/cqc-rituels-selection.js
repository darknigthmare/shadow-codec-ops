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
    for(const animation of s.cards||[])animation.cancel();
    for(const timer of s.timers)clearTimeout(timer);
    s.timers.clear();
    for(const node of s.nodes)remove(s,node);
    s.previous=s.incoming=s.start=null;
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
  // Fit both independently drawn sides to the wider silhouette. This also
  // keeps machines with their own costume texture on the same baseline.
  function machineBox(f,box){
    const api=root.CQC_COMBAT_SPRITES,m=root.CQC_PASS18_MACHINES;
    const sizes=[1,-1].map(side=>m.bounds(m.physical(f.uid,side))).filter(Boolean);
    const platform=f.uid==='core__cunningham';
    if(!sizes.length&&!platform)return box;
    const aspect=platform?260/445:Math.max(...sizes.map(b=>b.width/b.height));
    const pixels=root.CQC_PASS19_WORLD_SCALE.height(f).pixels;
    const fit=api.selectionFrame(box,pixels,aspect);
    return {...box,y:fit.floor-fit.height,height:fit.height,padding:0,alignBottom:true,selection:true};
  }
  function machinePortrait(canvas,f){
    const machines=root.CQC_PASS18_MACHINES,face=options.face(canvas);
    if(!machines.ready(f,{face}))return false;
    const {width,height}=canvas,c=canvas.getContext('2d');
    machines.cancelPortrait(canvas);
    c.clearRect(0,0,width,height);
    const box=machineBox(f,{x:0,y:0,width,height});
    return machines.drawFitted(c,f,box,face,{action:'idle',frame:0});
  }
  // A menu performance stretches the existing score in wall time. Combat
  // still reads exactly the same ticks, clips and equipment as before.
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  function performanceFor(f,type,costume){
    const uid=f.uid, motif=root.CQC_GESTES?.[uid]?.[1];
    const R=root.CQC_RITUELS_MATCH, beats=R.beats(f,type)||[];
    const first=beats[0]?.code;
    const rig=root.CQC_PASS18_MACHINES?.hasComposite(f);
    let style;
    if(costume)style='relay';
    else if(/hammerhead|slider_|raging_raven$|end_parrot|cunningham/.test(uid))style='flight';
    else if(/_ai_|_pod_|virgil_at9/.test(uid))style='signal';
    else if(/wolf|fenrir|ddog|crawler|_horse|dhorse/.test(uid))style='bound';
    else if(/mk[23]_mgs4|dwarf_gekko_mgs4|box_|_box/.test(uid))style='skid';
    else if(rig||/metalgear/.test(f.costume)||/heavy|khamsin|fatman|raven(_tts)?$|golab|big_mouth/.test(uid))style='weight';
    else if(/ninja|raiden_mgr|sam_mgr|monsoon|blade|cyborg/.test(uid)||motif==='eclair')style='dash';
    else if(/octopus|mantis|skull|stealth|decoy|the_sorrow/.test(uid)||['brume','reflet','spirale'].includes(motif))style='signal';
    else if(first==='c'||['oeil','trace','cible','neige'].includes(motif))style='cover';
    else if(first==='i'||['carte','note','cadran','fleur'].includes(motif))style='pause';
    else style='step';
    const weight={dash:0,skid:1,bound:1,step:2,cover:3,signal:3,flight:3,pause:4,weight:5}[style]||0;
    const out=type==='retrait';
    const duration=costume?(out?320:870):(out?650:1450)+weight*(out?30:80)+Math.min(4,beats.length)*(out?10:25);
    return {style,duration,beats};
  }

  // Local coordinates point towards the opponent. In both directions the
  // feet settle at (0,0) before control returns to the exact idle portrait.
  function path(track,p,out){
    const t=out?1-p:p, t0=smooth(t/.68), t1=smooth((t-.12)/.43);
    const pulse=(from,to)=>Math.sin(Math.PI*smooth((t-from)/(to-from)));
    const arrive=1-smooth(t/.6);
    let x=0,y=0,alpha=smooth(t/.31),scan=0;
    switch(track.style){
      case 'flight':
        x=-.24*(1-t0);y=-.92*(1-t0)+.018*pulse(.62,.85)-.012*pulse(.85,1);break;
      case 'bound':
        x=-.98*(1-t1)+.022*pulse(.55,.74);
        y=-.13*pulse(.12,.55)-.02*pulse(.55,.77);break;
      case 'skid':
        x=-.92*arrive+.054*pulse(.56,.85); y=-.009*pulse(.54,.67);break;
      case 'dash':
        x=-1.05*(1-smooth((t-.09)/.29))+.045*pulse(.37,.58);
        y=-.022*pulse(.08,.38);break;
      case 'signal':
      case 'relay':
        scan=smooth(t/(track.style==='relay'?.56:.66));
        alpha=smooth(t/.42);x=-.025*(1-scan);break;
      case 'cover':
        x=-.53*arrive;alpha=smooth(t/.45);y=-.016*pulse(.28,.6);break;
      case 'pause':
        x=-.5*(1-smooth(t/.34))-.16*(1-smooth((t-.43)/.28));
        y=-.014*pulse(0,.34)-.012*pulse(.43,.71);break;
      default:{
        const heavy=track.style==='weight',stride=heavy?.39:.31;
        const lift=heavy?.011:.019;
        x=-.56*(1-smooth(t/stride))-.29*(1-smooth((t-stride)/stride));
        y=-lift*(pulse(0,stride)+pulse(stride,2*stride));
      }
    }
    return {x,y,alpha,scan};
  }

  // In the compact layout use the visible cards themselves. The two hidden
  // side panels do not allocate transition canvases or request combat sheets.
  function cardMotion(s,f,track,out){
    const card=thumbnail(f.uid)?.querySelector('canvas');
    if(!card?.offsetWidth)return;
    const sign=s.side===1?1:-1;
    const frames=Array.from({length:25},(_,i)=>{
      const p=i/24,step=path(track,p,out);
      // The released portrait still belongs to the roster. Reveal the
      // unselected card in place once the active pose has disappeared.
      const back=out?smooth((p-.67)/.33):0;
      const drift=out?1-back:1;
      const alpha=out?Math.max(back,step.alpha):step.alpha;
      const mask=track.style==='signal'||track.style==='relay'?1-Math.max(back,step.scan):0;
      return {opacity:alpha,clipPath:'inset('+(mask*100)+'% 0 0)',
        transform:'translate('+(step.x*100*drift*sign)+'%,'+(step.y*100*drift)+'%)'};
    });
    s.cards.push(card.animate(frames,{duration:track.duration}));
  }

  function before(canvas,f){
    const side=player(canvas);
    if(!side||!screen)return;
    const old=sides.get(side),key=identity(f),zoom=canvas.dataset.zoom;
    if(old?.key===key){
      if(old.zoom!==zoom){stop(old);old.zoom=zoom}
      return;
    }
    // When browsing fast, fade just the last visible layer. Restarting a
    // full exit would flash the resting pose of a fighter that never arrived.
    const carry=old&&enabled()&&canvas.offsetWidth&&zoom!=='true'&&
      (old.previous||old.incoming);
    if(carry)old.nodes.delete(carry);
    stop(old);
    const s={canvas,key,uid:f.uid,fighter:{...f},side,zoom,nodes:new Set(),timers:new Set(),pending:false};
    sides.set(side,s);
    if(!old||!enabled()||zoom==='true')return;
    s.leaving=old.uid;
    s.kind=old.uid===f.uid?'costume':'select';
    s.track=performanceFor(f,'selection',s.kind==='costume');
    if(s.kind==='select')cue(s,thumbnail(old.uid),'release');
    cue(s,thumbnail(s.uid),s.kind);
    const mobile=document.getElementById('mobile-costume-p'+side+'-pass17')?.closest('.cqc-wardrobe-slot-pass19');
    if(!canvas.offsetWidth){
      s.cards=[];
      if(s.kind==='select')cardMotion(s,old.fighter,performanceFor(old.fighter,'retrait',false),true);
      cardMotion(s,f,s.track,false);
    }
    if(mobile?.offsetWidth){
      const ink=root.CQC_MOTIFS?.ink[root.CQC_GESTES?.[f.uid]?.[1]]||'#efcf82';
      const flashes=s.track.beats.map(({start,code})=>({
        boxShadow:'inset 0 -'+({i:1,g:4,c:2,u:5,w:3}[code]||2)+'px '+ink,
        offset:start/root.CQC_RITUELS_MATCH.durations.selection
      }));
      if(flashes.length)s.mobileFx=mobile.animate([...flashes,{boxShadow:'inset 0 -2px transparent'}],{duration:s.track.duration});
    }
    if(!canvas.offsetWidth)return;
    s.pending=true;
    if(carry){
      s.previous=carry;s.nodes.add(carry);
      carry.className='cqc-transition cqc-depart';
      carry.dataset.duration='145';
      carry.animate([{opacity:getComputedStyle(carry).opacity},{opacity:0}],{duration:145,fill:'both'});
      retire(s,145);
    }else if(canvas.dataset.artState==='ready'&&old.zoom!=='true'){
      s.previous=surface(s,'cqc-depart');
      const exit=performanceFor(old.fighter,'retrait',s.kind==='costume');
      play(s,old.fighter,'retrait',exit);
      retire(s,exit.duration);
    }
  }

  function retire(s,duration){
    later(s,duration,()=>{
      remove(s,s.previous);s.previous=null;
      s.start?.();
    });
  }

  function play(s,f,type,track){
    const api=root.CQC_COMBAT_SPRITES,R=root.CQC_RITUELS_MATCH;
    const canvas=s.canvas,face=options.face(canvas),out=type==='retrait';
    const layer=out?s.previous:surface(s,'cqc-entree');
    Object.assign(layer.dataset,{uid:f.uid,duration:track.duration,style:track.style});
    const c=layer.getContext('2d'),machine=root.CQC_PASS18_MACHINES?.hasComposite(f);
    const entry=api.getPlayableEntry?.(f.uid,f)||api.getEntry(f.uid,f);
    const direction=entry?.facing!==face&&entry?.oppositeActions?{...entry,actions:entry.oppositeActions}:entry;
    const mirrored=entry&&entry.facing!==face&&!entry.oppositeActions&&entry.mirror;
    const ink=root.CQC_MOTIFS?.ink[root.CQC_GESTES?.[f.uid]?.[1]]||'#efcf82';
    const idle={time:0,actionTime:0,frame:0,action:'idle'};
    const duration=R.durations[type];
    let start,width,height,colors,box,geometry;
    function fit(){
      width=layer.width=canvas.width;height=layer.height=canvas.height;
      box={x:0,y:0,width,height,padding:Math.min(width,height)*.055,selection:true};
      if(machine)box=machineBox(f,box);
      else geometry=api.previewGeometry(f,box,face);
      colors=c.createRadialGradient(width*.5,height*.35,0,width*.5,height*.35,Math.max(width,height)*.8);
      colors.addColorStop(0,options.tone(f.color,.15));colors.addColorStop(1,'#07110d');
    }
    function fits(pose){
      if(!geometry||!direction||!pose)return false;
      const {action,frame}=api.selectFrame(direction,pose);
      if(!frame||!api.status(f.uid,{action,face,costume:f.costume}).ready)return false;
      const [,,w,h]=frame.rect,[x,py]=frame.pivot,px=mirrored||frame.reflected?1-x:x;
      const scale=geometry.scale*entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
      return geometry.x-px*w*scale>=0&&geometry.x+(1-px)*w*scale<=width&&
        geometry.y-py*h*scale>=0&&geometry.y+(1-py)*h*scale<=height;
    }
    function draw(){
      if(!s.nodes.has(layer)||sides.get(s.side)!==s)return;
      if(!enabled()||!canvas.offsetWidth||canvas.dataset.zoom==='true'){stop(s);return}
      if(canvas.width!==width||canvas.height!==height)fit();
      const p=Math.min(1,(performance.now()-start)/track.duration);
      if(p>=1){
        if(!out){remove(s,layer);s.incoming=null}
        else c.clearRect(0,0,width,height);
        return;
      }
      const age=Math.min(duration-1,Math.floor(p*duration/.93));
      const {x,y,alpha,scan}=path(track,p,out),dx=face*x*width,dy=y*height;
      const floor=geometry?.floor??(box.y+box.height);
      const size=geometry?.standingHeight??box.height;
      c.clearRect(0,0,width,height);
      if(!machine){
        c.globalAlpha=smooth((out?1-p:p)/.32);
        c.fillStyle=colors;c.fillRect(0,0,width,height);
      }
      c.save();
      c.globalAlpha=alpha;
      if(scan>0&&scan<1){
        const edge=height*(1-scan);
        c.fillStyle=ink;c.fillRect(0,edge,width,Math.max(1,height/320));
        c.beginPath();c.rect(0,edge,width,height-edge);c.clip();
      }
      c.translate(dx,dy);
      const active=out?p>.035:p<.93;
      if(machine){
        const pose=active&&R.machinePose(f,face,type,age);
        if(!pose||!R.drawMachineFitted(c,f,box,face,pose))
          root.CQC_PASS18_MACHINES.drawFitted(c,f,box,face,idle);
      }else{
        const pose=active&&R.pose(f,face,type,age);
        api.drawFitted(c,f,box,face,{...(fits(pose)?pose:idle),entityKey:type+'-'+s.side});
      }
      if(active){
        c.globalAlpha*=smooth(p/.08)*smooth((1-p)/.13);
        R.accent(c,f,face,type,age,geometry?.bodyX??width/2,floor,size,false);
      }
      c.restore();c.globalAlpha=1;
      requestAnimationFrame(draw);
    }
    function enter(){
      if(start!==undefined||!s.nodes.has(layer)||sides.get(s.side)!==s)return;
      start=performance.now();
      if(!out){s.start=null;cue(s,canvas.parentElement,s.kind)}
      draw();
    }
    if(out){enter();return}
    s.incoming=layer;
    // Decode the handful of relevant pages concurrently with the departure.
    // Idle or slow network never blocks the menu or resurrects an old cue.
    if(entry&&R.eligible(f,face)){
      const needed=new Set();
      for(const cue of ['selection','retrait'])for(const beat of R.beats(f,cue)){
        const image=R.pose(f,face,cue,beat.start);
        if(image)needed.add(api.actionName(image,direction));
      }
      for(const action of needed){
        const ask={action,face,costume:f.costume};
        if(!api.status(f.uid,ask).ready)api.whenReady(f.uid,ask).catch(()=>{});
      }
    }
    if(s.previous)s.start=enter;
    else enter();
  }
  function after(canvas,f,status){
    const s=sides.get(player(canvas));
    if(!s?.pending||s.key!==identity(f)||status==='loading')return;
    if(!enabled()||status!=='ready'||!canvas.offsetWidth){stop(s);return}
    s.pending=false;
    play(s,f,'selection',s.track);
  }
  function mount(hooks){
    options=hooks;screen=document.getElementById('selectScreen');
    const suspend=()=>{if(!enabled())for(const s of sides.values())stop(s)};
    new MutationObserver(suspend).observe(screen,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',suspend);
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',suspend);
    root.addEventListener('pagehide',()=>{for(const s of sides.values())stop(s)});
  }
  root.CQC_RITUELS_SELECTION=Object.freeze({mount,before,after,machinePortrait});
})(globalThis);
