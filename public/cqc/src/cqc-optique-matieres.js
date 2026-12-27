/* Material maps derived from the actor's current, already posed silhouette.
 * Both renderers use the same maps. No changes to the source atlas or pose. */
(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  let heights=new Uint8Array(0),map=new Uint8ClampedArray(0);

  // The byte map packs the XY normal, metallic weight and skin coverage.
  // Alpha borders round away from the viewer. Interior relief comes from
  // luminance gradients, with less relief and specularity on skin and fabric.
  function maps(data,w,h,actor,left,top){
    if(heights.length<w*h){
      heights=new Uint8Array(w*h);
      map=new Uint8ClampedArray(w*h*4);
    }
    const machine=actor.machine;
    const armed=/gun|pistol|rifle|sniper|rail|blade|knife|sword|cannon|rocket|rod|firearm|lance|spear|smg|hammer|baton/i.test(actor.weapon);
    const scale=actor.height||h,face=actor.face||1;
    const x0=actor.x-left,y0=actor.y-top;
    for(let i=0;i<w*h;i++){
      const n=i*4;
      heights[i]=(data[n]*54+data[n+1]*183+data[n+2]*19)*data[n+3]>>>16;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x,n=i*4;
      if(!data[n+3]){map[n]=map[n+1]=128;map[n+2]=map[n+3]=0;continue;}
      const r=data[n],g=data[n+1],b=data[n+2];
      const warm=r>g+8&&g>b+3&&r>b+21&&r<2.1*g&&r>60;
      const skin=!machine&&warm&&(y0-y)>.28*scale;
      const outboard=armed&&(x-x0)*face>.13*scale&&(y0-y)>.17*scale;
      const neutral=Math.max(r,g,b)-Math.min(r,g,b)<27;
      const metal=skin?0:machine?225:actor.armored?185:outboard?215:
        neutral&&g>122?110:b>r+6&&b>g&&g>58?70:14;
      const strength=skin?.0023:.003+metal*.000009;
      const dx=((x?heights[i-1]:0)-(x+1<w?heights[i+1]:0))*strength;
      const dy=((y?heights[i-w]:0)-(y+1<h?heights[i+w]:0))*strength;
      const k=127/Math.sqrt(1+dx*dx+dy*dy);
      map[n]=128+dx*k;map[n+1]=128+dy*k;
      map[n+2]=metal;map[n+3]=skin?255:0;
    }
    return map;
  }

  // Read only the actor layer. A translucent cloak keeps its exact alpha.
  function shade(ctx,actor,scene,options,lights){
    if(!options.materials&&!options.reflections&&!lights.length)return;
    const w=ctx.canvas.width,h=ctx.canvas.height;
    const height=actor.height||h;
    const span=Math.max(height*1.12,(actor.width||0)*.8);
    const x=Number.isFinite(actor.x)?actor.x:w/2, y=Number.isFinite(actor.y)?actor.y:h;
    const left=clamp(Math.floor(x-span),0,w),top=clamp(Math.floor(y-1.42*height),0,h);
    const width=clamp(Math.ceil(x+span),0,w)-left;
    const bottom=clamp(Math.ceil(y+height*.48),0,h);
    if(width<=0||bottom<=top)return;
    let image;
    try{image=ctx.getImageData(left,top,width,bottom-top);}
    catch{ return; } // A cross-origin image may still be drawn normally.
    const data=image.data;
    const surface=maps(data,width,bottom-top,actor,left,top);
    const sunX=(scene.sx*w-x)/w,sunY=(scene.sy*h-y+height*.42)/h;
    const inv=1/Math.hypot(sunX,sunY,.62);
    const lightX=sunX*inv,lightY=sunY*inv,lightZ=.62*inv;
    const env=scene.environment;
    for(let j=0;j<bottom-top;j++)for(let i=0;i<width;i++){
      const n=4*(j*width+i);
      if(!data[n+3])continue;
      const px=left+i,py=top+j;
      const nx=(surface[n]-128)/127,ny=(surface[n+1]-128)/127;
      const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
      const metal=surface[n+2]/255,skin=surface[n+3]/255;
      const cosine=nx*lightX+ny*lightY+nz*lightZ;
      let red=0,green=0,blue=0,gain=1;
      if(options.materials){
        const diffuse=cosine-lightZ;
        gain+=diffuse*(.45+.32*metal-.22*skin);
        const sheen=clamp((cosine-.7)*3.33,0,1);
        const specular=sheen*sheen*(7+40*metal);
        red=specular*scene.sunlight[0];green=specular*scene.sunlight[1];blue=specular*scene.sunlight[2];
      }
      if(options.reflections&&metal>.1){
        // Reflect the stage, never the HUD, in a view-facing polished surface.
        // Screen position and normal change independently as a joint rotates.
        const u=clamp(Math.floor((px/w+nx*nz)*32),0,31);
        const v=clamp(Math.floor((py/h+ny*nz)*14),0,13);
        const k=4*(v*32+u);
        const amount=metal*(.14+.32*(1-nz));
        gain-=amount*.64;
        red+=amount*(env?.[k]??scene.tint[0]*255);
        green+=amount*(env?.[k+1]??scene.tint[1]*255);
        blue+=amount*(env?.[k+2]??scene.tint[2]*255);
      }
      for(let l=0;l<lights.length;l++){
        const light=lights[l],dx=(light.x-px)/light.radius,dy=(light.y-py)/light.radius;
        const falloff=1-dx*dx-dy*dy;
        if(falloff<=0)continue;
        const incidence=options.materials?Math.max(0,(nx*dx+ny*dy+nz*.32)/Math.sqrt(1.1024-falloff)):.7;
        const power=light.intensity*falloff*falloff*(27+incidence*(65+metal*62));
        red+=power*light.color[0];green+=power*light.color[1];blue+=power*light.color[2];
      }
      data[n]=data[n]*gain+red;data[n+1]=data[n+1]*gain+green;data[n+2]=data[n+2]*gain+blue;
    }
    ctx.putImageData(image,left,top);
  }

  function wet(stage,art){
    if(typeof stage.wet==='boolean')return stage.wet;
    const weather=art?.weather?.type||stage.weather?.type||stage.weather;
    const info=art?.legacyVisualDefinition||stage.legacyVisualDefinition||stage;
    return /rain|storm|spray/.test(weather)||/rain|storm|spray/.test(info.weather)||
      /(^|_)rain($|_)|flooded|wet_deck|tanker_deck/.test(stage.id);
  }

  // Mirror the isolated bodies across the contact line. Airborne actors
  // separate from their reflections by the same foreshortened jump height.
  const floor=568, depth=152, factor=.54;
  let mirror;
  function reflect(layer){
    if(!mirror){
      const canvas=root.document.createElement('canvas');
      canvas.width=1280;canvas.height=depth;mirror=canvas.getContext('2d');
    }
    mirror.save();
    mirror.setTransform(1,0,0,-factor,0,floor*factor);
    mirror.drawImage(layer.canvas,0,0);
    mirror.restore();
  }
  function water(ctx,lights){
    if(!mirror)return;
    mirror.save();
    for(const light of lights){
      const y=(floor-light.y)*factor;
      if(y<0||y>depth)continue;
      mirror.save();
      mirror.translate(light.x,y);mirror.scale(1,factor);
      const glow=mirror.createRadialGradient(0,0,0,0,0,light.radius);
      glow.addColorStop(0,'rgba('+light.color.map(v=>Math.round(v*255)).join(',')+','+light.intensity+')');
      glow.addColorStop(1,'transparent');
      mirror.fillStyle=glow;mirror.fillRect(-light.radius,-light.radius,2*light.radius,2*light.radius);
      mirror.restore();
    }
    mirror.globalCompositeOperation='destination-in';
    const fade=mirror.createLinearGradient(0,0,0,depth);
    fade.addColorStop(0,'rgba(0,0,0,.49)');
    fade.addColorStop(.58,'rgba(0,0,0,.22)');
    fade.addColorStop(1,'transparent');
    mirror.fillStyle=fade;mirror.fillRect(0,0,1280,depth);mirror.restore();
    // Stable ripples. Movement is driven by the reflected bodies, not a clock.
    for(let y=0;y<depth;y+=4){
      const dx=(Math.sin(y*1.72)+Math.cos(y*.49))*y/72;
      ctx.drawImage(mirror.canvas,0,y,1280,4,dx,floor+y,1280,4);
    }
    mirror.clearRect(0,0,1280,depth);
  }

  root.CQC_OPTIQUE_MATIERES=Object.freeze({shade,wet,reflect,water});
})(globalThis);
