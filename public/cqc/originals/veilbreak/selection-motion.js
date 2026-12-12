// Short, interruptible previews using the same costume sheets as the arena.
// The underlying image remains the authoritative artwork and accessibility node.
export function createSelectionMotion(asset){
 const views=new Map();
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const read=key=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
 function reduced(){
  const prefs=read('cqc-v044-profile')?.settings||read('cqc-v044-shell');
  return media.matches||prefs?.reducedMotion===true||prefs?.motion===false;
 }
 function visible(img){
  const dialog=img.closest('dialog');
  return !document.hidden&&(!dialog||dialog.open)&&!document.querySelector('#battleOverlay:not([hidden])')&&
    (dialog||!document.querySelector('dialog[open]'))&&img.parentElement.clientWidth>0;
 }
 function rest(img,v){
  clearTimeout(v.delay);cancelAnimationFrame(v.frame);
  v.canvas?.remove();v.canvas=null;
  img.classList.remove('selection-playing');
  delete img.dataset.phase;
 }
 function stop(){
  for(const [img,v] of views){
   v.motion=false;
   rest(img,v);
  }
 }
 media.addEventListener('change',stop);
 window.addEventListener('storage',e=>{
  if(!e.key||e.key==='cqc-v044-profile'||e.key==='cqc-v044-shell')stop();
 });
 window.addEventListener('resize',stop);
 document.addEventListener('visibilitychange',stop);
 document.addEventListener('close',e=>{
  if(e.target.id==='setupDialog'&&!e.target.open)stop();
 },true);
 const decode=async (src,low=false)=>{
  const image=new Image();
  if(low)image.fetchPriority='low';
  image.src=src;
  await image.decode();
  return {image};
 };
 function begin(img,v,old,kind){
  const current=v.current;
  const mount=img.parentElement;
  const width=mount.clientWidth,height=mount.clientHeight;
  const {baseline,mirror}=current.size,h=current.size.height;
  if(!width||!height||!h||!window.VeilbreakPoses)return;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return;
  const density=Math.min(window.devicePixelRatio||1,2,1300/height);
  canvas.width=Math.round(width*density);canvas.height=Math.round(height*density);
  canvas.className='selection-cels';
  canvas.setAttribute('aria-hidden','true');
  canvas.dataset.change=kind;
  v.canvas=canvas;
  mount.append(canvas);
  ctx.scale(canvas.width/width,canvas.height/height);
  ctx.translate(width*.5,baseline);
  if(mirror)ctx.scale(-1,1);
  function paint(actor,cell,x,alpha){
   if(alpha<=0)return;
   const size=actor.size.height;
   ctx.save();ctx.globalAlpha=alpha;
   ctx.translate(x,-size);
   if(cell)window.VeilbreakPoses.draw(ctx,cell,0,size,0);
   else{
    const [sx,sy,sw,sh]=actor.look.bounds,w=sw*size/sh;
    ctx.drawImage(actor.image,sx,sy,sw,sh,-actor.look.pivot*w,0,w,size);
   }
   ctx.restore();
  }
  const start=performance.now();
  const changing=kind==='outfit';
  const clamp=x=>Math.max(0,Math.min(1,x));
  const step=now=>{
   if(v.canvas!==canvas)return;
   const age=Math.max(0,now-start);
   if(age>485||!v.motion||!visible(img)||width!==mount.clientWidth||height!==mount.clientHeight){
    rest(img,v);return;
   }
   const out=old?.size?clamp(age/145):1;
   const settle=clamp((age-371)/108);
   // A slow atlas must not pop in during the return to the still.
   const sequence=v.ready-start<307?v.sequence:null;
   const t=clamp((age-65)/307);
   const cell=sequence?.[Math.min(sequence.length-1,Math.floor(t*sequence.length))];
   const offset=changing||!cell?0:-h*(1-t)*.18;
   ctx.clearRect(-width/2,-baseline,width,height);
   if(out<1){
    const leaving=out>.15&&old.cells?.[Math.floor((1-out)*(old.cells.length-1))];
    paint(old,leaving,changing?0:-h*out*.085,1-out);
   }
   const blend=cell?clamp((now-v.ready)/68)*(1-settle):0;
   paint(current,null,0,out*(1-blend));
   if(blend)paint(current,cell,offset,out*blend);
   img.dataset.phase=cell&&blend?cell.phase:'rest';
   img.classList.add('selection-playing');
   v.frame=requestAnimationFrame(step);
  };
  step(start);
 }
 function show(img,{agent,look,path,reason,fit}){
  let v=views.get(img);
  if(!v){v={serial:0};views.set(img,v);}
  const src=asset(path);
  if(img.dataset.requested===src&&reason!=='swap')return;
  const ticket=++v.serial;
  rest(img,v);
  const old=v.current;
  const kind=reason==='swap'?'swap':old?.agent===agent?'outfit':'select';
  const active=()=>ticket===v.serial;
  img.dataset.requested=src;
  v.sequence=null;
  v.motion=!!look&&!reduced()&&!navigator.connection?.saveData&&visible(img);
  if(v.motion){
   // A quick sweep over the roster must not fetch every animation atlas.
   v.delay=setTimeout(async()=>{
    if(!active()||!v.motion||!visible(img))return;
    const api=kind==='outfit'?window.VeilbreakDefense:window.VeilbreakWalk;
    if(!api)return;
    const packs=await api.load([path],p=>decode(asset(p),true));
    const pack=packs.get(path);
    if(!active()||!v.motion||pack?.id!==agent.id)return;
    const cells=kind==='outfit'?[pack.cells[0]]:[...new Set(pack.cells)].slice(0,5);
    v.ready=performance.now();v.sequence=cells;
    if(v.current?.image.src===src)v.current.cells=cells;
   },70);
  }
  function display({image},portrait=false){
   if(!active())return;
   // A resize can change the displayed scale between two choices.
   if(old?.size){
    const height=parseFloat(img.style.height)*old.look.bounds[3]/old.image.naturalHeight;
    old.size=height>0?{...old.size,height}:null;
   }
   img.classList.toggle('portrait-only',portrait);
   if(portrait)img.removeAttribute('style');
   img.src=image.src;
   img.style.visibility='visible';
   img.dataset.requested=image.src;
   const size=fit(image);
   v.current={image,look,agent,size,cells:v.sequence};
   if(!portrait&&v.motion&&visible(img)&&size)begin(img,v,old,kind);
  }
  decode(src).then(display,async()=>{
   if(!active())return;
   v.motion=false;
   if(agent.portrait&&asset(agent.portrait)!==src){
    try{display(await decode(asset(agent.portrait)),true);return;}catch{/* Keep the text label. */}
   }
   if(!active())return;
   v.current=null;
   img.style.visibility='hidden';
   img.removeAttribute('src');delete img.dataset.requested;
  });
 }
 return {show,stop,reduced};
}
