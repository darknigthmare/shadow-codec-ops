/* Rigid links are drawn about physical bearings. The same geometry is used in
 * the layout checks and the renderer. Coordinates refer to the unmirrored art. */
(function(root){
  'use strict';
  const tau=Math.PI*2;
  const unit=t=>Math.max(0,Math.min(1,t));
  const ease=t=>unit(t)**2*(3-2*unit(t));
  function mount(ctx,image,x,y,px,py,scale,angle=0,mirror=1){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale*mirror,scale);
    ctx.drawImage(image,-px,-py);
    ctx.restore();
  }
  function axle(ctx,image,a,b,pin,scale,mirror=1){
    const phi=Math.atan2(b.y-a.y,b.x-a.x);
    const raw=Math.atan2(pin[3]-pin[1],(pin[2]-pin[0])*mirror);
    mount(ctx,image,a.x,a.y,pin[0],pin[1],scale,phi-raw,mirror);
  }
  // An outward normal selects the assembly branch at each knee. Segment lengths
  // are constant. The foot targets are calculated before rotating either link.
  function knee(a,b,upper,lower,branch){
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.001,Math.hypot(dx,dy));
    const u=(upper*upper-lower*lower+d*d)/(2*d);
    const v=branch*Math.sqrt(Math.max(0,upper*upper-u*u));
    return {x:a.x+(dx*u-dy*v)/d,y:a.y+(dy*u+dx*v)/d};
  }
  function segment(ctx,a,b,width,color){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();
    ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  function ram(ctx,a,b,width){
    const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx));ctx.lineCap='butt';
    const bar=(start,end,r,tones)=>{
      const g=ctx.createLinearGradient(0,-r,0,r);
      tones.forEach((v,i)=>g.addColorStop(i/(tones.length-1),v));
      ctx.fillStyle=g;ctx.fillRect(start,-r,end-start,r*2);
    };
    bar(0,L,width*.29,['#130e10','#4f4641','#e6d9cd','#8a8584','#37302d','#131115']);
    bar(0,L*.55,width*.49,['#160f10','#51463a','#8e804d','#554e35','#383225','#181615']);
    bar(L*.48,L*.58,width*.51,['#141111','#89817b','#352e2b','#161417']);
    ctx.restore();
  }
  function impulse(p){
    if(p.still||p.dead)return 0;
    if(p.stroke)return p.stroke.impulse;
    if(p.windup)return -.32*ease(p.windup);
    if(p.strike)return 1.32*ease(Math.min(1,p.strike*1.35))-.32;
    return p.recover?1-ease(p.recover):0;
  }
  // Alternating support and swing. With the body moving by dx the planted pad
  // moves by -dx in local space. The swing rejoins at the same relative velocity.
  function step(p,side,stride,lift){
    if(p.walk==null||p.still||p.dead)return {x:0,y:0,planted:true};
    const cycle=(p.walk/tau+.25+side*.5)%1;
    const t=cycle<0?cycle+1:cycle;
    const swing=t>.5, f=2*t-1;
    const x=(.25-t+(swing?ease(f):0))*stride*p.direction;
    const y=swing?-lift*Math.sin(Math.PI*f)**2*ease(Math.abs(p.walk)*1.5):0;
    // Land the elevated pair first. Then return the other pair with a short step.
    const recover=unit((p.settle||0)*2-(swing?0:1));
    return {x:x*(1-ease(recover)),y:y*(1-ease(recover))-Math.abs(x)*.24*Math.sin(Math.PI*recover),planted:!swing&&recover===0};
  }
  function lamp(ctx,x,y,r,color,strength){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.28,color+'99');g.addColorStop(1,color+'00');
    ctx.save();ctx.globalAlpha*=strength;ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  }
  root.VeilbreakJoints=Object.freeze({mount,axle,knee,segment,ram,impulse,step,lamp,ease});
})(globalThis);
