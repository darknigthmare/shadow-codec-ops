/* Versus lighting. The game owns a 1280 × 720 Canvas2D and the simulation.
 * This module only consumes finished paintings and rendered silhouettes. */
(function(root){
  'use strict';
  const W=1280,H=720,FLOOR=568,MAP_W=640,MAP_H=284;
  const palettes=new WeakMap();
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function surface(w,h,read=false){
    const canvas=root.document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    return canvas.getContext('2d',{willReadFrequently:read});
  }
  let meter;
  // Measure the light source once per loaded painting, before weather, UI or
  // fighters. Convert it back to the far plane so it follows the camera.
  function light(canvas,stage,cam,zoom){
    let scene=palettes.get(stage);
    if(!scene){
      const art=root.CQC_STAGE_LAYER_DATA?.stages?.find(row=>row.id===stage.id);
      const depth=art?.layers?.[0]?.parallax??.18;
      const info=art?.legacyVisualDefinition||stage.legacyVisualDefinition||stage;
      const climate=[info.family,info.weather,art?.weather?.type,stage.weather?.type].join(' ');
      const indoor=/indoor|industrial|hangar|corridor|interior|lab|bunker|facility|tunnel|_room|^vr/.test(climate+' '+stage.id);
      const snow=/snow|ice|arctic/.test(climate),sand=!indoor&&/desert|city_dust|wreck/.test(climate);
      const mist=/fog|mist|rain|spray|storm|swamp/.test(climate);
      const base=info.sky?.[1]||'#607987';
      const sky=[1,3,5].map(i=>parseInt(base.slice(i,i+2),16)/255||0);
      const air=snow?[.75,.85,.96]:sand?[.92,.74,.5]:[.53,.68,.74];
      const tint=air.map((v,i)=>.67*v+.33*sky[i]);
      const sunlight=snow?[.83,.92,1]:sand?[1,.8,.55]:indoor?[.78,.9,.95]:[1,.9,.74];
      let sx=.34,sy=.16,beam=.65,environment;
      try{
        meter??=surface(32,14,true);
        meter.drawImage(canvas,0,0,canvas.width,canvas.height*.58,0,0,32,14);
        const pixels=meter.getImageData(0,0,32,14).data;
        environment=pixels;
        // Dark interiors keep the palette of their lamps. Dust in a room
        // does not imply desert sunlight, nor should it lift the black point.
        const mean=[0,0,0];
        for(let i=0;i<pixels.length;i+=4)for(let k=0;k<3;k++)mean[k]+=pixels[i+k];
        for(let k=0;k<3;k++)tint[k]=.62*tint[k]+.38*mean[k]/(32*14*255);

        let best=-1,brightest=0;
        for(let y=0;y<11;y++)for(let x=1;x<31;x++){
          const i=4*(32*y+x);
          const luma=j=>(pixels[j]*.2126+pixels[j+1]*.7152+pixels[j+2]*.0722)/255;
          const power=(luma(i)*2+luma(i-4)+luma(i+4)+luma(i+128))/5;
          const score=power-.018*y;
          if(score<=best)continue;
          best=score;sx=(x+.5)/32;sy=(y+.5)*.58/14;
          beam=.36+.64*power;
          brightest=i;
        }
        for(let k=0;k<3;k++)sunlight[k]=(sunlight[k]+pixels[brightest+k]/255)*.5;
      }catch{ /* Origin-restricted canvases still have an authored palette. */ }
      scene={indoor,depth,environment,weather:root.CQC_OPTIQUE_METEO?.climate(stage,art),wet:root.CQC_OPTIQUE_MATIERES?.wet(stage,art),x:(sx-.5)/zoom+.5+cam*depth/W,y:(sy-FLOOR/H)/zoom+FLOOR/H,
        tint,sunlight,beam:beam*(indoor?.48:1),density:indoor?.08:mist?.24:snow||sand?.17:.135};
      palettes.set(stage,scene);
    }
    return {...scene,sx:clamp(.5+(scene.x-.5-cam*scene.depth/W)*zoom,-.15,1.15),
      sy:clamp(FLOOR/H+(scene.y-FLOOR/H)*zoom,-.15,.62)};
  }

  // Orthographic light-space map for upright 2.5D cutouts. Its vertical
  // coordinate is the height above the floor, including jumps. Do not copy
  // hitboxes, text, aim lines or other character UI into the caster map.
  let action,body,casters,screen,scene,settings,sources,pan,scale;
  const loading=ctx=>ctx.canvas.dataset?.stageArtState && ctx.canvas.dataset.stageArtState!=='ready';
  // The governor only observes consecutive draws of the same running match.
  // Never write a temporary resolution into the saved visual preferences.
  const budget=1000/60;
  let previousState,previousOptions,lastTime,lastFrame,slow=0,steady=0,quality=0,intervals=0,elapsed=0;
  let probe=0,recovery=180;
  // Keep the last two seconds at full cadence, with no DOM work while
  // playing. Count draws of distinct simulation frames, never input ticks.
  const recent=new Float32Array(120);
  let measured,profile,at=0,count=0,stamp,sequence;
  function observe(state,options,now,paused){
    if(measured!==state||profile!==options||state?.frame<sequence){
      measured=state;profile=options;
      at=count=0;stamp=sequence=undefined;
    }
    if(!state||paused||state.finished||root.document?.hidden||state.phase!=='fight'){
      stamp=undefined;return;
    }
    if(sequence===state.frame)return;
    const dt=now-stamp;
    stamp=now;sequence=state.frame;
    if(dt>500||dt<=0)at=count=0;
    else if(dt>0){
      recent[at]=dt;
      at=(at+1)%recent.length;
      if(count<recent.length)count++;
    }
  }
  function cadence(options=profile){
    if(options!==profile||count<12)return null;
    const samples=[];
    let ms=0;
    for(let i=0;i<count;i++){
      const dt=recent[(at-count+i+recent.length)%recent.length];
      ms+=dt;
      const group=Math.floor(i/6);
      samples[group]=(samples[group]||0)+dt;
    }
    if(ms<500)return null;
    return {frames:count,ms,rate:count*1000/ms,
      history:samples.map((duration,i)=>1000*Math.min(6,count-i*6)/duration)};
  }
  function adapt(options,state,paused){
    const active=options.adaptive&&state&&!paused&&!state.finished&&!root.document?.hidden;
    const now=root.performance?.now?.()||0;
    observe(state,options,now,paused);
    const dt=now-lastTime;
    if(!active||state!==previousState||options!==previousOptions||dt>500||dt<=0||state.frame<lastFrame){
      quality=slow=steady=intervals=elapsed=0;
      probe=0;recovery=180;
    }else if(state.frame!==lastFrame){
      // Require sustained pressure. A single upload or a dropped frame cannot
      // lower quality. Probe higher resolution only after a long stable run.
      slow=dt>budget*1.22?slow+1:Math.max(0,slow-1);
      steady=dt<budget*1.08?steady+1:0;
      // A missed refresh every few frames would otherwise cancel out
      // against fast frames indefinitely. Cap isolated uploads and ignore
      // extra draws within one tick when measuring the display cadence.
      elapsed+=Math.min(dt,budget*2);
      const late=++intervals===30&&elapsed>budget*33;
      if(intervals===30)intervals=elapsed=0;
      if(slow>=10||late){
        // A more expensive tier that immediately missed its target should
        // not cause a visible resolution jump every three seconds.
        if(probe)recovery=600;
        probe=0;
        quality=Math.min(2,quality+1);
        slow=steady=intervals=elapsed=0;
      }else if(steady>=recovery){
        probe=quality>0?30:0;recovery=180;
        quality=Math.max(0,quality-1);
        slow=steady=intervals=elapsed=0;
      }else if(probe)probe--;
    }else return quality?{...options,quality}:options;
    previousState=active?state:null;previousOptions=options;
    lastTime=now;lastFrame=state?.frame;
    return quality?{...options,quality}:options;
  }
  // Keep the 60 Hz simulation independent from the display refresh rate.
  // Explicit draws (screenshots, replay stepping) bypass this gate. At rest
  // a light heartbeat picks up sprites whose decode finished in the meantime.
  let presented,lastDraw=-Infinity,lastTick,lastPaused,invalid=true;
  function invalidate(){invalid=true;}
  function present(state,steps,paused,stamp,transition){
    if(!state)return false;
    const idle=paused||state.finished;
    const dirty=invalid||presented!==state||lastPaused!==idle||lastTick!==state.frame;
    if(!dirty&&!transition&&!steps&&stamp>=lastDraw&&stamp-lastDraw<(idle?500:100))return false;
    presented=state;lastDraw=stamp;lastTick=state.frame;lastPaused=idle;invalid=false;
    return true;
  }
  for(const event of ['resize','cqc-optique-change','pageshow','orientationchange','focus'])
    root.addEventListener?.(event,invalidate);

  // The actor canvas, masks, foreground and controls stay 1280 × 720.
  // Draw the far planes once at the size the lighting pass will sample.
  // One backing store per reduced tier avoids reallocations when it changes.
  const scenery=[],shadowMaps=[];
  // Only immutable planes are eligible. Lights, debris, fog and rain always
  // remain live. A single target is shared by the different stage catalogues.
  // Wait for a still camera, so a travelling lens does not build a cache.
  const planeTokens=new WeakMap();
  let plate,plateFor,stable=0,painted=false,complete;
  const stats={copies:0,builds:0,textureReuses:0,skyReuses:0};
  function stillBackground(ctx,planes,camera,zoom,draw,limit=planes?.length,stage){
    if(!ctx?.getTransform||!Array.isArray(planes)||!planes.length||!Number.isFinite(camera)||!Number.isFinite(zoom)||
       ctx.globalAlpha!==1||ctx.globalCompositeOperation!=='source-over'||
       ctx.shadowBlur||ctx.shadowOffsetX||ctx.shadowOffsetY||ctx.filter&&ctx.filter!=='none'||ctx.isContextLost?.())return false;
    const {width:w,height:h}=ctx.canvas,m=ctx.getTransform(),ratio=w/W;
    if(![1,.75,.5].includes(ratio)||h!==H*ratio||m.a!==ratio||m.d!==ratio||m.b||m.c||m.e||m.f)return false;
    if(!planeTokens.has(planes))planeTokens.set(planes,{});
    const id=planeTokens.get(planes),smooth=ctx.imageSmoothingEnabled,quality=ctx.imageSmoothingQuality;
    if(!plateFor||id!==plateFor.id||w!==plateFor.w||camera!==plateFor.camera||zoom!==plateFor.zoom||limit!==plateFor.limit||
        smooth!==plateFor.smooth||quality!==plateFor.quality){
      plateFor={id,w,camera,zoom,limit,smooth,quality};stable=0;painted=false;
      return false;
    }
    if(!stable){stable=1;return false;}
    if(!plate){
      try{plate=surface(w,h,ctx.getContextAttributes?.().willReadFrequently===true);}
      catch{return false;}
      if(!plate)return false;
      const discard=()=>{painted=false;};
      plate.canvas.addEventListener?.('contextlost',discard);
      plate.canvas.addEventListener?.('contextrestored',discard);
    }
    if(plate.isContextLost?.()){painted=false;return false;}
    if(!painted){
      if(plate.canvas.width!==w){plate.canvas.width=w;plate.canvas.height=h;}
      plate.setTransform(1,0,0,1,0,0);plate.clearRect(0,0,w,h);
      plate.setTransform(ratio,0,0,ratio,0,0);
      plate.imageSmoothingEnabled=smooth;
      if(quality)plate.imageSmoothingQuality=quality;
      plate.save();
      try{draw(plate);}finally{plate.restore();}
      if(plate.isContextLost?.())return false;
      plateFor.version={};
      stats.builds++;painted=true;
    }
    ctx.save();
    try{
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(plate.canvas,0,0);
    }catch{
      painted=false;
      return false;
    }finally{ctx.restore();}
    // Only a complete, opaque Versus painting may replace a GL upload.
    // Veilbreak draws a separate atmospheric pass after its far layers.
    if(stage&&limit===planes.length)complete={source:ctx,stage,version:plateFor.version};
    stats.copies++;
    return true;
  }
  // When WebGL2 is unavailable the shadow pass only feeds the 2D
  // background. Keep both in CPU memory to avoid round trips through
  // the compositor. Never make WebGL uploads pay for a readback copy.
  const software=o=>unavailable&&o.adaptive&&o.quality>0;
  function backdrop(display,options){
    complete=null;
    const q=options.quality;
    if(!options.adaptive||(q!==1&&q!==2)||display.canvas.width!==W||display.canvas.height!==H||
       !(options.lighting||options.atmosphere||options.rays||options.filmic))return display;
    const ratio=1-q*.25;
    const read=software(options),key=read?q+2:q;
    const target=scenery[key]??=surface(W*ratio,H*ratio,read);
    target.setTransform(ratio,0,0,ratio,0,0);
    delete target.canvas.dataset.stageArtState;
    return target;
  }
  let context,water;
  const wakes=[];
  function begin(ctx,stage,options,cam=0,zoom=1,lights=[],frame={}){
    scene=null;sources=null;context=frame;water=null;wakes.length=0;
    const background=frame.backdrop||ctx;
    if(background!==ctx){
      const status=background.canvas.dataset.stageArtState;
      if(status)ctx.canvas.dataset.stageArtState=status;
      else delete ctx.canvas.dataset.stageArtState;
    }
    if(!stage||loading(ctx)){
      if(background!==ctx)ctx.drawImage(background.canvas,0,0,W,H);
      return ctx;
    }
    if(!options.shadows&&!options.materials&&!options.reflections&&!options.subsurface&&
        !options.occlusion&&!options.volumes&&!options.accessories&&!options.sceneryDamage&&
        !frame.state?.options?.machineDamage&&!options.weather&&!options.damage&&!(options.lights&&lights.length)){
      root.CQC_OPTIQUE.stage(ctx,stage,options,cam,zoom,false,background);
      return ctx;
    }
    action??=surface(W,H);body??=surface(W,H,true);
    screen=ctx;settings=options;sources=options.lights?lights:[];pan=cam;scale=zoom;
    scene=light(background.canvas,stage,cam,zoom);
    if(options.occlusion||options.volumes)root.CQC_OPTIQUE_VOLUME?.begin(options,scene,frame,stage,lights);
    action.clearRect(0,0,W,H);
    if(options.shadows){
      const read=software(options);
      casters=shadowMaps[read?1:0]??=surface(MAP_W,MAP_H,read);
      casters.clearRect(0,0,MAP_W,MAP_H);
    }
    return action;
  }
  // The sprite renderer calls this only for a single unmodified atlas
  // rectangle. Never infer the reach of a weapon from the collision box.
  let footprint;
  function measure(ctx,key,x,y,w,h){
    if(ctx!==body||!software(settings))return;
    // Unknown or multiple passes must keep the entire layer. A three-pixel
    // transparent border around a single image protects filtered samples.
    const first=footprint===undefined;
    footprint=null;
    if(!first||!key||!ctx.getTransform||ctx.filter&&ctx.filter!=='none'||
       ctx.shadowBlur||ctx.shadowOffsetX||ctx.shadowOffsetY)return;
    const m=ctx.getTransform();
    if(m.b||m.c||!m.a||!m.d)return;
    const x0=m.a*x+m.e,y0=m.d*y+m.f,x1=x0+w*m.a,y1=y0+h*m.d;
    if(!Number.isFinite(x0+y0+x1+y1))return;
    const left=Math.max(0,Math.floor(Math.min(x0,x1))-3),top=Math.max(0,Math.floor(Math.min(y0,y1))-3);
    const right=Math.min(W,Math.ceil(Math.max(x0,x1))+3),bottom=Math.min(H,Math.ceil(Math.max(y0,y1))+3);
    if(right>left&&bottom>top)footprint={key,left,top,right,bottom};
  }
  function actor(ctx){
    if(ctx!==action)return ctx;
    footprint=undefined;
    body.clearRect(0,0,W,H);
    return body;
  }
  // A joint can bring the tip of a blade outside the original cell.
  // Accumulate all transformed corners in device pixels before cropping
  // the software layer. An invalid transform cancels the entire crop.
  function articulated(ctx,key){
    if(ctx!==body||!software(settings))return;
    const first=footprint===undefined;
    footprint=null;
    if(!first||!key||!ctx.getTransform||ctx.filter&&ctx.filter!=='none'||
       ctx.shadowBlur||ctx.shadowOffsetX||ctx.shadowOffsetY)return;
    const region={key,left:W,top:H,right:0,bottom:0};
    let invalid=false;
    return (x,y,w,h)=>{
      if(invalid)return;
      const {a,b,c,d,e,f}=ctx.getTransform();
      const px=x*a+y*c+e,py=x*b+y*d+f;
      const ax=a*w,ay=b*w,bx=c*h,by=d*h;
      if(!Number.isFinite(px+py+ax+ay+bx+by)){
        invalid=true;
        footprint=null;
        return;
      }
      const minX=px+Math.min(0,ax)+Math.min(0,bx),maxX=minX+Math.abs(ax)+Math.abs(bx);
      const minY=py+Math.min(0,ay)+Math.min(0,by),maxY=minY+Math.abs(ay)+Math.abs(by);
      region.left=Math.max(0,Math.min(region.left,Math.floor(minX)-3));
      region.top=Math.max(0,Math.min(region.top,Math.floor(minY)-3));
      region.right=Math.min(W,Math.max(region.right,Math.ceil(maxX)+3));
      region.bottom=Math.min(H,Math.max(region.bottom,Math.ceil(maxY)+3));
      if(region.right>region.left&&region.bottom>region.top)footprint=region;
    };
  }
  function place(ctx,layer,flash,actorInfo={}){
    if(layer===ctx)return;
    const changed=settings.accessories&&root.CQC_OPTIQUE_ACCESSOIRES?.paint(layer,actorInfo,scene,settings);
    const region=layer===body&&!changed&&!actorInfo.machine&&footprint&&
      actorInfo.nativePose?.nativeSpriteMotion===footprint.key?footprint:null;
    footprint=null;
    if(actorInfo.state?.options?.machineDamage&&actorInfo.machine)root.CQC_MACHINES_DEGATS?.draw(layer,actorInfo);
    const copy=region?[region.left,region.top,region.right-region.left,region.bottom-region.top]:null;
    const materials=root.CQC_OPTIQUE_MATIERES;
    if(settings.shadows){
      const shear=clamp((.5-scene.sx)*1.12,-.57,.57);
      casters.save();
      casters.setTransform(.5,0,-shear*.5,-.5,shear*FLOOR*.5,FLOOR*.5);
      if(copy)casters.drawImage(layer.canvas,...copy,...copy);
      else casters.drawImage(layer.canvas,0,0);
      casters.restore();
    }
    const coverage=materials?.shade(layer,actorInfo,scene,settings,sources,region);
    const damage=settings.damage&&actorInfo.machine&&root.CQC_OPTIQUE_BLINDAGE?.paint(layer,actorInfo,settings);
    const contact=settings.weather&&root.CQC_OPTIQUE_METEO?.paint(layer,actorInfo,scene,settings,coverage);
    if(settings.occlusion||settings.volumes)root.CQC_OPTIQUE_VOLUME?.actor(layer,actorInfo);
    if(settings.reflections&&scene.wet)materials.reflect(layer,copy);
    // Screen needs the opaque background. On this transparent layer, brighten
    // the actor only, preserving the original alpha for cloaking and shadows.
    if(flash){
      layer.save();
      layer.globalCompositeOperation='source-atop';
      layer.fillStyle='rgba(255,246,225,.42)';
      layer.fillRect(0,0,W,H);
      layer.restore();
    }
    if(copy)ctx.drawImage(layer.canvas,...copy,...copy);
    else ctx.drawImage(layer.canvas,0,0);
    if(contact){
      if(contact.wet)wakes.push(contact);
      root.CQC_OPTIQUE_METEO.emit(ctx,contact);
    }
    if(damage)root.CQC_OPTIQUE_BLINDAGE.emit(ctx,damage);
  }

  const vertex=`#version 300 es
    out vec2 uv;
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      uv=p;gl_Position=vec4(p*2.-1.,0.,1.);
    }`;
  const depth=`#version 300 es
    precision highp float;
    uniform sampler2D silhouette;
    in vec2 uv;
    out vec4 mask;
    void main(){
      float opacity=texture(silhouette,uv).a;
      if(opacity<.01)discard;
      gl_FragDepth=.97-.90*uv.y;
      mask=vec4(opacity,0.,0.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    uniform sampler2D painting;
    uniform sampler2D mask;
    uniform highp sampler2DShadow depthMap;
    uniform vec3 tint,sun;
    uniform vec2 source;
    uniform float density,beam;
    uniform bool lighting,atmosphere,shadows,filmic,rays;
    in vec2 uv;
    out vec4 result;

    // Uncharted-style rational film curve with a normalized white point.
    vec3 curve(vec3 x){
      return (x*(.15*x+.05)+.004)/(x*(.15*x+.50)+.06)-.02/.30;
    }
    float shade(vec2 p){
      // A receiver on the floor lies just behind any non-empty caster.
      return (1.-texture(depthMap,vec3(p,.99)))*texture(mask,p).r;
    }
    void main(){
      vec2 p=vec2(uv.x,1.-uv.y);
      vec3 albedo=texture(painting,p).rgb;
      vec3 color=pow(albedo,vec3(2.2));
      vec2 dir=(p-source)*vec2(1.77778,1.);
      float intensity=exp(-2.2*dot(dir,dir));
      if(lighting)color*=.78+.22*tint+.42*intensity*sun;
      // The ground is the near plane. The painted horizon is furthest away.
      if(atmosphere){
        float range=(1.-smoothstep(.37,.80,p.y))*(.48+.52*smoothstep(.04,.40,p.y));
        float transmission=exp(-density*range*(1.-.55*abs(2.*p.x-1.)));
        color=mix(pow(tint,vec3(2.2)),color,transmission);
      }
      if(rays){
        // Integrate light through bright openings. Dark silhouettes occlude it.
        vec2 delta=(source-p)*.068;
        vec2 sampleAt=p;
        float scatter=0.,weight=1.;
        for(int i=0;i<13;i++){
          sampleAt+=delta;
          float y=dot(texture(painting,sampleAt).rgb,vec3(.2126,.7152,.0722));
          scatter+=weight*smoothstep(.37,.92,y);
          weight*=.94;
        }
        color+=sun*beam*(.007*scatter+.027*intensity)*(1.-smoothstep(.38,.93,p.y));
      }
      if(shadows && p.y>=568./720.){
        float z=(p.y*720.-568.)/146.;
        if(z<1.){
          vec2 pos=vec2(p.x,z);
          vec2 d=(.7+z*2.7)/vec2(640.,284.);
          float coverage=.4*shade(pos)+.15*(shade(pos+d)+shade(pos-d)
            +shade(pos+vec2(-d.x,d.y))+shade(pos+vec2(d.x,-d.y)));
          color*=1.-coverage*(.68-.38*z)*(1.-smoothstep(.86,1.,z));
        }
      }
      if(filmic)color=mix(color,curve(color*2.)/curve(vec3(2.)),.58);
      result=vec4(pow(clamp(color,0.,1.),vec3(1./2.2)),1.);
    }`;

  let canvasGL,gl,pipeline,unavailable=false,lost=false,backend='none';
  function program(code,uniforms){
    const handle=gl.createProgram();
    function attach(type,src){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      gl.attachShader(handle,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);attach(gl.FRAGMENT_SHADER,code);
    gl.linkProgram(handle);
    if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle));
    return {handle,...Object.fromEntries(uniforms.split(' ').map(k=>[k,gl.getUniformLocation(handle,k)]))};
  }
  function texture(unit,depth=false,width=W,height=H){
    const tex=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    if(depth)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texStorage2D(gl.TEXTURE_2D,1,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,unit?MAP_W:width,unit?MAP_H:height);
    return tex;
  }
  function setup(){
    if(unavailable||lost)return false;
    if(pipeline)return true;
    if(!canvasGL){
      canvasGL=root.document.createElement('canvas');
      canvasGL.width=W;canvasGL.height=H;
      canvasGL.addEventListener('webglcontextlost',event=>{
        event.preventDefault();lost=true;pipeline=null;
      });
      canvasGL.addEventListener('webglcontextrestored',()=>{
        lost=false;unavailable=false;pipeline=null;
      });
      gl=canvasGL.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
    }
    if(!gl){unavailable=true;return false;}
    const write=program(depth,'silhouette');
    const render=program(fragment,'painting mask depthMap tint sun source density beam lighting atmosphere shadows filmic rays');
    gl.useProgram(write.handle);gl.uniform1i(write.silhouette,1);
    gl.useProgram(render.handle);
    gl.uniform1i(render.painting,0);gl.uniform1i(render.mask,2);gl.uniform1i(render.depthMap,3);
    const backgrounds=new Map(),actors=texture(1);
    const lightMap=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,lightMap);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture(2),0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture(3,true),0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow framebuffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    pipeline={write,render,backgrounds,actors,lightMap};
    return true;
  }
  function upload(unit,tex,canvas){
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  }
  // Keep the lit scene off the presentation buffer. A browser can discard
  // that buffer between frames. Share a target across the two larger views
  // only after the stage has supplied a complete and stable painting.
  function skyTarget(){
    if(pipeline.target!==undefined)return pipeline.target;
    pipeline.target=null;
    if(typeof gl.blitFramebuffer!=='function')return null;
    const target=gl.createFramebuffer(),color=gl.createTexture();
    try{
      if(!target||!color)return null;
      gl.activeTexture(gl.TEXTURE0+4);
      gl.bindTexture(gl.TEXTURE_2D,color);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,W,H);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;
      pipeline.target=target;
      return target;
    }finally{
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      if(!pipeline.target){
        if(color)gl.deleteTexture(color);
        if(target)gl.deleteFramebuffer(target);
      }
    }
  }
  function gpu(ctx,o,lit,withShadow,source,version){
    if(!setup()||gl.isContextLost())return false;
    const {write,render:r,actors,backgrounds,lightMap}=pipeline;
    const size=source.width;
    if(!backgrounds.has(size))backgrounds.set(size,texture(0,false,size,source.height));
    if(version&&pipeline.painting===version)stats.textureReuses++;
    else{
      pipeline.painting=null;
      upload(0,backgrounds.get(size),source);
      pipeline.painting=version;
    }
    if(withShadow){
      upload(1,actors,casters.canvas);
      gl.useProgram(write.handle);gl.bindFramebuffer(gl.FRAMEBUFFER,lightMap);
      gl.viewport(0,0,MAP_W,MAP_H);gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    // The full-resolution shadow map remains in the same world coordinates.
    const ratio=1-(o.quality||0)*.25;
    const width=W*ratio,height=H*ratio;
    gl.viewport(0,H-height,width,height);gl.useProgram(r.handle);
    gl.uniform3fv(r.tint,lit.tint);gl.uniform3fv(r.sun,lit.sunlight);
    gl.uniform2f(r.source,lit.sx,lit.sy);gl.uniform1f(r.density,lit.density);gl.uniform1f(r.beam,lit.beam);
    for(const name of ['lighting','atmosphere','filmic','rays'])gl.uniform1i(r[name],o[name]?1:0);
    gl.uniform1i(r.shadows,withShadow?1:0);
    // A shadow-only pass has no reason to shade or re-quantize the sky.
    const floorOnly=withShadow&&!o.lighting&&!o.atmosphere&&!o.rays&&!o.filmic;
    // At 640 × 360 the copy costs about as much as the fragment pass.
    // A device staying in the lowest tier never needs the extra surface.
    const target=version&&!floorOnly&&width>W/2?skyTarget():null;
    const previous=pipeline.sky;
    // The full-screen pass uses the immutable palette, the measured light
    // position and these four switches. Only the ground samples the actors.
    const flags=(o.lighting?1:0)|(o.atmosphere?2:0)|(o.filmic?4:0)|(o.rays?8:0)|(withShadow?16:0);
    const reuse=target&&previous?.version===version&&previous.width===width&&previous.flags===flags&&
      previous.tint===lit.tint&&previous.sx===lit.sx&&previous.sy===lit.sy;
    pipeline.sky=null;
    if(target)gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    const groundOnly=floorOnly||(reuse&&withShadow);
    if(groundOnly){
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0,H-height,width,(H-FLOOR)*ratio);
    }
    if(!reuse||withShadow)gl.drawArrays(gl.TRIANGLES,0,3);
    if(groundOnly)gl.disable(gl.SCISSOR_TEST);
    if(target){
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
      gl.blitFramebuffer(0,H-height,width,H,0,H-height,width,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
      if(reuse)stats.skyReuses++;
      pipeline.sky={version,width,flags,tint:lit.tint,sx:lit.sx,sy:lit.sy};
    }
    if(gl.isContextLost())return false;
    if(floorOnly)ctx.drawImage(canvasGL,0,FLOOR*ratio,width,(H-FLOOR)*ratio,0,FLOOR,W,H-FLOOR);
    else if(source!==ctx.canvas&&width<W&&ctx.canvas.width===W&&ctx.canvas.height===H&&
        ctx.globalAlpha===1&&ctx.globalCompositeOperation==='source-over'&&ctx.getTransform?.().isIdentity){
      // The opaque, reduced frame replaces the whole display. Blending a
      // 960-wide crop over the last frame can retain one colour level along
      // the rightmost edge during a pan. Never replace a partial floor pass.
      ctx.save();
      try{
        ctx.globalCompositeOperation='copy';
        ctx.drawImage(canvasGL,0,0,width,height,0,0,W,H);
      }finally{ctx.restore();}
    }else ctx.drawImage(canvasGL,0,0,width,height,0,0,W,H);
    return true;
  }
  // Canvas-only devices apply the same rational tone curve as a 1D LUT,
  // avoiding a CPU readback of all 921,600 pixels on every frame.
  let lut;
  function toneFilter(){
    if(lut)return lut;
    const curve=x=>(x*(.15*x+.05)+.004)/(x*(.15*x+.5)+.06)-.02/.30;
    const values=Array.from({length:65},(_,i)=>{
      const x=(i/64)**2.2;
      return clamp(.42*x+.58*curve(2*x)/curve(2),0,1)**(1/2.2);
    }).join(' ');
    const doc=root.document;
    const svg=name=>doc.createElementNS('http://www.w3.org/2000/svg',name);
    const defs=svg('svg'),filter=svg('filter'),transfer=svg('feComponentTransfer');
    defs.setAttribute('width','0');defs.setAttribute('height','0');defs.style.position='absolute';
    defs.setAttribute('aria-hidden','true');
    filter.id='cqcFilm';filter.setAttribute('color-interpolation-filters','sRGB');
    for(const channel of ['R','G','B']){
      const fn=svg('feFunc'+channel);
      fn.setAttribute('type','table');fn.setAttribute('tableValues',values);transfer.append(fn);
    }
    filter.append(transfer);defs.append(filter);doc.body.append(defs);
    lut='url(#cqcFilm)';
    return lut;
  }
  const rgba=(v,a)=>'rgba('+v.map(n=>Math.round(n*255)).join(',')+','+a+')';
  function planar(ctx,o,lit,withShadow){
    const x=lit.sx*W,y=lit.sy*H;
    ctx.save();
    try{
      if(o.lighting){
        const light=ctx.createRadialGradient(x,y,0,x,y,850);
        light.addColorStop(0,rgba(lit.sunlight,.13));light.addColorStop(.58,rgba(lit.tint,.03));
        light.addColorStop(1,'rgba(7,16,24,.12)');
        ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
      }
      if(o.atmosphere){
        const fog=ctx.createLinearGradient(0,0,0,FLOOR);
        fog.addColorStop(0,rgba(lit.tint,lit.density*.31));
        fog.addColorStop(.51,rgba(lit.tint,lit.density*.88));
        fog.addColorStop(1,rgba(lit.tint,0));
        ctx.fillStyle=fog;ctx.fillRect(0,0,W,FLOOR);
      }
      if(o.rays){
        // Fixed cones from the same measured source for browsers without GL.
        ctx.save();ctx.translate(x,y);ctx.rotate((lit.sx-.5)*.8);
        ctx.globalCompositeOperation='screen';
        const shaft=ctx.createLinearGradient(0,0,0,H);
        shaft.addColorStop(0,rgba(lit.sunlight,.14*lit.beam));
        shaft.addColorStop(.48,rgba(lit.sunlight,.052*lit.beam));
        shaft.addColorStop(1,rgba(lit.sunlight,0));
        ctx.fillStyle=shaft;
        for(const [a,b] of [[-.64,-.56],[-.44,-.21],[-.15,-.09],[.04,.23],[.28,.34],[.49,.62]]){
          ctx.beginPath();ctx.moveTo(-14,-18);ctx.lineTo(a*H,H);ctx.lineTo(b*H,H);ctx.lineTo(14,-18);ctx.fill();
        }
        ctx.restore();
      }
      if(withShadow){
        casters.save();casters.globalCompositeOperation='source-in';
        const ink=casters.createLinearGradient(0,0,0,MAP_H);
        ink.addColorStop(0,'rgba(1,7,10,.36)');ink.addColorStop(.8,'rgba(1,7,10,.19)');
        ink.addColorStop(1,'rgba(1,7,10,0)');
        casters.fillStyle=ink;casters.fillRect(0,0,MAP_W,MAP_H);casters.restore();
        ctx.drawImage(casters.canvas,0,FLOOR,W,146);
      }
      if(o.filmic){
        if(o.quality!==2&&'filter' in ctx)ctx.filter=toneFilter();
        if(ctx.filter?.startsWith('url('))ctx.drawImage(ctx.canvas,0,0,W,H);
        else{
          // Older WebKit has no canvas SVG filters. Lift midtones gently.
          ctx.globalCompositeOperation='screen';
          ctx.globalAlpha=.16;
          ctx.drawImage(ctx.canvas,0,0,W,H);
        }
      }
    }finally{ctx.restore();}
  }
  function stage(ctx,stage,o,cam=0,zoom=1,withShadow=false,background=ctx){
    const version=complete?.source===background&&complete.stage===stage?complete.version:null;
    complete=null;
    if(!withShadow&&!o.lighting&&!o.atmosphere&&!o.rays&&!o.filmic){backend='none';return;}
    if(!stage||loading(ctx))return;
    const lit=withShadow?scene:light(background.canvas,stage,cam,zoom);
    try{
      if(gpu(ctx,o,lit,withShadow,background.canvas,version)){backend='webgl2';return;}
    }catch{
      unavailable=true;
    }
    backend='canvas2d';
    planar(background,o,lit,withShadow);
    if(background!==ctx)ctx.drawImage(background.canvas,0,0,W,H);
  }
  function finish(ctx,stageData,options){
    if(ctx!==action)return ctx;
    stage(screen,stageData,options,pan,scale,!!options.shadows,context.backdrop||screen);
    if(options.weather)root.CQC_OPTIQUE_METEO?.atmosphere?.(screen,scene,context,options,stageData,pan,scale);
    if(scene.wet){
      const weather=root.CQC_OPTIQUE_METEO;
      if(options.weather)water=weather?.puddles?.(screen,scene,context,options,wakes);
      if(options.reflections)root.CQC_OPTIQUE_MATIERES.water(screen,sources,water,options.quality);
      if(water)weather.ripple(screen,water);
    }
    if(sources.length)root.CQC_OPTIQUE_LUMIERES.draw(screen,sources);
    if(options.sceneryDamage||options.volumes)root.CQC_DEGATS_DECOR?.draw?.(screen,context.state,context.view,options,stageData,sources,action.canvas,scene);
    if(options.occlusion||options.volumes)root.CQC_OPTIQUE_VOLUME?.finish(screen);
    screen.drawImage(action.canvas,0,0);
    return screen;
  }
  root.CQC_OPTIQUE=Object.freeze({
    stage,adapt,cadence,backdrop,stillBackground,begin,actor,measure,articulated,place,finish,present,invalidate,status:()=>({backend,lost,wet:!!scene?.wet,weather:scene?.weather||'none',
      background:{...stats,bytes:plate?plate.canvas.width*plate.canvas.height*4:0,skyBytes:pipeline?.target?W*H*4:0},
      air:scene&&(settings.volumes||settings.occlusion)?root.CQC_OPTIQUE_VOLUME?.status():null,
      water:water?.counts||null,quality,lights:sources?.length||0,cache:root.CQC_OPTIQUE_MATIERES?.status?.()})
  });
})(globalThis);
