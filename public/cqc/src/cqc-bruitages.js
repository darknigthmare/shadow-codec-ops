/* CQC • Local, procedural combat effects. The mixer never owns a combat clock. */
(function mixer(root, audition) {
  'use strict';
  const PROFILE = 'cqc-v044-profile', MUTE = 'cqc.combat.sfx.v1';
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  function volume() {
    let settings;
    try { settings = JSON.parse(root.localStorage.getItem(PROFILE))?.settings; } catch { /* optional storage */ }
    const percent = n => Number.isFinite(+n) ? clamp(+n, 0, 100) : 80;
    return percent(settings?.masterVolume) * percent(settings?.sfxVolume) / 10000;
  }

  // Partial or filtered air. Frequencies sweep in Hz. Length, offset and rise are in ms.
  const tone = (from, to, ms, gain, offset = 0, rise = 1.5, grit = 0) =>
    ({from, to, ms, gain, offset, rise, grit});
  const air = (...args) => ({...tone(...args), air:true});
  // Sliding band-pass noise gives an edge its own whistle. A small
  // modulation models the teeth on a moving chain, inside this one source.
  const wake = (from, to, ms, gain, offset, rise, width, teeth = 0) =>
    ({from, to, ms, gain, offset, rise, width, teeth});
  const sounds = {
    // Low-level costume and movement sounds. One gesture gets one accent.
    cloth: [air(570,3490,139,.304,0,45), air(3990,730,108,.239,42,18), air(1140,2140,73,.169,86,24)],
    strap: [air(690,3690,138,.261,0,28), air(4880,1280,52,.29,39), tone(427,278,54,.075,40,1.3,1.24), air(2840,660,89,.183,64,5)],
    buckle: [air(4770,1490,52,.253), tone(950,511,60,.089,1,1,1.69), air(2490,650,94,.249,27), tone(411,293,93,.086,31,2,1.07)],
    servo: [air(570,3100,162,.271,0,41), tone(143,425,126,.079,2,31,2.1), tone(436,219,94,.072,103,7,1.73), air(4770,920,69,.265,119)],
    paw: [air(2550,760,51,.236), tone(215,97,77,.105), air(3570,612,50,.162,27), tone(156,91,68,.076,29)],
    skid: [air(545,3370,128,.306,0,31), air(5510,460,118,.318,74), tone(219,92,114,.117,63,3,1.16)],
    spring: [air(3200,540,62,.32), tone(277,117,84,.136,0,1.3,1.31), air(470,3870,137,.32,13,16), tone(122,328,113,.101,13,10,.97)],
    spray: [tone(81,172,78,.165), air(720,5730,130,.431,0,11), air(3640,980,93,.241,29), air(1630,4280,62,.169,81,18)],
    soak: [tone(140,46,204,.302), air(970,3470,126,.517,0,7), air(4410,650,166,.424,34), air(6350,930,77,.256,112), air(4310,2380,63,.18,147)],
    fall: [air(1890,290,111,.444), tone(149,49,236,.278,0,2,.41), air(3090,570,121,.34,31,12), tone(88,53,153,.092,66), air(2700,610,119,.168,103,19)],
    // Portrait release, change of outfit, round panel and final stamp.
    slip: [air(3120,580,105,.267,0,8), air(1830,570,70,.155,25,11)],
    fit: [air(670,4780,128,.208,0,39), air(5170,1300,44,.295,73), tone(863,419,68,.071,75,1,1.86)],
    slide: [air(460,4710,181,.322,0,63), air(4360,820,103,.349,98), tone(286,109,119,.151,101,2,1.05), air(6750,2450,48,.211,137)],
    stamp: [air(4210,830,67,.365), tone(233,104,121,.173,2,1,.95), air(1770,434,133,.25,22), air(4570,780,61,.19,63)],
    // A clock running out and a tied round have no knockout impact.
    timeout: [air(3380,1110,92,.351), tone(533,97,361,.187,6,9,1.6), air(2810,360,281,.376,31,17), tone(166,71,172,.138,166,1.7,.76), air(4330,810,75,.311,168)],
    tie: [air(4120,820,120,.363), tone(361,128,168,.146,4,2,1.17), air(5410,1330,85,.272,114), tone(348,111,200,.133,116,2,1.25), air(3140,410,228,.234,151,15)],
    // Turbine winding up, gas valve opening, and metal links tearing loose.
    turbine: [air(590,2180,369,.265,0,114), tone(107,291,312,.126,0,96,1.67), tone(462,981,306,.069,32,110,.48), air(3140,620,245,.297,135,53)],
    vent: [air(5470,960,79,.385), tone(559,182,112,.132,0,2,1.94), air(890,5290,412,.421,9,92), air(4250,395,406,.364,134,85)],
    rupture: [air(6250,415,119,.69), tone(153,51,295,.366,0,1.3,1.1), tone(569,148,227,.173,14,7,2.38), air(2580,380,251,.493,57,3), tone(1170,792,139,.147,112,1,1.82), air(4410,1510,98,.37,174), tone(870,491,96,.115,212,1,1.55)],
    // Pressure release, fracture, escalating launch alarm and an arming pin.
    // Short cues for the moving hardware. The
    // opening breath rises, the return stroke ends in a mechanical catch.
    unseal: [air(4560,720,47,.34), tone(425,269,59,.12,0,1.3,1.9), air(560,4940,214,.46,13,35), tone(132,507,156,.114,26,34,2.7), air(3180,990,79,.31,121,4)],
    seal: [air(4610,530,151,.37,0,26), tone(744,171,127,.09,7,28,2.3), air(5750,1250,58,.51,72), tone(312,94,133,.25,72,1.1,1.55), tone(1077,881,89,.094,77,1.4,.74)],
    hoist: [air(270,1270,278,.48,0,31), tone(65,176,262,.21,4,43,2.75), air(2770,708,58,.34,24), air(610,4160,230,.37,34,59), tone(365,870,145,.071,112,21,3.8)],
    squelch: [air(7700,1640,77,.36,0,7), tone(1830,372,89,.069,5,3,4.7), air(1410,520,97,.31,49), air(6020,2020,28,.26,83)],
    grit: [air(3740,240,93,.59), tone(150,47,133,.2,0,1,1.8), air(2440,740,87,.43,11), air(5250,1660,46,.41,34), air(3670,710,74,.32,69)],
    piston: [air(560,4270,123,.37,0,9), tone(224,51,149,.235,0,2,1.58), air(5160,960,127,.51,72), tone(660,311,79,.115,101,2,1.63)],
    fracture: [air(6340,1400,77,.61), tone(2560,1820,144,.127,3,1,.6), air(3740,8120,109,.28,47), tone(3872,2260,161,.068,67), tone(1400,730,108,.127,95,2,1.86)],
    siren: [tone(188,584,223,.169,0,16,.47), air(1140,2780,237,.25,0,12), tone(359,986,176,.142,191,9,.61), air(3710,850,113,.29,267)],
    pin: [air(4820,1730,29,.42), tone(1430,1050,61,.111,0,1.2,1.32), air(7350,3400,37,.28,55), tone(880,245,68,.143,54,1.8,1.74)],
    // Short, quiet wind-ups. Each lock decays before the next live muzzle tick.
    sight: [air(910,3210,174,.27,0,42), air(3340,710,87,.21,39,9), tone(409,272,81,.079,46,3,.6)],
    sear: [air(6670,2040,32,.39), tone(2010,1240,47,.11), air(4180,530,61,.38,23), tone(866,460,69,.13,24,1,1.2)],
    winding: [air(410,3320,193,.22,0,69), tone(88,477,202,.13,0,85,1.35), tone(225,980,156,.062,37,45,.8)],
    coil: [tone(320,1250,91,.144,0,35,1.17), air(3600,7900,71,.29,5,24), air(6700,1470,51,.34,50), tone(1830,620,49,.09,51,2,2.1)],
    lock: [air(3860,750,39,.32), tone(1640,1270,56,.115,0,1.4,.74), tone(810,650,46,.118,36,1.2,.3), air(5380,3210,35,.23,36)],
    draw: [air(1230,7160,102,.27,0,25), tone(2210,1590,131,.067,21,5), tone(3760,3220,86,.034,24,4)],
    steel: [air(5140,2200,39,.43), tone(3110,2850,95,.107), tone(1080,970,92,.137,2,1.4,.33)],
    // A turn is audible at the far end of the throw.
    arc: [air(1040,4580,130,.39,0,43), tone(411,1070,112,.079,4,36,.94), air(3900,670,77,.36,83,4), air(2980,890,69,.24,137,6)],
    rebound: [air(4430,1770,35,.43), tone(410,224,69,.166), tone(1310,1095,108,.099,3), air(5340,2080,31,.27,33)],
    splash: [air(480,3390,96,.44,0,8), tone(244,103,105,.123), air(6050,930,74,.29,27), air(5040,2390,45,.23,81)],
    intercept: [air(6730,1430,53,.71), tone(2010,1150,96,.156,0,1,1.74), tone(311,152,125,.221,8), air(5310,870,94,.47,33), air(5860,2660,45,.29,88)],
    redirect: [air(7710,1840,53,.69), tone(1510,1370,165,.194), tone(2873,2620,137,.13,2), tone(764,367,211,.185,31,2,1.2), air(1330,7040,114,.49,34,19), air(6300,1310,105,.38,105)],
    screen: [air(1930,7260,47,.51,0,9), tone(837,570,145,.154,0,2,2.1), tone(378,113,179,.224,6,2,.61), air(6910,761,135,.42,17)],
    jam: [air(7100,1420,49,.4), tone(1030,210,90,.116,0,2,4.7), air(4340,800,86,.36,41), tone(431,124,91,.1,49,1,2.5)],
    disperse: [air(4610,1700,148,.32,0,6), air(1270,7100,189,.25,17,37), air(2950,650,162,.23,62,11)],
    // The energy of a hit belongs to one surface-specific transient.
    spall: [air(7810,2050,47,.84), tone(331,152,126,.356,0,1,1.6), tone(2360,2170,107,.124,1), tone(938,865,184,.137,2), air(4710,840,111,.47,9), air(6090,2540,45,.32,64)],
    clash: [air(7030,2700,65,.66), tone(1060,878,249,.168), tone(2460,2060,193,.15,3), air(4320,640,164,.57,8), tone(290,136,135,.25,9,1,1.2)],
    vest: [air(5500,890,52,.73), tone(220,82,121,.36,0,1,.65), air(1600,320,124,.57,4), tone(435,277,78,.091,6), air(2870,660,74,.42,31)],
    puncture: [air(7020,1340,37,.62), tone(357,115,74,.227,0,1,1.54), air(2670,460,99,.48,5), tone(134,67,108,.134,12)],
    frost: [air(6790,3560,46,.54), tone(2450,1890,116,.111,0,1,.4), tone(4080,3230,86,.061,12), air(5630,550,197,.45,13), tone(297,98,93,.19,21), air(7290,2760,43,.23,67)],
    step: [air(2550,300,42,.35), tone(167,72,81,.16), air(1320,610,56,.3,25,5)],
    wet: [air(1430,200,74,.32), tone(129,69,105,.15), air(980,6700,72,.25,7,23), air(3650,1250,66,.22,46), air(5200,3100,27,.14,93)],
    // Short bearing and shoe contacts stay clear of long landing impacts.
    bearing: [air(4250,1980,46,.191), tone(1060,670,52,.068,1,1,1.71), air(1700,530,43,.13,14)],
    shoe: [air(3680,480,42,.252), tone(155,76,76,.152), tone(845,530,57,.079,4,1,1.65), air(2060,300,46,.18,21)],
    drain: [air(3260,1480,51,.231), tone(154,75,77,.151), air(1810,5670,57,.249,4,8), air(3290,840,46,.201,28)],
    tread: [air(3830,740,52,.37), tone(132,75,118,.2), tone(452,401,142,.104,3), tone(1170,1030,92,.065,14), air(2670,280,73,.28,52)],
    jump: [tone(81,189,86,.18), air(400,4580,134,.43,0,13), air(1670,590,83,.26,35,11)],
    land: [tone(136,47,197,.31), air(2220,250,138,.62), air(3600,340,65,.4,27), tone(172,65,123,.14,31)],
    dash: [air(320,5300,136,.53,0,28), air(3190,190,154,.61,33,16), tone(172,70,94,.12,37)],
    // Passing edges, with no strike at the end of the envelope. Two
    // crossed blades share one buffer, including the second short wake.
    foil: [air(1020,6710,74,.38,0,22), wake(4210,810,121,.24,16,16,820), wake(2740,2020,138,.135,34,11,109)],
    twin: [air(990,6610,76,.32,0,23), wake(3710,610,100,.27,20,12,770), wake(2460,1810,117,.094,22,14,144),
      air(750,5520,81,.34,70,21), wake(2970,510,109,.26,83,9,630), wake(1750,1280,119,.095,91,5,131)],
    shears: [air(267,3120,102,.345,0,27), wake(1170,146,153,.254,19,21,258), tone(397,116,132,.184,22,13,1.52),
      air(501,4750,117,.361,66,34), wake(1540,170,164,.235,84,20,359), tone(605,118,156,.164,84,16,2.4)],
    prongs: [air(2210,7210,59,.337,0,17), wake(5370,2160,109,.242,8,11,721), wake(4100,2480,98,.091,14,9,142),
      air(1640,6900,71,.334,61,23), wake(4540,1560,117,.241,78,11,669), wake(3770,2470,105,.116,88,9,193)],
    shaft: [air(391,2190,119,.389,0,33), wake(486,1910,133,.25,0,43,188), tone(182,93,110,.13,31,21,.31),
      wake(2100,301,174,.223,53,27,321), wake(3580,1760,131,.152,89,13,256)],
    // Powered edges, short knives, grips and talons.
    hf: [air(740,8520,91,.38,0,26), wake(810,4270,89,.205,0,33,136), tone(1620,4210,86,.092,0,29,.59),
      wake(4910,1050,122,.199,34,11,490), wake(3230,1730,132,.147,41,10,132), wake(4920,3880,105,.102,63,12,210)],
    hfArc: [air(740,7160,121,.35,0,36), wake(477,3540,117,.224,0,39,204), tone(577,2520,115,.14,0,39,.63),
      wake(4230,882,159,.175,42,18,560), wake(2520,572,172,.188,53,19,183), tone(1910,510,161,.075,56,20,.78), wake(4210,3280,142,.118,78,18,249)],
    crimson: [air(630,3820,81,.369,0,18), wake(298,1590,82,.25,0,24,223), tone(245,1250,92,.143,0,24,1.8),
      wake(1790,208,122,.225,26,9,233), wake(4210,1490,97,.14,31,9,726)],
    cleaver: [air(370,3190,132,.42,0,42), wake(156,835,147,.236,1,39,142), tone(110,697,139,.158,3,33,1.17),
      wake(996,112,178,.26,47,19,178), wake(3510,647,151,.14,58,14,760), tone(519,102,171,.14,50,17,1.9)],
    point: [air(2660,7850,47,.45,0,12), wake(6710,2390,78,.258,10,8,1210), wake(4570,3480,86,.147,13,9,212)],
    slice: [air(1930,7150,66,.35,0,20), wake(6310,1840,149,.235,24,14,1140), wake(3960,2870,131,.152,48,13,213)],
    stock: [air(320,1490,104,.472,0,29), wake(1180,184,136,.231,24,10,438), tone(204,88,102,.15,28,12,1.19),
      air(4280,910,64,.405,79,4), tone(832,415,56,.15,80,3,2.38), air(2810,970,43,.27,101,4)],
    claws: [wake(2860,1020,98,.24,0,12,540), air(6710,1710,65,.32,0,13), wake(2310,960,90,.23,39,9,430),
      air(5790,1420,64,.32,41,8), wake(2070,743,102,.231,75,9,383), air(5310,713,76,.31,77,10)],
    // Mechanical teeth pass the air intake as the arm accelerates.
    chain: [air(970,3710,145,.23,0,39), wake(824,2430,133,.293,0,35,389,45), tone(237,903,113,.135,0,33,4.36),
      wake(5110,1390,154,.271,44,21,1140,45), wake(1450,330,151,.314,44,24,349,45), tone(693,136,156,.152,43,11,3.66),
      wake(2830,660,111,.213,119,10,427,45)],
    saw: [air(520,3120,154,.25,0,42), wake(410,1450,181,.296,0,49,397,32), tone(146,546,136,.169,0,48,4.21),
      wake(3590,1170,184,.278,61,23,702,32), wake(1460,184,182,.31,61,26,351,32), tone(473,119,177,.163,64,25,4.16),
      wake(2230,672,123,.225,124,39,387,32), tone(672,238,93,.083,153,16,4.2)],
    haft: [air(310,2860,129,.44,0,30), wake(148,477,113,.243,0,34,172,26), tone(112,447,111,.169,0,27,2.4),
      wake(730,165,146,.255,32,12,282,26), wake(2960,510,113,.173,59,10,735), tone(352,89,117,.136,34,17,2.7)],
    axe: [air(250,2040,168,.453,0,47), wake(119,430,168,.266,0,59,243,21), tone(69,253,159,.224,0,46,2.2),
      wake(644,118,188,.306,54,29,296,21), wake(2140,393,147,.175,91,36,711,21), tone(210,49,175,.226,73,28,2.62),
      wake(904,182,106,.222,143,17,304,21)],
    // Leg, hoof, flexible arm and live electrode. The discharge remains
    // tied to a real connection, never to the passing electrode itself.
    kick: [air(490,4930,108,.56,0,29), tone(129,58,145,.179,25,20,.58), wake(1610,180,167,.241,43,14,531)],
    hoof: [air(221,1730,158,.52,0,50), wake(297,725,131,.202,0,52,306), tone(191,63,153,.188,41,19,1.05),
      wake(1220,138,169,.194,57,15,511), air(2940,740,97,.37,102,12), tone(811,560,71,.091,134,8,2.2)],
    lash: [air(691,5910,151,.391,0,56), wake(178,1270,114,.229,0,62,123), tone(171,1127,122,.122,0,54,.43),
      air(6670,620,99,.443,64,5), wake(1240,173,116,.242,68,6,196)],
    induction: [air(790,6170,95,.29,0,33), wake(611,3670,106,.194,0,50,198,92), tone(526,3250,121,.207,1,51,2.08),
      wake(3470,1120,119,.232,57,14,425,92), tone(2470,792,106,.141,55,9,2.21)],
    // The rack, ram and miniature drive move before any strike is confirmed.
    actuator: [tone(262,971,84,.152,0,9,2.4), wake(512,3640,108,.21,0,19,412,62),
      air(480,3570,88,.31,0,21), tone(708,183,94,.103,56,4,1.96), air(4120,1340,57,.289,65,2.5)],
    hydraulic: [air(291,1370,160,.45,0,26), tone(72,213,167,.228,0,22,1.68), wake(184,796,133,.25,0,34,170,22),
      wake(3810,780,194,.24,41,26,1230), tone(342,103,133,.113,44,10,2.15), air(4980,640,73,.417,126,5)],
    micro: [air(4610,1890,47,.26), tone(971,2310,86,.112,0,21,1.7), wake(1420,4200,79,.258,3,21,830,123),
      tone(1740,523,69,.13,56,8,2.17), air(6680,1230,44,.351,77,2)],
    carrier: [wake(1290,345,144,.29,0,22,178,68), tone(1660,263,128,.1,0,21,3.8),
      air(6320,1240,56,.301,12), wake(784,2870,101,.217,42,18,313,173), air(4710,2150,34,.194,86)],
    rotor: [wake(290,1670,146,.237,0,44,174,32), wake(670,3860,151,.241,3,51,814,32),
      tone(104,281,163,.174,0,51,2.39), air(3680,218,162,.456,70,26), wake(1390,132,165,.264,73,28,345,24)],
    // A flat paper edge and a whole folded panel have different inertia.
    fold: [air(870,3020,75,.352,0,8), wake(268,635,83,.215,2,11,214), air(2470,573,112,.49,29,3),
      tone(358,148,88,.117,33,1.6,.47), wake(5290,2010,64,.154,49,5,1480,100), air(3640,1240,43,.26,84)],
    carton: [wake(171,489,108,.278,0,27,178), air(1280,3170,109,.441,1,29), tone(217,107,132,.173,42,2,.48),
      air(2580,418,151,.55,49,7), wake(3100,525,107,.221,77,13,1214,56), air(3810,716,82,.375,122,4)],
    // Feathers, snapping jaws and a padded paw. Each is a single pass in the air.
    beak: [wake(2350,7100,66,.19,0,13,930), air(6570,1860,32,.42,25), tone(1950,1280,34,.115,25,1,1.49),
      wake(2670,910,52,.204,34,4,382), air(5120,1940,39,.33,51)],
    flutter: [wake(1210,4570,106,.27,0,31,1150,18), air(6110,1080,83,.505,12,16),
      wake(2740,660,118,.225,112,24,771,24), air(4870,410,108,.47,123,17), tone(319,112,85,.134,128,12,1.04)],
    jaw: [air(580,1700,92,.417,0,21), wake(1320,427,101,.24,0,23,714), tone(322,123,98,.158,22,16,2.2),
      air(6740,670,52,.497,59), tone(792,208,74,.171,60,1,1.7), air(3940,945,36,.305,73)],
    pounce: [wake(240,810,124,.277,0,27,346), air(490,2120,91,.369,0,25), air(2210,281,109,.482,47,10),
      wake(1850,481,116,.179,44,16,731,39), tone(252,81,106,.182,37,8,.64), air(4190,975,63,.189,73,13)],
    // Moving soles and cloth during the lift. The landing has its own event.
    scuff: [wake(720,2710,157,.25,0,21,1150,43), air(2730,510,184,.48,7,23),
      tone(318,93,163,.105,21,21,4.27), wake(4710,925,144,.228,47,20,1103,37), air(2240,470,97,.266,99,15)],
    lift: [air(930,4120,138,.227,0,31), wake(193,632,139,.109,0,41,232),
      air(3330,684,139,.234,44,17), wake(872,181,143,.113,53,19,352)],
    vault: [air(430,3180,167,.245,0,46), wake(217,761,151,.131,0,53,284), tone(140,442,134,.064,0,47,1.12),
      air(4790,631,152,.258,58,14), wake(1860,291,138,.126,94,18,720)],
    // A charged approach is distinct from a discharge into the defender.
    surge: [tone(147,952,144,.183,0,45,2.85), wake(478,3910,137,.244,0,40,452,136),
      wake(1970,363,116,.223,53,22,316,72), tone(1470,342,153,.112,55,26,3.14), air(3750,880,107,.351,91,9)],
    primer: [air(320,2170,122,.48,0,31), wake(710,2850,127,.194,0,34,760,82), tone(106,371,111,.179,9,23,2.81),
      air(6270,816,87,.415,71,5), tone(340,92,114,.15,69,4,.86)],
    // The charge expends itself at activation, even beyond the reach of a victim.
    detonation: [air(5860,520,93,.7), tone(244,49,220,.37,0,1.1,1.34), wake(540,93,201,.317,2,3,361),
      air(2200,144,224,.486,17,5), tone(121,48,180,.187,41,2,1.05), air(4710,830,118,.264,84,7)],
    crystalline: [air(6210,1280,81,.634), wake(2110,322,161,.372,0,3,1430), tone(174,49,215,.31,1,1.7,.67),
      tone(3240,1820,121,.097,4,1.2,1.98), air(3070,362,157,.5,14), wake(6270,2190,155,.201,46,5,519,83),
      tone(1870,1350,120,.071,68,1.4,1.6)],
    // These transients replace the body hit, leaving metal, guard and parry intact.
    wrap: [air(7160,1430,66,.771), tone(532,76,151,.362,0,1.2,1.38), wake(1870,245,143,.283,1,4,642),
      tone(154,44,248,.361,12,1), air(3130,411,187,.541,17,5), air(1390,247,148,.445,49)],
    hoofbeat: [tone(158,58,219,.417,0,1,.48), wake(340,125,168,.381,0,2,253),
      air(4720,709,89,.653), tone(861,385,89,.151,4,1,.94), air(2350,332,135,.4,21,3)],
    // Body contact, not a second movement. The long tail marks a heavy.
    heel: [air(2130,390,71,.77), tone(167,74,128,.507,0,1.3,.62), air(1340,241,114,.51,12),
      wake(2250,365,110,.283,12,8,710,38), tone(599,126,97,.14,18,6,.83)],
    heelDrop: [air(2450,557,88,.87), tone(142,38,271,.503,0,1.1,.54), air(1410,154,229,.673,18),
      tone(79,43,199,.273,38), wake(2680,381,161,.32,51,13,693,34), tone(517,91,127,.135,34,8,.93)],
    knock: [tone(421,258,123,.264,0,1,.43), air(5820,1160,37,.689), tone(239,82,123,.417,1,1.3,.68),
      air(1450,437,119,.461,9), tone(874,357,81,.123,31,1.7,.74), air(4910,1760,62,.555,34)],
    butt: [tone(384,183,148,.258,0,1,.47), air(5320,1080,63,.68), tone(197,44,255,.482,0,1.3,.65),
      air(1350,269,199,.6,13), tone(740,279,105,.181,41,1.6,.59), tone(120,49,203,.205,44), air(5660,960,93,.646,48)],
    scratch: [wake(6940,1290,113,.324,0,4,914,63), air(7240,1960,45,.652), tone(312,72,126,.451,0,1.25,1.14),
      air(5750,1290,81,.532,15), air(1640,290,122,.423,18), air(6610,1300,83,.442,42)],
    rake: [wake(7110,890,173,.358,0,5,1210,49), air(6830,1330,53,.691), tone(201,42,255,.494,0,1.23,.7),
      air(5780,901,131,.516,19), air(1430,207,212,.541,12), tone(112,54,184,.218,39), air(5930,1460,119,.535,76)],
    grip: [air(7340,1390,43,.706), tone(758,87,123,.32,0,1.4,1.72), wake(1960,332,117,.286,1,4,481),
      tone(194,67,113,.329,9,1.6,1.58), air(4120,413,97,.52,18), tone(123,63,105,.164,14), tone(738,179,93,.136,25,5,1.44)],
    ram: [wake(3370,1570,83,.282,0,1.5,780,99), air(5570,984,65,.677), tone(245,69,123,.44,0,1.2,1.29),
      tone(1184,634,141,.161,3,1.4,1.61), tone(1591,541,109,.178,21,3,1.34), air(1620,272,124,.446,9), wake(2830,641,117,.231,39,9,719,93)],
    press: [wake(3170,1090,118,.298,0,1.5,812,82), air(5750,961,71,.751), tone(159,39,261,.478,0,1.27,.83),
      tone(912,511,154,.203,2,1.24,2.4), tone(1487,312,166,.18,29,4,1.83), air(1440,247,209,.58,11), tone(105,44,211,.257,45),
      wake(2870,531,169,.348,57,9,876,72)],
    swipe: [air(1350,6840,72,.71,0,27), air(4700,770,78,.63,26,10)],
    swing: [air(550,4320,145,.7,0,44), tone(179,72,128,.15,26,19), air(2340,240,157,.75,41,23)],
    grab: [air(530,2500,91,.58,0,12), air(3640,560,71,.52,29), tone(199,99,115,.19,32,1,1.2)],
    blade: [air(510,6400,121,.54,0,36), air(5900,810,124,.56,40,9), tone(2360,1320,143,.095,31,9), tone(1510,804,159,.09,32,12)],
    cut: [air(6970,2180,54,.74), tone(1190,708,130,.16,0,1,.65), tone(2873,2020,164,.085,6), air(5080,260,116,.6,19), tone(179,72,116,.22,22)],
    hit: [air(6600,1380,44,.89), tone(266,76,108,.47,0,1,1.15), air(1940,290,122,.64,9), tone(116,66,103,.18,12)],
    slam: [tone(177,43,265,.51,0,1,.67), air(4730,1190,64,.91), air(1730,186,238,.76,12), tone(103,46,203,.23,40), air(3150,460,80,.36,73)],
    guard: [air(3890,710,72,.63), tone(591,435,118,.18), tone(1490,1380,144,.12,4), tone(201,93,135,.31,5)],
    parry: [air(7100,3160,49,.55), tone(1530,1410,272,.19), tone(2729,2540,153,.107,1), tone(779,746,353,.18,9), air(3380,900,77,.33,34)],
    breach: [air(6440,305,211,.73), tone(867,150,214,.22,0,1,1.6), tone(189,44,327,.39,6), air(4830,680,113,.62,67), tone(1430,763,148,.1,69)],
    // A projectile can meet a target on the very tick of release.
    // Keep the impulse distinct from the material it strikes.
    magnet: [air(570,4860,101,.48,0,18), tone(167,1390,82,.12,0,8,2.1), air(5440,970,70,.51,20), tone(693,301,92,.11,27,3,1.9)],
    snap: [air(7830,1580,33,.64), tone(317,91,86,.31,0,1.4,1.33), air(3470,410,84,.58,4), air(4910,1030,46,.24,27)],
    discharge: [air(7950,1730,49,.7), tone(377,67,133,.25,0,1,3.8), air(5410,470,113,.54,9), air(7350,510,76,.43,42), tone(189,76,108,.14,29,2,4.2)],
    crash: [tone(144,38,287,.41,0,1,.65), air(3220,213,181,.55), tone(561,487,212,.125,8), air(5270,690,86,.41,24), air(2210,350,145,.31,78)],
    plating: [air(5240,840,103,.65), tone(260,123,128,.36), tone(657,638,202,.166), tone(1510,1420,138,.104), air(2690,330,73,.4,29)],
    debris: [air(6330,470,140,.71), tone(160,44,398,.52), tone(708,495,260,.154,16,2,2), air(2170,240,365,.67,33), air(5170,930,86,.49,110), tone(382,230,121,.16,118), air(3640,790,84,.34,211), tone(1050,821,87,.09,221)],
    pistol: [air(7490,1100,47,.87,0,.7), tone(333,104,75,.39,0,.8,1.9), air(2110,220,119,.7,8), tone(212,62,134,.2,9), air(5300,1360,43,.26,49)],
    rifle: [air(6200,620,74,.88,0,.6), tone(271,74,96,.44,0,1,2.4), air(2580,720,117,.66,9), tone(125,68,137,.23,12), air(4200,760,59,.32,43), tone(890,641,58,.077,45)],
    sniper: [air(7720,1090,93,.92,0,.8), tone(455,56,157,.41,0,1,2), air(3290,370,229,.76,10), tone(128,49,302,.29,16), air(1430,220,290,.48,79), air(3830,420,121,.27,165)],
    scatter: [air(6190,270,131,.96,0,.7), tone(241,63,151,.47,0,1,1.3), air(4070,270,157,.82,13), tone(116,58,224,.3,19), air(3520,610,100,.46,173), air(5300,930,35,.49,237), tone(522,301,71,.134,236)],
    dart: [tone(920,113,91,.17,0,2,.48), air(5400,570,137,.48,0,9), air(2450,300,73,.41,41)],
    ricochet: [air(7800,2250,41,.63), tone(2560,699,188,.136,0,2,.84), tone(1330,530,151,.104,4), air(4900,740,132,.34,16)],
    bolt: [tone(334,106,108,.24,0,1,.95), air(4580,860,74,.55), tone(916,570,108,.106,3), air(1270,5100,117,.36,22,17)],
    spin: [air(3410,620,71,.55), tone(1040,427,122,.116,0,3,.6), air(2760,1040,66,.48,54), tone(860,310,122,.109,57), air(2140,650,80,.34,115)],
    card: [air(3710,7240,46,.53,0,8), air(6930,1370,57,.48,17), tone(843,431,53,.13,11,2,1.4), air(5900,2300,51,.34,47)],
    swarm: [tone(177,348,286,.158,0,24,2.8), tone(249,326,251,.119,18,42,3.8), air(1390,3570,274,.37,11,49)],
    throw: [air(4520,810,43,.49), tone(639,379,64,.18,0,1,1.7), air(632,4000,160,.49,9,38), air(1980,440,107,.46,51,13)],
    grenade: [air(2930,230,98,.62), tone(180,63,159,.36,0,2,.75), tone(778,362,97,.092,18), air(740,2410,136,.55,32,21)],
    rocket: [air(4850,440,126,.81), tone(183,54,208,.42,0,1,.75), air(1250,4630,248,.58,12,81), air(2930,275,382,.62,71,68), tone(544,129,276,.101,53,26)],
    cannon: [air(6820,570,93,.91), tone(217,58,196,.5,0,1,1.6), tone(106,45,346,.26,22), air(1710,160,346,.86,13), air(2900,470,164,.52,71)],
    blast: [air(6030,270,177,.9), tone(141,34,486,.51,0,1,.84), air(2280,198,385,.85,16), air(3720,285,282,.58,57), tone(81,36,447,.23,62), air(1120,121,501,.64,93)],
    jet: [air(3210,970,147,.62,0,7), air(418,3450,293,.8,12,66), tone(112,61,267,.172,9,18,1.73), air(2160,225,323,.66,87,35)],
    mist: [air(2340,7390,249,.4,0,34), air(5310,530,403,.52,38,53), tone(411,168,292,.096,43,41,.52)],
    spark: [air(7100,1700,36,.54), tone(811,270,76,.23,0,1,4.7), air(4700,760,97,.56,19), tone(520,161,139,.218,36,1,5), air(6370,1120,76,.44,87)],
    rail: [tone(321,1810,79,.16,0,29,1.2), air(7330,580,97,.84,36), tone(185,46,247,.51,37,1,1.5), tone(1700,387,241,.153,36,1,2.17), air(2570,383,291,.59,56)],
    beam: [tone(1780,289,231,.19,0,3,1.3), tone(480,159,309,.25,0,7,1.8), air(5110,620,362,.46,0,18), tone(911,552,144,.108,48,9)],
    pulse: [tone(470,104,236,.215,0,7,2.48), tone(278,646,217,.142,17,54), air(580,3870,280,.47,13,51)],
    emp: [air(5770,1040,117,.57), tone(1394,133,250,.167,0,1,3.63), tone(361,59,252,.235,33,1,2.04), air(3160,250,276,.47,52), air(7070,1400,57,.32,128)],
    // Complete mechanisms. The one-round inserts below are separate, shorter
    // sounds for the Core barrel and tubular magazine. Never schedule a chain.
    magazine: [air(4820,880,66,.43), tone(348,156,78,.171,0,1.3,1.8), wake(916,3130,106,.23,18,40,1200,93),
      air(6850,1470,42,.49,97), tone(207,106,108,.19,97,1.7,1.21), air(5160,730,76,.47,144), tone(896,636,71,.082,144,1,1.3)],
    chamber: [air(5390,850,47,.424), tone(880,458,61,.118,0,1.2,1.52), wake(2860,495,107,.267,17,31,955,113),
      air(3130,5960,84,.34,90,35), air(7880,1150,53,.534,174), tone(395,132,107,.193,174,1.2,.89), tone(1853,1358,80,.091,175)],
    drum: [air(5350,730,40,.34), tone(762,365,62,.103,0,1.2,1.26), wake(1240,4250,200,.203,21,76,860,48),
      wake(4340,1360,135,.19,80,40,560,39), air(7390,1694,42,.49,201), tone(358,148,106,.17,200,1.3,.86), tone(1733,1237,91,.084,202)],
    cartridge: [air(5710,1950,26,.261), tone(3800,3180,60,.072,0,1.2), air(1670,4180,52,.204,9,22),
      air(6440,542,42,.353,46), tone(509,213,69,.113,45,1.5,1.67), tone(2109,1940,106,.096,47), tone(3330,2930,80,.053,48)],
    shell: [air(3040,1090,48,.396), wake(678,1690,86,.184,3,28,624,82), air(4420,681,59,.455,61),
      tone(275,114,92,.165,61,1.2,1.18), tone(1527,1021,76,.08,62)],
    rack: [air(4450,769,59,.39), tone(323,121,90,.16,0,1.2,1.27), wake(583,1487,118,.19,19,25,640,113),
      air(5570,1200,60,.42,146), air(3450,407,83,.49,186), tone(225,82,125,.206,182,1.7,1.39)],
    belt: [air(4180,650,55,.378), wake(5720,993,195,.21,7,47,1460,39), wake(640,2030,182,.227,27,73,715,51),
      air(6400,1390,57,.381,137), tone(911,546,58,.087,136,1.5,1.39), air(2500,541,109,.452,190), tone(226,83,130,.185,191,1.7,1.08)],
    stars: [wake(1660,5760,85,.22,0,16,1300), air(7380,2240,44,.381,9), tone(3120,2500,90,.105,9,1.3,.37),
      air(7260,3030,40,.313,44), tone(3560,3020,68,.081,44), air(4320,1770,68,.388,78), tone(2034,1740,96,.085,81,1.6,.59)],
    parcel: [wake(315,776,101,.224,0,10,379), air(570,2870,142,.395,0,33), air(3360,417,115,.423,68,11),
      air(1450,328,122,.423,135,3), tone(165,69,106,.14,135,2,.81)],
    canister: [air(987,286,105,.402), tone(196,78,140,.18,0,2,.82), wake(494,1471,129,.219,16,30,613),
      air(4350,682,42,.401,79), tone(644,467,86,.086,80,1.7,.76), air(4560,558,71,.446,219), tone(289,125,94,.141,219,1,1.07)],
    // A card flexes against the pile before it lies flat. Energy, focus
    // and breath have no medical confirmation or voiced component.
    discard: [air(4880,7450,94,.314,0,13), wake(6070,1340,134,.172,14,48,1700,48), air(1460,4460,116,.27,44,59),
      air(6350,741,66,.42,139), tone(262,123,74,.101,141,1.8,.93), air(2890,617,65,.231,161,5)],
    breath: [wake(690,1250,119,.116,0,30,387), air(1090,3120,127,.194,0,42),
      wake(1080,402,245,.154,89,61,420), wake(430,218,191,.115,111,62,143), air(3410,652,239,.17,89,63)],
    focus: [wake(578,1528,192,.148,0,62,256), wake(2050,822,210,.117,12,68,492),
      air(648,3120,172,.227,0,50), wake(440,160,169,.138,102,40,156)],
    cell: [air(3550,881,37,.375), tone(400,216,57,.091,1,1.4,.61), wake(386,2069,177,.159,8,45,506,105),
      tone(158,641,180,.101,11,49,1.7), air(6810,1810,55,.272,132), tone(716,255,86,.115,133,2,1.39)],
    coupler: [air(2830,414,59,.41), tone(244,114,87,.137,0,1,1.28), wake(389,1286,202,.176,22,82,494,73),
      tone(83,262,198,.107,13,72,2.1), air(4710,944,61,.32,178), tone(429,136,95,.114,178,1,1.13)],
    hive: [wake(335,247,275,.121,0,94,109,91), wake(1140,534,240,.102,18,89,232,69),
      tone(246,134,292,.092,0,84,3.8), tone(322,147,262,.067,21,108,2.4), air(2940,638,173,.173,123,40)],
    leaves: [air(3450,6270,127,.29,0,36), wake(3910,970,158,.131,11,27,1730,38),
      air(6310,1440,107,.29,82,22), air(1820,716,158,.244,152,34), air(4040,1120,56,.226,182,4)],
    // Hydraulic release, a thin cryogenic hiss and liquid passing a valve.
    bleed: [air(4620,970,41,.37), tone(790,348,77,.105,0,1.4,1.21),
      wake(3730,1460,166,.137,18,31,1580), air(2190,5150,164,.322,18,35), air(4270,1720,135,.185,97,36)],
    purge: [air(2540,537,49,.358), tone(317,103,103,.139,0,1,1.18), wake(1193,348,294,.175,30,57,531,27),
      wake(288,97,267,.143,32,55,131), air(3650,444,311,.298,21,65)],
    coolant: [air(5400,730,47,.392), tone(814,494,62,.097,0,1.4,1.07),
      wake(7210,2820,283,.118,29,79,1410), air(1330,6600,255,.266,23,57), wake(2050,740,198,.092,107,48,504)],
    fuel: [air(4310,573,72,.393), tone(292,140,109,.131,0,1,1.11), wake(471,177,177,.189,24,49,222,21),
      air(1850,613,184,.277,24,42), wake(903,419,121,.118,80,32,451,31), air(3680,617,65,.305,198), tone(373,151,73,.139,197,1,1.34)],
    reload: [air(4320,1220,49,.53), tone(513,258,64,.14,0,2,1.5), air(1150,4050,75,.3,45,39), air(6220,850,47,.57,95), tone(319,158,84,.21,95,1,.93), air(3700,612,66,.54,124)],
    latch: [air(5470,908,43,.49), tone(792,603,55,.147,1), air(3190,630,74,.51,42), tone(350,167,73,.18,42,1,1)],
    warning: [tone(480,1020,108,.14,0,3,1.01), air(1190,3590,131,.22,3,14), tone(870,744,104,.11,112,3,.54)],
    scan: [tone(583,1382,87,.135,0,6,.47), air(3200,810,94,.25,25), tone(1143,894,81,.106,49)],
    heal: [air(670,3750,197,.35,0,48), tone(350,889,244,.134,0,38,.51), tone(658,937,160,.088,67,44)],
    denied: [air(2020,740,42,.25), tone(218,139,112,.14,0,1,1.7)],
    charge: [air(411,6200,326,.49,0,142), tone(76,339,343,.26,0,88,1.13), tone(156,731,290,.101,31,86,.89)],
    link: [air(3600,7100,82,.31,0,13), tone(1270,701,123,.112,0,2,1.54), air(2690,590,110,.29,26)],
    relay: [tone(708,211,95,.135,0,2,.83), air(1140,5140,166,.48,0,54), tone(250,738,171,.133,35,7,.63)],
    engage: [air(1950,480,112,.54), tone(249,106,173,.265,0,1,.62), air(5860,810,65,.35,76), tone(821,623,112,.14,76)],
    // Ceramic shield fragments, then a stressed hinge cut by a heavy blade.
    splinters: [air(7420,1590,113,.623), tone(307,104,161,.28,0,1.3,1.9), tone(1970,1660,146,.118,5), air(2650,430,185,.525,17), air(6960,2710,127,.363,63), tone(3190,2110,133,.073,95), air(5920,2140,73,.267,162)],
    shear: [air(1830,7990,84,.52,0,11), tone(921,328,148,.214,0,3,2.4), tone(2140,2230,125,.09,7), air(6530,380,177,.679,23), tone(180,49,283,.356,34,2,1.46), tone(608,347,173,.173,84,1,1.57), air(4230,721,139,.314,158)],
    knockout: [tone(176,39,497,.43,0,1,.45), air(3730,175,357,.71,0,18), tone(629,157,327,.15,39,3,1.89), air(2300,250,254,.43,102)]
  };

  // Cache dry mono voices only. Pitch and placement belong to a playback.
  const buffers = new WeakMap();
  function buffer(ctx, name) {
    if (!Object.hasOwn(sounds, name)) return null;
    let bank = buffers.get(ctx);
    if (!bank) buffers.set(ctx, bank = new Map());
    if (bank.has(name)) return bank.get(name);
    const layers = sounds[name], rate = Math.min(32000, ctx.sampleRate);
    const length = Math.ceil(Math.max(...layers.map(p => p.ms + p.offset)) * rate / 1000);
    const result = ctx.createBuffer(1, length, rate), data = result.getChannelData(0);
    let seed = 739;
    for (const p of layers) {
      const first = Math.floor(p.offset * rate / 1000), n = Math.floor(p.ms * rate / 1000);
      const rise = p.rise * rate / 1000, decay = Math.exp(-4.8 / (n - rise));
      const glide = (p.to / p.from) ** (1 / n);
      const pole = p.width ? Math.exp(-Math.PI * p.width / rate) : 0;
      const scale = pole && Math.sqrt(1 - pole * pole);
      let omega = 2 * Math.PI * p.from / rate, phase = 0, gain = p.gain, low = 0, body = 0;
      for (let i = 0; i < n; i++, omega *= glide) {
        let v;
        if (pole) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          const band = seed / 2147483648 - 1 + 2 * pole * Math.cos(omega) * low - pole * pole * body;
          v = (band - body) * scale;
          body = low;
          low = band;
          if (p.teeth) {
            const bite = .5 + .5 * Math.sin(i * 2 * Math.PI * p.teeth / rate);
            v *= .15 + 1.12 * bite * bite;
          }
        } else if (p.air) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          low += (seed / 2147483648 - 1 - low) * omega / (1 + omega);
          body += (low - body) * omega / (5 + omega);
          v = (low - body) * 1.95;
        } else {
          phase += omega;
          v = Math.sin(phase + (p.grit ? p.grit * Math.sin(phase * 2.37) : 0));
        }
        if (i > rise) gain *= decay;
        data[first + i] += v * gain * Math.min(1, i / rise, (n - 1 - i) / 36);
      }
    }
    for (let i = 0; i < length; i++) data[i] = Math.tanh(data[i]);
    bank.set(name, result);
    return result;
  }

  // One bus per game frame. Core uses its own mixer and imports the dry fallback only.
  const Context = root.AudioContext || root.webkitAudioContext;
  const gain = .5;
  // Build frequent transients between paints, after unlocking. No timer
  // fallback on browsers where only synchronous rendering is available.
  const warming = new WeakSet();
  function warm(ctx, live = enabled) {
    if (!root.requestIdleCallback || warming.has(ctx)) return;
    warming.add(ctx);
    const queue = live === enabled && root.ArsenalEngine ?
      ['engage','warning','rifle','pistol','plating','rocket','slam','blast','rupture','siren','turbine'] :
      ['step','swipe','hit','guard','pistol','rifle','jump','land','swing','blade','rocket','blast'];
    if (live !== enabled) queue.unshift('pin','engage','warning','dash','piston');
    if (root.CQCCombat048Pass8) queue.push('sight','sear','spall','coil');
    if (live !== enabled) queue.push('cloth','strap','servo');
    else if (root.CQC_RITUELS_SELECTION) queue.unshift('slip','strap','cloth','servo','slide','engage');
    if (live === enabled && root.CQC_DEFIS_MACHINES)
      queue.splice(0,queue.length,'engage','warning','rocket','blade','slam','beam','clash','cut','shear','breach','splinters');
    function next(deadline) {
      if (disposed || !live() || root.document?.hidden) { warming.delete(ctx); return; }
      if (deadline.timeRemaining() > 3) {
        try { buffer(ctx, queue.shift()); } catch { return; }
      }
      if (queue.length) root.requestIdleCallback(next);
    }
    root.requestIdleCallback(next);
  }
  const active = new Set(), recent = new Map();
  let context, bus, output, button, lastCue, disposed = false, available = !!Context;
  let muted = false, level = 0, count = 0;
  const enabled = () => available && !muted && level > 0;
  function silence() {
    for (const stop of active) stop();
    recent.clear();
    lastCue = null;
    feet = new WeakMap();
  }
  function refresh() {
    level = volume();
    if (output) output.gain.value = level * gain;
    if (!enabled()) silence();
    if (!button) return;
    button.disabled = !available || !level;
    button.textContent = !available ? 'SON INDISPONIBLE' : !level ? 'VOLUME À ZÉRO' :
      enabled() ? 'BRUITAGES · OUI' : 'BRUITAGES · NON';
    button.setAttribute('aria-pressed', String(enabled()));
    button.title = !level ? 'Vérifiez les volumes dans les options CQC' :
      enabled() ? 'Couper les bruitages' : 'Activer les bruitages';
  }
  function channel(ctx, destination) {
    const input = ctx.createDynamicsCompressor(), output = ctx.createGain();
    input.threshold.value = -12;
    input.knee.value = 8;
    input.ratio.value = 5;
    input.attack.value = .002;
    input.release.value = .12;
    output.gain.value = gain;
    input.connect(output);
    output.connect(destination);
    return {input, output};
  }
  function unlock(e) {
    if (!e.isTrusted || disposed || !enabled() || root.document.hidden) return;
    try {
      if (!context) {
        context = new Context({latencyHint:'interactive'});
        ({input:bus, output} = channel(context, context.destination));
        output.gain.value = level * gain;
        if (!audition) warm(context);
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch { available = false; refresh(); }
  }
  function mount(resume) {
    if (!resume || button) return;
    button = root.document.createElement('button');
    button.type = 'button';
    button.id = 'combatSound';
    if (resume.classList.contains('button')) button.className = 'button';
    resume.after(button);
    try { muted = root.localStorage.getItem(MUTE) === 'off'; } catch { /* session only */ }
    refresh();
    button.addEventListener('click', e => {
      muted = !muted;
      try { root.localStorage.setItem(MUTE, muted ? 'off' : 'on'); } catch { /* session only */ }
      refresh();
      if (!muted) unlock(e);
    });
    for (const type of ['pointerdown', 'pointerup', 'keydown', 'touchend']) {
      root.addEventListener(type, unlock, {capture:true, passive:true});
    }
    root.addEventListener('storage', e => {
      if (!e.key || e.key === MUTE) muted = e.newValue === 'off';
      if (!e.key || e.key === MUTE || e.key === PROFILE) refresh();
    });
    root.document.addEventListener('visibilitychange', () => { if (root.document.hidden) silence(); });
    if (root.CQC_RITUELS_SELECTION) root.addEventListener('blur', silence);
    root.addEventListener('pagehide', e => { disposed = !e.persisted; silence(); });
  }
  function play(name, x = 640, side = 0, frame, timing) {
    if (!name || disposed || !enabled() || context?.state !== 'running' || root.document.hidden) return;
    const key = name + '/' + side, prior = recent.get(key);
    const now = context.currentTime;
    let at = now;
    const quiet = timing === 'detail';
    // At most 15 ticks per Arsenal advance. Do not collapse the last
    // rounds of a vehicle burst when another cue opens that same batch.
    const lead = timing === 'arsenal' ? .25 : .15;
    // Multiple Versus steps may arrive in the same display frame. The
    // lock and launch must retain their order even with different voices.
    if (timing && lastCue) {
      const elapsed = frame - lastCue.frame;
      if (elapsed >= 0 && elapsed < 16) at = clamp(lastCue.at + elapsed / 60, now, now + lead);
    }
    if (prior) {
      // A late paint can run multiple simulation ticks at once. Preserve
      // the spacing of actual burst releases without queuing a whole replay.
      const distance = frame - prior.frame;
      if (distance > 0 && distance < 16) at = Math.min(now + lead, Math.max(at, prior.at + distance / 60));
      const gap = name === 'denied' ? .22 : ['shoe','drain','bearing'].includes(name) ? .125 : ['step','wet','tread'].includes(name) ? .095 : .02;
      if (at - prior.at < gap) return;
    }
    if (quiet && active.size >= 8) return;
    if (active.size >= 12) {
      let retire;
      for (const stop of active) if (stop.quiet) { retire = stop; break; }
      if (!retire && !['knockout','tie','timeout','debris'].includes(name)) return;
      (retire || active.values().next().value)();
    }
    try {
      const sound = buffer(context, name);
      if (!sound) return;
      const source = context.createBufferSource(), pan = context.createStereoPanner?.();
      source.buffer = sound;
      // Replaying the same tick keeps its pitch even after a muted passage.
      const take = timing ? Math.abs(frame * 7 + side * 3) : count * 7;
      source.playbackRate.value = 1 + (take % 11 - 5) * .009;
      if (pan) {
        pan.pan.value = Number.isFinite(x) ? clamp((x - 640) / 800, -.74, .74) : 0;
        source.connect(pan);
        pan.connect(bus);
      } else source.connect(bus);
      function release() {
        source.onended = null;
        source.disconnect();
        pan?.disconnect();
        active.delete(stop);
      }
      function stop() {
        try { source.stop(); } catch { /* already stopped */ }
        release();
      }
      source.onended = release;
      source.start(at);
      if (timing) lastCue = {frame, at};
      stop.quiet = quiet;
      active.add(stop);
      recent.set(key, {at:Math.max(at, context.currentTime), frame});
      count++;
    } catch { available = false; refresh(); }
  }

  const launches = {
    'pistol-tracer':'pistol', 'sniper-tracer':'sniper', 'rifle-tracer':'rifle', 'shotgun-pellets':'scatter',
    'tranquilizer-dart':'dart', 'stun-shell':'grenade', 'smoke-shell':'grenade', 'launcher-grenade':'grenade',
    'frag-grenade':'throw', 'pineapple-grenade':'throw', 'crystal-grenade':'throw', 'plastic-charge':'latch',
    'claymore-mine':'latch', 'thrown-knife':'blade', 'four-point-shuriken':'spin', 'crossbow-bolt':'bolt',
    'stinger-missile':'rocket', 'rpg-rocket':'rocket', 'nikita-missile':'rocket', 'rocket-arm':'rocket',
    'fortune-rail':'rail', 'heavy-rail':'rail', 'red-laser':'beam', 'acid-card':'card', 'volgin-lightning':'spark',
    'flamethrower-stream':'jet', 'ground-flame':'jet', 'psychic-distortion':'pulse', 'chaff-cloud':'emp',
    'telekinetic-fragment':'throw', 'owl-puppet':'spin', 'magnetic-metal':'magnet', 'hornet-swarm':'swarm',
    'hawk-dive':'swing', 'parasite-mist':'mist', 'nitrogen-cloud':'mist', 'small-drone':'swarm',
    'ground-fissure':'slam', 'mantis-doll':'pulse', boomerang:'spin',
    'detached-debris':'debris', 'emp-pulse':'emp', 'water-cannon':'jet', 'dust-plume':'slam',
    'cyan-laser':'beam', 'cqc-impact':'hit', 'steel-slash':'blade', 'chaff-canister':'throw',
    ballistic:'rifle', precision:'sniper', explosive:'throw', tranq:'dart', knife:'blade', shuriken:'spin',
    rocket:'rocket', rail:'rail', laser:'beam', wire:'bolt', bolt:'bolt', card:'card', smoke:'grenade',
    fire:'jet', emp:'emp', electric:'spark', cold:'mist', mist:'mist', swarm:'swarm', psychic:'pulse',
    bind:'pulse', voice:'pulse', object:'throw', hawk:'swing', puppet:'spin', metal:'magnet', chaff:'throw'
  };
  function launch(q, owner, move) {
    // An EMP grenade releases its charge at the fuse.
    if (move?.tag === 'emp' && move.fuse && move.gravity) return 'throw';
    // On contact in the release tick, the simulation may already have removed the round.
    const round = q && !q.dead ? q : {def:move, owner:owner.slot, age:1, x:owner.x, y:owner.y};
    const effect = root.CQC_PROJECTILE_FLIGHT?.effect?.(round, owner) || root.CQC_PASS18_VFX?.versusEffect?.(round);
    return launches[effect] || launches[move?.tag] || 'rifle';
  }

  const gestures = {
    jump:'jump', dash:'dash', trapPlaced:'latch', trapDestroyed:'debris', mineMiss:'denied',
    observe:'scan', mark:'scan', denied:'denied', teamDenied:'denied',
    observeMiss:'denied', reflect:'redirect', parry:'parry', barrier:'screen', throwTech:'parry',
    projectileDestroyed:'intercept', chaffDestroyed:'intercept', chaffProjectile:'throw',
    chaffDispersed:'emp', assistStart:'relay', tagComplete:'relay', knockoutTag:'relay',
    tagStart:'link', tagInterrupted:'breach', assistInterrupted:'breach', knockoutPending:'knockout',
    comboEscape:'dash', confirmCancel:'link', signature:'spark', detonator:'latch', selfDamage:'hit',
    roundEnd:'knockout', disarm:'latch', zandatsu:'spark', shock:'discharge', emp:'emp'
  };
  const hard = p => p.f.visual?.kind === 'machine' || p.f.combat.passive?.machine;
  const cutting = tag => ['blade','machete','spear','knife','zandatsu'].includes(tag);
  // Versus and the Codex publish one reload or recover event at activation.
  // Choose the mechanism, never infer a medical benefit from a gauge change.
  const valves = new WeakMap();
  function pressure(p, frame, value, capacity) {
    // A trade can remove attack on the release tick. Keep the pressure
    // with its operator for that tick only.
    valves.set(p, {frame:frame + 1, clip:value === 0 ? 'latch' : value < capacity ? 'bleed' : 'vent'});
  }
  function valveSound(p, frame) {
    const next = valves.get(p);
    return next && next.frame === frame ? next.clip : 'vent';
  }
  function resupply(p, action, slot, frame) {
    const f = p.f, c = f.combat, key = c?.key, arm = f.visual?.weapon;
    const kind = action === 'reload' ? 'ammo' : c?.resource?.kind;
    switch (kind) {
      case 'ammo':
        if (key === 'boxed_operator') return 'parcel';
        if (key === 'ocelot' || arm === 'revolver') return 'drum';
        if (key === 'sniper' || arm === 'sniper') return 'chamber';
        if (arm === 'shotgun') return 'rack';
        if (arm === 'shuriken') return 'stars';
        if (arm === 'grenade' || arm === 'bomb' || key === 'fatman') return 'canister';
        if (f.id === 'machinegun_kid') return 'belt';
        return arm === 'rifle' ? 'magazine' : 'reload';
      case 'heat': {
        const clip = valveSound(p, frame);
        if (clip === 'latch') return clip;
        if (key === 'pyth') return 'coolant';
        if (key === 'khamsin' || key === 'gekko' || key === 'walker') return 'purge';
        return clip;
      }
      case 'cost':
        // Venus also has a distinct, faster draw in her forward slot.
        return slot === 'specialForward' ? 'card' : 'discard';
      case 'stamina': return 'breath';
      case 'energy':
        if (key === 'psychic' || key === 'parasite' || key === 'gene' || key === 'screaming') return 'focus';
        if (key === 'pain') return 'hive';
        if (key === 'ninja' || key === 'sundowner' || key === 'venom') return 'coupler';
        return gear(f) === 'servo' ? 'coupler' : 'cell';
      default: return 'cell';
    }
  }

  // One moving implement per activation. The first active drawing wins,
  // even when a follow-through changes hands. No image or draw call is
  // needed here. A missing atlas can still fall back to the move itself.
  const strokes = {
    steel:['foil','blade'], hf:['hf','hfArc'], red:['crimson','cleaver'], knife:['point','slice'],
    saw:['chain','saw'], axe:['haft','axe'], fist:['swipe','swing'], claw:'claws', stock:'stock',
    spear:'shaft', electric:'induction', kick:'kick', hoof:'hoof', tentacle:'lash'
  };
  const blunt = part => part === 'fist' || part === 'stock' || part === 'kick';
  // Only ordinary strokes use the visible surface. A semantically specific
  // command keeps its own voice, even if a costume hides the implement.
  function stroke(f, slot, face, broad, core) {
    const part = root.CQC_FRAPPE?.material?.(f, slot, core ? undefined : 'strike', face);
    const v = f.visual, key = f.combat?.key;
    const rig = v?.kind === 'machine' || f.combat?.passive?.machine || key === 'khamsin' || f.id === 'cunningham';
    if (part === 'gear' || !part && rig) {
      if (key === 'small_drone') return 'micro';
      if (v?.body === 'machine' && v.weapon === 'drone') return 'carrier';
      if (v?.body === 'flying' || f.id === 'hammerhead_mgr' || f.id === 'cunningham') return 'rotor';
      return broad || slot === 'specialForward' ? 'hydraulic' : 'actuator';
    }
    if (part === 'box' || !part && key === 'boxed_operator') return broad || slot === 'low' ? 'carton' : 'fold';
    if (v?.species === 'horse') return slot === 'light' || slot === 'throw' ? 'swing' : 'hoof';
    if (v?.species === 'bird') return slot === 'light' ? 'beak' : slot === 'low' ? 'claws' : 'flutter';
    if (v?.species === 'dog') return ['throw','special','super'].includes(slot) ? 'jaw' : 'pounce';
    if (v?.species === 'monkey') return 'pounce';
    if (f.id === 'crawler_survive' && slot === 'light') return 'jaw';
    if (part === 'boot') return 'kick';
    if (part === 'stock') return 'stock';
    if (part === 'tentacle') return 'lash';
    if (part === 'claw' || !part && f.id === 'blade_wolf' && slot === 'light') return 'claws';
    return broad ? 'swing' : 'swipe';
  }
  function motion(f, slot, tag, face, broad, core = false) {
    if (tag === 'grapple') return 'grab';
    if (tag === 'volatile') return f.id === 'wanderer_bomber_44' ? 'crystalline' : 'detonation';
    if (tag === 'explosive') return 'primer';
    if (tag === 'electric' && slot === 'super') return 'surge';
    const edge = cutting(tag);
    const surface = edge && root.CQC_TRANCHANT?.material?.(f, slot, core ? undefined : tag, face, true);
    let part = surface?.group;
    if (surface?.twin) {
      if (part === 'steel') return 'twin';
      if (part === 'red') return 'shears';
      if (part === 'knife') return 'prongs';
    }
    if (!part && f.id === 'khamsin' && ['light','heavy','low','special','super'].includes(slot)) part = 'axe';
    if (tag === 'strike' && !part) return stroke(f, slot, face, broad, core);
    if (part === 'steel' && tag === 'spear') part = 'spear';
    if (!part && edge) {
      if (f.id === 'blade_wolf') part = 'saw';
      else if (f.id === 'raptor_mgr') part = 'claw';
      else if (tag === 'knife' || tag === 'spear') part = tag;
      else if (f.id === 'sam' || f.id === 'sundowner') part = 'red';
      else if (tag === 'zandatsu' || ['raiden','raiden_mgs4','raiden_mgs2','fox','monsoon'].includes(f.id)) part = 'hf';
      else part = 'steel';
    }
    const key = part || tag;
    const voice = Object.hasOwn(strokes, key) ? strokes[key] : strokes.fist;
    return typeof voice === 'string' ? voice : voice[broad ? 1 : 0];
  }
  // Core names these attacks independently. Use the actual blade flag,
  // notably on a weapon change, instead of treating every heavy as steel.
  function coreSlot(f, name, m) {
    return name === f.special ? 'special' : name === f.secondary ? 'specialDown' :
      name === f.backSpecial ? 'specialBack' : name === f.forwardSpecial ? 'specialForward' :
      name === 'super' || name === 'throw' ? name : name === 'sweep' || m.level === 'low' ? 'low' :
      name === 'light' || name === 'airLight' ? 'light' : 'heavy';
  }
  // The Core command list has distinct names, including a tentacle
  // extension on a button occupied by a blade in the other ruleset.
  function coreTag(f, name, m) {
    if (m.electric) return 'electric';
    if (name === 'snakeArm' || f.id === 'laughing_octopus' && name === f.special) return 'tentacle';
  }
  function coreMotion(f, name, m) {
    if (m.parry) return 'latch';
    const broad = m.rank >= 3 || name === 'throw';
    if (!m.blade) {
      const tag = coreTag(f, name, m);
      if (tag) return motion(f, coreSlot(f, name, m), tag, f.facing, broad, true);
      if (m.level === 'throw' || f.id === 'raiden_mgs2' && f.stance === 'gun') return broad ? 'swing' : 'swipe';
      if (m.level === 'low' && m.travel) return 'scuff';
      if (name === 'lg_meryl_mgs1_Down') return 'stock';
      if (name === 'lg_khamsin_Down') return 'hydraulic';
      if (name === 'lg_cunningham_Down' || name === 'lg_raging_raven_Down') return 'rotor';
    }
    const tag = !m.blade ? 'strike' : f.id === 'mistral' ? 'spear' :
      ['vamp','vamp_mgs4','gene','teliko'].includes(f.id) ? 'knife' : 'blade';
    return motion(f, coreSlot(f, name, m), tag, f.facing, broad, true);
  }
  // Only actual changes of portrait reach this channel, never rollover,
  // paging, duplicate selections or a delayed redraw of the same identity.
  function choice(f, side, kind) {
    if (!context || !enabled() || root.document.hidden || root.document.hasFocus?.() === false || active.size >= 4) return;
    const slot = side - 1, key = 'choice/' + slot, now = context.currentTime;
    if (now - (recent.get(key)?.at ?? -1) < (kind === 'quick' ? .26 : .17)) return;
    recent.set(key, {at:now});
    const clip = kind === 'retrait' ? 'slip' : kind === 'costume' ? 'fit' :
      kind === 'quick' ? 'buckle' : gestureClip(f, 'u');
    play(clip, slot ? 964 : 316, slot);
  }
  function gear(f) {
    const v = f.visual;
    if (f.id === 'khamsin' || v?.kind === 'machine' || f.combat?.passive?.machine || f.costume === 'metalgear' ||
        f.costume?.startsWith('oc-metalgear-')) return 'servo';
    if (f.costume === 'cyborg' || f.costume?.startsWith('oc-cyborg-') ||
        v?.kind === 'cyborg' || v?.material === 'metal' || v?.outfit === 'cyborg' ||
        /^(?:core__)?(?:raiden|sam|fox|mistral|monsoon|sundowner|solidus)$/.test(f.uid || f.id)) return 'servo';
    if (v?.outfit === 'hologram') return 'link';
    if (v?.kind === 'quadruped' || v?.species === 'monkey') return 'paw';
    if (v?.material === 'armor' || v?.material === 'segmented-suit') return 'buckle';
    return v?.material === 'nylon' || !v ? 'strap' : 'cloth';
  }
  function gestureClip(f, code) {
    const kind = gear(f), light = f.combat?.moves?.light;
    if (kind === 'servo' || kind === 'link' || kind === 'paw') return kind;
    if (code === 'a') return cutting(light?.tag) ? 'draw' : 'cloth';
    if (code === 'u') {
      if (f.visual?.outfit === 'cards') return 'card';
      if (cutting(light?.tag)) return 'draw';
      if (['psychic','emp','cloak','observe'].includes(f.combat?.moves?.utility?.tag)) return 'link';
    }
    return code === 'c' ? 'cloth' : kind;
  }
  function wetFloor(s) {
    return !!s.stage && root.CQC_OPTIQUE_MATIERES?.wet?.(s.stage);
  }
  function support(f) {
    return root.CQC_APPUIS?.get?.((f.uid || 'core__' + f.id) + ':' + (f.costume || 'original'))?.rig?.[6];
  }
  function rolls(rig) {
    return rig?.skates || rig?.propulse?.wheel || rig?.metal?.legs?.some(l => l.axles);
  }
  function stepClip(f, wet, rig, contact) {
    if (contact?.mask) {
      if (wet) return 'drain';
      return /(?:__mk[23]_mgs4|__dwarf_gekko_mgs4|__fenrir_mgr)$/.test(f.uid) ? 'bearing' : 'shoe';
    }
    const kind = gear(f);
    return kind === 'servo' || rig?.metal ? 'tread' : wet ? 'wet' : kind === 'paw' ? 'paw' : 'step';
  }
  function launchStep(f, wet) {
    return wet ? 'spray' : gear(f) === 'servo' ? 'spring' : 'jump';
  }
  function landing(f, wet, knockedDown = false) {
    const rig = support(f);
    if (glides(f, rig)) return 'skid';
    if (wet) return 'soak';
    if (gear(f) === 'servo' || rig?.metal) return knockedDown ? 'crash' : 'tread';
    return knockedDown ? 'fall' : 'land';
  }
  // Choose one physical accent per performer and performance. Rank strong
  // actions and held poses above bridges. Keep the final fall for the KO.
  const emphasis = {a:36, u:30, g:19, w:16, c:14, h:10};
  const principal = new WeakMap();
  function accent(track, f, type, extra, ritual) {
    let cue = principal.get(track);
    if (cue?.extra === extra) return cue;
    let score = -Infinity;
    for (const beat of track) {
      const code = beat.code;
      if (type === 'ko' ? code !== 'k' : !emphasis[code]) continue;
      const span = beat.end - beat.start;
      const age = code === 'k' ? beat.start : ritual.accentFrame(f, beat, beat === track.at(-1) ? extra : 0);
      // Let the round panel and the decisive hit breathe.
      const cost = type === 'intro' ? (Math.abs(age - (45 + extra)) < 7 ? 30 : 0) :
        type !== 'provocation' && age < 18 ? 42 : 0;
      const weight = (emphasis[code] || 0) + span - cost;
      if (weight > score) { score = weight; cue = {age, code, extra}; }
    }
    if (cue) principal.set(track, cue);
    return cue;
  }
  function performanceCue(s, p, screen) {
    const ritual = root.CQC_RITUELS_MATCH;
    const pose = s.phase === 'fight' ? null : ritual?.stageCue?.(s,p);
    const age = pose ? pose.age : root.CQC_PROVOCATION?.age(s,p);
    if (!Number.isFinite(age)) return;
    const type = pose ? pose.type : 'provocation';
    const track = ritual?.accentFrame && ritual.beats(p.f,type);
    if (!track) {
      if (type === 'provocation' && !age) play('link', screen(p.x), p.slot, s.frame, 'detail');
      return;
    }
    const cue = accent(track, p.f, type, type === 'intro' && s.round === 1 ? 10 : 0, ritual);
    // Keep the existing connection click on a long taunt, but never
    // layer it on top of a gesture in the first twelve ticks.
    if (!age && type === 'provocation' && (root.CQC_COMBAT_SPRITES?.strideEnabled?.() === false ||
        cue?.age >= 12 && gestureClip(p.f, cue.code) !== 'link')) {
      play('link', screen(p.x), p.slot, s.frame, 'detail');
    }
    if (age !== cue?.age || root.CQC_COMBAT_SPRITES?.strideEnabled?.() === false) return;
    if (cue.code === 'k' && !p.onGround) return; // the airborne landing owns this fall
    const clip = cue.code === 'k' ? (wetFloor(s) ? 'soak' : gear(p.f) === 'servo' ? 'tread' : 'fall') :
      cue.code === 'w' && !glides(p.f, support(p.f)) && gear(p.f) !== 'servo' ? stepClip(p.f, wetFloor(s)) :
      gestureClip(p.f, cue.code);
    play(clip, screen(p.x), p.slot, s.frame, 'detail');
  }
  // Visible aim is keyed to the live attack. A pause, interruption or tag
  // cannot leave a future lock playing on an independent audio timer.
  function windup(p, screen, frame) {
    const a = p?.attack, m = a?.def;
    // Sample the frame before the release. A valve may actually empty the
    // gauge, so its value after activation cannot identify a dry cycle.
    if (m?.kind === 'recover' && a.t + 1 === m.startup && Number.isFinite(p.r) &&
        p.f.combat.resource?.kind === 'heat') pressure(p, frame, p.r, m.restore || 28);
    if (!m?.telegraph || a.activated || p.hit || p.life <= 0 || a.t >= m.startup) return;
    const early = m.startup >= 30 && a.name !== 'super' && a.t === Math.floor(m.startup / 3);
    const lock = a.t === (root.CQC_VISEE?.verrou(m.startup) ?? m.startup - clamp(Math.round(m.startup * .2), 6, 11));
    if ((!early && !lock) || heard.get(a) === a.t) return;
    heard.set(a, a.t);
    // Some rail-tagged shots use an ordinary scope and rifle in the atlas.
    const family = m.kind === 'melee' ? 'blade' : launch(null, p, m);
    const hand = m.kind === 'melee' && root.CQC_TRANCHANT?.material?.(p.f, a.name, m.tag, p.face);
    const clip = blunt(hand) ? early ? 'cloth' : 'strap' :
      hand === 'claw' ? early ? 'cloth' : 'skid' :
      family === 'blade' ? early ? 'draw' : 'steel' :
      family === 'rail' || family === 'spark' ? early ? 'winding' : 'coil' :
      family === 'beam' || family === 'rocket' ? early ? 'winding' : 'lock' :
      early ? 'sight' : 'sear';
    play(clip, screen(p.x), p.slot, frame, 'detail');
  }
  function burstClip(f) {
    if (f.kind === 'smoke-cloud') return 'mist';
    switch (f.tag) {
      case 'wire': case 'snare': return 'bolt';
      case 'tranq': case 'decoy': return 'disperse';
      case 'emp': return 'emp';
      case 'fire': return 'jet';
      case 'drone': case 'barricade': return 'debris';
      case 'puppet': return 'pulse';
      default: return 'blast';
    }
  }
  function strike(tag, amount, metal, edge, vest) {
    const round = tag === 'ballistic' || tag === 'precision' || tag === 'rail' || tag === 'bolt';
    if (metal) return edge ? 'clash' : round ? 'spall' : 'plating';
    if (edge) return 'cut';
    if (round) return vest ? 'vest' : 'snap';
    if (tag === 'tentacle') return amount >= 800 ? 'wrap' : 'grip';
    if (tag === 'hoof') return 'hoofbeat';
    if (tag === 'metal') return 'plating';
    if (tag === 'cold') return 'frost';
    if (tag === 'mist' || tag === 'swarm' || tag === 'fire') return 'disperse';
    if (tag === 'tranq' || tag === 'card') return 'puncture';
    if (tag === 'electric' || tag === 'laser') return 'discharge';
    return amount >= 800 || tag === 'grapple' ? 'slam' : 'hit';
  }
  function contactClip(e, p, target, contact, armoured, projectile) {
    const tag = e.tag, visual = target.f.visual;
    const metal = armoured || contact?.metal || hard(target) || visual?.kind === 'cyborg' ||
      visual?.material === 'metal' || visual?.outfit === 'cyborg';
    const held = cutting(tag) && !projectile && !contact?.projectile && p.f.combat.moves[e.slot]?.kind === 'melee' &&
      root.CQC_TRANCHANT?.material?.(p.f, e.slot, tag, p.face);
    const edge = (cutting(tag) && !blunt(held)) ||
      tag === 'shuriken' || tag === 'boomerang' ||
      (tag === 'ballistic' && knives.some(k => (!k.q || k.q.dead) && (!projectile || !k.q || k.q === projectile) &&
        k.slot === e.slot && (k.q?.owner ?? k.owner) === e.actor));
    if (tag === 'rocket') {
      // The launcher may have tagged out before its missile reached the body.
      const id = projectile?.def?.id ?? p.f.combat.moves[e.slot]?.id;
      return root.CQC_PASS18_VFX_CATALOG?.versusMoveEffects?.[id]?.effect === 'rocket-arm' ? 'plating' : 'blast';
    }
    return strike(tag, e.amount, metal, edge, visual?.material === 'armor' || visual?.material === 'segmented-suit');
  }
  function floorContact(s, q, screen) {
    // Both Pass8 and the separate Chaff adapter clamp a bouncing centre
    // ten units above the floor. Ignore the last sub-unit settling motion.
    if (!(q.def.gravity || q.kind === 'chaff') || q.y !== (root.CQCCombat048Pass8?.FLOOR ?? 568) - 10 ||
        !(q.vy < -.8) || heard.get(q) === q.age) return;
    heard.set(q, q.age);
    const wet = s.stage && root.CQC_OPTIQUE_MATIERES?.wet?.(s.stage);
    play(wet ? 'splash' : 'rebound', screen(q.x), q.owner, s.frame, 'detail');
  }

  const pending = new Map(), expiring = new Set(), knives = [];
  const losses = new WeakMap();
  let airborne = new WeakMap();
  let canisters, heard = new WeakMap();
  let lastState, lastFrame, phase, feet = new WeakMap();
  function versus(s, camera) {
    if (lastState === s && lastFrame === s.frame) return;
    if (s !== lastState || s.frame < lastFrame) {
      silence();
      pending.clear();
      expiring.clear();
      knives.length = 0;
      canisters = undefined;
      heard = new WeakMap();
      airborne = new WeakMap();
      phase = null;
      lastState = s;
    }
    lastFrame = s.frame;
    const engage = phase === 'intro' && s.phase === 'fight';
    phase = s.phase;
    if (engage) play('engage', 640, 0, s.frame, 'action');
    // The banner changes to COMBAT at 45. Controls open only at zero.
    if (s.phase === 'intro' && s.phaseT === 45) play('slide', 640, 0, s.frame, 'detail');
    let view;
    const screen = x => camera && context?.state === 'running' && enabled() ? (view ||= camera(s)).toX(x) : x;
    const actor = i => i === 1 ? s.b : s.a;
    const fire = (q, p, move) => {
      // A point-blank reflection already belongs to the defender here.
      const out = q?.reflections ? null : q, clip = launch(out, p, move);
      // A gala knife still has a ballistic tag. Retain its identity through
      // reflection or a team switch, even when it hits on the release tick.
      if (clip === 'blade' && move?.tag === 'ballistic') knives.push({q, slot:move.slot, owner:p.slot});
      play(clip, screen(out ? out.x - out.vx : p.x), p.slot, s.frame, 'action');
    };
    // A volley is registered in one tick. Keep the actual delayed round
    // through its first tick so even a point-blank collision makes one sound.
    for (const [q, p] of pending) {
      if (q.age === 1) fire(q, p, q.def);
    }
    pending.clear();
    // Only a cloud or jet running its full lifetime dissipates here.
    // Impacts, parries, round changes and off-screen removals have their
    // own ending. A sustained stream gets a single tail on its last wisp.
    for (const q of expiring) {
      if (s.phase !== 'fight' || !q.dead || q.life !== 0 || Object.keys(q.hitTargets || {}).length ||
          s.projectiles.some(n => n.owner === q.owner && n.burstId === q.burstId && n.def === q.def)) continue;
      const x = screen(q.x);
      if (x >= 0 && x <= 1280) play('disperse', x, q.owner, s.frame, 'detail');
    }
    expiring.clear();
    for (const q of s.projectiles) {
      if (q.delay > 0) continue;
      if (q.age === 0) {
        pending.set(q, root.CQC_P74_TEAMS?.owner(s,q) || actor(q.owner));
        continue;
      }
      if (q.life === 1 && ['fire','swarm','mist','cold'].includes(q.def.tag)) expiring.add(q);
      floorContact(s, q, screen);
    }
    if (s.pass7Chaff) for (const q of s.pass7Chaff.grenades) floorContact(s, q, screen);
    // A device triggered immediately on arming is already gone. Its
    // detonation, release or plume is then the only sound on this tick.
    if (s.traps) for (const tr of s.traps) {
      if (tr.age !== tr.arm || tr.dead || heard.get(tr) === tr.age) continue;
      heard.set(tr, tr.age);
      const signal = ['drone','decoy','puppet'].includes(tr.def.tag) ? 'lock' : 'sear';
      play(signal, screen(tr.x), tr.owner, s.frame, 'detail');
    }

    // Events and contact drawings have the same ordering, including
    // simultaneous hits. Consume each drawing once without marking it.
    let hit = s.fx.length;
    while (hit && s.fx[hit - 1].t === s.fx[hit - 1].max) hit--;
    let ring = hit, projectile;
    const point = f => root.CQC_IMPACTS?.point?.(f) || f;
    const nextHit = () => {
      projectile = undefined;
      while (hit < s.fx.length) {
        const f = s.fx[hit++];
        if (f.kind !== 'hit' && f.kind !== 'guard') continue;
        projectile = root.CQC_IMPACTS?.round?.(f);
        return point(f);
      }
    };
    const nextRing = () => {
      while (ring < s.fx.length) {
        const f = s.fx[ring++];
        if (f.kind !== 'ring' || (f.tag !== 'counter' && f.tag !== 'shield')) continue;
        // A buff can draw another ring immediately before a real contact.
        const marker = root.CQC_IMPACTS?.point;
        const mark = marker ? marker(f) : f;
        if (mark) return mark;
      }
    };
    const burst = [];
    for (let i = hit; i < s.fx.length; i++) {
      const f = s.fx[i];
      if (f.kind !== 'blast' && f.kind !== 'smoke-cloud') continue;
      burst.push(f);
      const x = screen(f.x);
      play(burstClip(f), x, f.owner ?? (x > 640 ? 1 : 0), s.frame, 'action');
    }
    let first = s.events.length;
    while (first && s.events[first - 1].frame === s.frame) first--;
    let broken = -1, armored = -1, shock = -1, shooter, spent;
    for (let i = first; i < s.events.length; i++) {
      const e = s.events[i], target = actor(e.target), team = s.teams?.[e.actor];
      const support = team?.assist?.actor, a = support?.attack;
      let p = a && a.name === e.slot && a.t === a.def.startup ? support : actor(e.actor);
      if (team && e.actorId) p = team.members?.find(m => m.actorId === e.actorId) || p;
      else if (team && e.type === 'activate' && e.name) {
        // At a trade or bell the attack may be gone. A shared move name
        // does not identify a teammate. Action tick one is the start tick.
        p = team.members?.find(m => {
          const move = m.f.combat.moves[e.slot];
          return move?.name === e.name && move.kind === e.kind && m.lastStarted === e.slot &&
            m.lastOffense + move.startup === s.frame + 1;
        }) || p;
      }
      let name = gestures[e.type], x = e.x ?? p.x;
      // A volatile attack spends life at release. Its detonation already
      // includes that transient. A later victim keeps the real contact.
      if (e.type === 'selfDamage' && spent !== undefined && e.actor === spent) continue;
      if (e.type === 'jump') name = launchStep(p.f, wetFloor(s));
      // The end of the round cancels the queued replacement in teams.
      if (e.type === 'knockoutPending' && s.phase === 'roundEnd') continue;
      if (e.type === 'roundEnd') {
        if (s.roundWinner < 0) name = 'tie';
        else if (s.timerStart > 0 && !s.timer) {
          // A hit on the last tick still takes precedence over the clock.
          // In teams an eliminated point fighter may have a live reserve.
          const side = 1 - s.roundWinner;
          if (root.CQC_P74_TEAMS?.alive?.(s, side) ?? actor(side).life > 0) name = 'timeout';
        }
      }
      if (e.type === 'start' && e.slot === 'super') name = 'charge';
      if (e.type === 'activate') {
        const move = p.f.combat.moves[e.slot], tag = move?.tag;
        // Burst allocations immediately follow this activation. A close
        // hit or the bell can remove every round before the audio pass.
        if (e.kind === 'projectile') shooter = p;
        // A simultaneous throw escape has one shared point, no successful grip.
        if (move?.level === 'throw' && s.events.some(v => v.frame === s.frame && v.type === 'throwTech')) continue;
        if (e.kind === 'melee') {
          if (tag === 'volatile') spent = e.actor;
          const broad = e.slot === 'heavy' || e.slot === 'super' || (cutting(tag) && move.startup >= 16);
          name = motion(p.f, e.slot, tag, p.face, broad);
        }
        if (e.kind === 'mobility') name = tag === 'psychic' ? 'pulse' : 'dash';
        if (e.kind === 'parry') name = 'latch';
      }
      if (e.type === 'recover' || e.type === 'reload') {
        const previous = s.events[i - 1];
        const slot = previous?.type === 'activate' && previous.actor === e.actor ? previous.slot : p.attack?.name;
        name = resupply(p, e.type, slot, s.frame);
      }
      if (e.type.startsWith('buff:')) name = e.type === 'buff:cloak' ? 'mist' : 'scan';
      if (e.type === 'heal' && p.attack?.def.kind === 'heal') name = 'heal';
      if (e.type === 'drowsy' && e.gauge >= 100) { name = 'mist'; x = target.x; }
      if (e.type === 'trapPlaced') {
        const trap = s.traps?.find(t => t.age <= 1 && t.owner === e.actor && t.def.slot === e.slot);
        x = trap?.x ?? e.targetPosition ?? x;
      }
      if (e.type === 'trapRecall') name = e.recalled ? 'latch' : 'denied';
      if (e.type === 'return' || e.type === 'ricochet') {
        name = e.type === 'return' ? 'arc' : 'ricochet';
        x = s.projectiles.find(q => q.id === e.id)?.x ?? x;
      }
      if (e.type === 'projectile' && !e.index) {
        const q = s.projectiles.find(q => q.id === e.id);
        const owner = q && !q.reflections && root.CQC_P74_TEAMS?.owner(s,q) ||
          (shooter?.slot === e.actor ? shooter : p);
        fire(q, owner, q?.def || owner.f.combat.moves[e.slot]);
      }
      if (e.type === 'reflect' || e.type === 'parry' || e.type === 'barrier' ||
          e.type === 'projectileDestroyed' || e.type === 'throwTech') {
        const mark = nextRing();
        x = mark?.x ?? x;
        if (e.type === 'parry' && mark?.projectile) name = 'intercept';
      }
      if (e.type === 'trapDestroyed') x = nextHit()?.x ?? x;
      if (e.type === 'chaffProjectile') {
        const q = s.pass7Chaff?.grenades.find(q => q.id === e.id);
        if (q) x = q.x - q.vx;
      }
      // Pass7 mutates the capsule, then filters the array. Its previous
      // list still holds the exact interception point for this tick.
      if (e.type === 'chaffDestroyed') x = canisters?.find(q => q.id === e.id)?.x ?? x;
      if (e.type === 'chaffElectronics') {
        // The cloud can reach a machine well after its initial spread.
        if (!s.events.some(a => a.frame === s.frame && a.type === 'chaffDispersed' && a.actor === e.actor)) {
          play('jam', screen(target.x), e.actor, s.frame, 'detail');
        }
      }
      if (e.type === 'emp' || e.type === 'shock') {
        shock = e.target;
        if (burst.some(f => f.tag === 'emp')) name = null;
      }
      // Blocking produces both block and damage. A guard break replaces the guard.
      if (e.type === 'guardBreak') broken = 1 - e.actor;
      if (e.type === 'armor' || e.type === 'reactive') armored = e.actor;
      if (e.type === 'damage') {
        const mark = nextHit();
        const reserve = s.teams?.[e.target]?.assist?.actor;
        const body = reserve?.lastHit === s.frame && (target.lastHit !== s.frame ||
          Math.abs(mark?.x - reserve.x) < Math.abs(mark?.x - target.x)) ? reserve : target;
        x = mark?.x ?? body.x;
        const parts = root.CQC_MACHINES_DEGATS?.condition(body);
        const lost = parts ? Object.values(parts).filter(part => part.broken).length : 0;
        const fracture = lost > (losses.get(body) || 0);
        if (parts) losses.set(body, lost);
        if (fracture) name = 'debris';
        else if (e.blocked) name = broken === e.target ? 'breach' : 'guard';
        else if (shock !== e.target && !burst.some(f => f.tag === e.tag && !mark?.projectile)) {
          const source = mark?.actorId && s.teams?.[e.actor]?.members?.find(a => a.actorId === mark.actorId);
          name = contactClip(e, source || p, body, mark, armored === e.target, projectile);
        }
        broken = armored = shock = -1;
      }
      if (['disarm','emp','shock','signature'].includes(e.type)) x = target.x;
      if (name) play(name, e.type === 'roundEnd' ? 640 : screen(x), e.actor, s.frame, 'action');
    }
    canisters = s.pass7Chaff?.grenades;
    for (let i = knives.length - 1; i >= 0; i--) {
      const q = knives[i].q;
      if (!q || q.dead || !s.projectiles.includes(q)) knives.splice(i, 1);
    }
    if (s.phase === 'fight') {
      windup(s.a, screen, s.frame);
      windup(s.b, screen, s.frame);
      if (s.teams) for (const team of s.teams) windup(team.assist?.actor, screen, s.frame);
    }
    for (const p of [s.a, s.b]) {
      performanceCue(s, p, screen);
      // A decisive hit freezes simulation height. The same presentation
      // curve as the renderer owns the one subsequent contact.
      const falling = s.phase === 'roundEnd' && !p.onGround && root.CQC_RITUELS_MATCH?.fallY;
      const last = airborne.get(p);
      if (falling && last === undefined && s.phaseT < 90) continue;
      const down = p.onGround || falling &&
        falling(p, 90 - s.phaseT, root.CQC_COMBAT_SPRITES?.strideEnabled?.() === false) >= 568;
      if (!down) {
        const air = last || {speed:0};
        if (!last) airborne.set(p, air);
        air.frame = s.frame;
        air.speed = Math.max(air.speed, p.vy || 0);
        if (p.hit > 0) air.hurt = true;
        feet.delete(p);
      } else if (airborne.delete(p) && last.frame === s.frame - 1 && !(falling && s.phaseT === 90)) {
        const heavy = !falling && last.hurt && last.speed >= 5;
        play(landing(p.f, wetFloor(s), heavy), screen(p.x), p.slot, s.frame, 'action');
      }
    }
  }

  // First supporting exposure of the authored loops. Compare sole
  // separation in the lower 7% of each supplied cell, in both directions.
  // Most two- and three-cell clips land on their last drawing. Four cells
  // usually plant on 0 and 2. Exceptions use the sheet digest prefix.
  const firstPlant = new Map([
    ...[
      '015d912d4c4d','0381b18e0af1','05bda3f18fd2','0601615c0262','0f59a7bbed8c','11c8f0f23509','125dcab87870',
      '134d2f8b8f9b','15187c64716a','15a6780e376a','1694b29eb3e0','1a019f83e15d','1d4c482b9959','1e231571c7a0',
      '1ee402a07c55','1f756a76e71e','203c72cd7027','22cfdc4911cf','234307355fa4','239daa3b81a3','24de7fa13230',
      '257627c580a3','26a9070c8d49','26efc2fb8e21','274e84705227','2afccc5b0196','2bb00687c998','2e07beb6d104',
      '2f6404830fbe','3094d6adffc8','3210015d66c7','34a8e81701e5','358d291609e5','35a293608d55','35c689862af3',
      '38577f7d62f1','3b2a48e1b10b','3e706014825a','3e94673c0ae0','3fdc2ecba40e','400572355e5d','463c4420665a',
      '464fb68e4961','46cfafb2904b','47bc643e02bc','48a35b439f97','49a123fa4938','4ef08405e728','5090d3862411',
      '5406b224419d','56273e0bcf80','587c8d0b1d5a','5906a011525f','5b411139ba77','5b806dd01757','5c99745fccf3',
      '5ec6cf0b5c39','61a4f6f2a9e3','6296f6c3179c','64702b470047','64ffce698e44','68bb841f4ecb','6a7e73a072bc',
      '6af27a78052d','6b6192c09a3c','7100ca8fef4b','74e452e384dc','758e36ab0039','762e3826e68d','771b83f4dccf',
      '7b5067c0bf38','7b602344d0c0','7bc089f503fe','7ca99d3e30ee','7ce453f15180','7d00a2462358','7f3979cf45b9',
      '80665e2b86c0','8080e520a45c','828b56968440','839db9530bef','83dcdd149a80','84eeafe2ea71','879f1045c71f',
      '89e769d7f1ec','8a2954582849','8bd45e0e75df','8e212af4e4b4','8fceb1036246','903cd3de49b8','90c38c69cbf6',
      '9133145de976','932014aaf186','94be1b317aaf','952bf9560c8d','95a643e5245b','96d300f6baa2','976217ebca8c',
      '976b7e210928','9c27da79b6ed','9dfc24fd6432','a15ba9764227','a2293a46db82','a232b76a4672','a42b7509f9a8',
      'a497dae87d34','a543bf4e51a4','a585dd685cc8','a5fade3ec473','a67b9f8f7c42','a7e3e38f0c40','a81ccbf59345',
      'a875aa8ff45f','a89faf67fe47','a8c40ced6218','a937fb159150','ac9600513ee2','ad8d4bf1cd0d','af06132b07cc',
      'b438e989dddd','b5a6b7b5cefa','b693e52340a9','b74d420ee71c','bb00190fefe8','bbac469531d2','c08544e3cc24',
      'c0984e12ed10','c0e8c769837f','c2a1162666f0','c2a54d143895','c2be636b8278','c33feb64a23e','c387fb57acef',
      'c394b151af92','c48496a63208','c54920f293b3','c59dc21b716f','c59f939d4d87','c7448eb7cc85','c7d21aebb130',
      'c832468ebff8','c89a03619c6b','cafa75e04b05','cc9a81549805','cd0e97e59efd','ce332ba60a1d','ce87f0513f74',
      'd25ab9c93683','d2844543e421','d2a80c15f749','d355af0724b6','d56408738614','d68afeec7325','d82559d99aaf',
      'd962c29a17ec','d9fccc064d07','de96b58187d0','dfc362ef4d5a','dfdfb1e05d5f','e1b8b28f0f82','e1d11c273ab0',
      'e310c4541905','e499e7e077f3','e5c24a6f08ef','e85a7bc39b61','ea144ad9dd06','eb3b7742c9db','ecd2363f3efa',
      'ecfebaed8b45','edeedc32e5ec','edf5dbe26b7f','f00e78be328d','f04f79e8bcf9','f0f5ea9a94f5','f40a30e1a421',
      'f718c9be5fb3','f9f4d6a7a930','fbbb2d0c6bd3','fc66f09e2f88','fd3ce400ccea',
    ].map(key => [key, 0]),
    ...[
      '1da1aedda991','281f21a9df4f','2e901e61c7ff','3632a5125c82','3715649a2b61','3d4d191df2e7','3df08a310151',
      '5350d15150f7','5edf849d7b95','6be344af8ae4','72c67503a04f','80c0fcc1d4e9','8b384d409534','9e8602874534',
      'a79234c9f008','aa899275d276','ac6b37ff0f9d','b3896cbcebac','c3b2c9c6270c','d25cf68b7d74','f4a48ad0e147',
      'fa789c1dfbdc','fe6e8bf17048',
    ].map(key => [key, 1]),
  ]);
  // A registered walking rig reports continuous travel. Other clips use
  // the renderer's local exposure, independent of global time and speed.
  const exposed = new WeakMap(), plants = new WeakMap();
  function plantIndex(clip) {
    const n = clip?.frames?.length;
    if (!clip?.loop || !(n >= 2)) return;
    let offset = plants.get(clip);
    if (offset === undefined) {
      offset = firstPlant.get(clip.frames[0].sha256?.slice(0,12)) ?? (n >= 4 ? 0 : n - 1);
      plants.set(clip, offset);
    }
    return offset;
  }
  function markFoot(motion, clip, time, index) {
    if (!motion || !Number.isFinite(time) || !Number.isInteger(index)) return;
    const offset = plantIndex(clip);
    if (offset === undefined) return;
    const n = clip.frames.length;
    const turn = Math.floor(Math.floor(time * clip.fps) / n);
    exposed.set(motion, Math.floor((turn * n + index - offset) / (n >= 4 ? n / 2 : n)));
  }
  const supports = [null, {mask:1}, {mask:2}, {mask:3}];
  function markSupport(motion, mask) {
    if (motion && supports[mask]) exposed.set(motion, supports[mask]);
  }
  function planted(prior, now) {
    // Removing a support (3 to 1) is a lift, not another strike. When
    // drawing falls behind, two fresh supports share one metal impact.
    if (now?.mask) return prior?.mask && (now.mask & ~prior.mask);
    return !prior?.mask && now !== prior;
  }
  function contactAt(motion) {
    const bounds = root.CQC_COMBAT_SPRITES?.strideBounds?.(motion);
    if (!bounds) return exposed.get(motion);
    if (bounds.limbs?.length && Number.isFinite(bounds.phase)) return Math.floor(bounds.phase * 2);
  }
  function glides(f, rig) {
    return rolls(rig) || /^(?:core__)?(?:cunningham|fatman)$/.test(f.uid || f.id) ||
      f.uid === 'pass19__slider_mgr' || f.visual?.species === 'bird' || f.visual?.outfit === 'hologram';
  }
  function foot(s, p, px, motion) {
    const contact = contactAt(motion);
    if (contact === undefined || s.phase !== 'fight' || !p.onGround || p.hit || p.cool ||
        p.attack || p.block || p.blockstun || p.crouch || !p.vx || p.life <= 0 ||
        p.y < (root.CQCCombat048Pass8?.FLOOR ?? 568)) {
      feet.delete(p);
      return;
    }
    const prior = feet.get(p), x = motion.worldX;
    feet.set(p, {contact, x, face:p.face, frame:s.frame});
    if (!prior || prior.face !== p.face || s.frame <= prior.frame || s.frame - prior.frame > 15 ||
        !planted(prior.contact, contact) || Number.isFinite(x) && (x - prior.x) * p.vx <= 0) return;
    const rig = support(p.f);
    if (glides(p.f, rig) || root.CQC_COMBAT_SPRITES?.strideEnabled?.() === false) return;
    play(stepClip(p.f, wetFloor(s), rig, contact), px, p.slot, s.frame, 'detail');
  }

  const finales = {
    aim:'latch', volley:'scatter', impact:'slam', approach:'dash', grapple:'grab', fall:'land',
    stun:'spark', disarm:'latch', restrain:'grab', extract:'dash', dash:'dash', crosscut:'cut',
    freeze:'mist', sheath:'latch', mark:'scan', steady:'latch', shot:'sniper', lift:'swing',
    orbit:'pulse', crush:'slam', drop:'land', plant:'latch', retreat:'dash', blast:'blast',
    lock:'scan', barrage:'cannon', core:'spark', shutdown:'debris', flank:'dash', confirm:'hit',
    deal:'card', chain:'spin', costlock:'latch', discard:'card', ignite:'spark', sweep:'swing',
    inferno:'jet', embers:'mist', fracture:'breach', shatter:'debris', mist:'mist', bait:'scan',
    arm:'latch', trigger:'pistol', secure:'latch', charge:'charge', arc:'spark', overload:'emp',
    stalk:'step', pounce:'swing', takedown:'slam', howl:'pulse', scan:'scan', disable:'emp',
    focus:'scan', distort:'pulse', release:'swing', counter:'parry', throw:'throw', advance:'dash',
    jam:'emp', repair:'heal', place:'latch', lure:'scan', prepare:'latch', contact:'hit',
    move:'dash', engage:'engage', brace:'plating', clear:'latch', deploy:'throw', disperse:'emp',
    support:'heal', guard:'guard'
  };
  // Poses, rests, settling and fades let the preceding sound decay naturally.
  const accents = {
    cqc:{volley:'swing', engage:'grab', prepare:'swipe'}, blade:{contact:'cut', prepare:'blade'},
    ballistic:{shot:'pistol', release:'rifle'}, sniper:{release:'sniper', engage:'scan'},
    mechanical:{volley:'cannon', impact:'plating'}, beast:{volley:'swipe'}, psychic:{release:'pulse'},
    explosive:{shot:'grenade', release:'rocket', impact:'blast'}
  };
  let scene, beat;
  function finisher(next) {
    const phases = next.fin.phases;
    const index = Math.min(phases.length - 1, Math.floor(next.frame / next.duration * phases.length));
    if (next === scene && beat === index) return;
    scene = next;
    beat = index;
    const stage = phases[index];
    play(accents[next.fin.family]?.[stage] || finales[stage], next.winner ? 745 : 535);
  }

  // Arsenal and the standalone missions use different clocks. Follow the
  // objects themselves, including cancelled warnings and reflected rounds.
  const noticed = new WeakSet(), released = new WeakSet(), redirected = new WeakSet();
  const impacts = {shield:'guard', hit:'plating', destroy:'debris', player:'slam', parry:'parry'};
  const attacks = {
    beam:'beam', stomp:'slam', sweep:'swing', flame:'jet', shot:'cannon', volley:'rocket',
    'blade-sweep':'blade', 'leg-stomp':'slam', 'missile-explosion':'blast', 'ground-wave':'slam',
    'core-wave':'spark', 'core-zone':'blast', 'core-laser':'beam', 'laser-zone':'beam',
    rail:'rail', plasma:'beam', wave:'spark', line:'beam', zone:'blast', tail:'swing', shock:'spark', ram:'slam'
  };
  let previous;
  function plateSound(kind, s, part) {
    // The autonomous rooms already know the exact socket at collision.
    // Replace the generic plate cue, never stack a second damage observer.
    let name = impacts[kind];
    if (s && (kind === 'hit' || kind === 'destroy')) {
      if (s.boss === 'kodoque' || s.boss === 'chaioth') {
        if (kind === 'destroy') name = s.body > 0 ? 'splinters' : 'debris';
        else if (s.boss === 'chaioth' && s.phase === 2 && part === 1) name = 'jam';
        else name = 'breach';
      } else if (s.stats) {
        if (kind === 'destroy') name = 'shear';
        else if (s.boss === 'grad' && (part === 0 || !s.batteryOpen && s.shield > 0)) name = 'guard';
        else name = 'clash';
      }
    }
    return name;
  }
  function impact(kind, x, s, part) {
    play(plateSound(kind, s, part), x);
  }
  function arsenal(s) {
    // Observe the completed step, including every round of a skipped burst.
    if (s.paused || previous?.s === s && previous.tick === s.tick) return;
    const p = s.player, boss = s.boss, id = s.def.id;
    const old = previous?.s === s && previous.tick < s.tick ? previous : null;
    previous = {s,tick:s.tick, target:s.target, shots:s.stats.shots, reloads:s.stats.reloads, air:p.y<598,
      rations:p.rations, dash:p.dashCd, action:boss.actionCd, lock:boss.lock, blocked:s.stats.blocked,
      parry:p.parryCd, interrupts:s.stats.interrupts, destroyed:s.stats.destroyed, transition:s.transition,
      unit:s.unit, nuke:s.nuke, launch:s.launch, terminal:s.terminal, terminalCue:old?.terminalCue};
    // Query the same selected part as damagePart. A new target, an
    // unpowered part and a destroyed plate do not make a closing noise.
    const engine = root.ArsenalEngine;
    if ((id === 'rex' && s.target === 1 || id === 'ray_mgR' && s.target === 2 ||
         id === 'grad' || id === 'chrysalis' && s.target < 4) &&
        engine?.baseUnlocked?.(s, s.target)) previous.open = engine.isUnlocked(s, s.target);
    if (!old) { silence(); play('engage'); return; }
    let camera;
    const cue = (name, x, side = 0, frame = s.tick, detail = false) => {
      if (!name || !enabled() || !context || root.document.hidden) return;
      camera ||= root.CQC_PASS28_ARSENAL_PRESENTATION?.camera(s) || {tx:0,zoom:1};
      play(name, x * camera.zoom + camera.tx, side, frame, detail ? 'detail' : 'arsenal');
    };
    if (old.shots < s.stats.shots) {
      const kind = s.def.weapon === 'blade' ? 'blade' : p.cd > 18 ? 'rocket' :
        s.def.weapon === 'cards' ? 'card' : 'pistol';
      cue(kind, p.x + 28 * (p.face || 0));
    }
    if (old.reloads < s.stats.reloads) cue('reload', p.x);
    if (old.air !== previous.air) cue(previous.air ? 'jump' : 'land', p.x);
    if (old.dash < p.dashCd) cue('dash', p.x);
    if (old.rations > p.rations) cue('heal', p.x);
    if (old.interrupts < s.stats.interrupts) cue('emp', 610);
    if (old.parry < p.parryCd) cue('latch', p.x);
    if (old.action < boss.actionCd) cue(id === 'grad' ? 'emp' : 'scan', p.x);
    if (id === 'harrier') {
      // A marginal lock oscillates across 90 even on a lightly tapped
      // button. Announce acquisition once until it has really been lost.
      previous.lockAt = old.lockAt;
      if (boss.lock >= 90) {
        if (old.lock < 90 && old.lockAt == null) {
          cue('lock', p.x);
          previous.lockAt = s.tick;
        }
      } else if (old.lockAt != null) {
        previous.lostAt = old.lostAt ?? s.tick;
        if (s.tick - previous.lostAt >= 8) {
          if (previous.lostAt - old.lockAt >= 12 && s.status === 'fight') cue('squelch', p.x, 0, s.tick, true);
          previous.lockAt = undefined;
        }
      }
    }
    if (s.target !== old.target && s.stats.destroyed === old.destroyed) cue('scan', p.x);
    if (s.status === 'fight' && !s.transition && old.target === s.target &&
        previous.open != null && old.open != null && old.open !== previous.open) {
      // Radar and EMP activation and a successful parry already own a cue.
      if (id === 'chrysalis') {
        if (!previous.open) cue('squelch', p.x, 0, s.tick, true);
      } else if (!previous.open || id === 'rex' && !boss.exposure) {
        cue(previous.open ? 'unseal' : 'seal', engine.partPoint(s, s.target)?.x, 1, s.tick, true);
      }
    }

    // Independent countdowns. A temporary stop of the nuclear launch can
    // be followed by a fresh alarm. Terminal progress can also recede.
    if ((!old.nuke && s.nuke) || (old.launch > 600 && s.launch <= 600)) cue('siren', boss.x, 1);
    if ((old.nuke > 180 && s.nuke > 0 && s.nuke <= 180) || (old.launch > 180 && s.launch <= 180)) cue('warning', boss.x, 1);
    if (old.terminal < 15 && s.terminal >= 15 && s.tick - (old.terminalCue ?? -60) >= 45) {
      previous.terminalCue = s.tick;
      cue('pin', 610, 0, s.tick, true);
    }
    if (s.unit > old.unit) cue('relay', boss.x, 1, s.tick, true);
    if (old.transition && !s.transition) cue(id === 'dwarf_swarm' ? 'swarm' : id === 'walker_column' ? 'tread' : 'piston', boss.x, 1);
    for (const cloud of s.clouds) {
      if (!noticed.has(cloud)) {
        noticed.add(cloud);
        cue('vent', cloud.x, 1, s.tick, true);
      }
      if (cloud.t < 195 && !released.has(cloud)) {
        released.add(cloud);
        cue('mist', cloud.x, 1);
      }
    }
    for (const e of s.events) {
      if (!noticed.has(e)) {
        noticed.add(e);
        cue('warning', e.from.x, 1);
        if (e.vehicleWeapon === 'harrier-cannon') cue('turbine', e.from.x, 1, s.tick, true);
      }
      if (e.age < e.warn || e.vehicleWeapon || e.kind === 'volley' || released.has(e)) continue;
      released.add(e);
      // A grounded hit also creates a player flash below. It owns the
      // transient at the pilot; a missed stomp still sounds at the foot.
      if (e.kind === 'stomp' && e.hit && s.fx.some(f => f.kind === 'player' && !released.has(f))) continue;
      cue(attacks[e.kind], e.kind === 'stomp' ? e.x : e.from.x, 1);
    }
    let returned = false;
    for (const b of s.bullets) {
      if (b.owner === 'player') {
        if (b.sources && !redirected.has(b)) { redirected.add(b); returned = true; }
        if (b.kind === 'rocket' || b.kind === 'missile' || b.kind === 'shell') (previous.heavy ||= []).push(b);
        continue;
      }
      // A fan of pellets shares one source list. Each vehicle round has its
      // own tick. px is still the muzzle on the release tick and the next.
      const shot = b.vehicleWeapon ? b : b.sources;
      if (!shot || released.has(shot)) continue;
      released.add(shot);
      const age = Math.max(0, s.tick - (b.releaseTick ?? s.tick) - 1);
      const clip = b.kind === 'shell' ? 'cannon' : b.kind === 'missile' ? 'rocket' : 'rifle';
      cue(clip, age ? b.px - age * b.vx : b.px, 1, b.releaseTick);
    }
    for (const f of s.fx) {
      if (released.has(f)) continue;
      released.add(f);
      let name = impacts[f.kind];
      if (f.kind === 'hit') {
        // The break supersedes the last hit at that exact socket.
        if (s.fx.some(d => d.kind === 'destroy' && !released.has(d) && d.x === f.x && d.y === f.y)) continue;
        if (s.def.weapon === 'blade') name = 'steel';
        if (old.heavy?.some(b => b.t === 0 && b.revision === s.revision &&
            Math.hypot(f.x-b.x, f.y-b.y) <= f.r + Math.hypot(b.vx,b.vy))) name = 'blast';
      } else if (f.kind === 'parry' && returned) name = 'redirect';
      else if (f.kind === 'destroy') {
        if (id === 'mk2' || id === 'mk3' || id === 'dwarf_swarm') name = 'fracture';
        else if (s.transition || s.status === 'fight') name = 'rupture';
      }
      cue(name, f.x);
    }
    if (s.stats.blocked > old.blocked && !s.fx.some(f => f.kind === 'shield')) cue('guard', boss.x);
    if (s.status === 'result') {
      // A living pilot can lose to the mission clock or nuclear countdown.
      const timeout = !s.won && p.hp > 0;
      play(timeout ? 'timeout' : 'knockout', 640, 0, s.tick, 'arsenal');
    }
  }

  // The standalone pages finish inside the simulation step, before their
  // next observation. The previous snapshot keeps the live room reference.
  function result(s = previous?.s, send = play) {
    send(s?.t <= 0 && s.player?.hp > 0 ? 'timeout' : 'knockout');
  }

  // Autonomous rooms emit their contacts through impact(). The copies in
  // Core supply their bank's output and use the counters for those contacts.
  function challenge(s, output, ray, target) {
    const p = s.player, old = previous?.s === s ? previous : null, stats = s.stats || s;
    const local = !output && !!s.boss;
    previous = {s, target:s.target, ground:p.grounded ?? p.onGround, ammo:p.ammo, heals:p.nano ?? p.rations,
      shots:stats.shots, sub:p.sub ?? p.emp, cuts:stats.cuts, blade:p.bladeModeT, parry:p.parryT,
      hits:stats.hits, overload:s.overload, heal:p.healT, phase:s.phase, parries:stats.parries, damage:stats.damageTaken};
    previous.transition = s.transitionT;
    previous.head = s.headOpen;
    previous.leg = s.activeLeg;
    previous.exposed = s.batteryOpen || s.bladeOpenT;
    if (output) {
      // A card can hit long after the cursor has moved. The visual
      // receipt retains the accepted socket before a forced retarget.
      const last = root.CQC_MACHINES_ALERTES?.latest;
      previous.operator = last?.(s, true);
      previous.plate = last?.(s, false);
      previous.interrupts = s.interrupts;
      previous.broken = 0;
      const parts = s.parts || s.legs;
      if (parts) for (const health of parts) if (health === 0) previous.broken++;
      previous.shield = s.shield;
    }
    const emit = output || play;
    if (!old) { if (!output) silence(); emit('engage'); return; }
    if (old.shots < previous.shots) emit(s.stats ? 'blade' : 'rocket', p.x);
    // The last successful cut already struck the socket in completeBladeMode.
    const finalCut = p.bladeModeT <= 0 && p.bladeNeed > 0 && p.bladeCuts >= p.bladeNeed;
    if (old.cuts < previous.cuts && !finalCut) emit('cut', output ? target?.()?.x : s.slashes.at(-1)?.x);
    if (old.sub > previous.sub) emit('emp', p.x);
    if (old.parry < p.parryT) emit('latch', p.x);
    if (old.blade < p.bladeModeT) emit('charge', p.x);
    if (old.heals > previous.heals) emit('heal', p.x);
    if (old.ground !== previous.ground) emit(previous.ground ? 'land' : 'jump', p.x);
    if (old.ammo < p.ammo) emit('reload', p.x);
    if (old.target !== s.target && old.hits === stats.hits && old.blade === p.bladeModeT &&
        old.sub === previous.sub && old.parries === stats.parries && old.phase === s.phase &&
        old.leg === s.activeLeg) emit('scan', p.x);
    if (old.heal < p.healT && p.healT > 0) emit('pin', p.x);
    if (output) {
      const operator = previous.operator !== old.operator && previous.operator;
      const hit = previous.plate !== old.plate && previous.plate;
      if (old.parries < stats.parries) emit('parry', operator?.x ?? p.x);
      if (old.damage < stats.damageTaken) emit('slam', operator?.x ?? p.x);
      if (old.blade > 0 && finalCut) {
        // A lesser cut can hurt the head without severing it. On a
        // decisive hit the panel can finish before the visual queue flushes.
        const broken = s.boss === 'excelsus' || s.head === 0 || s.battery === 0;
        emit(plateSound(broken ? 'destroy' : 'hit', s, s.target), hit?.x ?? target?.()?.x);
      } else if (old.hits < stats.hits) {
        const jam = old.interrupts < s.interrupts;
        const broken = hit ? hit.type === 'explosion' : s.body === 0 ||
          old.broken < previous.broken && s.boss !== 'ray' || old.shield > 0 && s.shield <= 0;
        const part = s.boss === 'grad' && old.shield <= 0 || jam ? 1 : old.target;
        const x = hit?.x ?? target?.(s.body === 0 ? 0 : part, old.phase)?.x;
        emit(jam ? 'jam' : plateSound(broken ? 'destroy' : 'hit', s.boss && s, part), x);
      }
    }
    if (local || output) {
      if (old.blade > 0 && p.bladeModeT <= 0 && !finalCut) emit('denied', target?.()?.x);
      if (old.phase !== s.phase && (old.transition > 0 || old.hits < stats.hits)) emit('piston', target?.()?.x);
      if (old.head <= 0 && s.headOpen > 0 && !p.bladeModeT) emit('lock', target?.()?.x);
      if (old.head > 0 && !s.headOpen && old.leg >= 0 && s.activeLeg < 0) emit('piston', target?.()?.x);
      if (old.exposed > 0 && !previous.exposed && !p.bladeModeT && old.cuts === stats.cuts) emit('seal', target?.()?.x);
      // The return stroke has no hitbox. It starts only when a live arm
      // actually enters recovery, independently of the visible frame rate.
      if (s.boss === 'excelsus') for (const e of s.machineEvents || []) {
        if (e.id !== 'blade-sweep' || e.warn || !e.recovery || released.has(e)) continue;
        released.add(e);
        emit('arc', root.CQC_PASS18_MACHINES?.mgrTargetPoint?.(s,e.side)?.x, 1);
      }
    }
    if (!old.overload && s.overload && s.body !== 0) emit('siren', target?.()?.x);
    for (const q of s.projectiles) {
      if (q.side !== 'boss' || released.has(q)) continue;
      if (q.nativePending) {
        if ((local || output) && !noticed.has(q)) {
          noticed.add(q);
          const muzzle = s.boss === 'grad' && root.CQC_PASS18_MACHINES?.mgrWeaponVector?.(s,{kind:'shot'});
          emit('warning', muzzle?.x ?? q.x);
        }
        continue;
      }
      released.add(q);
      emit(q.id === 'cannon' ? 'cannon' : q.kind === 'missile' ? 'rocket' :
        q.type === 'orb' ? 'pulse' : 'swarm', q.nativeOrigin?.x ?? q.x, 1);
    }
    for (const h of s.hazards) {
      const wait = h.warn ?? h.t, pending = !noticed.has(h);
      const firing = wait <= 0 && h.active !== h.initialActive && !released.has(h);
      if (!pending && !firing) continue;
      const axis = ray?.(h);
      if (h.nativeWeapon && ray && !axis) continue;
      const x = axis?.from?.x ?? (h.nativeWeapon ? 940 : h.x + h.w / 2);
      if (pending) {
        noticed.add(h);
        if (wait > 0) emit('warning', x, 1);
      }
      if (!firing) continue;
      released.add(h);
      const kind = h.nativeWeapon?.kind || h.id || (h.nativeSupport && h.type === 'zone' ? 'stomp' :
        ['plasma','sweep','wave'].includes(s.attackKind) ? s.attackKind : h.type);
      // The hit flag alone can also mean immunity. The parry or actual
      // damage counter owns the transient when the two coincide.
      if (h.hit && attacks[kind] === 'slam' &&
          (old.damage < stats.damageTaken || old.parries < stats.parries)) continue;
      // An evaded foot still compresses its piston on the ground.
      emit(kind === 'leg-stomp' || kind === 'stomp' ? 'piston' : attacks[kind], x, 1);
    }
  }

  // Core publishes some events without sound keys. Read the completed tick,
  // leaving the move, projectile list and replay stream entirely untouched.
  // Core reports every inserted cartridge, but only one event for a
  // complete reload. The same operator can carry spray in Zanzibar.
  function coreReload(f, e, boss) {
    if (e.individual) return 'cartridge';
    if (boss) return 'canister';
    if (f?.zgLoadout === 'spray') return 'coolant';
    switch (f?.id) {
      case 'ocelot': return 'drum';
      case 'machinegun_kid': return 'belt';
      case 'quiet': case 'wolf': case 'skull_sniper': case 'ed_mgs4': case 'crying_wolf': return 'chamber';
      case 'redblaster_mg2': case 'raging_raven': case 'nick_sr': return 'canister';
      case 'johnny_mgs4': case 'campbell_mpo': case 'jungle_evil': case 'night_fright':
      case 'jonathan_mgs4': case 'bigboss_mg2': case 'amanda_pw': case 'jonathan_mpo': case 'viper': return 'magazine';
      default: return 'reload';
    }
  }
  const coreDetails = {
    jump:'jump', land:'land', dash:'dash', ration:'heal', heal:'heal',
    shatter:'fracture', guardbreak:'breach', armor:'vest', explosion:'blast',
    teleport:'pulse', zgBlink:'pulse', zgGrenadeKick:'rebound', zgMineArmed:'pin',
    zgMineDisarmed:'latch', zgMineTriggered:'lock', zgRecovered:'breath', zgSprintCancel:'link',
    cardSelected:'card', cardGuard:'guard', cardDecoy:'pulse', outerRescueInterrupted:'jam',
    charged:'coil', photosynthesis:'leaves',
    puppetReturned:'arc', supplyCalled:'relay', shgStall:'piston', shgSignal:'scan',
    bossPhase:'debris', shgPhase:'debris', zekeModule:'debris', pwLaunch:'blast', pwLaunchStop:'jam'
  };
  const beamCues = {
    laser:'beam', water:'jet', high:'beam', low:'beam', aimed:'beam', rail:'rail',
    electric:'spark', napalm:'jet', fire:'jet', plume:'jet', pillars:'breach', whip:'swing',
    stride:'piston', leap:'piston', charge:'tread', dive:'jet', rush:'tread', step:'piston'
  };
  const hazardCues = {
    missile:'rocket', rayMissile:'rocket', seeker:'rocket', mortar:'cannon',
    bullet:'rifle', rayBullet:'rifle', shock:'slam', rayWave:'slam', wave:'slam'
  };
  // Imported audio still takes precedence. A sedative or a nearby detonation
  // already supplies a dedicated impact, with its own position and envelope.
  function coveredHit(details, s) {
    if (!details || !s?.events) return false;
    const h = coreHistory.get(s);
    for (const e of s.events) {
      if (e.slot !== details.slot) continue;
      if (e.type === 'pwLaunch' || (e.type === 'tranquilize' && e.target === details.target && !details.damage)) return true;
      if (e.type === 'explosion' && Math.abs(e.x - details.x) <= 144) {
        // A grenade may detonate alongside an unrelated punch.
        if (s.boss || !details.move || !h?.ordnance ||
            h.ordnance.some(q => q.owner === e.slot && q.move === details.move && q.exploding)) return true;
      }
      // These charges check their hit box one step after the fuse goes.
      // A later walk into the lingering blast is a separate contact.
      if ((e.type === 'zgMineContact' || e.type === 'outerPlasticContact') && e.target === details.target &&
          h?.frame === s.frame - 1 && details.move && h.detonations?.get(e.id) === details.move) return true;
    }
    return false;
  }
  // Core reports the defensive timing and the outcome separately. Pick the
  // final contact before routing it through the player's sample bank.
  const groundStrikes = new Set(['stomp','ray-stomp','gander-stomp','raxa-step','zeke-foot','shg-screw']);
  function coreCue(e, s) {
    const same = type => s.events.find(v => v.slot === e.slot && v.type === type);
    if (e.type === 'grab' && e.kind === 'counter' && (same('parry') || same('cqcIntercept'))) return;
    if (e.type === 'block' && same('justguard')) return;
    if (e.type === 'justguard' && same('guardbreak')) return;
    if (e.type === 'tranquilize' && same('grappleImpact')) return;
    if (e.type === 'chilled' && e.target != null && same('hit')?.target === e.target) return;
    if (e.type === 'hit') {
      // A stream can reach one spot twice in the same step. Keep trades,
      // separate targets and other moves even on that very same step.
      for (const v of s.events) {
        if (v === e) break;
        if (v.type === 'hit' && v.slot === e.slot && v.target === e.target && v.move === e.move &&
            Math.abs(v.x - e.x) < 3) return;
      }
    }
    if (!s.boss) return e;
    // A stomp reports both the foot landing and any direct damage. Keep
    // the direct contact when present, the foot otherwise. A later wave
    // remains a separate event, even at the same screen position.
    if (e.type === 'grappleImpact' && s.events.some(v =>
        v.type === 'hit' && v.slot === 1 && v.target === 0 && groundStrikes.has(v.move))) return;
    // A component event names the owner, its paired hit has the position.
    // Keep one break even when that last component defeats the machine.
    if (e.type === 'hit' || e.type === 'mgdLegHit') {
      if (s.events.some(v => partContact(v, s.events) === e)) return;
    }
    if (collapse.has(e.type) &&
        s.events.some(v => v.type === 'ko' || v.type === 'roundEnd' || brokenPart.has(v.type))) return;
    // The operator does not own the railgun's point of cover contact.
    if (e.type === 'sahelCoverHit' || e.type === 'sahelRailgun') {
      const beam = s.boss.attack?.beam;
      const point = e.type === 'sahelCoverHit' ? beam?.clipped : beam?.from;
      if (point) return {...e, x:point.x};
    }
    if (!Number.isFinite(e.x)) {
      const point = e.type === 'ganderLegHit' ? same('explosion') :
        collapse.has(e.type) ? s.events.find(v => v.type === 'hit' && v.target === 1) : partContact(e, s.events);
      if (point) return {...e, x:point.x};
    }
    return e;
  }
  // Some machines announce the break before the generic contact, others
  // immediately afterwards. Never borrow the hit from a second weapon.
  const partOrder = {rayJawHit:1, rayStagger:1, pwRadarDown:1, pwRailBreak:1, pwLaunchStop:1,
    sahelTankDown:1, sahelInterrupt:1, zekeModule:-1, ganderModuleDown:-1, raxaPartDown:-1};
  function partContact(e, events) {
    if (e.type === 'mgdLegDisabled') return events.find(v => v.type === 'mgdLegHit' && v.target === e.leg);
    const step = partOrder[e.type];
    if (!step) return;
    const hit = events[events.indexOf(e) + step];
    if (hit?.type === 'hit' && hit.target === 1) return hit;
  }
  const brokenPart = new Set(['mgdLegDisabled','ganderModuleDown','raxaPartDown','sahelTankDown','pwRadarDown']);
  const collapse = new Set(['pwShutdown','sahelDown','raxaDown','ganderDown','harrierDown','mgdDestroyed','tx55Disabled','rayDefeated']);
  function verdict(s, e) {
    const reason = e?.reason ?? s?.roundResult?.reason;
    if (reason === 'double-ko' || reason === 'time-draw') return 'tie';
    // Two machine rooms only supply the winner. The clock distinguishes
    // expiration there, but never overrides a lethal hit on the last tick.
    if (reason === 'timeout' || reason === 'sorrow-timeout' ||
        (!reason && s?.timer === 0 && s.fighters[0].health > 0)) return 'timeout';
    return 'knockout';
  }
  const coreHistory = new WeakMap();
  function coreWet(s) {
    const id = s.options?.stage;
    if (!id) return false;
    const native = root.CQC_PASS12_STAGE_BRIDGE?.resolve?.(id, 'core') || id;
    const stage = root.CQC_STAGE_LAYER_DATA?.stages?.find(a => a.id === native);
    if (typeof stage?.wet === 'boolean') return stage.wet;
    return /rain|storm|spray/.test(stage?.weather?.type || stage?.weather || stage?.legacyVisualDefinition?.weather) ||
      /(^|_)rain($|_)|flooded|wet_deck|tanker_deck/.test(native) || id === 'mgs2-tanker-pont-exterieur';
  }
  function grounded(s, f) {
    if (s.boss?.id === 'harrier') return f.vy === 0 && f.y === (!s.boss.deck ? 280 : 0);
    if (f.y === 0) return true;
    return s.boss?.id === 'sahelanthropus' && f.vy === 0 &&
      s.boss.covers?.some(c => c.hp > 0 && f.x > c.x - 30 && f.x < c.x + c.w + 30 && Math.abs(f.y - c.h) < .01);
  }
  // Core may draw a copy of the player on the bridge or in a boss arena.
  // Read only the stride actually painted at this simulation tick. A wall,
  // repeated paint, reversal, pose change or camera pan is not another step.
  function coreFoot(s, f, motion) {
    const h = coreHistory.get(s), state = h?.actors[f.slot];
    if (!state?.walking || h.frame !== s.frame || s.paused || s.phase !== 'fight' ||
        state.f !== s.fighters[f.slot] || state.f.id !== f.id || state.f.x !== f.x) return;
    const contact = contactAt(motion);
    if (contact === undefined || !motion?.velocityX) {
      state.contact = null;
      return;
    }
    const old = state.contact;
    if (old?.frame === s.frame) return;
    state.contact = {frame:s.frame, contact, x:f.x, face:f.facing};
    if (!old || !planted(old.contact, contact) || old.face !== f.facing || old.x === f.x ||
        s.frame - old.frame > 15 || (f.x - old.x) * motion.velocityX <= 0 ||
        s.frame - (state.planted ?? -10) < (contact?.mask ? 8 : 6)) return;
    const rig = support(f);
    if (glides(f, rig) || root.document?.body?.classList?.contains?.('reduced-motion') ||
        root.CQC_COMBAT_SPRITES?.strideEnabled?.() === false) return;
    state.planted = s.frame;
    h.send(stepClip(f, h.wet, rig, contact), f.x);
  }
  function coreMovement(s, h, p, f, has) {
    const stable = s.phase === 'fight' && !s.grapple && !s.finale?.transition;
    const down = grounded(s, f);
    if (p.f !== f || !stable) p.flight = null;
    if (stable && !down) {
      const air = p.flight ||= {peak:f.y, speed:0};
      air.peak = Math.max(air.peak, f.y);
      air.speed = Math.max(air.speed, -f.vy || 0);
      if (f.hitstun || f.knockdown) air.hurt = true;
    } else if (p.flight) {
      const air = p.flight;
      p.flight = null;
      if (air.peak - f.y >= 2 && !has('land', f.slot) && !has('grappleImpact') && !has('harrierDeck')) {
        h.send(landing(f, h.wet, air.hurt && air.speed >= 5), f.x);
      }
    }
    const key = f.animKey, rise = key === 'getup';
    // During the eight frames of standing up Core deliberately keeps
    // hitstun and knockdown non-zero until the actor regains control.
    const free = stable && down && !f.attack && (rise || !f.hitstun) && !f.blockstun && !f.dash;
    p.walking = free && (f.animKey === 'walkForward' || f.animKey === 'walkBackward');
    if (!p.walking || p.f !== f) p.contact = null;
    // The first four-tick exposure in cadenceCore belongs to the loaded
    // drawing. A held key, hitstop or a rebound out of blockstun is silent.
    const pose = free && (rise || key === 'crouch' || key === 'guard' || key === 'guardLow');
    if (!pose || p.f !== f || p.key !== key) {
      p.key = pose ? key : null;
      p.played = f.animFrame > 1;
    }
    if (!pose || p.played || f.animFrame !== (rise ? 2 : 4)) return;
    p.played = true;
    if (s.frame - (p.shift ?? -18) < 16 || has('block') || has('parry') || has('hit') ||
        root.document?.body?.classList?.contains?.('reduced-motion') ||
        root.CQC_COMBAT_SPRITES?.strideEnabled?.() === false) return;
    p.shift = s.frame;
    h.send(gestureClip(f, key === 'crouch' ? 'c' : 'g'), f.x);
  }
  function machineParts(s, h, readPoint, consecutive, send, has) {
    const b = s.boss, a = b.attack;
    const active = s.phase === 'fight' && !b.transition && !b.collapse && !b.defeated;
    const part = active && readPoint?.(s);
    const foot = b.id === 'gander' && a?.kind === 'stomp' || b.id === 'raxa' && a?.kind === 'step';
    if (active && consecutive) {
      if (foot) {
        if (part && h.part && h.part.key === part.key && part.y > h.part.y && h.lift !== a) {
          h.lift = a;
          send('hoist', part.x);
        }
      } else if (part && !h.part && !has('rayStagger') && !has('shgStall')) {
        send('unseal', part.x);
      } else if (!part && h.part && !h.foot && !has('ganderModuleDown') && !has('raxaPartDown') &&
                 !has('sahelInterrupt') && !has('sahelRailgun')) {
        send('seal', h.part.x);
      }
    }
    h.part = part;
    h.foot = foot;
    // These engines retire blocked rockets without emitting a hit. Require
    // both the armour counter and the actual resolved collision. A miss,
    // manual cancellation or lost guidance must never confirm contact.
    if (b.id !== 'gander' && b.id !== 'raxa' && b.id !== 'sahelanthropus') return;
    if (consecutive && b.armored > h.armored && h.rockets) {
      for (const q of h.rockets) {
        if (!q.resolved || q.ttl > 0 || q.owner !== 0 ||
            s.events.some(e => e.type === 'hit' && e.slot === 0 && e.x === q.x && e.y === q.y)) continue;
        send('guard', q.x);
        break;
      }
    }
    h.armored = b.armored;
    h.rockets = s.projectiles;
  }
  function observeCore(s, moveFor, send, readPoint) {
    if (s.paused) return;
    let history = coreHistory.get(s);
    if (!history || history.frame > s.frame || history.round !== s.round) {
      history = {round:s.round, wet:coreWet(s), actors:[], rounds:new WeakMap(), seen:new WeakSet()};
      coreHistory.set(s, history);
    }
    if (history.frame === s.frame) return;
    const consecutive = history.frame === s.frame - 1;
    history.frame = s.frame;
    history.send = send;
    const boss = s.boss, hazards = boss?.hazards, attack = boss?.attack, events = s.events;
    const has = (kind, slot) => events.some(e => e.type === kind && (slot === undefined || e.slot === slot));
    // During a throw the defender leaves the ground only after the
    // escape window. A cancelled grab or a skipped lift stays silent.
    const g = s.grapple, lifted = g && s.fighters[g.target];
    if (g && consecutive && history.grounded === g && lifted?.y > 0 && g.t < g.impact) {
      send(g.kind === 'super' ? 'vault' : 'lift', lifted.x);
    }
    history.grounded = g && !g.applied && lifted?.y === 0 ? g : null;
    if (boss) machineParts(s, history, readPoint, consecutive, send, has);
    // Falling rockets first appear over their target. RAXA's two launch
    // pods move in flight, so take each new round from the live open port.
    const socketX = boss?.id !== 'shagohod' ? history.part?.x : undefined;
    const machineX = socketX ?? (attack?.kind === 'railgun' ? attack.beam?.from?.x : attack?.from?.x) ??
      boss?.x ?? s.fighters[1]?.x;
    // Ignore duplicate cues for the same object on a held frame. Separate
    // simultaneous salvos are grouped at their source, like a shotgun spread.
    const {seen, rounds, actors} = history;
    for (const e of events) {
      const x = e.x ?? (boss && e.slot === 1 ? machineX : s.fighters[e.slot]?.x);
      if (e.type === 'jump' && s.fighters[e.slot]) {
        send(launchStep(s.fighters[e.slot], history.wet), x);
        continue;
      }
      if (e.type === 'roundEnd' && !has('ko')) {
        send(verdict(s, e));
      } else if (e.type === 'bossWarning') {
        send(e.kind === 'launch' ? 'siren' : 'warning', x);
      } else if (e.type === 'unavailable' || e.type === 'objectiveImmune') {
        // A buffered command can be refused on eight consecutive ticks.
        const f = s.fighters[e.slot];
        if (f && !seen.has(f.command || e) && s.frame > (actors[e.slot]?.denied ?? -20) + 12) {
          seen.add(f.command || e);
          (actors[e.slot] ||= {}).denied = s.frame;
          send('denied', x);
        }
      } else if (e.type === 'detonate' && e.count) {
        send('pin', x);
      } else if (e.type === 'reload') {
        send(coreReload(s.fighters[e.slot], e, boss), x);
      } else if (e.type === 'legacyCharged') {
        const id = s.fighters[e.slot]?.id;
        send(id === 'screaming_mantis' || id === 'skull_mist' || id === 'skull_armor' ? 'focus' : 'coupler', x);
      } else if (e.type === 'cooled') {
        send(valveSound(s.fighters[e.slot], s.frame), x);
      } else if (e.type === 'charged' && s.fighters[e.slot]?.id === 'sam') {
        send('focus', x);
      } else if (coreDetails[e.type]) {
        send(coreDetails[e.type], partContact(e, events)?.x ?? x);
      }
    }
    if (s.phase !== 'fight' && !events.length) return;
    if (boss) {
      // A gun which already emitted a legacy shot must keep that one sample.
      let released = has('shot', 1);
      if (hazards?.length) for (const q of hazards) {
        if (seen.has(q)) continue;
        seen.add(q);
        const voice = hazardCues[q.kind];
        if (!voice || released) continue;
        released = true;
        // Vertical missiles are first seen over their target, far from the launcher.
        const source = (q.kind === 'missile' && !q.vx || q.kind === 'mortar') ? machineX : q.px ?? q.x;
        // Ground shock and simultaneous damage share the same heavy transient.
        if (voice === 'slam' && (has('grappleImpact') || events.some(e => e.type === 'hit' && e.slot === 1 && e.damage >= 800))) continue;
        send(voice, source);
      }
      // A late charge cue follows the live wind-up. An interrupted railgun
      // or stopped nuclear sequence has no queued timer to cancel.
      if (attack && attack.t === attack.windup - 12 && history.lock !== attack &&
          ['launch','rail','railgun'].includes(attack.kind)) {
        history.lock = attack;
        send(attack.kind === 'launch' ? 'lock' : 'coil', machineX);
      }
      if (attack && attack.t === attack.windup && !seen.has(attack)) {
        seen.add(attack);
        const kind = attack.kind;
        const voice = kind === 'cannon' && boss.id === 'cocoon' ? 'cannon' :
          kind === 'stomp' && !released && !has('grappleImpact') ? 'piston' : beamCues[kind];
        if (voice) send(voice, machineX);
      }
    }
    for (const f of s.fighters) {
      if (boss && f.slot === 1) continue;
      const p = actors[f.slot] ||= {}, a = f.attack;
      coreMovement(s, history, p, f, has);
      if (p.f === f && boss && f.health > p.health && !has('heal') && !has('ration')) send('heal', f.x);
      p.f = f;
      p.health = f.health;
      if (boss || !a) { p.attack = null; continue; }
      if (a !== p.attack) { p.attack = a; p.move = moveFor(f, a.name); p.t = -1; }
      if (p.t === a.t) continue;
      p.t = a.t;
      const m = p.move;
      if ((m.utility === 'vent' || m.utility === 'pyroVent') && a.t === m.startup + m.active + m.recovery) {
        pressure(f, s.frame, f.resource, m.utility === 'vent' ? 70 : 65);
      }
      if (m.telegraph && a.t < m.startup) {
        const rail = m.projectile?.kind === 'rail' || m.projectile?.kind === 'fissure';
        const lock = m.startup - clamp(Math.round(m.startup / 5), 6, 11);
        if (a.t === Math.floor(m.startup / 3)) send(rail ? 'winding' : 'sight', f.x);
        if (a.t === lock) send(rail ? 'coil' : 'sear', f.x);
      }
      // Core records every resolved hit, block or deflection on the
      // attacking pose. A projectile gets its own flag, so a delayed hit
      // from the same fighter cannot swallow this missed swing.
      if (a.t === m.startup && !m.projectile && !m.utility && !a.touched) {
        send(coreMotion(f, a.name, m), f.x);
      }
    }
    if (boss) return;
    history.ordnance = s.projectiles;
    history.detonations = undefined;
    for (const q of s.projectiles) {
      if ((q.kind === 'zgMine' || q.kind === 'ohPlastic') && q.exploding &&
          events.some(e => e.type === 'explosion' && e.slot === q.owner && e.x === q.x)) {
        (history.detonations ||= new Map()).set(q.id, q.move);
      }
      if (q.kind === 'ricochet') {
        const old = rounds.get(q);
        if (old > q.bounces) send('ricochet', q.x);
        rounds.set(q, q.bounces);
      } else if (q.kind === 'grenade' || q.kind === 'zgGrenade') {
        // Ignore the tiny secondary hops as the shell settles at floor height.
        const old = rounds.get(q);
        if (!q.exploding && q.y === 8 && q.vy > .7 && old < 0) send('rebound', q.x);
        rounds.set(q, q.vy);
      }
    }
  }

  // Keep the legacy manifest and imported samples authoritative.
  const legacy = {
    dash:'pwEvade mgdEscape ghostRoll rollEvade quietDash splitEvade',
    spark:'pwRods tx55Jammed', swarm:'pwDrone', debris:'pwRadarDown pwRailBreak sahelTankDown raxaPartDown ganderModuleDown mgdLegDisabled boomerangBroken puppetBroken',
    parry:'pwIntercept sahelIntercept harrierIntercept rayIntercept hawkRepelled cqcIntercept bladeParry fieldDeflect throwtech parry deflect justguard',
    knockout:'pwShutdown sahelDown raxaDown ganderDown harrierDown mgdDestroyed tx55Disabled rayDefeated ko win lose',
    latch:'pwPodEnter pwBoard ganderPlanted sorrowInventory tx55Planted outerPlasticDisarmed boomerangReturned wireDisarmed armReturned disarm stance',
    scan:'sahelTarget portableTarget icbmgSignal ganderSignalLost tx55Protocol rayTarget puppetOrder',
    emp:'sahelInterrupt icbmgDiverted', plating:'sahelCoverHit ganderLegHit mgdLegHit rayJawHit rayArmor nanoArmor',
    rail:'sahelRailgun', engage:'sahelPhase ganderPhase finalePhase finaleResume fight',
    relay:'sahelSupply sahelSupplyReady icbmgSupport harrierSupply outerCaptiveFreed rayReplacement puppetRecall',
    canister:'sahelCollected harrierCollected', discard:'cardReplanned', shell:'outerShellLoaded',
    fuel:'outerRefuel refuel', breath:'breath', coupler:'armCharge', coolant:'coolant', vent:'pyroCooled',
    jet:'raxaTakeoff mgdFire mgdBurn patchIgnited', tread:'harrierDeck tx55Step', wet:'sorrowFord',
    pulse:'sorrowTouch sorrowVision sorrowReturn voicePulse', warning:'sorrowWarning rayIncoming',
    heal:'sorrowRevival sorrowCheckpoint cardHealed nanoRepair', card:'cardPlayed cardRecycle',
    land:'mgdRollComplete', denied:'tx55Mistake', spin:'outerRecall boomerangTurn armReturn',
    breach:'rayStagger', guard:'rayBrace voiceGuard swarmBlock block',
    mist:'chilled thawed coldFieldActive camouflage poisoned',
    bolt:'wireTriggered', blast:'wireBlast shieldBlast burst', charge:'super',
    cut:'shieldCut', dart:'tranquilize', hit:'hit', rifle:'shot', grab:'grab', slam:'grappleImpact', link:'cancel'
  };
  const names = new Map();
  for (const [clip, list] of Object.entries(legacy)) for (const event of list.split(' ')) names.set(event, clip);
  const ammunition = {
    bullet:'ballistic', ricochet:'ballistic', ohBuckshot:'ballistic', gatling:'ballistic', gun:'ballistic',
    guns:'ballistic', aimed:'precision', volley:'ballistic', railgun:'rail', hornet:'swarm',
    nitrogen:'cold', coldField:'cold', flamePatch:'fire', napalm:'fire', laserBolt:'laser',
    beam:'laser', debris:'metal', rod:'metal', rocketArm:'metal', orb:'electric', shock:'electric',
    zgShuriken:'blade', whip:'blade', boomerang:'blade', dagger:'knife', missile:'rocket', seeker:'rocket'
  };
  // On a direct Core hit the movement is silent. Shape its one body
  // impact with the same implement the miss would have used.
  function coreBlow(voice, hit) {
    const heavy = hit === 'slam';
    switch (voice) {
      case 'kick': case 'scuff': return heavy ? 'heelDrop' : 'heel';
      case 'stock': case 'haft': return heavy ? 'butt' : 'knock';
      case 'claws': return heavy ? 'rake' : 'scratch';
      case 'lash': return heavy ? 'wrap' : 'grip';
      case 'rotor': case 'actuator': case 'hydraulic': case 'axe': return heavy ? 'press' : 'ram';
      default: return hit;
    }
  }
  function coreContact(e, s, moveFor) {
    if (s.boss && e.slot === 1 && groundStrikes.has(e.move)) return 'slam';
    const owner = s.fighters[e.slot], target = s.fighters[e.target];
    const pose = coreHistory.get(s)?.actors[e.slot];
    const def = !s.boss && owner && e.move && (pose?.f === owner && pose.attack?.name === e.move ?
      pose.move : moveFor?.(owner, e.move));
    const kind = def?.projectile?.kind || e.move?.split('-').at(-1);
    const tag = (def && !def.projectile && coreTag(owner, e.move, def)) || ammunition[kind] || kind;
    const metal = (s.boss && e.target === 1) || (target && (gear(target) === 'servo' || support(target)?.metal));
    if (tag === 'rocket' && !metal) return 'blast';
    if (tag === 'fissure') return 'fracture';
    const hand = def?.blade && !def.projectile &&
      root.CQC_TRANCHANT?.material?.(owner, coreSlot(owner, e.move, def), undefined, owner.facing);
    const hit = strike(tag, e.damage, metal, (def?.blade && !blunt(hand)) || cutting(tag), target && gear(target) === 'buckle');
    if (!def || def.blade || def.projectile || def.utility || (hit !== 'hit' && hit !== 'slam')) return hit;
    return coreBlow(coreMotion(owner, e.move, def), hit);
  }
  function core(ctx, event, details, match, moveFor) {
    let name = names.get(event);
    if (event === 'pyroCooled' && match && details) {
      name = valveSound(match.fighters?.[details.slot], match.frame);
    }
    if (event === 'stance' && details?.stance === 'blade') name = 'draw';
    if (event === 'shot' && details && match) {
      const slot = details.slot, owner = match.fighters?.[slot], boss = match.boss;
      const hazard = slot === 1 && boss?.hazards?.at(-1);
      const shot = hazard || match.projectiles?.findLast?.(q =>
        (q.owner === slot || (q.owner === 2 && !slot)) && (q.age ?? 0) <= 1);
      // A point-blank hit can remove the bullet on its very first tick.
      // Keep the firing pose and the card it actually used as the source.
      const current = owner?.attack;
      const pose = coreHistory.get(match)?.actors[slot];
      const firing = current || (pose?.f === owner && pose.attack);
      const def = !boss && firing && (firing === pose?.attack ? pose.move : moveFor?.(owner, firing.name));
      const p = def?.projectile ? {kind:def.projectile.kind,move:firing.name,x:details.x,y:details.y} : shot;
      const type = root.CQC_PASS18_VFX?.coreEffect?.(p, owner);
      name = launches[type] || name;
    }
    if (event === 'tranquilize' && details?.target !== undefined) name =
      match?.events?.some(v => v.type === 'voiceHit' && v.target === details.target) ? 'disperse' : 'puncture';
    if (event === 'hit') name = details && match?.fighters ? coreContact(details, match, moveFor) :
      details?.damage >= 800 ? 'slam' : 'hit';
    if (event === 'sahelCoverHit') name = details?.hp === 0 ? 'fracture' : 'grit';
    if (event === 'ko') name = verdict(match, details);
    if (collapse.has(event)) name = 'debris';
    return buffer(ctx, name);
  }
  // The reader can stop, seek and loop without touching the duel's state,
  // scheduled voices or preferences. Decode only the sounds it actually uses.
  if (audition) {
    level = volume();
    unlock(audition);
    audition = true;
    if (!context || !available) {
      context?.close?.()?.catch?.(() => {});
      return null;
    }
    return Object.freeze({versus, silence, markFoot, markSupport,
      stride(s, p, motion, phase) {
        if (Number.isFinite(phase)) exposed.set(motion, Math.floor(phase * 2));
        foot(s, p, 640, motion);
      },
      ready() {
        const main = root.CQC_BRUITAGES.status();
        if (main.volume !== level) output.gain.value = (level = main.volume) * gain;
        return main.enabled && enabled() && !disposed && context.state !== 'closed';
      },
      close() {
        disposed = true;
        silence();
        context.close?.()?.catch?.(() => {});
      }
    });
  }
  root.CQC_BRUITAGES = Object.freeze({mount, silence, choice, stamp:() => play('stamp'), versus, foot, finisher, arsenal, challenge, impact,
    result, core, observeCore, coreFoot, markFoot, plantIndex, markSupport, coveredHit, coreCue, warm, effect:buffer, volume, channel,
    preview:e => e?.isTrusted && enabled() && !disposed ? mixer(root, e) : null,
    status:() => ({enabled:enabled(), context:context?.state || 'idle', volume:level, active:active.size, count})
  });
})(globalThis);
