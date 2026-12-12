/* Eight VEILBREAK utility machines. All pivots, apertures and part windows
 * are in original PNG pixels, before the alpha trim. Only the caller sets
 * perspective, facing, lift, scale, support origin and screen position. */
(function(root){
  'use strict';
  const tau=Math.PI*2;
  // Leg windows [left,top,right,bottom, hingeX, ankleX,ankleY, cycleOffset].
  // The foot is a separate, level rigid plate. Diagonal pairs alternate on
  // the crawler. The three-legged hulls always keep two supports planted.
  const rigs={
    vb_enemy_tripod_tug:{
      eye:[1143,294,19],
      legs:[[495,621,730,822,614,591,748,0],
            [18,683,308,976,185,151,861,1/3],
            [977,669,1351,1006,1095,1175,877,2/3]]
    },
    vb_enemy_ceiling_crawler:{
      eye:[1085,444,28],
      legs:[[410,591,610,727,533,514,651,.5],
            [1285,618,1511,811,1365,1406,716,0],
            [14,588,237,775,138,130,663,0],
            [610,615,863,907,756,725,776,.5]]
    },
    vb_enemy_countermine_beetle:{
      eye:[1018,214,21], head:[787,38,306,235,925,266],
      legs:[[1174,746,1440,926,1277,1329,818,0],
            [29,743,250,939,142,146,818,1/3],
            [517,746,812,992,631,624,833,2/3]]
    },
    vb_enemy_hover_lens:{
      eye:[1201,537,27],
      // Centre and projected radii of the two openings inside the fixed rims.
      fans:[[431,177,319,73,461,190,77,47],[1417,234,244,51,1446,243,61,36]]
    },
    vb_enemy_tracked_shield:{eye:[1064,90,18]},
    vb_enemy_harpoon_drone:{
      eye:[946,241,20], head:[704,13,326,272,803,278],
      // Telescoping pads retract for travel, independently of the wheel hubs.
      pads:[[775,893,183,105,73],[1070,920,206,51,35]],
      wheels:[[225,808,52,81,138],[613,819,54,83,144]]
    },
    vb_enemy_fixed_sentry:{eye:[966,225,19],head:[164,12,1231,575,703,580]},
    vb_enemy_courier_scanner:{
      eye:[945,76,15],
      wheels:[[274,847,48,72,131],[887,875,54,79,141]]
    }
  };

  function line(c,x,y,u,v,size,color){
    c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function oval(c,x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();
  }
  function arc(c,x,y,rx,ry,start,len,size,color){
    c.strokeStyle=color;c.lineWidth=size;c.beginPath();
    c.ellipse(x,y,rx,ry,0,start,start+len);c.stroke();
  }
  function sample(c,image,x,y,w,h){
    c.drawImage(image,x,y,w,h,x,y,w,h);
  }
  function lamps(c,p,signal,x,y,r){
    if(p.dead){oval(c,x,y,r,r*1.1,'#111819');return;}
    const size=r*signal.level;
    oval(c,x,y,size*1.7,size*1.7,signal.color+'46');
    oval(c,x,y,size*.93,size,signal.color);
    oval(c,x-1,y-2,size*.48,size*.57,'#fffada');
    if(p.guard||p.hit||p.windup>0||p.strike>0){
      const offset=p.guard?Math.PI/2:0;
      const len=p.guard?2.45:.9+1.6*(p.still?0:p.windup);
      for(const a of [offset,offset+Math.PI])arc(c,x,y,r*2,r*2,a-len/2,len,10,signal.color);
    }
  }
  function leg(c,image,part,cycle,support,strength,stride,load){
    const [left,top,right,bottom,hinge,ankle,y,offset]=part;
    const t=((cycle+offset)%1+1)%1;
    const swing=Math.max(0,(t-support)/(1-support));
    // Ground travel cancels hull displacement exactly. Swing returns the foot
    // above the floor, then the original horizontal plate takes the load.
    const delta=stride*strength*(support*.5-t+swing*swing*(3-2*swing));
    const lift=strength*stride*.208*Math.sin(Math.PI*swing)**2;
    const x=ankle+delta, height=y-lift, w=right-left;
    const angle=Math.atan2(ankle-hinge,y-top)-Math.atan2(x-hinge,height-top)+load*.72;
    const length=Math.hypot(x-hinge,height-top);
    const radius=Math.min(34,w*.14);
    // The upper socket stays with the hull. The rigid sleeve turns about it
    // while the polished inner rod slides through, ending at the ankle.
    c.save();c.translate(hinge,top);c.rotate(-Math.atan2(x-hinge,height-top));
    // The compressed shoe support remains under the panel while bracing.
    if(load)line(c,0,0,0,length*.7,radius*(1.9+Math.abs(load)*.5),'#37352e');
    line(c,0,0,0,length,1.96*radius,'#1b1b19');
    line(c,0,0,0,length,1.53*radius,'#52483d');
    line(c,-radius*.25,0,-radius*.25,length,.45*radius,'#b2a68e');
    const sleeve=Math.min(length*.9,(.78+load*.1)*Math.hypot(ankle-hinge,y-top));
    c.beginPath();c.moveTo(-radius*1.52,-14);c.lineTo(radius*1.52,-14);
    c.lineTo(radius,sleeve);c.lineTo(-radius,sleeve);c.closePath();c.clip();
    c.rotate(Math.atan2(ankle-hinge,y-top));c.translate(-hinge,-top);
    sample(c,image,left,top-18,w,y-top+18);
    c.restore();
    c.save();c.translate(delta,-lift);
    sample(c,image,left,y,w,bottom-y);
    c.restore();
    // Two collars cover the variable overlap between the sleeve and its rod.
    for(const [a,b] of [[hinge,top],[x,height]]){
      oval(c,a,b,radius,radius,'#191e20');
      oval(c,a,b,radius*.79,radius*.83,'#58554b');
      arc(c,a,b,radius*.72,radius*.72,3.55+angle,1.65,7,'#c7b999');
      oval(c,a,b,radius*.36,radius*.39,'#34302b');
      line(c,a-9*Math.cos(angle),b-9*Math.sin(angle),a+9*Math.cos(angle),b+9*Math.sin(angle),4,'#c5b495');
    }
  }
  function fan(c,image,part,spin){
    const [x,y,w,h,hx,hy,hw,hh]=part;
    c.save();
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.clip();
    oval(c,x,y,w,h,'#10141670');
    line(c,x-w,y+13,hx,hy,18,'#342f28');
    line(c,hx,hy,x+w*.25,y+h,20,'#433b31');
    c.save();c.translate(x,y);c.scale(1,h/w);c.rotate(spin);
    for(let i=0;i<5;i++){
      c.rotate(tau/5);
      c.fillStyle='#302f2bdd';c.beginPath();c.moveTo(19,-26);
      c.lineTo(w-24,-85);c.lineTo(w,8);c.lineTo(32,32);c.fill();
      line(c,45,-27,w-30,-81,14,'#beae91c2');
    }
    c.restore();
    c.beginPath();c.ellipse(hx,hy,hw,hh,0,0,tau);c.clip();
    sample(c,image,hx-hw,hy-hh,hw*2,hh*2);c.restore();
  }
  function wheel(c,part,distance){
    const [x,y,w,h,radius]=part;
    // Signed displacement, so reversing or braking does not reset a wheel.
    const turn=distance/radius;
    for(let i=0;i<3;i++){
      const a=turn+i*tau/3;
      arc(c,x,y,w,h,a,.93,13,'#cabb92ac');
      line(c,x+Math.cos(a)*w*.55,y+Math.sin(a)*h*.55,
        x+Math.cos(a)*w,y+Math.sin(a)*h,12,'#272621');
    }
    // Sidewall marks keep their perspective around the nearer axle.
    for(let i=0;i<8;i++){
      const a=turn+i*tau/8;
      arc(c,x,y,w*1.56,h*1.52,a,.16,10,'#b3a68e85');
    }
  }
  function track(c,distance,brace){
    const offset=((distance%49)+49)%49;
    for(let t=offset;t<630;t+=49){
      const x=113+t,y=585+t*.198;
      line(c,x,y,x-28,y+11,8,'#dbc79fa3');
      const u=748-t,v=1008-t*.202;
      line(c,u,v-21,u-2,v,7,'#cebd988e');
    }
    for(const [x,y,r] of [[135,729,82],[252,821,49],[515,874,57],[700,855,105]]){
      const a=distance/(r+22);
      // The centre of each wheel sits behind the original suspension plate.
      arc(c,x,y,r*.79,r,.44,2.4,11,'#181917');
      const b=((a%1.12)+1.12)%1.12;
      for(let t=.48+b;t<2.66;t+=1.12)arc(c,x,y,r*.79,r,t,.29,10,'#ceb998b3');
    }
    arc(c,920,723,30,32,1.85+brace,2.5,12,'#c8af85');
  }
  function draw(c,image,b,p){
    const rig=rigs[p.id],sx=p.width/b.w,sy=p.height/b.h;
    const active=!(p.still||p.dead);
    const moving=active&&Number.isFinite(p.walk);
    const travel=moving?1:active?Math.max(0,1-(p.settle??1)):0;
    const frame=active?p.frame:0;
    const distance=active?(p.distance==null?(p.walk||0)*p.direction*b.h*.8/tau:p.distance/sy):0;
    const brace=p.brace??Number(p.guard),kick=p.kick??Number(p.hit);
    const effort=active ? p.windup*.6+(p.strike ? .6+.4*Math.sin(Math.PI*p.strike) : 0)
      +(p.recover ? .6*(1-p.recover) : 0) : 0;
    const load=active?brace-kick:0;
    const articulate=rig.legs&&(travel||load);
    const signal={
      color:p.hit?'#ff7754':p.guard?'#79eeff':p.strike?'#fff5b0':p.windup?'#ff9b3b':'#ffc060',
      level:p.hit||p.guard?1.38:p.still?1:1+.105*Math.sin(frame*.09)+effort*.52
    };
    const tilt=active?(.03*Math.sin(frame*.043)+brace*.105-kick*.115-effort*.073):0;
    const head=rig.head&&tilt!==0;
    // Cut each moving window out *before* presenting its native pixels in the
    // new location. Nothing is cleared on the shared stage or copied to disk.
    c.save();
    c.beginPath();c.rect(-8,-8,p.width+16,p.height+16);
    function mask(x,y,w,h){c.rect((x-b.x)*sx,(y-b.y)*sy,w*sx,h*sy);}
    if(head)mask(...rig.head);
    if(articulate)for(const [x,y,u,v] of rig.legs)mask(x,y,u-x,v-y);
    if(travel&&rig.pads)for(const part of rig.pads)mask(...part);
    if(active&&rig.fans)for(const [x,y,w,h] of rig.fans){
      c.moveTo((x+w-b.x)*sx,(y-b.y)*sy);
      c.ellipse((x-b.x)*sx,(y-b.y)*sy,w*sx,h*sy,0,0,tau);
    }
    c.clip('evenodd');
    c.drawImage(image,b.x,b.y,b.w,b.h,0,0,p.width,p.height);
    c.restore();
    c.save();c.scale(sx,sy);c.translate(-b.x,-b.y);c.lineCap='round';
    if(articulate){
      const tripod=rig.legs.length===3;
      const stride=b.h*.8/(tripod?3:2);
      for(const part of rig.legs)leg(c,image,part,distance/stride,tripod?2/3:.5,travel,stride,load);
    }
    if(rig.fans&&active){
      fan(c,image,rig.fans[0],frame*.181+distance*.002+effort);
      fan(c,image,rig.fans[1],-frame*.191-distance*.002-effort);
    }
    if(rig.pads&&travel)for(const [x,y,w,h,range] of rig.pads){
      const dy=Math.round(range*travel);
      c.drawImage(image,x,y,w,h,x,y-dy,w,h);
    }
    if(rig.wheels&&active)for(const part of rig.wheels)wheel(c,part,distance);
    if(p.id==='vb_enemy_tracked_shield'){
      if(active)track(c,distance,brace-kick);
      lamps(c,p,signal,1193,83,15);
    }
    if(p.id==='vb_enemy_courier_scanner'&&!p.dead){
      const y=320+42*Math.sin(frame*.063+effort);
      line(c,757,y,757,y+24,14,signal.color);
      line(c,1088,y+9,1088,y+33,14,signal.color);
      line(c,759,y+12,1086,y+21,7,signal.color+(p.guard||p.windup?'bf':'6f'));
      lamps(c,p,signal,1088,679,15);
    }
    if(head){
      const [x,y,w,h,u,v]=rig.head;
      if(p.id==='vb_enemy_fixed_sentry')oval(c,u,v,151,31,'#282521');
      c.translate(u,v);c.rotate(tilt);c.translate(-u,-v);
      sample(c,image,x,y,w,h);
    }
    lamps(c,p,signal,...rig.eye);
    c.restore();
  }
  root.VeilbreakSmall=Object.freeze({draw});
})(globalThis);
