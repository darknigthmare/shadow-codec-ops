/* VEILBREAK • Canvas overlays. Timed only by the simulation: pause, replay
 * and catch-up frames never advance a separate particle clock. */
(function (root) {
  'use strict';
  const motion = root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const profileKey = 'cqc-v044-profile', shellKey = 'cqc-v044-shell';
  function read(key) {
    try { return JSON.parse(root.localStorage?.getItem(key) || 'null'); }
    catch { return null; }
  }
  function prefersLessMotion() {
    const prefs = read(profileKey)?.settings || read(shellKey);
    return prefs?.reducedMotion === true || prefs?.motion === false;
  }
  // The host can update its profile while this iframe remains open.
  let reducedByProfile = prefersLessMotion();
  root.addEventListener?.('storage', ({ key }) => {
    if (key === profileKey || key === shellKey || key === null) reducedByProfile = prefersLessMotion();
  });
  const reducedMotion = () => reducedByProfile || motion?.matches === true;
  const tau = 2 * Math.PI;
  const colors = {
    ballistic: '#ffc16e', precision: '#b5e7ff', electric: '#70ddff', tranq: '#67e7c2',
    explosive: '#ff9a54', rocket: '#ff9955', impact: '#f6d5aa', blade: '#def2fb',
    grapple: '#ffc795', snare: '#d8b27f', wire: '#d8c6a4', recon: '#ffd576',
    recovery: '#acf1b7', shield: '#95daff', counter: '#d4f9ea', pressure: '#e4edee'
  };
  const color = tag => colors[tag] || '#ffdda4';
  const white = '#fffbea';

  function line(ctx, x, y, endX, endY, ink, width) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function arc(ctx, radius, ink, width, start = 0, end = tau) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Local gradients only. No full-canvas compositing, filters or shadow blurs.
  function glow(ctx, radius, ink) {
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    light.addColorStop(0, ink + 'aa');
    light.addColorStop(.4, ink + '55');
    light.addColorStop(1, ink + '00');
    ctx.fillStyle = light;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }

  function spark(ctx, x, y, size, ink) {
    line(ctx, x - size, y, x + size, y, ink, 2);
    line(ctx, x, y - size * .5, x, y + size * .5, white, 2);
  }

  function mist(ctx, length, radius, ink) {
    const alpha = ctx.globalAlpha;
    ctx.fillStyle = ink;
    for (let n = 0; n < 4; n++) {
      ctx.globalAlpha = alpha * (.22 - n * .045);
      ctx.beginPath();
      ctx.arc(-length * n / 3, -(n % 2) * radius * .55, radius * (1 + n / 4), 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
  }

  function contact(ctx, x, y, length, phase) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 1; i < 6; i++) {
      ctx.lineTo(x + i * length / 6, y + (i % 2 ? 1 : -1) * (3 + (phase + i) % 4));
    }
    ctx.lineTo(x + length, y);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#47cbff99';
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = white;
    ctx.stroke();
  }

  function behind(ctx, state) {
    if (reducedMotion()) return;
    // The engine keeps a bounded, oldest-first event log. Never infer a dash
    // from speed: ordinary knockback can exceed a dash's velocity.
    for (let i = state.events.length - 1; i >= 0; i--) {
      const e = state.events[i], age = state.frame - e.frame;
      if (age >= 12) break;
      if (e.type !== 'dash') continue;
      const p = e.actor === 0 ? state.a : state.b;
      if (!p.onGround || p.hit || p.life <= 0 || !p.cool) continue;
      ctx.save();
      ctx.translate(p.x, p.y - 3);
      ctx.scale(Math.sign(p.vx) || p.face, 1);
      const fade = 1 - age / 12;
      ctx.globalAlpha = fade;
      mist(ctx, 48 + age * 4, 6 + age * .7, '#c6d6d4');
      for (let n = 0; n < 3; n++) {
        const x = -16 - age * 3 - n * 9, y = -5 - n * 9;
        line(ctx, x, y, x - (64 - n * 13) * fade, y + 3, '#d7eaddb0', 2);
      }
      ctx.restore();
    }
    for (const t of state.traps) {
      const age = t.age - t.arm;
      if (t.dead || age < 0) continue;
      ctx.save();
      ctx.translate(t.x, t.y - 12);
      if (t.def.asset_id === 'vb_prop_reflector_lure' && age < 5) {
        ctx.globalAlpha = 1 - age / 5;
        spark(ctx, 0, -12, 49, '#fff0bd');
      } else if (t.def.asset_id === 'vb_prop_signal_relay' && age % 60 < 9) {
        ctx.globalAlpha = 1 - (age % 60) / 9;
        arc(ctx, 20 + (age % 60) * 3, colors.recon, 2);
      } else if (t.def.asset_id === 'vb_prop_ground_probe' && age < 6) {
        contact(ctx, -28, -6, 56, age);
      }
      ctx.restore();
    }
  }

  // In the illustrated light poses the leading hand meets its rival about
  // four fifths of a body height above the planted feet. Share this vertical
  // anchor between the active streak and the first frame of the impact.
  function palmY(p) {
    if(p.attack?.name!=='light' || !p.f.playable || p.crouch)return null;
    const shape=root.VeilbreakSpace?.shape(p);
    return shape && !shape.machine ? p.y-.8*shape.h : null;
  }

  // Use the *active* engine box, not a reconstruction from reach or sprite size.
  function attack(ctx, p, hb, contactPoint) {
    const a = p.attack, move = a.def, ink = color(move.tag), reduced = reducedMotion();
    const t = reduced ? .5 : (a.t - move.startup + .5) / move.active;
    const shoe = a.name==='low' && contactPoint;
    const w = shoe ? Math.min(hb.w,shoe[0]) : hb.w, h = hb.h * .28;
    const centerY = shoe ? p.y + Math.min(-20,shoe[1]) : palmY(p) ?? hb.y + hb.h * .5;
    ctx.save();
    ctx.translate(p.face > 0 ? hb.x : hb.x + hb.w, centerY);
    ctx.scale(p.face, 1);
    ctx.globalAlpha = reduced ? .7 : 1 - .5 * t;
    if (move.tag === 'strike' || move.tag === 'pressure') {
      // Three converging streaks and a short compression front for blunt
      // contact. The long curved edge is reserved for slashing techniques.
      const x = w * (.78 + .22 * (1 - (1 - t) ** 2));
      const r = Math.min(h * .66, w * .23);
      ctx.translate(x - r, 0);
      for (let n = -1; n <= 1; n++) {
        line(ctx, -w * (n ? .32 : .48), n * r, r * .78, n * r * .38, ink + 'ba', n ? 2 : 4);
      }
      arc(ctx, r, white, 3, -1.17, 1.17);
      if (!reduced && move.tag === 'pressure') mist(ctx, w * .32, 8, colors.pressure);
    } else if (move.tag === 'grapple' || move.tag === 'snare') {
      ctx.translate(w * .77, 0);
      const r = Math.min(w * .23, h) * (1 - t * .45);
      if (move.tag === 'snare') {
        ctx.rotate(Math.PI / 2);
        line(ctx, 0, 0, 0, w * .55, ink, 2);
      }
      arc(ctx, r, ink, 3, -.95, .95);
      arc(ctx, r, white, 2, Math.PI - .95, Math.PI + .95);
    } else if (move.tag === 'wire') {
      const y = h * (.8 - 1.6 * t);
      ctx.beginPath();
      ctx.moveTo(w * .12, 0);
      ctx.quadraticCurveTo(w * .6, -y, w - 5, y);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.translate(w - 5, y);
      arc(ctx, 4, white, 2);
    } else {
      const y = h * (.7 - 1.4 * t), curve = move.tag === 'blade' ? 1.6 : .85;
      ctx.beginPath();
      ctx.moveTo(w * .18, h);
      ctx.quadraticCurveTo(w * .53, -h * curve, w, y);
      ctx.quadraticCurveTo(w * .55, -h * (curve - .55), w * .18, h);
      ctx.fillStyle = ink + '99';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * .34, h * .37);
      ctx.quadraticCurveTo(w * .65, -h * curve * .88, w, y);
      ctx.strokeStyle = white;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (!reduced && move.tag === 'electric') contact(ctx, w * .52, y, w * .48, a.t);
    }
    ctx.restore();
  }

  function tether(ctx, q, field) {
    const p = field?.find(actor => actor.slot === q.owner && actor.actorId === q.ownerActorId);
    if (!p || p.life <= 0) return;
    const origin = root.VeilbreakSpace && root.CQC_PASS19_VERSUS_SPATIAL?.projectilePoint(p,q.def,root.CQCCombat048Pass8.box(p));
    const x = origin?.x ?? p.x + q.face * 32, y = origin?.y ?? p.y - (q.def.height || 120);
    const sag = Math.min(20, Math.abs(q.x - x) * .075);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + q.x) / 2, (y + q.y) / 2 + sag, q.x, q.y);
    ctx.strokeStyle = '#101b1eda';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (q.def.asset_id === 'vb_proj_ballast_head') ctx.setLineDash([6, 3]);
    ctx.strokeStyle = colors.wire;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // The flying object stays in battle.js. Do not draw predicted trajectories
  // or give a burst round a visible tell while it still waits in the queue.
  function trail(ctx, q, field) {
    if (q.dead || q.age < 1 || q.delay > 0) return;
    const m = q.def, tag = m.tag, ink = color(tag), reduced = reducedMotion();
    ctx.save();
    if (tag === 'wire' && !q.reflections) tether(ctx, q, field);
    ctx.translate(q.x, q.y);
    ctx.rotate(Math.atan2(q.vy, q.vx));
    if (m.fuse) {
      // Retain a steady fuse indicator with reduced motion enabled.
      arc(ctx, 22, '#09181bce', 4);
      arc(ctx, 22, ink, 2, -Math.PI / 2, tau * Math.max(0, 1 - q.age / m.fuse) - Math.PI / 2);
    }
    if (!reduced) {
      const length = Math.min(92, q.age * Math.hypot(q.vx, q.vy));
      if (tag === 'ballistic' || tag === 'precision') {
        const end = Math.min(length, tag === 'precision' ? 92 : 56);
        line(ctx, -end, 0, -6, 0, ink + '50', 5);
        line(ctx, -end * .75, 0, -6, 0, ink, 1.5);
        if (q.age <= 4 && !q.reflections) {
          ctx.translate(-length, 0);
          ctx.globalAlpha = (5 - q.age) / 4;
          glow(ctx, 20, ink);
          spark(ctx, 0, 0, 13, white);
        }
      } else if (tag === 'recon') {
        arc(ctx, 14 + q.age % 9, ink + 'ba', 2, 2, 4.3);
      } else if (tag === 'tranq') {
        ctx.setLineDash([5, 5]);
        line(ctx, -Math.min(39, length), 0, -6, 0, ink, 2);
      } else if (tag === 'electric') {
        contact(ctx, -21, 0, 42, q.age);
      } else if (tag === 'blade') {
        const angle = q.age * .35;
        arc(ctx, 16, ink, 2, angle, angle + 3.8);
      } else if (tag === 'impact' || tag === 'rocket') {
        const cold = m.asset_id === 'vb_proj_coolant_canister';
        ctx.translate(tag === 'rocket' ? -20 : -10, 0);
        mist(ctx, Math.min(length, cold ? 40 : 30), cold ? 8 : 6, cold ? '#9eeaff' : colors.pressure);
        if (tag === 'rocket') spark(ctx, -4, 0, 12, ink);
      }
    }
    ctx.restore();
  }

  function shards(ctx, age, progress, ink, blast) {
    const count = blast ? 13 : 8;
    const travel = 1 - (1 - progress) ** 2;
    const drop = age * age * .09;
    for (let n = 0; n < count; n++) {
      const angle = n * 2.4 - .38, reach = (blast ? 104 : 50) * (.6 + n % 4 * .14);
      const x = Math.cos(angle) * reach, y = Math.sin(angle) * reach;
      const tail = Math.max(0, travel - .32 * (1 - progress));
      line(ctx, x * tail, y * tail + drop, x * travel, y * travel + drop, n % 2 ? ink : white, n % 3 + 1);
    }
  }

  // A held guard previously looked exactly like idle. Keep a quiet marker
  // on the protected side, even in reduced motion and before any contact.
  function stance(ctx, p) {
    if (!p?.block || p.life <= 0) return;
    const b = root.CQCCombat048Pass8.box(p);
    ctx.save();
    ctx.translate(p.face > 0 ? b.x + b.w : b.x, b.y + b.h * .5);
    ctx.scale(p.face, 1);
    ctx.beginPath();
    ctx.moveTo(5, -b.h * .28);
    ctx.quadraticCurveTo(32, 0, 5, b.h * .28);
    ctx.strokeStyle = '#09181bba';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = p.guard < 25 ? '#ffae74' : colors.shield;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // Hand-drawn contact cels. Each exposure has a silhouette, a hot centre
  // and a second colour for the rim or fragments. X points towards the rival.
  // Hold each drawing for two ticks, independent of the display refresh rate.
  const cels = {
    hit: [
      ['M-19 -5L-9 -8 -7 -23 2 -10 13 -15 10 -5 28 1 11 5 7 19 -2 9 -15 14 -11 4Z',
       'M-12 -2L-5 -4 -4 -12 1 -5 13 -1 4 3 3 12 -3 4Z',
       'M14 -10L22 -16 19 -10Z M-15 9L-23 13 -21 8Z'],
      ['M-53 -23L-12 -12 -15 -31 -4 -13 7 -39 7 -13 33 -23 15 -7 48 -2 13 5 30 25 7 12 3 39 -5 13 -24 27 -14 7 -42 8 -16 0Z',
       'M-31 -13L-5 -6 3 -23 3 -6 20 -11 7 -1 25 0 6 4 12 12 0 7 -9 14 -6 3 -19 3 -7 0Z',
       'M32 -27L42 -34 39 -26Z M-22 26L-38 40 -32 29Z M37 19L50 24 42 25Z'],
      ['M-62 -31L-18 -14 -29 -16 -12 -6Z M-44 16L-7 0 -19 14Z M-13 22L5 10 3 25 -4 47 -5 26 -20 35Z M15 1L47 10 25 10 34 27 13 12Z M-7 -14L10 -48 7 -27 37 -30 11 -14Z',
       'M-50 -24L-7 -9 7 -34 2 -10 25 -21 8 -3 22 5 5 4 1 26 -4 8 -19 19 -9 1Z',
       'M-18 -22L-29 -44 -18 -33Z M32 -8L65 -8 48 -4Z M32 26L51 41 36 34Z'],
      ['M-36 -19L-74 -39 -57 -36Z M-29 12L-55 23 -47 16Z M-21 27L-34 47 -25 39Z M-2 34L2 56 5 27Z M27 21L50 37 39 22Z M22 -22L47 -41 27 -33Z M-3 -26L11 -56 -1 -43Z',
       'M-16 -23Q-42 -1 -11 23Q-30 2 -16 -23Z M7 -23Q34 -9 17 10Q25 -7 7 -23Z',
       'M-27 -25L-41 -44 -39 -35Z M43 -3L70 -7 61 -2Z M11 20L19 37 18 25Z'],
      ['M-64 -30L-76 -36 -67 -35Z M-38 38L-49 51 -43 40Z M3 40L9 60 10 53Z M42 32L58 43 50 32Z M36 -35L50 -43 44 -34Z',
       'M-36 -9Q-41 5 -33 17L-34 6Z M17 -33L26 -23 23 -32Z',
       'M-53 20L-65 25 -59 17Z M7 -59L11 -46 13 -56Z M63 3L73 2 68 6Z'],
      ['M-59 32L-66 37 -61 29Z M41 -31L47 -34 45 -29Z M6 56L10 63 12 57Z',
       'M-44 47L-50 52 -48 46Z M56 40L61 45 55 44Z',
       'M-74 -26L-77 -31 -70 -29Z M16 -54L20 -58 19 -52Z']
    ],
    guard: [
      ['M-11 -29L6 -18 13 -4 10 13 -6 29 -1 9 -1 -14Z',
       'M-8 -22Q13 1 -4 22L0 4 -8 0 1 -4Z',
       'M10 -8L32 -16 21 -8Z M12 2L38 4 17 6Z'],
      ['M-19 -54L2 -41 14 -16 17 0 11 24 -13 51 -7 24 -4 -25Z',
       'M-12 -44L1 -28 6 -8 19 -22 14 -7 43 -2 13 3 26 19 6 9 -10 41 0 6 -9 0 0 -6Z',
       'M9 -29L18 -17 14 -32Z M15 24L24 36 22 24Z M23 -15L53 -33 43 -20Z'],
      ['M-27 -65L-4 -52 10 -31 14 -17 3 -10 -3 -28Z M4 10L13 16 6 35 -11 55 -27 61 -6 30Z M-2 -10L9 -10 17 1 7 10 -4 9 -10 0Z',
       'M-18 -56Q1 -44 6 -16L-2 -25Z M4 15Q-2 39 -20 53L-4 26Z M-7 0L3 -6 28 -1 3 5Z',
       'M16 -21L47 -42 35 -26Z M15 16L56 40 30 19Z M26 -6L67 -3 41 1Z'],
      ['M-31 -70L-7 -56 6 -34 -3 -31 -17 -51Z M4 -29L13 -12 5 -8Z M6 10L13 15 0 31Z M-4 33L3 38 -13 58 -33 68 -17 48Z',
       'M-18 -59L-4 -48 0 -38Z M-4 38L-12 53 -24 59Z M-5 -8L6 -4 3 8 -5 4 0 1Z',
       'M25 -25L50 -46 40 -30Z M31 20L60 42 38 31Z M49 -2L74 0 63 3Z'],
      ['M-34 -72L-19 -65 -12 -51Z M-8 -45L-2 -45 2 -31Z M-3 40L-13 56 -10 42Z M-21 56L-37 70 -24 64Z',
       'M11 -20L15 -13 9 -11Z M10 13L16 17 8 21Z',
       'M43 -38L57 -47 52 -37Z M48 34L62 47 52 43Z'],
      ['M-34 -70L-25 -65 -32 -64Z M-12 54L-15 61 -20 58Z',
       'M-6 -44L-2 -38 -8 -40Z M-30 68L-37 73 -33 65Z',
       'M56 -43L62 -47 60 -40Z M62 46L67 53 60 49Z']
    ],
    shatter: [
      ['M-21 -48L3 -32 14 -8 -1 -13 7 4 -6 -3 -4 17 -17 44 -12 22 -24 8 -8 -13Z',
       'M-10 -49L4 -17 -5 -20 12 7 -1 3 6 32 -14 -6 -2 -1 -15 -23 -6 -18Z',
       'M9 -11L31 -20 17 -7Z M-9 5L-34 22 -25 7Z'],
      ['M-29 -27L-9 -21 -12 -52 9 -21 40 -40 16 -9 56 2 21 9 44 31 12 20 9 57 -6 19 -48 41 -24 7 -53 -2 -15 -7Z',
       'M-17 -43L10 -12 4 -8 27 9 8 7 12 35 -12 5 -4 6 -28 -17 -4 -11Z',
       'M-24 -60L-7 -49 3 -30 -17 -36Z M-18 25L-6 34 -29 56Z M22 -26L32 -44 37 -30Z'],
      ['M-51 -19L-19 -12 -3 -38 -7 -21 31 -58 10 -13 34 -17 15 -3 44 26 9 11 18 30 -1 19 -20 62 -17 19 -47 35 -30 8 -68 -5 -31 -6Z',
       'M-32 -22L-5 -8 0 -20 4 -9 20 -26 11 -2 32 12 5 5 14 19 -10 8 -24 31 -13 2 -42 -3 -19 -5Z',
       'M-38 -56L-11 -48 1 -26 -20 -27Z M8 30L23 49 15 64 -4 55Z M28 -23L55 -48 48 -26Z'],
      ['M-55 -17L-91 -25 -47 -8Z M-30 -30L-17 -22 -21 -43 -32 -51Z M24 -24L31 -70 16 -27Z M24 -8L62 -28 44 -9Z M16 12L52 45 23 24Z M0 28L-9 64 -13 37Z M-21 11L-63 49 -52 26Z',
       'M-67 -15L-34 -9 -15 -1 -37 -5Z M6 -9L21 -45 17 -20Z M-5 14L-7 50 -11 28Z M23 8L43 17 34 17Z',
       'M-49 -63L-21 -55 -13 -39 -41 -45Z M12 36L29 54 28 71 8 63Z M42 -31L63 -54 58 -35Z'],
      ['M-64 -11L-103 -20 -87 -12Z M-38 -40L-54 -67 -47 -40Z M20 -38L34 -81 18 -59Z M36 -10L75 -28 57 -12Z M29 24L69 51 46 43Z M-23 30L-34 68 -32 39Z M-46 17L-81 43 -58 38Z',
       'M-46 -7L-26 -1 -33 0Z M38 -34L48 -52 47 -41Z M-8 39L-4 55 -13 48Z',
       'M-60 -61L-39 -58 -27 -45 -53 -48Z M28 42L39 59 30 78 24 61Z M55 -36L72 -51 67 -34Z'],
      ['M-76 -3L-108 -10 -98 -5Z M-56 -38L-75 -60 -65 -37Z M24 -50L32 -73 21 -66Z M47 36L76 60 60 51Z M-37 35L-45 75 -49 48Z',
       'M-78 48L-89 57 -82 46Z M65 -16L83 -22 77 -15Z',
       'M-71 -55L-53 -57 -41 -44 -62 -40Z M38 56L51 67 34 83Z M65 -33L81 -43 72 -26Z'],
      ['M-91 6L-109 3 -99 8Z M-80 -32L-88 -44 -73 -33Z M63 59L78 69 66 66Z M-50 62L-52 82 -59 72Z',
       'M-84 56L-91 62 -90 55Z M25 -63L28 -69 29 -61Z',
       'M-82 -39L-60 -44 -67 -35Z M50 74L49 91 43 79Z M75 -24L89 -31 80 -19Z'],
      ['M-98 17L-105 13 -105 20Z M-89 -27L-93 -34 -85 -29Z M-59 78L-64 89 -68 82Z',
       'M78 70L82 76 74 75Z',
       'M-83 -29L-78 -33 -73 -27Z M57 86L59 94 52 89Z']
    ],
    parry: [
      ['M-29 17Q5 13 9 -34L17 -10 42 -20 17 2 24 22 -1 12 -23 31Z',
       'M-20 1L0 -5 11 -24 9 -4 25 -2 6 6 2 21 -3 5Z',
       'M-27 4L-42 12 -38 3Z M16 -21L31 -33 27 -21Z'],
      ['M-48 54Q-7 11 2 -53L13 -12 64 -33 17 4 25 43 -3 14Z',
       'M-38 39L-6 2 -31 -7 -3 -9 2 -38 6 -9 41 -24 11 -1 43 2 8 6 16 24 -3 8Z',
       'M-19 42L-31 63 -18 50Z M28 -32L44 -55 43 -39Z M-21 -12L-48 -24 -34 -13Z'],
      ['M-53 53Q-4 42 17 -18Q26 -53 3 -70Q54 -42 23 0Q-3 42 -53 53Z M-42 24L-7 -4 -23 -32 2 -13 57 -62 20 -12 67 -12 17 4 15 37 2 12Z',
       'M-64 61Q26 -7 33 -64Q38 -5 -64 61Z M-14 3L0 -5 -42 -11 1 -11 6 -49 10 -12 42 -38 14 -6 37 -2 9 2 6 19 1 4Z',
       'M31 10L47 4 40 16Z M-32 19L-65 25 -57 17Z M43 -59L50 -75 54 -63Z'],
      ['M-69 53Q22 21 29 -41Q31 -57 13 -77Q57 -53 28 -3Q0 41 -69 53Z M40 -21L73 -64 55 -29Z',
       'M-58 52Q26 9 32 -48Q44 13 -58 52Z M-21 22L2 -3 -22 -12 5 -10 14 -33 12 -10 34 -19 13 -2 21 13 7 3Z',
       'M47 -12L86 -26 66 -11Z M28 21L50 29 35 32Z M-50 26L-71 37 -60 36Z'],
      ['M-64 55Q-11 38 22 3Q3 37 -64 55Z M27 -4Q54 -48 19 -83Q62 -58 44 -24Z M50 -33L78 -64 61 -37Z',
       'M28 -9Q50 -44 30 -69Q59 -44 28 -9Z M-37 46L-7 28 -12 36Z M6 -8L22 -23 20 -14Z',
       'M51 -13L92 -18 75 -10Z M41 31L65 42 49 41Z M-58 35L-81 41 -70 45Z'],
      ['M33 -20Q55 -50 29 -86Q64 -62 48 -32Z M6 20Q-21 48 -66 55L-23 39Z M59 -42L84 -68 71 -47Z',
       'M37 -25Q50 -51 44 -61L49 -48Z M-29 45L-11 35 -17 42Z',
       'M66 -11L97 -12 84 -6Z M55 44L76 49 71 55Z M-76 49L-89 56 -82 48Z'],
      ['M53 -38Q57 -61 37 -81L52 -72 57 -54Z M-19 41L-58 56 -43 47Z M70 -50L86 -67 81 -55Z',
       'M44 -31L46 -43 49 -38Z M-39 49L-53 54 -48 48Z',
       'M88 -7L102 -3 95 0Z M68 57L78 65 67 62Z'],
      ['M53 -62L44 -76 53 -71Z M-54 57L-69 60 -61 55Z',
       'M49 -37L55 -46 55 -40Z',
       'M83 -49L92 -57 89 -49Z M74 68L81 74 75 74Z']
    ],
    escape: [
      ['M-25 -24L-4 -9 -6 10 -25 24 -16 0Z M25 -24L4 -9 6 10 25 24 16 0Z',
       'M-17 0L-4 -5 0 -21 5 -5 17 0 4 3 0 19 -5 3Z',
       'M-2 -18L-12 -30 -4 -27Z M4 17L11 30 3 28Z'],
      ['M-19 -37L-14 -14 -40 0 -12 17 -23 39 -56 0Z M19 -37L14 -14 40 0 12 17 23 39 56 0Z',
       'M-22 -26L-20 -17 -45 0 -23 19 -48 6 -50 -3Z M19 -21L46 -5 47 5 22 22 39 0Z M-13 0L0 -10 13 0 0 9Z',
       'M4 -16L11 -48 15 -31Z M-5 12L-13 46 -17 25Z'],
      ['M-39 -40L-34 -21 -65 0 -36 21 -44 39 -79 0Z M39 -40L34 -21 65 0 36 21 44 39 79 0Z M-16 -21L-9 -5 -24 3Z M23 -7L9 5 13 19Z',
       'M-39 -29L-64 -1 -43 24 -72 2 -69 -6Z M43 -25L71 -3 68 6 42 28 62 1Z',
       'M-16 -13L-23 -41 -16 -33Z M16 13L23 41 16 33Z M-9 5L-24 13 -20 4Z'],
      ['M-52 -37L-47 -27 -75 -6 -87 -8Z M-85 5L-47 21 -61 35Z M53 -32L86 -8 75 -4 43 -23Z M86 4L55 36 49 26Z',
       'M-63 -21L-80 -2 -94 1 -87 -9Z M73 10L88 -6 97 0 85 5Z',
       'M-27 -25L-38 -45 -29 -40Z M30 19L34 44 40 32Z'],
      ['M-65 -29L-64 -21 -91 -7Z M-91 8L-73 16 -78 22Z M60 -30L92 -7 81 -8Z M92 7L69 25 68 17Z',
       'M-80 -2L-110 0 -96 -5Z M88 1L109 4 100 -3Z',
       'M-38 -37L-44 -49 -45 -41Z M40 31L47 48 48 40Z'],
      ['M-89 -15L-105 -7 -98 -5Z M92 7L107 10 95 13Z',
       'M-103 6L-116 8 -109 3Z M108 1L118 2 112 -2Z',
       'M-57 -38L-49 -41 -55 -47Z M59 44L63 52 54 46Z']
    ],
    absorb: [
      ['M-15 -16L3 -25 21 -12 21 11 2 23 -16 15Z',
       'M-6 -9L3 -16 13 -7 13 7 3 15 -7 9 5 5 5 -5Z',
       'M-18 -9L-26 -4 -26 9 -18 13Z'],
      ['M-23 -22L2 -39 31 -21 29 18 2 37 -25 22 -11 7 -12 15 2 24 18 13 18 -13 2 -22 -10 -16 -12 -6Z',
       'M-10 -10L3 -19 14 -10 14 9 3 17 -11 11 -2 7 2 -7Z M24 -17L27 12 20 18Z',
       'M-25 -16L-41 -11 -41 8 -23 15 -34 4 -34 -7Z M34 -10L48 -4 41 4 34 6Z'],
      ['M-33 -28L2 -49 40 -27 40 -8 30 -13 29 -21 2 -35 -21 -21 -23 -10Z M32 9L40 6 39 26 1 48 -34 29 -23 10 -20 21 3 34 30 19Z',
       'M-15 -16L3 -26 20 -16 18 14 2 24 -16 14 -8 4 1 10 11 2 7 -8 -2 -12Z',
       'M-24 -22L-51 -12 -51 14 -27 24 -33 14 -42 9 -42 -5 -28 -14Z M44 -16L60 -4 55 12 44 16 50 0Z'],
      ['M-32 -36L3 -58 37 -39 31 -32 2 -46 -23 -29Z M-32 37L1 55 36 38 29 30 2 45 -22 31Z',
       'M-12 -28L4 -36 24 -24 20 -15 3 -25Z M-10 27L4 34 25 21 17 16 3 24Z',
       'M-38 -18L-57 -9 -55 12 -38 17 -47 1Z M48 -22L63 -12 62 9 47 18 56 1Z'],
      ['M-25 -50L1 -64 25 -52 2 -55Z M-22 48L1 64 19 53 0 56Z',
       'M18 -34L36 -28 32 -20Z M-16 30L3 39 -8 41Z',
       'M-50 -23L-63 -16 -66 -3 -55 -9Z M56 21L68 16 70 3 62 12Z'],
      ['M-14 -61L-3 -69 6 -62Z M-9 62L4 69 8 64Z',
       'M36 -28L42 -19 36 -20Z M-21 41L-8 47 -18 47Z',
       'M-68 -11L-73 -4 -67 0Z M67 17L77 13 73 6Z']
    ]
  };

  const accents = {
    hit:     ['#feaa4b','#5b241c','#ffd493'],
    guard:   ['#4acaff','#062739','#92ecff'],
    shatter: ['#ff6a46','#43192c','#76dfff'],
    parry:   ['#61ffd5','#082e36','#faff9d'],
    escape:  ['#ffd064','#462329','#ff9261'],
    absorb:  ['#b2a1ff','#211d41','#71dced']
  };
  // Only cels used during play are compiled. Two fighters can share paths
  // without sharing age, opacity or orientation.
  const paths = new WeakMap();
  function drawCel(ctx, family, age, power, face, reduced, ink, noFlash) {
    const sequence=cels[family];
    const exposure=reduced ? 1 : Math.floor(age/2);
    const frame=sequence[exposure];
    let shapes=paths.get(frame);
    if(!shapes){
      shapes=frame.map(d=>new Path2D(d));
      paths.set(frame,shapes);
    }
    const [rim,shade,chips]=accents[family];
    const body=family==='hit' && ink!=='#ffdda4' ? ink : rim;
    const size=power*(reduced ? .64 : .92);
    ctx.scale(face*size,size);
    ctx.globalAlpha=reduced ? .84 : Math.min(1,(sequence.length-exposure)/3);
    // A short, local core brightest at full extension. Its scale and tone
    // change on exposure boundaries only, never on a second particle clock.
    let fill=body;
    if(noFlash)ctx.globalAlpha*=.66;
    if(!reduced && !noFlash && exposure<3){
      const radius=exposure===0 ? 34 : exposure===1 ? 58 : 66;
      glow(ctx,radius,body);
      fill=ctx.createRadialGradient(0,0,4,0,0,radius);
      fill.addColorStop(0,white);
      fill.addColorStop(.38,body);
      fill.addColorStop(.85,body+'ea');
      fill.addColorStop(1,body+'96');
    }
    ctx.lineJoin='round';
    ctx.strokeStyle=shade;
    ctx.lineWidth=reduced ? 4.5 : 2.4;
    ctx.stroke(shapes[0]);
    ctx.fillStyle=fill;
    ctx.fill(shapes[0]);
    if(!reduced){
      ctx.lineWidth=2;
      ctx.stroke(shapes[2]);
      ctx.fillStyle=chips;
      ctx.fill(shapes[2]);
    }
    ctx.fillStyle=white;
    ctx.fill(shapes[1]);
  }

  // The engine reports a block on the defender and a break on the attacker,
  // then emits one damage event, in that order. Pair only the packets in this
  // tick. This also separates simultaneous contacts against a lead and assist.
  function packets(state) {
    const events=state.events||[], hits=[], rings=[];
    let i=events.length, guard=null, broken=false, absorbed=false, escape=false;
    while(i>0 && events[i-1].frame===state.frame)i--;
    for(;i<events.length;i++){
      const e=events[i];
      switch(e.type){
        case 'block': guard=e; break;
        case 'guardBreak': broken=true; break;
        case 'armor': case 'reactive': absorbed=true; break;
        case 'comboEscape': escape=true; break;
        case 'damage': {
          const family=e.blocked ? (broken?'shatter':'guard') :
            absorbed?'absorb':escape?'escape':'hit';
          const power=family!=='hit' ? 1 : e.tag==='counter' ? .42 :
            Math.min(1.25,.78+(e.amount||0)/2200);
          hits.push({family,slot:e.target,power,light:e.slot==='light',low:(guard?.level==='low'||e.slot==='low')});
          guard=null;
          broken=absorbed=escape=false;
          break;
        }
        // Keep the correct order even if an object disappeared first.
        case 'trapDestroyed': hits.push(null); break;
        case 'throwTech': rings.push({family:'escape',centre:true}); break;
        case 'parry': case 'reflect': rings.push({family:'parry',slot:e.actor}); break;
        case 'barrier': rings.push({family:'absorb',slot:e.actor}); break;
        case 'emp': case 'zandatsu': case 'reposition': case 'projectileDestroyed':
          rings.push(null);
          break;
        default: if(e.type.startsWith('buff:'))rings.push(null);
      }
    }
    return {hits,rings};
  }

  // Capture position and orientation during the simulation tick. A recoil,
  // a side switch or a substitution before the next paint cannot move a cel.
  const contacts=new WeakMap();
  function recordContacts(state,actors,contactPose) {
    const fx=state.fx;
    let i=fx.length;
    while(i>0 && fx[i-1].t===fx[i-1].max)i--;
    if(i===fx.length)return;
    const {hits,rings}=packets(state);
    let nextHit=0,nextRing=0;
    for(;i<fx.length;i++){
      const f=fx[i];
      if(f.kind!=='hit' && f.kind!=='guard' && f.kind!=='ring')continue;
      const packet=f.kind==='ring'?rings[nextRing++]:hits[nextHit++];
      const mark={family:packet?.family,power:packet?.power??1,x:f.x,y:f.y,face:1};
      const target=actors.find(a=>(packet?.slot==null || a.slot===packet.slot) && Math.abs(a.x-f.x)<.01);
      if(target && !packet?.centre){
        const other=target.slot ? state.a : state.b;
        const face=Math.sign(other.x-target.x)||target.face||1;
        mark.face=face;
        const machine=target.f.visual?.kind==='machine';
        const shape=machine && root.VeilbreakSpace?.shape(target);
        const palm=packet?.light ? palmY(other) : null;
        if(shape){
          mark.x+=face*shape.radius;
          if(palm!=null)mark.y=Math.max(target.y-shape.lift-shape.h*.9,Math.min(palm,target.y-shape.lift-shape.h*.1));
        }else if(packet && !machine){
          const box=root.CQCCombat048Pass8.box(target);
          const defence=packet.family!=='hit' && packet.family!=='escape';
          const reach=palm!=null ? box.w*(defence ? .4 : .26) : defence ? box.w*.5+14 : box.w*.17;
          mark.x+=face*Math.min(reach,Math.abs(other.x-target.x)*.5+5);
          if(packet.low){
            mark.low=true;
            const shoe=other.attack?.name==='low' && contactPose?.(other);
            if(shoe){
              // Between the toe and the guard, contact is slightly higher on
              // the shin at close range. A recoil cannot move this imprint.
              const gap=Math.abs(other.x-target.x);
              const leading=Math.min(box.w*.43,gap*.5);
              const depth=Math.max(0,shoe[0]-(gap-leading));
              mark.x=target.x+face*leading;
              mark.y=Math.min(target.y-20,other.y+shoe[1]-depth*.24);
              mark.power=Math.min(mark.power,.8);
              mark.sole=target.y-mark.y;
            }else{
              // No pose loaded. Use the knee and the measured fragment bounds.
              mark.y=box.y+box.h*(target.crouch ? .55 : .76);
              const drop=packet.family==='shatter' ? 90 : 70;
              mark.power=Math.min(mark.power,(target.y-mark.y-1)/drop);
            }
          }else if(palm!=null)mark.y=Math.max(box.y+box.h*.15,Math.min(palm,box.y+box.h*.9));
          else if(target.crouch)mark.y=box.y+box.h*.5;
          else if(f.tag==='counter')mark.y=box.y+box.h*.37;
        }
      }
      // Keep the illustrated foot and palm anchors. For a live projectile,
      // use the contact captured before reflection or removal from the field.
      const hit=root.CQC_IMPACTS?.point(f);
      if(hit?.projectile){
        mark.x=hit.x;mark.y=hit.y;mark.face=-hit.face;
      }else if(hit){
        hit.x=mark.x;hit.y=mark.y;
      }
      contacts.set(f,mark);
    }
  }

  function impacts(ctx, state, view = {}) {
    const reduced = reducedMotion() || view.reducedMotion === true;
    stance(ctx, state.a);
    stance(ctx, state.b);
    const zoom=root.VeilbreakSpace?.view(state)?.zoom || 1;
    let budget=6;
    for (let i = 0; i < state.fx.length; i++) {
      const f = state.fx[i], age = f.max - f.t, blast = f.kind === 'blast';
      const text = f.kind === 'text', ink = color(f.tag);
      const mark=contacts.get(f);
      const family=mark?.family || (f.kind==='guard'?'guard':f.kind==='hit'?'hit':null);
      const cel=family && typeof Path2D==='function';
      const life = cel ? cels[family].length*2 : text ? f.max : blast ? 24 : f.kind === 'ring' ? 18 : 12;
      // Preserve feedback labels even if a large burst causes many contacts.
      if (age >= life || (!text && i < state.fx.length - 16)) continue;
      const t = age / life;
      ctx.save();
      ctx.translate(mark?.x??f.x, mark?.y??f.y);
      if(mark?.sole){
        // Keep ankle-level fragments and their glow above the floor.
        ctx.beginPath();ctx.rect(-128,-128,256,128+mark.sole);ctx.clip();
      }
      if (!text && !blast && !mark?.low && zoom<.8)ctx.scale(.8/zoom,.8/zoom);
      if (text) ctx.scale(1/zoom,1/zoom);
      ctx.globalAlpha = 1 - t;
      if (text) {
        ctx.font = '700 14px ui-monospace,monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#06110ee0';
        ctx.fillStyle = ink;
        const y = reduced ? 0 : -t * 25;
        ctx.strokeText(f.text, 0, y);
        ctx.fillText(f.text, 0, y);
      } else if (cel && (family!=='hit' || budget-- > 0)) {
        drawCel(ctx,family,age,mark?.power??1,mark?.face??1,reduced,ink,view.noFlash);
      } else if (cel && family==='hit') {
        // The extra strokes of a crowd contact stay small.
        spark(ctx,0,0,8,ink);
      } else if (f.kind === 'guard') {
        const r = reduced ? 27 : 21 + 19 * t;
        ctx.scale(.68, 1.35);
        arc(ctx, r, colors.shield, 5, -.95, .95);
        arc(ctx, r, colors.shield, 5, Math.PI - .95, Math.PI + .95);
        arc(ctx, r - 6, white, 1.5);
      } else if (f.kind === 'ring' || reduced || view.noFlash) {
        arc(ctx, reduced ? (blast ? 36 : 20) : 14 + 34 * t, ink, 2.5);
        if (f.kind === 'hit') spark(ctx, 0, 0, 11, white);
      } else {
        const radius = blast ? 28 + 62 * t : 14 + 20 * t;
        glow(ctx, radius, ink);
        if (blast) arc(ctx, radius, ink, 4 * (1 - t));
        if (f.tag === 'electric' && age < 6) contact(ctx, -24, 0, 48, age);
        if (f.tag === 'pressure' || f.tag === 'impact') mist(ctx, age * 3, 5 + age, colors.pressure);
        if (age < (blast ? 20 : 8)) shards(ctx, age, (age + 1) / (blast ? 21 : 9), ink, blast);
      }
      ctx.restore();
    }
  }

  root.VeilbreakFX = Object.freeze({ behind, attack, trail, impacts, recordContacts, reducedMotion });
})(globalThis);
