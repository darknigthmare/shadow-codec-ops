/* The stage is fixed to the floor. Distant scenery has a separate, very slow
 * drift. Its phase never depends on either fighter's coordinates. */
(function(root){
  'use strict';
  function plan(stage){
    if(stage.layers?.length!==5 || stage.layers.some(row=>!row.asset))return null;
    const order=stage.layerOrder;
    if(order?.length!==5 || new Set(order).size!==5)return null;
    const layers=order.map(role=>stage.layers.find(row=>row.role===role));
    return layers.every(Boolean)?layers:null;
  }
  async function load(stage,loadImage){
    const layers=plan(stage);
    if(!layers)return null;
    try{
      return await Promise.all(layers.map(async row=>({...row,stageId:stage.id,image:(await loadImage(row.asset)).image})));
    }catch{
      // The composite is already decoded and remains a complete playable backdrop.
      return null;
    }
  }
  function offset(row,frame,still){
    const {role,factor}=row;
    if(still || role==='floor')return 0;
    const t=frame/60;
    const range=row.render?.travel??Math.min(17,15*factor);
    return range*(.72*Math.sin(t*.29)+.28*Math.sin(t*.51));
  }
  // Only free-hanging planes have vertical travel. Their lamps share this offset.
  function offsetY(row,frame,still){
    if(still || row?.role!=='back')return 0;
    return root.VeilbreakScenery?.lift(row.stageId,frame)??0;
  }
  function draw(ctx,planes,frame,foreground){
    const still=root.VeilbreakFX.reducedMotion();
    if(still&&!foreground&&root.CQC_OPTIQUE?.stillBackground?.(ctx,planes,0,1,
       target=>paint(target,planes,frame,false,true)))return;
    paint(ctx,planes,frame,foreground,still);
  }
  function paint(ctx,planes,frame,foreground,still){
    for(const plane of planes){
      if((plane.role==='front')!==foreground)continue;
      const {x,y,width}=plane.render;
      const dx=offset(plane,frame,still),dy=offsetY(plane,frame,still);
      ctx.drawImage(plane.image,x+dx,y+dy,width,width*plane.image.naturalHeight/plane.image.naturalWidth);
      // Draw in the owning plane's coordinates before any opaque nearer scenery.
      if(!still&&!foreground&&plane.role!=='floor')
        root.VeilbreakScenery?.draw(ctx,plane.stageId,plane.role,frame,dx,dy);
    }
  }
  root.VeilbreakLayers=Object.freeze({plan,load,draw,offset,offsetY});
})(globalThis);
