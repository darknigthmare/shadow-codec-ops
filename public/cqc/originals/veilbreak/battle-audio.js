/* VEILBREAK • original effects for the Pass8 client. The mixer only reads combat state. */
(function (root) {
  'use strict';
  const PROFILE = 'cqc-v044-profile', PREFERENCE = 'cqc.veilbreak.sfx.v1';
  const MAX_VOICES = 12;

  // A partial sweeps from start to end Hz. Noise uses the same sweep for its
  // filter cutoff. Times (duration, delay, attack) are in milliseconds.
  const tone = (start, end, ms, level, delay = 0, attack = 2) =>
    ({start, end, ms, level, delay, attack});
  const air = (...params) => ({...tone(...params), noise: true});
  const scores = {
    leap:    [air(360, 2400, 157, .38, 0, 18), tone(83, 145, 92, .16)],
    land:    [air(1500, 165, 94, .46), tone(124, 59, 115, .27), air(2700, 600, 53, .24, 21)],
    dash:    [air(800, 3700, 96, .55, 0, 14), air(3100, 240, 156, .48, 35, 18)],
    swipe:   [air(910, 6100, 83, .67, 0, 19), air(3400, 470, 94, .55, 20, 12)],
    swing:   [air(500, 3000, 120, .73, 0, 25), air(1700, 120, 194, .73, 38), tone(143, 63, 130, .2, 28)],
    hit:     [air(6500, 1800, 48, .72), tone(238, 70, 114, .49), air(1300, 200, 156, .52, 9)],
    crush:   [air(4700, 800, 55, .81), tone(174, 45, 271, .58), air(1700, 140, 223, .71, 13), tone(92, 48, 214, .21, 53)],
    guard:   [air(3200, 500, 85, .58), tone(539, 488, 127, .23), tone(1134, 1072, 142, .12, 4), tone(170, 88, 110, .31)],
    deflect: [air(7800, 3700, 66, .52), tone(1260, 1210, 265, .22), tone(2270, 2150, 171, .12), tone(604, 597, 361, .19, 9)],
    break:   [air(5300, 400, 200, .59), tone(790, 211, 290, .19), air(7300, 800, 188, .53, 61), tone(132, 39, 320, .4, 30)],
    pulse:   [air(5200, 420, 108, .7), tone(406, 86, 126, .37), air(2000, 260, 121, .5, 28)],
    snap:    [air(7200, 350, 144, .76), tone(317, 70, 164, .44), tone(977, 355, 93, .12, 14), air(1850, 370, 224, .52, 48)],
    hook:    [air(3300, 620, 116, .56), tone(1140, 160, 148, .16), tone(179, 84, 105, .29), air(4600, 900, 93, .29, 47)],
    hiss:    [air(5300, 670, 174, .52, 0, 13), tone(590, 112, 137, .13)],
    thrust:  [tone(165, 55, 221, .35), air(4600, 520, 318, .68), air(820, 2250, 233, .52, 70, 35)],
    blast:   [air(5500, 240, 182, .81), tone(127, 34, 468, .59), air(1270, 146, 670, .88, 19), air(3100, 250, 352, .44, 75)],
    latch:   [air(4800, 890, 54, .58), tone(632, 328, 74, .19), air(3700, 690, 90, .64, 69), tone(294, 112, 97, .24, 69)],
    scan:    [tone(420, 970, 130, .15), tone(925, 921, 137, .12, 82), air(900, 5100, 206, .23, 0, 35)],
    restore: [tone(330, 330, 223, .17, 0, 9), tone(494, 494, 240, .13, 64, 10), tone(660, 660, 234, .12, 130, 9)],
    denied:  [tone(214, 193, 81, .17), tone(177, 154, 111, .14, 67)],
    assist:  [air(800, 3400, 130, .45, 0, 20), tone(495, 495, 111, .14), tone(742, 742, 141, .15, 71)],
    relay:   [tone(495, 495, 167, .15), tone(660, 660, 175, .14, 53), air(3500, 380, 240, .62, 18, 12)],
    charge:  [tone(90, 293, 323, .25, 0, 92), tone(190, 588, 327, .14, 0, 130), air(370, 6200, 315, .34, 0, 194)],
    engage:  [tone(165, 165, 149, .25), tone(660, 660, 124, .14), tone(330, 330, 242, .24, 84), air(4100, 250, 198, .46, 84)],
    round:   [tone(148, 55, 528, .45), tone(294, 277, 420, .18, 43), air(2100, 222, 440, .66, 0, 40)],
    final:   [tone(165, 165, 545, .31), tone(247, 247, 460, .23, 109), tone(330, 330, 573, .19, 217), tone(660, 660, 428, .11, 217)]
  };

  // A low move has a single wind-up, voiced at its accepted start. The
  // stresses are placed inside that agent's startup window. These are dry
  // gestures only. Whether anything connects is up to the contact events.
  const lowMoves = new Map([
    ['vb_latch', [ // A taut strap loosens into a heel sweep.
      air(5300, 960, 49, .24, 0, 4), tone(490, 218, 91, .095, 8),
      air(460, 4120, 154, .46, 26, 58), air(2240, 290, 95, .18, 83, 16)
    ]],
    ['vb_breakwater', [ // A planted heel and the low flex of a heavy boot.
      tone(156, 63, 130, .23, 0, 8), air(1630, 203, 92, .35, 3, 5),
      air(880, 3150, 177, .38, 48, 62), tone(249, 112, 121, .122, 76, 11),
      air(3240, 580, 76, .22, 126, 16)
    ]],
    ['vb_switchback', [ // Short skid with an ankle clasp.
      air(1310, 7240, 123, .315, 0, 48), tone(348, 183, 98, .107, 3, 9),
      air(5280, 840, 98, .335, 46, 17), tone(1245, 751, 57, .083, 68)
    ]],
    ['vb_pale_current', [ // Two ceramic resonances over a smooth movement.
      air(580, 4750, 168, .355, 0, 56), tone(1670, 1490, 129, .085, 0, 6),
      tone(810, 634, 121, .098, 24, 12), air(2700, 280, 98, .28, 73, 23)
    ]],
    ['vb_blind_ledger', [ // Coat hem, leather crease and sole.
      air(390, 2010, 181, .45, 0, 45), air(3210, 865, 82, .24, 14, 17),
      tone(215, 126, 112, .133, 59, 12), air(1840, 330, 85, .3, 92, 12)
    ]],
    ['vb_redline', [ // A valve vents in two pulses.
      air(6230, 1350, 84, .36, 0, 8), tone(340, 122, 101, .132, 8, 4),
      air(2840, 5470, 106, .25, 55, 24), tone(1060, 448, 79, .062, 76, 5)
    ]],
    ['vb_stillwell', [ // A low, hollow rush with a short wood resonance.
      tone(420, 313, 137, .134, 0, 9), air(700, 2410, 143, .412, 4, 33),
      tone(193, 91, 101, .11, 51, 15), air(2900, 580, 122, .222, 61, 32)
    ]],
    ['vb_rookglass', [ // Cloth folds in a quick, light arc.
      air(570, 5620, 114, .31, 0, 29), air(3430, 409, 126, .4, 32, 24),
      tone(295, 148, 83, .079, 27, 21), air(6300, 1420, 53, .16, 94, 8)
    ]],
    ['vb_lockstep', [ // Two offset brace clicks and a quieter assisted turn.
      air(4860, 1070, 35, .29, 0, 1), tone(725, 590, 86, .112, 2),
      air(3700, 640, 42, .293, 31, 1), tone(482, 328, 103, .093, 35),
      air(720, 3740, 156, .4, 48, 54)
    ]],
    ['vb_morrow_6', [ // A servo crossing the suit's higher harmonic.
      tone(525, 244, 154, .133, 0, 8), tone(1380, 715, 126, .071, 9, 8),
      air(360, 5500, 172, .36, 4, 68), air(3520, 690, 96, .215, 93, 18)
    ]]
  ]);
  for (const [id,score] of lowMoves) scores['low/'+id] = score;
  // Switchback's longer slip continues across the travelling frames.
  scores['low/slide'] = [
    air(4120, 741, 67, .25, 0, 4), tone(265, 163, 138, .125, 3, 8),
    air(640, 5080, 224, .335, 16, 95), air(5200, 920, 171, .26, 103, 44),
    tone(750, 989, 76, .056, 164, 10), air(2170, 420, 99, .21, 187, 14)
  ];
  function lowSound(actor,slot) {
    if (slot !== 'low' && slot !== 'specialDown') return null;
    const id = actor?.f?.id;
    if (slot === 'low') return lowMoves.has(id) ? 'low/'+id : null;
    return id === 'vb_switchback' ? 'low/slide' : null;
  }

  // Each panel has its own resonant modes. The latch snaps first. Contact
  // excites the same modes, with a low impulse and one quieter edge bounce.
  // Larger plates have a lower pitch, longer decay and later rebound.
  function panel(key, body, ratio, ring, bounce, high) {
    const release = 'panel/' + key + '/release', land = 'panel/' + key + '/land';
    const edge = body * ratio;
    scores[release] = [
      air(high, 920, 38, .36, 0, 1),
      tone(edge*1.17, edge, 59, .15, 2, 1),
      tone(body*1.33, body, ring*.56, .19, 8),
      air(710, high*.75, 58, .24, bounce*.47, 13),
      tone(edge*1.95, edge*1.81, 66, .065, bounce*.63)
    ];
    scores[land] = [
      tone(body*.71, 54, ring*.77, .31),
      air(high*.88, 245, 71, .47, 0, 1),
      tone(body*1.016, body, ring, .205, 2, 1),
      tone(edge, edge*.98, ring*.74, .124, 3),
      air(high*.73, 400, 55, .28, bounce, 1),
      tone(body*1.58, body*1.42, 87, .093, bounce+2)
    ];
    // In-flight contacts retain the plate's pitch, but never use a damage
    // sting. A soft brush against cloth contrasts with a bright double tap
    // and a rising overtone when a guard sends the plate away.
    const brush = 'panel/' + key + '/brush', glance = 'panel/' + key + '/glance';
    scores[brush] = [
      air(high*.49, 340, 66, .32, 0, 6),
      tone(body*1.04, body*.83, ring*.37, .16, 1, 3),
      air(410, 1740, 65, .28, 8, 24),
      tone(edge*1.04, edge*.92, ring*.28, .065, 6),
      air(1300, 215, 54, .12, bounce*.48, 7)
    ];
    scores[glance] = [
      air(high, 1400, 29, .32, 0, 1),
      tone(edge*1.04, edge, ring*.51, .16, 0, 1),
      tone(body*1.63, body*1.58, ring*.4, .105, 3),
      air(high*.71, 2400, 34, .18, bounce*.38, 1),
      tone(edge*1.81, edge*2.08, ring*.33, .09, bounce*.38),
      air(1400, high*.83, 59, .075, bounce*.42, 16)
    ];
    return {release, land, brush, glance};
  }
  const panels = new Map([
    ['vb_boss_stilt_04', [
      panel('stilt-a', 417, 2.71, 163, 42, 7100),
      panel('stilt-b', 532, 2.53, 141, 35, 7820)
    ]],
    ['vb_boss_drydock_goliath', [
      panel('goliath-a', 148, 3.17, 246, 86, 4080),
      panel('goliath-b', 187, 3.43, 217, 74, 4590)
    ]],
    ['vb_boss_custodian_k8', [
      panel('custodian-a', 286, 4.12, 193, 63, 5800),
      panel('custodian-b', 344, 3.84, 182, 56, 6420)
    ]]
  ]);

  // Walking surfaces. The first number colours the material, the remaining
  // pair gives a short, diffuse reflection from the surrounding structures.
  const floors = new Map([
    ['vb_stage_customs_causeway', ['wet', 1280, 40, .026]],
    ['vb_stage_container_gantry', ['concrete', 1900, 49, .053]],
    ['vb_stage_salvage_basin', ['concrete', 1480, 64, .030]],
    ['vb_stage_ferry_terminal', ['wet', 1850, 32, .058]],
    ['vb_stage_cable_intake', ['grate', 485, 29, .069]],
    ['vb_stage_prosthetic_ward', ['tile', 2180, 36, .061]],
    ['vb_stage_desalination', ['concrete', 2310, 58, .066]],
    ['vb_stage_marshalling_yard', ['steel', 261, 43, .036]],
    ['vb_stage_ceramic_kiln', ['tile', 1640, 51, .060]],
    ['vb_stage_wind_tunnel', ['steel', 329, 73, .069]],
    ['vb_stage_service_lift', ['steel', 212, 81, .075]],
    ['vb_stage_paper_archive', ['lino', 957, 21, .023]],
    ['vb_stage_cold_hold', ['rubber', 665, 37, .054]],
    ['vb_stage_ground_station', ['concrete', 1590, 33, .021]],
    ['vb_stage_dry_dock', ['steel', 177, 69, .053]],
    ['vb_stage_radio_roof', ['rubber', 870, 26, .018]],
    ['vb_stage_relay_bridge', ['grate', 342, 38, .025]],
    ['vb_stage_switchhouse', ['lino', 1310, 39, .041]],
    ['vb_stage_evac_runway', ['wet', 1530, 62, .016]],
    ['vb_stage_command_barge', ['steel', 239, 34, .031]]
  ]);
  // Load, sole resonance (Hz), roll to the toe (ms), and a personal detail.
  const shoes = new Map([
    ['vb_latch',         [1.01, 181, 33, 'strap']],
    ['vb_breakwater',    [1.23, 127, 44, 'ribs']],
    ['vb_switchback',    [ .82, 239, 20, 'ankle']],
    ['vb_pale_current',  [ .88, 209, 29, 'ceramic']],
    ['vb_blind_ledger',  [1.03, 157, 36, 'coat']],
    ['vb_redline',       [ .99, 194, 25, 'vent']],
    ['vb_stillwell',     [ .96, 173, 31, 'shin']],
    ['vb_rookglass',     [ .79, 205, 24, 'cloth']],
    ['vb_lockstep',      [1.13, 144, 39, 'brace']],
    ['vb_morrow_6',      [1.05, 214, 27, 'joint']]
  ]);

  // A dry mono buffer, also usable on the offline audio timeline. All live
  // playback goes through the same panner, compressor and SFX gain as combat.
  function stepBuffer(context, actorId, stageId, contact) {
    const shoe = shoes.get(actorId), floor = floors.get(stageId);
    if (!shoe || !floor || (contact !== 'near' && contact !== 'far')) return null;
    const [load, sole, roll, detail] = shoe, [material, hz, echo, room] = floor;
    const near = contact === 'near', power = load * (near ? 1 : .91);
    const pitch = sole * (near ? .97 : 1.04), toe = roll + (near ? 0 : 4);
    const parts = [
      tone(pitch, pitch*.41, 101, .132*power, 0, 3),
      air(pitch*6, 149, 76, .23*power, 0, 2),
      air(1770, 320, 86, .14*power, toe, 6),
      tone(pitch*.86, pitch*.51, 52, .057*power, toe),
      air(1190, 310, 106, room*power, echo, 6)
    ];
    switch (material) {
      case 'wet':
        parts.push(air(hz, 6470, 69, .178, 1, 21), air(5330, 650, 102, .16, toe, 7),
                   air(3560, 1300, 32, .105, toe+43), air(2710, 870, 20, .09, toe+67));
        break;
      case 'concrete':
        parts.push(air(hz*2, hz*.65, 34, .217), air(hz, 347, 69, .145, toe+8));
        break;
      case 'steel':
        parts.push(tone(hz, hz*.993, 184, .081*power), tone(hz*3.23, hz*3.2, 114, .049),
                   air(4870, 520, 47, .24, 0, 1));
        break;
      case 'grate':
        parts.push(tone(hz, hz*.969, 108, .074), tone(hz*2.83, hz*2.79, 141, .043, 4),
                   air(6320, 1480, 31, .219), air(4680, 651, 53, .181, toe),
                   tone(hz*1.6, hz*1.58, 88, .053, toe+6));
        break;
      case 'tile':
        parts.push(air(hz*2.1, 776, 56, .215), tone(hz*.64, hz*.62, 87, .044, 3),
                   air(hz, hz*.41, 51, .11, toe+12));
        break;
      case 'lino':
        parts.push(air(hz, hz*1.85, 67, .156, toe, 23), tone(hz*.78, hz*.87, 43, .023, toe+4, 10));
        break;
      case 'rubber':
        parts.push(air(hz*2, 225, 75, .166), air(hz*.65, hz*2.8, 92, .17, toe, 26));
        break;
    }
    switch (detail) {
      case 'strap':   parts.push(air(2770, 830, 64, .117, toe+12, 9)); break;
      case 'ribs':    parts.push(air(680, 130, 115, .24, 8), air(2200, 415, 49, .161, 17)); break;
      case 'ankle':   parts.push(tone(1360, 1110, 58, .044, 4), air(4420, 930, 34, .11, 12)); break;
      case 'ceramic': parts.push(tone(1830, 1810, 94, .036, toe), tone(911, 902, 63, .027, toe+17)); break;
      case 'coat':    parts.push(air(302, 1960, 157, .174, 4, 48)); break;
      case 'vent':    parts.push(air(3970, 865, 111, .126, toe, 17)); break;
      case 'shin':    parts.push(near ? tone(614, 547, 121, .074, 7) : air(986, 311, 85, .13)); break;
      case 'cloth':   parts.push(air(455, 3120, 118, .096, toe, 38)); break;
      case 'brace':   parts.push(tone(near ? 724 : 474, near ? 671 : 439, 77, .063, 11)); break;
      case 'joint':   parts.push(tone(1040, 527, 90, .049, 6), tone(349, 327, 83, .052, toe)); break;
    }
    return render(context, null, null, parts);
  }

  // The ten calls answer the three-note phrases from "Ressac". Each agent
  // has three separately scored gestures in catalogue order. Four positions
  // per visual beat place the secondary sounds. A dot leaves the space open.
  const signatures = new Map([
    ['vb_latch', [[62,69,64],2.01,['h.t. b.h. t..s','t.th d..t h.p.','s.ht bt.t m..h']]],
    ['vb_breakwater', [[57,62,69],1.50,['b..s w.b. h..t','w.tt b.t. w..m','s..b mb.w h.p.']]],
    ['vb_switchback', [[69,64,69],3.02,['t.st s.bw t..p','s..t w.tb s..h','w.s. th.t p..s']]],
    ['vb_pale_current', [[74,69,64],4.01,['p..h d.p. h..p','d.pd pt.h p..s','h.dp b..d m..h']]],
    ['vb_blind_ledger', [[64,62,57],1.99,['s..t w.t. s..p','t.s. s..w t..s','s.tt bt.s w..t']]],
    ['vb_redline', [[62,64,74],2.99,['d.hh t.b. h..d','t.dd b..h d.t.','h.bd m.bt h..s']]],
    ['vb_stillwell', [[64,69,62],2.51,['p..s h..p s..h','h.s. p..w t..p','s.p. t.sp h..p']]],
    ['vb_rookglass', [[69,62,64],4.98,['t..p pt.. d..s','p.ts w..p s..t','d.p. t.tt p..m']]],
    ['vb_lockstep', [[57,64,62],1.49,['w.w. b..t w..s','w.tt tb.w m..t','b.wt wt.b s..p']]],
    ['vb_morrow_6', [[74,64,62],3.99,['d..h mb.h p..s','p.dd t.dp s..h','s..p w..d h..p']]]
  ]);
  const beats = new Map([['start',0],['contact',1],['release',2]]);
  const accents = {
    h: [air(780,4800,301,.21,0,52),air(3900,670,212,.23,74,20)],
    b: [tone(145,52,301,.26),air(1000,186,225,.28)],
    w: [tone(248,179,164,.18),tone(378,322,118,.09),air(1850,350,122,.24)],
    t: [air(6900,1130,78,.32),tone(850,614,67,.096),tone(1340,1180,73,.054,21)],
    d: [tone(540,980,112,.105),tone(1079,786,159,.072,52),air(4300,710,83,.12)],
    p: [tone(879,880,346,.092,0,7),tone(1318,1319,287,.057,36,9)],
    m: [tone(491,480,338,.115),tone(1117,1105,284,.072),air(3810,712,109,.23)],
    s: [air(225,2100,244,.28,0,48),air(1940,191,195,.24,75,15)]
  };
  // The calls share the agents' three-note answers with the finale. They
  // leave a gap before its first beat (the outro gets 35 ticks, or 583 ms).
  // The machines have a separate, lower register. Only the ten agents and
  // this one machine profile can allocate a buffer in the presentation bank.
  const machineCall = [[50,57,52],2.71,['m','w','b']];
  const callKinds = new Set(['intro','win','draw','taunt','outro']);
  function callScore(kind,profile,defeat) {
    const [notes,colour,patterns]=profile;
    const [a,b,c]=notes.map(n=>440*2**((n-69)/12));
    const parts=[];
    function ring(freq,ms,delay,gain) {
      parts.push(tone(freq*1.012,freq,ms,gain,delay,5),
                 tone(freq*colour,freq*colour*.999,ms*.63,gain*.29,delay+2,3));
    }
    if (kind==='intro') {
      // Breath, a short identification chime and the return of its echo.
      parts.push(air(260,3800,331,.31,0,148),tone(82,110,391,.145,0,86));
      ring(a,282,27,.161);
      ring(b,348,159,.14);
      ring(a*2,239,317,.052);
      parts.push(air(1710,335,333,.174,268,22));
    } else if (kind==='win') {
      // A low response falls away as the winner's figure rises. Against
      // the CPU, an opposing win resolves downwards for the solo listener.
      parts.push(tone(135,54,478,.31,0,6),air(2900,260,307,.41,4,9),
                 tone(220,146.83,386,.095,52,22));
      ring(a,398,41,.16);
      ring(b,367,151,.144);
      ring(defeat?146.83:440,467,276,.187);
      ring(defeat?110:587.33,381,372,.114);
      parts.push(air(defeat?1390:315,defeat?158:3780,435,.205,286,154));
    } else if (kind==='draw') {
      // Two pitches converge on one unresolved note, equally in both ears.
      parts.push(air(780,2390,317,.32,0,99),tone(368,329.63,480,.143,0,115),
                 tone(293,329.63,480,.143,0,115),tone(99,82,442,.204,14,30),
                 tone(493.88,493.88,277,.106,241,9),tone(329.63,329.63,282,.131,388,9));
    } else if (kind==='taunt') {
      // Reuse a single physical accent from the agent's own call, before
      // the two short notes. Every accent belongs to this one audio voice.
      for (const p of accents[patterns[1][0]]) parts.push({...p,level:p.level*.82});
      ring(b,129,24,.136);
      ring(c,203,126,.139);
      parts.push(air(840,4150,177,.159,103,84));
    } else {
      // The short closing dyad comes to rest before the next scene starts.
      parts.push(air(1940,180,302,.281,0,13),tone(110,73.42,415,.176,0,14));
      ring(c,369,8,.164);
      ring(defeat?110:220,376,118,.141);
      ring(a*2,173,226,.048);
    }
    return parts;
  }
  function finalScore(profile, index, machine, part) {
    const [notes, colour, patterns] = profile;
    const note = 440 * 2 ** ((notes[part] - 69) / 12);
    const side = index===1 ? -1 : 1, high = machine ? 1 : .66;
    const score = [];
    function add(p, pan=0) { score.push({...p, pan:pan*side}); }
    if (part===0) {
      // Slow intake, closer movement and a held note from the winning agent.
      add(air(180,2490,918,.31,12,630),-.31);
      add(tone(62,107,839,.174,21,491));
      add(tone(note*.492,note*.5,840,.164,0,48),-.12);
      add(tone(note,note,688,.115,147,36),.17);
      add(tone(note*colour,note*colour,441,.051*high,389,45),.44);
      add(machine?air(1940,314,372,.24,538,35):air(640,1710,364,.25,556,127),.30);
    } else if (part===1) {
      // Centre the transient. An inharmonic resonance and a rolling low end
      // distinguish the machinery from the shorter, softer fabric response.
      add(tone(machine?157:184,machine?43:67,375,.43));
      add(air(5800,430,121,machine ? .53 : .39),.11);
      add(tone(note,note,841,.135,69,19),-.17);
      add(tone(note*colour,note*colour,600,.064,94,12),.37);
      if (machine) {
        add(tone(948,919,665,.119,11),-.30);
        add(tone(2093,2084,455,.067,39),.34);
        add(tone(147,50,787,.205,264,95));
        add(air(2110,180,836,.29,273,129),.28);
      } else {
        add(air(1170,207,323,.36,42,10),-.25);
        add(air(316,1690,498,.24,163,142),.41);
        add(tone(98,69,533,.16,433,44));
      }
    } else {
      // A suspended D/A dyad leaves room for all ten final notes.
      add(tone(146.83,146.83,972,.17,0,49),-.21);
      add(tone(220,220,912,.123,65,41),.23);
      add(tone(note,note,875,.183,111,12));
      add(tone(note*colour,note*colour,572,.060,143,10),.28);
      add(tone(note*2.002,note*2,601,.078,346,35),-.38);
      add(machine?tone(521,124,659,.095,9,16):air(1780,341,735,.25,8,66),.43);
    }
    const hits=patterns[index].split(' ')[part];
    for (let i=0;i<4;i++) {
      const delay=[0,128,321,538][i] + (part===1 ? i*41 : 0);
      for (const p of accents[hits[i]] || []) add({...p,delay:p.delay+delay},i*.29-.435);
    }
    return score;
  }

  // Regular effects are mono and panned at playback. A cinematic beat is
  // rendered as one stereo voice with individual placements for its layers.
  function render(context, name, sequence, step) {
    const score = step || sequence || scores[name], rate = Math.min(context.sampleRate, sequence || step ? 24000 : 48000);
    const length = Math.ceil(rate * Math.max(...score.map(p => p.ms + p.delay)) / 1000);
    const buffer = context.createBuffer(sequence?2:1, length, rate), data = buffer.getChannelData(0);
    const right = sequence ? buffer.getChannelData(1) : null;
    let seed = 41;
    for (const p of score) {
      const first = Math.floor(rate * p.delay / 1000), count = Math.floor(rate * p.ms / 1000);
      const attack = rate * p.attack / 1000, decay = Math.exp(-5 / (count - attack));
      const glide = (p.end / p.start) ** (1 / count);
      const l = right ? Math.sqrt((1-p.pan)*.5) : 1, r = right ? Math.sqrt((1+p.pan)*.5) : 0;
      let phase = 0, hz = p.start, level = p.level, low = 0, body = 0;
      for (let i = 0; i < count; i++, hz *= glide) {
        let signal;
        if (p.noise) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          const cutoff = 1 - Math.exp(-2 * Math.PI * hz / rate);
          low += cutoff * (seed / 2147483648 - 1 - low);
          body += cutoff * .22 * (low - body);
          signal = (low - body) * 1.65;
        } else {
          phase += 2 * Math.PI * hz / rate;
          signal = Math.sin(phase);
        }
        if (i >= attack) level *= decay;
        const sample = signal * level * Math.min(1, i / attack, (count - i - 1) / 32);
        data[first + i] += sample*l;
        if (right) right[first + i] += sample*r;
      }
    }
    for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i]);
    if (right) for (let i=0;i<right.length;i++) right[i]=Math.tanh(right[i]);
    return buffer;
  }

  const launches = {
    ballistic: 'pulse', precision: 'snap', wire: 'hook', tranq: 'hiss',
    impact: 'snap', recon: 'scan', explosive: 'latch', rocket: 'thrust'
  };
  const cues = {
    jump: 'leap', dash: 'dash', trapPlaced: 'latch', trapRecall: 'latch', reload: 'latch',
    heal: 'restore', recover: 'restore', observe: 'scan', mark: 'scan', denied: 'denied',
    teamDenied: 'denied', observeMiss: 'denied', reflect: 'deflect', parry: 'deflect',
    barrier: 'deflect', throwTech: 'guard', guardBreak: 'break', tagInterrupted: 'break',
    assistStart: 'assist', tagComplete: 'relay', knockoutTag: 'relay'
  };
  function route(state, play, cue) {
    // Pass8 keeps a rolling history. Only inspect the current tick's suffix.
    let first = state.events.length;
    while (first && state.events[first - 1].frame === state.frame) first--;
    for (let i = first; i < state.events.length; i++) {
      const e = state.events[i], actor = e.actor === 1 ? state.b : state.a;
      const x = e.actor < 0 ? 640 : actor.x;
      if (e.type === 'start' && e.slot === 'super') play('charge', x);
      if (e.actor >= 0 && (e.type === 'start' || e.type === 'activate')) {
        const sound = lowSound(actor, e.slot);
        if (sound) {
          // The same move emits another event on activation. Never layer
          // the generic swipe or dash on top, even after a mute or pause.
          if (e.type === 'start') play(sound, x, null, null, e.actor);
          continue;
        }
      }
      if (e.type === 'activate') {
        if (e.kind === 'melee') play(['heavy', 'throw', 'super'].includes(e.slot) ? 'swing' : 'swipe', x);
        if (e.kind === 'mobility') play('dash', x);
        if (e.kind === 'parry' || e.kind === 'buff') play('scan', x);
      }
      if (e.type === 'projectile' && !e.index) {
        // The first projectile can already be gone after a point-blank hit.
        const q = state.projectiles.find(p => p.id === e.id);
        const move = q?.def || actor.f.combat.moves[e.slot];
        play(launches[move?.tag] || 'pulse', q ? q.x - q.vx : x);
      }
      if (e.type === 'damage') {
        // A block also produces a damage event. Give it only the guard cue.
        const target = e.target === 1 ? state.b : state.a;
        play(e.blocked ? 'guard' : e.amount >= 800 ? 'crush' : 'hit', target.x);
      }
      // The portal unloads the iframe on matchEnd. Pass8 has already credited
      // the winning side at roundEnd and leaves the arena visible for 90 ticks.
      if (e.type === 'roundEnd') {
        if (e.winner===-1) cue('draw',null);
        else if (e.winner===0 || e.winner===1) cue('win',e.winner ? state.b : state.a);
        else {
          // Older recordings may not identify the winner.
          const decisive = state.a.wins >= state.rounds || state.b.wins >= state.rounds;
          play(decisive ? 'final' : 'round', 640);
        }
      }
      if (cues[e.type]) play(cues[e.type], x);
    }
    for (const fx of state.fx) {
      if (fx.kind === 'blast' && fx.t === fx.max) play('blast', fx.x);
    }
  }

  function create(button) {
    const Context = root.AudioContext || root.webkitAudioContext;
    const bank = new Map(), active = new Set(), recent = new Map();
    const endingBank = new Map();
    const stepBank = new Map();
    const cadence = {intro:0,win:0,draw:0,taunt:0,outro:0};
    const announced = new Set();
    let callRound, callCount=0, pendingIntro;
    let stepState, stepRound, stepFrame, stepStage, stepCount = 0, lowCount = 0;
    let feet = new WeakMap();
    let endingKey, endingVoice, finalCount = 0, panelCount = 0, debrisCount = 0, disposed = false;
    let context, output, bus, available = !!Context, muted = false, volume = 0, count = 0;
    let lastState, lastFrame, phase;
    const inAir = new WeakSet(), pending = new Set();
    function enabled() { return available && !muted && volume > 0; }
    function syncButton() {
      if (!button) return;
      button.disabled = !available || !volume;
      button.textContent = enabled() ? 'SON' : 'MUET';
      button.setAttribute('aria-pressed', String(enabled()));
      button.title = !available ? 'Audio indisponible sur cet appareil' :
        !volume ? 'Volume à zéro dans les options CQC' :
        enabled() ? 'Couper les effets sonores' : 'Activer les effets sonores';
    }
    function silence() {
      pendingIntro=null;
      for (const stop of active) stop();
      recent.clear();
    }
    function refresh() {
      let settings;
      try {
        muted = root.localStorage.getItem(PREFERENCE) === 'off';
        settings = JSON.parse(root.localStorage.getItem(PROFILE))?.settings;
      } catch { /* Storage is optional, including inside embedded game modes. */ }
      const percent = n => Number.isFinite(Number(n)) ? Math.max(0, Math.min(100, Number(n))) : 80;
      volume = percent(settings?.masterVolume) * percent(settings?.sfxVolume) / 10000;
      if (output) output.gain.value = volume * .8;
      if (!enabled()) silence();
      syncButton();
    }
    function unlock() {
      if (disposed || !enabled() || root.document.hidden) return;
      try {
        if (!context) {
          context = new Context({latencyHint: 'interactive'});
          bus = context.createDynamicsCompressor();
          bus.threshold.value = -12;
          bus.knee.value = 8;
          bus.ratio.value = 5;
          bus.attack.value = .003;
          bus.release.value = .15;
          output = context.createGain();
          output.gain.value = volume * .8;
          bus.connect(output);
          output.connect(context.destination);
        }
        if (context.state !== 'running') context.resume().then(flushIntro).catch(() => {});
        else flushIntro();
      } catch {
        available = false;
        syncButton();
      }
    }
    function play(name, x, sequence, step, lowSide, call) {
      if (active.size >= MAX_VOICES) return;
      const pan = Math.max(-.72, Math.min(.72, (x - 640) / 800));
      const key = call ? name+'/'+call.side : step ? 'step' + step.side : lowSide !== undefined ?
        name + '/' + lowSide : name + (pan < 0 ? 'L' : 'R');
      const now = context.currentTime;
      if (now - (recent.get(key) ?? -1) < (step ? .09 : call || name === 'denied' ? .24 : .028)) return;
      const pool = step ? stepBank : sequence ? endingBank : bank;
      if (!pool.has(name)) pool.set(name, call ?
        render(context,null,null,callScore(call.kind,call.profile,call.defeat)) : step ?
        stepBuffer(context, step.id, stepStage, step.contact) : render(context, name, sequence));
      const source = context.createBufferSource(), panner = sequence ? null : context.createStereoPanner?.();
      source.buffer = pool.get(name);
      if (step) {
        source.playbackRate.value = step.rate;
      } else if (!call && !sequence && !['final', 'engage', 'round', 'restore', 'relay', 'assist'].includes(name)) {
        source.playbackRate.value = 1 + (((count - stepCount - callCount) * 7) % 13 - 6) * .006;
      }
      if (panner) {
        panner.pan.value = pan;
        source.connect(panner);
        panner.connect(bus);
      } else source.connect(bus);
      function release() {
        source.onended = null;
        source.disconnect();
        panner?.disconnect();
        if (endingVoice === stop) endingVoice = null;
        active.delete(stop);
      }
      function stop() { source.stop(); release(); }
      source.onended = release;
      // A late animation frame can put two beats very close together. Keep
      // just the newest one without cancelling unrelated combat effects.
      if (sequence) endingVoice?.();
      source.start();
      if (sequence) endingVoice = stop;
      active.add(stop);
      // A cold render can itself take longer than the repeat window on a
      // busy device. Debounce from playback, not from buffer allocation.
      recent.set(key, context.currentTime);
      if (lowSide !== undefined) lowCount++;
      count++;
      return true;
    }
    // Audio may still be locked at the first pose. The first user action
    // can start that call only while the whole chime still fits. Do not
    // queue results, taunts or an intro left behind by a pause or retry.
    function flushIntro() {
      const subject=pendingIntro;
      pendingIntro=null;
      if (subject && lastState?.phase==='intro' && lastState.phaseT>40) cue('intro',subject);
    }
    function cue(kind,subject) {
      const id=subject?.f?.id;
      if (!callKinds.has(kind) || (kind==='draw' ? subject!=null : typeof id!=='string' || !id) ||
          disposed || !enabled() || root.document.hidden || lastState?.paused) return false;
      const side=subject?.slot===1 ? 1 : 0;
      const result=kind==='win' || kind==='draw';
      const once=result ? 'result' : kind==='intro' ? 'intro/'+side : kind;
      // The state event and the first visible result pose may both arrive
      // in the same round. The first one owns its single win or draw voice.
      if (kind!=='taunt' && lastState && announced.has(once)) return false;
      if (context?.state!=='running') {
        if (kind==='intro' && lastState?.phase==='intro' && lastState.phaseT>40) pendingIntro=subject;
        return false;
      }
      const profile=signatures.get(id) || machineCall;
      const defeat=(kind==='win' || kind==='outro') &&
        (subject.ai===true || (side===1 && lastState?.options?.mode==='cpu'));
      const voice=kind==='draw' ? 'both' : profile===machineCall ? 'machine' : id;
      const name='call/'+kind+'/'+voice+(defeat?'/cpu':'');
      const x=Number.isFinite(subject?.x) ? subject.x : 640;
      // Keep the result audible on both speakers, even at a corner.
      const position=kind==='draw' ? 640 : kind==='taunt' ? x : 640+(x-640)*.54;
      try {
        if (!play(name,position,null,null,undefined,{kind,profile,defeat,side})) return false;
        if (kind!=='taunt' && lastState) announced.add(once);
        cadence[kind]++;
        callCount++;
        return true;
      } catch {
        // A missing optional accent should not disable the combat bus.
        return false;
      }
    }
    // The animation driver owns the distance integral and emits one contact
    // on the crossing tick, including when walking backwards. Never infer
    // another contact from the passage of time or from the camera.
    function steps(state, stageId) {
      if (!state || !Number.isInteger(state.frame)) return 0;
      if (stepState !== state || stepRound !== state.round || stepFrame > state.frame) {
        stepState = state;
        stepRound = state.round;
        stepFrame = null;
        feet = new WeakMap();
      }
      if (stepFrame === state.frame) return 0;
      stepFrame = state.frame;
      if (disposed || !enabled() || context?.state !== 'running' || root.document.hidden ||
          state.phase !== 'fight' || state.finished || state.paused || !floors.has(stageId) ||
          !root.VeilbreakWalk?.motion) return 0;
      if (stepStage !== stageId) {
        stepBank.clear();
        stepStage = stageId;
      }
      let played = 0;
      for (let side = 0; side < 2; side++) {
        // Leave three voices free for immediate combat feedback.
        if (active.size >= MAX_VOICES - 3) break;
        const actor = side ? state.b : state.a, id = actor?.f?.id;
        if (!shoes.has(id) || !actor.onGround || actor.life <= 0 ||
            actor.hit || actor.blockstun || actor.attack || actor.crouch || actor.block || actor.cool) continue;
        const motion = root.VeilbreakWalk.motion(actor);
        if (!motion || motion.frame !== stepFrame || !Number.isFinite(motion.delta) ||
            !Number.isFinite(motion.stride) || Math.abs(motion.delta) < .01 ||
            Math.abs(motion.delta) > motion.stride*.25 ||
            (motion.contact !== 'near' && motion.contact !== 'far')) continue;
        const last = feet.get(actor);
        if (last && stepFrame - last.frame < 7) continue;
        const contact = motion.contact, index = last ? (last.index + 1) % 5 : 0;
        const rate = [1, .989, 1.014, 1.006, .98][index];
        try {
          if (play(id + '/' + contact, actor.x, null, {side, id, contact, rate})) {
            feet.set(actor, {frame:stepFrame, index});
            stepCount++;
            played++;
          }
        } catch {
          // A rejected optional footstep must not suppress the rest of the mix.
          break;
        }
      }
      return played;
    }
    function plateSound(id, index, beat) {
      if (disposed || !enabled() || context?.state !== 'running' || root.document.hidden ||
          !panels.has(id) || (index !== 0 && index !== 1)) return false;
      try {
        // A plate is a normal effect. Both can fall at once, independently
        // of a round transition and without occupying the cinematic voice.
        return !!play(panels.get(id)[index][beat], 640);
      } catch {
        available = false;
        silence();
        syncButton();
      }
      return false;
    }
    function panelCue(id, index, beat) {
      if ((beat !== 'release' && beat !== 'land') || !plateSound(id, index, beat)) return false;
      panelCount++;
      return true;
    }
    function debrisCue(id, index, guarded) {
      if (typeof guarded !== 'boolean' || !plateSound(id, index, guarded ? 'glance' : 'brush')) return false;
      debrisCount++;
      return true;
    }
    function finalCue(winnerId,index,againstMachine,beat) {
      const profile=signatures.get(winnerId), part=beats.get(beat);
      if (disposed || !enabled() || context?.state!=='running' || root.document.hidden ||
          !profile || part===undefined || !Number.isInteger(index) || index<0 || index>2 ||
          typeof againstMachine!=='boolean') return false;
      try {
        const key=winnerId+'/'+index+'/'+Number(againstMachine);
        // Keep only the current ending in the cache (three short stereo
        // buffers). Its visual controller owns timing, pauses and skipping.
        if (endingKey!==key) { endingBank.clear(); endingKey=key; }
        if (play(key+'/'+beat,640,finalScore(profile,index,againstMachine,part))) {
          finalCount++;
          return true;
        }
      } catch {
        available=false;
        silence();
        syncButton();
      }
      return false;
    }
    function tick(state) {
      if (lastState === state && lastFrame === state.frame) return;
      if (lastState !== state || callRound !== state.round || lastFrame > state.frame) {
        announced.clear();
        callRound=state.round;
        pendingIntro=null;
      }
      if (lastState !== state) {
        silence();
        pending.clear();
        phase = null;
        lastState = state;
      }
      lastFrame = state.frame;
      const engage = phase === 'intro' && state.phase === 'fight';
      phase = state.phase;
      if (phase!=='intro' || state.paused || state.phaseT<=40) pendingIntro=null;
      if (disposed || state.paused || !enabled() || context?.state !== 'running' || root.document.hidden) {
        pending.clear();
        inAir.delete(state.a);
        inAir.delete(state.b);
        return;
      }
      try {
        if (engage) play('engage', 640);
        route(state, play, cue);
        // A delayed burst is registered all at once, but sounds as each round
        // starts travelling. Retain the object across immediate collisions.
        for (const q of pending) {
          if (q.age === 1) play(launches[q.def.tag] || 'pulse', q.x - q.vx);
        }
        pending.clear();
        for (const q of state.projectiles) {
          if (q.age === 0 && q.delay === 0) pending.add(q);
        }
        for (const actor of [state.a, state.b]) {
          if (!actor.onGround) inAir.add(actor);
          else if (inAir.delete(actor)) play('land', actor.x);
        }
      } catch {
        // Audio device errors must never interrupt combat or campaign saves.
        available = false;
        silence();
        syncButton();
      }
    }
    refresh();
    button?.addEventListener('click', () => {
      muted = !muted;
      try { root.localStorage.setItem(PREFERENCE, muted ? 'off' : 'on'); } catch { /* session only */ }
      syncButton();
      if (muted) silence();
      else unlock();
    });
    for (const type of ['pointerdown', 'pointerup', 'keydown', 'touchend']) {
      root.addEventListener(type, unlock, {capture: true, passive: true});
    }
    root.addEventListener('storage', e => {
      if (!e.key || e.key === PROFILE || e.key === PREFERENCE) refresh();
    });
    root.document.addEventListener('visibilitychange', () => { if (root.document.hidden) silence(); });
    root.addEventListener('pagehide', e => { if (!e?.persisted) disposed=true; silence(); });
    return Object.freeze({
      tick, silence, unlock, cue, finalCue, panelCue, debrisCue, steps,
      snapshot: () => ({
        supported: available, enabled: enabled(), volume,
        context: context?.state || 'idle', cues: count, finalCues: finalCount, panelCues: panelCount,
        debrisCues: debrisCount, lowCues: lowCount, steps: stepCount, active: active.size,
        cadence:{...cadence}
      })
    });
  }
  root.VeilbreakAudio = Object.freeze({create, stepBuffer});
})(globalThis);
