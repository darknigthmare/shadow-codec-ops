/* Material maps derived from the actor's current, already posed silhouette.
 * Both renderers use the same maps. No changes to the source atlas or pose. */
(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const maxBytes=12*1024*1024,maxEntries=12,poses=[];
  let bytes=0,hits=0,relit=0,misses=0,evictions=0,quality=0,skinPixels=0;
  let rejected=0,submitted=0,reusedRows=0;
  let heights=new Uint8Array(0),irradiance=new Uint8ClampedArray(0);
  const status=()=>({hits,relit,misses,entries:poses.length,bytes,maxBytes,maxEntries,evictions,quality,skinPixels,rejected,submitted,reusedRows});

  // Trim the transparent margins. Integer translation can reuse a pose, but
  // clipping, subpixel resampling, a turn or a new silhouette cannot.
  function bounds(data,w,h){
    let left=w,right=0,top=h,bottom=0;
    for(let y=0;y<h;y++){
      const row=y*w;
      let a=0,b=w;
      while(a<w&&!data[(row+a)*4+3])a++;
      if(a===w)continue;
      while(!data[(row+b-1)*4+3])b--;
      left=Math.min(left,a);right=Math.max(right,b);top=Math.min(top,y);bottom=y+1;
    }
    return bottom?{left,top,w:right-left,h:bottom-top}:null;
  }

  function matches(raw,src,start,stride,w,h){
    for(let y=0;y<h;y++){
      const row=start+y*stride;
      for(let x=0;x<w;x++)if(raw[y*w+x]!==src[row+x])return false;
    }
    return true;
  }

  // Reduced light maps already occupy a contiguous buffer. A single
  // copy also avoids allocating short-lived typed views for every row.
  function copyCrop(dest,src,start,stride,w,h){
    if(stride===w){
      dest.set(!start&&dest.length===src.length?src:src.subarray(start,start+dest.length));
      return;
    }
    for(let y=0;y<h;y++){
      const row=start+y*stride;
      dest.set(src.subarray(row,row+w),y*w);
    }
  }

  function pose(data,stride,area,actor,x0,y0,height){
    const {w,h}=area,start=area.top*stride+area.left;
    const src=new Uint32Array(data.buffer,data.byteOffset,data.length/4);
    const surfaces=root.CQC_OPTIQUE_SURFACES;
    const profile=surfaces?.profile(actor);
    const key=JSON.stringify([w,h,x0,y0,height,actor.face,profile?.key,actor.uid??actor.fighter?.uid,
      actor.costume??actor.fighter?.costume,actor.pose,actor.weapon,actor.armored,actor.machine]);
    // The key only shortlists candidates. Compare every RGBA pixel before
    // reuse, including alpha and equipment drawn over the same base pose.
    for(let i=poses.length-1;i>=0;i--){
      const p=poses[i];
      if(p.key!==key||!matches(p.raw,src,start,stride,w,h))continue;
      hits++;
      poses.splice(i,1);poses.push(p);
      return p;
    }
    misses++;
    const raw=new Uint32Array(w*h);
    copyCrop(raw,src,start,stride,w,h);
    const p=maps(new Uint8ClampedArray(raw.buffer),w,h,actor,x0,y0,height,profile,surfaces);
    p.key=key;p.raw=raw;
    p.size=raw.byteLength+p.map.byteLength+p.rough.byteLength+p.thickness.byteLength+p.skin.byteLength+p.rows.byteLength;
    if(p.size<=maxBytes){
      while(poses.length>=maxEntries||bytes+p.size>maxBytes){
        const old=poses.shift();
        root.CQC_OPTIQUE_GPU?.release(old);
        bytes-=old.size;evictions++;
      }
      poses.push(p);bytes+=p.size;
    }
    return p;
  }

  // The byte map packs the XY normal, metallic weight and skin coverage.
  // Alpha borders round away from the viewer. Interior relief comes from
  // luminance gradients, with less relief and specularity on skin and fabric.
  function maps(data,w,h,actor,x0,y0,scale,base,surfaces){
    const profile=base&&(surfaces.calibrate?.(base,data,w,h,x0,y0,scale)??base);
    const sample=surfaces?.sample;
    if(heights.length<w*h)heights=new Uint8Array(w*h);
    const map=new Uint8ClampedArray(w*h*4),rough=new Uint8Array(w*h),thickness=new Uint8Array(w*h);
    const rows=new Uint16Array(h*4);
    let count=0;
    const machine=actor.machine;
    const armed=/gun|pistol|rifle|sniper|rail|blade|knife|sword|cannon|rocket|rod|firearm|lance|spear|smg|hammer|baton/i.test(actor.weapon);
    const face=actor.face||1;
    for(let i=0;i<w*h;i++){
      const n=i*4;
      heights[i]=(data[n]*54+data[n+1]*183+data[n+2]*19)*data[n+3]>>>16;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x,n=i*4;
      if(!data[n+3])continue;
      const r=data[n],g=data[n+1],b=data[n+2];
      let metal,skin,relief=128;
      if(profile){
        const value=sample(profile,(x-x0)*face/scale,(y0-y)/scale,r,g,b);
        metal=value&255;skin=machine?0:(value>>>8)&255;
        rough[i]=(value>>>16)&255;relief=value>>>24;
      }else{
        const warm=r>g+8&&g>b+3&&r>b+21&&r<2.1*g&&r>60;
        skin=!machine&&warm&&(y0-y)>.28*scale?255:0;
        const outboard=armed&&(x-x0)*face>.13*scale&&(y0-y)>.17*scale;
        const neutral=Math.max(r,g,b)-Math.min(r,g,b)<27;
        metal=skin?0:machine?225:actor.armored?185:outboard?215:
          neutral&&g>122?110:b>r+6&&b>g&&g>58?70:14;
        rough[i]=128;
      }
      const row=y*4;
      if(!rows[row+1])rows[row]=x;
      rows[row+1]=x+1;
      if(metal>25){
        if(!rows[row+3])rows[row+2]=x;
        rows[row+3]=x+1;
      }
      const strength=(skin?.0023:.003+metal*.000009)*relief/128;
      const dx=((x?heights[i-1]:0)-(x+1<w?heights[i+1]:0))*strength;
      const dy=((y?heights[i-w]:0)-(y+1<h?heights[i+w]:0))*strength;
      const k=127/Math.sqrt(1+dx*dx+dy*dy);
      map[n]=128+dx*k;map[n+1]=128+dy*k;
      map[n+2]=metal;map[n+3]=skin;
      if(skin){
        count++;
        thickness[i]=1+Math.min(254,x?thickness[i-1]:0,y?thickness[i-w]:0);
      }
    }
    // A two-pass distance to the skin boundary approximates thickness in
    // screen space. A glove, gap or sleeve is a new boundary.
    const skin=new Uint32Array(count);
    if(count)for(let i=w*h-1;i>=0;i--){
      if(!thickness[i])continue;
      thickness[i]=Math.min(thickness[i],1+(i%w<w-1?thickness[i+1]:0),1+(i+w<w*h?thickness[i+w]:0));
      skin[--count]=i;
    }
    return {map,rough,thickness,skin,rows};
  }

  // Diffuse current incident light inside the skin mask, never the atlas.
  // Red travels farther than blue. Thin areas also transmit more light.
  function diffuse(data,stride,area,p,height){
    const {w,left,top}=area,steps=[-1,1,-w,w];
    const directions=quality===2?2:4,taps=quality===0?2:1;
    const scale=Math.max(3,height*.032);
    for(let n=0;n<p.skin.length;n++){
      const i=p.skin[n],x=i%w,j=i*3;
      const pixel=4*((top+Math.floor(i/w))*stride+left+x);
      let r=irradiance[j],g=irradiance[j+1],b=irradiance[j+2],weight=1;
      for(let d=0;d<directions;d++)for(let k=1;k<=taps;k++){
        if((d===0&&k>x)||(d===1&&x+k>=w))break;
        const q=i+steps[d]*k;
        if(!p.thickness[q])break;
        const amount=p.map[q*4+3]/(255*k);
        r+=irradiance[q*3]*amount;g+=irradiance[q*3+1]*amount;b+=irradiance[q*3+2]*amount;
        weight+=amount;
      }
      const coverage=p.map[i*4+3]/255;
      const thin=Math.max(0,1-(p.thickness[i]-1)/scale);
      data[pixel]+=coverage*((r/weight-irradiance[j])*.31+r/weight*thin*.115);
      data[pixel+1]+=coverage*((g/weight-irradiance[j+1])*.16+g/weight*thin*.043);
      data[pixel+2]+=coverage*((b/weight-irradiance[j+2])*.07+b/weight*thin*.016);
    }
  }

  // Only the CPU path reaches this cache. Raw pose matching already verified
  // every pixel. Screen position and all lighting inputs must also agree.
  // A changing palette invalidates even the sections outside local lights.
  function baseline(p,stamp,env,image){
    if(!stamp||!p.shaded||p.stamp!==stamp)return null;
    if(env)for(let i=0;i<env.length;i++)if(env[i]!==p.colors[i])return null;
    return new Uint32Array(image.data.buffer,image.data.byteOffset,image.data.length/4);
  }
  function reuse(p,dest,width,area){
    if(width===area.w)dest.set(p.shaded,area.top*width);
    else for(let i=0;i<area.h;i++)
      dest.set(p.shaded.subarray(i*area.w,(i+1)*area.w),(area.top+i)*width+area.left);
    relit++;
  }
  function retain(p,stamp,env,image,width,area){
    const len=env?.length||0;
    const more=(p.shaded?0:p.raw.byteLength)+len-(p.colors?.length||0);
    if(bytes+more>maxBytes||p.size>maxBytes)return;
    if(p.colors?.length!==len)p.colors=new Uint8Array(len);
    if(env)p.colors.set(env);
    p.shaded??=new Uint32Array(p.raw.length);
    p.stamp=stamp;bytes+=more;p.size+=more;
    const source=new Uint32Array(image.data.buffer,image.data.byteOffset,image.data.length/4);
    copyCrop(p.shaded,source,area.top*width+area.left,width,area.w,area.h);
  }

  // Each cached row stores half-open spans for opaque pixels and metal.
  // Leave one texel of guard space around the light disk for float uniforms.
  // This is a conservative rejection test, never a new visibility threshold.
  function touches(light,rows,x,y,h,metal){
    const r=light.radius+1,cx=light.x-x,cy=light.y-y;
    const start=Math.max(0,Math.floor(cy-r)),end=Math.min(h,Math.ceil(cy+r));
    const offset=metal?2:0;
    for(let j=start;j<end;j++){
      const n=j*4+offset,right=rows[n+1];
      if(!right)continue;
      const dx=Math.max(rows[n]-cx,cx-right+1,0),dy=cy-j;
      if(dx*dx+dy*dy<r*r)return true;
    }
    return false;
  }

  // Local lights are radial. For the Canvas path the horizontal distances
  // repeat down a column, and the vertical distance repeats across a row.
  // Keep the original division and subtraction order at the light boundary.
  let distances=new Float64Array(0);
  const sources=[],active=[];
  function prepareLights(lights,direct,x,y,w){
    const count=lights.length;
    if(distances.length<count*w*2)distances=new Float64Array(count*w*2);
    for(let l=0;l<count;l++){
      const light=lights[l],r=light.radius;
      const s=sources[l]??={};
      s.x=Math.max(0,Math.floor(light.x-r-x));s.end=Math.min(w,Math.ceil(light.x+r-x));
      s.r=r;s.y=light.y;s.top=y;s.offset=2*w*l;
      s.color=light.color;s.intensity=light.intensity;s.direct=l<direct;
      for(let i=s.x;i<s.end;i++){
        const dx=(light.x-(x+i))/r,k=s.offset+i*2;
        distances[k]=dx;distances[k+1]=1-dx*dx;
      }
    }
  }
  function selectLights(count,row,rows,k){
    let n=0;
    for(let l=0;l<count;l++){
      const s=sources[l],span=s.direct?k:k+2;
      if(!rows[span+1]||s.x>=rows[span+1]||s.end<=rows[span])continue;
      const dy=(s.y-(s.top+row))/s.r;
      if(dy<=-1||dy>=1)continue;
      s.dy=dy;s.dy2=dy*dy;
      active[n++]=s;
    }
    return n;
  }

  // At the last adaptive tier on the software path, estimate incident
  // light once per 2 × 2 block. Transfer only the change in colour to the
  // full-size drawing. Do not resample outlines, patterns or cloak alpha.
  let compact=new Uint8ClampedArray(0);
  function reduce(source,width,box){
    const w=Math.ceil(box.w/2),h=Math.ceil(box.h/2),size=w*h*4;
    if(compact.length<size)compact=new Uint8ClampedArray(size);
    const data=compact.subarray(0,size);
    // Reset holes in one pass so they cannot inherit the last pose.
    data.fill(0);
    let dst=0;
    for(let y=0;y<box.h;y+=2){
      const offset=y+1<box.h?width*4:0;
      let a=((box.top+y)*width+box.left)*4;
      for(let x=0;x<box.w;x+=2,a+=8,dst+=4){
        const b=x+1<box.w?a+4:a,c=a+offset,d=b+offset;
        const u=source[a+3],v=source[b+3],s=source[c+3],t=source[d+3];
        const weight=u+v+s+t;
        if(!weight)continue;
        for(let i=0;i<3;i++)
          data[dst+i]=(source[a+i]*u+source[b+i]*v+source[c+i]*s+source[d+i]*t)/weight;
        data[dst+3]=Math.max(1,weight*.25);
      }
    }
    return {data,w,h};
  }
  function tint(pixels,i,r,g,b){
    if(!pixels[i+3])return;
    pixels[i]+=r;pixels[i+1]+=g;pixels[i+2]+=b;
  }
  function applyLight(full,raw,lit,w){
    const {image,width,area}=full,pixels=image.data;
    const unlit=new Uint8ClampedArray(raw.buffer,raw.byteOffset,raw.byteLength);
    // Each non-empty block supplies one signed delta. Skip any missing
    // neighbour at the right or lower edge of an odd-sized crop.
    const stride=width*4;
    for(let y=0;y<area.h;y+=2){
      let i=4*((y+area.top)*width+area.left);
      let j=(y>>1)*w*4;
      for(let x=0;x<area.w;x+=2,i+=8,j+=4){
        if(!unlit[j+3])continue;
        const r=lit[j]-unlit[j],g=lit[j+1]-unlit[j+1],b=lit[j+2]-unlit[j+2];
        if(!(r||g||b))continue;
        tint(pixels,i,r,g,b);
        if(x+1<area.w)tint(pixels,i+4,r,g,b);
        if(y+1>=area.h)continue;
        tint(pixels,i+stride,r,g,b);
        if(x+1<area.w)tint(pixels,i+stride+4,r,g,b);
      }
    }
  }
  function half(l){return {...l,x:l.x*.5,y:l.y*.5,radius:l.radius*.5};}
  // Read only the actor layer. A translucent cloak keeps its exact alpha.
  function shade(ctx,actor,scene,options,lights=[],region){
    quality=options.quality===2?2:options.quality===1?1:0;
    skinPixels=0;
    const scatter=options.subsurface&&!actor.machine;
    const lit=options.materials||options.reflections||lights.length;
    if(!lit&&!scatter)return;
    let w=ctx.canvas.width,h=ctx.canvas.height;
    let height=actor.height||h;
    const span=Math.max(height*1.12,(actor.width||0)*.8);
    let x=Number.isFinite(actor.x)?actor.x:w/2, y=Number.isFinite(actor.y)?actor.y:h;
    let left=clamp(Math.floor(x-span),0,w),top=clamp(Math.floor(y-1.42*height),0,h);
    let width=clamp(Math.ceil(x+span),0,w)-left;
    let bottom=clamp(Math.ceil(y+height*.48),0,h);
    const x0=left,y0=top,x1=left+width,y1=bottom;
    if(region){
      left=Math.max(left,region.left);top=Math.max(top,region.top);
      width=Math.min(x1,region.right)-left;bottom=Math.min(bottom,region.bottom);
    }
    if(width<=0||bottom<=top)return;
    let image;
    try{image=ctx.getImageData(left,top,width,bottom-top);}
    catch{ return; } // A cross-origin image may still be drawn normally.
    let data=image.data,area=bounds(data,width,bottom-top);
    if(!area)return;
    // Keep the measured extent in screen coordinates, before downsampling
    // the incident light. Never use an actor's hurtbox to clip weapons.
    const coverage=options.adaptive&&options.quality>0&&options.weather&&!actor.machine?
      {left:left+area.left,top:top+area.top,w:area.w,h:area.h,
        x0,y0,x1,y1}:undefined;
    let full;
    const gpu=root.CQC_OPTIQUE_GPU;
    if(quality===2&&options.adaptive&&area.w*area.h>16384&&
        (!options.gpuMaterials||!gpu||gpu.status?.().unavailable)){
      full={image,left,top,width,area};
      image=reduce(data,width,area);data=image.data;
      // The centre of each pair in source space is at +0.5.
      left=(left+area.left+.5)*.5;top=(top+area.top+.5)*.5;
      width=image.w;area={left:0,top:0,w:width,h:image.h};
      x*=.5;y*=.5;w*=.5;h*=.5;height*=.5;
      if(lights.length)lights=lights.map(half);
    }
    const p=pose(data,width,area,actor,x-left-area.left,y-top-area.top,height);
    function commit(){
      if(full){
        applyLight(full,p.raw,data,width);
        const box=full.area;
        ctx.putImageData(full.image,full.left,full.top,box.left,box.top,box.w,box.h);
      }else ctx.putImageData(image,left,top,area.left,area.top,area.w,area.h);
    }
    const surface=p.map;
    skinPixels=scatter?p.skin.length:0;
    if(!lit&&!skinPixels)return coverage;
    const sunX=(scene.sx*w-x)/w,sunY=(scene.sy*h-y+height*.42)/h;
    const inv=1/Math.hypot(sunX,sunY,.62);
    const lightX=sunX*inv,lightY=sunY*inv,lightZ=.62*inv;
    // Keep reflected emitters separate from the direct lighting budget.
    // Cull with the exact visible crop before entering either pixel loop.
    let direct=lights.length;
    if(options.reflections&&options.sceneryDamage&&actor.state&&actor.view){
      const local=root.CQC_DEGATS_DECOR?.reflectors(actor.state,actor.view);
      if(local?.length){
        const x0=left+area.left,y0=top+area.top;
        const visible=(full?local.map(half):local).filter(l=>l.x+l.radius>x0&&l.x-l.radius<x0+area.w&&
          l.y+l.radius>y0&&l.y-l.radius<y0+area.h);
        if(visible.length)lights=lights.concat(visible);
      }
    }
    // Keep the original CPU fallback for requests over the shader limit.
    // Preserve the order of the two light groups and all their intensities.
    if(lights.length&&lights.length<=10){
      const x0=left+area.left,y0=top+area.top;
      let kept=0;
      const visible=lights.filter((light,l)=>{
        if(!touches(light,p.rows,x0,y0,area.h,l>=direct))return false;
        if(l<direct)kept++;
        return true;
      });
      rejected+=lights.length-visible.length;
      direct=kept;lights=visible;
    }
    submitted+=lights.length;
    if(!full&&p.size<=maxBytes&&root.CQC_OPTIQUE_GPU?.shade(ctx,p,area.w,area.h,left+area.left,top+area.top,
      height,[lightX,lightY,lightZ],scene,options,lights,skinPixels,direct))return coverage;
    const env=options.reflections?scene.environment:null;
    // A translated pose can reuse the normal map, but must be relit.
    // Avoid copying a result that is already moving out of the cache key.
    const moving=p.lastX!==undefined&&(p.lastX!==x||p.lastY!==y);
    p.lastX=x;p.lastY=y;
    const stamp=!moving&&(!lights.length||(!skinPixels&&p.shaded))&&p.size<=maxBytes&&(!env||env.BYTES_PER_ELEMENT===1)?
      [left+area.left,top+area.top,w,h,lightX,lightY,lightZ,...scene.sunlight,...(scene.tint||[]),
        env?.length||0,quality,!!options.materials,!!options.reflections,skinPixels].join('/'):null;
    const clean=baseline(p,stamp,env,image);
    if(clean&&!lights.length){
      reuse(p,clean,width,area);
      commit();
      return coverage;
    }
    if(skinPixels&&irradiance.length<area.w*area.h*3)irradiance=new Uint8ClampedArray(area.w*area.h*3);
    const probeWidth=1<<quality;
    let probe=-1,nextProbe=0;
    const rows=p.rows;
    if(lights.length)prepareLights(lights,direct,left+area.left,top+area.top,area.w);
    for(let j=0;j<area.h;j++){
      const row=j*4,end=rows[row+1];
      if(!end)continue;
      const count=lights.length?selectLights(lights.length,j,rows,row):0;
      // The ambient image contains no transient emitters. Reuse an entire
      // scanline only if no source can reach it and skin cannot scatter from
      // an adjoining row. Reflection probe groups never span two rows.
      if(clean&&!count){
        clean.set(p.shaded.subarray(j*area.w,(j+1)*area.w),(j+area.top)*width+area.left);
        reusedRows++;
        continue;
      }
      for(let i=rows[row];i<end;i++){
        const index=j*area.w+i,m=index*4,n=4*((j+area.top)*width+i+area.left);
        if(!data[n+3]||(!lit&&!surface[m+3]))continue;
        const px=left+area.left+i,py=top+area.top+j;
        const nx=(surface[m]-128)/127,ny=(surface[m+1]-128)/127;
        const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
        const metal=surface[m+2]/255,skin=surface[m+3]/255;
        const polish=(256-p.rough[index])/128;
        const cosine=nx*lightX+ny*lightY+nz*lightZ;
        let red=0,green=0,blue=0,gain=1;
        if(options.materials){
          const diffuse=cosine-lightZ;
          gain+=diffuse*(.45+.32*metal-.22*skin);
          const sheen=clamp((cosine-.7)*3.33,0,1);
          const specular=sheen*sheen*(7+40*metal)*polish;
          red=specular*scene.sunlight[0];green=specular*scene.sunlight[1];blue=specular*scene.sunlight[2];
        }
        if(options.reflections&&metal>.1){
          // Reflect the stage, never the HUD, in a view-facing polished surface.
          // Screen position and normal change independently as a joint rotates.
          if(index>=nextProbe){
            const u=clamp(Math.floor((px/w+nx*nz)*32),0,31);
            const v=clamp(Math.floor((py/h+ny*nz)*14),0,13);
            probe=4*(v*32+u);
            nextProbe=index+Math.min(probeWidth,area.w-i);
          }
          const k=probe,amount=metal*(.14+.32*(1-nz))*polish;
          gain-=amount*.64;
          red+=amount*(env?.[k]??scene.tint[0]*255);
          green+=amount*(env?.[k+1]??scene.tint[1]*255);
          blue+=amount*(env?.[k+2]??scene.tint[2]*255);
        }
        for(let l=0;l<count;l++){
          const light=active[l];
          if(!light.direct&&metal<=.1)break;
          if(i<light.x||i>=light.end)continue;
          const k=light.offset+2*i,falloff=distances[k+1]-light.dy2;
          if(falloff<=0)continue;
          const dx=distances[k],dy=light.dy,length=Math.sqrt(1.1024-falloff);
          let response=0;
          if(light.direct){
            const incidence=options.materials?Math.max(0,(nx*dx+ny*dy+nz*.32)/length):.7;
            response=27+incidence*(65+metal*62*polish);
          }
          if(options.reflections&&metal>.1){
            // Specular lobe about the half-vector to an orthographic viewer.
            const hz=.32+length;
            const cosine=(nx*dx+ny*dy+nz*hz)/Math.sqrt(dx*dx+dy*dy+hz*hz);
            const glint=clamp((cosine-.82)/.18,0,1);
            response+=glint*glint*glint*metal*polish*77;
          }
          const power=light.intensity*falloff*falloff*response;
          red+=power*light.color[0];green+=power*light.color[1];blue+=power*light.color[2];
        }
        if(skinPixels&&skin){
          const wrap=clamp((cosine+.4)/1.4,0,1),k=3*index;
          irradiance[k]=data[n]*wrap*scene.sunlight[0]+red;
          irradiance[k+1]=data[n+1]*wrap*scene.sunlight[1]+green;
          irradiance[k+2]=data[n+2]*wrap*scene.sunlight[2]+blue;
        }
        data[n]=data[n]*gain+red;data[n+1]=data[n+1]*gain+green;data[n+2]=data[n+2]*gain+blue;
      }
    }
    if(skinPixels)diffuse(data,width,area,p,height);
    if(stamp&&!lights.length)retain(p,stamp,env,image,width,area);
    commit();
    return coverage;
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
  function reflect(layer,copy){
    if(!mirror){
      const canvas=root.document.createElement('canvas');
      canvas.width=1280;canvas.height=depth;mirror=canvas.getContext('2d');
    }
    mirror.save();
    mirror.setTransform(1,0,0,-factor,0,floor*factor);
    if(copy)mirror.drawImage(layer.canvas,...copy,...copy);
    else mirror.drawImage(layer.canvas,0,0);
    mirror.restore();
  }
  function water(ctx,lights,surface,quality=0){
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
    // Disturb only the part of the reflected image touched by a wake.
    // The undisturbed shoulders of a strip retain their original projection.
    const step=quality===2?8:4;
    for(let y=0;y<depth;y+=step){
      const dx=(Math.sin(y*1.72)+Math.cos(y*.49))*y/72;
      ctx.drawImage(mirror.canvas,0,y,1280,step,dx,floor+y,1280,step);
    }
    if(surface&&quality!==2){
      ctx.save();
      for(const {kind,x,y,r,power} of surface.rings){
        if(kind==='rain'||r<5||power<.05)continue;
        const left=Math.max(0,Math.floor(x-r)),right=Math.min(1280,Math.ceil(x+r));
        const shift=Math.round(4*power);
        if(!shift||left>=right)continue;
        for(const sign of [-1,1]){
          const row=Math.round(y-floor+sign*r*.16);
          if(row<shift||row+shift+2>depth)continue;
          ctx.globalAlpha=.58*power;
          ctx.drawImage(mirror.canvas,left,row-sign*shift,right-left,2,left,floor+row,right-left,2);
        }
      }
      ctx.restore();
    }
    mirror.clearRect(0,0,1280,depth);
  }

  root.CQC_OPTIQUE_MATIERES=Object.freeze({shade,wet,reflect,water,status});
})(globalThis);
