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
  // Evaluate water directly from world coordinates and the simulation frame.
  // An ellipse stays on its patch of ground while the lens pans or zooms.
  function puddles(ctx,scene,{state,view}={},settings={},contacts=[]){
    if(!scene.wet||!state||!view||!settings.weather)return null;
    const floor=568,depth=152;
    const zoom=Math.max(.15,view.zoom||1),offset=view.toX(0),frame=state.frame||0;
    const quality=settings.quality||0;
    const density=scene.weather==='storm'?38:scene.weather==='rain'?23:scene.weather==='spray'?11:0;
    const rings=[],counts={pools:0,rain:0,steps:0,impacts:0,debris:0};
    const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
    function wave(kind,x,y,radius,progress,intensity){
      if(progress<0||progress>=1||!Number.isFinite(x+y))return;
      const r=radius*(.12+.88*Math.sqrt(progress));
      if(x+r<=0||x-r>=1280)return;
      rings.push({kind,x,y,r,power:intensity*(1-progress)});
      counts[kind]++;
    }
    ctx.save();ctx.beginPath();ctx.rect(0,floor,1280,depth);ctx.clip();
    // Offset, irregular overlapping shorelines with a darker bed and a lit lip.
    const spacing=clamp(345*zoom,130,480);
    for(let i=Math.floor(-offset/spacing)-1;i<=(1280-offset)/spacing+1;i++){
      const origin=offset+(i+.16+.63*hash(i))*spacing;
      const y=floor+26+hash(i+37)*95,w=spacing*(.33+.31*hash(i-37)),h=11+hash(i+73)*18;
      if(origin+w<0||origin-w>1280)continue;
      ctx.beginPath();
      for(let j=0;j<24;j++){
        const a=j*Math.PI/12;
        const d=.71+.17*Math.sin(a*3+i)+.1*hash(i*24+j);
        const x=origin+Math.cos(a)*w*d,Y=y+Math.sin(a)*h*d;
        if(!j)ctx.moveTo(x,Y);else ctx.lineTo(x,Y);
      }
      ctx.closePath();
      const bed=ctx.createLinearGradient(0,y-h,0,y+h);
      bed.addColorStop(0,'#0009115c');bed.addColorStop(.55,'#5490a317');bed.addColorStop(1,'#c8eff534');
      ctx.fillStyle=bed;ctx.fill();ctx.lineWidth=.85;ctx.strokeStyle='#c9e6f039';ctx.stroke();
      counts.pools++;
    }
    if(!view.reducedMotion){
      // Generate one ring per drop, with a different position on each cycle.
      for(let i=0;i<Math.ceil(density/(1+.85*quality));i++){
        const period=24+i%11,t=frame+i*17,k=i+67*Math.floor(t/period);
        const x=((offset+hash(k)*1360)%1360+1360)%1360-40;
        wave('rain',x,floor+5+hash(k+847)*142,9+hash(k+29)*24,t%period/period,.67);
      }
      for(const foot of contacts){
        const {x,speed,radius,strength}=foot;
        for(let i=0;i<(quality===2?1:3);i++){
          const age=frame%9+9*i;
          wave('steps',x-speed*age,floor+8+((Math.floor(frame/9)-i)&1)*5,
            24+Math.min(radius,52),age/27,strength);
        }
      }
      if(settings.sceneryDamage){
        const splashes=root.CQC_DEGATS_DECOR?.splashes?.(state,quality)||[];
        for(const {x,age,duration,radius} of splashes){
          wave('debris',view.toX(x),floor+9,radius*zoom,age/duration,radius>100?1:.77);
        }
      }
      const effects=state.fx||[];
      for(let i=effects.length-1;i>=0&&counts.impacts<4;i--){
        const hit=effects[i],age=hit.max-hit.t;
        if(!['blast','hit','guard'].includes(hit.kind)||hit.t<=0||!Number.isFinite(age))continue;
        const blast=hit.kind==='blast';
        if(Math.abs(hit.y-floor)>(blast?110:26))continue;
        wave('impacts',view.toX(hit.x),floor+17,clamp((blast?165:63)*zoom,22,214),
          age/Math.min(hit.max,24),blast?1:.64);
      }
    }
    ctx.restore();
    return {rings,counts,quality};
  }

  function ripple(ctx,surface){
    if(!surface?.rings.length)return;
    ctx.save();ctx.beginPath();ctx.rect(0,568,1280,152);ctx.clip();
    for(const {kind,x,y,r,power} of surface.rings){
      const large=kind!=='rain';
      ctx.lineWidth=large?1.65:1;
      ctx.globalAlpha=clamp(power,0,1);
      const h=Math.max(.55,r*.18);
      ctx.strokeStyle='#071828ad';ctx.beginPath();ctx.ellipse(x,y+1,r,h,0,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='#caf4ffbd';ctx.beginPath();ctx.ellipse(x,y,r,h,0,.12,2.7);ctx.stroke();
      if(large&&surface.quality!==2){
        ctx.globalAlpha*=.54;ctx.beginPath();ctx.ellipse(x,y,r*.69,h*.69,0,2.5,6.1);ctx.stroke();
      }
    }
    ctx.restore();
  }
  root.CQC_OPTIQUE_METEO=Object.freeze({climate,paint,emit,puddles,ripple});
})(globalThis);
