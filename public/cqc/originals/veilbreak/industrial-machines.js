// VEILBREAK industrial carriers. Native source coordinates before alpha trimming.
// The hull, sliding struts, support plates and carriage use rigid image masks.
(function (root) {
  'use strict';
  const { PI, sin, cos, hypot, atan2, max, min } = Math;
  const turn = 2 * PI;
  const iron = '#201e20', brass = '#bd925b', amber = '#ffb34e';
  const clamp = x => min(1, max(0, x));
  const smooth = x => x * x * (3 - 2 * x);

  function signals(p) {
    const frozen = p.still || p.dead;
    const frame = frozen ? 0 : p.frame || 0;
    const gait = frozen || p.walk == null ? 0 : p.walk * (p.direction || 1);
    // Keep the rotary parts indexed to distance when the gait stops or reverses.
    const travel = frozen ? 0 : p.distance == null ? gait : p.distance * turn / (.8 * p.height);
    const charge = p.stroke?.load ?? (p.strike ? 1 : p.recover ? 1 - smooth(p.recover) : smooth(p.windup || 0));
    const release = p.recover > 0 && p.recover < 1 ? sin(PI * p.recover) : 0;
    const phase = p.dead ? 0 : p.phase || 0;
    const load = frozen ? 0 : clamp(charge + .34*(p.brace ?? Number(!!p.guard)) - .23*(p.kick ?? Number(!!p.hit)));
    const heartbeat = .5 - .5 * cos(turn * frame / [118, 79, 48][phase]);
    return {
      frame, phase, load, gait, travel, dead: p.dead,
      purge: frozen ? 0 : release,
      idle: frozen ? 0 : sin(frame * .048),
      tint: p.guard ? '#98e4ec' : p.hit && !p.still ? '#ff7552' : [amber, '#ff873b', '#ff5333'][phase],
      power: p.dead ? 0 : p.still ? .55 : clamp(.22 + .49 * heartbeat + charge * .5 + (p.hit ? .3 : 0))
    };
  }

  function disc(c, x, y, rx, ry, fill) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, turn);
    c.fillStyle = fill;
    c.fill();
  }
  function line(c, x, y, a, b, w, color) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function metal(c, y, h, bronze = false) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, bronze ? '#87613e' : '#55545a');
    g.addColorStop(.24, bronze ? '#edc688' : '#dcd6cd');
    g.addColorStop(.46, bronze ? '#a6743a' : '#77777e');
    g.addColorStop(.91, bronze ? '#54341d' : '#302f36');
    g.addColorStop(1, iron);
    return g;
  }
  function glow(c, x, y, r, color, strength) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(.35, color + '88');
    g.addColorStop(1, color + '00');
    c.save();
    c.globalAlpha *= strength;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  function lamp(c, s, x, y, r) {
    if (s.dead) {
      disc(c, x, y, r, r, '#282529');
      return;
    }
    glow(c, x, y, r * 4.6, s.tint, s.power);
    disc(c, x, y, r * .78, r * .85, s.tint);
    disc(c, x, y, r * (.19 + s.power * .4), r * .53, '#fff3cf');
  }
  // An eccentric steel pin runs inside the existing elliptical bearing.
  function bearing(c, x, y, radius, angle, bronze = false) {
    c.save();
    c.translate(x, y);
    c.scale(.81, 1);
    disc(c, 0, 0, radius, radius, iron);
    disc(c, 0, 0, radius * .89, radius * .89, metal(c, -radius, radius * 2, bronze));
    c.rotate(angle);
    disc(c, 0, 0, radius * .58, radius * .58, '#393334');
    line(c, 0, 0, radius * .78, 0, radius * .33, bronze ? '#fde2a7' : '#cfb177');
    disc(c, 0, 0, radius * .23, radius * .23, '#8c7d69');
    c.restore();
  }
  // Sleeve length is fixed. The connecting rod follows the crank pin, letting
  // its exposed section grow or shorten without moving either mounting plate.
  function ram(c, x, y, a, b, sleeve, width) {
    const dx = a - x, dy = b - y;
    const length = hypot(dx, dy), r = width / 2;
    c.save();
    c.translate(x, y);
    c.rotate(atan2(dy, dx));
    c.fillStyle = iron;
    c.fillRect(0, -r * .7, length, r * 1.4);
    c.fillStyle = metal(c, -r * .49, r);
    c.fillRect(0, -r * .49, length, r);
    c.fillStyle = metal(c, -r, width);
    c.fillRect(0, -r, sleeve, width);
    c.fillStyle = metal(c, -r, width, true);
    c.fillRect(sleeve - width * .4, -r, width * .4, width);
    c.restore();
    disc(c, x, y, r, r, iron);
    disc(c, x - 1, y - 1, r * .64, r * .64, '#81766b');
    disc(c, a, b, r * .69, r * .69, iron);
    disc(c, a, b, r * .43, r * .43, '#a69885');
  }
  function crank(c, x, y, radius, angle, anchorX, anchorY, sleeve) {
    bearing(c, x, y, radius, angle);
    ram(c, anchorX, anchorY, x + radius * .49 * cos(angle), y + radius * .6 * sin(angle), sleeve, 15);
  }
  function dial(c, x, y, r, pressure, bronze) {
    c.save();
    c.translate(x, y);
    c.scale(.91, 1);
    disc(c, 0, 0, r, r, iron);
    disc(c, 0, 0, r - 2, r - 2, metal(c, -r, r * 2, bronze));
    disc(c, 0, 0, r - 6, r - 6, '#2b3030');
    for (let i = 0; i < 7; i++) {
      const a = 2.45 + .75 * i;
      line(c, cos(a) * r * .56, sin(a) * r * .56, cos(a) * r * .72, sin(a) * r * .72, 2.8, i > 4 ? '#df7241' : '#cabab0');
    }
    const a = 2.45 + 4.5 * pressure;
    line(c, 0, 0, cos(a) * r * .62, sin(a) * r * .62, 4, '#ffd27b');
    disc(c, 0, 0, 4, 4, brass);
    c.restore();
  }
  function vent(c, x, y, w, h, pitch, aperture) {
    c.save();
    c.translate(x, y);
    c.transform(1, pitch, -.043, 1, 0, 0);
    c.fillStyle = '#171619';
    c.fillRect(0, 0, w, h);
    const spacing = h / 6, blade = spacing * (.9 - .64 * aperture);
    for (let i = 0; i < 6; i++) {
      const top = i * spacing;
      c.fillStyle = metal(c, top, blade);
      c.fillRect(0, top, w, blade);
      c.fillStyle = '#16161d7a';
      c.fillRect(0, top + 1, w, blade * .65);
    }
    if (w > 100) {
      c.fillStyle = '#57535a';
      c.fillRect(w * .49, 0, 6, h);
    }
    c.restore();
  }
  // A short, repeatable pressure release. No particles carry over after pause.
  function mist(c, s, x, y, width, color) {
    if (!s.purge) return;
    for (let i = 0; i < 7; i++) {
      const t = (s.frame / 45 + i * .38197) % 1;
      glow(c, x - t * 80 + width * sin(i * 5), y - t * 142, 20 + 49 * t,
        color, .44 * s.purge * sin(PI * t));
    }
  }

  function umbra(c, s) {
    // The rear propeller sits behind the three fixed struts and the shaft.
    c.save();
    c.beginPath();
    c.moveTo(145, 395);
    c.bezierCurveTo(145, 310, 202, 249, 272, 264);
    c.lineTo(309, 283);
    c.lineTo(262, 376);
    c.lineTo(262, 427);
    c.lineTo(304, 500);
    c.bezierCurveTo(233, 596, 144, 513, 145, 395);
    c.clip();
    c.fillStyle = '#1b1919';
    c.fillRect(135, 250, 190, 310);
    c.save();
    c.translate(231, 400);
    c.scale(.65, 1);
    const angle = .13 + s.frame * .038 + s.travel + s.load * .9;
    c.rotate(angle);
    const blade = metal(c, -110, 110, true);
    for (let i = 0; i < 4; i++) {
      c.rotate(PI / 2);
      c.fillStyle = blade;
      c.beginPath();
      c.moveTo(2, -13);
      c.bezierCurveTo(-40, -48, -3, -120, 34, -116);
      c.bezierCurveTo(92, -110, 80, -57, 14, -20);
      c.closePath();
      c.fill();
    }
    c.restore();
    for (const [x, y] of [[145, 396], [208, 267], [214, 541]]) {
      line(c, 231, 400, x, y, 16, iron);
      line(c, 231, 397, x, y - 3, 5, '#666061');
    }
    c.fillStyle = metal(c, 379, 43, true);
    c.fillRect(230, 379, 38, 43);
    bearing(c, 231, 400, 23, angle, true);
    c.restore();
    s.pin?.(0,1218,421);
    s.pin?.(2,689,446);
    const drive=follow(s,2,883,710);
    s.pin?.(1,drive.x,drive.y,drive.yaw);
    dial(c, 689, 446, 39, s.dead ? 0 : .27 + s.load * .59 + s.idle * .05 + s.phase * .05, true);
    for (const [x, y, r, sign] of [[314, 615, 19, 1], [851, 650, 18, -1], [1299, 663, 16, 1]]) {
      bearing(c, x, y, r, sign * ((s.step ?? sin(s.gait)) * 1.8 + s.load * .82), true);
    }
    lamp(c, s, 978, 108, 13);
    if (s.dead) {
      c.fillStyle = '#292626';
      c.fillRect(934, 160, 42, 27);
      c.fillRect(1084, 173, 36, 24);
    } else {
      glow(c, 953, 175, 75, '#fff7de', s.power * .55);
      glow(c, 1101, 184, 67, '#fff7de', s.power * .55);
    }
    mist(c, s, 676, 90, 9, '#c6e2e8');
  }

  function cinder(c, s) {
    const relief = clamp(.13 + s.purge * .77 + s.phase * .1 + s.idle * .1 - s.load * .12);
    vent(c, 381, 368, 239, 117, -.077, relief);
    dial(c, 843, 482, 29, s.dead ? 0 : clamp(.37 + s.load * .5 - s.purge * .3 + s.idle * .04 + .055 * s.phase), true);
    lamp(c, s, 1238, 240, 13);
    s.pin?.(0,1238,240);
    s.pin?.(2,496,414);
    // Three guide collars follow the chrome shafts in alternating diagonals.
    for (const [x, y, dx, dy, sign,index] of [[200,755,30,-52,-1,0],[720,762,-27,-68,1,2],[1266,750,-40,-62,-1,3]]) {
      const t = .45 + .29 * (s.step ?? sin(s.gait)) * sign + .15 * s.load;
      c.save();
      const pin=follow(s,index,x+dx*t,y+dy*t);
      if(index===2)s.pin?.(1,pin.x,pin.y,pin.yaw);
      c.translate(pin.x,pin.y);
      c.rotate(atan2(dy,dx)+pin.yaw);
      c.fillStyle = metal(c, -20, 40, true);
      c.fillRect(-6, -20, 12, 40);
      line(c, -6, -20, -6, 20, 3, iron);
      line(c, 6, -20, 6, 20, 3, iron);
      c.restore();
    }
    mist(c, s, 496, 414, 90, '#c9e8f5');
  }

  function auxiliaryGauge(c, s) {
    // The traveller rises as the twin cranks load. It stays between the stops.
    const y = 670 - 36 * s.load + 19 * s.purge + 8 * (s.step ?? sin(s.gait)) + 2 * s.idle - 4 * s.phase;
    c.save();
    c.translate(518, 668);
    c.transform(1, .07, -.069, 1, 0, 0);
    c.fillStyle = '#1d1b1b';
    c.fillRect(-34, -94, 68, 181);
    for (const dx of [-24, 24]) {
      line(c, dx, -91, dx, 85, 10, '#6d6967');
      line(c, dx - 1, -91, dx - 1, 85, 3, '#aba495');
    }
    c.translate(0, y - 668);
    c.fillStyle = iron;
    c.fillRect(-39, -40, 78, 80);
    for (let n = -36; n < 36; n += 24) {
      c.fillStyle = metal(c, n, 22);
      c.fillRect(-36, n, 72, 22);
      c.fillStyle = '#373332';
      c.fillRect(-36, n + 4, 72, 15);
      c.fillStyle = '#cf9d39';
      c.fillRect(-33, n + 4, 8, 14);
      disc(c, 26, n + 11, 4, 4, iron);
      disc(c, 25, n + 10, 2, 2, '#c6b8a5');
    }
    c.restore();
  }
  function counterweight(c, s) {
    if (!s.legs) auxiliaryGauge(c,s);
    s.pin?.(0,...gripPin(s,0,1192,241),pivots[0][2]*(s.grip||0));
    s.pin?.(1,518,668+(s.slide||0));
    s.pin?.(2,738,270);
    const step = (s.step ?? sin(s.gait));
    crank(c, 1133, 304, 29, -.62 + 2.1 * s.load - .54 * s.purge + .28 * step, ...gripPin(s,0,1084,225),49);
    crank(c, 318, 616, 28, .37 - 2.2 * s.load + .55 * s.purge - .3 * step, ...gripPin(s,3,361,791),113);
    const left=follow(s,0,443,896),right=follow(s,1,915,911);
    bearing(c,left.x,left.y,13,step*2+s.load);
    bearing(c,right.x,right.y,12,-step*2-s.load);
    lamp(c, s, 847, 202, 12);
  }

  function spanbreaker(c, s) {
    // The guide traverses the upper coils. The front rail occludes the flange.
    const spin = s.frame * .031 + s.travel + s.load * 1.15;
    c.save();
    c.beginPath();
    c.rect(343, 13, 184, 93);
    c.clip();
    c.translate(432, 117);
    c.scale(.82, 1);
    const flange = c.createRadialGradient(0, 0, 34, 0, 0, 94);
    flange.addColorStop(0, '#1c1b22');
    flange.addColorStop(.52, '#34343d');
    flange.addColorStop(.91, '#1d1d24');
    flange.addColorStop(.94, '#777779');
    flange.addColorStop(1, '#37373f');
    disc(c, 0, 0, 96, 96, flange);
    c.rotate(spin);
    for (let i = 0; i < 10; i++) {
      c.rotate(turn / 10);
      line(c, 0, -37, 0, -89, 15, '#1c1c24');
      line(c, 0, -37, 0, -89, 11, '#494a57');
      line(c, -5, -42, -5, -87, 2, '#979490');
      disc(c, 0, -80, 4, 4, '#1e1e23');
      disc(c, -1, -81, 2, 2, '#9b8b74');
    }
    disc(c, 0, 0, 42, 42, '#1d1d24');
    disc(c, 0, 0, 39, 39, metal(c, -39, 78));
    disc(c, 0, 0, 32, 32, '#3c3b42');
    c.restore();
    // A bronze marker on the turns of cable travels behind the yellow rail.
    const x = 513 + 46 * (1 + sin(spin * .4));
    c.save();
    c.beginPath();
    c.rect(491, 32, 170, 81);
    c.rect(457, 128, 112, 62);
    c.rect(584, 113, 73, 82);
    c.clip();
    const start = 38 + (x - 513) * .112;
    c.beginPath();
    c.moveTo(x, start);
    c.bezierCurveTo(x + 37, start + 24, x + 47, 150, x + 14, 201);
    c.lineWidth = 12;
    c.strokeStyle = '#6f341d';
    c.stroke();
    c.lineWidth = 8;
    c.strokeStyle = metal(c, start, 168, true);
    c.stroke();
    c.restore();
    vent(c, 253, 197, 31, 51, -.03, clamp(.18 + s.phase * .14 + s.purge * .5 + s.idle * .13));
    for (const [x, y, sign] of [[235, 423, 1], [600, 448, -1], [988, 460, 1]]) {
      const angle = sign * ((s.step ?? sin(s.gait)) * 2 + s.load * 1.47 + s.idle * .09);
      bearing(c, x, y, 26, angle);
    }
    lamp(c, s, 1363, 339, 15);
    const drive=follow(s,3,962,510);
    s.pin?.(0,1363,339);
    s.pin?.(1,drive.x,drive.y,drive.yaw);
    s.pin?.(2,350,236);
    for (const x of [1264, 1453]) {
      if (s.dead) {
        c.fillStyle = '#27282e';
        c.fillRect(x - 7, 330, 14, 30);
      } else glow(c, x, 346, 51, '#fff8dc', s.power * .55);
    }
  }

  // Joint coordinates are measured on the full source sheets. A support consists
  // of a proximal sleeve, a sliding lower link and a level sole. The first
  // polyline separates it from the hull, the second cuts around its ankle.
  // gauge gives the two edges of the sliding insert normal to the leg axis.
  function support(group, hip, ankle, split, gauge, crown, ankleEdge, base) {
    return {group, hip, ankle, split, gauge, crown, ankleEdge, base};
  }
  const suspensions = {
    vb_boss_umbra_r1: [
      support(0,[314,615],[164,854],0.57,[-17,110],
        [149,567,236,568,256,579,274,599,277,641,308,660,332,687,344,710,284,762],
        [0,806,87,847,127,858,152,836,180,839,199,856,202,856,281,855], [0,280,956]),
      support(1,[602,659],[556,816],0.56,[-37,60],
        [485,675,547,676,558,676,578,647,636,648,687,661,711,683,730,699],
        [413,805,504,818,514,819,555,811,585,820,594,820,683,815], [415,687,890]),
      support(1,[851,650],[984,899],0.58,[-119,19],
        [771,744,831,709,845,701,859,676,879,646,873,623,850,601,856,579,930,576,983,621,996,647,1096,737],
        [842,881,960,887,971,884,995,894,1026,907,1069,906,1160,890], [852,1164,1024]),
      support(0,[1299,663],[1397,839],0.57,[-68,46],
        [1187,721,1202,710,1232,709,1285,695,1319,661,1306,623,1262,611,1254,576,1420,551],
        [1228,829,1360,833,1383,827,1412,839,1436,836,1536,809], [1255,1536,939])
    ],
    vb_boss_cinder_pump: [
      support(0,[182,649],[96,855],0.49,[-86,80],
        [0,635,84,644,106,661,163,669,192,675,222,665,260,631,294,635,320,679,331,698],
        [0,802,50,835,58,849,91,835,118,855,156,847,186,854,194,851,274,821], [0,285,970]),
      support(1,[522,696],[458,832],0.51,[-63,71],
        [382,720,425,695,483,701,552,700,597,697,604,705,629,735],
        [346,811,413,825,448,834,482,841,505,811,537,810,618,809], [347,625,916]),
      support(1,[756,637],[852,895],0.54,[-83,105],
        [640,724,645,695,654,646,689,621,714,650,744,671,776,654,834,657,878,641,919,701,925,714,947,764],
        [638,837,751,854,759,857,795,881,836,895,881,908,908,879,927,868,1002,851], [633,1016,1024]),
      support(0,[1234,653],[1310,836],0.47,[-84,36],
        [1095,735,1153,702,1162,696,1214,649,1255,636,1284,692,1320,679,1340,677,1442,744],
        [1179,833,1274,830,1296,835,1338,846,1364,810,1387,809,1526,819], [1176,1525,941])
    ],
    vb_boss_counterweight: [
      support(1,[605,832],[448,944],0.57,[-12,94],
        [424,798,525,802,542,803,590,804,611,805,617,831,603,867,579,886,571,904],
        [337,921,408,935,410,935,443,931,479,938,562,925], [335,564,1024]),
      support(0,[767,841],[945,953],0.6,[-72,27],
        [758,886,764,880,792,850,798,823,805,810,808,795,949,793],
        [806,939,872,949,901,953,942,941,968,946,1063,924], [799,1066,1023])
    ],
    vb_boss_spanbreaker: [
      support(0,[235,423],[148,617],0.59,[-17,104],
        [43,379,141,371,171,333,217,315,249,355,239,384,215,405,211,455,238,478,248,512],
        [0,621,79,606,109,603,139,602,165,626,167,628,274,670], [0,278,790]),
      support(1,[695,533],[663,605],0.5,[-18,49],
        [598,557,648,534,650,533,680,519,725,546,761,563],
        [577,593,624,589,644,587,669,603,702,595,788,606], [581,788,697]),
      support(1,[600,448],[490,675],0.56,[-10,112],
        [403,573,432,522,433,520,452,436,493,404,534,360,583,355,608,383,571,417,566,472,592,493,578,556],
        [301,690,423,652,438,652,475,654,490,663,507,680,563,694], [297,634,852]),
      support(0,[988,460],[917,683],0.55,[-15,124],
        [797,585,818,519,842,432,881,420,924,364,967,362,1000,402,966,437,969,491,1001,517,994,567,991,590],
        [793,712,826,680,856,666,890,655,911,667,931,687,1084,739], [739,1085,889]),
      support(0,[1278,538],[1250,626],0.53,[-19,56],
        [1161,608,1217,530,1267,536,1318,535,1335,593],
        [1140,622,1209,627,1222,614,1255,616,1276,605,1384,623], [1140,1383,738]),
      support(1,[1524,556],[1570,657],0.52,[-62,20],
        [1418,606,1430,552,1442,551,1510,551,1582,551,1598,551,1663,622],
        [1437,652,1550,656,1566,647,1597,643,1621,641,1634,643,1765,672], [1440,1767,810])
    ]
  };
  // Maintenance clamps hinge around their individual root pins. The ballast
  // is the original hazard-striped block, constrained by two vertical guides.
  const carriage = [
    [405,558,467,553,528,554,569,563,588,583,581,622,560,651,558,692,575,722,550,727,550,756,581,780,399,777],
    [1077,111,1135,89,1183,37,1536,31,1536,280,1354,275,1298,239,1238,257,1191,286,1159,270,1121,246,1109,203,1063,185],
    [1175,415,1175,353,1205,331,1247,343,1263,352,1339,341,1380,291,1517,292,1517,453,1220,454],
    [0,687,84,665,148,661,194,679,200,776,121,905,116,916,4,919],
    [183,849,233,798,272,779,299,759,276,700,269,636,285,593,329,580,355,605,387,650,398,690,411,727,410,831,319,943,261,963,127,961,108,927]
  ];

  // Compile only the active machine's paths. Keep the two contours of each
  // seam shared by both neighbours and exclude the moving parts from the hull.
  const outlines = new Map();
  function polygon(path, points) {
    path.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) path.lineTo(points[i],points[i+1]);
    path.closePath();
  }
  function compile(id) {
    if (outlines.has(id)) return outlines.get(id);
    const hull = new Path2D();
    hull.rect(-1,-1,1800,1050);
    const pieces = points => {
      const clip = new Path2D();
      polygon(clip, points);
      return clip;
    };
    const legs = suspensions[id].map(spec=>{
      const {crown,ankleEdge:edge,base:[left,right,bottom]} = spec;
      const reversed = [];
      for(let i=edge.length-2;i>=0;i-=2) reversed.push(edge[i],edge[i+1]);
      const sole=[...edge,right,bottom,left,bottom];
      const shank=[...crown,...reversed];
      polygon(hull,[...crown,...edge.slice(-2),right,bottom,left,bottom,...edge.slice(0,2)]);
      return {sole:pieces(sole),shank:pieces(shank),top:crown.slice(2,-2),bottom:edge.slice(2,-2)};
    });
    const blocks = id==='vb_boss_counterweight' ? carriage.map(points=>{
      polygon(hull,points);
      return pieces(points);
    }) : [];
    const masks = {hull,legs,blocks};
    outlines.set(id,masks);
    return masks;
  }
  // Body translation comes from the game. A sole in contact cancels exactly
  // that displacement until its own swing. Both diagonals overlap by 6%.
  function stride(group, cycles, settle, h) {
    const stance = .56, half = (1-stance)/2;
    const f = cycles + stance/2 + group*.5, u = f-Math.floor(f);
    const first = group && Math.abs(cycles)<half;
    const swing = first ? Math.abs(cycles)/half : max(0,(u-stance)/(1-stance));
    const progress = smooth(swing);
    const dx = .16*h*(first ? Math.sign(cycles)*.5*progress-cycles : stance/2-u+progress);
    const home = smooth(clamp(2*settle-(u>=.5?0:1)));
    const lift = .032*h*sin(PI*swing)**2*(1-home)+min(15,Math.abs(dx))*4*home*(1-home);
    return {x:dx*(1-home),y:-lift,planted:lift<1e-8};
  }
  function layout(p,bounds) {
    const s = signals(p);
    const walking = !p.dead && !p.still && Number.isFinite(p.walk);
    // Standalone poses without a transition clock brace for pressure changes.
    const settle = walking ? p.settle ?? (s.load || s.purge ? 1 : 0) : 1;
    const cycle = s.gait/turn;
    const weight = walking ? (1-settle)*sin(s.gait)**2 : 0;
    const h = bounds.h;
    // The short jack under the carriage has a third of the spring travel.
    const springs = p.id === 'vb_boss_counterweight' ? .32 : p.id === 'vb_boss_spanbreaker' ? .64 : 1;
    const sink = p.still || p.dead ? 0 : h*springs*(.021*s.load + .006*s.purge +
      .007*weight + .002*(1-cos(.048*s.frame)) + .009*(p.kick || 0));
    const pads=[stride(0,cycle,settle,h),stride(1,cycle,settle,h)];
    const legs = suspensions[p.id].map(spec=>{
      const [x,y]=spec.hip, [a,b]=spec.ankle;
      const length=hypot(a-x,b-y), angle=atan2(b-y,a-x);
      // The short rear jacks have less clearance under the chassis.
      const stridePad=pads[spec.group];
      const pad={...stridePad,y:max(-.17*length,stridePad.y)};
      const dx=a+pad.x-x, dy=b+pad.y-y-sink;
      const yaw=atan2(dy,dx)-angle;
      return {x,y:y+sink,a:a+pad.x,b:b+pad.y,pad,angle,yaw,
        extension:hypot(dx,dy)-length,cut:length*spec.split,gauge:spec.gauge};
    });
    s.sink=sink;
    s.legs=legs;
    s.step=(1-settle)*sin(s.gait);
    s.slide=-33*s.load + 10*s.purge + 5*sin(s.gait)*(1-settle) + 2*s.idle;
    s.grip=s.load-.13*s.purge+.044*s.idle;
    return s;
  }

  // Map a detail on a sliding link to the moving image, in hull coordinates.
  function follow(s,index,x,y) {
    const link=s.legs?.[index];
    if(!link)return {x,y,yaw:0};
    const {angle,yaw,cut,extension}=link;
    const dx=x-link.x,dy=y-link.y+s.sink;
    const shift=dx*cos(angle)+dy*sin(angle)>cut ? extension : 0;
    return {x:link.x+dx*cos(yaw)-dy*sin(yaw)+shift*cos(angle+yaw),
      y:link.y-s.sink+dx*sin(yaw)+dy*cos(yaw)+shift*sin(angle+yaw),yaw};
  }
  function clipped(c,image,bounds,path) {
    c.save();
    c.clip(path,'evenodd');
    const {x,y,w,h}=bounds;
    c.drawImage(image,x,y,w,h,x,y,w,h);
    c.restore();
  }

  // Back the mating surfaces with dark steel. The narrow ring follows both
  // edge contours at the actual joint, never a copy of the source image.
  function seal(c, edge, x, y, angle, dx=0, dy=0) {
    const a=cos(angle), b=sin(angle);
    c.beginPath();
    c.moveTo(edge[0]+dx,edge[1]+dy);
    for(let i=2;i<edge.length;i+=2)c.lineTo(edge[i]+dx,edge[i+1]+dy);
    for(let i=edge.length-2;i>=0;i-=2){
      const u=edge[i]-x, v=edge[i+1]-y;
      c.lineTo(x+a*u-b*v+dx,y+b*u+a*v+dy);
    }
    c.closePath();
    c.fillStyle='#252327';
    c.fill();
    c.lineJoin='round';
    c.lineWidth=2;
    c.strokeStyle=iron;
    c.stroke();
  }
  const pivots=[
    [1133,304,.117,[1240,256,1238,257,1191,286,1159,270,1121,246,1109,203,1078,191]],
    [1229,371,-.16,[1175,405,1175,353,1205,331,1247,343,1263,352,1325,343]],
    [190,665,-.082,[84,665,148,661,194,679,195,697]],
    [318,616,.074,[255,787,272,779,299,759,276,700,269,636,285,593,329,580,346,596]]
  ];
  function gripPin(s,index,x,y) {
    const [a,b,travel]=pivots[index];
    const angle=(s.grip || 0)*travel;
    return [a+(x-a)*cos(angle)-(y-b)*sin(angle),b+(x-a)*sin(angle)+(y-b)*cos(angle)];
  }

  function suspension(c,image,bounds,masks,leg,sink) {
    const {x,y,angle,yaw,cut,extension,gauge,pad}=leg;
    c.save();
    c.translate(x,y);
    c.rotate(angle+yaw);
    // Chrome is visible only in extension. During compression the lower
    // tube disappears into its sleeve, keeping the support plate level.
    if(extension>0){
      const [edge,end]=gauge, width=end-edge;
      c.fillStyle=iron;
      c.fillRect(cut-2,edge,extension+4,width);
      // Keep the extension in the shadow of the fixed sleeve.
      c.fillStyle=metal(c,edge,width);
      c.fillRect(cut-1,edge+width*.10,extension+2,width*.8);
      c.fillStyle='#25232988';
      c.fillRect(cut-1,edge+width*.10,extension+2,width*.8);
      c.fillStyle='#19191ccc';
      c.fillRect(cut-1,edge+width*.55,extension+2,width*.09);
    }
    for (const lower of [false,true]) {
      c.save();
      c.beginPath();
      c.rect(lower ? cut+max(0,extension)-1 : cut-1024, -512,1024,1024);
      c.clip();
      if(lower)c.translate(extension,0);
      c.rotate(-angle);
      c.translate(-x,sink-y);
      clipped(c,image,bounds,masks.shank);
      c.restore();
    }
    c.restore();
    c.save();
    c.translate(pad.x,pad.y);
    clipped(c,image,bounds,masks.sole);
    c.restore();
  }

  function carriageParts(c,image,bounds,masks,s) {
    // Both pairs of jaws and the carriage were excluded from the fixed hull.
    for(const x of [492,541]){
      line(c,x,564,x,718,14,iron);
      line(c,x,564,x,718,7,'#6f685c');
      line(c,x-1,564,x-1,718,2,'#b3a68f');
    }
    c.save();
    c.translate(0,s.slide);
    clipped(c,image,bounds,masks[0]);
    c.restore();
    pivots.forEach(([x,y,a],i)=>{
      c.save();
      c.translate(x,y);
      c.rotate(a*s.grip);
      c.translate(-x,-y);
      clipped(c,image,bounds,masks[i+1]);
      c.restore();
    });
  }

  function articulated(c,image,bounds,p,render,s) {
    const masks=compile(p.id);
    c.save();
    c.scale(p.width/bounds.w,p.height/bounds.h);
    c.translate(-bounds.x,-bounds.y);
    const specs=suspensions[p.id];
    s.legs.forEach(({yaw,pad},i)=>{
      const {hip,ankle}=specs[i];
      seal(c,masks.legs[i].top,...hip,yaw,0,s.sink);
      seal(c,masks.legs[i].bottom,...ankle,yaw,pad.x,pad.y);
    });
    c.save();
    c.translate(0,s.sink);
    if(masks.blocks.length) {
      for(const [x,y,a,seam] of pivots)seal(c,seam,x,y,a*s.grip);
      // Fixed side of the traveller, behind its moving guide shoes.
      c.fillStyle=iron;
      c.fillRect(535,550,32,187);
    }
    clipped(c,image,bounds,masks.hull);
    if(masks.blocks.length)carriageParts(c,image,bounds,masks.blocks,s);
    c.restore();
    s.legs.forEach((leg,i)=>suspension(c,image,bounds,masks.legs[i],leg,s.sink));
    c.translate(0,s.sink);
    s.pin=p.pin;
    render(c,s);
    c.restore();
  }

  // Common detachable access covers for the two groups of carriers. Each
  // profile uses the original face outline, a surviving hinge and a landing
  // position in sheet coordinates. Only geometry is cached, never actor state.
  const covers = new WeakMap();
  function extent(points, cx, cy, angle) {
    const a=cos(angle), b=sin(angle);
    let bottom=-Infinity;
    for(let i=0;i<points.length;i+=2)
      bottom=max(bottom,(points[i]-cx)*b+(points[i+1]-cy)*a);
    return bottom;
  }
  function cover(spec) {
    if(covers.has(spec))return covers.get(spec);
    const [xy,px,py,goal]=spec;
    const xs=xy.filter((_,i)=>!(i%2)),ys=xy.filter((_,i)=>i%2);
    const x=min(...xs),y=min(...ys),w=max(...xs)-x,h=max(...ys)-y;
    const cx=x+w/2,cy=y+h/2,sign=cx>px?1:-1;
    // Find a supporting edge under the centre after a half turn. The
    // horizontal projection of that edge must span both sides of the centre.
    let rest=sign*PI,best=0;
    for(let i=0;i<xs.length;i++)for(let j=i+1;j<xs.length;j++){
      const dx=xs[j]-xs[i],dy=ys[j]-ys[i];
      if(!dx)continue;
      const angle=sign*PI-Math.atan(dy/dx);
      const project=k=>(xs[k]-cx)*cos(angle)-(ys[k]-cy)*sin(angle);
      const bottom=(xs[i]-cx)*sin(angle)+(ys[i]-cy)*cos(angle);
      if(project(i)*project(j)>0||bottom<extent(xy,cx,cy,angle)-.01)continue;
      const weight=hypot(dx,dy)/(1+Math.abs(dy/dx));
      if(weight>best){best=weight;rest=angle;}
    }
    const path=new Path2D();
    polygon(path,xy);
    const fixed={path,xy,x,y,w,h,px,py,cx,cy,sign,goal,rest};
    covers.set(spec,fixed);
    return fixed;
  }
  function damagePlates(specs,p,b,spring) {
    if(!specs || !(p.damage>.08) || typeof Path2D!=='function')return null;
    const damage=clamp(p.damage), down=p.dead || p.collapse>0;
    const collapse=down ? (p.still?1:clamp(p.collapse??1)) : 0;
    const body=root.VeilbreakSpace?.shape?.(p.actor);
    const lift=(body?.lift||0)+max(0,568-(p.actor?.y??568));
    const floor=b.y+b.h+lift*b.h/(body?.h||p.height);
    const hit=p.still || down ? 0 : clamp(p.kick??Number(!!p.hit));
    const output=[];
    specs.forEach((spec,i)=>{
      const start=i ? .39 : .08;
      if(damage<=start)return;
      const v=cover(spec);
      const {cx,cy,px,py,w,h,xy,goal,sign,rest}=v;
      const wear=smooth(clamp((damage-start)/(i ? .55 : .66)));
      const release=i ? .29 : .12;
      const springBack=hit*cos(12*(1-hit)+i*.4);
      const shake=p.still || down ? 0 : .021*sin((p.frame||0)*.21+i*2);
      const opening=sign*wear*(min(.29,56/w)+.118*springBack+shake+.12*clamp(collapse/release));
      const originX=px+(cx-px)*cos(opening)-(cy-py)*sin(opening);
      const originY=py+spring+(cx-px)*sin(opening)+(cy-py)*cos(opening);
      const t=clamp((collapse-release)/(1-release));
      // Match the simulation steps so contact precedes the small rebound.
      const landing=(i ? 23 : 22)/27;
      const flight=clamp((collapse-release)/(landing-release));
      const bounce=clamp((collapse-landing)/(1-landing));
      const spin=flight*(1+min(.42,w/b.h)*(1-flight));
      const angle=opening+(rest-opening)*spin;
      const left=originX+(goal-originX)*flight;
      const contact=floor-3-extent(xy,cx,cy,angle);
      const restY=floor-3-extent(xy,cx,cy,rest);
      const top=min(contact,originY+(restY-originY)*flight**2
        -min(h*.72,70)*flight*(1-flight)-min(.065*b.h,.16*(restY-originY))*bounce*(1-bounce));
      output.push({v,wear,spring,opening,angle,left,top,floor,t,index:i});
    });
    return output.length?output:null;
  }

  // Cut the moving panels out before the original shell is sampled.
  function cutCovers(c,b,p,parts) {
    c.save();
    c.save();
    c.scale(p.width/b.w,p.height/b.h);
    c.translate(-b.x,-b.y+parts[0].spring);
    c.beginPath();
    c.rect(-b.w,-b.h,b.w*3,b.h*3);
    for(const {v} of parts)polygon(c,v.xy);
    c.restore();
    c.clip('evenodd');
  }

  function fastener(c,x,y,loose) {
    disc(c,x,y,9,9,iron);
    disc(c,x,y,7,7,loose?'#584435':'#9a896d');
    disc(c,x,y,4.7,4.7,loose?'#130f10':'#45413d');
    if(!loose)line(c,x-3,y-2,x+3,y+2,2.1,'#e1cca0');
  }
  function socket(c,{v,spring,wear,index},id,dim) {
    const {path,x,y,w,h,px,py}=v;
    c.save();
    c.translate(0,spring);
    c.fillStyle='#19191c';
    c.fill(path);
    c.strokeStyle='#19191c';
    c.lineWidth=3;
    c.stroke(path);
    c.clip(path);
    // Recessed rails and ribbed insulation stay with the chassis.
    const inset=c.createLinearGradient(x,y,x+w*.25,y+h);
    inset.addColorStop(0,'#0e0e10');
    inset.addColorStop(.58,'#49474b');
    inset.addColorStop(1,'#181719');
    c.fillStyle=inset;
    c.fillRect(x,y,w,h);
    const vertical=index===1;
    c.save();
    c.translate(x,y);
    if(vertical){c.translate(w,0);c.rotate(PI/2);}
    const depth=vertical?w:h,span=vertical?h:w;
    for(let q=6;q<depth;q+=19){
      line(c,0,q,span,q,11,'#18171a');
      line(c,0,q+6,span,q+6,1.8,'#666361');
    }
    for(const offset of [.24,.76]){
      const a=span*offset;
      line(c,a,0,a,depth,11,iron);
      line(c,a+1,0,a+1,depth,5,offset<.5?'#775235':'#5d5755');
      line(c,a-2,0,a-2,depth,2,'#ac9476');
    }
    c.restore();
    // Different assemblies sit behind the original covers. The large
    // porthole has a sealed inner ring, while the lift guard covers a pin.
    if(id==='vb_boss_umbra_r1' && !index){
      const radius=.49*w;
      disc(c,v.cx,v.cy,radius,radius*1.16,iron);
      for(let j=0;j<4;j++){
        const d=radius*(.91-j*.148);
        c.beginPath();
        c.ellipse(v.cx,v.cy,d,d*1.14,0,0,turn);
        c.strokeStyle=j?'#444043':brass;
        c.lineWidth=j?4:6;
        c.stroke();
      }
      bearing(c,v.cx,v.cy,radius*.24,-.3,true);
    }else if(id==='vb_boss_counterweight'||(id==='vb_boss_spanbreaker' && index)){
      const radius=min(w,h)*.34;
      bearing(c,v.cx,v.cy,radius,index?1.1:-.42);
    }else if((id==='vb_boss_cinder_pump' && !index) || (id==='vb_boss_rime_cask' && index)){
      for(const row of [.35,.66]){
        const mid=y+row*h;
        c.fillStyle=metal(c,mid-11,22,row>.5);
        c.fillRect(x,mid-11,w,22);
        for(const offset of [.21,.78]){
          c.fillStyle=iron;
          c.fillRect(x+w*offset-7,mid-14,14,28);
          c.fillStyle=metal(c,mid-13,26);
          c.fillRect(x+w*offset-5,mid-13,10,26);
        }
      }
    }else if(id==='vb_boss_rail_warden' && !index){
      for(let i=0;i<5;i++){
        const left=x+15+i*w*.19;
        c.fillStyle=iron;
        c.fillRect(left,y+12,65,68);
        c.fillStyle=metal(c,y+25,31,true);
        c.fillRect(left+7,y+25,51,31);
        for(const dx of [11,53])fastener(c,left+dx,y+62,false);
      }
    }
    c.lineWidth=14;
    c.strokeStyle='#09090cd4';
    c.stroke(path);
    c.lineWidth=4;
    c.strokeStyle='#87785f';
    c.stroke(path);
    if(wear>.35)fastener(c,px,py,true);
    if(dim){c.fillStyle='#0b0c1180';c.fillRect(x,y,w,h);}
    c.restore();
  }

  function paintCovers(c,image,b,p,parts) {
    c.restore();
    c.save();
    c.scale(p.width/b.w,p.height/b.h);
    c.translate(-b.x,-b.y);
    // The parent applies a desaturation filter to the disabled hull. Keep
    // detached covers readable and avoid a filter pass for every small rib.
    const dim=p.dead && c.filter && c.filter!=='none';
    if(dim)c.filter='none';
    for(const part of parts)socket(c,part,p.id,dim);
    // The chosen face is sampled once, in its own rigid local frame.
    for(const {v,left,top,angle,wear,t,floor} of parts){
      const {path,x,y,w,h,px,py,cx,cy,sign}=v;
      c.save();
      if(t>.54){
        c.globalAlpha*=clamp((t-.54)*3);
        disc(c,left,floor-3,w*.52,3,'#0d0a0ad4');
        c.restore();
        c.save();
      }
      c.translate(left,top);
      c.rotate(angle);
      c.translate(-cx,-cy);
      c.lineJoin='round';
      c.lineWidth=5*wear+.1;
      c.strokeStyle='#17171b';
      c.stroke(path);
      c.clip(path);
      c.drawImage(image,x,y,w,h,x,y,w,h);
      if(dim){c.fillStyle='#11101645';c.fillRect(x,y,w,h);}
      c.globalAlpha*=wear;
      c.strokeStyle='#d3b792';
      c.lineWidth=3.1;
      c.stroke(path);
      // A damaged fastener scars the free edge and exposes its empty seat.
      const ax=cx+sign*w*.29,ay=cy+h*.21;
      const dx=sign*min(31,w*.21),dy=min(27,h*.29);
      for(const [offset,colour,size] of [[2,'#c7af8c',2.4],[0,'#191718',4.1]]){
        line(c,ax+dx,ay+dy+offset,ax-dx*.29,ay-dy*.31+offset,size,colour);
        line(c,ax-dx*.29,ay-dy*.31+offset,ax-dx*.15,ay-dy*.58+offset,size,colour);
        line(c,ax-dx*.15,ay-dy*.58+offset,ax-dx*1.1,ay-dy+offset,size*.7,colour);
      }
      fastener(c,ax,ay,true);
      fastener(c,px,py,t>0);
      c.restore();
    }
    c.restore();
  }
  // Transit vehicles load after the industrial module in the battle frame.
  root.VeilbreakCasing=Object.freeze({damagePlates,cutCovers,paintCovers});

  const guards={
    vb_boss_umbra_r1:[
      [[1135,419,1140,383,1155,351,1178,330,1209,316,1244,315,1270,329,1289,354,1301,385,1305,418,1301,449,1289,482,1268,504,1240,520,1209,519,1177,506,1154,484,1140,455],1158,362,1239],
      [[706,180,741,131,844,121,870,165,863,201,843,205,817,187,775,190,736,200,712,205],828,148,392]
    ],
    vb_boss_cinder_pump:[
      [[759,451,760,350,806,346,871,342,902,382,974,379,976,460,880,464,840,448],767,360,1094],
      [[208,488,210,397,236,364,317,356,328,371,367,358,360,504,303,511,234,505],348,383,337]
    ],
    vb_boss_counterweight:[
      [[706,223,725,217,777,240,777,284,728,311,711,299,710,267,722,258,706,245],771,246,1160],
      [[401,398,448,353,508,372,515,432,467,501,461,434,417,418],455,367,294]
    ],
    vb_boss_spanbreaker:[
      [[834,279,881,220,1048,233,1087,255,1054,299,990,294,1018,271,978,265,964,292],882,228,1292],
      [[305,224,324,198,431,191,420,223,420,271,306,277],412,225,285]
    ]
  };
  const mechanisms = {
    vb_boss_umbra_r1: umbra,
    vb_boss_cinder_pump: cinder,
    vb_boss_counterweight: counterweight,
    vb_boss_spanbreaker: spanbreaker
  };
  function draw(ctx, image, bounds, pose) {
    const { x, y, w, h } = bounds;
    const render = mechanisms[pose.id];
    // Browsers without path masks retain the original one-image renderer.
    const animate=render && typeof Path2D==='function' && !pose.still && !pose.dead;
    const state=animate ? layout(pose,bounds) : null;
    const parts=damagePlates(guards[pose.id],pose,bounds,state?.sink || 0);
    if(parts)cutCovers(ctx,bounds,pose,parts);
    if(animate){
      articulated(ctx,image,bounds,pose,render,state);
    }else{
      ctx.drawImage(image, x, y, w, h, 0, 0, pose.width, pose.height);
      if(render){
        ctx.save();
        ctx.scale(pose.width / w, pose.height / h);
        ctx.translate(-x, -y);
        render(ctx, {...signals(pose),pin:pose.pin});
        ctx.restore();
      }
    }
    if(parts)paintCovers(ctx,image,bounds,pose,parts);
  }

  root.VeilbreakIndustrial = Object.freeze({ draw, layout });
})(globalThis);
