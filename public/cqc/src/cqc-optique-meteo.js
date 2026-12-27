/* Weather on the animated cutout, separate from the stage's own particles.
 * All movement is derived from simulation time, never from a second clock. */
(function(root){
  'use strict';
  const colors={
    rain:'#b4e3fa',storm:'#a2d9f9',spray:'#d2f3ff',snow:'#ebf8ff',
    dust:'#caa579',sand:'#e6bc7e',embers:'#ffa450',ash:'#b9ad9f',
    mist:'#b6cfd3',fog:'#d5ddde',petals:'#fff2dd'
  };
  function climate(stage,art){
    const value=art?.weather??stage.weather;
    const type=value?.type??value;
    // Explicit no-precipitation artwork takes precedence over old metadata.
    if(value?.enabled===false||!Object.hasOwn(colors,type))return 'none';
    return type;
  }

  let rim;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function paint(ctx,info,scene,settings){
    const type=scene.weather,wet=scene.wet;
    if(type==='none'&&!wet)return;
    const {x,y,height:h,machine,view={},state,actor}=info;
    if(!actor||!h||actor.buffs?.cloak||!Number.isFinite(x+y))return;
    const width=Math.max(h*.7,info.width||0);
    const speed=clamp((actor.vx||0)*(view.zoom||1),-14,14);
    const moving=!view.reducedMotion;
    const frame=moving?(state?.frame||0):0;
    const rain=type==='rain'||type==='storm'||type==='spray';
    const powder=type==='dust'||type==='sand'||type==='ash';
    const snow=type==='snow';
    const drift=moving?speed:0;
    // Narrow, actor-local mask of upward-facing surfaces. Subtract a copy
    // offset downwind, so shoulders collect more snow than vertical walls.
    if(type!=='none'){
      const w=ctx.canvas.width,H=ctx.canvas.height;
      const span=Math.max(h,width*.88);
      const left=clamp(Math.floor(x-span),0,w),top=clamp(Math.floor(y-1.4*h),0,H);
      const bw=clamp(Math.ceil(x+span),0,w)-left,bh=clamp(Math.ceil(y+.3*h),0,H)-top;
      if(bw<=0||bh<=0)return;
      const size=clamp(h/250,.55,2.4);
      const tint=colors[type];
      const frost=clamp(1-Math.abs(drift)/18,.28,1);
      const grit=powder||snow;
      const edge=rain||grit||type==='embers'||type==='petals';
      ctx.save();
      ctx.globalCompositeOperation='source-atop';
      const wash=ctx.createLinearGradient(0,y-h,0,y);
      const color=rain?'#19374c':tint;
      wash.addColorStop(0,color+(powder?'08':rain?'2a':'20'));
      wash.addColorStop(1,color+(powder?'40':rain?'1a':'05'));
      ctx.fillStyle=wash;ctx.fillRect(left,top,bw,bh);
      if(edge){
        if(!rim){
          const c=root.document.createElement('canvas');
          c.width=w;c.height=H;rim=c.getContext('2d');
        }
        const offset=snow?(3+Math.min(3,frame/240))*size*frost:2*size;
        const dx=(rain?-.26:.35)*offset-drift*.19;
        rim.clearRect(0,0,bw,bh);
        rim.fillStyle=tint;rim.fillRect(0,0,bw,bh);
        rim.globalCompositeOperation='destination-out';
        rim.drawImage(ctx.canvas,left,top,bw,bh,dx,offset,bw,bh);
        rim.globalCompositeOperation='source-over';
        ctx.globalAlpha=snow?.78*frost:rain?(machine?.72:.51):type==='embers'?.4:.29;
        ctx.drawImage(rim.canvas,0,0,bw,bh,left,top,bw,bh);
      }
      if(rain||grit){
        const count=Math.ceil(clamp(width*h/900,24,280)/(1+(settings.quality||0)*.55));
        ctx.fillStyle=tint;
        ctx.globalAlpha=rain?(machine?.54:.42):.28;
        for(let i=0;i<count;i++){
          const v=((i*.61803399+frame*(rain?.006:0))%1);
          const px=x+width*((i*.41421356)%1-.5)-(rain?drift*v:0);
          const py=y-h+v*h;
          ctx.fillRect(px,py,size*(1+i%2),size*(rain?2+i%5:1+i%3));
        }
      }
      ctx.restore();
    }
    // A wet floor can splash after the storm has stopped. No wake mid-jump.
    if(!moving||Math.abs(speed)<.45||Math.abs(y-568)>3||(!wet&&!snow&&!powder&&type!=='petals'))return;
    const strength=clamp(Math.abs(speed)/7,.24,1);
    return {x,frame,speed,strength,color:wet?colors.spray:colors[type],wet,
      radius:clamp((machine?width*.18:h*.08),5,90),count:settings.quality===2?6:12};
  }
  function emit(ctx,{x,frame,speed,strength,color,wet,radius,count}){
    ctx.save();
    ctx.fillStyle=color;
    for(let i=0;i<count;i++){
      const t=((frame+i*7)%19)/19;
      const vx=(i%2?1:-1)*radius*(.6+t*.36);
      const px=x+vx-t*speed*3.1;
      const py=568-4*t*(1-t)*strength*(6+(i*11)%23);
      ctx.globalAlpha=(1-t)*strength*(wet?.76:.36);
      const r=wet?1+i%2:2+3*t;
      ctx.fillRect(px,py,r,r*(wet?1.7:1));
    }
    ctx.restore();
  }
  root.CQC_OPTIQUE_METEO=Object.freeze({climate,paint,emit});
})(globalThis);
