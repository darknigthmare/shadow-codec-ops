/* Foot plants for the separated, weight-bearing legs of a registered
 * drawing. All distances are in the same 200-high space as the belt. */
(function(root){
  'use strict';
  const clips=new Map(),rest=new WeakMap();
  function register(sheets){
    for(const [sha,...rows] of sheets){
      let entries=clips.get(sha);
      if(!entries){entries=new Map();clips.set(sha,entries);}
      for(const row of rows)entries.set(row.slice(0,4).join(','),row);
    }
  }
  function link(hx,hy,kx,ky,ax,ay){
    const ux=kx-hx,uy=ky-hy,vx=ax-kx,vy=ay-ky;
    const branch=Math.sign(vx*uy-vy*ux);
    // The circle intersections use squared link lengths throughout.
    const a=ux*ux+uy*uy,b=vx*vx+vy*vy;
    if(!branch||a<196||b<196||uy<12||vy<12)return null;
    return {hx,hy,kx,ky,ax,ay,ux,uy,vx,vy,a,b,branch};
  }
  function lookup(frame){
    if(rest.has(frame))return rest.get(frame);
    if(frame?.rect?.length!==4||typeof frame.rect.join!=='function')return;
    const row=clips.get(frame.sha256)?.get(frame.rect.join(','));
    if(!row||row.length<16||row.length>22||row.length%2)return;
    const [,,w,h,level,fork,end,ay,x0,k0,y0,a0,x1,k1,y1,a1]=row;
    // The hip pivots sit six units under the overlapping fabric.
    const cut=Math.abs(level),hy=cut-6;
    if(!(w>0&&h>0&&cut>50&&cut<ay-26&&ay<=182&&a0<end&&end<a1))return;
    const rear=link(x0,hy,k0,y0,a0,ay),lead=link(x1,hy,k1,y1,a1,ay);
    const slope=(end-fork)/(ay-cut);
    if(!rear||!lead||Math.abs(slope)>1.65)return;
    // A diagonal seam can pass across a kneepad or a trouser fold.
    // Its slope is measured on the resting contour of this drawing.
    const angled=row.length%4===2;
    rear.seam=angled?row.at(-2)*.1:0;
    lead.seam=angled?row.at(-1)*.1:0;
    const caps=row.length>=20?row.slice(16,20):null;
    const rig={rear,lead,cut,ay,fork,slope,width:w*200/h,sign:Math.sign(level),caps};
    rest.set(frame,rig);
    return rig;
  }
  // The new knee is the intersection of circles around the translated
  // hip and the original ankle. Keep the bend of the reference drawing.
  function solve(p,x,y,out){
    const dx=p.ax-p.hx-x,dy=p.ay-p.hy-y,d=dx*dx+dy*dy;
    const t=.5*(1+(p.a-p.b)/d),z=p.a/d-t*t;
    if(!(z>.00001))return false;
    const h=p.branch*Math.sqrt(z);
    const ux=dx*t-dy*h,uy=dy*t+dx*h,vx=dx-ux,vy=dy-uy;
    const c=(p.ux*ux+p.uy*uy)/p.a,r=(p.vx*vx+p.vy*vy)/p.b;
    // Limit each link to about 9.6 degrees, the relative bend to 14.3
    // degrees and the knee excursion to six units under the tunic.
    if(c<.986||r<.986)return false;
    const s=(p.ux*uy-p.uy*ux)/p.a,q=(p.vx*vy-p.vy*vx)/p.b;
    if(c*r+s*q<.969||(vx-p.vx)**2+(vy-p.vy)**2>36)return false;
    if(out){out.c=c;out.s=s;out.r=r;out.q=q;}
    return true;
  }
  // Intersect a straight cut y=b+m*x with the empty corridor between
  // the legs. Only ink belonging to the current limb enters its turn.
  function strip(c,sample,rig,side,ox,oy,x,y,cos,sin,b,m,d,n){
    const {cut,fork,slope,width}=rig;
    let edge=100+side*(width*.5+2);
    let start=(fork+slope*(b-cut))/(1-slope*m);
    let end=(fork+slope*(d-cut))/(1-slope*n);
    // A sloped strip can end inside the cell. Close it at the
    // intersection so its far corners cannot paint a second triangle.
    if((side<0?rig.rear:rig.lead).seam&&m!==n){
      const cross=(d-b)/(m-n);
      if(b+edge*m>d+edge*n)edge=cross;
      if(b+start*m>d+end*n)start=end=cross;
    }
    c.save();
    c.translate(ox+x,oy+y);c.rotate(Math.atan2(sin,cos));c.translate(-ox,-oy);
    c.beginPath();
    c.moveTo(edge,b+edge*m);c.lineTo(start,b+start*m);
    c.lineTo(end,d+end*n);c.lineTo(edge,d+edge*n);
    c.closePath();c.clip();
    if(rig.caps){
      // A crouched thigh can pass over air between the legs. Only
      // rotate the fabric that continues into this leg at the cut.
      const k=side<0?0:2;
      c.beginPath();c.rect(98-width*.5,cut-.28,width+4,205-cut);
      c.rect(rig.caps[k],cut-8,rig.caps[k+1]-rig.caps[k],9);c.clip();
    }
    const upper=oy<rig.ay;
    sample(false,false,false,side<0?(upper?'R':'S'):(upper?'U':'D'));c.restore();
  }
  function leg(c,sample,rig,side,p,f,x,y){
    const {hx,hy,kx,ky,ax,ay}=p,{c:co,s,r,q}=f;
    // Both cuts converge on the moved knee and share its angle
    // bisector. The upper and lower boundaries stay horizontal.
    const mid=(q*co-s*r)/(1+r*co+q*s);
    const top=(p.seam+mid)/(1-p.seam*mid);
    const low=(p.seam-mid)/(1+p.seam*mid);
    strip(c,sample,rig,side,hx,hy,x,y,co,s,
      hy+(rig.cut-hy-.72+s*hx)/co,-s/co,ky+.72-top*kx,top);
    strip(c,sample,rig,side,ax,ay,0,0,r,q,
      ky-.72-low*kx,low,ay+(.72+q*ax)/r,-q/r);
  }
  // The destination seam follows the torso. Where a tool nearly touches
  // the belt, also mask the original drawing before translating the hips.
  function belt(c,width,body){
    const [x,y,r,seam]=body,left=98-width*.5,right=200-left;
    c.beginPath();
    if(seam?.length){
      c.moveTo(left,seam[1]);
      for(let i=0;i<seam.length;i+=2)c.lineTo(seam[i],seam[i+1]);
      c.lineTo(right,seam.at(-1));c.lineTo(right,202);c.lineTo(left,202);c.closePath();
    }else c.rect(left,y,width+4,203-y);
    c.rect(x-r,y-8,2*r,16);c.clip();
  }
  function prepare(frame,model,velocity,lean,fall,pose){
    if(model?.kind!=='roll'||Array.isArray(model.body?.[3]?.[0])||!Number.isFinite(lean)||
       !Number.isFinite(fall)||!Number.isFinite(velocity?.tilt)||pose?.reducedMotion||
       pose?.motion===false||pose?.ko||pose?.getup||pose?.jump||pose?.evade||pose?.dodge)return;
    const rig=lookup(frame);
    if(!rig||rig.sign!==model.sign)return;
    const {rear,lead,cut,ay,width}=rig;
    const span=Math.min(4.5,(lead.ax-rear.ax)*.052);
    let x=Math.max(-span,Math.min(span,lean*27+velocity.tilt*.22));
    let y=Math.max(Math.abs(x)*.56,Math.min(4,fall*.86));
    const distance=Math.hypot(x,y);
    if(!(distance>.0001))return;
    // Find the travel allowed by both legs in this direction. Approach
    // that limit smoothly so a heavier follow-through still has room.
    let lo=0,hi=6/distance;
    for(let i=0;i<9;i++){
      const k=(lo+hi)*.5;
      if(solve(rear,x*k,y*k)&&solve(lead,x*k,y*k))lo=k;
      else hi=k;
    }
    const gain=lo/Math.sqrt(1+lo*lo);
    x*=gain;y*=gain;
    const back={},front={};
    if(!gain||!solve(rear,x,y,back)||!solve(lead,x,y,front))return;
    return {x,y,paint(c,sample){
      c.save();c.translate(x,y);
      if(rig.caps&&model.body)belt(c,width,model.body);
      c.beginPath();c.rect(98-width*.5,-4,width+4,cut+4.72);c.clip();sample(false,false,false,'B');c.restore();
      leg(c,sample,rig,-1,rear,back,x,y);
      leg(c,sample,rig,1,lead,front,x,y);
      // One identity sampling of both boots. No scale, translation,
      // rotation or filtering change reaches either sole.
      c.save();c.beginPath();c.rect(98-width*.5,ay-.72,width+4,204-ay);
      c.clip();sample(false,false,false,'F');c.restore();
    }};
  }
  root.CQC_TRANSFERT=Object.freeze({register,prepare});
})(globalThis);
