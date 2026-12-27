/* Screen-space volumes and contact shading for the 1280 × 720 fighting plane.
 * Keep the HUD, VFX and painted background out of the coverage buffer. */
(function(root){
  'use strict';
  const W=1280,H=720,FLOOR=568;
  const unit=x=>Math.max(0,Math.min(1,x));
  let grid,optics,scene,lights,frame,stats;

  function buffers(step){
    const w=W/step,h=H/step;
    const canvas=root.document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    return {step,w,h,ctx,image:ctx.createImageData(w,h),mask:new Uint8Array(w*h),feet:new Uint8Array(w)};
  }

  function begin(options,environment,context,stage,local){
    optics=options;scene=environment;
    const {state,view}=context;
    const tier=options.quality||0,step=[5,8,10][tier];
    if(grid?.step!==step)grid=buffers(step);
    grid.mask.fill(0);grid.feet.fill(0);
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
      const lamps=root.CQC_DEGATS_DECOR?.lamps(state,view,stage)||[];
      for(const lamp of lamps){
        lights.push({...lamp,spread:.24,radius:420*Math.min(1.25,view?.zoom||1),intensity:.68});
        stats.lamps++;
      }
    }
    if(!view?.noFlash&&!view?.reducedMotion)for(const l of local.slice(0,6)){
      lights.push({...l,radius:l.radius*1.38});stats.flashes++;
    }
  }

  function actor(layer){
    const {ctx,image,mask,feet,w,h,step}=grid;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(layer.canvas,0,0,w,h);
    let sample;
    try{sample=ctx.getImageData(0,0,w,h).data;}
    catch{return;} // An external texture may disallow pixel reads.
    stats.actors++;
    const out=image.data;
    const floor=FLOOR/step;
    if(optics.occlusion){
      out.fill(0);
      // Luminance differences estimate the relief inside one sprite. Coverage
      // already in the plane supplies proximity shading between two actors.
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const i=y*w+x,j=i*4,a=sample[j+3];
        if(a<16)continue;
        if(y>floor-6&&y<floor+2)feet[x]=Math.max(feet[x],a*unit(1-(floor-y)/5));
        const l=sample[j+1];
        const rise=(Math.max(0,sample[j-3]-l)+Math.max(0,sample[j+5]-l)+
          Math.max(0,sample[j-4*w+1]-l)+Math.max(0,sample[j+4*w+1]-l));
        const near=mask[i-1]+mask[i+1]+mask[i-w]+mask[i+w];
        const occ=Math.min(63,rise*.082+near*.032+24*unit(1-(floor-y)/9));
        if(occ>=2)stats.creases++;
        out[j+3]=occ;
      }
      ctx.putImageData(image,0,0);
      layer.save();layer.globalCompositeOperation='source-atop';
      layer.drawImage(ctx.canvas,0,0,W,H);layer.restore();
    }
    for(let i=0;i<mask.length;i++)mask[i]=Math.max(mask[i],sample[i*4+3]);
  }

  function contact(screen){
    const {ctx,image,feet,w,h,step}=grid;
    const pixels=image.data;
    pixels.fill(0);
    for(let x=2;x<w-2;x++){
      const weight=(feet[x-2]+2*feet[x-1]+3*feet[x]+2*feet[x+1]+feet[x+2])/9;
      if(!weight)continue;
      stats.contacts++;
      const line=Math.floor(FLOOR/step);
      for(let row=line-2;row<=line+2;row++){
        const dy=((row+.5)*step-FLOOR)/12;
        pixels[4*(row*w+x)+3]=weight*.55*unit(1-dy*dy);
      }
    }
    if(!stats.contacts)return;
    ctx.putImageData(image,0,0);
    screen.drawImage(ctx.canvas,0,0,w,h,0,0,W,H);
  }

  function scatter(source){
    const {w,h,step,image,mask}=grid,pixels=image.data;
    const {x,y,radius,dx,dy,color,spread}=source;
    if(!(radius>0)||!source.intensity)return;
    const len=spread?Math.hypot(dx,dy):1;
    const ux=spread?dx/len:0,uy=spread?dy/len:0;
    const sx=x/step,sy=y/step,r=radius/step;
    const lo=Math.max(0,Math.floor(sx-r)),hi=Math.min(w,Math.ceil(sx+r));
    const top=Math.max(0,Math.floor(sy-r)),bottom=Math.min(h,Math.ceil(sy+r));
    const taps=stats.taps,inv=1/(taps+1);
    // Integrate transmitted light towards the emitter, not just the alpha
    // of the receiving pixel. Leave some indirect light in the penumbra.
    for(let row=top;row<bottom;row++){
      const py=row+.5-sy;
      const vapor=(.85+.15*Math.sin(row*step*.047+frame*.013))*(.55+scene.density*3);
      for(let col=lo;col<hi;col++){
        const px=col+.5-sx,dist2=px*px+py*py;
        if(dist2>=r*r)continue;
        let cone=1;
        if(spread){
          const forward=px*ux+py*uy;
          if(forward<0||row*step>FLOOR+24)continue;
          cone=unit(1-Math.abs(px*uy-py*ux)/(forward*spread+13/step));
          if(!cone)continue;
          cone=cone*cone*(3-2*cone)*unit((FLOOR+24-row*step)/68);
        }
        let transmission=1,integral=0;
        for(let t=1;t<=taps;t++){
          const xx=Math.floor(col+.5-px*t*inv),yy=Math.floor(row+.5-py*t*inv);
          if(xx>=0&&xx<w&&yy>=0&&yy<h)transmission*=1-.92*mask[yy*w+xx]/255;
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
      image.data.fill(0);
      for(let i=3;i<image.data.length;i+=4)image.data[i]=255;
      for(const source of lights)scatter(source);
      ctx.putImageData(image,0,0);
      screen.globalCompositeOperation='lighter';
      screen.drawImage(ctx.canvas,0,0,W,H);
    }
    screen.restore();
  }
  root.CQC_OPTIQUE_VOLUME=Object.freeze({begin,actor,finish,status:()=>({...stats})});
})(globalThis);
