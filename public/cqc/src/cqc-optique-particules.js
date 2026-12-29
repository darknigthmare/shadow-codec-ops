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

  function draw(c,s,{toX,toY,zoom=1,noFlash,reducedMotion,instancing}){
    count=0;backend='none';
    if(reducedMotion||!s.fx?.length||!(zoom>0))return 0;
    const {width,height}=c.canvas;
    // New contacts get priority if many explosions overlap on the same tick.
    for(let j=s.fx.length-1;j>=0 && count<limit;j--){
      const f=s.fx[j],blast=f.kind==='blast';
      const guard=f.kind==='guard'||(f.kind==='ring'&&(f.tag==='counter'||f.tag==='shield'));
      if(!blast&&!guard&&f.kind!=='hit')continue;
      if(f.tag==='smoke'||f.tag==='tranq'&&blast)continue;
      const age=f.max-f.t,life=blast?24:guard?14:18;
      if(!(age>=0 && age<life && f.t>0))continue;
      const mark=root.CQC_IMPACTS?.point(f),point=mark||f;
      if(mark?.secondary)continue;
      const x=toX(point.x),y=toY(point.y);
      if(!Number.isFinite(x)||!Number.isFinite(y))continue;
      // Birth frame and world position survive pauses, camera shifts and replay seeks.
      let seed=Math.imul(s.frame-age,73856093)^Math.imul(f.x,19349663)^Math.imul(f.y,83492791);
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const cool=guard||['tranq','electric','emp','rail','cold','shield'].includes(f.tag);
      const metal=mark?.metal||['blade','knife','spear','armor','precision'].includes(f.tag);
      const n=blast?24:guard?10:14,turn=random()*Math.PI*2;
      for(let k=0;k<n && count<limit;k++){
        const angle=turn+(k+random()*.72)*Math.PI*2/n;
        const speed=(.45+random()*.55)*(blast?10:guard?6:8);
        // A plate scatters fragments back towards the source. A soft hit carries through.
        const bias=blast||!mark?0:guard||metal?-.48:.35;
        const vx=(Math.cos(angle)+bias)*(mark?.face||1)*speed,vy=Math.sin(angle)*speed*.76-(blast?3:1.9);
        const t=age+1,gravity=.28,fall=vy+gravity*t;
        const px=x+vx*t*zoom,py=y+(vy*t+gravity*t*t*.5)*zoom;
        const fade=1-age/life;
        const length=(2+random()*5)*zoom*fade,thickness=(.65+random()*.8)*zoom;
        const colour=cool?(k%3?ice:steel):metal?(k%3?steel:gold):(k%3?gold:amber);
        if((noFlash && k%2)||px< -12||py< -12||px>width+12||py>height+12)continue;
        const norm=Math.hypot(vx,fall)||1,i=count++*stride;
        values[i]=px;values[i+1]=py;
        values[i+2]=length*vx/norm;values[i+3]=length*fall/norm;
        values[i+4]=-thickness*fall/norm;values[i+5]=thickness*vx/norm;
        values[i+6]=colour[0];values[i+7]=colour[1];values[i+8]=colour[2];
        values[i+9]=(noFlash ? .38 : .88)*fade;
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
