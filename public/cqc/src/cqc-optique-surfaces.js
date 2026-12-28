/* Material priors + a palette measured from each rendered costume/rig pose.
 * Maps stay in pose space, including on mirrored, crouching and articulated actors. */
(function(root) {
  'use strict';
  // Metal, roughness, normal gain. These are art-direction parameters, not
  // laboratory measurements. A gain of 128 preserves the source relief.
  const finishes = {
    nylon: [12, 177, 108], cloth: [4, 219, 92], leather: [15, 112, 137],
    suit: [7, 159, 97], waterproof: [17, 91, 112], rubber: [8, 142, 113],
    fur: [2, 234, 151], frayed: [6, 236, 155], infected: [8, 190, 172],
    armor: [114, 132, 140], cyborg: [184, 74, 163], enamel: [151, 110, 142],
    industrial: [172, 142, 170], alloy: [208, 77, 146], gold: [236, 48, 132],
    cardboard: [2, 224, 90], ceramic: [29, 128, 119]
  };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const color = (hex, fallback) => {
    const n = parseInt(/^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : fallback, 16);
    return [n >> 16, n >> 8 & 255, n & 255];
  };
  const cache = new Map();
  function finishFor(id, suit, visual, machine) {
    if (/--gold$|--silver$/.test(suit)) return suit.includes('gold') ? 'gold' : 'alloy';
    if (machine) {
      if (/^(oc__)?vb_/.test(id)) return /hover|lens|drone|aerie|scanner/.test(id) ? 'alloy' : 'industrial';
      return /metalgear|metal[-_]gear/.test(suit) ? 'enamel' : 'alloy';
    }
    if (/chassis|cyborg|custom-body|combat-visor|raiden|rebuilt-by/.test(suit)) return 'cyborg';
    if (/zombie|revenant/.test(suit)) return 'infected';
    if (/survive|dite|derive/.test(suit)) return 'frayed';
    if (/furry/.test(suit)) return 'fur';
    if (/tuxedo|gala|smoking|business-suit|wedding|epilogue-suit/.test(suit)) return 'suit';
    if (/armor|battle-dress|genome|canon-bras/.test(suit)) return 'armor';
    if (/sneaking|parasite|wetwork/.test(suit)) return 'rubber';
    if (/extraction|poncho/.test(suit)) return 'waterproof';
    if (/leather/.test(suit)) return 'leather';
    if (/shirt|hospital|scarf|fatigues|uniform|prisoner|after_contract/.test(suit)) return 'cloth';
    if (/__vb_(breakwater|redline)$/.test(id)) return 'armor';
    if (/__vb_pale_current$/.test(id)) return 'ceramic';
    if (/__vb_morrow_6$/.test(id)) return 'cyborg';
    if (/box_|_box\b/.test(id)) return 'cardboard';
    if (/cyborg/.test(visual.outfit)) return 'cyborg';
    if (visual.kind === 'quadruped') return 'fur';
    if (visual.outfit === 'suit') return 'suit';
    if (visual.outfit === 'bodysuit') return 'rubber';
    return Object.hasOwn(finishes, visual.material) ? visual.material : 'nylon';
  }
  function profile(actor = {}) {
    const f = actor.fighter || {}, v = f.visual || {};
    const id = f.uid || f.id || '';
    const path = actor.costume || f.costume || 'original';
    // Veilbreak selects by sprite path, Versus by wardrobe key.
    const suit = f.costumes?.find?.(c => c.sprite === path)?.id ||
      (path.includes('/') ? path.split('/').pop().replace(/\.[^.]+$/, '') : path);
    const weapon = actor.weapon || v.weapon || '', pose = actor.pose || 'idle';
    const machine = !!(actor.machine || v.kind === 'machine' ||
      /metalgear|metal[-_]gear/.test(suit) || /__(blade_wolf|crying_wolf)$/.test(id) && suit === 'original');
    const key = [id, suit, pose, weapon, +machine, +!!actor.armored, v.outfit, v.material,
      v.primary, v.secondary, v.accent, v.skin, v.headgear, v.kind, +!!v.gloves].join('|');
    if (cache.has(key)) return cache.get(key);
    const finish = finishFor(id, suit, v, machine);
    const visor = !/open|ouverte|unmasked|sans-/.test(suit) &&
      (/visor|visiere|helmet|genome/.test(suit) || /visor|helmet|goggles|mask|balaclava/.test(v.headgear));
    const p = {
      key, id, suit, finish, machine, visor, pose,
      base: finishes[finish], skin: color(v.skin, 'bd9071'), accent: v.accent && color(v.accent, '9ba4ae'),
      armored: !!actor.armored, retro: /retro|msx|1998/.test(suit),
      hideSkin: machine || ['fur','cardboard','infected','gold'].includes(finish),
      bareHands: !v.gloves && finish !== 'cyborg',
      gun: /gun|pistol|rifle|sniper|rail|cannon|rocket|firearm|revolver|smg|shotgun|tranq/.test(weapon),
      edge: /blade|knife|sword|machete|spear|rod|lance|hammer|baton/.test(weapon),
      aiming: /ballistic|precision|rail|rocket|tranq/.test(pose),
      arm: /-arm$|jehuty|bras/.test(suit) || /__vb_latch$/.test(id),
      leg: /__vb_(switchback|lockstep|stillwell)$/.test(id),
      top: pose === 'crouch' ? .64 : 1, bands: null
    };
    if (cache.size >= 512) cache.delete(cache.keys().next().value);
    cache.set(key, p);
    return p;
  }

  // Sample the current cropped body on a bounded grid. This also covers
  // downloaded costumes and detached machine parts without a second atlas.
  // Compute a smooth per-height response from the means and local contrast.
  function calibrate(p, data, w, h, x0, y0, scale) {
    if (!(w > 0 && h > 0 && scale > 0)) return p;
    const bands = new Float32Array(4 * 5);
    const dx = Math.max(1, Math.ceil(w / 32)), dy = Math.max(1, Math.ceil(h / 40));
    for (let y = dy >> 1; y < h; y += dy) {
      const zone = 5 * Math.floor(y * 4 / h);
      for (let x = dx >> 1; x < w; x += dx) {
        const n = 4 * (y * w + x);
        if (data[n + 3] < 24) continue;
        const r = data[n], g = data[n + 1], b = data[n + 2];
        const lum = (r + 2 * g + b) * .25;
        bands[zone] += 1;
        bands[zone + 1] += r - g;
        bands[zone + 2] += b - g;
        bands[zone + 3] += lum;
        bands[zone + 4] += lum * lum;
      }
    }
    for (let z = 0; z < 20; z += 5) {
      const count = bands[z];
      if (!count) { bands[z + 3] = 100; continue; }
      for (let k = 1; k < 5; k++) bands[z + k] /= count;
      bands[z + 4] = Math.sqrt(Math.max(0, bands[z + 4] - bands[z + 3] ** 2));
    }
    return {...p, bands, top: y0 / scale, bandsPerUnit: 4 * scale / h};
  }

  // x points towards the opponent, y rises from the pivot, both in heights.
  // Output channels in order from low byte: metal, skin, roughness, relief.
  function sample(p, x, y, r, g, b) {
    const level = (p.top - y) * (p.bandsPerUnit || 4 / p.top);
    const chroma = Math.max(r,g,b) - Math.min(r,g,b);
    const lum = (r + 2 * g + b) * .25;
    let m = p.base[0], rough = p.base[1], gain = p.base[2], skin = 0;
    const ref = p.bands;
    let trim = 0;
    if (ref) {
      const pos = clamp(level - .5, 0, 3), lo = pos | 0, t = pos - lo;
      const a = 5 * lo, c = Math.min(15, a + 5), u = 1 - t;
      const contrast = ref[a + 4] * u + ref[c + 4] * t;
      const relative = lum - (ref[a + 3] * u + ref[c + 3] * t);
      const hue = Math.abs(r - g - ref[a + 1] * u - ref[c + 1] * t) +
        Math.abs(b - g - ref[a + 2] * u - ref[c + 2] * t);
      trim = clamp((relative - contrast * .5 + hue * .28) / 100, 0, 1);
      rough -= (contrast - 32) * .37 + trim * 29;
      gain += clamp((contrast - 32) * .32, -10, 15);
    }
    const accent = p.accent && Math.abs(r - p.accent[0]) + Math.abs(g - p.accent[1]) + Math.abs(b - p.accent[2]) < 54;
    if (p.machine) {
      // Saturated paint/decals, exposed high edges, and dark track rubber.
      if (chroma > 48 || accent) { m *= .55; rough += 22; }
      else if (level > 3.35 && lum < 57) { m *= .23; rough += 73; }
      else { m += trim * 44; rough -= trim * 22; }
    } else {
      const head = level < .77;
      const exposed = head || (p.bareHands && level < 2.85 && Math.abs(x) > .14);
      const skinTone = r > g && g >= b && lum > 37 &&
        Math.abs(r - g - p.skin[0] + p.skin[1]) + Math.abs(g - b - p.skin[1] + p.skin[2]) < 46;
      const barrel = p.gun && x > (p.aiming ? .09 : .16) && level > .38 && level < (p.aiming ? 2 : 2.8);
      const blade = p.edge && x > .16 && level < 3.2;
      if (head && p.visor && !skinTone && (chroma < 34 || b > r)) {
        m = 73; rough = 36; gain = 90;
      } else if (exposed && !p.hideSkin && skinTone && !accent) {
        skin = 255; m = 0; rough = 188; gain = 78;
      } else if ((barrel || blade) && (chroma < 46 || trim > .4)) {
        m = blade ? 229 : 198; rough = blade ? 47 : 89; gain = 146;
      } else if (p.arm && x > .07 && level > .75 && level < 2.4) {
        m = 182; rough = 83; gain = 152;
      } else if (p.leg && level > 2.35 && level < 3.65 && chroma < 37) {
        m = 165; rough = 102; gain = 146;
      } else if (p.armored && level > .65 && level < 2.35) {
        m = Math.max(m, 139); rough = Math.min(rough, 117);
      } else if (p.finish === 'cyborg' && lum < 55 && !accent) {
        m *= .48; rough += 48;
      } else if (p.finish === 'suit' && level < 2.1 && Math.abs(x) < .1) {
        rough -= 39; // Satin lapel.
      } else if (level > 3.55 && lum < 66 && !p.hideSkin) {
        rough += 18; m *= .45;
      } else if (chroma < 29 && lum > 126) {
        m += trim * 49;
      }
    }
    if (p.retro) { gain *= .52; rough += 28; }
    return (clamp(m,0,255) | skin << 8 | clamp(rough,0,255) << 16 | clamp(gain,0,255) << 24) >>> 0;
  }
  root.CQC_OPTIQUE_SURFACES = Object.freeze({profile, calibrate, sample});
})(globalThis);
