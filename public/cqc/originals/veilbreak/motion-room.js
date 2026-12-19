/* Playback uses the arena's own crop rectangles, sole anchors and timing.
 * Trying a different outfit does not commit it to the saved wardrobe. */
export function bindMotionRoom({asset,view,equip,prefersStill=()=>false}){
  const $=id=>document.getElementById(id);
  const dialog=$('motionRoom'),scene=$('motionScene'),canvas=$('motionCanvas'),strip=$('motionFrames');
  const wardrobe=$('motionLook'),play=$('motionPlay'),speed=$('motionSpeed');
  const actions=Array.from(dialog.querySelectorAll('[data-motion]'));
  const names={guard:'Garde haute',crouch:'Accroupi','low-guard':'Garde basse',stagger:'Recul',
    taunt:'Provocation',victory:'Victoire',defeat:'Défaite',spring:'Flexion',rise:'Montée',
    apex:'Sommet',fall:'Descente',land:'Réception',sprint:'Sprint',recovery:'Reprise'};
  const phases=['Préparation','Frappe','Reprise'];
  const caption=(cell,i)=>cell.low?(cell.slot==='specialDown'&&i===1?'Glissé':phases[i]):names[cell.phase];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let agent,outfits=[],request=0,mode='walk',playing=false,rate=1,raf=0,stamp=0;
  let cells=[],durations=[],frame=0,elapsed=0;
  let flight=null;

  // The viewer uses the same discrete gravity and phase boundaries as the
  // arena. Tuck raises the soles without stretching or rescaling the drawing.
  function planFlight(pack){
    const poses=Array.from({length:40},(_,t)=>window.VeilbreakJump.sequence(pack,t));
    cells=Array.from(new Set(poses));
    const samples={spring:0,rise:7,apex:17,fall:28,land:34};
    const frames=poses.map((c,t)=>({
      index:cells.indexOf(c),
      lift:(c.tuck||0)+Math.max(0,12.6*t-.36*t*(t+1))/170
    }));
    return {frames,tick:-1,stills:cells.map(c=>samples[c.phase]),
      span:Math.max(...frames.map(({index,lift})=>cells[index].ratio+lift))};
  }

  async function load(path){
    const image=new Image();
    image.src=asset(path);
    await image.decode();
    return {image};
  }
  function draw(target,cell,lift=0){
    const {width:w,height:h}=target,ctx=target.getContext('2d');
    ctx.clearRect(0,0,w,h);
    // Keep every frame in the same coordinate system, including the hand
    // reaching furthest from the planted foot. Never shrink a single frame.
    const span=Math.max(...cells.map(c=>{
      const anchor=c.sole*c.ratio/c.h-c.offset;
      return Math.max(anchor,c.w*c.ratio/c.h-anchor);
    }));
    const height=target===canvas&&flight?flight.span:Math.max(1,...cells.map(c=>c.ratio));
    const scale=Math.min(h*.91/height,w*.47/span);
    ctx.save();ctx.translate(w*.5,h*.95);
    if(!lift)window.VeilbreakGround.draw(ctx,outfits[wardrobe.selectedIndex].sprite,cell,scale);
    ctx.translate(0,-scale*(1+lift));
    window.VeilbreakPoses.draw(ctx,cell,0,scale,0);
    ctx.restore();
  }
  function paint(i,tick=flight?.stills[i]){
    if(flight){
      if(flight.tick===tick)return;
      const previous=flight.tick;
      flight.tick=tick;
      draw(canvas,cells[i],flight.frames[tick].lift);
      if(previous>=0&&i===frame)return;
    }else draw(canvas,cells[i]);
    frame=i;
    for(const [j,item] of Array.from(strip.children).entries()){
      item.setAttribute('aria-pressed',String(i===j));
    }
    const label=caption(cells[i],i)||'Décomposition';
    $('motionLabel').textContent=label;
    if(mode==='cadence'||mode==='jump'||mode==='sprint')scene.dataset.attitude=label;
    canvas.setAttribute('aria-label',agent.name+' · '+label);
    $('motionIndex').textContent=String(i+1).padStart(2,'0')+' / '+String(cells.length).padStart(2,'0');
  }
  function step(now){
    if(!playing||!cells.length||!dialog.open)return;
    elapsed+=stamp?Math.min(100,now-stamp)*rate:0;stamp=now;
    if(flight){
      const tick=Math.floor(elapsed*60/1000)%flight.frames.length;
      paint(flight.frames[tick].index,tick);
      raf=requestAnimationFrame(step);
      return;
    }
    let i=frame;
    while(elapsed>=durations[i]){
      elapsed-=durations[i];i=(i+1)%cells.length;
    }
    if(i!==frame)paint(i);
    raf=requestAnimationFrame(step);
  }
  function run(enabled){
    playing=enabled;
    cancelAnimationFrame(raf);
    stamp=0;
    play.textContent=enabled?'Pause':'Lecture';
    if(enabled&&cells.length)raf=requestAnimationFrame(step);
  }
  function jump(i){
    run(false);
    const next=(i+cells.length)%cells.length;
    elapsed=flight?flight.stills[next]*1000/60:0;
    paint(next);
  }
  function release(){
    cancelAnimationFrame(raf);
    cells=[];durations=[];stamp=elapsed=0;flight=null;
    canvas.hidden=true;strip.replaceChildren();
    delete scene.dataset.attitude;
    $('motionIndex').textContent=$('motionLabel').textContent='';
    for(const b of [play,speed,$('motionStep'),$('motionApply')])b.disabled=true;
  }
  async function show(){
    const token=++request;
    release();
    const look=outfits[wardrobe.selectedIndex],sprite=look.sprite;
    wardrobe.title=look.name;
    const walking=mode==='walk',low=mode==='low'||mode==='specialDown';
    for(const b of actions)b.setAttribute('aria-pressed',String(b.dataset.motion===mode));
    const status=$('motionStatus');
    status.hidden=false;status.textContent='Préparation du mouvement…';
    const api=low?window.VeilbreakLow:{
      walk:window.VeilbreakWalk,defense:window.VeilbreakDefense,
      cadence:window.VeilbreakCadence,light:window.VeilbreakPoses,
      jump:window.VeilbreakJump,sprint:window.VeilbreakJump
    }[mode];
    const [packs,gestures]=await Promise.all([
      api?.load([sprite],load),mode==='sprint'?window.VeilbreakPoses?.load([sprite],load):null
    ]);
    if(token!==request||!dialog.open)return;
    const pack=packs?.get(sprite);
    const recovery=gestures?.get(sprite)?.cells[2];
    if(!pack||pack.id!==agent.id||(low&&!pack[mode])||
       (mode==='sprint'&&(!pack.impulse||!recovery))){
      status.textContent='Mouvement indisponible. Choisissez une autre tenue ou réessayez.';
      return;
    }
    cells=Array.from(new Set(low?pack[mode].cells:pack.cells));
    if(mode==='jump'){
      flight=planFlight(pack);
    }else if(mode==='sprint'){
      cells=[pack.impulse[1],pack.impulse[2],recovery];
      durations=[3,4,4].map(t=>t*1000/60);
    }else if(walking){
      const pace=4.4*Math.min(1.2,Math.max(.78,agent.speed||1));
      durations=cells.map(()=>1000*pack.stride/(pace*60*cells.length));
    }else if(mode==='defense'||mode==='cadence'){
      // Held poses have no fixed duration in a bout. Allow one beat to inspect each.
      durations=cells.map(()=>mode==='cadence'?1400:750);
    }else{
      const move=agent.combat.moves[mode];
      durations=[move.startup,move.active,move.recovery].map(n=>n*1000/60);
    }
    for(const [i,cell] of cells.entries()){
      const b=document.createElement('button'),c=document.createElement('canvas');
      b.type='button';b.setAttribute('aria-label',caption(cell,i)||'Afficher la pose '+(i+1));
      c.width=156;c.height=192;draw(c,cell);b.append(c);
      b.onclick=()=>jump(i);strip.append(b);
    }
    status.hidden=true;canvas.hidden=false;
    for(const b of [play,speed,$('motionStep'),$('motionApply')])b.disabled=false;
    if(flight){
      // When the impulse sheet is unavailable the first still is mid-rise.
      // Continue from that sample if the preview was opened paused.
      const start=playing?0:flight.stills[0];
      elapsed=start*1000/60;
      paint(0,start);
    }else paint(mode==='sprint'&&!playing?1:0);
    run(playing);
  }
  function cycle(n){
    wardrobe.selectedIndex=(wardrobe.selectedIndex+n+outfits.length)%outfits.length;
    show();
  }
  $('motionOpen').onclick=()=>{
    const active=view();
    agent=active.agent;outfits=agent.costumes.filter(c=>c.sprite);
    wardrobe.replaceChildren(...outfits.map(c=>new Option(c.name,c.id)));
    wardrobe.value=active.look.id;
    $('motionAgent').textContent=agent.name;
    $('motionLocation').textContent=active.stage.name;
    scene.style.backgroundImage='url("'+asset(active.stage.backgroundAsset)+'")';
    canvas.setAttribute('aria-label','Mouvement de '+agent.name);
    for(const action of actions){
      if(action.dataset.motion==='specialDown')action.hidden=agent.id!=='vb_switchback';
    }
    mode='walk';rate=1;speed.textContent='×1';playing=!reduced.matches&&!prefersStill();
    dialog.showModal();dialog.scrollTop=0;show();
  };
  $('motionBack').onclick=()=>cycle(-1);
  $('motionNext').onclick=()=>cycle(1);
  $('motionClose').onclick=()=>dialog.close();
  $('motionApply').onclick=()=>{equip(agent,wardrobe.value);dialog.close();};
  for(const b of actions)b.onclick=()=>{
    mode=b.dataset.motion;
    // Let the player inspect the independent expressions and the brief dash.
    if(mode==='cadence'||mode==='sprint')run(false);
    show();
  };
  wardrobe.onchange=show;
  play.onclick=()=>run(!playing);
  $('motionStep').onclick=()=>jump(frame+1);
  speed.onclick=()=>{
    rate=rate===1?.5:rate===.5?.25:1;
    speed.textContent='×'+rate.toLocaleString('fr');
  };
  dialog.addEventListener('keydown',e=>{
    if(!cells.length||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();jump(frame+(e.key==='ArrowRight'?1:-1));
    }
  });
  reduced.addEventListener('change',()=>{if(dialog.open&&reduced.matches)run(false);});
  document.addEventListener('visibilitychange',()=>{if(dialog.open&&document.hidden)run(false);});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    request++;release();scene.style.backgroundImage='';
  });
}
