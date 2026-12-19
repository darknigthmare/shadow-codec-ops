/* Drydock Goliath. Four independent telescopic legs, articulated crane,
 * suspended grab and sliding counterweight. The original sprite is 1756 × 879. */
(function(root){
  'use strict';
  const {mount,axle,segment,ram,impulse,step,lamp,ease}=root.VeilbreakJoints;
  const assets=Object.freeze({
    boom:'originals/veilbreak/assets/rigs/goliath/boom.png',
    cab:'originals/veilbreak/assets/rigs/goliath/cab.png',
    claw:'originals/veilbreak/assets/rigs/goliath/claw.png',
    deck:'originals/veilbreak/assets/rigs/goliath/deck.png',
    foot:'originals/veilbreak/assets/rigs/goliath/foot.png',
    strut:'originals/veilbreak/assets/rigs/goliath/strut.png',
    weight:'originals/veilbreak/assets/rigs/goliath/weight.png'
  });
  const strut=[150,251,795,1310];
  const arm=[339,612,1827,78];
  const reach=601;
  // Socket, neutral pad centre, floor depth, width, diagonal pair and scale.
  const stations=[
    [614,490,502,795,222,1,.177],[1262,488,1458,808,262,0,.19],
    [370,504,199,865,290,0,.225],[925,492,1080,879,339,1,.218]
  ];
  function layout(p){
    const t=p.still||p.dead?0:p.frame, move=impulse(p), drop=ease(p.collapse||0);
    const a=step(p,0,.18*879,29), b=step(p,1,.18*879,29);
    const y=1.5*Math.sin(t*.042)+.12*(a.y+b.y)+8*move+12*(p.brace||0)+9*(p.kick||0)+55*drop;
    const legs=stations.map(([x,hy,px,py,width,side,size])=>{
      const gait=side?b:a;
      const foot={x:px+gait.x,y:py+gait.y};
      const root={x,y:hy+y}, end={x:foot.x,y:foot.y-width*.32};
      return {foot,root,end,width,size,side,planted:gait.planted};
    });
    const base={x:1079,y:364+y};
    const angle=-.508+.006*Math.sin(t*.036)+move*.159+(p.brace||0)*.05+drop*.27;
    const tip={x:base.x+reach*Math.cos(angle),y:base.y+reach*Math.sin(angle)};
    const pendulum=.021*Math.sin(t*.035)+.046*move+.05*(p.kick||0);
    const cable=251+42*move-22*drop;
    const hook={x:tip.x+Math.sin(pendulum)*cable,y:tip.y+Math.cos(pendulum)*cable};
    return {legs,y,base,tip,hook,pendulum,move,drop,t};
  }
  function leg(c,img,l){
    const {root:a,end:b,foot,width,size}=l;
    c.save();c.fillStyle='#100d0b60';c.beginPath();
    c.ellipse(foot.x,foot.y-10,width*.49,10,0,0,2*Math.PI);c.fill();
    mount(c,img.foot,foot.x,foot.y,884,813,width/1661);
    // The short exposed chrome extension runs from inside the leg to the ankle.
    const direction=Math.sign(b.x-a.x)||1;
    ram(c,a,b,width*.224);
    axle(c,img.strut,a,b,strut,size,direction);
    c.restore();
  }
  function draw(c,img,p){
    const {legs,y,base,tip,hook,pendulum,move,drop,t}=layout(p);
    c.save();c.scale(p.width/1756,p.height/879);
    for(const l of legs.slice(0,2))leg(c,img,l);
    mount(c,img.weight,45-25*move,137+y,75,24,.245);
    mount(c,img.cab,693,370+y,789,1009,.316,(p.kick||0)*-.026);
    const spool={x:942,y:235+y};
    const pin={x:base.x+.54*(tip.x-base.x),y:base.y+.54*(tip.y-base.y)+34};
    ram(c,{x:1185,y:429+y},pin,77);
    for(const off of [-13,-3,8]){
      const a={x:spool.x,y:spool.y+off}, b={x:tip.x,y:tip.y+off};
      segment(c,a,b,8,'#1d1919');segment(c,a,b,2,'#746a5d');
    }
    for(const off of [-9,9]){
      const a={x:tip.x+off,y:tip.y}, b={x:hook.x+off,y:hook.y+10};
      segment(c,a,b,10,'#1c1919');segment(c,a,b,3,'#635e53');
    }
    axle(c,img.boom,base,tip,arm,reach/Math.hypot(arm[2]-arm[0],arm[3]-arm[1]));
    mount(c,img.claw,hook.x,hook.y,573,72,.172,-pendulum);
    const deck=surface({y});
    mount(c,img.deck,deck.x,deck.y,deck.ox,deck.oy,deck.scale);
    root.VeilbreakPanels?.surface(c,img.deck,p,deck);
    for(const l of legs.slice(2))leg(c,img,l);
    const {root:a,end:b}=legs[3];
    root.VeilbreakPanels?.marker?.(c,p,{x:a.x+(b.x-a.x)*.71,y:a.y+(b.y-a.y)*.71},34);
    if(!p.dead){
      const color=['#ffae46','#ff8329','#ff452d'][p.phase]||'#ffae46';
      for(const x of [759,791,822])lamp(c,x,268+y,24,color,.27+.16*Math.sin(.084*t)+(p.still?0:p.windup*.41));
      if(!p.still&&p.windup)lamp(c,pin.x,pin.y,60,color,p.windup*.42);
    }
    c.restore();
  }
  const surface=({y})=>({x:146,y:238+y,ox:32,oy:106,scale:.56,angle:0});
  root.VeilbreakGoliath=Object.freeze({assets,layout,surface,draw});
})(globalThis);
