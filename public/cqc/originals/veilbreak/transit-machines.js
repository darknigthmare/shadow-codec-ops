/* VEILBREAK · moving parts for four transit machines. All anchors refer to
   the original, uncropped sheets. The engine owns translation and facing. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const aerie = 'vb_boss_aerie_09', bell = 'vb_boss_bellwether_vt6';
  const rail = 'vb_boss_rail_warden', rime = 'vb_boss_rime_cask';
  const clamp = n => Math.min(1,Math.max(0,n || 0));

  function polygon(c, xy) {
    c.moveTo(xy[0],xy[1]);
    for (let i=2;i<xy.length;i+=2) c.lineTo(xy[i],xy[i+1]);
    c.closePath();
  }
  function plate(c, xy, fill) {
    c.beginPath();
    polygon(c,xy);
    c.fillStyle = fill;
    c.fill();
  }
  function disc(c,x,y,r,colour) {
    c.beginPath();
    c.arc(x,y,r,0,TAU);
    c.fillStyle=colour;
    c.fill();
  }
  function local(c, b, p) {
    c.scale(p.width/b.w,p.height/b.h);
    c.translate(-b.x,-b.y);
  }
  // These negative spaces remove only the printed blades. The lips of the
  // ducts, both masts and all four centre bearings stay on the original sheet.
  function apertures(c,id) {
    if (id===bell) {
      polygon(c,[0,0,999,0,999,244,608,244,584,184,569,163,575,124,564,89,
        543,61,516,46,489,51,464,84,451,98,451,132,444,161,440,187,408,239,0,239]);
      polygon(c,[1001,171,1752,171,1752,350,1496,350,1461,298,1450,279,
        1450,233,1436,209,1427,194,1395,190,1376,211,1364,231,1361,268,1341,302,1320,350,1001,350]);
    } else {
      c.moveTo(58,272);
      c.bezierCurveTo(104,161,253,103,378,105);
      c.bezierCurveTo(442,105,507,119,560,139);
      c.bezierCurveTo(546,189,508,233,467,258);
      c.lineTo(410,234);
      c.bezierCurveTo(384,167,313,164,258,202);
      c.bezierCurveTo(233,219,240,247,265,261);
      c.lineTo(264,304);
      c.lineTo(214,335);
      c.bezierCurveTo(151,343,94,320,58,272);
      c.closePath();
      c.moveTo(1365,418);
      c.bezierCurveTo(1430,321,1613,284,1729,344);
      c.quadraticCurveTo(1696,393,1643,416);
      c.lineTo(1604,387);
      c.bezierCurveTo(1570,353,1497,371,1501,403);
      c.lineTo(1515,422);
      c.lineTo(1508,435);
      c.lineTo(1491,439);
      c.lineTo(1445,455);
      c.quadraticCurveTo(1392,455,1365,418);
      c.closePath();
    }
  }

  const flanges = [
    [200,637,65,81,[147,597,159,601,162,658,203,667,214,674,263,679,254,715,184,724,132,688]],
    [403,638,64,82,[348,680,376,674,416,664,418,612,433,592,462,593,482,674,440,727,358,722]],
    [1061,655,65,84,[1006,615,1024,611,1025,683,1069,690,1080,699,1123,702,1102,740,1028,742,993,696]],
    [1285,657,65,86,[1220,702,1248,701,1261,693,1297,690,1303,637,1326,610,1361,643,1345,720,1287,754,1223,737]]
  ];
  // Ordered in the direction of positive circulation. The ground contact
  // moves backward at travel speed, the nose turns and the return is hidden.
  // The third coordinate is the visible depth of each link in projection.
  // Interpolation keeps the joints continuous at the front idler.
  const belt = [[1219,602,78],[1245,610,72],[1265,634,68],[1269,662,67],
    [1256,687,68],[1141,769,62],[1113,778,40],[1092,778,0],
    [213,762,0],[182,748,25],[116,683,13],[108,661,0]];
  const farBelt = [[1690,656,0],[1668,691,0],[1583,755,0],[1548,764,0],[1340,764,0]];
  function tracks(c,route,travel,near,tex) {
    const pitch=31, h=near?6.6:5;
    let segment=1, length=0, origin=0;
    function point(s) {
      while (s>origin+length && segment<route.length-1) {
        origin+=length;
        segment++;
        const [x,y]=route[segment-1];
        length=Math.hypot(route[segment][0]-x,route[segment][1]-y);
      }
      const from=route[segment-1], to=route[segment], f=clamp((s-origin)/length);
      return from.map((v,i)=>v+(to[i]-v)*f);
    }
    length=Math.hypot(route[1][0]-route[0][0],route[1][1]-route[0][1]);
    for (let s=(travel%pitch+pitch)%pitch-pitch;
      segment<route.length-1 || s<origin+length; s+=pitch) {
      const [x,y,d]=point(s), [u,v,e]=point(s+pitch-1);
      const size=Math.hypot(u-x,v-y);
      if (size<2) continue;
      if (d>=30 && e>=30) {
        plate(c,[x,y,u,v,u+e,v+2,x+d,y+2],'#171718');
        // The broad tread face turns through the nose. Project the single
        // unobstructed shoe from the front idler between its neighbouring pins.
        if (v>y+1) {
          c.save();
          c.beginPath();
          polygon(c,[x,y,u,v,u+e,v+2,x+d,y+2]);
          c.clip();
          c.transform(Math.max(d,e)/72,2/72,(u-x)/34,(v-y)/34,x,y);
          c.translate(-1262,-645);
          c.fillStyle=tex;
          c.fillRect(1262,645,72,34);
          c.restore();
        }
      }
      c.save();
      c.translate(x,y);
      c.rotate(Math.atan2(v-y,u-x));
      c.fillStyle=near?'#242324':'#17181a';
      c.fillRect(0,-h,size,h*2);
      c.translate(-689,-771);
      c.fillStyle=tex;
      c.fillRect(689,771-h,size,2*h);
      c.fillStyle=near?'#14121045':'#1113169e';
      c.fillRect(689,771-h,size,2*h);
      c.restore();
    }
  }
  const lamps = {
    [aerie]:[[1388,600,7],[1410,631,14]],
    [bell]:[[1416,692,19],[1377,729,6],[1395,730,5]],
    [rail]:[[1462,398,11],[1678,396,10]],
    [rime]:[[1441,582,13],[1704,577,12]]
  };
  function lighting(c,p,motion) {
    const phase=Math.min(2,Math.max(0,p.phase|0));
    const hue=p.hit && !p.still ? '#fff1cf' : p.guard ? '#7cddea' :
      [p.id===rime?'#ffe9c6':'#ffb44d','#ff8a38','#ff5533'][phase];
    const pulse=p.still ? 0 : .065*Math.sin(p.frame*.08);
    c.save();
    c.globalAlpha*=Math.min(1,.55+.095*phase+.24*motion+pulse+(p.walk!=null && !p.still ? .07 : 0));
    for (const [x,y,r] of lamps[p.id]) {
      const halo=c.createRadialGradient(x,y,0,x,y,3.8*r);
      halo.addColorStop(0,hue);
      halo.addColorStop(.24,hue+'a0');
      halo.addColorStop(1,hue+'00');
      disc(c,x,y,r*3.8,halo);
      disc(c,x,y,r*.54,'#fff6d8');
    }
    c.restore();
  }

  // One unmodified sheet per machine. The pattern samples it in original pixel
  // coordinates, including its painted alpha. No full-size offscreen canvases.
  const patterns=new WeakMap();
  function texture(c,image) {
    let source=patterns.get(image);
    if (!source) {
      source=c.createPattern(image,'no-repeat');
      if (source) patterns.set(image,source);
    }
    return source;
  }
  function hinge(c,x,y,angle) {
    c.translate(x,y);
    c.rotate(angle);
    c.translate(-x,-y);
  }
  function hull(c,image,b,p,holes) {
    c.save();
    c.beginPath();
    c.rect(b.x,b.y,b.w,b.h);
    for (const mask of holes) polygon(c,mask);
    c.clip('evenodd');
    c.translate(b.x,b.y);
    c.scale(b.w/p.width,b.h/p.height);
    c.drawImage(image,b.x,b.y,b.w,b.h,0,0,p.width,p.height);
    c.restore();
  }

  // The cut follows the shoulder of each nacelle. A narrow, dark bearing
  // extends behind the arm, covering the area hidden in the neutral view.
  const shrouds=[
    [0,0,653,0,653,329,501,335,492,355,481,387,460,435,452,459,428,507,425,554,0,554],
    [1274,209,1792,209,1792,682,1520,682,1495,596,1467,560,1412,533,1534,492,1532,479,1451,462,1382,468,1330,470,1274,451]
  ];
  const rings=[
    [554,722,[516,735,531,724,572,724,590,737,587,793,520,793]],
    [782,707,[747,719,768,708,795,709,803,717,807,737,818,767,807,789,748,789]],
    [1178,683,[1147,694,1157,684,1194,683,1205,694,1209,749,1146,751]]
  ];
  // A blade rotates in its own plane. The two bases describe the circular
  // motion as seen from the camera. The hull and bearings are never skewed.
  function blades(c,tex,mask,x,y,ax,ay,bx,by,count,angle,chord=1) {
    const det=ax*by-bx*ay;
    c.save();
    c.translate(x,y);
    c.transform(ax,ay,bx,by,0,0);
    c.rotate(angle);
    for (let i=0;i<count;i++) {
      c.save();
      c.transform(by/det,-ay*chord/det,-bx/det,ax*chord/det,0,0);
      c.translate(-x,-y);
      plate(c,mask,'#242325');
      plate(c,mask,tex);
      c.restore();
      c.rotate(TAU/count);
    }
    c.restore();
  }
  const impellers=[
    [319,218,285,-54,-22,112,[300,114,377,106,346,180,326,218,310,218,291,182]],
    [1555,389,194,-31,-22,74,[1545,319,1604,316,1579,369,1561,391,1542,392,1533,369]]
  ];
  function aerieParts(c,tex,p,motion) {
    const t=p.frame, load=clamp(p.kick), rise=clamp((568-(p.actor?.y??568))/109);
    const tilt=.021*Math.sin(t*.043)-.056*motion+.029*rise+.032*load;
    for (const [i,mask] of shrouds.entries()) {
      const px=i ? 1556 : 444, py=i ? 489 : 365;
      if (i===0) plate(c,[461,334,500,339,524,365,478,436,446,455,417,453,421,395],'#282625');
      else plate(c,[1344,452,1454,453,1553,461,1572,502,1495,586,1440,552,1398,526,1345,487],'#302e2b');
      c.save();
      hinge(c,px,py,tilt*(i ? .66 : 1));
      c.beginPath();
      polygon(c,mask);
      c.clip();
      const [x,y,a,b,d,e,blade]=impellers[i];
      if(i===0)p.pin?.(1,x,y);
      c.save();
      c.beginPath();
      apertures(c,aerie);
      // Extend the moving root behind the printed central bearing. The mask
      // that removes the original blades must leave that bearing intact.
      c.moveTo(x+(i ? 78 : 113),y);
      c.ellipse(x,y,i ? 78 : 113,i ? 34 : 50,0,0,TAU);
      c.clip();
      blades(c,tex,blade,x,y,a,b,d,e,5,i ? .2-.155*t : .155*t);
      c.restore();
      c.beginPath();
      c.rect(0,0,1792,895);
      apertures(c,aerie);
      c.clip('evenodd');
      c.fillStyle=tex;
      c.fillRect(0,0,1792,895);
      c.restore();
    }
    plate(c,[530,719,577,718,576,732,534,733],'#262422');
    plate(c,[742,702,801,698,818,761,786,752,769,733,745,729],'#1b1919');
    plate(c,[1156,680,1198,678,1201,692,1160,694],'#2d2b29');
    for (const [i,[x,y,mask]] of rings.entries()) {
      c.save();
      hinge(c,x,y,.126*Math.sin(t*.076+i*.9)-.19*motion+.21*load);
      if(i===2)p.pin?.(0,x,y+34);
      plate(c,mask,tex);
      c.restore();
      disc(c,x,y,6,'#4e493e');
      disc(c,x-1,y-1,3,'#99917c');
    }
  }

  const legs=[
    [613,764,566,823,1,[468,868,468,806,532,784,566,733,596,735,587,756,587,768,600,779,618,779,587,822,595,863,555,868],
     [485,821,526,820,563,829,585,828,590,866,484,864]],
    [1038,767,1093,832,-1,[1051,746,1093,746,1131,818,1175,828,1174,883,1050,877,1060,819,1049,797,1038,784,1054,783,1061,778,1063,766],
     [1056,837,1086,835,1100,832,1132,832,1176,834,1176,877,1056,874]]
  ];
  const airfoils=[
    [514,116,472,-39,19,97,[514,111,558,105,608,97,619,93,953,58,991,76,955,87,641,137,603,126,558,123,514,121]],
    [1406,247,340,-36,11,72,[1406,243,1468,231,1498,221,1722,193,1752,211,1499,266,1472,256,1406,252]]
  ];
  function bellParts(c,tex,p,motion) {
    for (const [i,[x,y,a,b,d,e,mask]] of airfoils.entries())
      blades(c,tex,mask,x,y,a,b,d,e,4,i ? .25-.131*p.frame : .131*p.frame-.5,.63);
    // Each lower leg pivots at a real pin. Keep the shoes approximately level
    // using the ankle in the child transform, independent of flight direction.
    const rise=clamp((568-(p.actor?.y??568))/109);
    const fold=.07+.05*Math.sin(p.frame*.037)+.4*rise+.26*motion+.12*clamp(p.kick);
    plate(c,[569,737,603,733,617,766,598,766,583,754],'#262522');
    plate(c,[1038,735,1097,738,1096,755,1055,758],'#242322');
    for (const [x,y,u,v,sign,mask,foot] of legs) {
      const angle=sign*fold;
      c.save();
      hinge(c,x,y,angle);
      plate(c,[x-9,y-7,x+9,y-7,u+10,v-9,u-8,v-8],'#302e2d');
      plate(c,[u-24*sign,v-11,u+4*sign,v-11,u+4*sign,v+5,u-24*sign,v+5],'#302c29');
      c.save();
      c.beginPath();
      polygon(c,mask);
      c.clip();
      c.beginPath();
      c.rect(0,0,1792,896);
      polygon(c,foot);
      c.clip('evenodd');
      c.fillStyle=tex;
      c.fillRect(468,730,708,144);
      c.restore();
      disc(c,u,v,10,'#292725');
      hinge(c,u,v,-angle*.91);
      plate(c,foot,tex);
      disc(c,u,v,5,'#625f5a');
      disc(c,u-1,v-1,2.4,'#aea18e');
      c.restore();
      disc(c,x,y,11,'#292725');
      disc(c,x,y,7,'#5b544b');
      disc(c,x-2,y-2,3,'#a89479');
    }
  }

  // Top edges of the unsprung assemblies. These follow the actual split
  // between the wheel trucks and side beams, or between tracks and skirt.
  const trucks=[
    [105,551,132,550,139,583,206,584,248,596,248,616,311,616,311,598,371,589,467,594,
      484,617,520,650,697,653,717,691,952,692,978,636,998,601,1074,605,1122,617,
      1122,637,1185,637,1185,620,1230,608,1325,609,1366,657,1442,658,1448,714,
      1497,738,1497,780,105,780],
    [66,575,240,575,273,603,274,654,299,674,497,681,503,674,613,675,619,685,
      705,687,715,677,752,675,757,685,856,690,871,677,989,678,1062,590,1337,587,
      1359,615,1362,661,1431,671,1466,708,1574,705,1679,622,1745,615,1745,815,66,815]
  ];
  // Use only an unobstructed lower sector of each painted wheel for the
  // rotating face. Repeat it about the axle behind the original axle box.
  function tyre(c,tex,x,y,rx,ry,angle,clip,isRail) {
    c.save();
    c.beginPath();
    polygon(c,clip);
    c.clip();
    c.translate(x,y);
    c.scale(rx,ry);
    c.rotate(angle+x*.018);
    const step=isRail ? TAU/6 : TAU/3;
    const inset=isRail ? .63 : .32;
    const arc=isRail ? .94 : .97;
    for(let i=0;i<(isRail ? 6 : 3);i++) {
      c.save();
      c.beginPath();
      c.arc(0,0,arc,Math.PI/2-step/2-.012,Math.PI/2+step/2+.012);
      c.arc(0,0,inset,Math.PI/2+step/2+.012,Math.PI/2-step/2-.012,true);
      c.closePath();
      c.clip();
      c.scale(1/rx,1/ry);
      c.translate(-x,-y);
      c.fillStyle=tex;
      c.fillRect(x-rx,y,rx*2,ry);
      c.restore();
      c.rotate(step);
    }
    // A brass inspection mark makes direction legible in the narrow opening.
    plate(c,[-.061,inset,.061,inset,.042,arc,-.042,arc],'#caa561ac');
    for(let i=0;i<6;i++) {
      disc(c,0,.7,.038,'#141416');
      disc(c,0,.709,.016,'#b49a79');
      c.rotate(TAU/6);
    }
    c.restore();
  }
  function handwheel(c,tex,x,y,r,angle) {
    c.save();
    c.translate(x,y);
    c.scale(.9,1);
    c.rotate(angle);
    c.scale(1/.9,1);
    c.translate(-x,-y);
    c.beginPath();
    c.ellipse(x,y,r*.9,r,0,0,TAU);
    c.clip();
    c.fillStyle=tex;
    c.fillRect(x-r,y-r,2*r,2*r);
    c.restore();
  }
  function drive(c,tex,p,travel) {
    if(p.id===rail) {
      for (const [x,y,rx,ry,clip] of flanges)
        tyre(c,tex,x,y,rx,ry,travel/ry,clip,true);
    } else {
      for (const [x,y,lip] of [[266,696,680],[387,698,674],[517,700,682],[651,701,689],
        [784,703,692],[916,706,695],[1047,709,706]]) {
        tyre(c,tex,x,y,43,48,travel/54,[x-45,lip,x+45,lip,x+45,y+51,x-45,y+51],false);
      }
      tracks(c,belt,travel,true,tex);
      tracks(c,farBelt,travel,false,tex);
    }
  }

  // The field gun turns inside the top collar. The cryogenic nozzle can
  // only slide along its sleeve. The strip exposed behind either moving end
  // stays inside the original barrel width. No second muzzle stays on the cab.
  const barrels={
    [rail]:{cut:[995,206,1164,206,1164,243,1010,235,995,230],
      x:995,y:221,travel:23,angle:.105,radius:7},
    [rime]:{cut:[1620,416,1690,406,1691,519,1642,519,1620,520],
      x:1620,y:468,travel:11,angle:0,radius:43}
  };
  function barrel(c,tex,p,tool){
    const {cut,x,y,travel,angle,radius:r}=tool;
    // During a ranged wind-up the muzzle settles back on the native aim
    // before release. At discharge the rig uses the complete original hull.
    const slide=p.stroke.slide;
    c.save();
    hinge(c,x,y,angle*slide);
    if(slide>0){
      const len=2+travel*slide;
      const metal=c.createLinearGradient(x,y-r,x,y+r);
      metal.addColorStop(0,'#383534');metal.addColorStop(.21,'#b8ad96');
      metal.addColorStop(.37,'#747065');metal.addColorStop(.76,'#242324');
      metal.addColorStop(1,'#494744');
      c.fillStyle=metal;c.fillRect(x-2,y-r,len+2,2*r);
    }
    c.translate(travel*slide,0);
    plate(c,cut,tex);
    c.restore();
  }

  const guards={
    vb_boss_aerie_09:[
      [[1112,539,1069,503,1126,467,1234,488,1355,552,1335,574,1165,571,1119,568,1134,540],1330,554,1380],
      [[706,572,778,547,860,552,858,589,793,596,741,628],713,579,405]
    ],
    vb_boss_bellwether_vt6:[
      [[949,607,980,550,1124,577,1088,624,1114,680,997,684,969,618],1074,637,1350],
      [[722,656,842,636,860,701,827,709,818,753,766,751,720,724],734,663,351]
    ],
    vb_boss_rail_warden:[
      [[603,435,603,366,624,343,1049,347,1063,366,1063,440],620,376,596],
      [[1511,350,1605,349,1646,463,1552,466],1596,362,1546]
    ],
    vb_boss_rime_cask:[
      [[775,578,948,582,952,671,878,674,852,683,761,677,769,656],791,590,1283],
      [[295,577,449,577,412,663,273,655,273,627],416,588,302]
    ]
  };
  const aerieCuts=[...shrouds,...rings.map(r=>r[2])];
  const bellCuts=legs.map(r=>r[5]);
  // The wheel carriers are unsprung. Only the two hull points translate
  // under recoil. Airborne mounts stay on the nacelle and the moving ring.
  function sockets(p,compression,animated){
    if(!p.pin)return;
    if(p.id===aerie){
      if(!animated){p.pin(0,1178,717);p.pin(1,319,218);}
      p.pin(2,802,512);
    }else if(p.id===bell){
      p.pin(0,1377,692);p.pin(1,550,470);p.pin(2,966,584);
    }else if(p.id===rail){
      p.pin(0,1510,398+compression);p.pin(1,403,638);p.pin(2,867,391+compression);
    }else{
      p.pin(0,1441,582+compression);p.pin(1,651,701);p.pin(2,839,615+compression);
    }
  }
  function draw(c,image,b,p) {
    const animate=!p.still && !p.dead && !!lamps[p.id];
    const tex=animate && texture(c,image);
    const motion=!animate ? 0 : p.stroke?.guide ?? (p.recover ? 1-clamp(p.recover) : p.strike ? 1 : clamp(p.windup));
    // The covers follow the cab, never the wheel trucks or blade shafts.
    const distance=Number.isFinite(p.distance) ? p.distance*b.h/p.height :
      (p.walk || 0)*.8*b.h/TAU*(p.direction || 1);
    const compression=tex && (p.id===rail || p.id===rime)
      ? 1.6*(1-Math.cos(distance/(p.id===rail ? 33 : 17)))+
        4*clamp(motion+.65*clamp(p.brace)+.84*clamp(p.kick)) : 0;
    const casing=root.VeilbreakCasing;
    const parts=casing?.damagePlates(guards[p.id],p,b,compression);
    if(parts)casing.cutCovers(c,b,p,parts);
    c.save();
    if (!tex) {
      c.drawImage(image,b.x,b.y,b.w,b.h,0,0,p.width,p.height);
      local(c,b,p);
      sockets(p,0,false);
      if (!p.dead && lamps[p.id]) lighting(c,p,0);
    } else {
      local(c,b,p);
      sockets(p,compression,true);
      if (p.id===aerie) {
        aerieParts(c,tex,p,motion);
        hull(c,image,b,p,aerieCuts);
      } else if (p.id===bell) {
        bellParts(c,tex,p,motion);
        c.save();
        c.beginPath();
        c.rect(b.x,b.y,b.w,b.h);
        apertures(c,bell);
        c.clip('evenodd');
        hull(c,image,b,p,bellCuts);
        c.restore();
      } else {
        const truck=trucks[p.id===rail ? 0 : 1];
        c.save();
        c.beginPath();
        c.rect(b.x,b.y,b.w,b.h);
        c.clip();
        // Slight overlap at the join covers antialiasing between the two masks.
        c.save();
        c.beginPath();
        c.translate(0,-1.7);
        polygon(c,truck);
        c.clip();
        c.translate(0,1.7);
        c.fillStyle=tex;
        c.fillRect(0,500,1800,310);
        c.restore();
        drive(c,tex,p,distance);
        c.restore();
        c.translate(0,compression);
        const tool=p.stroke&&barrels[p.id];
        hull(c,image,b,p,tool?[truck,tool.cut]:[truck]);
        if(tool)barrel(c,tex,p,tool);
        if(p.id===rime) {
          handwheel(c,tex,535,454,18,1.4*motion);
          handwheel(c,tex,1169,435,20,-1.4*motion);
        }
      }
      lighting(c,p,motion);
    }
    c.restore();
    if(parts)casing.paintCovers(c,image,b,p,parts);
  }
  root.VeilbreakTransit=Object.freeze({draw});
})(globalThis);
