/* Eight VEILBREAK machines, one native PNG each. The outer renderer owns
 * orientation, combat size and floor. Shapes below are in the uncropped PNG.
 * Every independent cut is removed from the base before being drawn again.
 * No pixel reads, secondary canvas or image mutation on the render path. */
(function(root){
  'use strict';
  const tau=Math.PI*2;
  const {sin,cos,hypot,atan2}=Math;

  // Separate silhouettes, ordered rear to front. The top part turns about
  // the original bearing. Everything below the ankle cut travels level.
  function leg(x,y,ankle,sole,phase,points,seat,opening){
    return {x,y,ankle,sole,phase,cut:part(points),seat:seat&&part(seat),opening:opening&&part(opening)};
  }
  function part(points){
    const xs=points.filter((_,i)=>!(i%2)),ys=points.filter((_,i)=>i%2);
    const x=Math.min(...xs),y=Math.min(...ys);
    return {points,x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
  }

  const rigs={
    vb_enemy_tripod_tug:{
      eye:[1143,294,19],
      legs:[
        leg(633,572,598,724,0,[479,655,543,590,588,519,624,543,688,551,722,564,744,615,727,827,494,828],
          [584,515,711,530,687,581,648,595,593,569]),
        leg(370,530,154,845,1/3,[26,693,243,430,327,437,395,454,422,503,420,553,400,579,
          361,606,338,647,294,674,245,773,281,859,309,969,23,976]),
        leg(971,558,1173,846,2/3,[913,509,942,477,1047,468,1132,480,1272,687,1345,1000,1063,1000,
          1061,852,1002,753,971,664,954,622,930,606])
      ]
    },
    vb_enemy_ceiling_crawler:{
      eye:[1085,444,28],
      legs:[
        leg(548,577,513,651,.5,[434,596,479,552,514,559,611,568,596,632,605,733,422,733]),
        leg(1278,550,1405,718,0,[1243,539,1260,519,1287,506,1294,481,1398,485,1510,660,1509,812,
          1303,812,1292,640,1259,590,1242,565],
          [1234,522,1283,497,1301,498,1312,555,1276,583,1236,575],
          [1243,469,1543,461,1543,926,1140,926,1140,593,1243,573]),
        leg(292,490,132,681,0,[26,592,173,414,222,412,287,418,308,434,335,482,333,503,314,528,276,552,
          213,591,186,654,240,775,30,775],
          [282,463,341,476,344,548,291,554,263,540]),
        leg(884,545,720,787,.5,[616,746,690,582,757,493,786,485,816,462,861,460,887,476,
          919,532,913,573,869,593,829,688,844,907,607,907],
          [730,485,853,453,913,471,925,568,828,598,760,565,726,564])
      ]
    },
    vb_enemy_countermine_beetle:{
      eye:[1018,214,21],
      head:part([772,34,1097,34,1095,258,991,271,860,271,801,254,777,228]),
      pivot:[925,266],
      legs:[
        leg(1231,681,1323,841,0,[1167,674,1224,669,1243,662,1262,642,1273,635,1335,663,
          1389,720,1431,922,1217,922,1218,786,1162,733],
          [1150,651,1264,635,1266,705,1210,734,1150,696],
          [1110,678,1224,669,1243,662,1262,642,1273,635,1435,626,1540,953,1110,956]),
        leg(264,677,137,840,1/3,[36,728,158,570,224,569,280,588,304,629,303,682,290,712,
          215,799,219,939,35,939]),
        leg(760,661,622,871,2/3,[538,751,567,743,599,679,633,629,662,597,697,593,749,598,774,617,
          783,655,777,693,752,718,692,795,716,863,758,989,541,989],
          [570,596,791,563,795,689,731,725,700,721,669,707,573,706])
      ]
    },
    vb_enemy_hover_lens:{
      eye:[1201,537,27],
      ducts:[
        {pin:[1367,352],shell:part([1099,261,1112,131,1739,135,1739,461,1405,455,
          1297,465,1297,393,1289,378,1246,352,1180,299,1117,266]),
          rim:[1429,238,274,58,.08],hub:[1441,243,68,39]},
        {pin:[787,431],shell:part([47,68,792,64,775,271,761,306,701,339,761,386,
          822,387,812,462,729,466,645,435,518,432,291,393,43,342]),
          rim:[430,175,323,75,.057],hub:[457,189,76,45]}
      ]
    },
    vb_enemy_tracked_shield:{
      eye:[1064,90,18],
      plate:part([748,284,792,112,828,84,836,5,1291,4,1352,90,1387,451,1449,599,
        1443,671,1448,742,1391,766,913,906,916,829,889,767,871,680,815,582,784,471]),
      link:part([814,545,829,528,852,527,872,543,966,695,969,729,953,755,923,765,
        899,755,881,723,815,582,811,558])
    },
    vb_enemy_harpoon_drone:{
      eye:[946,241,20],
      head:part([688,187,702,13,1038,14,1031,295,845,286,740,265,723,238,708,212]),
      pivot:[802,275],
      pads:[
        {pin:[826,838],ankle:[870,944],lift:56,
          cut:part([809,854,825,836,852,836,899,931,925,933,954,946,954,993,774,992,774,925,829,922])},
        {pin:[1122,827],ankle:[1186,926],lift:50,
          cut:part([1096,848,1112,825,1134,825,1211,914,1241,917,1263,944,1263,969,1087,968,1097,927,1130,916,1147,916])}
      ],
      wheels:[[228,807,51,82,141],[615,824,54,84,151]]
    },
    vb_enemy_fixed_sentry:{
      eye:[966,225,19],pivot:[703,581],
      head:part([158,12,1394,11,1396,467,957,462,849,579,710,587,531,591,385,588,177,477]),
      carrier:part([171,143,332,147,401,153,444,167,469,188,472,227,460,327,
        437,373,418,447,418,472,397,471,170,462])
    },
    vb_enemy_courier_scanner:{
      eye:[945,76,15],
      arch:part([624,0,1129,0,1127,164,992,162,923,136,795,120,626,124]),
      slides:[
        part([740,158,771,158,771,230,740,230]),
        part([1069,192,1104,192,1104,257,1069,257])
      ],
      wheels:[[276,845,49,72,131],[888,875,55,80,147]]
    }
  };

  // The travelling end of the tool stays clear of the armour cut and
  // the struts. Use native pixels and the same bearing as the lamp socket.
  const tools={
    vb_enemy_tripod_tug:[
      {pivot:[1281,369],angle:.29,cut:part([1274,350,1314,315,1468,315,1468,397,
        1395,397,1381,371,1345,367,1331,390,1304,390,1301,379,1274,372])},
      {pivot:[1282,438],angle:-.27,cut:part([1277,439,1302,434,1306,418,1322,418,
        1345,445,1388,449,1401,418,1468,413,1468,490,1288,490,1277,464])}
    ],
    vb_enemy_ceiling_crawler:[
      {pivot:[1030,438],angle:.125,eye:true,cut:part([1023,450,1025,435,1064,391,
        1194,385,1234,406,1213,481,1043,501,1021,487])}
    ],
    vb_enemy_harpoon_drone:[
      {pivot:[1220,547],angle:-.08,slide:[25,5],cut:part([1217,528,1247,531,1250,486,
        1356,486,1356,641,1228,641,1229,584,1214,570])}
    ],
    vb_enemy_countermine_beetle:[
      {pivot:[1384,621],angle:0,slide:[14,16],cut:part([1367,627,1386,601,
        1441,602,1441,681,1419,682,1381,641])}
    ]
  };
  function implement(c,image,tool,p,signal,rig){
    const {cut,pivot:[x,y],angle,slide,eye}=tool;
    const drive=p.stroke.slide,dx=(slide?.[0]||0)*drive,dy=(slide?.[1]||0)*drive;
    if(slide){
      // A short shaft rides behind a retracting bit or harpoon.
      const size=slide[0]>18?24:17;
      line(c,x,y,x+dx,y+dy,size,'#231e1d');
      line(c,x,y-2,x+dx,y+dy-2,size*.57,'#847466');
      line(c,x,y-4,x+dx,y+dy-4,2,'#d4c7a9');
    }else{
      c.save();clip(c,cut);
      if(eye)oval(c,x+55,y,111,58,'#242527');
      else oval(c,x,y,31,25,'#232021');
      c.restore();
    }
    c.save();turn(c,x,y,angle*drive,dx,dy);
    layer(c,image,cut);
    if(eye){
      p.pin?.(0,rig.eye[0],rig.eye[1]);
      lamps(c,p,signal,...rig.eye);
    }
    c.restore();
  }

  // One cosmetic access cover per machine. Each contour follows a real seam
  // in the source PNG. The pin, signed play and landing lane are independent.
  // The sentry cover belongs to the swivelling shell, not the fixed support.
  function cover(pin,play,lane,points){
    const cut=part(points);
    // The first two vertices form a stable edge straddling the landed centre.
    const rest=Math.sign(play)*Math.PI-atan2(points[3]-points[1],points[2]-points[0]);
    return {pin,play,lane,cut,rest,cx:cut.x+cut.w/2,cy:cut.y+cut.h/2};
  }
  const covers={
    vb_enemy_tripod_tug:cover([821,202],.42,424,
      [824,190,951,201,960,209,922,277,909,284,799,269,792,262,811,200]),
    vb_enemy_ceiling_crawler:cover([727,383],-.23,365,
      [527,326,654,342,662,351,770,364,774,379,723,416,704,446,546,431,
        521,381,444,379,441,369,474,333]),
    vb_enemy_hover_lens:cover([1002,367],-.34,641,
      [876,555,901,403,915,357,920,343,998,349,1047,375,1030,438,984,558,974,565]),
    vb_enemy_tracked_shield:cover([415,488],-.26,1159,
      [189,430,440,473,438,565,202,531,174,504,174,445]),
    vb_enemy_countermine_beetle:cover([545,520],-.35,379,
      [379,501,549,509,561,518,560,611,389,610,361,573,361,511]),
    vb_enemy_harpoon_drone:cover([407,617],.37,1043,
      [396,607,541,606,577,627,530,694,373,693,354,656]),
    vb_enemy_fixed_sentry:cover([558,164],.28,513,
      [546,147,703,182,716,193,680,284,607,350,546,307,485,277,533,183]),
    vb_enemy_courier_scanner:cover([530,503],-.27,572,
      [269,489,558,491,560,569,501,568,476,593,271,594])
  };

  function unit(n){return Math.max(0,Math.min(1,n));}

  // No accumulated offsets. Both the loosened hinge and the released part
  // can be replayed directly at any simulation tick, in either facing.
  function damagePose(p,b,panel){
    if(!(p.damage>.16))return null;
    const {pin:[x,y],play,lane,cut,rest,cx,cy}=panel;
    const wear=unit((p.damage-.16)/.84);
    const fall=p.dead?(p.still?1:unit(p.collapse||0)):0;
    const loose=p.still||p.dead?0:.18*sin(p.frame*.27+x)+.11*sin(p.frame*.13+y)+.32*(p.kick||0);
    const angle=play*wear*(.86+loose+.69*unit(fall/.12));
    if(fall<=.12)return {angle,dx:0,dy:0,wear};

    // The last hinge pose determines the release centre and orientation.
    // Spin about that centre in flight. At contact use the lowest projected
    // vertex, rather than the unrotated bounding box, to meet the ground.
    const t=unit((fall-.12)/.71),bounce=unit((fall-.83)/.17);
    const spin=angle+(rest-angle)*t+.12*sin(Math.PI*bounce)*(1-bounce);
    const a=cos(spin),s=sin(spin);
    let extent=-Infinity;
    for(let i=0;i<cut.points.length;i+=2){
      extent=Math.max(extent,s*(cut.points[i]-cx)+a*(cut.points[i+1]-cy));
    }
    const actorSpace=root.VeilbreakSpace?.shape?.(p.actor);
    const lift=actorSpace?.lift?actorSpace.lift/actorSpace.h:0;
    const deck=b.y+b.h*(1+lift)-extent-3;
    const u=cx-x,v=cy-y;
    const startX=x+u*cos(angle)-v*sin(angle),startY=y+u*sin(angle)+v*cos(angle);
    const coast=16*Math.sign(lane-startX);
    const centerX=startX+(lane-startX-coast)*t+coast*bounce*(2-bounce);
    const rise=b.h*.25*t*(1-t),rebound=b.h*.135*bounce*(1-bounce);
    const centerY=Math.min(deck,startY+(deck-startY)*t*t-rise)-rebound;
    return {angle:spin,dx:centerX-(x+u*a-v*s),dy:centerY-(y+u*s+v*a),wear,free:t};
  }

  function drawCover(c,image,panel,pose){
    const {pin:[x,y],cut}=panel;
    const {angle,dx,dy,wear}=pose;
    // Backing plate and two short ribs are only visible through the opening.
    c.save();clip(c,cut);
    c.fillStyle='#242221';c.fillRect(cut.x-2,cut.y-2,cut.w+4,cut.h+4);
    for(const n of [.35,.63]){
      const u=cut.x+cut.w*n;
      line(c,u,cut.y,u-16,cut.y+cut.h,17,'#121518');
      line(c,u+6,cut.y,u-10,cut.y+cut.h,4,'#615a4d');
    }
    oval(c,x,y,10,10,'#8e8067');
    c.restore();

    c.save();turn(c,x,y,angle,dx,dy);
    // Retain the match's knockout treatment but let the loose edge catch
    // enough light to remain visible against the darkened shell.
    if(pose.free&&typeof c.filter==='string'&&c.filter!=='none'){
      c.filter+=' brightness('+(1+.7*unit(pose.free*4))+')';
    }
    layer(c,image,cut);
    c.beginPath();shape(c,cut);c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#171718';c.stroke();
    if(wear>.35){
      const r=cut.points;
      line(c,r[0],r[1],r[2],r[3],5,'#c7af8c');
      oval(c,x,y,8,8,'#2d2925');oval(c,x-1,y-2,4,4,'#bfad8c');
    }
    c.restore();
  }

  function shape(c,cut){
    const pts=cut.points;
    c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();
  }
  function clip(c,cut){
    c.beginPath();shape(c,cut);c.clip();
  }
  function turn(c,x,y,angle,dx=0,dy=0){
    c.translate(x+dx,y+dy);c.rotate(angle);c.translate(-x,-y);
  }
  function layer(c,image,cut){
    c.save();clip(c,cut);
    sample(c,image,cut.x,cut.y,cut.w,cut.h);
    c.restore();
  }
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

  // In the contact interval the pad's local x exactly subtracts signed
  // chassis displacement. The return is eased with zero slip at both ends.
  function step(leg,distance,stride,support,travel,load){
    const t=((distance/stride+leg.phase)%1+1)%1;
    const swing=Math.max(0,(t-support)/(1-support));
    const dx=stride*travel*(support*.5-t+swing*swing*(3-2*swing));
    const dy=-stride*travel*.208*sin(Math.PI*swing)**2;
    const sag=load*7+dy*.2;
    const a=leg.ankle-leg.x,b=leg.sole-leg.y;
    const angle=atan2(a,b)-atan2(a+dx,b+dy-sag);
    return {dx,dy,sag,angle};
  }
  // The actual painted strut stays rigid, including its knee housing. A short
  // sliding piston behind it takes up the difference in the ankle distance.
  function strutPin(pin,{x,y,ankle,sole}){
    pin?.(1,x+(ankle-x)*.24,y+(sole-y)*.24);
  }
  function strut(c,image,leg,motion,pin){
    const {x,y,ankle,sole,cut}=leg,{dx,dy,sag,angle}=motion;
    const u=ankle+dx,v=sole+dy;
    const a=u-x,b=v-y-sag,d=hypot(a,b);
    const radius=Math.min(43,hypot(ankle-x,sole-y)*.17);
    const sleeve=Math.min(d*.75,hypot(ankle-x,sole-y)*.68);
    // Behind the crown is a dark bearing seat, partly occluded in the PNG.
    c.save();clip(c,cut);
    if(leg.seat){
      c.beginPath();shape(c,leg.seat);c.fillStyle='#242320';c.fill();
    }
    oval(c,x,y,radius,radius*1.06,'#292725');
    c.restore();
    c.save();c.translate(x,y+sag);c.rotate(-atan2(a,b));
    line(c,0,sleeve,0,d,radius*1.65,'#191a1c');
    line(c,0,sleeve,0,d,radius*1.33,'#564c40');
    line(c,-radius*.19,sleeve,-radius*.19,d,radius*.52,'#b3a68e');
    line(c,-radius*.22,sleeve,-radius*.22,d,radius*.16,'#e1d6be');
    c.restore();
    // The upper plate disappears into its socket on compression. No part of
    // the translated shoe is re-sampled in the rotating layer.
    c.save();
    c.beginPath();c.rect(-250,-200,2400,v+216);c.clip();
    if(leg.opening)clip(c,leg.opening);
    turn(c,x,y,angle,0,sag);
    strutPin(pin,leg);
    clip(c,cut);
    sample(c,image,cut.x,cut.y,cut.w,sole-cut.y);
    c.restore();
    c.save();c.translate(dx,dy);
    sample(c,image,cut.x,sole,cut.w,cut.y+cut.h-sole);
    c.restore();
  }

  // The housings rock around separate mounts. Only the blades are projected
  // into the local plane of the opening. The native hubs rotate with neither.
  function duct(c,image,pod,rock,spin,pin){
    const [x,y,w,h,rake]=pod.rim,[hx,hy,hw,hh]=pod.hub;
    c.save();turn(c,...pod.pin,rock);
    pin?.(1,hx,hy);
    clip(c,pod.shell);
    c.save();
    c.beginPath();c.ellipse(x,y,w,h,rake,0,tau);c.clip();
    c.save();turn(c,x,y,rake);oval(c,x,y-35,w*1.3,h*.95,'#2b251e');c.restore();
    line(c,x-w,y+8,hx,hy,16,'#312c26');
    line(c,hx,hy,x+w*.24,y+h,19,'#433b31');
    c.save();c.translate(hx,hy);c.rotate(rake);c.scale(1,h/w);c.rotate(spin);
    for(let i=0;i<5;i++){
      c.rotate(tau/5);
      c.fillStyle='#35312e';c.beginPath();c.moveTo(19,-26);
      c.lineTo(w-28,-118);c.lineTo(w,15);c.lineTo(32,35);c.fill();
      line(c,45,-31,w-30,-112,7,'#776e62');
    }
    c.restore();c.restore();
    c.beginPath();
    c.rect(pod.shell.x,pod.shell.y,pod.shell.w,pod.shell.h);
    c.moveTo(x+w*cos(rake),y+w*sin(rake));
    c.ellipse(x,y,w,h,rake,0,tau);
    c.moveTo(hx+hw,hy);c.ellipse(hx,hy,hw,hh,0,0,tau);
    c.clip('evenodd');
    sample(c,image,pod.shell.x,pod.shell.y,pod.shell.w,pod.shell.h);
    c.restore();
  }

  // Both pad carriers retract along the original inclined slide. The upper
  // socket hides the extra length while the tread below stays horizontal.
  function stabiliser(c,image,pad,travel){
    const [x,y]=pad.pin,[u,v]=pad.ankle;
    const dy=-travel*pad.lift,dx=dy*(u-x)/(v-y);
    if(x>1000){
      c.save();clip(c,pad.cut);
      oval(c,1132,807,118,134,'#201e1c');
      arc(c,1132,807,96,123,.41,1.8,14,'#2c2823');
      c.restore();
    }
    c.save();
    c.beginPath();c.rect(x-92,y,237,182);c.clip();
    c.translate(dx,dy);layer(c,image,pad.cut);
    c.restore();
  }

  // Two independent sliders inside the gantry. The lens pixels, not just
  // the light between them, travel along the fixed guide grooves.
  function gantry(c,image,rig,p,signal,stroke,scan){
    c.save();c.translate(0,stroke);layer(c,image,rig.arch);
    p.pin?.(0,rig.eye[0],rig.eye[1]);
    lamps(c,p,signal,...rig.eye);c.restore();
    for(const slide of rig.slides){
      const {x,y,w,h}=slide;
      c.fillStyle='#241f1b';
      c.fillRect(x-2,y-2,w+4,h+5);
      line(c,x+w*.4,y+12,x+w*.4,y+h,6,'#6b4c29');
      c.save();c.translate(0,scan+stroke);
      layer(c,image,slide);
      c.restore();
    }
    const y=scan+stroke;
    line(c,754,192+y,1084,224+y,10,signal.color+(p.guard||p.windup?'cf':'a6'));
    lamps(c,p,signal,748,193+y,12);
    lamps(c,p,signal,1079,224+y,12);
  }

  // The moving front panel rides the end of the visible short rocker.
  // Compute its translation from the same pin arc, then pitch about that pin.
  function shield(c,image,rig,p,signal,rock,pitch){
    const x=837,y=563,u=920,v=721;
    const dx=(u-x)*(cos(rock)-1)-(v-y)*sin(rock);
    const dy=(u-x)*sin(rock)+(v-y)*(cos(rock)-1);
    // Reveal the dark stationary frame where the front plate uncovers it.
    c.save();clip(c,rig.plate);
    c.fillStyle='#282624';c.fillRect(735,252,205,345);
    c.fillStyle='#1b1b19';c.fillRect(763,515,242,179);
    c.beginPath();c.moveTo(890,641);c.lineTo(1407,641);c.lineTo(1407,760);
    c.lineTo(916,891);c.closePath();c.fill();
    c.restore();
    c.save();turn(c,u,v,pitch,dx,dy);
    p.pin?.(0,1100,345);
    clip(c,rig.plate);
    c.beginPath();shape(c,rig.link);c.fillStyle='#332f29';c.fill();
    c.beginPath();c.rect(730,0,757,915);shape(c,rig.link);c.clip('evenodd');
    sample(c,image,rig.plate.x,rig.plate.y,rig.plate.w,rig.plate.h);
    lamps(c,p,signal,...rig.eye);
    lamps(c,p,signal,1193,83,15);
    c.restore();
    c.save();turn(c,x,y,rock);
    layer(c,image,rig.link);
    c.restore();
  }

  function housing(c,image,rig,p,signal,tilt,load,damage){
    const [x,y]=rig.pivot;
    if(rig.carrier)oval(c,x,y,161,29,'#282521');
    else oval(c,x,y-1,52,15,'#2f2b27');
    c.save();turn(c,x,y,tilt);
    if(!rig.carrier)p.pin?.(0,rig.eye[0],rig.eye[1]);
    clip(c,rig.head);
    if(rig.carrier){
      // The rear case rides its own damped runner inside the moving housing.
      c.fillStyle='#242324';c.fillRect(381,189,90,261);
      c.save();c.translate(-load*13,-load*18);
      p.pin?.(0,362,297);
      layer(c,image,rig.carrier);
      c.restore();
      c.beginPath();c.rect(149,0,1280,627);shape(c,rig.carrier);
      if(damage)shape(c,covers[p.id].cut);
      c.clip('evenodd');
    }
    sample(c,image,rig.head.x,rig.head.y,rig.head.w,rig.head.h);
    lamps(c,p,signal,...rig.eye);
    c.restore();
  }

  // The wheel centre is recessed behind an oval rim. Carry the visible
  // polished studs on the same ellipse rather than skewing the tyre bitmap.
  function wheel(c,part,distance){
    const [x,y,w,h,radius]=part;
    const spin=distance/radius;
    for(let i=0;i<6;i++){
      const a=spin+i*tau/6;
      const u=x+cos(a)*w*.73,v=y+sin(a)*h*.73;
      oval(c,u,v,6,9,'#292822');
      oval(c,u-1,v-1,4,6,'#ad9d79');
    }
    for(let i=0;i<8;i++){
      const a=spin+i*tau/8;
      arc(c,x,y,w*1.56,h*1.52,a,.16,10,'#b3a68e85');
    }
  }

  // The visible straight runs roll in opposite directions, with the
  // bottom run cancelling actual chassis travel. Preserve both native slopes.
  const belts=[
    {cut:part([157,593,654,692,653,709,154,611]),pitch:49,slope:.198,sign:1},
    {cut:part([158,870,650,972,650,996,158,894]),pitch:47,slope:.207,sign:-1}
  ];
  function track(c,image,distance){
    for(const {cut,pitch,slope,sign} of belts){
      const offset=sign*distance;
      const dx=offset-pitch*Math.round(offset/pitch);
      c.save();clip(c,cut);c.translate(dx,dx*slope);
      sample(c,image,cut.x-32,cut.y-10,cut.w+64,cut.h+20);
      c.restore();
    }
    for(const [x,y,r] of [[135,729,82],[252,821,49],[515,874,57],[700,855,105]]){
      const a=distance/(r+22);
      arc(c,x,y,r*.79,r,.44,2.4,11,'#181917');
      const b=((a%1.12)+1.12)%1.12;
      for(let t=.48+b;t<2.66;t+=1.12)arc(c,x,y,r*.79,r,t,.29,10,'#ceb998b3');
    }
  }

  function draw(c,image,b,p){
    const rig=rigs[p.id],sx=p.width/b.w,sy=p.height/b.h;
    const active=!(p.still||p.dead);
    const panel=covers[p.id],damage=damagePose(p,b,panel);
    const moving=active&&Number.isFinite(p.walk);
    const travel=moving?1:active?Math.max(0,1-(p.settle??1)):0;
    const frame=active?p.frame:0;
    const distance=active?(p.distance==null?(p.walk||0)*p.direction*b.h*.8/tau:p.distance/sy):0;
    const brace=p.brace??Number(p.guard),kick=p.kick??Number(p.hit);
    const effort=active ? p.stroke?.effort ?? (p.windup*.6+(p.strike ? .6+.4*sin(Math.PI*p.strike) : 0)
      +(p.recover ? .6*(1-p.recover) : 0)) : 0;
    const movingTools=active&&p.stroke?tools[p.id]:null;
    // The carrier changes direction while its support is still under load.
    // Keep the scanner rail and both pads independent from that motion.
    const slide=active&&p.stroke?p.stroke.slide:0;
    const load=active?brace-kick+.38*effort:0;
    const signal={
      color:p.hit?'#ff7754':p.guard?'#79eeff':p.strike?'#fff5b0':p.windup?'#ff9b3b':'#ffc060',
      level:p.hit||p.guard?1.38:p.still?1:1+.105*sin(frame*.09)+effort*.52
    };
    const tilt=active?(.03*sin(frame*.043)+brace*.105-kick*.115-effort*.073):0;
    const articulate=rig.legs&&(travel||load);
    // Construct one path in native pixels. Canvas retains it across restore,
    // allowing the base to keep the battle adapter's exact crop and scale.
    c.save();
    if(active||damage){
      c.beginPath();c.rect(-8,-8,p.width+16,p.height+16);
      c.save();c.scale(sx,sy);c.translate(-b.x,-b.y);
      if(articulate)for(const leg of rig.legs)shape(c,leg.cut);
      if(movingTools)for(const tool of movingTools)shape(c,tool.cut);
      if(damage&&!(active&&rig.carrier))shape(c,panel.cut);
      if(active&&rig.head)shape(c,rig.head);
      if(rig.pads&&travel)for(const pad of rig.pads)shape(c,pad.cut);
      if(active&&rig.ducts)for(const pod of rig.ducts)shape(c,pod.shell);
      if(active&&rig.plate){
        shape(c,rig.plate);
        for(const belt of belts)shape(c,belt.cut);
      }
      if(active&&rig.arch){
        shape(c,rig.arch);
        for(const slide of rig.slides)shape(c,slide);
      }
      c.restore();c.clip('evenodd');
    }
    c.drawImage(image,b.x,b.y,b.w,b.h,0,0,p.width,p.height);
    c.restore();
    c.save();c.scale(sx,sy);c.translate(-b.x,-b.y);c.lineCap='round';
    // A front leg, the near duct or the near wheel carries the drive plate.
    // The sentry charger slides inside its turning head, over a fixed base.
    const drive=rig.legs?.[rig===rigs.vb_enemy_tripod_tug?1:rig.legs.length-1];
    if(!active||!rig.head&&!rig.plate&&!rig.arch&&!movingTools?.[0].eye){
      if(rig.carrier)p.pin?.(0,362,297);
      else if(rig.plate)p.pin?.(0,1100,345);
      else p.pin?.(0,rig.eye[0],rig.eye[1]);
    }
    if(!articulate&&drive)strutPin(p.pin,drive);
    if(!active&&rig.ducts)p.pin?.(1,rig.ducts[1].hub[0],rig.ducts[1].hub[1]);
    if(rig.wheels)p.pin?.(1,rig.wheels[1][0],rig.wheels[1][1]);
    if(rig.plate)p.pin?.(1,515,874);
    if(rig.carrier){
      p.pin?.(1,...rig.pivot);
      p.pin?.(2,726,804);
    }else p.pin?.(2,panel.cx,panel.cy);
    if(articulate){
      const tripod=rig.legs.length===3;
      const stride=b.h*.8/(tripod?3:2);
      for(const leg of rig.legs)strut(c,image,leg,step(leg,distance,stride,tripod?2/3:.5,travel,load),leg===drive?p.pin:null);
    }
    if(rig.ducts&&active){
      const bank=.043*sin(frame*.058)+.082*load+.029*sin(distance*.012)+.034*slide;
      c.save();clip(c,rig.ducts[0].shell);
      line(c,1147,284,1293,363,61,'#403931');
      line(c,1243,348,1305,418,63,'#302c28');
      c.restore();
      duct(c,image,rig.ducts[0],bank,-frame*.191-distance*.002-effort);
      duct(c,image,rig.ducts[1],-bank,frame*.181+distance*.002+effort,p.pin);
    }
    if(rig.pads&&travel)for(const pad of rig.pads)stabiliser(c,image,pad,travel);
    if(rig.wheels&&active)for(const part of rig.wheels)wheel(c,part,distance);
    if(active&&rig.plate){
      track(c,image,distance);
      shield(c,image,rig,p,signal,-.058-.052*load-.026*sin(frame*.046)-.046*slide,.042*load+.018*sin(frame*.046)-.029*slide);
    }else if(active&&rig.arch){
      gantry(c,image,rig,p,signal,14+8*sin(frame*.052)+9*load-6*slide,56+54*sin(frame*.063+effort+.43*slide));
    }else if(active&&rig.head){
      housing(c,image,rig,p,signal,tilt,load+.22*sin(frame*.049)+(rig.carrier?.42*slide:0),damage);
    }else if(!movingTools?.[0].eye)lamps(c,p,signal,...rig.eye);
    if(movingTools)for(const tool of movingTools)implement(c,image,tool,p,signal,rig);
    if(damage){
      c.save();
      if(active&&rig.carrier)turn(c,...rig.pivot,tilt);
      drawCover(c,image,panel,damage);
      c.restore();
    }
    if(!active&&rig.plate)lamps(c,p,signal,1193,83,15);
    if(rig.arch&&!p.dead)lamps(c,p,signal,1088,679,15);
    c.restore();
  }
  root.VeilbreakSmall=Object.freeze({draw});
})(globalThis);
