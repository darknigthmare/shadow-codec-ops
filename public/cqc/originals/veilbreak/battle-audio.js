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

  // Load, casing resonance, decay and delay of the sliding joint. Only
  // articulated walkers belong here. Tracks, rotors and hovering hulls do not.
  const pads = new Map([
    ['vb_boss_umbra_r1',        [.51, 218,  76, 11, 'catch']],
    ['vb_boss_cinder_pump',     [.72, 152, 123, 19, 'pump']],
    ['vb_boss_counterweight',   [.81, 118, 144, 34, 'cable']],
    ['vb_boss_spanbreaker',     [.87, 108, 163, 18, 'truss']],
    ['vb_boss_stilt_04',        [.95,  94, 206, 29, 'link']],
    ['vb_boss_custodian_k8',    [1.04, 89, 231, 43, 'press']],
    ['vb_boss_drydock_goliath', [1.13, 74, 289, 54, 'crane']]
  ]);
  function padBuffer(context, profile, floor, near) {
    const [load, base, tail, delay, joint] = profile;
    const [material, hz, echo, room] = floor;
    const weight = load * (near ? 1 : .86), pitch = base * (near ? 1 : 1.11);
    // Keep an audible upper edge on phone speakers. One buffer contains
    // the whole diagonal, including the cylinder seating under its load.
    const soft = material === 'wet' || material === 'rubber';
    const parts = [
      tone(pitch*1.41, pitch*.51, tail, .215, 0, 4),
      air(1210, 97, tail*.76, .317, 0, 3),
      tone(pitch*3.47, pitch*1.69, tail*.73, .081, 4),
      air(3820, 390, 38, soft ? .114 : .172, delay, 2),
      air(970, 177, tail*.54, room*1.48, Math.min(echo,tail*.45), 8)
    ];
    switch (joint) {
      case 'catch':
        parts.push(air(5700, 1820, 23, .216, 1, 1), tone(1562, 884, 53, .05, 7),
          air(3100, 650, 46, .22, near ? 19 : 29, 2), tone(718, 412, 47, .051, near ? 21 : 31));
        break;
      case 'pump':
        parts.push(air(910, 4520, 137, .32, 9, 41), air(4600, 370, 97, .146, 54),
          air(5170, 1310, 94, .102, 47, 22), tone(616, 318, 61, .074, 71));
        break;
      case 'cable':
        parts.push(tone(623, 343, 153, .076, 11), air(376, 2791, 134, .252, 19, 34),
          tone(874, 687, 119, .051, 32, 19), tone(1407, 1206, 105, .021, 43, 16));
        break;
      case 'truss':
        parts.push(tone(772, 578, 140, .064, 21), air(2760, 270, 99, .188, 35, 3),
          air(1350, 146, 131, .222, 8), air(678, 105, 121, .321, 27));
        break;
      case 'link':
        parts.push(air(7260, 2270, 56, .198, 7), tone(1287, 1003, 180, .055, 33),
          tone(379, 312, 137, .076, 44), air(1182, 3624, 144, .125, 43, 41),
          tone(2287, 2189, 122, .034, 74), air(3183, 650, 70, .149, 79, 3));
        break;
      case 'press':
        parts.push(air(2300, 370, 215, .267, 32, 54), air(5240, 620, 153, .15, 77, 42),
          tone(364, 215, 137, .097, 46), tone(619, 429, 84, .05, 105, 8));
        break;
      case 'crane':
        parts.push(air(527, 129, 244, .42, 13), air(1860, 473, 211, .168, 61, 36),
          tone(421, 318, 189, .058, 54), air(2690, 1465, 65, .138, 127),
          tone(136, 71, 193, .112, 78, 13), tone(1392, 1241, 151, .029, 128));
        break;
    }
    switch (material) {
      case 'wet': {
        parts.push(air(hz, 6940, tail*.67, .185, 0, 23), air(5750, 1030, tail*.53, .191, delay+8, 24));
        for (let i=0; i<5; i++) {
          const t = delay + tail*[.21,.26,.38,.48,.53][i];
          const bubble = [730,1237,986,1765,1263][i];
          parts.push(tone(bubble, bubble*1.79, 46, .036, t), air(7250, 1730, 35, .095, t-3, 1));
        }
        break;
      }
      case 'concrete':
        parts.push(air(hz*2.7, 408, 44, .277, 0, 2), air(hz, 301, 79, .193, delay),
          air(hz*1.8, 678, 63, .115, delay+20, 7));
        break;
      case 'steel':
        parts.push(tone(hz, hz*.965, tail, .119), tone(hz*3.43, hz*3.39, tail*.93, .073, 3),
          tone(hz*5.73, hz*5.71, tail*.85, .041, 16), air(hz*9, 419, 109, .147, 6));
        break;
      case 'grate':
        parts.push(tone(hz, hz*.96, tail*.79, .118), air(6890, 1127, 35, .233, 0, 2),
          tone(hz*3.27, hz*3.21, 136, .068, 12), air(5311, 1870, 61, .156, delay+31));
        break;
      case 'tile':
        parts.push(air(hz*1.82, 1270, 46, .211), tone(hz*.56, hz*.538, 129, .066, 5),
          air(hz*1.62, 348, 71, .105, delay+18));
        break;
      case 'lino': parts.push(air(hz*.61, hz*2.36, 81, .226, 8, 17), tone(hz*.78, hz*.62, 65, .037, delay)); break;
      case 'rubber': parts.push(air(hz*1.71, 287, 72, .267), tone(hz*.29, hz*.58, 81, .046, 5, 14)); break;
    }
    for (const part of parts) part.level *= weight;
    return render(context, null, null, parts);
  }

  // Read the same layout as draw(), without loading images, touching the
  // canvas or advancing any joint. Use the centre of the newly planted pads
  // in world coordinates, even when two or three pads land together.
  function plant(state, p, rig, prior) {
    const shape = root.VeilbreakSpace?.shape(p);
    if (!shape?.machine || !rig?.layout) return;
    const pose = root.VeilbreakMachinery?.pose?.(p, shape.w, shape.h, state.frame, 0, false);
    if (!Number.isFinite(pose?.walk) || pose.settle) return;
    const bounds = state.options?.veilbreakBounds?.[p.slot+':'+p.f.id];
    const carrier = rig === root.VeilbreakIndustrial;
    if (carrier && (!bounds?.w || !bounds.h || typeof root.Path2D !== 'function')) return;
    const layout = rig.layout(pose, bounds);
    let mask = 0, sum = 0, n = 0, front = 0, depth = -Infinity;
    function pad(i, down, x, z) {
      // The leading diagonal includes the foremost foot. Articulated
      // layers are ordered back to front, carriers use the ankle depth.
      if (z > depth) { front = 1 << i; depth = z; }
      if (!down) return;
      const bit = 1 << i;
      mask |= bit;
      if (!(prior & bit)) { sum += x; n++; }
    }
    if (rig === root.VeilbreakStilt) {
      pad(0, layout.near.lift < 1e-8, (layout.near.dx-386)*shape.h/1000, 1);
      pad(1, layout.far.lift < 1e-8, (layout.far.dx+386)*shape.h/1000, 0);
    } else {
      const width = rig === root.VeilbreakGoliath ? 1756 : 1519;
      for (let i=0; i<layout.legs.length; i++) {
        const leg = layout.legs[i];
        const u = carrier ? (leg.a-bounds.x)/bounds.w : leg.foot.x/width;
        pad(i, carrier ? leg.pad.planted : leg.planted, (u-shape.pivot)*shape.w, carrier ? leg.b-leg.pad.y : i);
      }
    }
    return {mask, x:n ? p.x+p.face*sum/n : undefined, contact:mask & ~prior & front ? 'near' : 'far'};
  }

  // A dry mono buffer, also usable on the offline audio timeline. All live
  // playback goes through the same panner, compressor and SFX gain as combat.
  function stepBuffer(context, actorId, stageId, contact) {
    const shoe = shoes.get(actorId), floor = floors.get(stageId);
    if (!floor || (contact !== 'near' && contact !== 'far')) return null;
    if (pads.has(actorId)) return padBuffer(context, pads.get(actorId), floor, contact === 'near');
    if (!shoe) return null;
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

  // Short, dry accents share the 24 kHz mono path used by the footsteps.
  // All components use the same transient envelope as the combat effects.
  const echoes = {
    sidearm: [air(7280,630,65,.66), tone(372,97,128,.38), air(2100,230,151,.55,9), tone(1005,590,39,.134,77)],
    carbine: [air(6020,1130,104,.79), tone(253,52,146,.49), air(3260,313,196,.58,10), air(4920,450,86,.32,64)],
    sentry: [air(5170,810,93,.63), tone(210,66,201,.51), tone(542,270,131,.136,7), air(2890,230,203,.58,14), tone(490,295,75,.13,109)],
    aerial: [air(8270,3150,72,.61), tone(406,113,89,.35), air(3710,510,121,.58,12), tone(1690,912,76,.09,51)],
    ballast: [air(860,3460,154,.5,0,23), tone(211,55,216,.36), air(3170,380,163,.42,35), tone(710,422,125,.13,16), tone(974,611,83,.09,66)],
    piston: [air(3140,290,163,.78), tone(205,71,179,.46), air(6980,2420,163,.45,13,16), tone(91,51,189,.11,23)],
    coolant: [air(8400,1510,166,.55), tone(673,240,96,.17), air(2470,7020,195,.43,11,45), tone(1451,1024,65,.087,26)],
    puck: [air(3680,1090,52,.51), tone(409,162,94,.22), tone(2310,1310,109,.124,12), air(1100,3890,113,.38,26,17)],
    tag: [tone(640,123,71,.257), air(5450,985,88,.54), air(7460,3400,86,.32,24), tone(2350,2210,52,.07,17)],
    lob: [air(920,4790,131,.46,0,26), air(4120,420,102,.44,29), tone(278,177,73,.14,18), tone(1410,1090,66,.095,48)],
    eject: [air(4200,660,72,.6), tone(545,118,98,.24), air(1680,380,152,.41,28), tone(899,602,68,.08,34)],
    mortar: [air(2450,530,155,.75), tone(165,43,265,.5), air(1180,89,247,.7,36), tone(440,196,158,.12,21)],
    // Readiness and motion. The longest lock fits in six simulation frames.
    breech: [air(6280,2110,43,.32), tone(1170,701,69,.11), air(3270,540,53,.34,31), tone(436,252,49,.09,38)],
    tension: [air(493,4990,85,.37,0,25), tone(208,630,83,.12,0,29), tone(649,1220,66,.05,12,25)],
    prime: [tone(910,2150,70,.09,0,19), air(1620,7010,77,.28,0,25), air(5120,1730,42,.18,43)],
    strut: [air(590,4160,115,.39,0,44), tone(124,330,121,.15,0,38), tone(405,718,84,.07,19,30), air(4130,540,56,.19,63)],
    drive: [air(430,1790,182,.47,0,24), tone(214,49,164,.31), tone(751,310,105,.09,5), air(3240,310,127,.51,54)],
    edge: [air(1470,7100,112,.49,0,28), tone(2610,1820,136,.108,20), air(4710,860,99,.37,37), tone(1040,737,130,.096,27)],
    spring: [air(3100,450,45,.4), tone(232,479,82,.105), air(860,3700,64,.28,19,16)],
    follow: [air(4750,1660,57,.44), tone(372,1032,92,.107), air(1840,6190,91,.31,14,27), tone(1810,1310,64,.056,21)],
    handoff: [air(425,3910,116,.38,0,33), air(3260,590,86,.31,34), tone(540,370,75,.08,22)],
    // Change of support only. No guard hit or success transient.
    sleeve: [air(730,4190,108,.296,0,18), air(3610,970,108,.222,34,11), tone(583,374,60,.063,28)],
    webbing: [air(3300,770,64,.231,0,6), tone(850,493,67,.074,7), air(2110,630,85,.247,23,11), tone(304,202,79,.079,36,3)],
    kneel: [air(2020,390,116,.272,0,13), tone(279,140,111,.094,8,19), air(4580,1370,78,.213,38,12)],
    hem: [air(3920,610,144,.247,0,18), air(570,2110,88,.202,17,25), air(2270,380,67,.153,64,7)],
    joint: [air(3210,760,94,.235,0,8), tone(655,314,84,.104,0,18), tone(237,172,111,.081,17), air(4740,1050,49,.225,48)],
    buttress: [air(2470,310,95,.29), tone(166,71,149,.164,0,5), tone(321,238,93,.067,14), air(6100,2190,64,.201,37), tone(831,781,88,.044,44)],
    // Opening a real counter, before the catch. Tool handles, coated
    // shafts, hinge and bare edges have different mechanical envelopes.
    stopBar: [air(3800,760,54,.36), tone(479,236,96,.145), tone(141,84,97,.116,9), air(1760,520,74,.315,23,7)],
    ferrule: [air(6130,1410,66,.346,0,7), tone(1370,1030,94,.091,6), tone(435,274,91,.128,23), air(2680,680,68,.245,24)],
    rubber: [air(1100,4400,84,.341,0,14), tone(365,857,64,.083,3,13), air(3010,320,72,.393,17,7), tone(307,104,75,.108,23,4)],
    stock: [air(3900,950,56,.346,0,5), tone(643,341,64,.113,5), air(2770,540,70,.366,24), tone(277,138,76,.093,29)],
    traverse: [air(1630,7870,76,.37,0,17), tone(1580,2620,82,.086,5,11), air(6640,1570,60,.257,19), tone(3450,2320,79,.061,21,3)],
    hinge: [air(5600,1920,44,.354), tone(2070,1590,68,.093,7), air(4370,810,59,.32,23), tone(1120,920,79,.101,24), tone(392,291,63,.075,36)],
    lockPlate: [air(6310,1290,55,.313,0,3), tone(780,450,75,.124), tone(237,168,112,.146,26), air(3810,571,92,.351,31), tone(1140,995,87,.059,34)],
    cover: [air(970,3710,95,.431,0,19), tone(376,770,81,.104,5,15), air(5200,540,78,.35,44), tone(815,594,80,.091,46)],
    // The magazine, bolt, injector or feed commits on the reload event.
    pouch: [air(930,3980,90,.32,0,9), air(6100,1940,59,.41,28), tone(735,450,59,.12,29), air(3700,320,85,.42,76), tone(345,161,91,.156,79)],
    serviceMag: [air(5320,930,53,.409), tone(307,164,92,.146), air(7890,1700,54,.36,52), tone(1260,910,52,.096,54), tone(463,296,68,.133,68)],
    dose: [air(2200,910,63,.32), tone(760,418,84,.129), tone(1570,1220,57,.086,22), air(7210,2100,143,.348,43,9), air(4160,470,51,.266,111)],
    longMag: [air(3130,530,61,.401), tone(259,135,118,.196), air(1880,6210,97,.32,19,24), air(5610,1250,73,.456,92), tone(806,451,96,.115,92), tone(297,171,103,.175,96)],
    bolt: [air(6290,1540,51,.379), tone(1190,1010,62,.13), air(1390,6800,110,.37,11,45), tone(870,1650,75,.074,32,14), air(4160,440,58,.41,117), tone(417,246,85,.167,119)],
    breechDoor: [air(2480,384,100,.42), tone(157,111,125,.175), tone(717,582,90,.084,6), air(3120,461,99,.434,96), tone(253,130,114,.184,97), air(7010,2380,54,.223,112)],
    hopper: [air(3800,760,56,.362), tone(860,756,76,.107), air(5900,1620,51,.342,44), tone(631,554,79,.114,45), air(3940,340,86,.39,116), tone(228,147,123,.186,118)],
    chainFeed: [tone(276,175,114,.174), air(4210,910,62,.36), air(6130,1920,51,.38,37), tone(1240,970,65,.112,38), air(7300,950,56,.395,68), tone(910,780,73,.105,69), air(2160,610,108,.384,94), tone(396,202,97,.145,99)],
    // A check on a full gauge is just a touch, with no cycle or flow.
    checkWell: [air(3200,590,63,.264,0,4), tone(428,230,71,.091,3), air(6210,1610,31,.164,14)],
    checkFin: [air(6290,1240,39,.235), tone(1730,1440,73,.083,2), tone(561,337,64,.079,4)],
    checkPack: [air(1750,535,64,.239,0,7), tone(550,278,70,.089,6), air(3720,1150,40,.165,14)],
    checkValve: [air(3890,680,43,.249), tone(916,621,70,.092), tone(246,149,92,.108,5)],
    // Pressure and electricity. Short hiss only when heat was removed.
    trimVent: [air(4840,1610,44,.285), tone(973,830,76,.094,2), air(8100,1630,126,.373,12,8), air(4700,620,87,.18,38,12)],
    finVent: [air(6300,910,54,.263), tone(1400,1020,91,.102), air(4120,8610,172,.347,5,21), air(7960,2130,228,.374,39,22), tone(721,278,180,.072,23,21)],
    kilnVent: [tone(430,156,135,.163), air(3160,410,84,.394), air(2060,7100,204,.358,6,36), air(6730,935,283,.381,54,24), tone(315,93,214,.15,18,23), air(1330,408,239,.238,68,31)],
    linePrime: [air(4220,1030,48,.334), tone(623,384,65,.133), air(8360,1730,137,.32,8,7), air(2300,431,114,.304,76,15), tone(223,147,71,.085,93)],
    ramPrime: [air(2780,640,91,.361), tone(207,96,129,.172), air(820,4100,146,.37,24,39), tone(146,339,124,.103,29,39), air(2910,540,76,.329,132), tone(423,226,86,.108,134)],
    breakerSet: [air(7230,2800,59,.359), tone(932,350,68,.096), air(4100,670,77,.33,34), tone(360,139,92,.122,35), air(814,5470,76,.27,44,31)],
    servoZero: [tone(431,970,109,.107,0,21), air(1570,6180,104,.292,0,14), tone(953,256,95,.114,52,16), air(4710,915,59,.343,95), tone(307,149,86,.126,96)],
    cellSeat: [air(4120,830,73,.356), tone(533,317,77,.13), air(5760,940,44,.337,57), tone(1050,930,74,.089,57), air(610,4210,126,.326,70,37), tone(191,433,129,.131,68,33)],
    fieldPack: [air(1230,5410,93,.332,0,13), air(3780,480,88,.358,37), tone(569,246,92,.134,39), tone(976,860,51,.078,43), air(6970,1630,52,.247,71)],
    motorWind: [air(5370,1290,55,.297), tone(610,353,61,.111), tone(274,673,130,.117,17,27), air(960,4250,129,.361,17,38), air(3100,380,83,.363,103), tone(218,119,111,.134,104)],
    tankFill: [air(3010,630,79,.347), tone(536,272,92,.12), air(1180,5360,178,.408,9,38), tone(99,212,182,.142,11,31), air(3900,518,94,.406,128), tone(208,93,136,.177,131), tone(731,627,105,.078,137)],
    // Contacts. A single transient carries the material of each event.
    rewind: [air(314,4360,171,.47,0,39), tone(310,910,123,.12,13,27), tone(812,350,137,.108,86), air(3710,390,136,.32,89)],
    intercept: [air(7240,2910,65,.66), tone(3180,1930,96,.112), tone(756,340,143,.2,9), air(4710,650,126,.36,31)],
    plate: [air(6350,1860,62,.76), tone(281,94,164,.37), tone(1490,1361,120,.165,3), tone(504,434,205,.116,9), air(3420,325,124,.47,13)],
    shear: [air(6810,2600,69,.69), tone(2420,2110,157,.113), air(3250,375,148,.49,29), tone(225,87,136,.244,7)],
    needle: [tone(399,141,83,.206), air(7080,1420,58,.51), air(1770,450,78,.4,14)],
    spray: [air(7040,4010,97,.37), tone(360,124,91,.21), tone(2210,2170,102,.089,7), air(5920,750,223,.52,21,19)],
    clamp: [air(4680,830,54,.68), tone(519,243,92,.207), tone(156,70,139,.27,14), air(3100,380,91,.54,26), tone(1630,1070,98,.083,43)],
    arc: [air(7700,1160,52,.61), tone(560,113,133,.25), air(6430,2610,67,.4,31), tone(1905,502,78,.083,57), air(3280,471,91,.43,73)],
    scatter: [air(6410,1930,49,.55), tone(1970,1490,126,.131), tone(3760,3720,96,.088,21), air(4580,650,186,.43,40)],
    signal: [tone(2210,1070,71,.119), air(4380,677,79,.44), tone(614,101,128,.22,6), air(6880,1620,104,.31,37)],
    // A boss changes its drive at two thresholds. Let the initial impact
    // through before the change of mechanism, even on a double panel loss.
    engageGear: [air(1050,4280,168,.32,0,54), tone(93,341,192,.179,0,63), tone(511,844,127,.073,34,41), air(3760,430,89,.34,142)],
    vent: [air(5280,1860,270,.37,0,38), tone(306,104,224,.169,8,31), air(2650,359,206,.31,65,57), tone(190,72,175,.135,120)],
    brace: [air(680,4410,103,.31,0,39), tone(390,217,104,.113,24), air(4300,730,73,.3,81), tone(811,690,68,.07,95)],
    buckle: [air(5430,1900,71,.29,5,16), tone(680,342,83,.115,21), air(3900,560,166,.34,59,23), tone(265,133,98,.121,97)]
  };

  const equipment = {
    vb_proj_service_round:'sidearm', vb_proj_carbine_round:'carbine',
    vb_proj_sentry_round:'sentry', vb_proj_drone_round:'aerial',
    vb_proj_ballast_head:'ballast', vb_proj_pressure_capsule:'piston',
    vb_proj_coolant_canister:'coolant', vb_proj_signal_puck:'puck',
    vb_proj_tracking_tag:'tag', vb_proj_cordon_grenade:'lob',
    vb_proj_demining_charge:'eject', vb_proj_coupling_charge:'mortar'
  };
  const traps = {
    vb_prop_floor_clamp:'clamp', vb_prop_ground_probe:'arc',
    vb_prop_reflector_lure:'scatter', vb_prop_signal_relay:'signal'
  };
  const launches = {
    ballistic: 'pulse', precision: 'snap', wire: 'hook', tranq: 'hiss',
    impact: 'snap', recon: 'scan', explosive: 'latch', rocket: 'thrust'
  };
  const cues = {
    jump: 'leap', dash: 'dash', trapPlaced: 'latch', trapRecall: 'latch',
    heal: 'restore', observe: 'scan', mark: 'scan', denied: 'denied',
    teamDenied: 'denied', observeMiss: 'denied', reflect: 'deflect', parry: 'deflect',
    barrier: 'deflect', throwTech: 'guard', guardBreak: 'break', tagInterrupted: 'break',
    assistStart: 'assist', tagComplete: 'relay', knockoutTag: 'relay'
  };
  const launch = move => equipment[move?.asset_id] || launches[move?.tag] || 'pulse';
  const metal = p => p.f.visual?.kind === 'machine' || p.f.visual?.outfit === 'cyborg';
  const screenX = (s,x) => x == null ? 640 : x * (root.VeilbreakSpace?.view?.(s)?.zoom || 1);
  function drive(actor, move) {
    return move?.kind === 'melee' && move.tag === 'strike' && move.slot === 'specialForward' &&
      (metal(actor) && actor.f.category === 'boss' || move.travel && move.startup >= 25);
  }
  const profileRate = f => Math.max(.74, 1.12 - .035 * (f.loreHeightMeters || 2));
  function grip(f) {
    switch (f.id) {
      case 'vb_breakwater': return 'stopBar';
      case 'vb_pale_current': return 'rubber';
      case 'vb_enemy_quay_patrol': case 'vb_lockstep': return 'stock';
      case 'vb_morrow_6': case 'vb_enemy_cold_cutter': return 'traverse';
      case 'vb_enemy_cable_rigger': case 'vb_boss_switch_queen': return 'hinge';
      default: return 'ferrule';
    }
  }
  function contact(e, actor, victim, point, disarmed, armoured) {
    if (armoured || disarmed || point?.metal || metal(victim)) return 'plate';
    if (e.tag === 'blade') return 'shear';
    if (e.tag === 'electric') return 'arc';
    if (e.tag === 'recon') return 'signal';
    if (e.tag === 'tranq') return 'needle';
    if (e.tag === 'wire') return 'clamp';
    if (e.tag === 'impact' && actor.f.combat?.moves?.[e.slot]?.asset_id === 'vb_proj_coolant_canister') return 'spray';
    return e.amount >= 800 ? 'crush' : 'hit';
  }

  const feeds = {
    vb_proj_pdw_round:'pouch', vb_proj_service_round:'serviceMag', vb_proj_tranq_dart:'dose',
    vb_proj_carbine_round:'longMag', vb_proj_precision_round:'bolt', vb_proj_cordon_grenade:'breechDoor',
    vb_proj_demining_charge:'hopper', vb_proj_sentry_round:'chainFeed'
  };
  function supply(f, kind, amount, capacity) {
    if (kind === 'reload') return amount > 0 ? feeds[f.combat.moves.special?.asset_id] || 'serviceMag' : 'checkWell';
    if (f.combat?.resource?.kind === 'heat') {
      if (!(amount < 0)) return 'checkFin';
      if (-amount < capacity * .5) return 'trimVent';
      return f.id === 'vb_boss_kiln_saint' ? 'kilnVent' : 'finVent';
    }
    const machine = f.visual?.kind === 'machine';
    if (!(amount > 0)) return machine || f.id === 'vb_breakwater' || f.id === 'vb_latch' ? 'checkValve' : 'checkPack';
    switch (f.id) {
      case 'vb_latch': return 'linePrime';
      case 'vb_breakwater': return 'ramPrime';
      case 'vb_pale_current': return 'breakerSet';
      case 'vb_lockstep': return 'servoZero';
      case 'vb_morrow_6': return 'cellSeat';
      default: return machine ? f.category === 'boss' ? 'tankFill' : 'motorWind' : 'fieldPack';
    }
  }

  function route(state, sound, cue, previousTraps, gauges) {
    // Events, impact markers and bursts describe the same simulation tick.
    // Read their tails in order, even during simultaneous attacks.
    const {events,fx,frame} = state;
    let first = events.length, start = fx.length;
    while (first && events[first - 1].frame === frame) first--;
    while (start && fx[start - 1].t === fx[start - 1].max) start--;
    if (first === events.length && start === fx.length) return;
    let hit = start, ring = start;
    const nextPoint = counter => {
      while ((counter ? ring : hit) < fx.length) {
        const f = fx[counter ? ring++ : hit++];
        if (counter ? f.kind !== 'ring' || !['shield','counter'].includes(f.tag) :
            f.kind !== 'hit' && f.kind !== 'guard') continue;
        const point = root.CQC_IMPACTS?.point?.(f);
        if (point || !counter || !f.text || !root.CQC_IMPACTS) return point || f;
      }
    };
    let broken, disarmed, armoured;
    const bursts = [];
    for (let i = start; i < fx.length; i++) {
      const f = fx[i];
      if (f.kind !== 'blast') continue;
      const device = previousTraps?.find(t => t.dead && t.def.tag === f.tag && t.x === f.x);
      bursts.push(f.tag);
      sound(traps[device?.def.asset_id] || 'blast', f.x, device?.owner);
    }
    const lead = side => side === 1 ? state.b : state.a;
    for (let i = first; i < events.length; i++) {
      const e = events[i], side = e.actor;
      const aid = state.teams?.[side]?.assist?.actor;
      const support = aid?.attack;
      const actor = support && support.name === e.slot &&
        support.t === (e.type === 'start' ? 1 : support.def.startup) ? aid : lead(side);
      let name = cues[e.type], x = side < 0 ? null : actor.x;
      if (e.type === 'start' && e.slot === 'super') name = 'charge';
      if (side >= 0 && (e.type === 'start' || e.type === 'activate')) {
        const low = lowSound(actor, e.slot);
        if (low) {
          if (e.type === 'start') sound(low, x, side);
          continue;
        }
      }
      if (e.type === 'activate') {
        const move = actor.f.combat?.moves?.[e.slot];
        if (e.kind === 'melee') name = drive(actor, move) ? 'drive' : move?.tag === 'blade' ? 'edge' :
          ['heavy', 'throw', 'super'].includes(e.slot) ? 'swing' : 'swipe';
        if (e.kind === 'mobility') name = 'dash';
        if (e.kind === 'parry') {
          const caught = events.some(v => v.frame === frame && v.actor === side &&
            (v.type === 'parry' || v.type === 'reflect'));
          if (!caught && actor.lastHit !== frame) sound(grip(actor.f), x, side, true);
          continue;
        }
        // Only a deployed defence makes a sound. Reaching the first
        // active frame together with a real hit leaves the impact alone.
        if (e.kind === 'buff' && move?.buff !== 'armor' && move?.buff !== 'barrier') name = 'scan';
      }
      if (e.type === 'buff:armor' || e.type === 'buff:barrier') {
        const used = events.some(v => v.frame === frame && v.actor === side && 'buff:' + v.type === e.type);
        if (!used) sound(e.type === 'buff:armor' ? 'lockPlate' : 'cover', x, side, true,
          actor.f.visual?.kind === 'machine' ? profileRate(actor.f) : 1);
        continue;
      }
      if (e.type === 'recover' || e.type === 'reload') {
        // Both events fire even at capacity. Free training can itself
        // change the gauge on this tick. Never present that as a refill.
        const a = events[i-1], saved = gauges.get(actor);
        const commit = saved?.frame === frame && saved.kind === e.type && saved.id === actor.f.id &&
          a?.frame === frame && a.actor === side && a.type === 'activate' && a.slot === saved.slot &&
          a.kind === e.type && !(state.options?.training && state.options.freeResource);
        const delta = commit ? actor.r - saved.before : 0;
        const clip = supply(actor.f, e.type, delta, saved?.capacity);
        sound(clip, x, side, clip.startsWith('check'), actor.f.visual?.kind === 'machine' ? profileRate(actor.f) : 1);
        continue;
      }
      if (e.type === 'projectile' && !e.index) {
        const q = state.projectiles.find(p => p.id === e.id);
        name = launch(q?.def || actor.f.combat?.moves?.[e.slot]);
        if (q && !q.reflections) x = q.x - q.vx;
      }
      if (e.type === 'return') {
        name = 'rewind';
        x = state.projectiles.find(q => q.id === e.id)?.x ?? x;
      }
      if (e.type === 'trapPlaced') x = state.traps?.find(t =>
        t.age <= 1 && t.owner === side && t.def.slot === e.slot)?.x ?? x;
      if (e.type === 'trapRecall' && !e.recalled) name = 'denied';
      if (e.type === 'trapDestroyed') {
        name = 'intercept';
        x = nextPoint(false)?.x ?? x;
      }
      if (['reflect','parry','throwTech','barrier','projectileDestroyed'].includes(e.type)) {
        x = nextPoint(true)?.x ?? x;
        if (e.type === 'projectileDestroyed') name = 'intercept';
      }
      if (e.type === 'confirmCancel' || e.type === 'tagStart' || e.type === 'assistInterrupted') {
        const link = e.from === 'heavy' ? 'follow' : 'spring';
        sound(e.type === 'confirmCancel' ? link : 'handoff', aid?.x ?? x, side, true);
      }
      if (e.type === 'assistStart') x = aid?.x ?? x;
      if (e.type === 'disarm') disarmed = e.target;
      if (e.type === 'armor' || e.type === 'reactive') armoured = side;
      if (e.type === 'guardBreak') {
        broken = 1 - side;
        x = lead(broken).x;
      }
      if (e.type === 'damage') {
        const point = nextPoint(false), target = lead(e.target);
        const reserve = state.teams?.[e.target]?.assist?.actor;
        const body = reserve?.lastHit === frame && (target.lastHit !== frame ||
          Math.abs(point?.x - reserve.x) < Math.abs(point?.x - target.x)) ? reserve : target;
        x = point?.x ?? body.x;
        // A fuse, a trap or a broken guard already has its own transient.
        if (point?.projectile || !bursts.includes(e.tag)) {
          if (e.blocked) name = broken === e.target ? null : 'guard';
          else name = contact(e, actor, body, point, disarmed === e.target, armoured === e.target);
        }
        broken = disarmed = armoured = undefined;
      }
      if (e.type === 'roundEnd') {
        if (e.winner === -1) cue('draw',null);
        else if (e.winner === 0 || e.winner === 1) cue('win',e.winner ? state.b : state.a);
        else {
          const decisive = state.a.wins >= state.rounds || state.b.wins >= state.rounds;
          name = decisive ? 'final' : 'round';
          x = null;
        }
      }
      if (name) sound(name, x, side);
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
    let feet = new WeakMap(), bearings = new WeakMap(), padFrame, padTime;
    let postures = new WeakMap(), postureCount = 0;
    let gauges = new WeakMap();
    let endingKey, endingVoice, finalCount = 0, panelCount = 0, debrisCount = 0, disposed = false;
    let context, output, bus, available = !!Context, muted = false, volume = 0, count = 0;
    let lastState, lastFrame, phase, lastBeat, previousTraps, heard = new WeakMap();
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
      lastBeat = null;
      padFrame = undefined;
      bearings = new WeakMap();
      postures = new WeakMap();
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
    function unlock(event) {
      if (event?.isTrusted === false) return;
      if (disposed || !enabled() || root.document.hidden) return;
      try {
        if (!context) {
          context = new Context({latencyHint: 'interactive'});
          bus = context.createDynamicsCompressor();
          bus.threshold.value = -15;
          bus.knee.value = 8;
          // Catch coincident impacts without changing the saved master or SFX gain.
          bus.ratio.value = 12;
          bus.attack.value = .0015;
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
    function play(name, x, sequence, step, lowSide, call, beat) {
      if (beat?.detail && active.size >= MAX_VOICES - 4) return;
      const pan = Math.max(-.72, Math.min(.72, (x - 640) / 800));
      const key = call ? name+'/'+call.side : step ? (step.machine ? 'pad' : 'step') + step.side : lowSide !== undefined ?
        name + '/' + lowSide : name + (beat?.side ?? (pan < 0 ? 'L' : 'R'));
      const now = context.currentTime;
      let at = now;
      // battle.js can advance up to eight 60 Hz ticks before one paint.
      // Keep those releases separate and never anticipate a future tick.
      if (step?.machine) at = Math.max(now, padTime);
      else if (beat && lastBeat) {
        const elapsed = beat.frame - lastBeat.frame;
        if (elapsed >= 0 && elapsed < 8) at = Math.max(now, Math.min(now + 7/60, lastBeat.at + elapsed/60));
      }
      const repeat = step?.machine ? .052 : step ? .09 : call || name === 'denied' ? .24 : .028;
      if (at - (recent.get(key) ?? -1) < repeat) return;
      if (active.size >= MAX_VOICES) {
        let retire;
        for (const stop of active) if (stop.quiet) { retire = stop; break; }
        if (!retire && !sequence && !(call && (call.kind === 'win' || call.kind === 'draw'))) return;
        (retire || active.values().next().value)();
      }
      const pool = step ? stepBank : sequence ? endingBank : bank;
      if (!pool.has(name)) pool.set(name, call ?
        render(context,null,null,callScore(call.kind,call.profile,call.defeat)) : step ?
        stepBuffer(context, step.id, stepStage, step.contact) : render(context, name, sequence, echoes[name]));
      const source = context.createBufferSource(), panner = sequence ? null : context.createStereoPanner?.();
      source.buffer = pool.get(name);
      if (step) {
        source.playbackRate.value = step.rate;
      } else if (!call && !sequence && !['final', 'engage', 'round', 'restore', 'relay', 'assist'].includes(name)) {
        // Low gestures keep their recorded voice order. An interrupted or
        // muted volley resumes at the exact timbre of its simulation tick.
        const take = beat && !name.startsWith('low/') ?
          beat.frame * 7 + (beat.side === 1 ? 3 : 0) : (count - stepCount - callCount - postureCount) * 7;
        source.playbackRate.value = (beat?.pitch || 1) * (1 + (take % 13 - 6) * .006);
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
      at = Math.max(at, context.currentTime);
      source.start(at);
      if (beat && !step?.machine) lastBeat = {frame:beat.frame, at};
      stop.quiet = !!(beat?.detail || step);
      if (sequence) endingVoice = stop;
      active.add(stop);
      // A cold render can itself take longer than the repeat window on a
      // busy device. Debounce from playback, not from buffer allocation.
      recent.set(key, Math.max(at,context.currentTime));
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
      const x=Number.isFinite(subject?.x) ? screenX(lastState,subject.x) : 640;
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
          if (play(id + '/' + contact, screenX(state,actor.x), null, {side, id, contact, rate})) {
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
    // A held pose settles once. Never infer a new action across a pause,
    // a block stun, a change of pilot, or a gap in the simulation clock.
    function posture(state, p, chassis) {
      const frame = state.frame, free = p.onGround && p.life > 0 && !p.hit && !p.cool && !p.attack && !p.blockstun;
      // Low guard does not change the hull. The rig has just one brace.
      const key = chassis ? (p.block ? 'brace' : '') :
        p.block ? p.crouch ? 'low' : 'high' : p.crouch ? 'duck' : '';
      let h = postures.get(p);
      if (h?.frame === frame) return;
      if (!h || h.frame !== frame-1 || h.f !== p.f) {
        postures.set(p,{frame, f:p.f, key, free, last:-Infinity});
        return;
      }
      if (!free || h.key !== key) h.due = free && h.free && key ? frame + (chassis || key === 'duck' ? 5 : 4) : null;
      h.frame = frame;
      h.free = free;
      h.key = key;
      if (frame !== h.due || frame-h.last < 16 || p.lastHit === frame || root.VeilbreakFX?.reducedMotion?.()) return;
      let name, pitch = 1;
      if (chassis) {
        const shape = root.VeilbreakSpace?.shape?.(p);
        if (!shape || root.VeilbreakMachinery?.pose?.(p,shape.w,shape.h,frame,0,false)?.brace !== 1) return;
        name = shape.solid ? 'buttress' : 'joint';
        pitch = profileRate(p.f);
      } else {
        const v = p.f.visual;
        name = v?.outfit === 'cyborg' ? 'joint' : key === 'duck' ? 'hem' : key === 'low' ? 'kneel' :
          v?.body === 'heavy' || v?.weapon === 'rifle' ? 'webbing' : 'sleeve';
      }
      h.last = frame;
      if (sound(name,p.x,p.slot,true,pitch)) postureCount++;
    }
    // Machine motion is committed after the human walk. A guard, a hit,
    // a dash, realignment after stopping or an assist arriving on screen
    // does not count as a voluntary step.
    function machineSteps(state, stageId, packs, still) {
      if (still || disposed || !enabled() || context?.state !== 'running' || root.document.hidden ||
          !packs?.size || !state || state !== lastState || lastFrame !== state.frame ||
          state.phase !== 'fight' || state.finished || state.paused || !floors.has(stageId)) return 0;
      for (const p of [state.a,state.b]) {
        if (p.f.visual?.kind === 'machine' && packs.has(p.f.id)) posture(state,p,true);
      }
      if (!(pads.has(state.a.f.id) || pads.has(state.b.f.id))) return 0;
      // Anchor even the quiet ticks. Two pads five ticks apart can straddle
      // a batch of eight updates. Do not shift the clock for attacks.
      if (padFrame !== state.frame) {
        const now = context.currentTime;
        padTime = padFrame === state.frame-1 ? Math.max(now, Math.min(now+7/60, padTime+1/60)) : now;
        padFrame = state.frame;
      }
      if (stepStage !== stageId) {
        stepBank.clear();
        stepStage = stageId;
      }
      let played = 0;
      for (let side=0; side<2; side++) {
        const p = side ? state.b : state.a, id = p.f.id;
        if (!pads.has(id)) continue;
        const old = bearings.get(p);
        if (old?.frame === state.frame) continue;
        if (p.state !== 'walk' || !p.onGround || !p.vx || p.life <= 0 ||
            p.hit || p.cool || p.blockstun || p.block || p.crouch || p.attack) {
          bearings.delete(p);
          continue;
        }
        try {
          const rig = packs.get(id)?.module;
          const previous = old?.frame === state.frame-1 && old.face === p.face &&
            old.rig === rig && old.stage === stageId && (p.x-old.x)*p.vx > 0 &&
            Math.abs(p.x-old.x) <= Math.abs(p.vx)+.01;
          const prior = previous ? old.mask : -1;
          const track = plant(state, p, rig, prior);
          if (!track) { bearings.delete(p); continue; }
          const next = {frame:state.frame, x:p.x, face:p.face, rig, stage:stageId, mask:track.mask,
            landed:previous ? old.landed : -Infinity};
          bearings.set(p,next);
          // Reversing at the edge of a lift can cross the same phase on
          // consecutive updates. One real diagonal needs at least five.
          if (!Number.isFinite(track.x) || state.frame-next.landed < 4) continue;
          next.landed = state.frame;
          const {contact} = track;
          const step = {machine:true, side, id, contact, rate:1 + ((state.frame*7+side*3)%11-5)*.004};
          const beat = {frame:state.frame, side, detail:true};
          if (play(id+'/'+contact, screenX(state,track.x), null, step, undefined, null, beat)) {
            stepCount++;
            played++;
          }
        } catch {
          bearings.delete(p);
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
    // All coordinates passed by the engine are in world units. The camera
    // can zoom out far enough for both actors to be beyond world x=640.
    function sound(name, x, side, detail = false, pitch = 1) {
      const lowSide = name.startsWith('low/') ? side : undefined;
      return play(name, screenX(lastState,x), null, null, lowSide, null,
        {frame:lastState.frame, side, detail, pitch});
    }
    function phaseCue(state, actor, index) {
      if (!state || state !== lastState || state.phase !== 'fight' || state.finished || state.paused ||
          actor?.f?.category !== 'boss' || actor.life <= 0 || (index !== 1 && index !== 2) ||
          (actor !== state.a && actor !== state.b && actor !== state.teams?.[actor.slot]?.assist?.actor) ||
          heard.get(actor) === state.frame) return false;
      heard.set(actor,state.frame);
      if (disposed || !enabled() || context?.state !== 'running' || root.document.hidden) return false;
      try {
        const machine = metal(actor);
        const name = machine ? index === 1 ? 'engageGear' : 'vent' : index === 1 ? 'brace' : 'buckle';
        const pitch = machine ? profileRate(actor.f) : 1;
        return !!sound(name, actor.x, actor.slot, true, pitch);
      } catch {
        return false;
      }
    }
    function prepare(p) {
      const a = p?.attack, m = a?.def;
      if (!m || a.activated || p.hit || p.life <= 0 || heard.get(a) === a.t) return;
      const heavy = drive(p,m);
      if (!heavy && (m.kind !== 'projectile' || m.startup < 24 && m.tag !== 'precision')) return;
      // Use the active move, including a boss's accelerated second cycle.
      const lead = heavy ? Math.max(9, Math.round(m.startup * .32)) : Math.min(10, Math.round(m.startup / 4));
      if (a.t !== m.startup - lead) return;
      heard.set(a,a.t);
      const name = heavy ? 'strut' : m.tag === 'recon' ? 'prime' :
        ['wire','impact','tranq'].includes(m.tag) ? 'tension' : 'breech';
      sound(name, p.x, p.slot, true);
    }
    function readGauge(actor, frame) {
      // The attack can be gone by the end of a trade. Keep the final
      // wind-up value with its operator for the following tick only.
      const a = actor.attack, m = a?.def;
      if (m && (m.kind === 'recover' || m.kind === 'reload') && a.t === m.startup - 1) {
        gauges.set(actor,{frame:frame+1, id:actor.f.id, slot:a.name, kind:m.kind, before:actor.r, capacity:m.restore || 28});
      }
    }
    function remember(state) {
      readGauge(state.a, state.frame);
      readGauge(state.b, state.frame);
      previousTraps = state.traps;
      pending.clear();
      // Keep references through the first active tick. A point-blank hit
      // can remove a round before presentation receives that tick.
      for (const q of state.projectiles) {
        if (q.age === 0 && q.delay === 0) pending.add(q);
      }
    }
    function tick(state) {
      if (lastState === state && callRound === state.round && lastFrame === state.frame) return;
      if (lastState !== state || callRound !== state.round || lastFrame > state.frame) {
        silence();
        announced.clear();
        callRound = state.round;
        pending.clear();
        previousTraps = undefined;
        heard = new WeakMap();
        gauges = new WeakMap();
        phase = null;
        lastState = state;
      }
      lastFrame = state.frame;
      const engage = phase === 'intro' && state.phase === 'fight';
      phase = state.phase;
      if (phase !== 'intro' || state.paused || state.phaseT <= 40) pendingIntro = null;
      if (disposed || state.paused || !enabled() || context?.state !== 'running' || root.document.hidden) {
        remember(state);
        inAir.delete(state.a);
        inAir.delete(state.b);
        return;
      }
      try {
        if (engage) play('engage', 640);
        for (const q of pending) {
          if (q.age === 1) sound(launch(q.def), q.x - q.vx, q.owner);
        }
        route(state, sound, cue, previousTraps, gauges);
        remember(state);
        if (phase === 'fight') {
          if (!state.finished) {
            for (const p of [state.a,state.b]) if (p.f.visual?.kind !== 'machine') posture(state,p,false);
          }
          prepare(state.a);
          prepare(state.b);
          if (state.teams) for (const team of state.teams) prepare(team.assist?.actor);
          // A device consumed on its arming tick only emits its release.
          if (state.traps) for (const t of state.traps) {
            if (t.dead || t.age !== t.arm || heard.get(t) === t.age) continue;
            heard.set(t,t.age);
            sound(t.def.asset_id === 'vb_prop_floor_clamp' ? 'breech' : 'prime', t.x, t.owner, true);
          }
        }
        for (const p of [state.a, state.b]) {
          if (!p.onGround) inAir.add(p);
          else if (inAir.delete(p)) sound(metal(p) ? 'plate' : 'land', p.x, p.slot);
        }
      } catch {
        // Audio device errors must never interrupt combat or campaign saves.
        available = false;
        silence();
        syncButton();
      }
    }
    refresh();
    button?.addEventListener('click', event => {
      muted = !muted;
      try { root.localStorage.setItem(PREFERENCE, muted ? 'off' : 'on'); } catch { /* session only */ }
      syncButton();
      if (muted) silence();
      else unlock(event);
    });
    for (const type of ['pointerdown', 'pointerup', 'keydown', 'touchend']) {
      root.addEventListener(type, unlock, {capture: true, passive: true});
    }
    root.addEventListener('storage', e => {
      if (!e.key || e.key === PROFILE || e.key === PREFERENCE) refresh();
    });
    root.addEventListener('blur', silence);
    root.document.addEventListener('visibilitychange', () => { if (root.document.hidden) silence(); });
    root.addEventListener('pagehide', e => { if (!e?.persisted) disposed=true; silence(); });
    return Object.freeze({
      tick, silence, unlock, cue, phaseCue, finalCue, panelCue, debrisCue, steps, machineSteps,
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
