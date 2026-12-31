/* Draw-only. The paused frame, the simulation tick and the same replay frame
 * must all paint the same wake without keeping a second projectile clock. */
(function(root){
  'use strict';
  const {sin,cos,min,max,hypot,PI}=Math;
  const copper='#ffb865',ivory='#fff0c1',ice='#a4e7ff',mint='#84f6c6',violet='#dfa8ff';

  // These rows on the supplied 1536 x 1024 sheets are not 128 px apart.
  // Read the complete silhouette, excluding loose pixels from its neighbours.
  // Keep the shared catalogue, per-sheet scale and all source PNGs untouched.
  const bands={
    'ricochet-spark':[620,104], 'tranquilizer-dart':[407,44], 'shotgun-pellets':[744,110], 'muzzle-flash':[488,114],
    'pineapple-grenade':[134,136], 'launcher-grenade':[280,90],
    'stinger-missile':[382,94], 'nikita-missile':[506,100], 'rpg-rocket':[619,98],
    boomerang:[106,158], 'crossbow-bolt':[265,68], 'four-point-shuriken':[332,149],
    'acid-card':[480,116], 'heavy-rail':[379,94], 'volgin-lightning':[478,132],
    'emp-pulse':[613,134], 'telekinetic-fragment':[128,123], 'magnetic-metal':[248,128],
    'small-drone':[875,141]
  };
  // The head of the fireball starts well above row 512. Other cells
  // include the burnt edge of a neighbouring row. Read to the transparent
  // seams of each drawing and leave its contact point in source pixels.
  const contacts={
    explosion:[null,[462],[462],[462]],
    'ground-bullet-impact':[[869],[870],[892],[887]],
    'electrical-contact':[[0,887]],'rail-impact':[[887]],
    'steel-slash':[[0,373],[0,372]],
    'dust-plume':[null,[0,760],[0,761]],'nitrogen-cloud':[null,[760],[761]],
    'stealth-distortion':[null,[151],[151],[153]]
  };
  // Individual silhouettes share rows at different heights. A folded
  // Claymore is directly below the charge, and a puppet's heel reaches
  // between the rocks of a fissure. The measurements are source pixels.
  // Optional width changes keep the horizontal anchor of the catalogue.
  const exposures={
    'plastic-charge':[[742,848,838],[742,848,830],[742,848,829],[742,848,841]],
    'claymore-mine':[[855,1005,997],[855,1004,995],[855,1003,994],[855,1006,997]],
    'crossbow-bolt':[null,null,[262,334,299]],
    'four-point-shuriken':[null,null,[334,485,409]],
    'acid-card':[null,[480,595,538],[485,598,541,936,987],[478,593,537]],
    'hornet-swarm':[[582,707,645],[585,710,648],[586,708,648],[592,709,649]],
    'hawk-dive':[[698,886,795],[700,884,795]],
    'owl-puppet':[[377,519,448],[378,519,448],[373,519,448],[371,519,448]],
    'mantis-doll':[[519,660,587],[519,652,587],[519,659,587],[519,661,587]],
    'ground-fissure':[[660,768,762],[624,768,765,399,740],[619,768,764,748,1134],[661,768,763]],
    'parasite-mist':[[768,888,828],[768,888,828],[768,888,828],[768,882,828]],
    'parasite-crystal':[[882,1021,950],[888,1022,950],[888,1023,950],[871,1024,950]],
    'ground-flame':[[256,369,366.08],[256,369,366.08]],
    'rocket-smoke':[[366,469,424],[366,464,424],[366,462,424],[366,473,424]],
    'chaff-cloud':[null,[24,150,78],[24,150,78],[25,150,78]],
    'track-dust':[[768,871,861],[777,871,855],[783,871,852],[785,871,851]]
  };
  // Each shared boundary is traversed from left to right. Adjacent cells
  // read opposite sides of the very same seam, never the other subject.
  const seams=[
    ['acid-card','hornet-swarm',1,[[531,584],[531,594],[642,594],[642,585]]],
    ['acid-card','hornet-swarm',2,[[936,584],[936,597],[985,597],[985,584]]],
    ['acid-card','hornet-swarm',3,[[1300,591],[1300,593],[1390,593],[1390,591]]],
    ['hornet-swarm','hawk-dive',0,[[228,693],[228,709]]],
    ['hornet-swarm','hawk-dive',1,[[602,695],[602,710]]],
    ['mantis-doll','ground-fissure',1,[[633,650],[633,635],[675,635],[675,620]]],
    ['mantis-doll','ground-fissure',2,[[884,617],[890,632],[912,632],[929,624],[943,630],[958,636],[980,645],[992,650],[999,656],[1012,656],[1020,635]]],
    ['parasite-mist','parasite-crystal',0,[[158,884],[175,881],[215,882],[240,888]]],
    ['parasite-mist','parasite-crystal',3,[[1295,882],[1318,875],[1374,871],[1395,882]]]
  ];
  function exposure(id,frame,i){
    const row=exposures[id]?.[i];
    if(!row)return frame;
    const [sx,,sw]=frame.rect,[top,bottom,anchor,l=sx,r=sx+sw]=row;
    const pivot=[(sx+frame.pivot[0]*sw-l)/(r-l),(anchor-top)/(bottom-top)];
    const cell={rect:[l,top,r-l,bottom-top],pivot};
    for(const [a,b,n,seam] of seams){
      if(n!==i||(a!==id&&b!==id))continue;
      const far=id===a?top:bottom;
      const points=[[l,far],[l,seam[0][1]],...seam,[r,seam[seam.length-1][1]],[r,far]];
      (cell.masks??=[]).push(points.map(([x,y])=>[x-l-pivot[0]*(r-l),y-anchor]));
    }
    return cell;
  }
  function clipCell(c,frame,unit){
    if(!frame.masks)return;
    for(const contour of frame.masks){
      c.beginPath();
      contour.forEach(([x,y],i)=>i?c.lineTo(x*unit,y*unit):c.moveTo(x*unit,y*unit));
      c.closePath();c.clip();
    }
  }
  const views=new WeakMap(),impacts=new WeakMap();
  for(const a of Object.values(root.CQC_PASS18_VFX_CATALOG?.effects||{})){
    const id=a.sourceEffectID||a.id,band=bands[id];
    if(a.width!==1536||a.height!==1024)continue;
    if(contacts[id])impacts.set(a,a.frames.map((frame,i)=>{
      const cut=contacts[id][i];
      if(!cut)return frame;
      const [x,y,w,h]=frame.rect,top=cut[0]||y,height=(cut[1]||y+h)-top;
      return {rect:[x,top,w,height],pivot:[frame.pivot[0],(frame.pivot[1]*h+y-top)/height]};
    }));
    if(!band&&!exposures[id])continue;
    views.set(a,a.frames.map((frame,i)=>{
      if(exposures[id]?.[i])return exposure(id,frame,i);
      if(!band)return frame;
      let [x,,w]=frame.rect,[y,h]=band,pivot=frame.pivot;
      if(id==='boomerang'&&i===1){x=527;w=120;}
      if(id==='boomerang'&&i===2){x=913;w=104;}
      if(id==='acid-card'&&i===0){y=490;h=90;}
      if(id==='ricochet-spark')pivot=[([189,549,932,1310][i]-x)/w,([670,675,670,670][i]-y)/h];
      if(id==='tranquilizer-dart')pivot=[([197,584,971,1357][i]-x)/w,.5];
      if(id==='muzzle-flash')pivot=[([168,527,919,1316][i]-x)/w,.5];
      return {rect:[x,y,w,h],pivot};
    }));
  }
  const cell=(a,i,impact=false)=>(impact&&impacts.get(a)?.[i])||views.get(a)?.[i]||a.frames[i];

  // A tracer frame contains the luminous point *and* a growing exposure.
  // Centring the whole drawing makes the round slow down or go backwards
  // at the fourth-to-first frame splice. Anchor the front of the supplied
  // ink instead. Coordinates are in the original 1536 × 1024 sheets.
  const fronts={
    'pistol-tracer': [209,74,606,74,1022,74,1422,74.5],
    'rifle-tracer': [241,190,657,190,1092,190.5,1486,190.5],
    'sniper-tracer': [239,313.5,654,313.5,1072,313.5,1483,313.5],
    'shotgun-pellets': [229,799,640,799,1064,799,1454,799],
    'red-laser': [368,82.5,754,82.5,1118,82.5,1479,82.5],
    'cyan-laser': [369,192,755,191.5,1119,190.5,1480,191],
    'fortune-rail': [379,314,764,312.5,1136,311.5,1483,312],
    'heavy-rail': [380,425,767,425.5,1123,426.5,1478,426.5]
  };
  const noses=new WeakMap(),starts=new WeakMap();
  for(const a of Object.values(root.CQC_PASS18_VFX_CATALOG?.effects||{})){
    const tips=fronts[a.id];
    if(!tips||a.width!==1536||a.height!==1024)continue;
    const k=a.displayWidth/a.sourceScaleReferenceWidth;
    noses.set(a,a.frames.map((_,i)=>{
      const f=cell(a,i),[x,y,w,h]=f.rect;
      const front=(tips[i*2]-x)*k;
      return {x:4+w*f.pivot[0]*k-front,y:(y+h*f.pivot[1]-tips[i*2+1])*k,tail:front-4};
    }));
  }
  // Support of each round casing at 22.5-degree bearings, in world units.
  // The flat side of the lever must not go through the deck on the rebound.
  const supports={
    'frag-grenade':[
      [10.9,11.2,10.9,10.1,8.9,8.6,10.9,11.7,10.9,10.9,9.6,9,9.1,11.8,12.9,12],
      [11.1,11.6,11.6,11,9.9,9.7,11.7,12,10.7,10.6,9.1,8.6,9.9,11.7,11.7,10.3],
      [11,10.9,10.2,9.3,8,8.1,10.5,11.3,10.8,10.6,9.4,8.2,7.8,9.1,10,10.7],
      [10.9,10.3,12,12,10.2,8.9,8.9,10.4,10.7,12,11.8,10,10.2,11.3,11.8,11.7]
    ],
    'pineapple-grenade':[
      [14.5,15,13.7,11.7,10,10.9,14.2,15.5,14.5,14.6,13.9,12.5,10,12.3,13.2,14.1],
      [14.5,14.9,13.4,11.2,9.8,10.7,14.1,15.5,14.5,14.6,13.9,12.4,9.8,12.2,13,14.2],
      [14.8,14.8,12.6,10.5,9.2,11.5,14.5,15.4,14.3,13.8,12.3,10.1,9.2,11.3,13.8,15.1],
      [14.8,14.3,13.3,12.3,9.7,11,12.9,14.7,14.3,15,13.5,10,9.7,11.4,13.6,15]
    ]
  };
  function deckShift(radii,angle,gap){
    const step=angle*8/PI+16,i=Math.floor(step);
    const height=radii[i%16]+(step-i)*(radii[(i+1)%16]-radii[i%16]);
    return min(0,gap-height-.25);
  }
  // Only an ignited patch or an armed field spans the ground. Both
  // are higher and wider than the central sheet art. Keep the edges
  // visible through the effect and leave room for the cold-field label.
  function field(c,q,index,opts){
    const hot=q.kind==='flamePatch',r=q.size,h=hot?115:90;
    const age=opts.reducedMotion?0:q.age||0;
    const vapor=!opts.reducedMotion&&opts.spray!==false&&opts.quality!==2;
    c.translate(0,q.y);
    c.beginPath();c.rect(-r,-h,2*r,h);c.clip();
    c.save();c.globalAlpha*=opts.noFlash===false ? .75 : hot ? .46 : .55;
    c.fillStyle=hot?'#ff8b426b':'#87c6db53';c.fillRect(-r,-4,r*2,4);
    let haze=hot?'#e4532a67':'#6eb6cd7c';
    if(opts.quality!==2){
      haze=c.createLinearGradient(0,0,0,-h*.6);
      haze.addColorStop(0,hot?'#ffad56ab':'#bdeeffad');
      haze.addColorStop(.24,hot?'#f976287b':'#68c4e46a');
      haze.addColorStop(1,hot?'#fa551500':'#70cef500');
    }
    for(let i=0;i<9;i++){
      const n=i-4,x=n*r*.205,t=age*.136+i*4.137,w=r*.13;
      const side=n<0?-1:1,lean=sin(t)*6;
      if(hot){
        const y=-(.55+.16*sin(.7*t+i)+.1*cos(t))*h*(1-.09*Math.abs(n));
        const wind=4*cos(t*.85);
        c.fillStyle=haze;c.beginPath();c.moveTo(x-w*1.36,0);
        c.quadraticCurveTo(x+lean-w*.9,y*.27,x+wind-w*.45,y*.47);
        c.quadraticCurveTo(x-wind-w*.15,y*.68,x+lean*1.6,y);
        c.quadraticCurveTo(x-wind+w*.47,y*.68,x+wind+w*.59,y*.47);
        c.quadraticCurveTo(x+lean+w*.99,y*.27,x+w*1.36,0);c.fill();
        if(vapor){
          if(Math.abs(n)<4)plume(c,x,-16+lean,28+wind,'#d94c1c');
          const u=(age/41+i*.24)%1;
          stroke(c,'#ffc079b7',1.4,x-lean,-8-u*70,x-lean*1.24,-11-u*70);
        }
      }else{
        const y=-(12+(i%3)*3+Math.max(0,Math.abs(n)-2)*14);
        const point=x+side*w*.78;
        c.fillStyle=haze;c.beginPath();c.moveTo(x-w,0);
        c.lineTo(point,y);c.lineTo(x+w,0);c.fill();
        stroke(c,'#c6f5f8b5',1.1,x,y*.13,point,y);
        stroke(c,'#a4ceddb0',1,x-w+lean*.42,-3,x-side*w*.42,y*.56);
        if(vapor&&Math.abs(n)>1)plume(c,x*.79,-13+y*.73+lean,29+3*sin(t),ice);
        if(Math.abs(n)>2){
          const v=-h*.72+lean;
          stroke(c,'#c2f4ff99',1.45,x,v-3,x+side*2,v+2);
        }
      }
    }
    c.restore();
    // Two pairs of flame drawings have different baselines. Clip the
    // few pixels of the adjacent atlas row at the same ground plane.
    c.translate(0,hot?(index<2?4:-1):-14);
  }
  // Called inside the projectile's own save/restore, after rotation. Never
  // applied to a beam, a muzzle, a HUD icon, a splash or a melee drawing.
  function seat(c,a,index,scale,opts,q){
    if(opts.coordinateY==='down')return;
    if(!q.def&&(q.kind==='coldField'&&q.coldActive||q.kind==='flamePatch'&&q.hot)){
      field(c,q,index,opts);return;
    }
    // The trigger volumes and their labels are above the ground. Only
    // bring the painted feet of a stationary device to the floor.
    if(!q.def&&!q.exploding&&q.y>=0&&q.y<=42&&
       ((a.id==='plastic-charge'&&(q.kind==='charge'||q.kind==='ohPlastic'))||
        (a.id==='claymore-mine'&&q.kind==='zgMine')||
        (a.id==='ground-fissure'&&q.kind==='fissure'))){
      c.translate(0,q.y);
      return;
    }
    const tip=noses.get(a)?.[index];
    if(tip){
      if(opts.reducedMotion&&q.kind==='ohBuckshot'&&q.size>=10&&q.travel>0){
        c.save();c.scale(scale,scale);c.globalAlpha*=opts.noFlash ? .48 : .66;
        pellets(c,q,0,0,false,true);c.restore();
      }
      const vx=q.vx,vy=q.vy||0;
      let room=q.def?(q.age-(starts.get(q)||0))*hypot(vx,vy):q.travel;
      if(q.paintTurn)room=min(room,(q.age-q.paintTurn.age)*Math.abs(vx));
      // Cut only the old exposure behind the bore or a new direction.
      if(room>=0&&room<tip.tail){
        c.beginPath();c.rect(-room*scale,-32*scale,(room+12)*scale,64*scale);c.clip();
      }
      c.translate(tip.x*scale,tip.y*scale);
      return;
    }
    const radii=supports[a.id]?.[index];
    if(!radii)return;
    const gap=q.def?(root.CQCCombat048Pass8?.FLOOR??568)-q.y:q.y;
    if(!(gap>=0&&gap<16))return;
    const angle=Math.atan2(q.def?q.vy:-q.vy,q.vx);
    const dy=deckShift(radii,angle,gap)*scale;
    if(dy<0)c.translate(sin(angle)*dy,cos(angle)*dy);
  }

  // Miller's gala costume throws a knife even though the move costs ammo.
  function gala(f,m){
    return f?.uid==='roster50__miller_mg2'&&f.costume==='tuxedo'&&
      m.id==='roster50__miller_mg2::specialDown'&&m.tag==='ballistic'&&m.count===3;
  }
  function effect(q,owner){
    const m=q?.def;
    if(!m||q.dead||q.delay>0||q.age===0)return null;
    if(m.kind==='chaff'&&m.tag==='chaff'&&m.id==='core__old_snake::specialDown')return 'chaff-canister';
    if(gala(owner?.f,m)&&owner.slot===q.owner)return 'thrown-knife';
    return root.CQC_PASS18_VFX?.versusEffect(q)||null;
  }
  function armed(p,m){
    if(!p?.f||p.f.costume==='oc-child'||gala(p.f,m))return false;
    const entry=root.CQC_COMBAT_SPRITES?.getEntry?.(p.f.uid,p.f);
    return entry?.visualFirearmPresent!==false&&entry?.visualBallisticMuzzlePresent!==false;
  }
  // Archive weapons have their own measured bearings. The same cell can
  // carry an underwing rack, a separate gun or a pre-painted muzzle flash.
  // Require exact sheet, crop, owner, costume and weapon together.
  const racks={
    "9b6ff48e0329abb8a59bdf983e98ea829ebc60b11ac1df35037e45ad13229f6f:39,601,433,353":["pass19__hammerhead_mgr","zombie-archive",{"ballistic":[386,340.5],"rocket":[296.5,288.5]}],
    "250fa1e961760a8bd667074e53ef0cc9bf5b6f74ff6fdab208cf8b83f4b112d1:49,584,433,392":["pass19__hammerhead_mgr","oc-furry-archive",{"ballistic":[373,380],"rocket":[265,320.5]}],
    "7c0b41eb9f40ba74d602ffaf9b5e6377d7b1f3fa0e98995c12245b5e0c64fd7a:38,607,463,338":["pass19__hammerhead_mgr","oc-metalgear-archive",{"ballistic":[453.5,308],"rocket":[348.5,94.5]}],
    "269e2cb79c604df698a675bc1a0172f99e5590f3afe8c525804176658e4670da:53,611,409,350":["pass19__hammerhead_mgr","oc-retro-archive",{"ballistic":[370,336],"rocket":[274,283]}],
    "4c9edf2250ed4dea36331da9c23cd1b092b9087c6380ff781404e40fbde8ea9e:41,627,416,333":["pass19__hammerhead_mgr","oc-survive-archive",{"ballistic":[398,319.5],"rocket":[305,269.5]}],
    "46b4ce209ef3f20a7a634147c89742fa0393abfafc34f45e018cd67397c1a5c4:59,602,414,363":["pass19__hammerhead_mgr","oc-tuxedo-archive",{"ballistic":[376,348.5],"rocket":[272.5,295]}],
    "97e1cfd5c7296836ec4947e9f52e5ec3045eccee28f9e86c99f2520a23d596fe:69,525,418,464":["pass19__gekko_mgr","zombie-archive",{"ballistic":[324,90.5]}],
    "c2f50540433b496c4839aac27e7357c9e2c70a06562f087c482955e784292f2e:47,515,440,474":["pass19__gekko_mgr","oc-furry-archive",{"ballistic":[330.5,130.5]}],
    "1958eb5239e022b123c82e42034a00751efcb50d8144a79149b69a1b86055e18:81,530,392,468":["pass19__gekko_mgr","oc-metalgear-archive",{"ballistic":[341,102]}],
    "5ba3643d5e38a451e9676418312cd1f680e690c45e0a0b0ec4e2cb51bebdd315:87,532,376,434":["pass19__gekko_mgr","oc-retro-archive",{"ballistic":[289.5,81]}],
    "21e881c2c04c2bca2510f61f980780bec61f17ced21e3dab84f83b73af67ab03:71,518,431,471":["pass19__gekko_mgr","oc-survive-archive",{"ballistic":[335,92]}],
    "6b25eb68e4c0dee3cc00854d3604d88d979422cb93ce80d4b244e9607539b9d7:74,531,396,455":["pass19__gekko_mgr","oc-tuxedo-archive",{"ballistic":[309.5,77]}],
    "d556b5422f452997e9ac80be4a6ed571dec17b1ef08a3fd35215d79f1b1c3d6e:52,566,453,417":["pass19__gekko_missile_mgs4","zombie-archive",{"rocket":[417,100]}],
    "a873f501c2e27ec95f21da1ba4cdf2baa41545a5d02a656ec00c15d5d0e91997:48,566,441,418":["pass19__gekko_missile_mgs4","oc-furry-archive",{"rocket":[392,109.5]}],
    "7ded9618d733fe2e54a35cb3b112b27314a22a83eb4400cfac681317049126b6:29,574,474,403":["pass19__gekko_missile_mgs4","oc-metalgear-archive",{"rocket":[437,111]}],
    "62746eda520eb63db6cb8a51640730d109e5f036b2aa75fe2945451a6e438409:51,557,455,421":["pass19__gekko_missile_mgs4","oc-retro-archive",{"rocket":[402.5,95.5]}],
    "6db3cb9ff57175e2242baa4368e139fc6206fd6f43058d73e2d6f80a222a1295:41,540,466,419":["pass19__gekko_missile_mgs4","oc-survive-archive",{"rocket":[428.5,98.5]}],
    "02214368e43840a9bbfad65ece4fe521790a6da2f73ad5647037ef7cbe1e1ee5:40,564,444,428":["pass19__gekko_missile_mgs4","oc-tuxedo-archive",{"rocket":[413,102.5]}],
    "010976465294cfee86a06f9216da9732303864967806af777d538116edb2ea0c:5,577,502,407":["archive__dwalker","zombie-archive",{"tranq":[485,85],"ballistic":[485,85]}],
    "08e27146ab81081939be388e1f597f8f7fbf07ce9a85d502374993c45a430cba:22,588,502,387":["archive__dwalker","official--flamethrower",{"tranq":[485,144.5],"ballistic":[485,144.5]}],
    "7fb38e37e4bf3ab10cb5c29a7bcf1fd1b340c4ea1b9363719cd1353dd1f8a314:52,650,469,269":["archive__dwalker","official--fulton-ballista",{"tranq":[457,146.5],"ballistic":[457,146.5]}],
    "a1f03dffd1be81aef82f9c7584ba734b931ca3246db04c3cff29e6bf09119a45:33,630,474,307":["archive__dwalker","oc-furry-archive",{"tranq":[459,82.5],"ballistic":[459,82.5]}],
    "28bc037c24e6d90a21e2f09003eb49c466810d5b4448fa44ae06d52a874645a2:41,616,440,319":["archive__dwalker","oc-metalgear-archive",{"tranq":[409.5,86.5],"rocket":[319,38.5],"ballistic":[409.5,86.5]}],
    "ac66c0a6f684d4b970c2136e0b52da2f9ed7a0a3c8ee3e7422e2ea417e50eb76:35,601,438,349":["archive__dwalker","oc-retro-archive",{"tranq":[409.5,93],"ballistic":[409.5,93]}],
    "154fd4cb7263f6e7911df2590e7833de4fc6824c7729aace143b5c5c93e479d3:45,608,458,313":["archive__dwalker","oc-survive-archive",{"tranq":[444.5,76.5],"ballistic":[444.5,76.5]}],
    "1f4df21a90ecbe3c6663d6c1b663cb30fd450d81ec339ff5ad45d53dafbf03a1:67,621,410,314":["archive__dwalker","oc-tuxedo-archive",{"tranq":[395,99],"ballistic":[395,99]}],
    "cc26c9141050ebce1e3be8e74bf792577dc5595b10dddee21f870d2206225c1d:11,574,504,399":["archive__walker_gear","zombie-archive",{"ballistic":[424,111.5,1]}],
    "46f951759d8e2383ab62510be109e2bcdd5f7cc6a7ac5126b509276e3ac9f673:115,556,325,385":["archive__walker_gear","official--pf-slate-rocket",{"ballistic":[272,78.5],"rocket":[167.5,132]}],
    "dda0945e55e34915a9274f94ccb2b7799c0018b440d9f89ec4dcec4027616145:100,553,373,410":["archive__walker_gear","official--pf-tan-rocket",{"ballistic":[299,80],"rocket":[178.5,144]}],
    "18741edf0386e4c8ec1daaf7f856aec760ea2db3dd94185c61aaf247ced5051e:36,609,455,323":["archive__walker_gear","oc-furry-archive",{"ballistic":[430,105.5]}],
    "3bca0e164a7f885ee90c9ea212a383659c494f7536d485f32b7308011f088fe9:65,595,412,343":["archive__walker_gear","oc-metalgear-archive",{"ballistic":[385.5,218]}],
    "bb84400840e4f8a8a110aacc24e0ee1a717aa376e041764db51f92117c9c7efa:51,600,456,354":["archive__walker_gear","oc-retro-archive",{"ballistic":[431,105.5]}],
    "96d2dd3a4c08ad98942c5f625a68dec41fead40b514951ed59783dcc9386fb4a:43,603,461,372":["archive__walker_gear","oc-survive-archive",{"ballistic":[444.5,96]}],
    "12eb6bc701d28506fac0fb0dfc34cfb22a4f42bce7f8c9f49549c3027ce203c6:30,611,460,324":["archive__walker_gear","oc-tuxedo-archive",{"ballistic":[449.5,102]}],
    "59964b3f2651b827cce7bcd85b2fa912d3f226daa63e3bba59eafde90f596541:27,574,421,329":["pass19__slider_mgr","zombie-archive",{"rocket":[397.5,310]}],
    "b030ba74a04f14cab54e07c04dfbd8446bbdc0791ea878beca996bb7dfc01279:36,586,419,318":["pass19__slider_mgr","oc-furry-archive",{"rocket":[346.5,304]}],
    "ef43e5deb3bfa9c6580410cc286a982d2c09c9d9115ed3afd480cb02115c49d8:34,573,464,371":["pass19__slider_mgr","oc-metalgear-archive",{"rocket":[391,193]}],
    "3089f731f26de9d4abaef2cf6939ad9bfc2aa1ec90cd6c4e798ba1f3107f40a4:44,569,381,319":["pass19__slider_mgr","oc-retro-archive",{"rocket":[201.5,254]}],
    "c57efa1560b31e8ba227d64a0021f580138311bef488219fc51004348a9c2960:34,579,436,309":["pass19__slider_mgr","oc-survive-archive",{"rocket":[412,227]}],
    "5604d49f7cd974302b084f86df12d60255e72293fba648e5c141227edc96928e:45,557,389,331":["pass19__slider_mgr","oc-tuxedo-archive",{"rocket":[219,272]}],
    "bd4bf65ed5373ea04f161771d027e03473d70350d2c99bb230f80a08e8786269:33,527,460,468":["completion__gekko_mgs4","zombie-archive",{"ballistic":[324.5,91.5]}],
    "0b47631aa51e151f620487ab932a39af175e72bc4c1041b27f76ca6b77693bc6:41,592,460,334":["completion__gekko_mgs4","oc-furry-archive",{"ballistic":[408,84.5]}],
    "e6c6b8ce44cecf3edebaad6fe357e2cb5742d5297ad8a158bb0306264a1a6733:38,594,512,340":["completion__gekko_mgs4","oc-metalgear-archive",{"ballistic":[424.5,61]}],
    "63d97a8297496cc14435cc3101dfc352e532b317d8859bb399be7698bb3db589:108,569,340,393":["completion__gekko_mgs4","oc-retro-archive",{"ballistic":[281,52.5]}],
    "74463cf74ea25f1cec98e7bd35a3e16b85e0b9caa2f5e66004a312db48c0ca0f:53,549,427,428":["completion__gekko_mgs4","oc-survive-archive",{"ballistic":[312,57]}],
    "67cbccfe3cc2aea47d742d37b3519a61946cd93489f60277fe70c0161a16496b:63,614,450,333":["completion__gekko_mgs4","oc-tuxedo-archive",{"ballistic":[392,65]}],
    "a8db94009bc9f31d65cdd4e8e03df75106bb3678ddf942bca189a55312613455:96,533,359,417":["completion__gekko_mgs4","official--original-archives",{"ballistic":[350.5,66.5]}],
    "2ee1cc6bccb24ee21b7886974dc6202094197ca463abb7fce8ae429979676cab:45,606,475,308":["pass19__fenrir_mgr","zombie-archive",{"rail":[412.5,39.5]}],
    "6b608a0c47ac6d4fe247a8e266da3e3f8d49d1d4cb139a6c463f209146d47981:16,614,515,287":["pass19__fenrir_mgr","oc-furry-archive",{"rail":[452,38]}],
    "8515a74742ab04f4a0bed3f5408eb3bcd4d8750b792d4c22025da27c5b996f93:20,606,494,328":["pass19__fenrir_mgr","oc-metalgear-archive",{"rail":[454.5,78]}],
    "8212bb84aa674190c7651f92bc467cc9167caf9cf309374890a232e8ed85c22f:26,588,463,322":["pass19__fenrir_mgr","oc-retro-archive",{"rail":[443.5,61]}],
    "97cce4171a025bd8dd403f24127d31971a1be0c8b354490de69dd9d594695d81:20,593,523,310":["pass19__fenrir_mgr","oc-survive-archive",{"rail":[459,57]}],
    "27b5cdb8a098c717fd35fbc5a9dd3564ddc08cbb67fac8f2a8a1a96dc8b4b626:33,622,484,307":["pass19__fenrir_mgr","oc-tuxedo-archive",{"rail":[431,45]}],
    "ff577dce180d4e97dbea986fce3a90a8cd0d7d40b7e7b665a9ce35922942c23d:38,610,477,287":["core__crying_wolf","retro",{"rail":[446.5,80]}],
    "adaba4c75ca32e9488828e33452ac5cc693b8b64f65e5b99b0e6355188ccb0cd:24,620,496,291":["core__crying_wolf","cyborg",{"rail":[446.5,48]}],
    "b7cb11172f0301c594f96d3467f5d3180c7c8bdc9a12692f553855d491e2f5d5:18,614,487,295":["core__crying_wolf","survive",{"rail":[429,53]}],
    "4782b0f6b7d74526c74ffefb10a2b3a6f99b9a5e146063894339280645c3f198:21,629,497,285":["core__crying_wolf","metalgear",{"rail":[473,41.5]}],
    "c1dab8af4bdd89525272e4702df5cb0fb6ece5aedf9d450c869e2c8edf1f7a66:9,607,528,302":["core__crying_wolf","tuxedo",{"rail":[443,27]}],
    "99072fb3e656e7285a6edcaf6c1f5f771ae02068d9e4e22d8e400edcccadf10e:27,628,519,304":["core__crying_wolf","zombie",{"rail":[465.5,40]}],
    "6f0268c7627dfdda76a9317c4c3c4568edd02638856ddebd6a06296819ea1760:6,617,528,269":["core__crying_wolf","furry",{"rail":[473.5,32.5]}],
    "291167b393cf21cdcc177e7c67d29279c00266e334b543468480f2b9cff18d4a:19,607,491,292":["core__crying_wolf","mgs4-nextgen",{"rail":[445,27]}],
    "731522f4b8fd29602381274e5820378cc3fec6a9bc8cce898a00741075491ebb:27,605,520,329":["core__khamsin","oc-metalgear-archive",{"rocket":[284,58.5]}],
    "ea05afe657ed05a9183d7f4388fda523a41f1909d06b454b1faba4c8df38a53f:24,570,519,407":["pass19__raptor_mgr","zombie-archive",{"rocket":[390.5,58]}],
    "f48bd53cbbbcde5fa24a35a0c0a1c72ddf79fd12b3635f5b2c008738091e6a09:37,595,478,365":["pass19__raptor_mgr","oc-furry-archive",{"rocket":[381,50.5]}],
    "607036135a44691b11c4b5b74bb36e020b471a2a689b486ba6a601ca630d2d7d:27,622,473,345":["pass19__raptor_mgr","oc-metalgear-archive",{"rocket":[385,55]}],
    "375a95bd73e62009b2f9244c66717248ba92f3bf3cc28da3f1071bd757ea5ac6:36,592,468,349":["pass19__raptor_mgr","oc-retro-archive",{"rocket":[355,45]}],
    "ac07d7f735f1fbdec7a2937952b4a78d5e2be4e7a7239de8fb66d072b06b8bb0:39,598,473,349":["pass19__raptor_mgr","oc-survive-archive",{"rocket":[355,51]}],
    "15baaeb09143034cd4954b1ae567f391bac6d418c7d28aaa6f334699a18f0fd8:24,628,475,335":["pass19__raptor_mgr","oc-tuxedo-archive",{"rocket":[406.5,61]}]
  };
  const archiveGunners=new Set(Object.values(racks).map(item=>item[0]));
  function rack(fighter,move,face){
    const uid=fighter?.uid;
    if(typeof fighter?.costume!=='string'||!fighter.costume||fighter.costume==='original'||move?.kind!=='projectile')return null;
    const age=root.CQC_AGE_SHOTS?.[uid]?.some?.(s=>s?.id===fighter.costume);
    if(!age&&(!archiveGunners.has(uid)||
       !['ballistic','precision','tranq','rail','rocket'].includes(move.tag)))return null;
    const sprites=root.CQC_COMBAT_SPRITES,entry=sprites?.getPlayableEntry?.(uid,fighter);
    if(!entry||!sprites.selectFrame)return null;
    const opposite=face!==entry.facing&&entry.oppositeActions;
    const source=opposite?{...entry,actions:opposite}:entry;
    const frame=sprites.selectFrame(source,{face,animationActive:true,attack:true,attackPhase:'active',
      moveSlot:move.slot,moveKind:move.kind,moveTag:move.tag,versusMove:move,time:move.startup/60,
      attackTime:move.startup/60,phaseProgress:0,actionTime:0})?.frame;
    if(age){
      const cue=entry.ageLaunch?.slots[move.slot];
      if(!cue||entry.ageLaunch.id!==fighter.costume||cue.tag!==move.tag||
         !frame?.muzzleLocal||frame!==entry.actions[cue.action].frames[0])return null;
      const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
      const unit=entry.displayHeight/entry.sourceFrameHeights[frame.file];
      const [tx,ty]=frame.muzzle;
      return {frame,point:frame.muzzle,local:true,dark:fighter.costume==='oc-child',
        dx:(tx-x-w*px)*unit*(face===entry.facing?1:-1),dy:(ty-y-h*py)*unit};
    }
    const owner=frame&&racks[frame.sha256+':'+frame.rect];
    if(!owner||owner[0]!==uid||owner[1]!==fighter.costume)return null;
    const mark=owner[2][move.tag];
    if(!mark)return null;
    const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
    const unit=entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
    const reflect=face!==entry.facing&&(!opposite||frame.reflected===true);
    return {frame,dark:!!mark[2],point:[x+mark[0],y+mark[1],0],
      dx:(mark[0]-w*px)*unit*(reflect?-1:1),dy:(mark[1]-h*py)*unit};
  }

  // Match lights and the short ignition use the same mounted gun. The
  // simulated round, its sight line and collision volume remain in world
  // coordinates. An archive cell certifies the instant of release only.
  function displayMuzzle(p,m,age,frame){
    const f=p?.f;
    if(!f||!(age>=0&&age<=8)||m?.kind!=='projectile'||
       !['ballistic','precision','tranq'].includes(m.tag)||
       !archiveGunners.has(f.uid)&&!root.CQC_AGE_SHOTS?.[f.uid])return;
    const spatial=root.CQC_PASS19_VERSUS_SPATIAL;
    if(f.costume&&f.costume!=='original'){
      const point=rack(f,m,p.face);
      if(!point)return;
      if(point.dark||age>0)return {dark:true};
      const scale=1.12*(root.CQC_PASS19_WORLD_SCALE?.height?.(f)?.ratio||1);
      return {forward:p.face*point.dx*scale,height:-point.dy*scale};
    }
    if(!archiveGunners.has(f.uid))return;
    // The historical dart starts inside the chassis. The separate rotary
    // cannon is not a dart tube. Keep the dart itself and omit that flare.
    if(f.uid==='archive__dwalker'&&m.tag==='tranq'&&!m.projectileOrigin?.[p.face])return {dark:true};
    return spatial?.machineOrigin?.(p,m,{frame,pose:{face:p.face,versusMove:m,versusAttack:p.attack}});
  }

  // The original CQC pistol/rifle drawings predate frame.muzzle. Their
  // projectileOrigin was measured from the pivot, at the pre-camera 1.12
  // scale. Invert that projection only on the exact owning release cell.
  // The caller observes a moving flash, never a new projectile origin.
  function authoredTip(frame,face,factor,pose,motion){
    const m=pose?.versusMove,origin=m?.projectileOrigin?.[face];
    if(!origin||m.kind!=='projectile'||!['ballistic','precision','tranq'].includes(m.tag)||
       pose.attackPhase!=='recovery'||!(factor>0)||frame.reflected||
       typeof m.id!=='string'||typeof m.slot!=='string'||m.slot!==pose.moveSlot)return null;
    const uid=m.id.slice(0,-m.slot.length-2),api=root.CQC_COMBAT_SPRITES;
    const entry=api?.getPlayableEntry?.(uid);
    if(!entry||!api.selectFrame||m.id!==uid+'::'+m.slot)return null;
    const actions=face===entry.facing?entry.actions:entry.oppositeActions;
    if(!actions)return null;
    const fire=api.selectFrame({...entry,actions},{face,animationActive:true,attack:true,
       attackPhase:'active',moveSlot:m.slot,moveKind:m.kind,moveTag:m.tag,versusMove:m,
       time:m.startup/60,attackTime:m.startup/60,phaseProgress:0,actionTime:0})?.frame;
    if(fire!==frame){
      // A new recovery drawing can put the hand far above the old bore.
      // Hide only the afterglow, and only on the owning original sheet.
      if(motion&&fire&&Object.values(actions).some(a=>a?.frames?.includes(frame)))motion.muzzleHidden=true;
      return null;
    }
    const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
    const u=w*px+face*origin.forward/(1.12*factor),v=h*py-origin.height/(1.12*factor);
    if(!(u>=0&&u<w&&v>=0&&v<h)||Math.abs(u-Math.round(u))+Math.abs(v-Math.round(v))>1e-5)return null;
    return [x+u,y+v,0];
  }
  function release(p,shots){
    const a=p.attack,m=a.def;
    let age=a.t-m.startup,angle=0;
    for(const q of shots){
      if(q.burstId!==a.id||q.def!==m||q.owner!==p.slot||q.reflections||q.dead||q.delay>0||
        q.age<1||q.age-1>age||q.ownerActorId&&q.ownerActorId!==p.actorId)continue;
      age=q.age-1;
      // At close range the first stepped round can already have met the
      // wall. Keep the muzzle pointing along its original firing direction.
      const reversed=(m.bounces-q.bounces)%2===1;
      angle=Math.atan2(q.vy-(m.gravity||0)*q.age,p.face*(reversed?-q.vx:q.vx));
    }
    return {age,angle};
  }

  function stroke(c,ink,w,x,y,u,v,a,b){
    c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(x,y);
    if(a==null)c.lineTo(u,v);else c.quadraticCurveTo(a,b,u,v);
    c.stroke();
  }
  function arc(c,ink,w,x,y,rx,ry,angle=0,length=PI*2){
    c.strokeStyle=ink;c.lineWidth=w;c.beginPath();
    c.ellipse(x,y,rx,ry,0,angle,angle+length);c.stroke();
  }
  function taper(c,ink,x,y,tail,dy,w){
    c.fillStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(x-w*2,y-w);
    c.lineTo(tail,dy);c.lineTo(x-w*2,y+w);c.fill();
  }
  // A soft edge behind the hard leading point keeps fast shots readable on
  // both white snow and a black hangar. Low-detail devices use the solid core.
  function ribbon(c,ink,x,y,tail,dy,w,alpha){
    const gradient=c.createLinearGradient(x,y,tail,dy);
    gradient.addColorStop(0,ink+'31');gradient.addColorStop(.16,ink+alpha);
    gradient.addColorStop(.64,ink+'37');gradient.addColorStop(1,ink+'00');
    const lip=x+(tail-x)*.16;
    c.fillStyle=gradient;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x-w,y-w,lip,y-w);
    c.quadraticCurveTo(x+(tail-x)*.45,y-w*.56,tail,dy);
    c.quadraticCurveTo(x+(tail-x)*.41,y+w*.77,lip,y+w);
    c.quadraticCurveTo(x-w,y+w,x,y);c.fill();
  }
  function plume(c,x,y,r,ink){
    const mist=c.createRadialGradient(x,y,0,x,y,r);
    mist.addColorStop(0,ink+'af');mist.addColorStop(.42,ink+'52');mist.addColorStop(1,ink+'00');
    c.fillStyle=mist;c.fillRect(x-r,y-r,r*2,r*2);
  }

  // Called in the selected weapon's local frame, only after the reviewed
  // flash has drawn. The gas opens out and the powder cools off independently.
  function muzzle(c,m,age,zoom,opts){
    if(opts.reducedMotion||opts.noFlash||age<0||age>8)return;
    const dart=m.tag==='tranq',shell=!!m.fuse;
    const ink=dart?mint:m.tag==='smoke'||m.tag==='precision'?ice:copper;
    c.save();c.scale(zoom,zoom);
    const t=(age+1)/10,rise=1-t,extent=(shell?52:dart?23:39)*t;
    c.globalAlpha*=rise*(dart ? .54 : .86);
    if(opts.quality!==2){
      plume(c,extent*.62,0,6+15*t,ink);
      if(!dart)for(let i=0;i<4;i++){
        const d=extent*(1+i*.11),y=(i%2?1:-1)*t*(i*2+4);
        taper(c,i%2?ink:ivory,d+7*rise,y,d-6*rise,y*.75,1.3*rise);
      }
    }
    for(const side of [-1,1]){
      const x=extent*(side>0?1:.82),y=side*(shell?18:11)*t;
      stroke(c,ink,1.3*rise,x,y,x+8*rise,y+side*2,x+4,y);
      stroke(c,ink+'9f',1,3,side,x,y,extent*.74,side*1.6);
    }
    if(!dart)stroke(c,ivory,1.8*rise,extent*.4,0,extent+22*rise,0);
    c.restore();
  }

  // Common canister for the two chaff moves. Its painted band stays visible
  // without motion or sparks, and no smoke field is introduced here.
  function canister(c,age,zoom){
    c.save();c.scale(zoom,zoom);c.rotate(age*.035);
    c.fillStyle='#13222b';c.fillRect(-6,-8,12,17);
    c.fillStyle='#677883';c.fillRect(-5,-7,10,15);
    c.fillStyle='#9fb7be';c.fillRect(-4,-7,3,14);
    c.fillStyle='#344752';c.fillRect(2,-7,3,14);
    c.fillStyle='#ddd9ba';c.fillRect(-5,-6,10,2);c.fillRect(-5,5,10,1);
    c.fillStyle='#b8eeee';c.fillRect(-5,-1,10,2);
    c.fillStyle='#35404a';c.fillRect(-4,-10,8,2);
    arc(c,'#d7e5df',1,-3,-9,2.4,2.5);
    c.restore();
  }

  function fading(c,ink,x,y,opts){
    if(opts.noFlash||opts.quality===2)return ink+'b5';
    const tail=c.createLinearGradient(0,0,x,y);
    tail.addColorStop(0,ink+'ec');tail.addColorStop(.4,ink+'9b');tail.addColorStop(1,ink+'00');
    return tail;
  }

  // Invert the step actually used on each deck. Core's height is positive
  // upwards. The two Core shells and PASS8 retain different horizontal and
  // vertical speeds. A repeated paint resolves the same contact.
  function skip(c,q,opts,s,t,g,floor,ink){
    const n=Math.round(t);
    if(n>=8||n>=q.age||Math.abs(n-t)>1e-5)return;
    const core=!q.def,mgd=q.kind==='mgdGrenade';
    const outgoing=(core?-q.vy:q.vy)-g*n,incoming=-outgoing/(core ? .30 : .46);
    if(incoming<1.6)return; // A settled casing must not keep kicking up dust.
    const u=q.vx/(core&&!mgd ? .88 : .7),b=incoming-g*.5,d=min(8-n,q.age-n,2*b/g);
    const x=-q.vx*n,y=floor-(core?-q.y:q.y),k=1-n/8;
    c.save();c.translate(x,y);
    c.globalAlpha*=k*k;
    const end=d*(g*d*.5-b);
    stroke(c,fading(c,ink,-u*d,end,opts),1.45,0,0,-u*d,end,-u*d*.5,-b*d*.5);
    c.translate(0,core&&!mgd?8:10);
    const stage=opts.weather&&s?.stage;
    const art=stage&&root.CQC_STAGE_LAYER_DATA?.stages?.find(row=>row.id===stage.id);
    const wet=stage&&root.CQC_OPTIQUE_MATIERES?.wet(stage,art);
    const climate=stage&&root.CQC_OPTIQUE_METEO?.climate(stage,art);
    const snow=climate==='snow',dust=climate==='dust'||climate==='sand'||climate==='ash';
    const colour=wet?'#addbf1':snow?'#e1efff':dust?'#d9b795':'#c5bfab';
    const force=min(1,incoming/9);
    c.globalAlpha*=force;
    arc(c,colour+'cc',1.5,0,-.8,5+n*2.7,.8+n*.25,PI,PI);
    if(wet)arc(c,colour+'aa',1.1,0,-.3,2+n*1.7,.72+n*.11);
    const count=opts.spray===false?0:opts.quality===2?3:7;
    for(let i=0;i<count;i++){
      const sign=i%2?1:-1,r=sign*(1+i%3)*1.6,age=n+1;
      const x=r*age*.72+u*age*.26,y=min(-1,force*age*(.41*age-2.8-i%4*.8));
      if((snow||dust)&&opts.quality!==2&&!opts.noFlash){
        const radius=2+age*.64;
        plume(c,x,min(y,-radius),radius,colour);
      }
      else stroke(c,colour,wet?1.6:1.15,x,y,x-r*.68,min(0,y+(wet?4:2)));
    }
    c.restore();
  }

  // A spent projectile leaves a short remnant on its incoming side. Nothing
  // connects a parry's contact point to the displaced, newly owned round.
  function turn(c,q,id,n,type,zoom,opts){
    if(n<0||n>=7||q.vx===0)return;
    const back=type==='return',origin=q.paintTurn,k=1-n/7;
    const x=origin?origin.x-q.x:-q.vx*n,y=origin?q.y-origin.y:-q.vy*n;
    const ink=back?ivory:id==='pistol-tracer'?copper:ice;
    c.save();c.scale(zoom,zoom);c.translate(x,y);
    c.globalAlpha*=k*k*(opts.noFlash?.44:.92);
    c.rotate(origin?Math.atan2(0,-origin.vx):Math.atan2(-q.vy,q.vx));
    const length=min(back?56:id==='pistol-tracer'?50:111,Math.abs(origin?.vx??q.vx)*(q.age-n));
    const trail=fading(c,ink,length,0,opts);
    if(back){
      for(const sign of [-1,1]){
        const v=sign*(14+1.6*n);
        stroke(c,trail,1.65,0,v,length,v*.44,length*.46,v*1.38);
      }
      arc(c,ink+'e3',1.8,0,0,18+1.6*n,16+n*1.6,PI*.5,PI);
    }else{
      stroke(c,trail,1.6,0,0,length,0);
      if(!opts.noFlash&&opts.quality!==2){
        c.save();c.scale(-1,1);
        ribbon(c,ink,0,0,-length,0,id==='pistol-tracer'?3.4:4.7,'a0');
        c.restore();
        root.CQC_PASS18_VFX?.drawAt(c,'ricochet-spark',0,0,n*2,.72,opts);
      }
      const count=opts.spray===false?0:opts.quality===2?2:5;
      for(let i=0;i<count;i++){
        const d=(i+2)*(n+1),v=(i%2?1:-1)*(2+i%3)*(n+1);
        stroke(c,ink,1.55,d,v,d+7*k,v*1.43);
      }
    }
    c.restore();
  }

  function net(c,x,y,width,height,ink){
    // The four knots stay on the corners as the mesh opens.
    c.strokeStyle=ink;c.lineWidth=1.16;c.beginPath();
    for(let i=0;i<5;i++){
      const u=i*.25;
      c.moveTo(x+width*u,y-height);c.lineTo(x+width,y-height*u);
      c.moveTo(x+width*u,y);c.lineTo(x,y-height*u);
      c.moveTo(x+width*u,y-height);c.lineTo(x,y-height*(1-u));
      c.moveTo(x+width*u,y);c.lineTo(x+width,y-height*(1-u));
    }
    c.stroke();
  }

  function bind(c,age,length,detail){
    const end=min(length,55),dy=11+sin(age*.24)*3.2;
    if(end<5)return;
    c.save();c.globalAlpha*=.72;
    if(detail)net(c,-end,dy*.75,end,dy*1.5,'#e696d1aa');
    for(const sign of [-1,1]){
      const y=sign*dy;
      stroke(c,'#f3aad9',1.35,0,y,-end,.66*y,-end*.48,y*1.52);
      arc(c,'#fff1df',1,-end,.66*y,1.4,1.4);
    }
    c.restore();
  }

  // Inverse of x += vx, y += vy, vy += g. A bounce clips the old segment
  // at the floor instead of projecting a second arc below the stage.
  function lob(c,id,q,vx,vy,ticks,age,opts,s){
    const mgd=q.kind==='mgdGrenade',floor=q.def?(root.CQCCombat048Pass8?.FLOOR??568)-10:mgd?-10:-8;
    const g=q.def?.gravity||(mgd ? .52 : .42),b=vy-g*.5;
    const t=min(8,ticks,(b+Math.sqrt(b*b+2*g*max(0,floor-(q.def?q.y:-q.y))))/g);
    const ink=id==='stun-shell'?mint:id==='smoke-shell'?'#d0e6f4':
      id==='crystal-grenade'?'#adadff':id==='pineapple-grenade'?'#eec577':
      id==='chaff-cloud'||id==='chaff-canister'?ice:id==='plastic-charge'?'#ec8677':copper;
    const core=!q.def&&opts.coordinateY!=='down';
    const clearance=q.def?(root.CQCCombat048Pass8?.FLOOR??568)-q.y:q.y;
    if((q.def||core)&&clearance>=0&&clearance<22){
      c.beginPath();c.rect(-180,-195,360,195+clearance);c.clip();
    }
    if((s||core)&&g>0)skip(c,q,opts,s,t,g,floor,ink);
    const x=-vx*t,y=t*(g*t*.5-b);
    if(t>.3){
      const wake=c.createLinearGradient(0,0,x,y);
      wake.addColorStop(0,ink+'e3');wake.addColorStop(.58,ink+'8e');wake.addColorStop(1,ink+'00');
      c.save();c.globalAlpha*=.38;stroke(c,wake,4.2,0,0,x,y,x*.5,-b*t*.5);c.restore();
      stroke(c,wake,1.25,0,0,x,y,x*.5,-b*t*.5);
      for(let j=0;j<3;j++){
        const d=(age%3)+j*3;
        if(!d||d>t)continue;
        const px=-vx*d,py=d*(g*d*.5-b);
        const shard=id==='crystal-grenade',w=shard?2.3:1.2;
        c.save();c.translate(px,py);c.rotate(shard?age*.14+d:.7);
        c.fillStyle=ink+'be';c.fillRect(-w,-1,w*2,2);c.restore();
      }
    }
    const fuse=core&&q.fuse>0?age+q.fuse:q.def?.fuse;
    if(fuse){
      const k=max(0,1-age/fuse),r=id==='pineapple-grenade'?18:14;
      const end=-PI/2+k*PI*2;
      const radii=clearance<16&&supports[id]?.[Math.floor(age/4)%4];
      const cy=radii?deckShift(radii,Math.atan2(vy,vx),clearance):0;
      arc(c,ink+'ab',1.2,0,cy,r,r,-PI/2,k*PI*2);
      c.fillStyle=ink;c.fillRect(cos(end)*r-1.25,cy+sin(end)*r-1.25,2.5,2.5);
      if(id==='crystal-grenade'){
        for(let i=0;i<3;i++){
          const a=age*.12+i*2*PI/3;
          taper(c,'#c7caffdc',cos(a)*28,sin(a)*19,cos(a)*17,sin(a)*11,2.2);
        }
      }
    }
  }

  function exhaust(c,id,age,length,detail,recorded,q){
    // Motor starts under the casing on the first stepped frame. In a turn
    // the long trail is already painted in world coordinates from the log.
    const arm=id==='rocket-arm',wire=id==='nikita-missile',drone=id==='small-drone';
    const ink=arm?'#ff7856':wire?'#ffc157':drone?ice:id==='rpg-rocket'?'#ff9b46':'#ffe3a2';
    const start=drone?12:19;
    const end=min(max(start+6,length),start+(recorded?16:drone?32:arm?48:79));
    const width=drone?1.6:arm?4.5:3.3;
    const leg=!recorded&&q.def?.homing&&legs.get(q),slope=leg?.slope||0;
    if(detail){
      plume(c,-start,0,(drone?6:11)+sin(age*.83),ink);
      if(age<=6&&!drone){
        c.save();c.globalAlpha*=(7-age)/9;
        for(const side of [-1,1])plume(c,-start-age,side*age,4+age*1.35,'#b4bdc8');
        c.restore();
      }
    }
    if(detail&&!drone&&!recorded)for(let i=0;i<5;i++){
      const k=(i+(age%4)/4)/5,v=start+k*80;
      if(v>end)break;
      c.save();c.globalAlpha*=(1-k)*.66;
      const lift=leg?drift(q,leg,-v):0;
      plume(c,-v+lift*slope,sin(age*.23-2*i)*k*6+lift,5+k*10,i?'#c4cbd0':ink);c.restore();
    }
    const lift=leg?drift(q,leg,-end):0,x=-end+lift*slope,y=sin(age*.34)*3+lift;
    if(detail)ribbon(c,ink,-start,0,x,y,width*1.5,'bf');
    taper(c,ink+'88',-start,0,x,y,width);
    taper(c,ink,-start,0,-min(end,start+22+4*sin(age*.69)),0,width*.5);
    for(let i=0;i<3;i++){
      const d=start+((age*4+i*17)%61);
      if(d+6>end)continue;
      const y=sin(d*.32+i)*d*.1,offset=leg?drift(q,leg,-d):0;
      stroke(c,ink+'aa',1,-d+offset*slope,y+offset,-d-6+offset*slope,y*.85+offset);
    }
  }
  function recordedWake(c,q,age,flip,zoom,detail){
    const trail=q.trail;
    if(!trail||trail.length<2)return false;
    let x=0,y=0;
    for(let i=trail.length-1;i>=0;i--){
      const v=trail[i],u=(v.x-q.x)/zoom,w=(v.y-q.y)*flip/zoom;
      const k=(i+1)/trail.length;
      if(!Number.isFinite(u+w))return false;
      c.save();c.globalAlpha*=k;
      stroke(c,'#f3ab654c',3.5,x,y,u,w);
      stroke(c,'#ffd9a8b8',1.3,x,y,u,w);
      if(detail&&i%2===0)plume(c,u,w+sin(age*.17+i)*2,6+(1-k)*7,'#bdc9d4');
      c.restore();x=u;y=w;
    }
    return true;
  }
  function current(c,id,age,length,tag,detail){
    const spark=id==='volgin-lightning'||id==='emp-pulse',red=id==='red-laser';
    const ink=red?'#ff6855':id==='heavy-rail'?'#ffb971':id==='fortune-rail'?'#b8bdff':ice;
    const w=red?1.5:3+.35*sin(age*.6);
    if(detail)ribbon(c,ink,5,0,-length,0,w*2.35,'94');
    taper(c,ink+'90',0,0,-length,0,w);
    if(spark){
      for(const sign of [-1,1]){
        c.strokeStyle=ink+'c8';c.lineWidth=1.2;c.beginPath();c.moveTo(0,0);
        for(let j=1;j<=7;j++){
          c.lineTo(-length*j/7,sign*(5+sin(age*.36+j*2.7+sign)*4)*sin(j*.45));
        }
        c.stroke();
      }
    }else{
      const k=(age%17)/17;
      for(const s of [-1,1])stroke(c,ink+'ae',1,0,0,-length,s*(2+k*4),-length*.45,s*(red?2:9));
      if(!red&&tag!=='laser'){
        arc(c,ink+'b4',1.3,-length*k,0,3+3*k,7+8*k);
        if(detail&&k>.08)arc(c,ink+'75',.9,-length*(k-.08),0,3+3*k,6+8*k);
      }
    }
  }
  function mist(c,id,age,length){
    const hot=id==='flamethrower-stream'||id==='fire-projectile';
    const ink=hot?'#ffae46':id==='parasite-mist'?'#c9cbef':'#bdefff';
    for(let i=0;i<6;i++){
      const k=((age+i*3)%17)/17;
      const x=-k*81,y=(5*sin(i*2.4+k*5)+(i%2?7:-7))*(.6+k);
      if(-x>length)continue;
      c.save();c.globalAlpha*=1-k;
      if(hot)taper(c,i%2?ivory:ink,x,y,x-9,y-sin(k*6)*3,1.5);
      else{
        c.translate(x,y);c.rotate(i+age*.08);
        c.fillStyle=ink;c.fillRect(-2,-1,4,2);
        if(id==='nitrogen-cloud')c.fillRect(-.7,-2,1.4,4);
      }
      c.restore();
    }
  }
  // A 112-unit wake covers fewer than 18 steps at the slowest guided
  // speed (6.5). Reset on a skip or direction change instead of bridging
  // the gap with a chord from the old trajectory.
  function rememberHeight(q,leg){
    leg.ys??=new Float64Array(20);
    leg.steps=leg.age+1===q.age&&leg.vx===q.vx?min(20,leg.steps+1):1;
    leg.ys[q.age%20]=q.y;
  }
  // Sample on simulation ticks, never at the monitor's refresh rate.
  // PASS8 publishes the next heading after moving on the previous one.
  function guided(q){
    if(!(q.age>0)||!q.vx||!Number.isFinite(q.x+q.y+q.vx+q.vy))return;
    let leg=legs.get(q);
    if(!leg)legs.set(q,leg={});
    if(leg.age===q.age&&leg.x===q.x&&leg.y===q.y)return;
    rememberHeight(q,leg);
    leg.age=q.age;leg.x=q.x;leg.y=q.y;leg.vx=q.vx;
    leg.speed=hypot(q.vx,q.vy);leg.slope=q.vy/q.vx;
  }
  // Core steers each swarm member vertically while leaving vy at zero.
  // Read its last 112 world units in projectile-local coordinates. Clamp
  // interpolation to the measured part of the path after a seek or rewind.
  function drift(q,leg,x){
    if(!leg?.ys||leg.age!==q.age||leg.steps<2)return 0;
    const back=min(leg.steps-1,-x/(leg.speed||Math.abs(q.vx))),i=Math.floor(back);
    const j=(q.age-i)%20,y=leg.ys[j];
    const actual=back===i?y:y+(leg.ys[(j+19)%20]-y)*(back-i);
    // A vertical change in world coordinates has both a normal and a
    // tangential component after rotation. Its local X is Y * slope.
    if(leg.speed)return (actual-q.y+q.vy*back)*q.vx/leg.speed;
    return (q.y-actual)*Math.sign(q.vx);
  }
  function orbit(c,id,age,length,tag,detail,q){
    const swarm=id==='hornet-swarm',voice=tag==='voice',metal=id==='magnetic-metal';
    const ink=swarm?'#ffd36b':metal?'#98e6f4':tag==='bind'?'#ed91cd':voice?'#f2dfbe':violet;
    if(voice){
      for(let i=0;i<3;i++){
        const d=((age+i*6)%19)/19;
        arc(c,ink+'9f',1.7,-d*length,0,4+d*4,11+d*12,-1.34,2.68);
      }
      return;
    }
    const leg=swarm&&(q.kind==='hornet'||q.def?.homing)&&legs.get(q),slope=leg?.slope||0;
    const tail=leg?drift(q,leg,-length):0,tailX=-length+slope*tail;
    for(let j=0;j<3;j++){
      const spin=age*.25+j*PI*2/3;
      const u=-length*.55*(1+cos(spin))*.88,wave=sin(spin)*(swarm?11:16);
      const lift=leg?drift(q,leg,u):0,mid=leg?drift(q,leg,u-length*.2):0;
      const x=u+slope*lift,y=wave+lift,end=tail-wave*.32;
      const bendX=u-length*.2+slope*mid,bend=wave+sin(spin)*8+mid;
      if(detail){
        const thread=c.createLinearGradient(x,y,tailX,end);
        thread.addColorStop(0,ink+'bd');thread.addColorStop(1,ink+'00');
        stroke(c,thread,j?1.35:2,x,y,tailX,end,bendX,bend);
        plume(c,x,y,swarm?3.5:6,ink);
      }else stroke(c,ink+'85',1,x,y,tailX,end,bendX,bend);
      if(swarm||metal||tag==='object')taper(c,ink,x,y,x-4,y-2,1.9);
      else arc(c,ink,1,x,y,1.2,1.2);
    }
    if(!swarm)arc(c,ink+'af',1.6,0,0,19,19,age*.17,1.6);
  }

  function pellets(c,q,length,phase,detail,still=false){
    // PASS8 sweeps a fixed 14-unit corridor. Core's buckshot is a single
    // widening sweep. Follow the actual radius, including the final cap,
    // instead of growing the pattern from a wall clock or a weapon name.
    const spread=q.kind==='ohBuckshot'&&q.size>=10&&q.travel>0;
    const radius=spread?min(q.size,48):7;
    const width=radius-1.65,depth=min(length,87);
    for(let i=0;i<6;i++){
      const side=i%2?1:-1,row=(i/2)|0;
      const wobble=still?0:sin(phase+i*1.73);
      const k=(.21+row*.36)+wobble*.03;
      const x=spread?width*(1-row*.44)-1-wobble:1-wobble*1.6;
      const y=width*k*side;
      const back=depth*(.8+.15*sin(phase*.75+i));
      const dy=spread?(width-(radius-10)*min(1,back/q.travel))*k*side:y*.34;
      const ink=i%3===0?ivory:copper;
      if(detail)ribbon(c,ink,x,y,-back,dy,1.35,'d7');
      else if(!still)taper(c,ink+'db',x,y,-back,dy,1.08);
      if(spread){
        // The glints are parts of the same bundle, never extra rounds.
        taper(c,'#723d21ad',x+1,y,x-9,y,1.9);
        taper(c,ivory,x+1,y,x-9,y,1.22);
      }
    }
  }

  function draw(c,id,q,age,zoom,opts,ticks=age,flip=1,s){
    if(!id||opts.reducedMotion||!(ticks>0)||q.dead||q.hit||q.delay>0||q.nativePending||q.exploding)return;
    const rate=opts.coordinateY==='down'?60:1,vx=q.vx/rate,vy=(q.vy||0)*flip/rate;
    const speed=hypot(vx,vy);
    if(!(speed>0)||![speed,age,zoom].every(Number.isFinite)||zoom<=0||zoom>6)return;
    if(!q.def&&q.kind==='puppet'&&flip<0){
      if(q.orderDelay||!(q.orderFrames>0))return;
      ticks=min(ticks,legs.get(q)?.motion??ticks);
    }
    if(q.paintTurn){
      ticks=min(ticks,q.age-q.paintTurn.age);
      turn(c,q,id,ticks,q.paintTurn.type,zoom,opts);
    }
    // A Core deflection resets distance but keeps the birth tick.
    if(!q.def&&q.resourceOwner!==undefined&&q.owner!==q.resourceOwner&&q.travel>=0)ticks=min(ticks,q.travel/speed);
    if(!(ticks>0))return;
    // Fade only the wake through a natural timeout. Keep the live body
    // and the fuse readable until the simulation actually removes them.
    const left=s&&!q.def?.fuse&&q.life<6?max(0,q.life)/6:1;
    const length=min(ticks*speed,112)*left,tag=q.def?.tag,detail=opts.quality!==2&&!opts.noFlash;
    const wave=sin(age*.44),phase=age*.25;
    c.save();c.scale(zoom,zoom);
    c.globalAlpha*=left*(opts.noFlash?.48:1);
    if(q.def?.gravity||q.kind==='grenade'||q.kind==='zgGrenade'||q.kind==='mgdGrenade'){
      lob(c,id,q,vx,vy,ticks,age,opts,s);c.restore();return;
    }
    const recorded=(id==='rpg-rocket'||id==='stinger-missile'||id==='nikita-missile')&&
      recordedWake(c,q,age,flip,zoom,detail);
    c.rotate(Math.atan2(vy,vx));
    switch(id){
      case 'pistol-tracer':case 'rifle-tracer':case 'sniper-tracer':case 'tranquilizer-dart':{
        const dart=id==='tranquilizer-dart',rifle=id==='rifle-tracer',scope=id==='sniper-tracer';
        const ink=dart?mint:scope?ice:rifle?'#ffd087':copper;
        const l=min(length,dart?46:scope?111:rifle?75:50);
        if(detail){
          ribbon(c,ink,3,0,-l,0,scope?5:3.8,'ba');
          plume(c,2,0,dart?4:scope?9:6,ink);
        }
        taper(c,ink+'87',0,0,-l,0,scope?2.1:1.5);
        for(const side of [-1,1]){
          const y=side*(dart?3:scope?6:4),p=.13*wave*side;
          if(detail)ribbon(c,ink,-l*(.2+p),y*.6,-l*min(1,.95+p),y,.89,'e2');
          else stroke(c,ink+'a9',1,-l*(.25+p),y*.6,-l*(.82+p),y);
        }
        if(scope||dart)arc(c,ink+'d9',1.15,-l*(.36+wave*.18),0,1.75,dart?4:8);
        break;
      }
      case 'launcher-grenade':{
        // Straight M1 shells and descending mortars use this same physical
        // casing. Gravity-driven shells already took the ballistic path.
        const end=min(length,86);
        taper(c,copper+'ac',0,0,-end,0,3.8);
        for(const side of [-1,1]){
          const y=side*(5+wave);
          stroke(c,ivory+'d0',1.3,-4,y*.4,-end,y,-end*.3,y*1.6);
        }
        break;
      }
      case 'shotgun-pellets':pellets(c,q,length,phase,detail);break;
      case 'rpg-rocket':case 'stinger-missile':case 'nikita-missile':case 'rocket-arm':case 'small-drone':
        exhaust(c,id,age,length,detail,recorded,q);break;
      case 'red-laser':case 'cyan-laser':case 'heavy-rail':case 'fortune-rail':case 'volgin-lightning':case 'emp-pulse':
        current(c,id,age,length,tag,detail);break;
      case 'flamethrower-stream':case 'fire-projectile':case 'nitrogen-cloud':case 'parasite-mist':case 'water-cannon':
        mist(c,id,age,length);break;
      case 'boomerang':case 'four-point-shuriken':case 'acid-card':case 'hf-blue-slash':{
        const card=id==='acid-card',ink=card||q.returned||id==='hf-blue-slash'?ice:id==='boomerang'?ivory:'#c1d9e8';
        const spin=(q.returned?2*(q.def?.returnAt||q.paintTurn?.age||0)-age:age)*.42,r=card?13:id==='boomerang'?20:16;
        for(const side of [-1,1]){
          const y=side*(r-3);
          arc(c,ink+'d6',1.4,0,0,r,card?8:r,spin+side*PI/2,1.75);
          if(detail){
            arc(c,ink+'76',2.2,0,0,r+2,card?10:r+2,spin+side*PI/2+.92,.91);
            ribbon(c,ink,0,y,-min(length,56),y*.4,1.65,'ab');
          }else stroke(c,ink+'96',1.4,0,y,-min(length,56),y*.4,-min(22,length*.5),y+side*5*wave);
        }
        break;
      }
      case 'hawk-dive':case 'owl-puppet':case 'mantis-doll':case 'crossbow-bolt':case 'thrown-knife':{
        const wing=id==='hawk-dive',thread=id==='owl-puppet'||id==='mantis-doll';
        const ink=wing?'#efdbc1':thread?'#f4afae':id==='crossbow-bolt'?'#d5e59e':'#d6edff';
        const h=wing?16:thread?10:4;
        const leg=wing&&q.def?.homing&&legs.get(q),slope=leg?.slope||0;
        const d=min(length,71),mid=min(d,32);
        const tail=leg?drift(q,leg,-d):0,bend=leg?drift(q,leg,-mid):0;
        for(const side of [-1,1]){
          const y=h*side,k=sin(phase+side)*(thread?14:wing?8:2);
          if(detail)ribbon(c,ink,-8,y,-d+tail*slope,y+k+tail,wing?1.9:1.4,'bc');
          stroke(c,ink+'91',.8,-8,y,-d+tail*slope,y+k+tail,-mid+bend*slope,y-k+bend);
        }
        break;
      }
      case 'psychic-distortion':case 'telekinetic-fragment':case 'magnetic-metal':case 'hornet-swarm':
        if(tag==='bind'&&s)bind(c,age,length,detail);
        orbit(c,id,age,length,tag,detail,q);break;
    }
    c.restore();
  }
  // Core replaces the list of rounds at each step. Its previous list still
  // contains the actual objects resolved and removed on this step. Read them
  // in renderer.update, before remembering the next list. Neither events nor
  // projectiles get presentation fields. A miss or an ambiguous trade keeps
  // its original effect, and a rewind drops the previous sample.
  const duels=new WeakMap(),legs=new WeakMap();
  const timed=new Set(['grenade','zgGrenade','charge','zgMine','ohPlastic']);
  function blastHeight(q){
    // The full-size native smoke reaches 36 units below its pivot.
    return 36+(q.kind==='zgGrenade'?max(0,q.y-87):0);
  }
  function receiver(hurtbox,d,e){
    // resolve() clears an interrupted slide before renderer.update runs.
    if(!e.interruptedMove||!Number.isFinite(e.interruptedFrame))return hurtbox(d);
    const attack={name:e.interruptedMove,t:e.interruptedFrame};
    // The hand already contains the replacement card. For a reflected
    // shot use the interrupted command, including its original posture.
    if(attack.name==='acPlay')attack.cardKey=d.cards?.lastPlayed;
    return hurtbox({...d,attack});
  }
  // A deflection or returning arm can already have replaced its initial
  // position and velocity on the launch tick. Use the actual socket, or
  // Core's simultaneous shot signal (75 units ahead versus 60 at birth).
  function launchX(s,events,q){
    if(Number.isFinite(q.pass40NativeOrigin?.x))return q.pass40NativeOrigin.x;
    let x;
    for(const a of events)if(a.frame===s.frame&&a.type==='shot'&&a.slot===q.resourceOwner){
      if(x!==undefined&&a.x!==x)return;
      x=a.x;
    }
    const face=Math.sign(x-s.fighters[q.resourceOwner]?.x);
    if(face)return x-face*15;
  }
  // A successful deflection teleports the round to the other side of the
  // blade. Rebuild only its incoming segment from the last step or socket.
  // A cut and the reactive shield stop the original round instead.
  function interception(s,e,previous,events){
    const d=s.fighters[e.slot],shield=e.type!=='deflect';
    const field=shield&&e.type!=='shieldBlast'?e.type:undefined;
    if(!d)return;
    const span=shield?85:125,base=d.y+(shield?10:20),cap=base+(shield?235:250);
    let point;
    for(const q of previous){
      if(!q.size||!(q.age>0)||q.exploding)continue;
      if(field&&(q.x!==e.x||q.y!==e.y))continue;
      if(shield&&(!field&&q.move==='super'||!['bullet','ricochet','knife','bolt','tranq','zgShuriken','ohBuckshot'].includes(q.kind)))continue;
      const leg=legs.get(q);
      if(leg?leg.frame!==s.frame-1||leg.age+1!==q.age:q.age!==1)continue;
      const reflected=!shield&&(leg?leg.owner:q.resourceOwner)===1-e.slot&&q.owner===e.slot&&q.travel===0;
      if(!reflected&&(!q.hit||q.owner!==1-e.slot))continue;
      const x=leg?leg.x:reflected?launchX(s,events,q):q.x-q.vx;
      if(!Number.isFinite(x))continue;
      const y=leg?leg.y:q.y,end=reflected?x+(leg?leg.vx:-q.vx):q.x;
      const face=Math.sign(end-x||leg?.vx||q.vx);
      const l=max(d.x-span,min(x,end)-q.size),r=min(d.x+span,max(x,end)+q.size);
      const bottom=max(base,min(y,q.y)-q.size),top=min(cap,max(y,q.y)+q.size);
      if(!face||!(l<r&&bottom<top))continue;
      if(point)return;
      point={x:face>0?l:r,y:min(top,max(bottom,q.y)),face,kind:q.kind,projectile:true,reflected,field};
    }
    return point;
  }
  function contact(s,events,e,previous,hurtbox){
    if(e.type==='explosion'){
      // A timed device has its own nine live collision ticks and a longer
      // event on the FX clock. They refer to a single native fireball.
      let shell;
      for(const q of previous)if(q.owner===e.slot&&q.x===e.x&&q.exploding===9&&timed.has(q.kind)){
        if(shell)return;
        shell=q;
      }
      if(shell)return {x:e.x,y:blastHeight(shell),shell};
      return;
    }
    if(e.type==='deflect'||e.type==='shieldBlast'||e.type==='fieldDeflect'||e.type==='swarmBlock')return interception(s,e,previous,events);
    // Guard events identify the defender and carry no move name. Only a
    // unique stopped round at that defender's box is attributable.
    const block=e.type==='block'||e.type==='guardbreak'||e.type==='justguard'||e.type==='objectiveImmune';
    const slot=block?1-e.slot:e.slot,target=1-slot;
    if(!block&&(e.type!=='hit'||e.grapple||!e.move||e.target!==target)||!s.fighters[target])return;
    let point;
    for(const q of previous){
      if(q.owner!==slot||!block&&q.move!==e.move||!q.size||!(q.age>0))continue;
      const cold=q.kind==='coldField'&&q.coldActive,hot=q.kind==='flamePatch'&&q.hot;
      const wire=q.kind==='wire'&&q.triggered&&events.some(a=>a.id===q.id&&a.type===(block?'wireBlast':'wireHit'));
      if(q.exploding||cold||hot||wire){
        if(!q.hit||q.exploding&&!timed.has(q.kind))continue;
        const d=s.fighters[target],b=receiver(hurtbox,d,e);
        const low=q.kind==='zgGrenade'?max(0,q.y-87):0;
        const high=low+(cold?90:hot?115:wire||q.kind==='zgMine'||q.kind==='ohPlastic'?150:175);
        const r=cold||hot?q.size:112;
        if(b.x>=q.x+r||b.x+b.w<=q.x-r||b.y>=high||b.y+b.h<=low)continue;
        if(point)return;
        point={x:min(b.x+b.w,max(b.x,q.x)),y:min(b.y+b.h,max(b.y,q.exploding?blastHeight(q):q.y)),
          face:d.x>=q.x?1:-1,kind:q.kind,splash:!!q.exploding};
        continue;
      }
      const signal=q.kind==='boomerang'?'boomerangHit':q.kind==='hawkDive'?'hawkHit':q.kind==='puppet'?'puppetHit':null;
      if(signal){
        // These objects emit their *Hit event only if health falls. A
        // barrier leaves the contact tick on the object instead.
        if(block){
          if(q.kind==='boomerang'&&q.lastContactAge!==q.age)continue;
          if(q.kind==='puppet'&&(!q.orderHit||legs.get(q)?.orderHit))continue;
          if(q.kind==='hawkDive'&&(!q.hit||q.ttl<=0||events.some(a=>a.id===q.id&&a.type==='hawkRepelled')))continue;
        }else if(!events.some(a=>a.id===q.id&&a.type===signal))continue;
      }else if(q.kind==='rocketArm'){
        if(!q.returning||q.ttl!==110||!events.some(a=>a.type==='armReturn'&&a.slot===slot))continue;
      }else if(!q.hit||!(q.travel>0))continue;
      const leg=legs.get(q);
      if(leg?leg.frame!==s.frame-1||leg.age+1!==q.age:q.age!==1)continue;
      const x=leg?leg.x:q.kind==='rocketArm'?launchX(s,events,q):q.x-q.vx,y=leg?leg.y:q.y;
      if(!Number.isFinite(x))continue;
      const b=receiver(hurtbox,s.fighters[target],e),face=Math.sign(q.x-x||q.vx||q.orderDirection);
      const left=max(b.x,min(x,q.x)-q.size),right=min(b.x+b.w,max(x,q.x)+q.size);
      const bottom=max(b.y,min(y,q.y)-q.size),top=min(b.y+b.h,max(y,q.y)+q.size);
      if(!face||!(left<right&&bottom<top))continue;
      if(point)return; // Two indistinguishable arrivals cannot be assigned by slot.
      point={x:face>0?left:right,y:min(top,max(bottom,q.y)),face,kind:q.kind};
      if(q.kind==='ohBuckshot')point.spread=q.size;
      else if(leg?.precision)point.kind='precision';
    }
    return point;
  }
  function coreFrame(s,events,hurtbox){
    if(!s||s.boss||!s.fighters||!s.projectiles||!events||!Number.isFinite(s.frame))return;
    let view=duels.get(s);
    if(!view){view={};duels.set(s,view);}
    if(view.frame===s.frame&&view.events===events)return view.contacts;
    const before=view.frame+1===s.frame&&view.round===s.round&&view.fighter===s.fighters[0]?view.shots:null;
    let contacts;
    if(before?.length&&hurtbox)for(const e of events){
      const point=contact(s,events,e,before,hurtbox);
      if(point){
        if(e.type!=='explosion')point.projectile=true;
        (contacts??=new Map()).set(e,point);
      }
    }
    for(const q of s.projectiles){
      let leg=before&&legs.get(q);
      if(!leg||leg.frame!==s.frame-1){
        leg={};legs.set(q,leg);
        if(q.kind==='bullet')leg.precision=root.CQC_PASS18_VFX?.coreEffect?.(q,s.fighters[q.owner])==='sniper-tracer';
      }
      if(q.kind==='boomerang'&&q.leg&&!leg.turn){
        const e=events.find(a=>a.type==='boomerangTurn'&&a.id===q.id);
        const vx=e?.manual?leg.vx:q.vx;
        if(e&&vx)leg.turn={type:'return',age:q.age-(e.manual?1:0),x:e.x,y:e.y,vx};
      }else if(q.kind==='ricochet'&&q.bounces===0&&
          (leg.bounces>0||q.age===1&&q.vx*(q.x-s.fighters[q.owner]?.x)<0)){
        leg.turn={type:'ricochet',age:q.age,x:q.x,y:q.y,vx:-q.vx};
      }
      if(leg.turn&&(leg.owner!==undefined&&leg.owner!==q.owner||leg.turn.type==='ricochet'&&q.age-leg.turn.age>=8))leg.turn=null;
      if(q.kind==='hornet'&&leg.age!==q.age)rememberHeight(q,leg);
      if(q.kind==='puppet'&&leg.age!==q.age){
        leg.orderHit=q.orderHit;
        leg.motion=q.orderFrames>0&&!q.orderDelay&&Number.isFinite(leg.x)&&q.x!==leg.x?(leg.motion||0)+1:0;
      }
      leg.x=q.x;leg.y=q.y;leg.age=q.age;leg.vx=q.vx;leg.frame=s.frame;
      leg.bounces=q.bounces;leg.owner=q.owner;
    }
    view.frame=s.frame;view.round=s.round;view.fighter=s.fighters[0];view.shots=s.projectiles;
    view.events=events;view.contacts=contacts;
    return contacts;
  }

  // Core stores some guided objects without instantaneous velocity. Derive
  // their orientation on a render copy, leaving the replay state untouched.
  function toward(q,x,y,speed,age){
    const dx=x-q.x,dy=y-q.y,k=speed/(hypot(dx,dy)||1);
    return {...q,age,vx:k*dx,vy:k*dy};
  }
  function coreShot(p,owner){
    if(p.kind==='rocketArm'&&p.returning&&owner)
      return toward(p,owner.x,owner.y+136,22,110-p.ttl);
    if(p.kind==='boomerang'&&p.leg===1&&owner){
      const shot=toward(p,owner.x,owner.y+p.originalHeight,16,p.age);
      shot.returned=true;shot.paintTurn=legs.get(p)?.turn;
      return shot;
    }
    if(p.kind==='ricochet'&&legs.get(p)?.turn)return {...p,paintTurn:legs.get(p).turn};
    if(p.kind==='hawkDive')return {...p,vy:p.age<=31?(p.y<=63?0:-8):11};
    return p;
  }
  // Core counts down ticks. The two machine episodes count down seconds.
  // Read their launch durations only when the projectile lacks an age.
  const lifetime={
    stinger:180,rayStinger:180,raySocom:46,zkRocket:180,zkSocom:55,shgRpg:95,
    harrierStinger:140,harrierSocom:50,ganderNikita:240,sahelRocket:150,sahelBullet:50,
    pwRocket:140,pwBullet:55
  };
  const seconds={stinger:3.2,nikita:3.2,drone:4,orb:5,missile:1.18,bullet:4};
  function elapsed(q,kind,opts){
    if(Number.isFinite(q.age))return q.age;
    const episode=opts.coordinateY==='down',start=(episode?seconds:lifetime)[kind];
    const left=episode?q.life:q.ttl;
    if(start&&left>=0&&left<=start)return (start-left)*(episode?60:1);
    return (opts.time||0)*60;
  }

  // Older boss scenes only persist the position and remaining lifetime for
  // some hazards. Use the same step as each scene's own controller. Preserve
  // authored machine angles, trails, warnings, ground waves and labelled drones.
  const hostileTicks={
    rex:{bullet:75,missile:120},ray:{rayBullet:65,rayMissile:100},
    mgd:{bullet:90,missile:100},shagohod:{bullet:80,missile:85},
    harrier:{bullet:100,missile:100},gander:{bullet:100,missile:90},
    portable:{bullet:90,missile:85}
  };
  const moving=new Set(['bullet','missile','mortar','seeker','rayBullet','rayMissile']);
  function hostile(c,h,scene,reducedMotion){
    if(!moving.has(h.kind)||h.warning||h.active===false)return false;
    const shell=h.kind==='missile',rex=scene==='rex',life=hostileTicks[scene]?.[h.kind];
    const q=life?{...h,age:life-h.ttl,vx:h.vx??(shell?0:rex?-22:-23),
      vy:h.vy??(shell?(rex?-11:-12):0)}:h;
    return root.CQC_PASS18_VFX?.drawBossProjectile(c,q,{reducedMotion,noFlash:true})===true;
  }
  // Uncovered devices occupy the old foot marker. They trigger radially,
  // so both edges deploy together, even after the owner has changed sides.
  const dark='#14212b',steel='#66818e',rim='#cbe1df';
  function oval(c,ink,x,y,rx,ry){
    c.fillStyle=ink;c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);c.fill();
  }
  function panel(c,ink,x,y,w,h,cut=2){
    c.fillStyle=ink;c.beginPath();c.moveTo(x+cut,y);
    c.lineTo(x+w-cut,y);c.lineTo(x+w,y+cut);c.lineTo(x+w,y+h-cut);
    c.lineTo(x+w-cut,y+h);c.lineTo(x+cut,y+h);c.lineTo(x,y+h-cut);
    c.lineTo(x,y+cut);c.closePath();c.fill();
  }

  function box(c,tag,open){
    const smoke=tag==='smoke',stun=tag==='tranq';
    panel(c,dark,-19,-22,38,22);
    panel(c,'#a67a52',-17,-20,34,18);
    stroke(c,'#f1ce99',2,-16,-19,16,-19);
    stroke(c,'#573927',2,-16,-15,16,-15);
    panel(c,dark,-8,-14,16,12);
    if(smoke){
      for(let j=0;j<3;j++)stroke(c,'#e6f4fb',1.25,-4,-11+3*j,4,-11+3*j);
    }else if(stun){
      stroke(c,mint,1.8,2,-13,-3,-8);stroke(c,mint,1.8,-3,-8,3,-8);
      stroke(c,mint,1.8,3,-8,-2,-3);
    }else arc(c,copper,2,0,-8,3.8,3.8);
    for(const side of [-1,1]){
      stroke(c,'#f3d09d',2.2,side*16,-20,side*4,-20-open*5);
      if(stun)stroke(c,mint,2,side*14,-22,side*14,-23-4*open);
      if(smoke)arc(c,rim,1,side*11,-23-open,3,1.5,PI,PI);
    }
  }

  function trap(c,tr,zoom,opts){
    if(tr.dead||tr.life<=0||!(zoom>0)||zoom>6)return;
    const m=tr.def,tag=m.tag,ready=tr.age>=tr.arm;
    const t=opts.reducedMotion?0:tr.age;
    const open=ready?1:opts.reducedMotion?.28:.12+.7*min(1,tr.age/tr.arm);
    const pulse=sin(t*.19),ink=ready?'#e4f6e8':copper;
    c.save();c.scale(zoom,zoom);c.lineCap='round';c.lineJoin='round';
    oval(c,'#091117aa',0,-2,23,3);
    if(tag==='smoke'||tag==='tranq'||tag==='explosive'&&m.id.startsWith('pass19__')){
      box(c,tag,open);
    }else if(tag==='snare'){
      const local=m.id.startsWith('oc__parallaxe::');
      const w=10+open*8,h=6+open*16;
      panel(c,dark,-w,-h-2,w*2,h+2);
      net(c,-w,-2,w*2,h,'#efd2a0');
      if(local){
        oval(c,dark,0,-h*.5-2,7,5);
        arc(c,mint,1.6,0,-h*.5-2,5,3);
        oval(c,mint,pulse*2,-h*.5-2,1.7,1.7);
      }
      for(const side of [-1,1]){
        stroke(c,dark,5,side*16,-1,side*w,-h-2);
        stroke(c,rim,2.1,side*16,-1,side*w,-h-2);
        arc(c,ink,1.6,side*w,-h-2,2.3,2.3);
      }
    }else if(tag==='decoy'){
      panel(c,dark,-14,-8,28,8);
      stroke(c,steel,4,-10,-6,10,-6);
      stroke(c,mint,2,-7,-7,7,-7);
      const h=7+open*(12+pulse);
      for(const side of [-1,1]){
        const x=side*12;
        stroke(c,'#91ffdc84',1.5,0,-6,x,-11-h*.6);
        stroke(c,'#aff7dc',1.7,x,-11-h*.6,0,-7-h);
        stroke(c,'#c7fcde',1.5,x,-11-h*.6,0,-10);
      }
      stroke(c,'#d9fff3',1.35,0,-10,0,-7-h);
    }else if(tag==='barricade'){
      const r=9+open*6;
      for(const sign of [-1,1]){
        stroke(c,dark,6,-sign*18,-1,sign*r,-24);
        stroke(c,'#b7b3a5',3,-sign*18,-1,sign*r,-24);
      }
      panel(c,dark,-20,-20,40,12);
      for(let i=-16;i<15;i+=8)stroke(c,'#e6b868',4,i,-11,i+4,-17);
    }else if(tag==='volatile'||tag==='fire'){
      const hot=tag==='fire';
      oval(c,dark,0,-4,18,4);
      for(let i=-2;i<=2;i++){
        const x=i*6,h=(hot?12:16)+open*8-Math.abs(i)*3;
        const tip=x+i*2+(hot?sin(t*.26+i)*2.1:0);
        const y=-h-(hot&&ready?2.1*cos(t*.27+i):0);
        c.fillStyle=hot?'#db603e':'#8c72ac';c.beginPath();c.moveTo(x-5,-4);
        if(hot)c.quadraticCurveTo(x-6,-10,tip,y);
        else{c.lineTo(x-6,-10);c.lineTo(tip,y);c.lineTo(x+5,y*.52);}
        c.lineTo(x+4,-5);c.fill();
        stroke(c,hot?'#ffcf6f':'#e0c3ff',2,x,-5,tip,y+4);
      }
    }else if(tag==='wire'||tag==='puppet'){
      for(const side of [-1,1]){
        const x=side*10;
        panel(c,dark,x-8,-18,16,18);
        arc(c,steel,4,x,-10,5.3,5.3);
        arc(c,tag==='wire'?ivory:'#edbde1',1.6,x,-10,5,5,t*.1,4.2);
        stroke(c,rim,1,x,-15,side*(tag==='wire'?18:5),-21-5*open);
      }
      stroke(c,ink,2,-4,-12,4,-12);
    }else if(tag==='drone'){
      for(const side of [-1,1]){
        const x=side*(11+7*open);
        stroke(c,dark,5,side*4,-15,x,-10);
        stroke(c,rim,2,side*4,-15,x,-10);
        stroke(c,rim,2,x,-10,side*13,-2);
        stroke(c,steel,3,x,-9,x,-20);
        stroke(c,ice,1.8,x-5,-20,x+5,-20);
      }
      oval(c,dark,0,-15,10,9);arc(c,steel,2,0,-15,7,6);
      oval(c,ice,pulse*3,-15,2.8,3);
    }else if(tag==='mine'){
      oval(c,dark,0,-7,19,7);oval(c,steel,0,-10,17,5);
      oval(c,dark,0,-13,13,5);oval(c,'#ad704f',0,-15,11,4);
      arc(c,ivory,1.2,0,-16,10,3);
      stroke(c,copper,3,0,-18,0,-20-open*5);
    }else if(tag==='explosive'){
      // Wired charge. A remote trigger keeps its antenna after arming.
      for(const x of [-10,0,10]){
        panel(c,dark,x-6,-18,12,17);
        panel(c,'#b66946',x-4,-16,8,13);
      }
      stroke(c,rim,3,-14,-9,14,-9);
      panel(c,dark,-7,-17,14,13);
      arc(c,ivory,1.35,0,-11,4,4);
      stroke(c,ink,1.6,0,-11,3*cos(-open*PI),-11-3*sin(open*PI));
      if(m.remoteOnly)stroke(c,rim,1.8,12,-16,16,-25);
      else arc(c,'#e5a464',2,3,-17,7,6,PI,PI);
    }else{
      // Neutral marker for a future device whose mechanism is unknown.
      oval(c,dark,0,-6,15,6);
      stroke(c,steel,4,0,-6,0,-19);
      arc(c,ink,2,0,-20,4,4);
    }
    // Closed feet become outward teeth at the exact arming tick. This
    // remains legible without colour or animation. The bar still shows time.
    for(const side of [-1,1]){
      const x=side*18;
      stroke(c,dark,5,x,-2,x+side*(ready?5:0),ready?-7:-5);
      stroke(c,ink,2.1,x,-2,x+side*(ready?5:0),ready?-7:-5);
    }
    c.restore();
  }

  // A cut chaff cartridge has no blast and never becomes a field. Its
  // position is carried only by the event on this round's PASS7 state.
  // Both keys are replaced on reset, including restarts of the same round.
  const cuts=new WeakMap();
  function chaffCut(state,event,q){
    if(event?.type!=='chaffDestroyed'||event.id!==q.id)return;
    let group=cuts.get(state);
    if(!group)cuts.set(state,group=new WeakMap());
    group.set(event,{x:q.x,y:q.y,side:Math.sign(q.vx)||1});
  }
  function halves(c,s,view,alpha,low){
    const group=cuts.get(s.pass7Chaff);
    if(!group||s.phase!=='fight'||s.finished||s.pass7Chaff.round!==s.round)return;
    for(let i=s.events.length-1;i>=0;i--){
      const e=s.events[i],age=s.frame-e.frame;
      if(age>=10)break;
      if(age<0||e.type!=='chaffDestroyed')continue;
      const at=group.get(e);
      if(!at)continue;
      const floor=(root.CQCCombat048Pass8?.FLOOR??568)-at.y;
      c.save();c.translate(view.toX(at.x),view.toY(at.y));
      c.scale(view.zoom*at.side,view.zoom);
      c.globalAlpha*=alpha*(1-age*age/100);
      for(const sign of [-1,1]){
        const x=age+sign*(4+age*2.35);
        const y=min(floor-7,age*(.38*age-3.9-sign));
        c.save();c.translate(x,y);c.rotate(sign*(.4+age*.25));
        panel(c,dark,-4,-6,8,12);
        panel(c,'#95aab0',-3,-5,6,9,1);
        stroke(c,'#b4e6e1',1.8,-3,1,3,1);
        c.restore();
        if(!low)stroke(c,'#acccdb',1,x*.6,y*.5,x*.6+sign*3,y*.5-2);
      }
      c.restore();
    }
  }

  // Once the live projectile has left the list, use only its confirmed
  // endpoint. The contact art, danger area and cloud clock stay independent.
  function foil(c,age,radius,count,ground){
    for(let i=0;i<count;i++){
      const a=i*2.4,r=min(radius*.86,(age+1)*(1.8+i%4));
      const x=cos(a)*r,y=min(ground-2,sin(a)*r*.69-age*.45);
      const flake=cos(age*.53+i);
      stroke(c,i%2?ice:'#f6f7d9',1.45,x,y,x+flake*5,y+2);
    }
  }
  function finish(c,f,mark,age,low){
    const t=age/12;
    if(f.kind==='smoke-cloud'){
      // The first jets vent inside the actual cover, above the floor.
      const ground=(root.CQCCombat048Pass8?.FLOOR??568)-f.y;
      for(let i=0;i<(low?3:6);i++){
        const a=i*2.39+age*.12,step=age+1,side=i%2?1:-1;
        const r=5+step*(.62+.23*(i%3)),d=min(f.radius*.63,(2+i%4)*step);
        const x=side*d+sin(a)*r*.52,y=min(ground-r,-step*(1.9+i*.42)+cos(a)*r*.55);
        if(!low)plume(c,x,y,r,i%2?'#b7d1d9':'#dce4e4');
        arc(c,'#d9e7ea9c',1.35,x,y,r*.58,r*.49,a,1.6+sin(a)*.55);
        if(i<2&&age<5)stroke(c,'#c7e0e884',1.6,0,-1,x,y,x*.75,-step);
      }
    }else if(f.kind==='blast'){
      if(f.tag==='emp')foil(c,age,65,low?5:12,(root.CQCCombat048Pass8?.FLOOR??568)-f.y);
      if(f.tag==='snare'){
        const h=10+40*sin(PI*t),r=15+11*sin(PI*t);
        net(c,-r,26,r*2,h,'#efd29e');
        for(const side of [-1,1])stroke(c,'#fbedd4',2,r*side,26,r*side,26-h);
      }
      if(f.tag==='wire')for(const side of [-1,1]){
        const d=age*side*6;
        stroke(c,'#c7e9f9',1.7,d,-125+16*sin(t*PI),d+36*side,-125,d+11*side,-102);
      }
      if(f.tag==='decoy')for(const side of [-1,1]){
        const r=28-21*t;
        stroke(c,'#9bffe1',1.5,0,21,side*r,10-age*3,side*r*.35,4);
        stroke(c,'#bdffefbe',1.4,side*r,9-age*3,0,-12-age*2);
      }
    }else if(mark?.projectile){
      // Dissipate towards the shield. An absorbed round does not travel back.
      c.scale(mark.face,1);c.rotate(mark.angle);
      const ink=mark.kind==='reflect'?mint:mark.kind==='barrier'?ice:ivory;
      const d=1-age/6;
      let room=1;
      if(mark.tag==='boomerang'||mark.tag==='shuriken'||mark.tag==='card'){
        const r=(mark.tag==='boomerang'?18:13)+age;
        arc(c,ice,1.8,-r*.55,0,r,.76*r,1.7+age*.21,2.05);
        arc(c,ivory,1.35,-r*.55,0,r+3,r*.87,2.3+age*.21,1.7);
      }else if(mark.tag==='bind'){
        net(c,-32*d,14*d,32*d,28*d,'#e9b5ef');
      }else{
        // Fit the dissipating wake between the muzzle and first contact.
        // A zero-length leg leaves the independent shield flare untouched.
        room=min(1,(mark.inbound??55)/55);
        if(!room)return;
        taper(c,ink+'a0',0,0,-55*d*room,0,min(2.1*d,18*d*room));
      }
      for(const side of [-1,1]){
        const y=side*(4+age*2);
        stroke(c,ink+'ce',1.35,-3*room,y,-39*d*room,y*.5,-16*d*room,y*1.65);
      }
    }else{
      // A melee cut has an exact world position even without a damage mark.
      for(const side of [-1,1]){
        const x=side*age*3,y=side*age*1.7;
        stroke(c,'#ebdcc9',1.8,x,y,x+side*6,y+side*4);
        stroke(c,ice,1.3,x,-y,x+side*5,-y-2*side);
      }
    }
  }

  const releases=new Set(['snare','wire','emp','decoy']);
  const thrown=new Set(['boomerang','knife','shuriken','bind','card','bolt']);
  const stops=new Set(['guard','armour','reactive','barrier','parry','reflect']);
  function arrivals(c,s,view,opts){
    if(opts.reducedMotion||!(view.zoom>0)||view.zoom>6)return;
    const low=opts.quality===2||opts.noFlash;
    const alpha=opts.noFlash?.43:.88;
    if(s.pass7Chaff)halves(c,s,view,alpha,low||opts.spray===false);
    let left=low?4:8;
    for(let i=s.fx.length-1;i>=0&&left>0;i--){
      const f=s.fx[i],age=f.max-f.t;
      if(!(age>=0&&age<12)||f.t<=0)continue;
      let mark;
      if(f.kind==='ring'||f.kind==='guard'||f.kind==='hit'){
        if(age>=6)continue;
        mark=root.CQC_IMPACTS?.point(f);
        const stopped=mark?.projectile&&(stops.has(mark.kind)||thrown.has(mark.tag));
        if(!stopped&&!(f.kind==='ring'&&f.tag==='counter'&&!f.text&&
          s.events.some(e=>e.type==='projectileDestroyed'&&e.frame===s.frame-age)))continue;
      }else if(f.kind!=='smoke-cloud'&&!(f.kind==='blast'&&releases.has(f.tag)))continue;
      const point=mark||f;
      if(!Number.isFinite(point.x+point.y))continue;
      c.save();c.translate(view.toX(point.x),view.toY(point.y));c.scale(view.zoom,view.zoom);
      c.globalAlpha*=alpha*(1-age/(mark?6:12));
      finish(c,f,mark,age,low);c.restore();
      left--;
    }
    const fields=s.pass7Chaff?.fields;
    if(fields)for(const field of fields){
      const age=field.max-field.life;
      if(age<0||age>=15||!Number.isFinite(field.x+field.y+field.radius+age))continue;
      c.save();c.translate(view.toX(field.x),view.toY(field.y));c.scale(view.zoom,view.zoom);
      c.globalAlpha*=alpha*(1-age/15);
      foil(c,age,field.radius,low?6:15,(root.CQCCombat048Pass8?.FLOOR??568)-field.y);c.restore();
    }
  }

  // P9 and P42 select the reviewed star and knife through the artist's
  // fighter, while PASS8 correctly gives gameplay ownership to the parrier.
  function source(s,q,owner){
    const m=q.def;
    if(q.reflections!==1||(m.id!=='core__ninja_mg2::special'&&m.id!=='core__ninja_mg2::super'&&
        m.id!=='roster50__miller_mg2::specialDown'))return owner;
    const side=1-q.owner;
    const origin=s.teams?.[side]?.members.find(p=>p.f?.combat?.moves?.[m.slot]===m)||
      (side?s.b:s.a);
    return origin?.f?.combat?.moves?.[m.slot]===m?{slot:q.owner,f:origin.f}:owner;
  }

  function versus(c,q,p,zoom,opts,s){
    if(q.age<1||q.delay>0||q.dead||q.life<=0||!q.def||zoom<=0||zoom>6||
       opts.reducedMotion&&!q.reflections&&!(q.bounces<q.def.bounces)||
       !Number.isFinite(q.x+q.y+q.vx+q.vy+q.age+zoom))return;
    const id=effect(q,p);
    if(!id)return;
    let ticks=q.age;
    if(q.returned||q.reflections||q.bounces<q.def.bounces){
      const events=s.events||[];
      if(q.returned&&q.def.returnAt)ticks=max(0,q.age-q.def.returnAt);
      for(let i=events.length-1;i>=0;i--){
        const e=events[i],t=s.frame-e.frame;
        if(t>16&&Math.abs(q.vx)*t>=112)break;
        if(t<0||t>=q.age)continue;
        if(e.type==='reflect'&&e.projectile===q.id){ticks=t;break;}
        if((e.type==='return'||e.type==='ricochet')&&e.id===q.id){
          ticks=t;if(!opts.reducedMotion)turn(c,q,id,t,e.type,zoom,opts);break;
        }
      }
      if(ticks!==q.age)starts.set(q,q.age-ticks);
    }
    draw(c,id,q,q.age,zoom,opts,ticks,1,s);
  }
  root.CQC_PROJECTILE_FLIGHT=Object.freeze({cell,clipCell,seat,coreFrame,guided,armed,effect,release,authoredTip,rack,displayMuzzle,muzzle,canister,draw,versus,source,trap,arrivals,chaffCut,coreShot,toward,elapsed,hostile});
})(globalThis);
