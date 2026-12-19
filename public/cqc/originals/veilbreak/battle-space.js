/* VEILBREAK only. Pass8's optional spatial adapter keeps authored move timing in
 * world units. One metre and one camera are shared by both teams for the round. */
(function (root) {
  'use strict';
  const HUMAN = 1.78, UNIT = 230 / HUMAN, FLOOR = 568, WIDTH = 1280;
  const profiles = new WeakMap(), cameras = new WeakMap();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // Measured on the opaque bounds, facing right. Support centre, half-width of
  // the solid hull, optional clearance above the ground. Exclude booms and rotors.
  const supports = {
    vb_boss_stilt_04:          [.47, .295],
    vb_boss_umbra_r1:          [.50, .405],
    vb_boss_cinder_pump:       [.48, .395],
    vb_boss_rail_warden:       [.49, .425],
    vb_boss_aerie_09:          [.50, .305, 24],
    vb_boss_counterweight:     [.44, .210],
    vb_boss_rime_cask:         [.49, .420],
    vb_boss_drydock_goliath:   [.43, .315],
    vb_boss_spanbreaker:       [.50, .414],
    vb_boss_bellwether_vt6:    [.51, .292, 30],
    vb_boss_custodian_k8:      [.43, .343],
    vb_enemy_tripod_tug:       [.43, .345],
    vb_enemy_ceiling_crawler:  [.50, .430],
    vb_enemy_hover_lens:       [.51, .300, 22],
    vb_enemy_tracked_shield:   [.50, .425],
    vb_enemy_countermine_beetle:[.50, .385],
    vb_enemy_harpoon_drone:    [.48, .355],
    vb_enemy_fixed_sentry:     [.39, .275],
    vb_enemy_courier_scanner:  [.50, .385]
  };
  function measure(fighter, bounds) {
    const machine = fighter.visual?.kind === 'machine';
    const meters = Number.isFinite(fighter.loreHeightMeters) && fighter.loreHeightMeters > 0
      ? fighter.loreHeightMeters : HUMAN;
    const h = meters * UNIT, w = h * bounds.w / bounds.h;
    const [anchor, half, lift = 0] = supports[fighter.id] || [.5, .36];
    const pivot=machine ? anchor : bounds.pivot ?? anchor;
    const radius = machine ? half * w : 39 * meters / HUMAN;
    return {meters, machine, w, h, radius, pivot, lift, solid: machine && meters >= HUMAN};
  }
  function placeRound(state) {
    const sides = state.teams?.map(t => t.members) || [[state.a],[state.b]];
    const crew = sides.flat();
    let zoom = 1;
    const widths = sides.map(team => Math.max(...team.map(p => {
      const bounds = state.options.veilbreakBounds?.[p.slot+':'+p.f.id] || {w: 1, h: 1};
      const shape = measure(p.f, bounds);
      profiles.set(p, shape);
      const jump = shape.machine && p.f.controllerRequirements?.jumpAllowed ? 109 : 0;
      zoom = Math.min(zoom, 445 / (shape.h + jump + shape.lift), 806 / shape.w);
      return shape.machine ? shape.w : 230;
    })));
    // Two machines may be selected in a direct match. Reserve enough space for
    // both silhouettes and keep the framing on tag, assist and phase changes.
    zoom = Math.min(zoom, 1080 / (widths[0] + widths[1]));
    const view = {zoom, width: WIDTH / zoom, left: 0, right: WIDTH / zoom, floor: FLOOR};
    cameras.set(state, view);
    for (const p of crew) {
      const shape = profiles.get(p);
      shape.zoom = zoom;
      shape.state = state;
      const otherWidth = widths[1 - p.slot] * zoom;
      const preferred = Math.min(380, (WIDTH - otherWidth - 60) * .65) / zoom;
      p.x = clampActor(state, p, p.slot ? view.right - preferred : preferred);
    }
  }
  function clampActor(state, p, x) {
    const shape = profiles.get(p);
    if (!shape) return clamp(x,65,1215);
    const rear = shape.w * shape.pivot, front = shape.w - rear, margin = 14 / shape.zoom;
    const edge = n => shape.machine ? n + margin : p.f.playable ? 112 : Math.max(65, n);
    return clamp(x, edge(p.face > 0 ? rear : front), cameras.get(state).right - edge(p.face > 0 ? front : rear));
  }
  function contactBox(p, original) {
    const shape = profiles.get(p);
    if (!shape) return original;
    const low = p.crouch || p.attack?.def.lowProfile;
    const h = shape.h * (!shape.machine && low ? .53 : 1);
    return {x:p.x - shape.radius, y:p.y - shape.lift - h, w:shape.radius * 2, h};
  }
  function front(p) {
    const s = profiles.get(p);
    return s?.machine ? Math.max(0, s.radius - 24) : 0;
  }
  function contactAttack(p, rect) {
    const s = profiles.get(p);
    if (!s?.machine) return rect;
    const scale = Math.min(1, s.h / 175);
    return {...rect, x:rect.x + p.face * front(p), y:p.y - s.lift - (p.y-rect.y)*scale, h:rect.h*scale};
  }
  function bodyY(p, height) {
    const shape = profiles.get(p);
    return p.y - (shape?.machine ? shape.lift + Math.min(height, shape.h * .76) : height);
  }
  function bodyPoint(p, forward, height) {
    return {x:p.x + p.face*(forward + front(p)), y:bodyY(p,height)};
  }
  function projectilePoint(p, move, box) {
    const s = profiles.get(p);
    const height = move.height || Math.min(145, box.h*.75);
    if (!s) return bodyPoint(p,52,height);
    const opponent = s.state[p.slot ? 'a' : 'b'], target = profiles.get(opponent);
    const low = target?.machine && target.h < 120 && !move.fuse && !move.vy;
    const y = bodyY(p,low ? Math.min(height, target.h*.65+target.lift) : height);
    return {x:p.x+p.face*(s.machine ? s.radius-6 : 52),y};
  }
  function bodyDistance(p,o) {
    const b=profiles.get(o);
    return Math.max(0,Math.abs(p.x-o.x) - front(p) - (b?.machine ? b.radius - 39 : 0));
  }
  function pushActors(state, box, origins) {
    const {a,b} = state, sa=profiles.get(a), sb=profiles.get(b);
    for (const p of [a,b]) {
      const s=profiles.get(p);
      if (s.machine && !p.f.controllerRequirements?.jumpAllowed) {
        p.y = FLOOR; p.vy = 0; p.onGround = true;
      }
    }
    const gap = Math.abs(b.x-a.x);
    if (!sa.machine && !sb.machine) {
      const overlap = (box(a).w + box(b).w)*.3 - gap;
      if (overlap>0 && Math.abs(a.y-b.y)<110) {
        const shift=(a.x<=b.x?-1:1)*overlap/2;
        a.x=clampActor(state,a,a.x+shift); b.x=clampActor(state,b,b.x-shift);
      }
      return;
    }
    if (!sa.solid && !sb.solid && Math.abs(a.y-b.y)>=100) return;
    // Walking into a heavy machine cannot tow it along. Only its own movement
    // or an actual hit can displace it. At a wall it stops against the player.
    const order=(origins.get(a)??a.x) <= (origins.get(b)??b.x) ? 1 : -1;
    const min=sa.radius+sb.radius-6;
    if ((b.x-a.x)*order >= min) return;
    const fixedA=a.f.controllerRequirements?.stationary;
    const fixedB=b.f.controllerRequirements?.stationary;
    const keepA=fixedA || (!fixedB && (sa.machine!==sb.machine ? sa.machine : sa.h>sb.h));
    const anchor=keepA?a:b, mobile=keepA?b:a, toward=keepA?order:-order;
    mobile.x=clampActor(state,mobile,anchor.x+toward*min);
    if (!fixedA && !fixedB && (mobile.x-anchor.x)*toward < min) {
      anchor.x=clampActor(state,anchor,mobile.x-toward*min);
    }
  }
  const adapter = {
    recordDamage:(s,p,move,n)=>root.VeilbreakPanels?.recordDamage(s,p,move,n),
    contactScale:(p,move)=>root.VeilbreakPanels?.contactScale(p,move)??1,
    movementScale:p=>root.VeilbreakPanels?.movementScale(p)??1,
    registerEngine(){}, placeRound, clampActor, pushActors, contactBox, contactAttack,
    bodyDistance, bodyY, bodyPoint, projectilePoint, transformBox:(_p,b)=>b, ratio:()=>1,
    arena:state=>cameras.get(state), worldCeiling:state=>FLOOR-740/cameras.get(state).zoom
  };
  // Only this standalone iframe installs the adapter. Other CQC modes retain
  // their own spatial rules, including the historical Versus camera.
  root.CQC_PASS19_VERSUS_SPATIAL=Object.freeze(adapter);
  root.VeilbreakSpace=Object.freeze({
    measure, view:state=>cameras.get(state), shape:p=>profiles.get(p),
    visible(p, box) {
      const s=profiles.get(p);
      const h=s.machine?s.h:box.h, w=s.w*h/s.h;
      return {x:p.x-w*(p.face>0?s.pivot:1-s.pivot),y:p.y-s.lift-h,w,h};
    }
  });
})(globalThis);
