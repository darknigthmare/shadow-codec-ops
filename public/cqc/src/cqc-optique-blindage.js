/* Hull damage is cosmetic. Scars belong to one actor in one round, never
 * to its roster entry, its sprite atlas, or the simulation's removable panels. */
(function(root){
  'use strict';
  const damage=new WeakMap();
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const sites=[
    // Life lost, horizontal fraction measured facing right, height above feet.
    [0,.62,.56],[.16,.33,.47],[.31,.53,.73],[.48,.72,.36],[.66,.25,.68],[.83,.43,.31]
  ];
  // Six distinct torn rims. Generate the small facets only once. The seed
  // is local to the artwork and never consumes the encounter's random stream.
  const rims=sites.map((_,n)=>Array.from({length:34},(_,i)=>{
    const angle=i*Math.PI/17;
    const r=.8+.14*Math.sin(i*19.7+n*27)+.14*Math.sin(i*3.35+n*14);
    return [r*Math.cos(angle),r*Math.sin(angle)*(.77+.09*Math.sin(n+angle*3))];
  }));
  function point(a,mark){
    return {x:a.x+a.face*(mark.u-(a.pivot??.5))*a.width,y:a.y-mark.v*a.height};
  }
  // Recover the visible hull near a candidate, avoiding windows, joint gaps
  // and empty spaces between supports. One bounded read per new scar only.
  function seat(ctx,a,u,v,marks){
    const {x,y}=point(a,{u,v}),w=ctx.canvas.width,h=ctx.canvas.height;
    const rx=clamp(Math.round(.28*a.width),12,164),ry=clamp(Math.round(.27*a.height),12,126);
    const l=Math.max(0,Math.floor(x-rx)),t=Math.max(0,Math.floor(y-ry));
    const cols=Math.min(w,Math.ceil(x+rx))-l,rows=Math.min(h,Math.ceil(y+ry))-t;
    if(cols<3||rows<3)return null;
    let data;
    try{data=ctx.getImageData(l,t,cols,rows).data;}
    catch{return null;} // Unreadable sources must not spawn effects in empty air.
    let best=Infinity,anchor=null;
    const step=clamp(Math.floor(Math.min(cols,rows)/24),1,8);
    const rim=Math.min(step*2,Math.floor((Math.min(cols,rows)-1)*.25));
    const prior=marks.map(m=>point(a,m));
    const gap=Math.min(a.width,a.height)*.17;
    for(let j=rim;j<rows-rim;j+=step)for(let i=rim;i<cols-rim;i+=step){
      const offset=4*(j*cols+i)+3;
      if(data[offset]<170)continue;
      const dx=l+i-x,dy=t+j-y;
      let score=dx*dx+dy*dy;
      if(score>=best)continue;
      for(const d of [4*rim,4*cols*rim]){
        if(data[offset-d]<165)score+=gap*gap;
        if(data[offset+d]<165)score+=gap*gap;
      }
      for(const p of prior)if((p.x-l-i)**2+(p.y-t-j)**2<gap*gap)score+=gap*gap*4;
      if(score>=best)continue;
      best=score;
      anchor={u:(a.pivot??.5)+a.face*(l+i+.5-a.x)/a.width,v:(a.y-t-j-.5)/a.height};
    }
    return anchor;
  }

  function line(c,x,y,u,v,ink,width){
    c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function scar(c,p,r,index,wear,face){
    c.save();c.translate(p.x,p.y);c.scale(r*face,r);
    const tilt=[-.1,.17,-.69,.13,.78,-.46][index];
    c.rotate(tilt);
    c.save();
    // Local soot gradient, peeled metal and branching stress lines.
    const soot=c.createRadialGradient(0,0,.37,0,0,1.66);
    soot.addColorStop(0,'#090905ed');soot.addColorStop(.4,'#1b1009c2');
    soot.addColorStop(.7,'#35200d4c');soot.addColorStop(1,'#29140a00');
    c.fillStyle=soot;c.fillRect(-1.7,-1.7,3.4,3.4);
    const rim=rims[index];
    c.lineJoin='round';
    for(let i=0;i<rim.length;i+=6){
      const [x,y]=rim[i],k=1.36+wear*.38;
      line(c,x,y,x*k-.06,y*k+.11,'#21160ce6',.054);
      line(c,x*k-.06,y*k+.11,x*k*1.25,y*k*1.23,'#0e0e0eb3',.038);
      line(c,x,y+.05,x*k-.05,y*k+.16,'#deb67a83',.026);
    }
    c.beginPath();c.moveTo(...rim[0]);
    for(const [x,y] of rim)c.lineTo(x,y);
    c.closePath();
    c.strokeStyle='#190f0aca';c.lineWidth=.21;c.stroke();
    c.strokeStyle='#755639';c.lineWidth=.078;c.stroke();
    c.clip();
    // Actuators remain aligned with the chassis, independent of the tear.
    c.rotate(-tilt);
    if((index===0&&wear>=.42)||(index===1&&wear>=.72)){
      // The first two gouges progressively reveal a louvred duct, a hydraulic
      // ram and an insulated cable. No part of the underlying rig is removed.
      c.fillStyle='#0c100f';c.fillRect(-1,-1,2,2);
      if(index===1)c.rotate(-Math.PI*.5);
      for(let j=-3;j<=3;j++){
        line(c,-1,j*.23,1,j*.23,'#4e4f49',.11);
        line(c,-1,j*.23-.04,1,j*.23-.04,'#8a9187',.023);
      }
      line(c,-.38,-1,-.28,1,'#131413',.37);
      line(c,-.38,-1,-.28,1,'#8d8a78',.23);
      line(c,-.34,-1,-.24,1,'#e1dfc4',.061);
      c.fillStyle='#384141';c.fillRect(-.53,.1,.4,.42);
      c.fillStyle='#a79675';c.fillRect(-.53,.1,.4,.057);
      c.beginPath();c.moveTo(.43,-1);c.bezierCurveTo(.83,-.08,-.06,-.31,.14,1);
      c.strokeStyle='#161513';c.lineWidth=.26;c.stroke();
      c.strokeStyle='#9f4b24';c.lineWidth=.105;c.stroke();
      c.strokeStyle='#dd9163';c.lineWidth=.027;c.stroke();
      const depth=c.createRadialGradient(.1,.18,.1,0,0,.95);
      depth.addColorStop(0,'#04040400');depth.addColorStop(.6,'#11080248');depth.addColorStop(1,'#0b0704fa');
      c.fillStyle=depth;c.fillRect(-1,-1,2,2);
      if(wear>.77)line(c,.56,-.39,.32,-.1,'#ffb962',.07);
    }else{
      const dent=c.createRadialGradient(.04,-.11,.05,0,0,.8);
      dent.addColorStop(0,'#090703fe');dent.addColorStop(.58,'#14110dde');dent.addColorStop(1,'#28190977');
      c.fillStyle=dent;c.fillRect(-1,-1,2,2);
      line(c,-.37,.19,.12,.33,'#634931',.092);
    }
    c.restore();
    // Only the bevels turned towards the light catch its highlights.
    for(let i=1;i<rim.length;i++){
      const [x,y]=rim[i-1],[u,v]=rim[i];
      if(u<x-.06)line(c,x,y,u,v,i%3?'#d6b983ac':'#f9ddad93',.036);
    }
    c.restore();
  }

  function paint(ctx,a,settings){
    const {actor:p,state:s,view={}}=a;
    if(!settings.damage||!a.machine||!p||!s||!(p.max>0)||!Number.isFinite(p.life))return;
    if(p.life>=p.max){damage.delete(p);return;}
    if(!(a.width>0&&a.height>0)||p.buffs?.cloak)return;
    const wear=clamp(1-p.life/p.max,0,1),frame=s.frame;
    let record=damage.get(p);
    if(!record||record.round!==s.round||record.frame>frame){
      record={round:s.round,marks:[]};damage.set(p,record);
    }
    record.frame=frame;
    const {marks}=record;
    const count=sites.filter(site=>wear>=site[0]).length;
    // Repairs close the newest perforations first. Existing marks remain in
    // actor space as the camera changes, sides swap or an assist returns.
    if(marks.length>count)marks.length=count;
    const age=frame-p.lastHit,recent=age>=0&&age<16;
    while(marks.length<count){
      const index=marks.length;
      let [,u,v]=sites[index];
      if(recent&&index===count-1){
        // Pass 8 locates hits at the defender's centre, not at a plate
        // socket. Use its move level to select a band on the facing side.
        const hit=s.events?.find(e=>e.type==='damage'&&e.frame===p.lastHit&&e.target===p.slot);
        if(hit){
          if(hit.slot==='low'||hit.slot==='specialDown')v=.27;
          else if(hit.slot==='specialUp')v=.7;
          u=clamp(u+.08,.28,.8);
        }
      }
      const mark=seat(ctx,a,u,v,marks);
      if(!mark)break;
      marks.push(mark);
    }
    if(!marks.length)return;
    const radius=clamp(Math.min(a.height,a.width)*(.038+.068*wear),2,35);
    ctx.save();ctx.globalCompositeOperation='source-atop';
    for(let i=0;i<marks.length;i++){
      scar(ctx,point(a,marks[i]),radius*(i===0?1:i===1?.79:.46),i,wear,a.face);
    }
    ctx.restore();
    if(view.reducedMotion)return;
    // Do not emit from an empty space when an animated plate leaves a gap.
    function visible(mark){
      const pt=point(a,mark);
      try{return ctx.getImageData(Math.floor(pt.x),Math.floor(pt.y),1,1).data[3]>=160?pt:null;}
      catch{return null;}
    }
    const sparks=recent&&!view.noFlash&&visible(marks[marks.length-1]);
    const smoke=wear>=.55&&visible(marks[0]);
    if(smoke||sparks)return {frame,age,wear,face:a.face,radius,smoke,sparks};
  }

  function emit(c,{frame,age,wear,face,radius,smoke,sparks}){
    c.save();
    const scale=clamp(radius*.085,.44,1.55);
    if(smoke){
      for(let i=0;i<7;i++){
        const f=(frame/86+i/7)%1;
        const x=smoke.x+scale*f*(17*Math.sin(f*5+i)-face*28),y=smoke.y-f*78*scale;
        const r=(7+20*f)*scale;
        const haze=c.createRadialGradient(x,y,0,x,y,r);
        haze.addColorStop(0,'#1c2021');haze.addColorStop(.53,'#49505599');haze.addColorStop(1,'#6e746e00');
        c.globalAlpha=(.28+.31*wear)*Math.sin(f*Math.PI);
        c.fillStyle=haze;c.fillRect(x-r,y-r,r*2,r*2);
      }
    }
    if(sparks){
      c.globalAlpha=(1-age/16)**1.5;
      for(let i=0;i<8;i++){
        const t=age+1,dx=face*(2.3+3.1*Math.cos(i*2.7)),dy=2.3+Math.sin(i*1.76)*3.6;
        const x=sparks.x+t*scale*dx,y=sparks.y+scale*t*(.17*t-dy);
        line(c,x,y,x-scale*dx*1.8,y+scale*(dy-.34*t)*1.8,i%3?'#ffc365':'#ff793d',1.45*scale);
      }
    }
    c.restore();
  }
  root.CQC_OPTIQUE_BLINDAGE=Object.freeze({paint,emit});
})(globalThis);
