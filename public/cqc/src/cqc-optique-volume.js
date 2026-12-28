/* Screen-space volumes and contact shading for the 1280 × 720 fighting plane.
 * Keep the HUD, VFX and painted background out of the coverage buffer. */
(function(root){
  'use strict';
  const W=1280,H=720,FLOOR=568;
  const unit=x=>Math.max(0,Math.min(1,x));
  const grids=[];
  let grid,optics,scene,lights,frame,stats;
  const black=new Uint32Array(new Uint8Array([0,0,0,255]).buffer)[0];
  const transmissionAt=Float64Array.from({length:256},(_,a)=>1-.92*a/255);

  function buffers(step){
    const w=W/step,h=H/step;
    const canvas=root.document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const image=ctx.createImageData(w,h);
    return {step,w,h,ctx,image,rgba:new Uint32Array(image.data.buffer),
      mask:new Uint8Array(w*h),feet:new Uint8Array(w),
      left:new Uint16Array(h),right:new Uint16Array(h),
      samplesX:new Int16Array(w*8),samplesY:new Int32Array(8),
      columns:new Uint8Array(w),rows:new Uint8Array(h),samplesMask:new Uint8Array(w)};
  }

  function begin(options,environment,context,stage,local){
    optics=options;scene=environment;
    const {state,view}=context;
    const tier=options.quality||0,step=[5,8,10][tier];
    grid=grids[tier]??=buffers(step);
    grid.mask.fill(0);grid.feet.fill(0);
    grid.columns.fill(0);grid.rows.fill(0);
    grid.minX=grid.w;grid.maxX=-1;grid.minY=grid.h;grid.maxY=-1;
    frame=view?.reducedMotion?0:(state?.frame||0);
    stats={step,taps:[8,5,3][tier],contacts:0,creases:0,lamps:0,flashes:0,actors:0};
    lights=[];
    if(!options.volumes)return;
    const floor=FLOOR+24;
    // The main beam starts at the light measured in the far painting.
    const x=scene.sx*W,y=scene.sy*H;
    const sweep=scene.indoor?Math.sin(frame*.009)*.088:0;
    lights.push({x,y,dx:(W*.5-x)*.46+sweep*W,dy:floor-y,
      radius:H*1.14,spread:scene.indoor?.32:.64,
      color:scene.sunlight,intensity:scene.beam*(scene.indoor?.68:.37)});
    if(options.sceneryDamage&&state){
      const lamps=root.CQC_DEGATS_DECOR?.lamps?.(state,view,stage)||[];
      for(const lamp of lamps){
        lights.push({...lamp,spread:.24,radius:420*Math.min(1.25,view?.zoom||1),intensity:.68});
        stats.lamps++;
      }
    }
    if(view?.noFlash||view?.reducedMotion)return;
    for(const l of local){
      if(stats.flashes===6)break;
      lights.push({...l,radius:l.radius*1.38});stats.flashes++;
    }
    // A burning tank lights its plume. Preserve combat lights first and
    // avoid counting the same detonation or the lamp a second time.
    if(!options.sceneryDamage||!state||stats.flashes===6)return;
    const flames=root.CQC_DEGATS_DECOR?.reflectors?.(state,view)||[];
    for(const l of flames){
      if(l.lamp||l.intensity<=0||local.some(s=>Math.hypot(s.x-l.x,s.y-l.y)<.2*Math.min(s.radius,l.radius)))continue;
      lights.push(l);
      if(++stats.flashes===6)break;
    }
  }

  // Read the complete low-resolution alpha before trimming. Weapons, loose
  // armor and shadows can extend far beyond the actor's nominal hurtbox.
  function actor(layer){
    const {ctx,image,mask,feet,w,h,step,left,right}=grid;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(layer.canvas,0,0,w,h);
    let sample;
    try{sample=ctx.getImageData(0,0,w,h).data;}
    catch{return;} // An external texture may disallow pixel reads.
    stats.actors++;
    let l=w,t=h,r=-1,b=-1;
    for(let y=0;y<h;y++){
      const row=y*w;
      let first=0,last=w-1;
      while(first<w&&!sample[4*(row+first)+3])first++;
      while(last>=first&&!sample[4*(row+last)+3])last--;
      left[y]=first;right[y]=last+1;
      if(first===w)continue;
      if(first<l)l=first;if(last>r)r=last;
      if(y<t)t=y;b=y;
    }
    if(r<l)return;
    const out=image.data;
    const floor=FLOOR/step;
    if(optics.occlusion){
      grid.rgba.fill(0);
      // Luminance differences estimate the relief inside one sprite. Coverage
      // already in the plane supplies proximity shading between two actors.
      for(let y=Math.max(t,1);y<=Math.min(b,h-2);y++){
        const heel=y>floor-6&&y<floor+2?unit(1-(floor-y)/5):0;
        const contact=24*unit(1-(floor-y)/9);
        const end=Math.min(w-1,right[y]);
        for(let x=Math.max(1,left[y]);x<end;x++){
          const i=y*w+x,j=i*4,a=sample[j+3];
          if(a<16)continue;
          if(heel)feet[x]=Math.max(feet[x],a*heel);
          const light=sample[j+1];
          const rise=(Math.max(0,sample[j-3]-light)+Math.max(0,sample[j+5]-light)+
            Math.max(0,sample[j-4*w+1]-light)+Math.max(0,sample[j+4*w+1]-light));
          const near=mask[i-1]+mask[i+1]+mask[i-w]+mask[i+w];
          const occ=Math.min(63,rise*.082+near*.032+contact);
          if(occ>=2)stats.creases++;
          out[j+3]=occ;
        }
      }
      layer.save();layer.globalCompositeOperation='source-atop';
      composite(layer,l,t,r,b);
      layer.restore();
    }
    // Merge after shading so the actor never occludes its own edges.
    for(let y=t;y<=b;y++){
      const row=y*w;
      if(left[y]===w)continue;
      grid.rows[y]=1;
      for(let x=left[y];x<right[y];x++){
        const i=row+x,a=sample[i*4+3];
        if(a>mask[i]){mask[i]=a;grid.columns[x]=1;}
      }
    }
    grid.minX=Math.min(grid.minX,l);grid.maxX=Math.max(grid.maxX,r);
    grid.minY=Math.min(grid.minY,t);grid.maxY=Math.max(grid.maxY,b);
  }

  // Include a transparent texel for linear filtering, plus a clean border
  // in the source canvas so interpolation cannot pick up the old sprite.
  function composite(layer,l,t,r,b){
    const {ctx,image,w,h,step}=grid;
    const x=Math.max(0,l-1),y=Math.max(0,t-1);
    const width=Math.min(w,r+2)-x,height=Math.min(h,b+2)-y;
    ctx.putImageData(image,0,0,x-1,y-1,width+2,height+2);
    layer.drawImage(ctx.canvas,x,y,width,height,x*step,y*step,width*step,height*step);
  }

  function contact(screen){
    const {ctx,image,feet,w,h,step}=grid;
    const pixels=image.data;
    if(grid.maxX<grid.minX)return;
    const line=Math.floor(FLOOR/step);
    const l=Math.max(2,grid.minX-2),r=Math.min(w-3,grid.maxX+2);
    grid.rgba.fill(0);
    for(let x=l;x<=r;x++){
      const weight=(feet[x-2]+2*feet[x-1]+3*feet[x]+2*feet[x+1]+feet[x+2])/9;
      if(!weight)continue;
      stats.contacts++;
      for(let row=line-2;row<=line+2;row++){
        const dy=((row+.5)*step-FLOOR)/12;
        pixels[4*(row*w+x)+3]=weight*.55*unit(1-dy*dy);
      }
    }
    if(!stats.contacts)return;
    // Cropping this draw shifts Chromium's linear interpolation at 5× and
    // 10×. Preserve the full-frame alignment of the original contact pass.
    if(screen.clip)ctx.putImageData(image,0,0,0,line-5,w,11);
    else ctx.putImageData(image,0,0);
    // Clip only the destination. Keeping the original transform preserves
    // sub-pixel coverage when the grid aligns between two rows of pixels.
    if(screen.clip){
      screen.save();screen.beginPath();
      screen.rect(0,(line-4)*step,w*step,8*step);screen.clip();
    }
    screen.drawImage(ctx.canvas,0,0,w,h,0,0,W,H);
    if(screen.clip)screen.restore();
  }

  function scatter(source){
    const {w,h,step,image,mask,minX,maxX,minY,maxY,samplesX,samplesY}=grid,pixels=image.data;
    const {x,y,radius,dx,dy,color,spread}=source;
    if(!(radius>0)||!source.intensity)return;
    const len=spread?Math.hypot(dx,dy):1;
    const ux=spread?dx/len:0,uy=spread?dy/len:0;
    const sx=x/step,sy=y/step,r=radius/step;
    const lo=Math.max(0,Math.floor(sx-r)),hi=Math.min(w,Math.ceil(sx+r));
    const top=Math.max(0,Math.floor(sy-r)),bottom=Math.min(h,Math.ceil(sy+r));
    const taps=stats.taps,inv=1/(taps+1);
    if(lo>=hi||top>=bottom)return;
    const masked=lo<=maxX&&hi>minX&&top<=maxY&&bottom>minY;
    // The sample coordinates separate into a column table and a row table.
    // Preserve the original operation order at integral texel boundaries.
    if(masked)for(let col=lo;col<hi;col++){
      let hits=0;
      const px=col+.5-sx;
      for(let t=1;t<=taps;t++){
        const xx=Math.floor(col+.5-px*t*inv);
        samplesX[col*taps+t-1]=xx;
        if(xx>=minX&&xx<=maxX&&grid.columns[xx])hits|=1<<(t-1);
      }
      grid.samplesMask[col]=hits;
    }
    // Integrate transmitted light towards the emitter, not just the alpha
    // of the receiving pixel. Leave some indirect light in the penumbra.
    for(let row=top;row<bottom;row++){
      if(spread&&row*step>FLOOR+24)break;
      const py=row+.5-sy;
      let rowHits=0;
      if(masked)for(let t=1;t<=taps;t++){
        const yy=Math.floor(row+.5-py*t*inv);
        if(yy>=minY&&yy<=maxY&&grid.rows[yy]){
          samplesY[t-1]=yy*w;rowHits|=1<<(t-1);
        }
      }
      const vapor=(.85+.15*Math.sin(row*step*.047+frame*.013))*(.55+scene.density*3);
      for(let col=lo;col<hi;col++){
        const px=col+.5-sx,dist2=px*px+py*py;
        if(dist2>=r*r)continue;
        let cone=1;
        if(spread){
          const forward=px*ux+py*uy;
          if(forward<0)continue;
          cone=unit(1-Math.abs(px*uy-py*ux)/(forward*spread+13/step));
          if(!cone)continue;
          cone=cone*cone*(3-2*cone)*unit((FLOOR+24-row*step)/68);
        }
        // A tap may meet alpha only if its row AND column are occupied.
        const hits=rowHits&grid.samplesMask[col];
        let transmission=1,integral=hits?0:taps;
        if(hits)for(let t=0;t<taps;t++){
          if(hits&(1<<t))transmission*=transmissionAt[mask[samplesY[t]+samplesX[col*taps+t]]];
          integral+=transmission;
        }
        const fade=1-Math.sqrt(dist2)/r;
        const power=source.intensity*vapor*cone*fade*(spread?112:145*fade)*(.75*transmission+.25*integral/taps);
        const j=(row*w+col)*4;
        for(let k=0;k<3;k++)pixels[j+k]+=color[k]*power;
      }
    }
  }

  function finish(screen){
    screen.save();
    if(optics.occlusion)contact(screen);
    if(optics.volumes){
      const {image,ctx}=grid;
      grid.rgba.fill(black);
      for(const source of lights)scatter(source);
      ctx.putImageData(image,0,0);
      screen.globalCompositeOperation='lighter';
      screen.drawImage(ctx.canvas,0,0,W,H);
    }
    screen.restore();
  }
  root.CQC_OPTIQUE_VOLUME=Object.freeze({begin,actor,finish,status:()=>({...stats})});
})(globalThis);
