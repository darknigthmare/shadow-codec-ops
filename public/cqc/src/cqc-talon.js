/* CQC · Standing heel strikes. Each entry is paired with the two
 * original source sheets. Damage, position, reach and timing still
 * come from the duel engine, including interrupted attacks. */
(function(root){
  'use strict';
  const fighters=new Map();
  const calm=[[0,1,0],[14,3,0],[19,4,0]];

  // Per camera, each cell records its exclusive crop, supporting
  // ankle and floor, waist pivot and optional seam in sheet pixels.
  // pad contains the kicking hip, the thigh cut and the marked heel.
  function register({uid,file,sha256,base,advance,action,forward,reverse,right,left,take}){
    function sequence({cells,pad,bridges},face){
      return cells.map(([l,t,r,b,sole,floor,bx,by,line])=>{
        const pivot=[(sole+face*advance-l)/(r-l),(floor-t)/(b-t)];
        const frame={file,sha256,expectedSize:[1448,1086],rect:[l,t,r-l,b-t],pivot};
        return {uid,frame,bx,by,face,pad,line,base,bridges};
      });
    }
    const front=sequence(right,1),back=sequence(left,-1);
    fighters.set(uid,{action,forward,reverse,front,back,take});
    function point(strip,index){
      const {frame,pad,face}=strip[3];
      const [l,t,w,h]=frame.rect;
      return [l,t,w,h,face,'L','boot',-2,pad[3]-l,pad[4]-t,index];
    }
    root.CQC_FRAPPE?.register([[['heavy','strike',1,14]],[['heavy','strike',-1,14]]],
      [[uid,'original',sha256,point(front,0),point(back,1)]]);
  }
  function side(entry,actor){
    if(!actor||entry.costumeParts||entry.pixelArt||entry.costumeConcept||
       entry.archiveActionFrame||entry.review?.status==='archive')return;
    const source=entry.actions?.[actor.action]?.frames?.[1]?.sha256;
    return source===actor.forward?actor.front:source===actor.reverse?actor.back:null;
  }
  function page(entry,options){
    if((!options?.costume||options.costume==='original')&&(!options?.action||
       options.action==='heavy'||options.action===fighters.get(entry?.uid)?.action)){
      return side(entry,fighters.get(entry?.uid))?.[0].frame;
    }
  }

  // Match the heel of an existing stance to the supporting foot in
  // the six new poses. Offsets refer to the height of the heel sheet,
  // not camera pixels. The two outer intervals return to the idle.
  function stance(entry,strip,tick,base,phase){
    const {bridges,face,base:height}=strip[0];
    const step=tick<4?tick>>1:2+((tick-33)>>1);
    const [action,index,dx,dy]=bridges[step];
    const source=entry.actions?.[action]?.frames?.[index];
    if(!source)return base;
    const k=(entry.sourceFrameHeights?.[source.file]||entry.baseFrameHeight||source.rect[3])/height;
    const [px,py]=source.pivot;
    const frame={...source,pivot:[px-face*dx*k/source.rect[2],py-dy*k/source.rect[3]]};
    return {action,frame,index,phase,interval:true,heelStance:true,fallback:base};
  }
  function select(entry,pose,base,enabled){
    if(pose.moveSlot!=='heavy'||!base?.frame||pose.cadenceCore||
       pose.hit||pose.ko||pose.jump||pose.getup||pose.ritual||pose.defeated||
       pose.animationActive!==true||!Number.isFinite(pose.phaseProgress)||
       pose.phaseProgress<0||pose.phaseProgress>=1)return base;
    const m=pose.versusMove;
    if(m?.kind!=='melee'||m.tag!=='strike'||m.startup!==14||m.active!==5||m.recovery!==24||
       m.level!=='mid')return base;
    const actor=fighters.get(entry?.uid),strip=side(entry,actor);
    if(!strip)return base;
    const phase=pose.attackPhase;
    const first=phase==='startup'?0:phase==='active'?14:phase==='recovery'?19:-1;
    if(first<0)return base;
    const tick=first+Math.round(pose.phaseProgress*m[phase]);
    if(tick>=first+m[phase])return base;
    const quiet=pose.reducedMotion||pose.motion===false||!enabled();
    if(!quiet&&(tick<actor.take[0][0]||tick>=33))return stance(entry,strip,tick,base,phase);
    const table=quiet?calm:actor.take;
    let n=table.length-1;
    while(n&&table[n][0]>tick)n--;
    const [,index,body,leg=0]=table[n],item=strip[index];
    return {action:'heavy',frame:item.frame,index,phase,heel:{item,body,leg},fallback:base};
  }
  function paint(c,entry,selected,image,factor,pose){
    if(!selected.heel)return false;
    const {item,body,leg}=selected.heel,{frame,face,bx,by,pad,line,uid}=item;
    const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
    const motion=pose.nativeSpriteMotion;
    const contact=motion&&pose.attackPhase==='active'&&root.CQC_FRAPPE?.reader(frame,pose,uid);
    const radians=face*Math.PI/180;
    // Divide at the waist, below the gloves. Clear the high toes on
    // both sides of the extension drawing before turning the torso.
    const top=selected.index===3;
    const end=top?bx+face*58:bx+face*w;
    const boot=top?by-36:by;
    function slice(upper,overlap=0){
      const edge=upper?y-8:y+h+8;
      c.beginPath();
      // Along an extended kick the balancing arm can hang below the
      // waist. Keep the whole arm and hand on the torso side.
      if(line){
        c.moveTo(bx-face*w,edge);
        c.lineTo(bx-face*w,line[0][1]+overlap);
        for(const [u,v] of line)c.lineTo(u,v+overlap);
        c.lineTo(bx+face*w,line[line.length-1][1]+overlap);
        c.lineTo(bx+face*w,edge);c.closePath();c.clip();return;
      }
      c.moveTo(bx-face*w,edge);c.lineTo(bx-face*w,by+overlap);
      c.lineTo(end,by+overlap);
      c.lineTo(end+face*19,boot);c.lineTo(bx+face*w,boot);
      c.lineTo(bx+face*w,edge);c.closePath();c.clip();
    }
    function rotate(x,y,degree){
      c.translate(x,y);c.rotate(degree*radians);c.translate(-x,-y);
    }
    function draw(mark=false){
      if(mark&&contact)contact(c,'L',x,y,w,h);
      if(motion)root.CQC_OPTIQUE?.measure?.(c,motion,x,y,w,h);
      c.drawImage(image,x,y,w,h,x,y,w,h);
    }
    c.save();
    try{
      c.scale(factor,factor);c.translate(-x-px*w,-y-py*h);
      if(!body&&!leg){draw(true);return true;}
      const [hip,hipY,seam]=pad;
      c.save();
      slice(false,-2);
      if(leg){
        c.beginPath();c.rect(seam+face,-1,-face*(w+6),y+h+4);c.clip();
      }
      // When the leg settles on the exact horizontal its parent
      // still needs to publish the heel, even if the torso rotates.
      draw(!leg);
      c.restore();
      if(leg){
        c.save();
        rotate(hip,hipY,leg);
        slice(false);
        c.beginPath();c.rect(seam-face*4,-1,face*w,y+h+4);c.clip();
        draw(true);
        c.restore();
      }
      c.save();rotate(bx,by,body);slice(true,1.8);draw();c.restore();
      return true;
    }finally{c.restore();}
  }

  register({
    uid:'core__quiet',file:'assets/talon/quiet-heel.png',
    sha256:'778fc0ef1e41105fa1d77022d1fa6902d131e461ffc1368db34b1d5b149d2320',
    action:'heavy',base:350,advance:75,
    forward:'0234ed6197331d06e2edb44a8611bd43082edbdfeae20d9df45a3d5c6013f18c',
    reverse:'57c53ac844f32a704e7d757f1fa6d2d0c644f349d73f250a4d53e7dd028486fc',
    right:{bridges:[["idle",1,-19,0],["guard",0,2,0],["guard",1,-1.5,1],["walk",3,0,0],["walk",0,-7.5,0],["idle",1,-12,0],["idle",0,0,0]],
      pad:[490,518,517,675.5,520.5],cells:[
      [101,7,280,364,136,359,165,148],
      [394,5,595,364,502,359,484,118],
      [53,370,340,719,136.5,713,147,491],
      [370,370,692,719,473,714,478,490],
      [90,723,268,1080,146.5,1074,161,848],
      [398,728,634,1080,433.5,1075,492,862]
    ]},
    left:{bridges:[["idle",1,-4,0],["guard",0,9,0],["guard",1,1.5,0],["walk",3,-11,0],["walk",0,-4.5,0],["idle",1,-2.5,0],["idle",0,0,0]],
      pad:[1286,518,1251,1099.5,518.5],cells:[
      [1170,7,1349,364,1275,359,1268,126],
      [854,7,1052,364,950,359,966,118],
      [757,371,1051,719,950.5,713,961,491],
      [1085,371,1405,719,1292,713,1310,490],
      [830,726,1012,1080,948,1075,929,848],
      [1131,727,1372,1081,1338,1075,1277,862]
    ]},
    take:[
      [4,5,1.8],[6,0,-1.7],[9,1,-2.8],[12,2,-1.8],[14,3,-0.6,2.1],
      [16,3,-2.4,-1.7],[18,3,-1.1,0.4],[19,2,0.8],[22,4,1.8],
      [25,0,0.7],[28,5,2.8],[31,5,0.9]
    ]
  });

  register({
    uid:'core__raiden_mgs2',file:'assets/talon/raiden-heel.png',
    sha256:'0b35e74527a80f67c2dde433181ad5ee4cf6dfa6d1b3f41069a5f4fa2c3d7abd',
    action:'punch',base:341,advance:76,
    forward:'8ce72666d94f82af4b44f01abb698790667a79aa46c6d6b1d9549b664c541bad',
    reverse:'b56ea932935820ffa21d3abcc5ee9399156bcacc307b44ce907e5aa767cbb124',
    right:{bridges:[["idle",1,-0.5,0],["guard",0,2.5,0],["guard",1,8,1],["guard",0,2,0],["walk",0,1,0],["idle",1,0,0],["idle",0,0,0]],
      pad:[502,494,538,692.5,492.5],cells:[
      [80,9,257,353,124,344,142,149],
      [411,3,595,350,509.5,341,494,138,[[447,138],[505,137],[543,104]]],
      [14,370,337,711,133.5,704,133,481,[[82,593],[100,487],[136,481],[170,466],[188,439]]],
      [344,372,705,709,489,701,466,476,[[414,594],[437,488],[470,479],[506,454],[517,424]]],
      [51,723,300,1075,164,1068,165,843,[[108,956],[130,851],[165,844],[195,830],[205,808]]],
      [394,730,648,1075,431,1066,494,866]
    ]},
    left:{bridges:[["idle",1,4.5,1],["guard",0,12.5,0],["guard",1,10.5,1],["guard",0,10,0],["walk",1,4,0],["idle",1,2.5,1],["idle",0,0,1]],
      pad:[1285,495,1254,1104.5,494.5],cells:[
      [853,7,1037,354,961.5,344,958,151],
      [1184,3,1357,350,1260.5,341,1275,133,[[1313,135],[1265,133],[1235,99]]],
      [749,370,1077,710,934.5,700,945,480,[[1010,601],[987,487],[944,478],[921,462],[906,443]]],
      [1089,373,1434,708,1302,700,1321,480,[[1370,592],[1356,490],[1321,479],[1296,461],[1280,427]]],
      [1163,720,1408,1077,1281.5,1068,1285,841,[[1344,949],[1328,847],[1285,841],[1256,833],[1250,807]]],
      [796,732,1058,1074,1014.5,1061,959,863]
    ]},
    take:[
      [4,5,1.1],[6,0,-1.7],[8,1,-1.8],[10,1,-4],[12,2,-1.4],
      [14,3,-0.4,2.1],[16,3,-3,-2.35],[18,3,-1.2,-0.4],[19,2,0.8],
      [21,4,2.1],[24,4,0.9],[26,0,0.4],[28,5,2.3],[31,5,0.9]
    ]
  });

  register({
    uid:'core__venus',file:'assets/talon/venus-heel.png',
    sha256:'952885daa7d14ccffe07af3de1b72bafe8a60fd303b415b8028876b681b2b5e9',
    action:'heavy',base:348,advance:79,
    forward:'b64bb2e872252eafb3b8516e6fb7071993e5549fd6b7958a3ed48c2badb0bb7d',
    reverse:'04f9a9dd59d87f6b6614bd581f08f4038727cf32fcaee41ced7bdf13ad0316fb',
    right:{bridges:[["idle",2,-2,0],["guard",0,9,0],["guard",1,-2.5,0],["guard",0,7,0],["walk",0,1.5,0],["idle",1,-3,0],["idle",0,0,0]],
      pad:[482,498,531,685.5,502.5],cells:[
      [78,5,260,353,100.5,347,158,132],
      [442,1,592,350,472,344,490,128,[[463,127],[514,127],[531,91]]],
      [53,360,325,718,95,711,135,475,[[114,478],[175,475],[206,449],[278,448]]],
      [386,359,700,717,454.5,707,472,474,[[447,484],[493,473],[520,455],[564,443]]],
      [82,726,258,1080,109,1073,155,843,[[130,848],[176,843],[193,830]]],
      [410,728,642,1080,436,1072,497,860]
    ]},
    left:{bridges:[["idle",1,-3,0],["guard",0,-9.5,0],["guard",1,4.5,0],["guard",0,-7.5,0],["walk",1,-1.5,0],["idle",2,-11,0],["idle",0,0,1]],
      pad:[1324,498,1282,1121.5,503.5],cells:[
      [858,4,1035,354,1013.5,346,955,133],
      [1202,5,1339,352,1307.5,344,1277,126,[[1301,128],[1252,126],[1235,102]]],
      [780,363,1049,718,1002,710,962,476,[[978,477],[927,477],[907,453],[838,447]]],
      [1108,361,1419,717,1346.5,708,1333,476,[[1360,484],[1312,476],[1284,446],[1230,438]]],
      [848,728,1011,1078,984,1069,933,841,[[964,847],[920,841],[898,832]]],
      [1137,726,1377,1079,1356.5,1070,1292,860]
    ]},
    take:[
      [4,5,1.3],[6,0,-0.7],[9,1,-1.7],[11,2,-1.2],[14,3,-0.4,1.4],
      [16,3,-1.7,-1.4],[18,3,-0.7,0.3],[19,2,0.8],[21,4,1.4],
      [23,4,0.65],[25,0,0.7],[27,0,1.3],[29,5,1.9],[31,5,0.9]
    ]
  });

  register({
    uid:'core__ocelot',file:'assets/talon/ocelot-heel.png',
    sha256:'01735c97268d867eb216356a7349a8b825e79f57aadc5109ef76564c2fa25fc7',
    action:'punch',base:324,advance:76,
    forward:'7f6a6c05ae5bddf69f77782a1c63f2c97d325e34445687afd525694802180f81',
    reverse:'3e11792f94b02be5802bbb55c750b7620c75a4237286db404a108e41153faa76',
    right:{bridges:[["idle",0,3,1],["guard",0,7.5,0],["guard",1,-15,0],["guard",0,6,0],["punch",3,7.5,0],["idle",1,-30,0],["idle",0,0,1]],
      pad:[488,518,523,670.5,518.5],cells:[
      [96,12,272,353,135.5,343,163,151],
      [419,9,603,352,481.5,341,490,141,[[456,151],[496,140],[526,128],[539,108]]],
      [72,365,340,704,133,693,154,497,[[111,510],[154,495],[186,491],[213,490]]],
      [398,369,684,705,460.5,694,472,493,[[432,510],[473,493],[510,486],[542,484],[578,450]]],
      [93,723,268,1070,133.5,1059,158,858,[[121,865],[161,860],[193,852],[216,849]]],
      [415,728,643,1067,453.5,1058,487,873]
    ]},
    left:{bridges:[["idle",1,-4.5,0],["guard",0,6,0],["guard",1,3,0],["guard",0,5,0],["walk",1,-0.5,0],["idle",1,-3,0],["idle",0,0,0]],
      pad:[1298,518,1260,1131.5,519.5],cells:[
      [845,10,1016,351,974.5,341,948,149],
      [1174,9,1344,347,1282,338,1281,142,[[1313,153],[1285,143],[1246,124],[1235,105]]],
      [769,369,1030,702,961,692,952,500,[[995,511],[949,498],[913,493],[894,485]]],
      [1115,368,1388,702,1321.5,692,1314,495,[[1357,510],[1312,494],[1276,488],[1248,487],[1219,450]]],
      [827,724,1004,1067,960,1057,939,859,[[981,866],[935,859],[897,851],[873,843]]],
      [1134,730,1368,1067,1329,1058,1282,873]
    ]},
    take:[
      [4,5,1.8],[6,0,-0.5],[8,1,-1.7],[10,1,-3.3],[12,2,-1.1],
      [14,3,-0.8,1.7],[16,3,-2.8,-1.9],[18,3,-1.5,0.2],[19,2,-0.4],
      [21,4,0.8],[23,4,1.9],[25,0,0.5],[28,5,1.9],[31,5,1.05]
    ]
  });

  register({
    uid:'core__eva_mgs3',file:'assets/talon/eva-heel.png',
    sha256:'a652cf0fc07084e8d5872ce37f2801d89f763fa45f66ac9035b9486cedb8703e',
    action:'heavy',base:344,advance:76,
    forward:'b28627dfce690bccec44cdba6bc5c7081c558bc520cdd1eb4e3040f67c828f1c',
    reverse:'0d2d2b670193782f2298aebe96815a0c67670466deed92c63573559657440f14',
    right:{bridges:[["walk",0,-3.5,0],["guard",0,12,0],["guard",1,29,0],["guard",0,9.5,0],["walk",3,-6,0],["idle",1,-29,0],["idle",0,0,1]],
      pad:[487,518,522,668.5,518.5],cells:[
      [88,2,297,358,115.5,350,175,148],
      [418,1,630,360,481.5,350,505,140,[[464,141],[505,142],[539,131],[565,116],[619,118]]],
      [68,363,336,717,111.5,711,153,507,[[104,511],[152,508],[182,499],[225,491],[272,490]]],
      [380,364,685,718,461,709,475,498,[[436,506],[477,497],[508,488],[595,486],[625,453]]],
      [94,724,295,1081,120,1073,160,868],
      [400,727,625,1081,426.5,1073,485,876]
    ]},
    left:{bridges:[["walk",1,-6.5,0],["guard",0,13.5,0],["guard",1,19.5,0],["guard",0,11,0],["walk",3,-0.5,0],["idle",1,-17,0],["idle",0,0,0]],
      pad:[1288,516,1250,1094.5,519.5],cells:[
      [830,2,1027,358,993.5,350,966,145],
      [1173,2,1401,358,1277,350,1256,144,[[1290,147],[1254,143],[1211,116],[1174,112]]],
      [784,363,1049,716,972.5,708,957,501,[[994,511],[958,504],[921,493],[880,487],[837,484]]],
      [1079,366,1432,718,1310.5,709,1293,499,[[1341,508],[1293,499],[1263,487],[1183,483],[1148,458]]],
      [817,725,1009,1080,967,1073,947,866,[[982,868],[950,867],[909,862],[880,859]]],
      [1131,727,1367,1081,1338.5,1073,1280,874]
    ]},
    take:[
      [4,5,1.3],[6,0,-0.7],[8,1,-1.7],[11,2,-0.5],[13,2,-1.5],
      [14,3,-0.7,1.6],[16,3,-2.1,-1.7],[18,3,-1.2,-0.35],[19,2,-0.1],
      [21,4,0.8],[24,4,1.9],[26,0,0.9],[28,5,1.5],[31,5,0.7]
    ]
  });

  register({
    uid:'core__raikov_mgs3',file:'assets/talon/raikov-heel.png',
    sha256:'2ac6d672bf25eb9d6d6ae683ad37133d11322b756172004d433c61efb6464346',
    action:'heavy',base:346,advance:75,
    forward:'dca12db646e0b3a96b145761be0a0138f4b41eead007345223bf2b3027038420',
    reverse:'ac9a498481dd1cd82e7a96ebc76bf2dc15843fca31405dadacd3b32bf1153cfb',
    right:{bridges:[["idle",0,-6,1],["guard",0,15,1],["attack",0,12,1],["guard",0,12,1],["walk",1,10,1],["walk",0,13,1],["idle",0,0,1]],
      pad:[486,518,530,672.5,518.5],cells:[
      [116,3,300,357,161.5,350,187,148],
      [431,2,622,357,512,349,505,136,[[463,148],[507,138],[552,119],[582,93]]],
      [65,359,328,719,129.5,711,145,497,[[99,506],[147,498],[179,491],[202,475]]],
      [397,357,689,718,470,710,472,493,[[430,506],[475,493],[519,488],[543,482],[605,451]]],
      [96,721,268,1082,150.5,1074,158,871,[[112,881],[156,870],[207,850],[235,835]]],
      [405,722,646,1082,444,1074,494,874]
    ]},
    left:{bridges:[["idle",0,-6,1],["guard",0,7,1],["attack",0,16,1],["guard",0,5.5,1],["walk",1,-1,0],["walk",0,0,0],["idle",0,0,1]],
      pad:[1298,518,1250,1101.5,518.5],cells:[
      [817,2,1004,357,936.5,349,931,145],
      [1155,2,1322,357,1248,349,1259,139,[[1296,152],[1256,139],[1203,113],[1184,95]]],
      [753,359,1021,719,942,710,946,497,[[984,506],[939,497],[903,492],[870,475]]],
      [1086,358,1385,718,1316.5,710,1301,493,[[1345,503],[1302,493],[1257,488],[1233,482],[1166,451]]],
      [817,723,997,1082,936,1074,925,869,[[978,884],[932,871],[882,855],[857,842]]],
      [1139,723,1382,1082,1340,1074,1294,875]
    ]},
    take:[
      [4,5,0.9],[6,0,-0.5],[8,1,-1.7],[10,1,-2.35],[12,2,-1.2],
      [14,3,-0.35,1.3],[16,3,-1.55,-1.2],[18,3,-0.8,0],[19,2,0.4],
      [21,4,0.8],[24,4,1.4],[26,0,0.2],[28,5,1.2],[30,5,0.6]
    ]
  });
  root.CQC_TALON=Object.freeze({page,select,paint});
})(typeof window!=='undefined'?window:globalThis);
