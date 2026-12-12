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

  // Use the *active* engine box, not a reconstruction from reach or sprite size.
  function attack(ctx, p, hb) {
    const a = p.attack, move = a.def, ink = color(move.tag), reduced = reducedMotion();
    const t = reduced ? .5 : (a.t - move.startup + .5) / move.active;
    const w = hb.w, h = hb.h * .28;
    ctx.save();
    ctx.translate(p.face > 0 ? hb.x : hb.x + w, hb.y + hb.h * .5);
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

  // Capture the contact during its simulation tick. The machine may recoil
  // several times before the next browser paint, so never re-match by x later.
  const contactPositions=new WeakMap();
  function recordContacts(state,actors) {
    for(const f of state.fx) {
      if(f.t!==f.max || !['hit','guard','ring'].includes(f.kind))continue;
      const p=actors.find(a=>a.f.visual?.kind==='machine' && Math.abs(a.x-f.x)<.01);
      if(!p)continue;
      const s=root.VeilbreakSpace.shape(p);
      const other=p.slot ? state.a : state.b;
      contactPositions.set(f,f.x + (other.x>p.x ? 1 : -1)*s.radius);
    }
  }

  function impacts(ctx, state) {
    const reduced = reducedMotion();
    stance(ctx, state.a);
    stance(ctx, state.b);
    for (let i = 0; i < state.fx.length; i++) {
      const f = state.fx[i], age = f.max - f.t, blast = f.kind === 'blast';
      const text = f.kind === 'text', ink = color(f.tag);
      const life = text ? f.max : blast ? 24 : f.kind === 'ring' ? 18 : 12;
      // Preserve feedback labels even if a large burst causes many contacts.
      if (age >= life || (!text && i < state.fx.length - 16)) continue;
      const t = age / life;
      ctx.save();
      const camera = root.VeilbreakSpace?.view(state);
      const zoom = camera?.zoom || 1;
      ctx.translate(contactPositions.get(f)??f.x, f.y);
      if (!text && !blast && zoom<.8)ctx.scale(.8/zoom,.8/zoom);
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
      } else if (f.kind === 'guard') {
        const r = reduced ? 27 : 21 + 19 * t;
        ctx.scale(.68, 1.35);
        arc(ctx, r, colors.shield, 5, -.95, .95);
        arc(ctx, r, colors.shield, 5, Math.PI - .95, Math.PI + .95);
        arc(ctx, r - 6, white, 1.5);
      } else if (f.kind === 'ring' || reduced) {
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
