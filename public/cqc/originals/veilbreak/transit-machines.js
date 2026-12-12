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
      c.bezierCurveTo(144,338,89,310,58,272);
      c.closePath();
      c.moveTo(1365,418);
      c.bezierCurveTo(1430,321,1613,284,1729,344);
      c.quadraticCurveTo(1696,393,1643,416);
      c.lineTo(1604,387);
      c.bezierCurveTo(1570,353,1497,371,1497,411);
      c.lineTo(1496,428);
      c.lineTo(1444,454);
      c.quadraticCurveTo(1392,448,1365,418);
      c.closePath();
    }
  }

  // Fan blades pass behind the duct housing. Both polar bases include shear
  // to follow the receding wing instead of spinning flat against the screen.
  function fan(c,x,y,xx,xy,yx,yy,angle) {
    c.save();
    c.transform(xx,xy,yx,yy,x,y);
    c.rotate(angle);
    for (let i=0;i<5;i++) {
      plate(c,[.10,-.18,.92,-.31,1.27,-.2,1.27,.24,.62,.22,.11,.08],'#11131532');
      plate(c,[.11,-.13,.77,-.27,1.27,-.21,1.27,.045,.58,.07,.12,.08],'#292827');
      plate(c,[.12,.025,.66,.01,1.27,-.045,1.27,.045,.58,.07,.12,.08],'#131514');
      plate(c,[.14,-.11,.76,-.27,1.27,-.21,1.27,-.195,.76,-.25],'#887c66');
      plate(c,[.77,-.24,.80,-.24,.82,.018,.79,.02],'#ac7845');
      c.rotate(TAU/5);
    }
    c.restore();
  }

  // Four pitched airfoils in a receding plane. Interpolate the chord in that
  // plane before projecting, so the blade seen end-on foreshortens correctly.
  function rotor(c,x,y,span,rise,lean,angle) {
    c.save();
    c.translate(x,y);
    for (let i=0;i<4;i++) {
      const a=angle+i*TAU/4, cs=Math.cos(a), sn=Math.sin(a);
      function shape(coords,colour,drop=0) {
        c.beginPath();
        for (let j=0;j<coords.length;j+=2) {
          const u=coords[j]*cs-coords[j+1]*sn, v=coords[j]*sn+coords[j+1]*cs;
          const depth=1+.205*v;
          const dx=span*u/depth, dy=(rise*v+lean*u+drop)/depth;
          if (!j) c.moveTo(dx,dy); else c.lineTo(dx,dy);
        }
        c.closePath();
        c.fillStyle=colour;
        c.fill();
      }
      const blade=[.14,-.10,.25,-.17,.97,-.12,1,.02,.97,.105,.26,.17,.14,.08];
      shape([0,-.08,.28,-.09,.28,.09,0,.08],'#171818',5);
      shape([0,-.08,.28,-.09,.28,.09,0,.08],'#605a51');
      // Bridge the thickness at oblique tips so the underside cannot detach.
      shape(blade,'#171819',3.3);
      shape(blade,'#171819',1.65);
      const steel=c.createLinearGradient(0,0,cs*span,sn*rise);
      steel.addColorStop(0,'#262727');
      steel.addColorStop(.31,sn<0?'#43413d':'#3e3d3b');
      steel.addColorStop(.63,sn<0?'#393735':'#333230');
      steel.addColorStop(.92,'#504d48');
      steel.addColorStop(1,'#383733');
      shape(blade,steel);
      shape([.20,-.11,.25,-.17,.97,-.12,1,.02,.97,-.09,.25,-.148],'#aaa08b');
      shape([.25,.089,.98,.04,.97,.105,.26,.17],'#242526');
      shape([.875,-.124,.907,-.123,.907,.11,.875,.111],'#c69a4c');
      shape([.93,-.122,.95,-.121,.95,.108,.93,.109],'#aa8141');
      shape([.42,-.15,.434,-.15,.435,.145,.42,.145],'#797060');
    }
    c.restore();
  }
  function aircraft(c,p) {
    const spin=p.frame*(p.id===bell ? .131 : .155);
    if (p.id===aerie) {
      c.save();
      c.beginPath();
      apertures(c,p.id);
      c.clip();
      fan(c,315,226,313,-58,-56,121,spin);
      fan(c,1548,395,210,-28,-42,76,-spin+.14);
      c.restore();
    } else {
      rotor(c,514,116,467,78,16,spin-.5);
      rotor(c,1406,247,332,47,2,.25-spin);
    }
  }

  // The face of each wheel sits behind an opaque axle box. Paint only the
  // visible portion. Travel is measured at the tread, not at the hub.
  function wheel(c,x,y,rx,ry,angle,clip) {
    c.save();
    c.beginPath();
    polygon(c,clip);
    c.clip();
    c.translate(x,y);
    c.scale(rx,ry);
    c.rotate(angle+x*.018);
    for (let i=0;i<6;i++) {
      plate(c,[.21,-.065,.81,-.15,.81,.083,.21,.062],'#0a0c0dc2');
      plate(c,[.23,.025,.8,.046,.8,.085,.23,.062],'#8b7b6377');
      disc(c,.68,-.035,.056,'#111314');
      disc(c,.68,-.03,.024,'#b49a79');
      c.rotate(TAU/6);
    }
    plate(c,[.72,-.10,.974,-.10,.978,.08,.72,.08],'#ddae6590');
    c.restore();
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
  function tracks(c,route,travel,near) {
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
        plate(c,[x+3,y+1,u+4,v-3,u+e-1,v-1,x+d-2,y+2],'#353334');
        plate(c,[x+3,y+1,x+d-1,y+2,x+d-1,y+5,x+4,y+4],'#73695e');
        plate(c,[x+d*.37,y+1,u+e*.37,v,u+e*.58,v,x+d*.58,y+1],'#232325');
      }
      c.save();
      c.translate(x,y);
      c.rotate(Math.atan2(v-y,u-x));
      c.fillStyle=near?'#242324':'#17181a';
      c.fillRect(0,-h,size,h*2);
      c.fillStyle=near?'#423e3a':'#2d2b2c';
      c.fillRect(1,-h+1,size*.67,h*1.6);
      c.fillStyle=near?'#796d5f':'#534d46';
      c.fillRect(1,-h,size*.65,2);
      c.fillRect(1,-h,2,h*1.3);
      c.fillStyle='#161514';
      c.fillRect(size*.67,-h+1,2,h*1.4);
      c.restore();
    }
  }
  function valve(c,x,y,r,angle) {
    c.save();
    c.translate(x,y);
    c.scale(r*.9,r);
    c.rotate(angle);
    disc(c,0,0,.88,'#2c2521');
    for (let i=0;i<5;i++) {
      plate(c,[0,-.10,.87,-.085,.87,.10,0,.084],'#bd501d');
      plate(c,[0,-.095,.84,-.09,.84,-.025,0,-.045],'#ffb255');
      c.rotate(TAU/5);
    }
    disc(c,0,0,.26,'#171914');
    disc(c,-.035,-.03,.16,'#bdad91');
    c.restore();
  }
  function ground(c,p,b,motion) {
    const travel=Number.isFinite(p.distance) ? p.distance*b.h/p.height :
      (p.walk || 0)*.8*b.h/TAU*(p.direction || 1);
    if (p.id===rail) {
      for (const [x,y,rx,ry,clip] of flanges) wheel(c,x,y,rx,ry,travel/ry,clip);
    } else {
      for (const [x,y,lip] of [[266,696,680],[387,698,674],[517,700,682],[651,701,689],
        [784,703,692],[916,706,695],[1047,709,698]]) {
        wheel(c,x,y,43,48,travel/54,[x-45,lip,x+45,lip,x+45,y+51,x-45,y+51]);
      }
      tracks(c,belt,travel,true);
      tracks(c,farBelt,travel,false);
      valve(c,535,454,18,1.4*motion);
      valve(c,1169,435,20,-1.4*motion);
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

  function draw(c,image,b,p) {
    const plane=p.id===aerie || p.id===bell;
    const animate=!p.still && !p.dead;
    c.save();
    if (plane && animate) {
      c.save();
      local(c,b,p);
      aircraft(c,p);
      c.beginPath();
      c.rect(b.x,b.y,b.w,b.h);
      apertures(c,p.id);
      c.restore();
      c.clip('evenodd');
    }
    c.drawImage(image,b.x,b.y,b.w,b.h,0,0,p.width,p.height);
    c.restore();
    if (p.dead || !lamps[p.id]) return;
    c.save();
    local(c,b,p);
    const motion=!animate ? 0 : p.recover ? 1-clamp(p.recover) : p.strike ? 1 : clamp(p.windup);
    if (!plane && animate) ground(c,p,b,motion);
    lighting(c,p,motion);
    c.restore();
  }
  root.VeilbreakTransit=Object.freeze({draw});
})(globalThis);
