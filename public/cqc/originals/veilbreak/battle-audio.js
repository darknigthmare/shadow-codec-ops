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
    return {release, land};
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
  function render(context, name, sequence) {
    const score = sequence || scores[name], rate = Math.min(context.sampleRate, sequence?24000:48000);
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
  function route(state, play) {
    // Pass8 keeps a rolling history. Only inspect the current tick's suffix.
    let first = state.events.length;
    while (first && state.events[first - 1].frame === state.frame) first--;
    for (let i = first; i < state.events.length; i++) {
      const e = state.events[i], actor = e.actor === 1 ? state.b : state.a;
      const x = e.actor < 0 ? 640 : actor.x;
      if (e.type === 'start' && e.slot === 'super') play('charge', x);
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
        const decisive = state.a.wins >= state.rounds || state.b.wins >= state.rounds;
        play(decisive ? 'final' : 'round', 640);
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
    let endingKey, endingVoice, finalCount = 0, panelCount = 0, disposed = false;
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
        if (context.state !== 'running') context.resume().catch(() => {});
      } catch {
        available = false;
        syncButton();
      }
    }
    function play(name, x, sequence) {
      if (active.size >= MAX_VOICES) return;
      const pan = Math.max(-.72, Math.min(.72, (x - 640) / 800));
      const key = name + (pan < 0 ? 'L' : 'R');
      const now = context.currentTime;
      if (now - (recent.get(key) ?? -1) < (name === 'denied' ? .24 : .028)) return;
      const pool = sequence ? endingBank : bank;
      if (!pool.has(name)) pool.set(name, render(context, name, sequence));
      const source = context.createBufferSource(), panner = sequence ? null : context.createStereoPanner?.();
      source.buffer = pool.get(name);
      if (!sequence && !['final', 'engage', 'round', 'restore', 'relay', 'assist'].includes(name)) {
        source.playbackRate.value = 1 + ((count * 7) % 13 - 6) * .006;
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
      recent.set(key, sequence ? context.currentTime : now);
      count++;
      return true;
    }
    function panelCue(id, index, beat) {
      if (disposed || !enabled() || context?.state !== 'running' || root.document.hidden ||
          !panels.has(id) || (index !== 0 && index !== 1) ||
          (beat !== 'release' && beat !== 'land')) return false;
      try {
        // A plate is a normal effect. Both can fall at once, independently
        // of a round transition and without occupying the cinematic voice.
        if (play(panels.get(id)[index][beat], 640)) {
          panelCount++;
          return true;
        }
      } catch {
        available = false;
        silence();
        syncButton();
      }
      return false;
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
      if (lastState !== state) {
        silence();
        pending.clear();
        phase = null;
        lastState = state;
      }
      lastFrame = state.frame;
      const engage = phase === 'intro' && state.phase === 'fight';
      phase = state.phase;
      if (!enabled() || context?.state !== 'running' || root.document.hidden) {
        pending.clear();
        inAir.delete(state.a);
        inAir.delete(state.b);
        return;
      }
      try {
        if (engage) play('engage', 640);
        route(state, play);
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
      tick, silence, unlock, finalCue, panelCue,
      snapshot: () => ({
        supported: available, enabled: enabled(), volume,
        context: context?.state || 'idle', cues: count, finalCues: finalCount, panelCues: panelCount, active: active.size
      })
    });
  }
  root.VeilbreakAudio = Object.freeze({create});
})(globalThis);
