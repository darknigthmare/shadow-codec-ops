/* WebGL2 material lighting for the tightly cropped, posed actor. The Canvas2D
 * reference path owns the masks and remains available throughout context loss. */
(function(root){
  'use strict';
  const vertex=`#version 300 es
    void main(){
      vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const common=`#version 300 es
    precision highp float;
    precision highp int;
    precision highp sampler2D;
    uniform sampler2D details;
    uniform ivec2 extent;
    uniform int quality;
    layout(location=0) out vec4 result;
    // Typed-array textures start at the sprite's top row. Flip only when
    // presenting on the canvas, never between the two framebuffer passes.
    ivec2 pixel(){
      return ivec2(int(gl_FragCoord.x),extent.y-1-int(gl_FragCoord.y));
    }
    vec4 present(vec3 rgb,float alpha){
      return vec4(roundEven(clamp(rgb,0.,255.))*(alpha/255.),alpha);
    }
  `;
  const shading=common+`
    uniform sampler2D albedo,surface,environment;
    uniform vec3 sunlight,direction,tint;
    uniform vec2 origin,resolution;
    uniform bool materials,reflections,hasEnvironment,scatter;
    uniform int count,direct;
    uniform vec4 sources[10];
    uniform vec3 colors[10];
    layout(location=1) out vec4 incident;
    vec3 normal(vec2 encoded){
      vec2 xy=(round(encoded*255.)-128.)/127.;
      return vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
    }
    void main(){
      ivec2 p=scatter?ivec2(gl_FragCoord.xy):pixel();
      vec4 raw=texelFetch(albedo,p,0);
      incident=vec4(0.);
      if(raw.a==0.){result=vec4(0.);return;}
      vec4 mask=texelFetch(surface,p,0),aux=round(texelFetch(details,p,0)*255.);
      vec3 n=normal(mask.rg);
      vec2 position=origin+vec2(p);
      float metal=mask.b,skin=mask.a,polish=(256.-aux.r)/128.;
      float cosine=dot(n,direction),gain=1.;
      vec3 glow=vec3(0.);
      if(materials){
        gain+=(cosine-direction.z)*(.45+.32*metal-.22*skin);
        float sheen=clamp((cosine-.7)*3.33,0.,1.);
        glow=sunlight*sheen*sheen*(7.+40.*metal)*polish;
      }
      if(reflections&&metal>.1){
        vec3 reflection=tint;
        if(hasEnvironment){
          int shift=quality==0?0:int(quality==1?aux.b:aux.a);
          vec3 probe=shift==0?n:normal(texelFetch(surface,p-ivec2(shift,0),0).rg);
          vec2 uv=(position-vec2(float(shift),0.))/resolution+probe.xy*probe.z;
          ivec2 cell=ivec2(clamp(floor(uv*vec2(32.,14.)),vec2(0.),vec2(31.,13.)));
          reflection=texelFetch(environment,cell,0).rgb;
        }
        float weight=metal*(.14+.32*(1.-n.z))*polish;
        gain-=weight*.64;
        glow+=weight*reflection*255.;
      }
      for(int i=0;i<10;i++){
        if(i>=count||(i>=direct&&metal<=.1))break;
        vec2 d=(sources[i].xy-position)/sources[i].z;
        float falloff=1.-dot(d,d);
        if(falloff<=0.)continue;
        float response=0.;
        if(i<direct){
          float angle=materials?max(0.,dot(n,vec3(d,.32))*inversesqrt(1.1024-falloff)):.7;
          response=27.+angle*(65.+metal*62.*polish);
        }
        if(reflections&&metal>.1){
          float hz=.32+sqrt(1.1024-falloff);
          float cosineH=dot(n,normalize(vec3(d,hz)));
          float glint=clamp((cosineH-.82)/.18,0.,1.);
          response+=glint*glint*glint*metal*polish*77.;
        }
        glow+=colors[i]*sources[i].w*falloff*falloff*response;
      }
      vec3 color=raw.rgb*255.*gain+glow;
      if(scatter){
        float wrap=clamp((cosine+.4)/1.4,0.,1.);
        incident=vec4(raw.rgb*wrap*sunlight+glow/255.,skin);
        result=vec4(color/255.,raw.a);
      }else result=present(color,raw.a);
    }`;
  const diffusion=common+`
    uniform sampler2D shaded,energy;
    uniform float thicknessScale;
    const ivec2 steps[4]=ivec2[](ivec2(-1,0),ivec2(1,0),ivec2(0,-1),ivec2(0,1));
    void main(){
      ivec2 p=pixel();
      vec4 lit=texelFetch(shaded,p,0),center=texelFetch(energy,p,0);
      vec3 color=lit.rgb*255.;
      if(center.a>0.){
        vec3 sum=center.rgb;
        float weight=1.;
        for(int d=0;d<4;d++){
          if(quality==2&&d>=2)break;
          for(int k=1;k<=2;k++){
            if(quality>0&&k>1)break;
            ivec2 q=p+steps[d]*k;
            if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,extent)))break;
            vec4 value=texelFetch(energy,q,0);
            if(value.a==0.)break;
            float amount=value.a/float(k);
            sum+=value.rgb*amount;weight+=amount;
          }
        }
        float thickness=round(texelFetch(details,p,0).g*255.);
        float thin=max(0.,1.-(thickness-1.)/thicknessScale);
        vec3 mean=sum/weight;
        color+=center.a*255.*((mean-center.rgb)*vec3(.31,.16,.07)+mean*thin*vec3(.115,.043,.016));
      }
      result=present(color,lit.a);
    }`;

  let canvas,gl,pipeline,targets,unavailable=false,lost=false,backend='none',error='';
  let textures=new WeakMap(),entries=0,uploads=0,draws=0,quality=0,passes=0;
  let aux=new Uint8Array(0);
  const sources=new Float32Array(40),colors=new Float32Array(30);
  const status=()=>({backend,lost,unavailable,draws,uploads,entries,quality,passes,error});

  function program(code,units,names){
    const handle=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      gl.attachShader(handle,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);attach(gl.FRAGMENT_SHADER,code);
    gl.linkProgram(handle);
    if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle)||'WebGL2 link');
    gl.useProgram(handle);
    for(const [name,unit] of Object.entries(units))gl.uniform1i(gl.getUniformLocation(handle,name),unit);
    const p={handle};
    for(const name of ('extent quality '+names).split(' '))p[name]=gl.getUniformLocation(handle,name);
    return p;
  }
  function bind(unit,texture){
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
  }
  function texture(unit,w,h,data=null){
    const tex=gl.createTexture();
    if(!tex)throw Error('WebGL2 texture');
    bind(unit,tex);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return tex;
  }

  function setup(w,h){
    if(unavailable||lost)return false;
    if(!canvas){
      canvas=root.document.createElement('canvas');
      canvas.dataset.cqcMaterials='true';
      canvas.width=1;canvas.height=1;
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();lost=true;pipeline=targets=null;
        textures=new WeakMap();entries=0;
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        lost=unavailable=false;error='';
      });
      gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
      if(!gl){unavailable=true;return false;}
    }
    if(gl.isContextLost())return false;
    // Grow only at bucket boundaries. Swapping between two actors never
    // resizes the back buffer twice per frame.
    if(canvas.width<w)canvas.width=Math.ceil(w/64)*64;
    if(canvas.height<h)canvas.height=Math.ceil(h/64)*64;
    if(!pipeline){
      gl.disable(gl.DITHER);
      const light=program(shading,{albedo:0,surface:1,details:2,environment:3},
        'sunlight direction tint origin resolution materials reflections hasEnvironment scatter count direct sources colors');
      pipeline={light,environment:texture(3,32,14)};
    }
    return true;
  }
  function scattering(w,h){
    if(!pipeline.diffuse)pipeline.diffuse=program(diffusion,{details:2,shaded:4,energy:5},'thicknessScale');
    if(targets&&targets.w>=w&&targets.h>=h)return;
    if(targets){
      gl.deleteTexture(targets.lit);gl.deleteTexture(targets.energy);gl.deleteFramebuffer(targets.buffer);
    }
    const buffer=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    const lit=texture(4,canvas.width,canvas.height),energy=texture(5,canvas.width,canvas.height);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,lit,0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,energy,0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('WebGL2 diffusion');
    targets={buffer,lit,energy,w:canvas.width,h:canvas.height};
  }

  // Pack roughness and thickness with the two probe offsets used by the CPU
  // quality governor. The probes start on metal, never on a transparent edge.
  function upload(p,w,h){
    const active=textures.get(p);
    if(active){active.forEach((tex,i)=>bind(i,tex));return;}
    if(aux.length<p.map.length)aux=new Uint8Array(p.map.length);
    for(let y=0;y<h;y++){
      let pair=-2,quad=-4;
      for(let x=0;x<w;x++){
        const i=y*w+x,n=i*4;
        aux[n]=p.rough[i];aux[n+1]=p.thickness[i];
        if(p.map[n+2]>25){
          if(x>=pair+2)pair=x;
          if(x>=quad+4)quad=x;
          aux[n+2]=x-pair;aux[n+3]=x-quad;
        }else aux[n+2]=aux[n+3]=0;
      }
    }
    const group=[texture(0,w,h,new Uint8Array(p.raw.buffer)),texture(1,w,h,new Uint8Array(p.map.buffer)),
      texture(2,w,h,aux)];
    textures.set(p,group);entries++;uploads++;
  }
  function release(p){
    const group=textures.get(p);
    if(!group)return;
    group.forEach(tex=>gl.deleteTexture(tex));
    textures.delete(p);entries--;
  }
  function use(p,w,h){
    gl.useProgram(p.handle);gl.uniform2i(p.extent,w,h);gl.uniform1i(p.quality,quality);
  }
  function shade(ctx,pose,w,h,x,y,height,direction,scene,options,lights,skin,direct=lights.length){
    backend='canvas2d';passes=0;
    quality=options.quality===2?2:options.quality===1?1:0;
    if(!options.gpuMaterials||lights.length>10||lost||unavailable)return false;
    try{
      if(!setup(w,h))return false;
      if(skin)scattering(w,h);
      upload(pose,w,h);
      const r=pipeline.light,env=options.reflections&&scene.environment;
      if(env){
        bind(3,pipeline.environment);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,32,14,gl.RGBA,gl.UNSIGNED_BYTE,env);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,skin?targets.buffer:null);
      gl.viewport(0,0,w,h);
      use(r,w,h);
      gl.uniform2f(r.origin,x,y);gl.uniform2f(r.resolution,ctx.canvas.width,ctx.canvas.height);
      gl.uniform3fv(r.direction,direction);
      gl.uniform3fv(r.sunlight,scene.sunlight);gl.uniform3fv(r.tint,scene.tint);
      gl.uniform1i(r.materials,options.materials?1:0);gl.uniform1i(r.reflections,options.reflections?1:0);
      gl.uniform1i(r.hasEnvironment,env?1:0);gl.uniform1i(r.scatter,skin?1:0);
      gl.uniform1i(r.count,lights.length);gl.uniform1i(r.direct,direct);
      if(lights.length){
        for(let i=0;i<lights.length;i++){
          const l=lights[i],j=i*4;
          sources[j]=l.x;sources[j+1]=l.y;sources[j+2]=l.radius;sources[j+3]=l.intensity;
          colors.set(l.color,i*3);
        }
        gl.uniform4fv(r.sources,sources);gl.uniform3fv(r.colors,colors);
      }
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(skin){
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        const d=pipeline.diffuse;
        use(d,w,h);gl.uniform1f(d.thicknessScale,Math.max(3,height*.032));
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      if(gl.isContextLost())return false;
      // Replace only the posed rectangle. No synchronous readPixels and no
      // second blend of the original partially transparent cloak or outline.
      ctx.save();
      try{
        ctx.resetTransform();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
        ctx.imageSmoothingEnabled=false;ctx.shadowColor='transparent';
        if('filter' in ctx)ctx.filter='none';
        ctx.clearRect(x,y,w,h);
        ctx.drawImage(canvas,0,canvas.height-h,w,h,x,y,w,h);
      }finally{ctx.restore();}
      backend='webgl2';passes=skin?2:1;draws++;
      return true;
    }catch(cause){
      if(!gl?.isContextLost?.()){error=String(cause.message||cause);unavailable=true;}
      return false;
    }
  }
  root.CQC_OPTIQUE_GPU=Object.freeze({shade,release,status});
})(globalThis);
