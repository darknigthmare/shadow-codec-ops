/* Custodian K8 · paired linkages in the 1519 × 972 silhouette.
 * Model-space pivots refer to the untrimmed native component images. */
(function(root){
  'use strict';
  const {mount,axle,knee,impulse,step,lamp,ease}=root.VeilbreakJoints;
  const assets=Object.freeze({
    core:'originals/veilbreak/assets/rigs/custodian/core.png',
    hip:'originals/veilbreak/assets/rigs/custodian/hip.png',
    shin:'originals/veilbreak/assets/rigs/custodian/shin.png',
    foot:'originals/veilbreak/assets/rigs/custodian/foot.png',
    reel:'originals/veilbreak/assets/rigs/custodian/reel.png',
    upper:'originals/veilbreak/assets/rigs/custodian/upper.png',
    clamp:'originals/veilbreak/assets/rigs/custodian/clamp.png'
  });
  const hip=[686,181,356,854], shin=[337,224,1042,903], arm=[181,313,970,873];
  const size=(pin,length)=>length/Math.hypot(pin[2]-pin[0],pin[3]-pin[1]);
  // Socket, ankle at rest, sole, upper and lower length, scale of pad, gait.
  const stations=[[775,398,965,937,246,315,.218,1],[522,389,291,972,285,348,.231,0]];
  function layout(p){
    const t=p.still||p.dead?0:p.frame,move=impulse(p),drop=ease(p.collapse||0);
    const guard=p.brace||0,hit=p.kick||0;
    const steps=stations.map(row=>step(p,row[7],.29*972,66));
    const y=3*Math.sin(t*.05)+.12*(steps[0].y+steps[1].y)+10*move+42*guard+14*hit+119*drop;
    const shift=10*move-22*hit-12*guard;
    const legs=stations.map(([x,hy,px,py,u,l,s],i)=>{
      const gait=steps[i];
      const foot={x:px+gait.x,y:py+gait.y};
      const root={x:x+shift,y:hy+y},end={x:foot.x,y:foot.y-497*s};
      return {foot,root,end,bend:knee(root,end,u,l,1),u,l,s,planted:gait.planted};
    });
    const shoulder={x:979+shift,y:193+y};
    const phi=.82+.028*Math.sin(.046*t)-.37*move-.47*guard+.14*hit+.42*drop;
    const wrist={x:shoulder.x+263*Math.cos(phi),y:shoulder.y+263*Math.sin(phi)};
    const theta=.19+.05*Math.sin(.046*t+.7)-.32*move-.51*guard+.38*hit+.54*drop;
    return {t,y,move,shift,legs,shoulder,wrist,theta};
  }
  function leg(c,img,l){
    const {root,bend,end,foot,u,l:length,s}=l;
    c.save();
    c.fillStyle='#100d0b60';c.beginPath();c.ellipse(foot.x,foot.y-9,845*s,15,0,0,2*Math.PI);c.fill();
    mount(c,img.foot,foot.x,foot.y,1008,696,s);
    axle(c,img.shin,bend,end,shin,size(shin,length));
    axle(c,img.hip,root,bend,hip,size(hip,u));
    c.restore();
  }
  function draw(c,img,p){
    const {t,y,move,shift,legs,shoulder,wrist,theta}=layout(p);
    c.save();c.scale(p.width/1519,p.height/972);
    leg(c,img,legs[0]);
    mount(c,img.reel,39+shift-11*move,123+y,204,85,.379);
    const hull=surface({y,shift});
    mount(c,img.core,hull.x,hull.y,hull.ox,hull.oy,hull.scale);
    root.VeilbreakPanels?.surface(c,img.core,p,hull);
    leg(c,img,legs[1]);
    axle(c,img.upper,shoulder,wrist,arm,size(arm,263));
    mount(c,img.clamp,wrist.x,wrist.y,418,482,.287,theta);
    root.VeilbreakPanels?.marker?.(c,p,{x:738+shift,y:386+y},32);
    if(!p.dead){
      const color=['#ffaf44','#ff8229','#ff4326'][p.phase]||'#ffaf44';
      for(const x of [1178,1253,1320])lamp(c,211+shift+x*.515,279+y,36,color,.24+.19*Math.sin(t*.09)+(p.still?0:p.windup*.45));
    }
    c.restore();
  }
  const surface=({y,shift})=>({x:211+shift,y:3+y,ox:0,oy:0,scale:.515,angle:0});
  root.VeilbreakCustodian=Object.freeze({assets,layout,surface,draw});
})(globalThis);
