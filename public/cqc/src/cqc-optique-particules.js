/* Versus impact spray. The simulation owns the lifetime of every source. */
(function(root){
  'use strict';
  const limit=128, stride=10, values=new Float32Array(limit*stride);
  const gold=[255,196,98], amber=[251,129,55], ice=[157,219,239], steel=[211,226,228];
  let backend='none',count=0,available=null,lost=false,layer,gl,program,buffer,size;
  const vertex=`#version 300 es
    layout(location=0) in vec4 axis;
    layout(location=1) in vec2 normal;
    layout(location=2) in vec4 colour;
    uniform vec2 size;
    out vec4 paint;
    void main(){
      vec2 p=axis.xy;
      if(gl_VertexID==0) p-=axis.zw;
      if(gl_VertexID==1) p+=.35*axis.zw-normal;
      if(gl_VertexID==2) p+=.35*axis.zw+normal;
      if(gl_VertexID==3) p+=axis.zw;
      gl_Position=vec4((p/size*2.-1.)*vec2(1.,-1.),0.,1.);
      paint=vec4(colour.rgb*(colour.a/255.),colour.a);
    }`;
  const fragment=`#version 300 es
    precision mediump float;
    in vec4 paint;
    out vec4 outColour;
    void main(){outColour=paint;}`;

  function gpu(){
    if(lost||available!==null)return available && !lost;
    available=false;
    if(!layer){
      layer=root.document?.createElement('canvas');
      if(!layer)return false;
      layer.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        lost=true;available=false;
      });
      layer.addEventListener('webglcontextrestored',()=>{
        lost=false;available=null;
      });
    }
    gl=layer.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:false,stencil:false});
    if(!gl || gl.isContextLost())return false;
    program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      gl.deleteProgram(program);
      return false;
    }
    gl.useProgram(program);
    size=gl.getUniformLocation(program,'size');
    buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,values.byteLength,gl.DYNAMIC_DRAW);
    for(const [index,length,offset] of [[0,4,0],[1,2,4],[2,4,6]]){
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,length,gl.FLOAT,false,stride*4,offset*4);
      gl.vertexAttribDivisor(index,1);
    }
    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    available=true;
    return true;
  }

  function batch(c){
    if(!gpu()||gl.isContextLost())return false;
    const {width:w,height:h}=c.canvas;
    if(layer.width!==w||layer.height!==h){
      layer.width=w;layer.height=h;
    }
    // A hit normally occupies a few dozen pixels. Keep the resolve and
    // compositing rectangle local instead of copying the entire arena.
    let left=w,top=h,right=0,bottom=0;
    for(let i=0;i<count*stride;i+=stride){
      const x=values[i],y=values[i+1];
      const rx=Math.abs(values[i+2])+Math.abs(values[i+4])+1;
      const ry=Math.abs(values[i+3])+Math.abs(values[i+5])+1;
      left=Math.min(left,x-rx);right=Math.max(right,x+rx);
      top=Math.min(top,y-ry);bottom=Math.max(bottom,y+ry);
    }
    left=Math.max(0,Math.floor(left));top=Math.max(0,Math.floor(top));
    right=Math.min(w,Math.ceil(right));bottom=Math.min(h,Math.ceil(bottom));
    const width=right-left,height=bottom-top;
    if(width<=0||height<=0)return false;
    gl.scissor(left,h-bottom,width,height);
    gl.viewport(0,0,w,h);
    gl.uniform2f(size,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,values,0,count*stride);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
    if(gl.isContextLost())return false;
    c.drawImage(layer,left,top,width,height,left,top,width,height);
    return true;
  }

  function canvas(c){
    const opacity=c.globalAlpha;
    c.save();
    for(let i=0;i<count*stride;i+=stride){
      const x=values[i],y=values[i+1],dx=values[i+2],dy=values[i+3],nx=values[i+4],ny=values[i+5];
      c.fillStyle='rgb('+values[i+6]+','+values[i+7]+','+values[i+8]+')';
      c.globalAlpha=opacity*values[i+9];
      c.beginPath();
      c.moveTo(x-dx,y-dy);
      c.lineTo(x+.35*dx-nx,y+.35*dy-ny);
      c.lineTo(x+dx,y+dy);
      c.lineTo(x+.35*dx+nx,y+.35*dy+ny);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  const lilac=[211,161,246],grit=[214,171,119],slate=[135,153,161];
  // Both renderers consume the same four vertices. Keep even the wider
  // shoulder of a tilted chip above the contact plane, including float packing.
  function chip(x,y,dx,dy,nx,ny,colour,alpha,floor){
    const i=count++*stride;
    values[i]=x;
    values[i+1]=floor===undefined?y:Math.min(y,floor-Math.max(Math.abs(dy),.35*dy+Math.abs(ny))-.001);
    values[i+2]=dx;values[i+3]=dy;values[i+4]=nx;values[i+5]=ny;
    values[i+6]=colour[0];values[i+7]=colour[1];values[i+8]=colour[2];
    values[i+9]=alpha;
  }
  // Two low pressure fronts and a short fan of spray, grit or snow. An
  // abrupt throw skids in the push direction. A drop splits to both sides.
  function landing(event,age,x,floor,z,noFlash,weather){
    const {surface,kind,power,face}=event;
    const wet=weather&&surface==='wet',snow=weather&&surface==='snow';
    const skid=kind==='skid',blast=kind==='blast';
    const tint=wet?ice:snow?steel:surface==='dust'?grit:surface==='grid'?ice:slate;
    const scale=z*power,spread=blast?132:skid?110:99;
    if(age<0||age>=24)return;
    for(let i=0;i<24&&count<limit;i++){
      if(noFlash&&(i&2))continue;
      const side=i%2?1:-1,sign=side*face;
      const front=i<2,crest=i>=2&&i<8,pair=(i>>1)-1;
      const t=age+1-(front?0:crest?pair:i%3),life=front?15:crest?10+pair:(snow?16:10)+i*5%8;
      if(t<=0||t>=life)continue;
      const a=t/life,fade=1-a,u=a*(2-a),arc=4*a*fade;
      const reach=spread*(skid?(side>0?1.12:.52):1);
      const alpha=(1-a*a)*(noFlash?.31:.74);
      if(front){
        const px=x+scale*sign*(7+reach*u);
        chip(px,floor-2*scale,sign*scale*(6+19*fade),-.8*scale,0,1.35*scale,tint,alpha,floor);
      }else if(crest){
        // The foot drives a wedge out along the deck. Overlap its base
        // with the front. Only the thinner droplets continue beyond it.
        const end=(.56+pair*.22)*reach*u;
        const w=scale*sign*end*.25,h=scale*arc*(pair===1?1:.45)*(wet?15:snow?10:6);
        const mid=x+scale*sign*(10+end*.75),r=(wet?2.45:3.1)*scale/(Math.hypot(w,h)||1);
        chip(mid,floor-2*scale-h,-w,h,-r*h,-r*w,pair===1&&wet?steel:tint,alpha*.87,floor);
      }else{
        const distance=reach*(.52+i*7%13*.052);
        const px=x+scale*sign*(11+distance*u),h=(skid?7:11)+(wet?2.38:snow?1.5:1.13)*(i*3%13);
        const vx=sign*distance*2*fade,vy=h*4*(2*a-1);
        const unit=scale/(Math.hypot(vx,vy)||1),length=unit*(wet?4.05:2.9),r=unit*(snow?2.45:1.35);
        chip(px,floor-scale*h*arc,vx*length,vy*length,-r*vy,r*vx,
          i%4?tint:steel,alpha*.88,floor);
      }
    }
  }

  const spray=[116,180,210],powder=[239,246,250],petal=[255,207,204],ash=[180,166,154];
  const rose=[202,92,111],leaf=[87,95,45],soil=[105,64,39],sand=[248,209,139];
  // Opposed ground jets push against the direction of travel at take-off.
  // At touchdown the leading foot drives the longer, flatter wave.
  function jump(e,age,left,right,floor,z,noFlash,weather){
    const {surface,lift,drift,rolling,hovering}=e;
    const wet=weather&&surface==='wet',snow=weather&&surface==='snow',grid=surface==='grid';
    const petals=weather&&e.weather==='petals',cinder=weather&&e.weather==='ash';
    const dust=surface==='dust'&&!petals&&!cinder;
    const tint=wet?spray:snow?powder:grid?ice:petals?petal:cinder?ash:dust?grit:slate;
    const baseTint=petals?leaf:dust?soil:wet?ice:tint;
    const scale=z*e.power,drive=lift?-drift:drift;
    const spread=(lift?48:68)*(rolling||hovering?1.26:1),wind=petals||snow||cinder;
    for(let i=0;i<(lift?14:18)&&count<limit;i++){
      const pair=i>>1;
      if(noFlash&&(pair&1))continue;
      const side=i&1?1:-1,base=side<0?left:right;
      const delay=pair<3?0:pair%3,t=age+1-delay;
      const life=Math.min(e.duration-delay,(lift?9:12)+(pair<3?0:(wind?4:0)+pair%5));
      if(t<=0||t>=life)continue;
      const u=t/life,fade=1-u,arc=4*u*fade;
      const emphasis=side*drive;
      const reach=scale*spread*(1+.45*emphasis);
      const alpha=(noFlash?.26:.75)*(1-u*u)*(.9+.1*emphasis);
      const distance=reach*u*(2-u);
      if(pair===0){
        // A low front stays attached to the ground during the compression.
        const w=Math.min(distance*.78,scale*(4+17*fade));
        chip(base+side*distance,floor-scale*2,side*w,grid?0:-scale*.6,0,
          scale*(rolling?1:1.75),baseTint,alpha,floor);
      }else if(pair<3){
        const tall=pair===1;
        const w=distance*(tall?.28:.49),h=scale*arc*(wet?18:snow?13:dust?12:grid?8:9)*
          (tall?1:.53)*(rolling||hovering?.55:1)*(lift?.8:1);
        // Keep the thick shoulder low, and point the narrow tip outwards.
        const r=scale*(wet?2.85:dust?5:3.6)/(Math.hypot(w,h)||1);
        chip(base+side*(distance*.17+w),floor-h-1,-side*w,h,-r*h,-side*r*w,
          tall?baseTint:dust?sand:tint,alpha*.88,floor);
      }else{
        const travel=side*reach*(.52+i*7%13*.058)+(wind?scale*9:0);
        const h=scale*(8+(wet?2.75:petals?3.6:snow?2:1.4)*(i*3%13))*
          (rolling||hovering?.55:1)*(lift?.76:1);
        const x=base+travel*u*(2-u),y=floor-h*arc;
        if(petals){
          // A light petal turns in the air. Let the narrower, darker side
          // show through against the pale flower bed without a flash.
          const angle=side*(i*2.35+t*.43),co=Math.cos(angle),si=Math.sin(angle);
          const radius=scale*(1.9+2.1*Math.abs(co));
          chip(x,y,scale*co*6.2,scale*si*6.2,-si*radius,co*radius,
            i%3?(co<0?rose:petal):leaf,alpha,floor);
          continue;
        }
        const vx=grid?0:travel*2*fade,vy=grid?-1:4*h*(2*u-1);
        const unit=scale/(Math.hypot(vx,vy)||1);
        const length=unit*(wet?4.1:2.9),r=unit*(wind?2.25:dust?1.8:1.35);
        chip(x,y,vx*length,vy*length,-r*vy,r*vx,
          dust?(i%3?soil:sand):i%3?tint:wet?powder:e.mechanical?steel:tint,alpha,floor);
      }
    }
  }

  function draw(c,s,{toX,toY,zoom=1,noFlash,reducedMotion,instancing}){
    count=0;backend='none';
    if(reducedMotion||!(zoom>0))return 0;
    // Arsenal supplies a separate camera and a synthetic FX list with no actors.
    const versus=s.a&&s.b,landings=versus&&root.CQC_DEGATS_DECOR?.landings?.(s);
    const jumps=versus&&root.CQC_DEGATS_DECOR?.jumps?.(s);
    if(!s.fx?.length&&!landings&&!jumps)return 0;
    const {width,height}=c.canvas;
    const floor=versus?toY(root.CQCCombat048Pass8?.FLOOR??568):Infinity;
    // New contacts get priority if many explosions overlap on the same tick.
    for(let j=(s.fx?.length||0)-1;j>=0 && count<limit;j--){
      const f=s.fx[j],mark=root.CQC_IMPACTS?.point(f),point=mark||f;
      const blast=f.kind==='blast'||mark?.detonation,heavy=mark?.kind==='heavy'&&!mark.device;
      const guard=f.kind==='guard'||(f.kind==='ring'&&(f.tag==='counter'||f.tag==='shield'));
      if(!blast&&!guard&&f.kind!=='hit')continue;
      if(f.tag==='smoke'||f.tag==='tranq'&&blast)continue;
      const age=f.max-f.t,life=blast?24:guard?14:heavy?20:18;
      if(mark?.secondary||!(age>=0 && age<life && f.t>0))continue;
      const x=toX(point.x),y=toY(point.y);
      if(!Number.isFinite(x)||!Number.isFinite(y))continue;
      // Birth frame and world position survive pauses, camera shifts and replay seeks.
      let seed=Math.imul(s.frame-age,73856093)^Math.imul(f.x,19349663)^Math.imul(f.y,83492791);
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const cool=guard||['tranq','electric','emp','rail','cold','shield'].includes(f.tag);
      const metal=mark?.metal||['blade','knife','spear','armor','precision'].includes(f.tag);
      const n=blast?24:guard?10:heavy?18:14,turn=random()*Math.PI*2;
      for(let k=0;k<n && count<limit;k++){
        const angle=turn+(k+random()*.72)*Math.PI*2/n;
        const speed=(.45+random()*.55)*(blast?10:guard?6:heavy?9:8);
        // A plate scatters fragments back towards the source. A soft hit carries through.
        const bias=blast||!mark?0:guard||metal?-.48:heavy?.57:.35;
        const vx=(Math.cos(angle)+bias)*(mark?.face||1)*speed,vy=Math.sin(angle)*speed*.76-(blast?3:1.9);
        const t=age+1,gravity=.28;
        let dx=vx,dy=vy+gravity*t,px=x+vx*t*zoom,py=y+(vy*t+gravity*t*t*.5)*zoom;
        let fade=1-age/life;
        const size=2+random()*5,thickness=(.65+random()*.8)*zoom;
        if(noFlash&&k%2)continue;
        if(py>=floor){
          // Solve the first contact analytically. After one lossy rebound
          // the chip slides to rest over six ticks, even on a replay seek.
          const impact=Math.sqrt(Math.max(0,vy*vy+2*gravity*(floor-y)/zoom));
          const hit=Math.max(0,(impact-vy)/gravity),u=Math.max(0,t-hit);
          const bounce=Math.min(2.35,impact*(metal?.43:.32)),flight=Math.min(u,2*bounce/gravity);
          const slide=u-flight;
          if(slide>=6)continue;
          dx=vx*.61*(1-slide/6);dy=slide>0?0:gravity*flight-bounce;
          px=x+vx*zoom*(hit+.61*(flight+slide*(1-slide/12)));
          py=floor-zoom*flight*(bounce-.5*gravity*flight);
          fade*=1-slide/6;
        }
        if(px< -12||py< -12||px>width+12||py>height+12)continue;
        const colour=cool?(k%3?ice:steel):mark?.kind==='psychic'?lilac:metal?(k%3?steel:gold):(k%3?gold:amber);
        const norm=Math.hypot(dx,dy)||1,length=size*zoom*fade;
        // Most upper-body impacts cannot touch the floor. Bound the full
        // rotated chip before evaluating the four vertices near the ground.
        const near=py+length+thickness>=floor-.001;
        chip(px,py,length*dx/norm,length*dy/norm,-thickness*dy/norm,thickness*dx/norm,
          colour,(noFlash?.38:.88)*fade,near?floor:undefined);
      }
    }
    if(landings||jumps){
      const weather=root.CQC_OPTIQUE_OPTIONS?.get?.()?.weather!==false;
      for(let j=(landings?.length||0)-1;j>=0&&count<limit;j--){
        const e=landings[j],x=toX(e.x);
        if(Number.isFinite(x+floor)&&x>=-180*zoom&&x<=width+180*zoom)
          landing(e,s.frame-e.time,x,floor,zoom,noFlash,weather);
      }
      for(let j=(jumps?.length||0)-1;j>=0&&count<limit;j--){
        const e=jumps[j],left=toX(e.left),right=toX(e.right);
        if(Number.isFinite(left+right+floor)&&right>=-180*zoom&&left<=width+180*zoom)
          jump(e,s.frame-e.time,left,right,floor,zoom,noFlash,weather);
      }
    }
    if(!count)return 0;
    if(instancing){
      try{
        if(batch(c)){backend='webgl2';return count;}
      }catch{available=false;}
    }
    canvas(c);backend='canvas2d';
    return count;
  }

  root.CQC_OPTIQUE_PARTICULES=Object.freeze({draw,status:()=>({backend,count,lost,available})});
})(globalThis);
