/* VEILBREAK · Ligne de flottaison. Original score in 4/4. The transport runs
   on its own audio clock. It neither samples nor advances the simulation. */
(function (root) {
  'use strict';
  const PROFILE = 'cqc-v044-profile', PREFERENCE = 'cqc.veilbreak.music.v1';
  const POLYPHONY = 22, LEAD_TIME = .16, LOOP = 32 * 16;
  // [sixteenth, MIDI, length]. The rising minor third and fifth recur in the
  // second phrase against a different bass. Leave air for the answering echoes.
  const melody = [
    [[0,62,3],[3,65,2],[6,69,4],[11,67,2],[14,64,2]],
    [[0,65,6],[7,62,4],[13,60,2]],
    [[2,60,2],[5,65,3],[9,69,2],[12,72,3]],
    [[0,67,7],[10,64,3],[14,60,2]],
    [[0,62,3],[3,65,2],[6,69,4],[10,72,2],[13,74,3]],
    [[0,72,4],[6,69,4],[11,65,3]],
    [[0,67,6],[7,70,2],[10,69,3],[13,67,2]],
    [[0,64,8],[11,61,3]],
    [[2,65,3],[5,69,2],[8,74,6]],
    [[0,72,4],[6,69,5],[13,67,2]],
    [[0,67,3],[3,70,2],[6,74,4],[12,70,3]],
    [[0,69,7],[10,65,2],[13,64,2]],
    [[0,62,4],[6,65,2],[9,69,5]],
    [[2,67,3],[6,64,3],[10,60,4]],
    [[0,62,6],[7,65,2],[10,69,4]],
    [[0,64,5],[7,61,5],[14,57,2]]
  ];
  // Bass, two held voices, and the colour note of the broken chord.
  const chords = {
    d:[38,53,57,64], b:[34,50,53,57], f:[41,48,57,65], c:[36,52,55,60],
    g:[31,50,58,65], a:[33,49,55,64], m:[33,48,55,64]
  };
  const harmony = 'dbfcdbga' + 'bmgdbcga';
  // Each stanza has its own groove. R, O and F are bass root, octave and fifth.
  const acts = [
    {name:'Marée basse', bpm:98, key:0, lead:'brass', bass:'R..O..R...F.R..O',
      kick:[0,6,10], snare:[8], hats:[2,6,11,14], broken:[3,7,13]},
    {name:'Four de céramique', bpm:112, key:-2, lead:'wire', bass:'R.R..F.O.R..O.F.',
      kick:[0,3,7,10], snare:[4,12], hats:[0,2,5,8,10,14], broken:[1,6,9,14]},
    {name:'Chambre froide', bpm:88, key:2, lead:'glass', bass:'R.....F.R....O..',
      kick:[0,7], snare:[8], hats:[3,11,14], broken:[5,10]},
    {name:'Dernier relais', bpm:124, key:0, lead:'reed', bass:'R.R.O.R.F.R.O.F.',
      kick:[0,4,8,11], snare:[4,12], hats:[0,2,4,6,8,10,12,14], broken:[2,5,8,11,14]}
  ];

  // The rhythm section is baked once per device. The decaying drum modes and
  // filtered noise are generated here, independently of the game's RNG.
  function kit(ctx) {
    const rate = Math.min(24000, ctx.sampleRate);
    let seed = 127;
    function drum(length, body) {
      const buf = ctx.createBuffer(1, Math.ceil(length * rate), rate);
      const samples = buf.getChannelData(0);
      let low = 0;
      for (let i = 0; i < samples.length; i++) {
        const t = i / rate;
        seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        low += .53 * (noise - low);
        const fade = Math.min(1, i / 9, (samples.length - i - 1) / 96);
        samples[i] = body(t, noise - low, low) * fade;
      }
      return buf;
    }
    const sin = cycles => Math.sin(2 * Math.PI * cycles);
    return {
      kick: drum(.41, (t,h) => Math.tanh(1.44 * sin(49*t + 1.65*(1-Math.exp(-94*t))))
        * Math.exp(-12*t) + .32*h*Math.exp(-245*t)),
      rim: drum(.27, (t,h,l) => .48*sin(185*t)*Math.exp(-32*t)
        + .2*sin(341*t)*Math.exp(-49*t) + (h + .5*l)*Math.exp(-18*t)),
      hat: drum(.115, (t,h) => h * Math.exp(-42*t) * (.8 + .2*sin(3771*t))),
      iron: drum(.45, (t,h) => (.44*sin(119*t)+.21*sin(245*t))*Math.exp(-11*t)
        + (.22*sin(514*t)+.65*h)*Math.exp(-35*t))
    };
  }

  function ensemble(ctx, beat) {
    const output = ctx.createGain(), active = new Set(), drums = kit(ctx);
    output.gain.value = 0;
    output.connect(ctx.destination);
    // One filtered dotted-eighth return for the upper voices. Keeping the
    // bass and drums dry leaves space for cues even during a final phase.
    const echo = ctx.createDelay(1), screen = ctx.createBiquadFilter(), send = ctx.createGain();
    echo.delayTime.value = beat * .75;
    screen.type = 'lowpass';
    screen.frequency.value = 2300;
    send.gain.value = .23;
    echo.connect(screen);
    screen.connect(send);
    send.connect(output);
    function bus(pan, wet) {
      const strip = ctx.createStereoPanner?.() || ctx.createGain();
      if (strip.pan) strip.pan.value = pan;
      strip.connect(output);
      if (wet) strip.connect(echo);
      return strip;
    }
    const centre = bus(0, false), left = bus(-.36, true), right = bus(.38, true);
    const front = bus(-.08, true), high = bus(.26, false);
    const waves = {};
    function wave(name, harmonics) {
      const imag = Float32Array.of(0, ...harmonics);
      waves[name] = ctx.createPeriodicWave(new Float32Array(imag.length), imag);
    }
    wave('bass',[1,.4,.18,.09,.04]);
    wave('pad',[1,.28,.09,.05,.02]);
    wave('brass',[1,.52,.33,.15,.13,.06,.03]);
    wave('wire',[1,.24,.31,.05,.19,0,.09,0,0,.08]);
    wave('glass',[1,.09,.15,0,0,.07,0,.05]);
    wave('reed',[1,.14,.56,.08,.23,.05,.08,.02,.03]);
    function voice(source, target, time, off, peak, attack, sustain) {
      if (active.size >= POLYPHONY) return;
      const amp = ctx.createGain(), g = amp.gain, end = off + .025;
      g.setValueAtTime(0, time);
      g.linearRampToValueAtTime(peak, time + attack);
      g.exponentialRampToValueAtTime(peak * sustain, off);
      g.linearRampToValueAtTime(0, end);
      source.connect(amp);
      amp.connect(target);
      active.add(source);
      source.onended = () => {
        source.disconnect();
        amp.disconnect();
        active.delete(source);
      };
      source.start(time);
      source.stop(end);
    }
    function strike(name, at, volume, pitch = 1) {
      const sample = ctx.createBufferSource();
      sample.buffer = drums[name];
      sample.playbackRate.value = pitch;
      voice(sample, name === 'hat' ? high : centre, at, at+sample.buffer.duration/pitch, volume, .0005, .85);
    }
    function note(name, pitch, at, length, volume, pos, sustain = .32) {
      const s = ctx.createOscillator(), hz = 440 * 2 ** ((pitch - 69) / 12);
      s.setPeriodicWave(waves[name]);
      const attack = name === 'pad' ? .19 : pos === front ? .017 : .005;
      s.frequency.setValueAtTime(pos === front ? hz * .982 : hz, at);
      if (pos === front) s.frequency.exponentialRampToValueAtTime(hz, at+.047);
      voice(s, pos, at, at+length, volume, attack, sustain);
    }
    // A, B, reprise and coda. Boss phases add a syncopated metal response,
    // a faster countermelody, then octave doubles and fills on the same clock.
    function play(act, step, at, level) {
      const beat16 = beat/4, bar = step >> 4, n = step % 16;
      const page = bar % 16, chord = chords[harmony[page]], bass = act.bass[n];
      const lift = bar >= 16, fill = bar % 4 === 3;
      const arp = (bar + (n >> 1)) % 3 + 1;
      if (n === 0) {
        note('pad',chord[1]+act.key-.05,at,15.75*beat16,.054,left,.42);
        note('pad',chord[2]+act.key+.04,at+.013,15.6*beat16,.047,right,.55);
      }
      if (act.kick.includes(n) || (level >= 2 && n === 14)) strike('kick',at,.29);
      if (act.snare.includes(n)) strike('rim',at+.009,.135);
      if (act.hats.includes(n)) strike('hat',at+.006,n%4 ? .092 : .058);
      if (bass !== '.') {
        const delta = bass === 'F' ? 7 : bass === 'O' ? 12 : 0;
        note('bass',chord[0]+delta+act.key,at+.005,
          (act.bpm < 100 && !n ? 2.8 : 1.62)*beat16,delta ? .115 : .184,centre,.27);
      }
      if (act.broken.includes(n) || (level >= 2 && n%4 === 3)) {
        note('wire',chord[arp]+12+act.key,at,2.4*beat16,.057,n<8 ? right : left,.025);
      }
      for (const [when, pitch, units] of melody[page]) {
        if (when !== n) continue;
        const key = pitch+act.key;
        note(act.lead,key,at,(units-.19)*beat16,.122,front,act.lead === 'glass' ? .12 : .41);
        if (lift || level === 3) {
          note('glass',key+12,at+.012,(units-.3)*beat16,level===3 ? .048 : .031,right,.075);
        }
      }
      if (level && (n === 6 || n === 13 || (fill && n === 15))) {
        strike('iron',at,.113+level*.017,n===13 ? .85 : 1.12);
      }
      if (level === 3 && n%2 && !act.hats.includes(n)) {
        if (fill && n > 10) strike('rim',at,.012*n,.86+.02*n);
        else strike('hat',at+.011,.063,1.19);
      }
    }
    return {output, active, play};
  }

  function create(button) {
    const Context = root.AudioContext || root.webkitAudioContext;
    let available = !!Context, wanted = false, volume = 0, touched = false, disposed = false;
    let act = null, level = 0, paused = false, ctx, band, timer, next = 0, step = 0;
    const enabled = () => available && wanted && volume > 0;
    const live = () => enabled() && act && !paused && !disposed && !root.document.hidden;
    function label() {
      if (!button) return;
      button.disabled = !available || !volume;
      button.setAttribute('aria-pressed',String(enabled()));
      button.title = !available ? 'Musique indisponible sur cet appareil' :
        !volume ? 'Volume à zéro dans les options CQC' :
        enabled() ? 'Couper la musique' + (act ? ' · ' + act.name : '') : 'Activer la musique';
    }
    function quiet() {
      root.clearInterval(timer);
      timer = undefined;
      if (band) {
        band.output.gain.cancelScheduledValues(ctx.currentTime);
        band.output.gain.setValueAtTime(0, ctx.currentTime);
      }
    }
    function retire() {
      quiet();
      if (!ctx) return;
      const device = ctx;
      ctx = null;
      device.onstatechange = null;
      if (band) {
        band.output.disconnect();
        for (const s of band.active) { s.onended = null; s.disconnect(); s.stop(); }
        band = null;
      }
      device.close().catch(() => {});
    }
    function unavailable() {
      available = false;
      retire();
      label();
    }
    function schedule() {
      if (!live() || ctx?.state !== 'running') return;
      try {
        const unit = 15 / act.bpm, now = ctx.currentTime;
        // A long frame must never replay a backlog of expired downbeats.
        if (next < now) {
          const expired = Math.ceil((now-next)/unit);
          step = (step + expired) % LOOP;
          next += expired * unit;
        }
        while (next < now + LEAD_TIME) {
          band.play(act,step,next,level);
          step = (step + 1) % LOOP;
          next += unit;
        }
      } catch { unavailable(); }
    }
    function sync() {
      if (!live() || ctx?.state !== 'running') { quiet(); return; }
      if (timer !== undefined) return;
      try {
        if (!band) {
          band = ensemble(ctx, 60 / act.bpm);
          next = ctx.currentTime + .035;
        }
        band.output.gain.setTargetAtTime(.72 * volume, ctx.currentTime, .014);
        timer = root.setInterval(schedule, 40);
        schedule();
      } catch { unavailable(); }
    }
    function unlock(forceResume = false) {
      if (!live() || !touched || timer !== undefined) return;
      try {
        if (!ctx) {
          ctx = new Context({latencyHint:'interactive'});
          ctx.onstatechange = sync;
        }
        if (ctx.state === 'running' && !forceResume) sync();
        else {
          const device = ctx;
          device.resume().then(() => { if (ctx === device) sync(); }, () => {});
        }
      } catch { unavailable(); }
    }
    function pause() {
      if (paused || !act) return;
      paused = true;
      quiet();
      // This dedicated clock preserves held notes and delay tails across a
      // pause, without suspending the effects context or a victory cue.
      if (ctx) {
        const device = ctx;
        device.suspend().catch(() => { if (ctx === device && paused) retire(); });
      }
    }
    function stop() {
      act = null;
      paused = false;
      step = level = 0;
      retire();
      label();
    }
    function start(number) {
      if (disposed) return;
      stop();
      act = acts[Number(number)-1] || acts[0];
      label();
      unlock();
    }
    function refresh() {
      let settings;
      try {
        wanted = root.localStorage.getItem(PREFERENCE) === 'on';
        settings = JSON.parse(root.localStorage.getItem(PROFILE))?.settings;
      } catch { /* Session-only playback is still available. */ }
      const percent = (n, fallback) => Number.isFinite(n) ? Math.max(0,Math.min(100,n)) : fallback;
      volume = percent(settings?.masterVolume,80) * percent(settings?.musicVolume,65) / 10000;
      if (!enabled()) retire();
      else if (band && live()) band.output.gain.setTargetAtTime(.72*volume,ctx.currentTime,.014);
      else unlock();
      label();
    }
    refresh();
    button?.addEventListener('click', () => {
      if (disposed || button.disabled) return;
      touched = true;
      wanted = !wanted;
      try { root.localStorage.setItem(PREFERENCE, wanted ? 'on' : 'off'); } catch { /* optional */ }
      if (wanted) unlock();
      else retire();
      label();
    });
    function gesture(event) {
      if (disposed || event.target === button || event.repeat) return;
      touched = true;
      unlock();
    }
    for (const type of ['pointerdown','pointerup','keydown','touchend']) {
      root.addEventListener(type,gesture,{capture:true, passive:true});
    }
    root.addEventListener('storage', e => {
      if (!disposed && (!e.key || e.key === PROFILE || e.key === PREFERENCE)) refresh();
    });
    root.document.addEventListener('visibilitychange', () => { if (root.document.hidden) pause(); });
    root.addEventListener('pagehide', e => {
      if (e.persisted) pause();
      else { disposed = true; stop(); }
    });
    return Object.freeze({
      start, pause, stop,
      // Queue resume even when a rapid second click beats the suspend promise.
      resume() { if (act && paused) { paused = false; unlock(true); } },
      intensity(value) { if (act) level = Math.min(3, Math.max(0, value | 0)); },
      snapshot: () => ({
        supported: available, enabled: enabled(), volume, paused, act: act ? acts.indexOf(act)+1 : null,
        title: act?.name || '', bpm: act?.bpm || 0, intensity: level, step,
        context: ctx?.state || 'idle', playing: timer !== undefined, active: band?.active.size || 0
      })
    });
  }
  root.VeilbreakMusic = Object.freeze({create});
})(globalThis);
