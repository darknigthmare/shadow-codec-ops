// Moving details in the original five-plane VEILBREAK paintings. Positions are
// measured on the 640 × 360 composition before drift, not on the raw PNGs.
// A detail is drawn immediately after its supporting plane: e.g. fish behind
// the intake windows, exhaust behind the signal, the monitor behind the rail.
(function (root) {
  'use strict';
  const compact = root.matchMedia?.('(max-width: 850px), (pointer: coarse)');
  const { PI, sin, cos } = Math;
  const phase = n => n - Math.floor(n);
  const pulse = n => .5 - .5 * cos(2 * PI * n);
  const fade = n => Math.min(1, n * 8, (1 - n) * 8);
  const white = '#e2efff', amber = '#ffd693', ink = '#192432';
  const gradients = new WeakMap(), bladeShading = new WeakMap();

  // All timing comes from the fixed simulation clock. No wall clock, shared
  // particles or combat RNG: a paused or replayed frame has identical detail.
  function haze(c, x, y, w, h, color, alpha) {
    let palette = gradients.get(c);
    if (!palette) gradients.set(c, palette = new Map());
    if (!palette.has(color)) {
      const ramp = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      ramp.addColorStop(0, color);
      ramp.addColorStop(1, color + '00');
      palette.set(color, ramp);
    }
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.scale(w, h);
    c.fillStyle = palette.get(color);
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function line(c, x, y, a, b, color, alpha, width = 1) {
    c.globalAlpha = alpha;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function plate(c, x, y, w, h, color, alpha = 1) {
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function polygon(c, points, color, alpha) {
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
    c.closePath();
    c.fill();
  }
  function plume(c, t, x, y, drift, rise, color, opacity) {
    const n = compact?.matches ? 6 : 10;
    for (let i = 0; i < n; i++) {
      const p = phase(t / 4.4 + i / n), s = 5 + 15*p;
      haze(c, x + drift*p*p + 2*sin(2*t - p*7), y - rise*p + 2*cos(t + p*13),
        s*1.35, s, color, opacity * sin(PI*p) * (1 - p));
    }
  }
  function birds(c, t, x, y, width, scale) {
    const p = phase(.31 + t / 19);
    for (let i = 0; i < 4; i++) {
      const u = x + width*p - i*12*scale, v = y + 5*sin(t*.9 + i*.4) + (i%2*8 - i*3)*scale;
      const span = (4 + cos(i))*scale, lift = scale*(1.4 + 2.4*sin(t*7 + i*2.7));
      c.globalAlpha = .83*fade(p);
      c.strokeStyle = ink;
      c.lineWidth = .95*scale;
      c.beginPath();
      c.moveTo(u-span, v-lift);
      c.quadraticCurveTo(u-.5*span, v-lift-1, u, v);
      c.quadraticCurveTo(u+.5*span, v-lift-1, u+span, v-lift);
      c.stroke();
    }
  }
  function wake(c, t, x, y, width, color) {
    for (let i = 0; i < (compact?.matches ? 6 : 12); i++) {
      const p = phase(t*.43 + i*.618), a = x + width*(.74*p + .26*phase(i*1.22));
      const b = y + 4*sin(i*8) + .65*sin(t*4 + i);
      line(c, a, b, a - (4 + i*.5), b + .6*sin(t + i), color, .59*sin(PI*p), .75);
    }
  }
  function sparks(c, t, x, y, drift, fall) {
    const intensity = .18 + .82*pulse(t/3.5)**3;
    haze(c, x, y, 10, 7, amber, .85*intensity);
    for (let i = 0; i < (compact?.matches ? 7 : 12); i++) {
      const p = phase(i*.618 + t*(.84 + .31*sin(i)));
      const dx = drift*(.4 + .55*sin(11*i)), dy = 6 + 4*cos(7*i);
      const a = x + dx*p, b = y + fall*p*p - dy*p;
      line(c, a, b, a-dx*.055, b-(2*fall*p-dy)*.055,
        i%2 ? '#ffae58' : '#fff3b7', intensity*(1-p*p), .86);
    }
  }
  // Curved sheet-metal vanes around a fixed hub. The large impeller is
  // recessed in the tunnel. The three smaller fans keep the painted guards.
  function impeller(c, angle, x, y, radius, count, guarded) {
    let blade = bladeShading.get(c);
    if (!blade) {
      blade = c.createLinearGradient(0, -.2, .07, .08);
      blade.addColorStop(0, '#5e5754');
      blade.addColorStop(.21, '#383532');
      blade.addColorStop(.8, '#131317');
      blade.addColorStop(1, '#08090b');
      bladeShading.set(c, blade);
    }
    c.save();
    c.translate(x, y);
    c.scale(radius, radius);
    if (!guarded) {
      c.beginPath();
      c.arc(0, 0, 1.015, 0, 2*PI);
      c.fillStyle = '#0a0a0d';
      c.globalAlpha = .52;
      c.fill();
      c.strokeStyle = '#6e6660';
      c.lineWidth = .015;
      c.stroke();
    }
    c.rotate(angle);
    const step = PI*2/count;
    for (let i = 0; i < count; i++) {
      c.rotate(step);
      c.globalAlpha = guarded ? .32 : .87;
      c.fillStyle = guarded ? '#8692a2' : blade;
      c.beginPath();
      c.moveTo(.12, 0);
      c.quadraticCurveTo(.59, -.35, .97, -.19);
      c.quadraticCurveTo(1, -.06, .99, .057);
      c.quadraticCurveTo(.66, -.075, .14, .12);
      c.closePath();
      c.fill();
      c.strokeStyle = '#d6d4cb';
      c.lineWidth = .8 / radius;
      c.globalAlpha = guarded ? .26 : .1;
      c.stroke();
    }
    c.restore();
    if (guarded) {
      // Retain the fixed grille over the turning blades.
      for (let i = 0; i < 4; i++) {
        const a = radius*cos(i*PI/4), b = radius*sin(i*PI/4);
        line(c, x-a, y-b, x+a, y+b, '#161b26', .66, 1.2);
      }
    }
    c.beginPath();
    c.arc(x, y, .185*radius, 0, 2*PI);
    c.fillStyle = guarded ? '#525661' : '#28272b';
    c.globalAlpha = 1;
    c.fill();
    c.strokeStyle = '#868689';
    c.lineWidth = 1;
    c.globalAlpha = .62;
    c.stroke();
    haze(c, x-radius*.06, y-radius*.06, radius*.18, radius*.18, white, .21);
    if (!guarded) {
      for (let i=0; i<6; i++) {
        const a = i*PI/3+angle;
        plate(c,x+9*cos(a)-.75,y+9*sin(a)-.75,1.5,1.5,'#c6b39e',.4);
      }
    }
  }
  function monitor(c, t, x, y, w, h, color) {
    plate(c, x, y, w, h, '#062428', .7);
    haze(c, x+w*.5, y+h*.5, w*1.25, h*1.3, color, .16 + .1*pulse(t*.39));
    for (let i = 0; i < 4; i++) {
      const p = phase(t*.23 + i*.25);
      plate(c, x+1, y+1+p*(h-2), w*(.22+.25*(1+sin(7*i))), .73, color, .74*fade(p));
    }
    plate(c, x, y+phase(t*.57)*h, w, 1.25, color, .24);
  }

  const details = {
    vb_stage_customs_causeway: {
      far(c, t) { birds(c, t, 155, 74, 459, 1.07); },
      mid(c, t) {
        for (const x of [242,404,566]) {
          const lit = pulse(t/2.1)**3;
          haze(c, x, 178, 6, 6, '#ff592e', .78*lit);
          plate(c, x-1, 177, 2, 2, '#ffc79b', .8*lit);
        }
      }
    },
    vb_stage_container_gantry: {
      mid(c, t) {
        // Inspection tackle hanging from the spreader. Both cable ends stay
        // attached throughout the small swing and the rise of the pulley.
        const x = 360 + 3*sin(t*1.65), y = 124 + 24*pulse(t/8);
        plate(c, 352, 102, 16, 5, '#282529');
        plate(c, 353, 103, 14, 1, '#bda88a', .82);
        for (const s of [-1,1]) {
          line(c, 360+s*6, 107, x+s*2.3, y, '#1b2025', .95, 1.3);
          haze(c, 360+s*56, 103, 7, 5, amber, .71*pulse(t/2.6));
        }
        plate(c, x-3, y-2, 6, 7, ink);
        line(c, x-2.6, y+3, x+2.6, y, '#ffc54f', .97, 2);
        c.strokeStyle = ink;
        c.lineWidth = 1.65;
        c.beginPath();
        c.arc(x+1.6, y+7, 2.65, -.19, PI*1.34);
        c.stroke();
      }
    },
    vb_stage_salvage_basin: {
      far(c, t) { birds(c, t, 382, 76, 222, .77); },
      back(c, t) {
        plume(c, t, 177, 67, -50, 37, '#ebd8d1', .4);
        plume(c, t+3, 202, 79, -27, 24, '#f0d7c6', .32);
        wake(c, t, 420, 163, 138, '#ffb684');
      }
    },
    vb_stage_ferry_terminal: {
      back(c, t) {
        plume(c, t, 525, 94, -89, 49, '#172237', .7);
        wake(c, t, 469, 196, 146, white);
      },
      mid(c, t) {
        // Runoff from the lip of the canopy.
        for (const x of [104,192,361,481,602]) {
          const p = phase(t*.91 + x*.17), y = 39 + x*.043 + 105*p*p;
          line(c, x-11*p, y, x-11*p-.6, y+1+6*p, '#bcdfff', .65*fade(p), .72);
        }
      }
    },
    vb_stage_cable_intake: {
      far(c, t) {
        // The entire school swims behind the opaque concrete between windows.
        const p = phase(.47+t/26);
        for (let i = 0; i < 8; i++) {
          const x = 5 + 710*p - i*13, y = 100 + 11*sin(1.7*i+t*.7);
          const s = .82 + .23*cos(i*3), tail = 2.5*s*cos(t*9+i);
          polygon(c, [x+7*s,y,x,y-2.3*s,x-6*s,y-.4,x-9*s,y-tail,x-9*s,y+tail,x-6*s,y+.4,x,y+2.3*s],
            '#011f26', .86*fade(p));
          line(c, x-2, y-1.6*s, x+4*s, y-1, '#549e97', .4*fade(p), .65);
        }
        for (let i = 0; i < 13; i++) {
          const f = phase(i*.618+t*.29), x = [150,304,512][i%3]+5*sin(9*f+i);
          line(c, x, 122-47*f, x+.8, 121-47*f, '#b1ffed', .55*sin(PI*f), 1.14);
        }
      }
    },
    vb_stage_prosthetic_ward: {
      mid(c, t) {
        // A non-contact optical check of the empty chairs. Carriages ride
        // horizontally on the two existing rails, the heads pivot below.
        for (const base of [232,395]) {
          const u = t + base*.04, x = base + 15*sin(u*.53);
          const target = base + 8*cos(u*1.2), y = 164+26*pulse(u/5);
          plate(c, x-5, 92, 10, 6, '#222a2e');
          plate(c, x-4.5, 92, 9, 1, '#e0cfac', .84);
          line(c, x, 98, x, 106, '#574b42', .95, 2.3);
          polygon(c, [x-2,106,x+2,106,target+10,y,target-10,y], '#a6e0e2', .106);
          plate(c, x-2.7, 105, 5.4, 3.2, '#333e3e');
          plate(c, x-1.7, 107, 3.4, 1, '#c6ffff');
          haze(c, target, y, 15, 3, '#90fcff', .39);
          line(c, target-8, y, target+8, y, '#bcefff', .52, .69);
        }
      }
    },
    vb_stage_desalination: {
      back(c, t) {
        for (const [left, width] of [[10,15],[57,39],[139,51]]) {
          const n = compact?.matches ? 5 : 10;
          for (let i = 0; i < n; i++) {
            const p = phase(t*(1.47+.3*cos(i)) + i*.618);
            const x = left + width*phase(i*.71), y = 175+24*p*p;
            line(c, x, y, x-.9, y+2+4*p, '#b3f4fd', .59*fade(p), 1.26);
          }
          wake(c, t+left, left, 203, width, '#cefbfb');
        }
      }
    },
    vb_stage_marshalling_yard: {
      mid(c, t) {
        plume(c, t, 170, 134, 83, 60, '#20232a', .73);
        plume(c, t+2, 95, 130, 53, 42, '#23262e', .56);
        plume(c, t+1, 237, 182, 38, 17, '#ddf4fe', .31);
      }
    },
    vb_stage_ceramic_kiln: {
      back(c, t) {
        sparks(c, t, 131, 146, 23, -35);
        sparks(c, t+1.5, 212, 148, -17, -23);
        for (const x of [132,214,267,300]) {
          const hot = pulse(t/2.3+x*.017);
          haze(c, x, 148, x<250 ? 19 : 10, 11, '#fff3a5', .2+.45*hot);
        }
      }
    },
    vb_stage_wind_tunnel: {
      back(c, t) {
        impeller(c, t*1.87 + .49*sin(t*.8), 334, 132, 66, 10, false);
      }
    },
    vb_stage_service_lift: {
      back(c, t) {
        const height = lift('vb_stage_service_lift', t*60);
        for (const x of [255,379]) {
          plate(c, x-1, 131, 8, 4, '#211c1e');
          plate(c, x, 132, 6, 2, '#ffa049', .33+.6*pulse(t/2.7));
          haze(c, x+3, 133, 10, 8, '#ff6a42', .74*pulse(t/2.7));
        }
        // A red rim crosses the grooves as the slab passes the shaft lamps.
        for (let y = 127; y < 224; y += 22.8)
          line(c, 252, y, 388, y, '#ff6e5f', .29*pulse((y+height*.5)/102), 1.25);
      }
    },
    vb_stage_paper_archive: {
      mid(c, t) {
        monitor(c, t, 201, 145, 19, 13, '#d7e8a4');
        monitor(c, t+2.3, 539, 145, 19, 13, amber);
        const p = phase(.25+t/7.6), x = 164-37*p + 9*sin(17*p), y = 154+49*p;
        const tilt = 3.8*sin(25*p);
        polygon(c, [x-6,y-tilt,x+7,y+tilt,x+8,y+tilt+3,x-5,y-tilt+4], '#f0d8a1', .82*fade(p));
        line(c, x-6, y-tilt, x+7, y+tilt, white, .47*fade(p), .72);
      }
    },
    vb_stage_cold_hold: {
      back(c, t) {
        for (const x of [351,418.7,486]) impeller(c, 2.35*t+x, x, 48, 24, 6, true);
        for (let i = 0; i < (compact?.matches ? 7 : 14); i++) {
          const p = phase(t*.26+i*.618), x = 326 + 177*phase(i*.77) - p*13 + 5*sin(i+t);
          plate(c, x, 98+99*p, 1.15, 1.2, white, .81*sin(PI*p));
        }
      }
    },
    vb_stage_ground_station: {
      far(c, t) {
        // A pinpoint in orbit disappears behind the dishes on the back plane.
        const p = phase(t/24+.79), x = 645 - 690*p, y = 103 - 72*sin(p*2.7);
        const glint = fade(p)*(.31 + .69*pulse(t/4.7)**2);
        line(c, x, y, x+12, y+4*cos(p*2.7), white, glint*.47, .76);
        haze(c, x, y, 7, 5, white, glint);
        line(c, x-4, y, x+4, y, white, glint);
      },
      back(c, t) {
        for (const [x,y] of [[278,25],[374,111],[425,154]]) {
          const a = pulse((t-x*.013)/3.7);
          line(c, x-2, y, x+2, y, '#ffd1b6', .67*a);
          haze(c, x, y, 8, 5, '#ff7b5c', .66*a);
        }
      }
    },
    vb_stage_dry_dock: {
      back(c, t) {
        sparks(c, t+1.1, 369, 102, -21, 47);
        sparks(c, t, 465, 149, 23, 41);
        plume(c, t, 369, 102, 19, 36, white, .27);
      }
    },
    vb_stage_radio_roof: {
      back(c, t) {
        // Faded striped fabric tied to the aerial. The first edge stays pinned.
        let x = 475, y = 75;
        for (let i = 1; i <= 8; i++) {
          const a = 475+i*(5.6+.5*sin(t*2)), b = 75+i*(1.2+.63*sin(4*t-i*.87));
          polygon(c, [x,y,x,y+6.5-i*.45,a,b+6.05-i*.45,a,b], i%2 ? '#902f20' : '#e5c4a0', .95);
          line(c, x, y, a, b, '#ffdfb6', .77, .73);
          x = a; y = b;
        }
      },
      mid(c, t) {
        for (let i = 0; i < 5; i++)
          plate(c, 515+2.25*i, 171+i%2*7, 1.5, 1, '#b4ff9d', .88*pulse(t*.72-i*.16));
      }
    },
    vb_stage_relay_bridge: {
      back(c, t) {
        plume(c, t, 460, 162, -56, 28, '#192338', .49);
        wake(c, t, 365, 193, 128, '#b2def2');
        for (const x of [150,218,285]) {
          const p = phase(t*.31+x*.1);
          haze(c, x-p*15, 197-11*p, 9+p*17, 3+7*p, '#a2c6e1', .47*sin(PI*p));
          wake(c, t+x, x-16, 198, 51, '#a5d6e8');
        }
      }
    },
    vb_stage_switchhouse: {
      back(c, t) { monitor(c, t, 301.5, 174, 11, 9, '#95e3ff'); },
      mid(c, t) {
        // Independent channel activity on the two facing copper relay racks.
        for (const x of [507,538]) {
          for (let i = 0; i < 9; i++) {
            const a = pulse(t*.53-i*.11+x*.15);
            plate(c, x, 148+i*8.6, 4, 1.2, i%4 ? '#9dffc1' : amber, .26+.68*a);
            plate(c, x+12, 148+i*8.6, 2, 1.2, amber, .33+.51*(1-a));
          }
        }
      }
    },
    vb_stage_evac_runway: {
      far(c, t) {
        const p = phase(.39+t/19);
        c.translate(74 + 611*p, 146 - 73*p - 54*p*p);
        c.rotate(-.095-.18*p);
        c.scale(1.04-.4*p, 1.04-.4*p);
        polygon(c, [-29,-3,-26,-3,-17,0,20,0,26,2,27,4,0,6,-24,4], ink, .92*fade(p));
        polygon(c, [-25,1,-29,-10,-24,-10,-15,2,-3,3,-14,12,-7,12,10,3], ink, .92*fade(p));
        polygon(c, [-3,1,-13,-6,-8,-6,9,1], ink, .92*fade(p));
        line(c, 0, 0, 18, 0, amber, .75*fade(p));
        haze(c, 25, 3, 6, 4, '#ffc896', .89*fade(p));
      },
      back(c, t) {
        for (const x of [295,363,408,466]) {
          const a = pulse(t*.37-x*.003)**4;
          haze(c, x, 168.5, 9, 5, '#ff7258', .78*a);
          plate(c, x-.95, 168, 1.9, 1.4, amber, a);
        }
      }
    },
    vb_stage_command_barge: {
      back(c, t) {
        const p = phase(.41+t/26), x = 252 + 238*p, y = 175+.63*sin(t*2);
        wake(c, t, x-29, y+2, 26, '#ffdeb3');
        polygon(c, [x-15,y-4,x+18,y-5,x+13,y,x-13,y], '#4a3e41', .97);
        plate(c, x-9, y-8, 13, 5, '#705448');
        plate(c, x-7, y-11, 9, 4, '#4d4140');
        plate(c, x-6, y-10, 6, 1.7, amber, .84);
        line(c, x-3, y-11, x-3, y-16, ink, .89, .86);
        line(c, x-13, y-3, x+16, y-4, '#eba271', .92, .74);
        haze(c, x+13, y+1, 5, 2, '#ffebc5', .84);
      }
    }
  };

  function lift(id, frame) {
    if (id !== 'vb_stage_service_lift' || !Number.isFinite(frame)) return 0;
    // The full back PNG is only a counterweight and its suspension cables.
    // Always lift, never drop below the source pose or expose a cable end.
    return -140*pulse(frame/780);
  }
  function draw(c, id, role, frame, dx = 0, dy = 0) {
    if (!Number.isFinite(frame) || !Object.hasOwn(details, id)) return;
    const scene = details[id];
    if (!Object.hasOwn(scene, role)) return;
    c.save();
    try {
      c.translate(dx, dy);
      c.scale(2, 2);
      scene[role](c, frame/60);
    } finally { c.restore(); }
  }
  root.VeilbreakScenery = Object.freeze({ draw, lift, stageIds: Object.freeze(Object.keys(details)) });
})(globalThis);
