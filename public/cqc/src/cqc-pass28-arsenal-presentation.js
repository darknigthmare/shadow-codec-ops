/* Arsenal presentation and projectile travel use pure world geometry.
 * Native decoding, camera zoom, HP, locks and saves never change that geometry.
 */
(function(root,factory){
 'use strict';const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.CQC_PASS28_ARSENAL_PRESENTATION=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';const FLOOR=598,VIEW_WIDTH=1280;
 const encounterCameras=new WeakMap();
 // Every native encounter shares one stable world view, including the small
 // support robots. Player proximity and facing never refit the encounter.
 const finite=Number.isFinite;
 function validBounds(value){
  if(!value||![value.left,value.top,value.right,value.bottom].every(finite)||value.right<=value.left||value.bottom<=value.top)return null;
  return {left:value.left,top:value.top,right:value.right,bottom:value.bottom,width:value.right-value.left,height:value.bottom-value.top};
 }
 function geometry(state){
  const value=root.CQC_PASS18_MACHINES?.arsenalGeometry?.(state);
  const bounds=validBounds(value?.bounds),framingBounds=validBounds(value?.framingBounds);return bounds?{...value,bounds,framingBounds:framingBounds||bounds}:null;
 }
 function camera(state,options={}){
  const value=geometry(state),p=state?.player;
  if(!value||!p||![p.x,p.y].every(finite))return {zoom:1,centerX:640,tx:0,ty:0,floorY:FLOOR,geometry:null};
  const bounds=value.framingBounds||value.bounds;
  const width=finite(options.width)&&options.width>0?options.width:VIEW_WIDTH,height=finite(options.height)&&options.height>0?options.height:720;
  const screenFloor=FLOOR*height/720,screenScaleX=width/VIEW_WIDTH,screenScaleY=height/720;
  {
   // The simulation keeps x in [58,1220], with a 56px human half-envelope.
   // vy=-13/gravity=.72 gives a maximum 124px jump above the 212px silhouette.
   // Fit that complete lane plus the initial neutral boss, then keep the view.
   const key=[options.preview===true,options.hudVisible!==false,width,height].join('/');
   let owner=encounterCameras.get(state);
   if(!owner||owner.boss!==state.boss||owner.machine!==value.machineId||owner.scale!==value.scale){owner={boss:state.boss,machine:value.machineId,scale:value.scale,views:new Map()};encounterCameras.set(state,owner);}
   let view=owner.views.get(key);
   if(!view){
    const left=Math.min(bounds.left,2),right=Math.max(bounds.right,1276),top=Math.min(bounds.top,FLOOR-212-124),bottom=Math.max(FLOOR,bounds.bottom);
    const topPadding=(options.preview?28:options.hudVisible===false?36:144)*screenScaleY;
    const viewLeft=(!options.preview&&options.hudVisible!==false?332:56)*screenScaleX,viewRight=(!options.preview&&options.hudVisible!==false?1240:VIEW_WIDTH-56)*screenScaleX;
    const zoom=Math.min(1,(viewRight-viewLeft)/Math.max(1,right-left),(screenFloor-topPadding)/Math.max(1,bottom-top));
    const centerX=(left+right)/2;
    view=Object.freeze({zoom,centerX,tx:(viewLeft+viewRight)/2-centerX*zoom,ty:screenFloor-bottom*zoom,floorY:screenFloor-(bottom-FLOOR)*zoom,
     cameraPolicy:'fixed-encounter-world',worldFrame:Object.freeze({left,right,top,bottom})});owner.views.set(key,view);
   }
   return {...view,worldFrame:{...view.worldFrame},geometry:value};
  }

 }
 function project(point,view){return {x:point.x*view.zoom+view.tx,y:point.y*view.zoom+view.ty};}
 // The three breakable locks belong to the CQC launch stand, outside the
 // source missile rig. Drawing and impacts share the existing part centres.
 function clampPoint(state,index){
  if(state?.def?.id!=='bic'||index<0||index>=3)return null;
  const part=state.def.parts[index];
  if(!part)return null;
  return {x:state.boss.x+part.x,y:state.boss.y+part.y,r:part.r};
 }
 function release(state,index){
  if(state.hp[index]>0)return 0;
  const destroyed=state.eventLog?.findLast(e=>e.event==='destroy'&&e.part===index);
  const t=destroyed?Math.max(0,Math.min(1,(state.tick-destroyed.tick)/24)):1;
  return 1-(1-t)**3;
 }
 function drawLaunchClamps(c,state){
  const centre=clampPoint(state,1);
  if(!centre)return;
  const dark='#121819',lit='#a7a994',steel='#596260',shadow='#303936';
  const plate=(x,y,w,h,fill)=>{
   c.fillStyle=fill;c.fillRect(x,y,w,h);
   c.fillStyle=lit;c.fillRect(x,y,w,1.3);
   c.fillStyle=dark;c.fillRect(x,y+h-2,w,2);
  };
  const bolt=(x,y,r,fill)=>{
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  };
  const lamp=(x,y,open)=>{
   c.fillStyle=dark;c.fillRect(x-7,y-4,14,8);
   c.fillStyle=open?'#552e20':(state.tick%60<42?'#ffc665':'#bb7836');
   c.fillRect(x-5,y-2,10,4);
  };
  const split=release(state,1);
  c.save();
  c.translate(centre.x,centre.y);
  for(const side of [-1,1]){
   const index=side<0?0:2,point=clampPoint(state,index),open=release(state,index);
   const x=Math.abs(point.x-centre.x),y=point.y-centre.y,floor=state.boss.y-centre.y;
   c.save();c.scale(side,1);
   // Lower guide rail, fixed column and diagonal strut.
   plate(0,0,x+12,13,shadow);
   plate(x-23,floor-12,46,12,shadow);
   plate(x-12,y,24,floor-y-12,steel);
   c.fillStyle=shadow;c.fillRect(x-8,y+13,11,floor-y-25);
   for(let j=y+20;j<floor-13;j+=16)plate(x-9,j,14,5,dark);
   c.save();c.translate(x-4,y+11);c.rotate(.52);
   plate(-6,0,12,78,shadow);plate(-4,8,7,44,steel);c.restore();
   // A fired retaining pin frees a split collar and exposes the piston.
   c.save();c.translate(36*split,0);
   plate(0,-14,33,26,steel);plate(3,-9,24,16,shadow);
   lamp(14,-1,state.hp[1]<=0);bolt(29,0,2.4,lit);c.restore();
   c.translate(x,y);
   plate(-17,-18,34,36,shadow);
   c.save();c.rotate(-open*1.04);
   const length=x-13-33*open;
   plate(-length,-5,length,10,lit);
   plate(-48,-10,50,20,steel);
   plate(-length-1,-18,18,36,shadow);
   plate(-length+6,-14,6,28,steel);
   for(let j=0;j<3;j++)plate(-43+8*j,-9,4,18,'#c8954c');
   c.restore();
   bolt(0,0,15,dark);bolt(0,0,12,steel);bolt(0,0,8,shadow);
   lamp(0,0,state.hp[index]<=0);
   for(const a of [-12,12])for(const b of [-13,13])bolt(a,b,1.8,lit);
   c.restore();
  }
  c.restore();
 }
 function targetPoint(state,index){
  const clamp=clampPoint(state,index);
  if(clamp)return clamp;
  const point=root.CQC_PASS18_MACHINES?.arsenalTargetPoint?.(state,index);
  return point&&[point.x,point.y,point.r].every(finite)&&point.r>0 ? {x:point.x,y:point.y,r:point.r} : null;
 }
 function travelFrames(distance,speed,minimum){
  return finite(distance)&&finite(speed)&&speed>0 ? Math.max(minimum,Math.ceil(Math.max(0,distance)/speed)+32) : minimum;
 }
 function projectileBounds(state){
  const value=geometry(state);if(!value)return {left:-150,top:-150,right:1450,bottom:900};
  const p=state.player||{},bounds=value.bounds;
  return {left:Math.min(-150,bounds.left,finite(p.x)?p.x:300)-256,
   top:Math.min(-150,bounds.top,finite(p.y)?p.y-212:386)-256,
   right:Math.max(1450,bounds.right,finite(p.x)?p.x:300)+256,
   bottom:Math.max(900,bounds.bottom,finite(p.y)?p.y:FLOOR)+256};
 }
 return Object.freeze({version:'cqc-pass37-arsenal-presentation/1',FLOOR,geometry,camera,project,targetPoint,drawLaunchClamps,travelFrames,projectileBounds});
});
