/* Weather in the air, on the cutout and on the ground, behind the original foreground.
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
  // Integrate the two oscillations analytically. Multiplying the current
  // wind by elapsed time would fling particles away at each change of gust.
  function flow(stage,type,frame){
    const id=stage?.id||stage||'';
    let seed=0;
    for(let i=0;i<id.length;i++)seed=(seed*31+id.charCodeAt(i))&1023;
    const a=frame*.008+seed*.04,b=frame*.021+seed*.07;
    const speed=type==='storm'?-1.8:type==='rain'||type==='spray'?-1:type==='none'?.28:.65;
    const wind=speed*(1+.58*Math.cos(a)+.38*Math.cos(b));
    const drift=speed*(frame+72.5*Math.sin(a)+.38/.021*Math.sin(b));
    const travel=age=>drift-speed*(frame-age+72.5*Math.sin(a-age*.008)+.38/.021*Math.sin(b-age*.021));
    return {seed,wind,drift,travel,strength:.6+.25*Math.sin(a)+.15*Math.sin(b)};
  }
  const wrap=(v,n)=>v-n*Math.floor(v/n);
  // Parallax is relative to the painted planes. The large-machine lens
  // in Veilbreak never tracks the pilot, even when the combat zoom changes.
  function atmosphere(c,scene,{state,view}={},settings,stage,pan=0,zoom=1){
    if(!settings.weather||!state||!view||view.reducedMotion)return;
    const type=scene.weather,frame=state.frame||0;
    if(!colors[type]&&!settings.atmosphere)return;
    const {seed,wind,drift,strength}=flow(stage,type,frame);
    const precip=colors[type],rain=type==='rain'||type==='storm'||type==='spray';
    const mist=type==='mist'||type==='fog',rising=type==='embers'||type==='ash';
    const quality=settings.quality||0;
    const camera=clamp(pan,-220,220)*clamp(zoom,.5,1.5);
    c.save();
    for(let plane=0;plane<2;plane++){
      const depth=plane?.78:.24;
      const current=drift*(rain?2.2:1),dx=depth*(current-camera);
      // An explicit dry painting gets just translucent shafts of air, no
      // precipitation. Keep both bands above the registered floor line.
      if(settings.atmosphere||mist){
        const tint=precip||'rgb('+(scene.tint||[.66,.72,.76]).map(n=>Math.round(n*255)).join(',')+')';
        const power=(mist?.24:rain?.14:precip?.1:scene.indoor?.075:.068)*(.35+strength);
        const count=quality?2:3;
        for(let i=0;i<count;i++){
          const phase=seed+plane*23+i*47;
          const x=wrap(seed*87+plane*521+i*749+depth*(current*.42-camera),2080)-400;
          const y=245+180*plane+58*Math.cos(phase+frame*.004);
          c.save();
          c.translate(x,y);c.scale(quality===2?237:310+35*i,46+24*(1-plane));
          const air=c.createRadialGradient(0,0,0,0,0,1);
          air.addColorStop(0,tint);air.addColorStop(1,'transparent');
          c.globalAlpha=power;c.fillStyle=air;c.fillRect(-1,-1,2,2);
          c.restore();
        }
      }
      if(!precip||mist)continue;
      c.fillStyle=c.strokeStyle=precip;
      const count=Math.ceil((rain?44:24)/(1+.75*quality));
      const size=.46+depth;
      c.lineWidth=size;c.beginPath();
      for(let i=0;i<count;i++){
        const k=seed+plane*137+i*103;
        const speed=(.72+.05*(i%9))*size;
        const y=wrap(k*97.61+frame*speed*(rain?10:rising?-.56:.74),644)-38;
        const wave=rain?0:Math.sin(k+frame*.033)*12;
        const x=wrap(k*211+dx+wave,1370)-45;
        if(rain){c.moveTo(x,y);c.lineTo(x+3.3*depth*wind,y+15*speed);}
        else if(type==='petals'||type==='snow'){
          const w=(type==='snow'?2:3.3)*size;
          const angle=k+frame*.024;
          c.moveTo(x+w*Math.cos(angle),y+w*Math.sin(angle));
          c.ellipse(x,y,w,1.3*size,angle,0,Math.PI*2);
        }else c.rect(x,y,size*(1+i%2),size*(1+i%3));
      }
      c.globalAlpha=(.12+.32*strength)*size;
      if(rain)c.stroke();else c.fill();
    }
    c.restore();
  }
  function paint(ctx,info,scene,settings,coverage){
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
      let left=clamp(Math.floor(x-span),0,w),top=clamp(Math.floor(y-1.4*h),0,H);
      let right=clamp(Math.ceil(x+span),0,w),bottom=clamp(Math.ceil(y+.3*h),0,H);
      // Reuse the material pass's alpha bounds only when its read covered
      // the entire weather mask. Keep a transparent edge for interpolation.
      // Armour can add visible wreckage after that read, so skip machines.
      if(!machine&&coverage&&coverage.x0<=left&&coverage.y0<=top&&coverage.x1>=right&&coverage.y1>=bottom
          &&coverage.left<right&&coverage.top<bottom&&coverage.left+coverage.w>left&&coverage.top+coverage.h>top){
        left=Math.max(left,coverage.left-2);top=Math.max(top,coverage.top-2);
        right=Math.min(right,coverage.left+coverage.w+2);bottom=Math.min(bottom,coverage.top+coverage.h+2);
      }
      const bw=right-left,bh=bottom-top;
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
    // Airborne lateral motion is not a step. Leave the first compression
    // to the actual landing instead of stamping a walking wake on top.
    if(actor.onGround===false)return;
    const jumps=settings.spray&&root.CQC_DEGATS_DECOR?.jumps?.(state);
    if(jumps?.some(e=>e.actor===actor&&!e.lift&&frame-e.time<5))return;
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
      const h=r*(wet?1.7:1);
      ctx.fillRect(px,Math.min(py,568-h),r,h);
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
      if(settings.spray){
        const jumps=root.CQC_DEGATS_DECOR?.jumps?.(state);
        if(jumps)for(const e of jumps){
          const age=frame-e.time,duration=e.duration;
          const radius=(e.lift?35:50)*zoom*e.power;
          const power=(view.noFlash?.28:.62)*(e.lift?.83:1);
          // Rings stay on the original contact even after the actor moves.
          if(e.hovering||(e.right-e.left)*zoom<(quality===2?30:16)){
            wave('steps',view.toX((e.left+e.right)*.5),floor+9,
              radius+(e.right-e.left)*zoom*.35,age/duration,power);
          }else{
            wave('steps',view.toX(e.left),floor+9,radius,age/duration,power);
            wave('steps',view.toX(e.right),floor+12,radius,age/duration,power);
          }
        }
        const contacts=root.CQC_DEGATS_DECOR?.landings?.(state);
        if(contacts)for(const e of contacts){
          if(e.kind==='blast'||counts.impacts>=4)continue;
          wave('impacts',view.toX(e.x),floor+11,(e.kind==='skid'?77:93)*zoom*e.power,
            (frame-e.time)/24,.85);
        }
      }
      const effects=state.fx||[];
      for(let i=effects.length-1;i>=0&&counts.impacts<4;i--){
        const hit=effects[i],age=hit.max-hit.t;
        if(!['blast','hit','guard'].includes(hit.kind)||hit.t<=0||!Number.isFinite(age))continue;
        const point=root.CQC_IMPACTS?.point(hit)||hit;
        const blast=hit.kind==='blast'||point.detonation;
        if(point.secondary||point.device||!point.ground&&Math.abs(point.y-floor)>(blast?110:26))continue;
        wave('impacts',view.toX(point.x),floor+17,clamp((blast?165:63)*zoom,22,214),
          (age-(point.ground?.delay||0))/Math.min(hit.max,24),blast?1:.64);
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
  root.CQC_OPTIQUE_METEO=Object.freeze({climate,flow,atmosphere,paint,emit,puddles,ripple});
})(globalThis);
