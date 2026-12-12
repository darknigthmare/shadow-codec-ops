// Lighting and weather on the existing VEILBREAK paintings. Positions are measured
// in the 640 × 360 view of battle.js's centred cover, before the HUD and fighters.
(function (root) {
  'use strict';
  const reduce = root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const compact = root.matchMedia?.('(max-width: 850px), (pointer: coarse)');
  const amber = '#ffae55', red = '#ff3b29', ice = '#93d2ff', jade = '#8affcb';
  const { sin, cos, PI } = Math;
  const phase = n => n - Math.floor(n);
  const pulse = (t, period, offset = 0) => .5 - .5 * cos((t / period + offset) * 2 * PI);
  // Fixed samples keep pauses, retries and frame skips reproducible. The combat RNG
  // and clock are never touched. Each scene uses at most 48 samples per effect.
  const samples = Array.from({ length: 48 }, (_, n) => ({
    x: phase(.28 + n * .754877666), y: phase(.73 + n * .569840296),
    speed: .65 + .7 * phase(n * .37291), offset: phase(n * .21756)
  }));
  const gradients = new WeakMap();
  function glow(c, x, y, w, h, color, alpha) {
    let palette = gradients.get(c);
    if (!palette) gradients.set(c, palette = new Map());
    if (!palette.has(color)) {
      const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, color);
      gradient.addColorStop(.38, color + '80');
      gradient.addColorStop(1, color + '00');
      palette.set(color, gradient);
    }
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    c.globalAlpha = alpha;
    c.fillStyle = palette.get(color);
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function beacon(c, t, x, y, radius, color, offset = 0) {
    const power = pulse(t, 158, offset) ** 3;
    glow(c, x, y, radius, radius, color, .045 + .36 * power);
    glow(c, x, y, radius * 1.8, 1.6, color, .24 * power);
    return power;
  }
  // Horizontal facets over a painted highlight. No displacement of the source.
  function shimmer(c, t, x, y, w, h, color, strength) {
    c.fillStyle = color;
    for (let i = 0; i < (compact?.matches ? 7 : 14); i++) {
      const p = samples[i], a = pulse(t, 87 * p.speed, p.offset);
      const dx = (p.x - .5) * w + .1 * w * sin(t / 43 + i);
      const width = w * (.04 + .18 * a);
      c.globalAlpha = strength * a;
      c.fillRect(x + dx - width / 2, y + p.y * h, width, .45 + .5 * p.speed);
    }
  }
  // Each rain field is bounded to an opening or an exposed section of deck.
  function rain(c, t, x, y, w, h, count, slope) {
    c.save();
    c.translate(x, y);
    c.transform(1, 0, slope, 1, 0, 0);
    c.fillStyle = '#bcdfff';
    const n = compact?.matches ? count / 2 : count;
    for (let i = 0; i < n; i++) {
      const p = samples[i], f = phase(p.y + t * 3.2 * p.speed / h);
      c.globalAlpha = .26 * sin(PI * f);
      c.fillRect(p.x * w, f * (h - 14), .68, 9 * p.speed);
    }
    c.restore();
  }
  function motes(c, t, x, y, w, h, color, drift, rise) {
    c.fillStyle = color;
    for (let i = 0; i < (compact?.matches ? 10 : 20); i++) {
      const p = samples[i], f = phase(p.y + t * p.speed * rise / h);
      const u = phase(p.x + t * p.speed * drift / w + .016 * sin(t / 53 + i));
      c.globalAlpha = .55 * sin(PI * f) * sin(PI * u);
      c.fillRect(x + u * w, y + (1 - f) * h, p.speed, p.speed);
    }
  }
  function vapor(c, t, x, y, direction, color) {
    const count = compact?.matches ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const f = phase(i / count + t / 330);
      glow(c, x + direction * 92 * f, y - 14 * f + 2 * sin(t / 36 + i),
        14 + f * 42, 4 + f * 12, color, .12 * sin(PI * f));
    }
  }

  const scenes = {
    vb_stage_customs_causeway(c, t, shift) {
      if(shift){
        glow(c,491+shift('far'),116.5,71,29,amber,.08+.11*pulse(t,430));
        shimmer(c,t,498+shift('back'),224,26,7,amber,.47);
        shimmer(c,t+23,501,255,51,59,amber,.27);
        return;
      }
      glow(c, 490, 121, 71, 29, amber, .08 + .11 * pulse(t, 430));
      shimmer(c, t, 500, 214, 26, 7, amber, .47);
      shimmer(c, t + 23, 501, 255, 51, 59, amber, .27);
    },
    vb_stage_container_gantry(c, t, shift) {
      if(shift){
        vapor(c,t,400+shift('mid'),196,1,ice);
        glow(c,83+shift('mid'),145,15,19,amber,.1+.19*pulse(t,218));
        glow(c,612+shift('mid'),147,14,18,amber,.1+.19*pulse(t,240));
        shimmer(c,t,89,241,23,40,amber,.19);
        return;
      }
      vapor(c, t, 400, 196, 1, ice);
      glow(c, 90, 150, 15, 19, amber, .1 + .19 * pulse(t, 218));
      shimmer(c, t, 89, 241, 23, 40, amber, .19);
    },
    vb_stage_salvage_basin(c, t, shift) {
      if(shift){
        const sky=shift('far');
        glow(c,473+sky,67,48,29,amber,.07+.11*pulse(t,340));
        shimmer(c,t,469+sky,162,43,23,amber,.62);
        shimmer(c,t+17,382+sky,154,38,29,amber,.32);
        beacon(c,t,140+shift('back'),21,8,amber);
        return;
      }
      shimmer(c, t, 459, 161, 43, 26, amber, .62);
      shimmer(c, t + 17, 382, 154, 38, 29, amber, .32);
      beacon(c, t, 143, 21, 8, amber);
    },
    vb_stage_ferry_terminal(c, t, shift) {
      if(shift){
        rain(c,t,87,67,116,95,22,-.26);
        rain(c,t,256,84,279,88,48,-.26);
        const pier=shift('mid'),boat=shift('back');
        const light=beacon(c,t,47.5+pier,85.5,21,red);
        beacon(c,t,573.5+pier,102,18,red);
        beacon(c,t,509.5+boat,178.5,10,red,.34);
        glow(c,282.5+boat,101,21,11,ice,.09+.13*pulse(t,280));
        glow(c,55,263,14,43,red,.14*light);
        glow(c,567,257,12,38,red,.14*light);
        shimmer(c,t,390,229,48,65,amber,.22);
        return;
      }
      rain(c, t, 87, 67, 116, 95, 22, -.26);
      rain(c, t, 256, 84, 279, 88, 48, -.26);
      const light = beacon(c, t, 55, 98, 21, red);
      beacon(c, t, 567, 117, 18, red);
      glow(c, 55, 263, 14, 43, red, .14 * light);
      glow(c, 567, 257, 12, 38, red, .14 * light);
      shimmer(c, t, 390, 229, 48, 65, amber, .22);
    },
    vb_stage_cable_intake(c, t, shift) {
      if(shift){
        const wall=shift('back');
        for(const x of [124,330,531]){
          glow(c,x+wall+23*sin(t/85+x),96,42,12,jade,.11*pulse(t,180,x/340));
          shimmer(c,t+x,x+wall,87,99,24,jade,.18);
        }
        for(const x of [122,323.5,545.5])glow(c,x+wall,57.5,21,6,ice,.08+.14*pulse(t,317,x/425));
        return;
      }
      // Three separate pressure windows. Keep the effect clear of their steel ribs.
      for (const x of [132, 330, 530]) {
        glow(c, x + 23 * sin(t / 85 + x), 96, 42, 12, jade, .11 * pulse(t, 180, x / 340));
        shimmer(c, t + x, x, 87, 99, 24, jade, .18);
      }
    },
    vb_stage_prosthetic_ward(c, t, shift) {
      motes(c, t, 0, 26, 162, 119, '#ffe6be', .08, -.12);
      glow(c, shift?59.5+shift('mid'):90, shift?139:147, 20, 7, amber, .05 + .1 * pulse(t, 300));
      // Glancing daylight across the three glazed display bays.
      for (let i = 0; i < 3; i++) {
        const f = phase(t / 426 - i * .12);
        glow(c, 490 + 60 * i + 32 * f + (shift?.('back') || 0), 161, 8, 43, '#ffefc9', .18 * sin(PI * f) ** 4);
      }
    },
    vb_stage_desalination(c, t, shift) {
      if(shift){
        const flow=shift('back'), skyline=shift('far');
        shimmer(c,t,165+flow,190,84,21,jade,.36);
        shimmer(c,t+47,77+flow,190,37,22,ice,.26);
        beacon(c,t,132+skyline,79,9,red);
        beacon(c,t,155+skyline,73,8,red,.4);
        return;
      }
      shimmer(c, t, 201, 188, 94, 29, jade, .36);
      shimmer(c, t + 47, 105, 187, 41, 28, ice, .26);
      glow(c, 614, 111, 21, 34, amber, .08 + .15 * pulse(t, 214));
    },
    vb_stage_marshalling_yard(c, t, shift) {
      rain(c, t, 125, 22, 532, 264, 48, -.13);
      const light = beacon(c, t, shift?167:166, shift?76.5:77, 20, red);
      glow(c, shift?167:165, shift?269:266, 10, 47, red, .16 * light);
      if(!shift)beacon(c, t, 581, 123, 8, red, .48);
    },
    vb_stage_ceramic_kiln(c, t, shift) {
      const ovens=shift ? [[132,146],[214,148],[267,149]] : [[136,139],[202,139],[254,139]];
      for (const [x,y] of ovens) {
        const heat = .17 + .14 * pulse(t, 135, x / 88) + .05 * sin(t / 8 + x);
        glow(c, x+(shift?.('back')||0), y, 34, 33, '#ff7629', heat);
        glow(c, x, 224, 18, 54, '#ff7629', heat * .38);
      }
      motes(c, t, 101, 95, 116, 47, amber, .09, .49);
    },
    vb_stage_wind_tunnel(c, t, shift) {
      if(shift)for(const x of [222,453])for(const y of [95,167]){
        glow(c,x+shift('back'),y,13,6,ice,.08+.12*pulse(t,237,x/323));
      }
      motes(c, t, 60, 53, 242, 165, '#fff3d4', .75, .07);
      glow(c, 177, 229, 118, 18, '#ffe8c8', .12 * pulse(t, 320, -.09));
      for (let i = 0; i < 4; i++) {
        const f = phase(t / 144 + i / 4);
        glow(c, 316 - f * 184, 188 - 9 * i, 28, 1.4, '#fff3d4', .17 * sin(PI * f));
      }
    },
    vb_stage_service_lift(c, t, shift) {
      if(shift){
        const shaft=shift('far'),rail=shift('mid');
        const light=beacon(c,t,214+shaft,100,16,red);
        beacon(c,t,433.5+shaft,100,16,red);
        beacon(c,t,175+shaft,225,17,red,-.24);
        beacon(c,t,470+shaft,225,17,red,-.24);
        beacon(c,t,108.5+shaft,14.5,20,red,.24);
        beacon(c,t,532.5+shaft,14.5,20,red,.24);
        glow(c,320+shift('back'),154+shift('back',true),89,52,red,.041*light);
        for(const x of [28.5,611.5])glow(c,x+rail,156.5,19,10,'#ffe7c0',.09+.07*pulse(t,312,x/420));
        return;
      }
      // Guide lamps illuminate in depth order without moving the fixed platform.
      const light = beacon(c, t, 213, 100, 19, red);
      beacon(c, t, 434, 100, 19, red);
      beacon(c, t, 174, 205, 18, red, -.24);
      beacon(c, t, 470, 205, 18, red, -.24);
      glow(c, 321, 154, 102, 55, red, light * .041);
    },
    vb_stage_paper_archive(c, t, shift) {
      if(shift){
        const ceiling=shift('far'),pillar=shift('back'),desk=shift('mid');
        motes(c,t,44+pillar,80,161,130,amber,.06,-.06);
        motes(c,t+79,373+pillar,80,241,130,'#f3bb6e',-.07,-.11);
        glow(c,315+ceiling,55,53,16,amber,.17+.08*sin(t/62));
        for(const x of [145,452])glow(c,x+pillar,97,14,20,amber,.08+.11*pulse(t,317,x/350));
        for(const x of [153.5,508])glow(c,x+desk,133,19,7,'#ffd991',.09+.12*pulse(t,273,x/410));
        return;
      }
      motes(c, t, 44, 80, 161, 130, amber, .06, -.06);
      motes(c, t + 79, 373, 80, 241, 130, '#f3bb6e', -.07, -.11);
      glow(c, 316, 54, 53, 16, amber, .17 + .08 * sin(t / 62));
    },
    vb_stage_cold_hold(c, t, shift) {
      if(shift){
        const bay=shift('far');
        vapor(c,t,274+bay,237,1,ice);
        vapor(c,t+99,414+bay,238,-1,'#a8ddff');
        glow(c,353+bay,234,80,13,ice,.08+.05*sin(t/42));
        const light=beacon(c,t,41+shift('back'),47.5,16,red);
        glow(c,41,283,9,38,red,.13*light);
        for(const x of [196.5,506.5])glow(c,x+bay,10.5,41,12,ice,.07+.11*pulse(t,286,x/330));
        return;
      }
      vapor(c, t, 233, 239, 1, ice);
      vapor(c, t + 99, 494, 239, -1, '#a8ddff');
      glow(c, 450, 231, 82, 16, ice, .08 + .05 * sin(t / 42));
    },
    vb_stage_ground_station(c, t, shift) {
      if(shift){
        const dx=shift('back'), wall=shift('mid');
        beacon(c,t,94.7+dx,18.7,11,red);
        beacon(c,t,83.6+dx,55,9,red,.34);
        beacon(c,t,129.6+dx,83.1,10,red,.64);
        beacon(c,t,373.8+dx,110.7,8,red,.1);
        beacon(c,t,425.6+dx,153.9,6,red,.43);
        glow(c,175.5+wall,208,19,7,amber,.06+.1*pulse(t,280));
        glow(c,398.5+wall,208,19,7,amber,.06+.1*pulse(t,270));
        return;
      }
      beacon(c, t, 66, 42, 11, red);
      beacon(c, t, 134, 79, 13, red, .34);
      beacon(c, t, 293, 144, 9, red, .64);
      beacon(c, t, 373, 119, 8, red, .1);
    },
    vb_stage_dry_dock(c, t, shift) {
      if(shift){
        const dx=shift('back');
        glow(c,379+dx,78,33,22,ice,.09+.24*pulse(t,223));
        glow(c,561+dx,44,38,29,ice,.11+.16*pulse(t,195));
        glow(c,146,226,20,7,amber,.14+.12*pulse(t,168));
        glow(c,533,226,20,7,amber,.14+.12*pulse(t,205));
        vapor(c,t,241+shift('mid'),226,1,ice);
        motes(c,t,245,100,218,120,ice,-.14,-.35);
        return;
      }
      vapor(c, t, 241, 226, 1, ice);
      glow(c, 394, 62, 33, 22, ice, .09 + .24 * pulse(t, 223));
      glow(c, 542, 34, 38, 29, ice, .11 + .16 * pulse(t, 195));
      motes(c, t, 245, 100, 218, 120, ice, -.14, -.35);
    },
    vb_stage_radio_roof(c, t, shift) {
      if(shift){
        const dx=shift('far');
        glow(c,404.7+dx,119.8,48,31,amber,.11+.13*pulse(t,367));
        shimmer(c,t,403+dx,178,42,13,amber,.56);
        glow(c,39+shift('mid'),127.5,17,9,amber,.06+.11*pulse(t,236));
        glow(c,409,240,18,8,'#ff8b67',.12*pulse(t,194));
        return;
      }
      glow(c, 405, 121, 48, 31, amber, .11 + .13 * pulse(t, 367));
      shimmer(c, t, 403, 178, 45, 6, amber, .56);
      glow(c, 407, 245, 18, 12, '#ff8b67', .12 * pulse(t, 194));
    },
    vb_stage_relay_bridge(c, t, shift) {
      if(shift){
        rain(c,t,100,10,614,283,48,-.4);
        glow(c,450+shift('far'),104,82,44,ice,.24*pulse(t,434)**16);
        shimmer(c,t,450+shift('back'),191,46,9,ice,.26);
        glow(c,384+shift('back'),182.5,10,7,amber,.08+.15*pulse(t,228));
        return;
      }
      rain(c, t, 100, 10, 614, 283, 48, -.4);
      // Local cloud illumination tied to the distant lightning, never a screen flash.
      glow(c, 438, 112, 82, 44, ice, .24 * pulse(t, 434) ** 16);
      shimmer(c, t, 441, 188, 66, 12, ice, .26);
    },
    vb_stage_switchhouse(c, t, shift) {
      if(shift){
        const dx=shift('mid');
        beacon(c,t,29.8+dx,144.4,10,jade);
        beacon(c,t,621.7+dx,144.5,10,jade,.5);
        for(let i=0;i<10;i++){
          const col=i%5;
          c.fillStyle=i%3?jade:amber;
          c.globalAlpha=.66*pulse(t,112,i/5)**3;
          c.fillRect(135+dx+col*4.25,161+Math.floor(i/5)*9+col*.45,1.6,.9);
        }
        return;
      }
      beacon(c, t, 38, 154, 10, jade);
      beacon(c, t, 616, 154, 10, jade, .5);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 3 ? jade : amber;
        c.globalAlpha = .66 * pulse(t, 112, i / 5) ** 3;
        c.fillRect(153 + (i % 5) * 6, 166 + Math.floor(i / 5) * 5, 2, 1);
      }
    },
    vb_stage_evac_runway(c, t, shift) {
      if(shift){
        beacon(c,t,344+shift('mid'),183,15,'#609aff');
        beacon(c,t,412+shift('mid'),183,15,'#609aff',-.21);
        shimmer(c,t,565,232,46,67,amber,.44);
        return;
      }
      beacon(c, t, 343, 183, 15, '#609aff');
      beacon(c, t, 410, 183, 15, '#609aff', -.21);
      beacon(c, t, 446, 170, 9, '#609aff', -.42);
      shimmer(c, t, 565, 232, 46, 67, amber, .44);
    },
    vb_stage_command_barge(c, t, shift) {
      if(shift){
        const sky=shift('far');
        shimmer(c,t,349+sky,167,34,18,amber,.55);
        glow(c,349+sky,120,63,39,amber,.06+.15*pulse(t,305));
        glow(c,349,242,23,49,amber,.07+.05*sin(t/56));
        beacon(c,t,590+shift('mid'),13,11,red);
        return;
      }
      shimmer(c, t, 350, 163, 34, 20, amber, .55);
      glow(c, 349, 120, 63, 39, amber, .06 + .15 * pulse(t, 305));
      glow(c, 334, 242, 23, 49, amber, .07 + .05 * sin(t / 56));
      beacon(c, t, 572, 7, 11, red);
    }
  };
  function draw(c, id, frame, planes) {
    if (reduce?.matches || root.VeilbreakFX?.reducedMotion?.()) return;
    if (!Number.isFinite(frame) || !Object.hasOwn(scenes, id)) return;
    c.save();
    try {
      c.scale(2, 2);
      c.globalCompositeOperation = 'lighter';
      const shift=(role,vertical=false)=>{
        const row=planes?.find(v=>v.role===role);
        if(vertical)return (root.VeilbreakLayers?.offsetY?.(row,frame,false)??0)/2;
        return row ? root.VeilbreakLayers.offset(row,frame,false)/2 : 0;
      };
      scenes[id](c,frame,planes?shift:null);
    } finally {
      c.restore();
    }
  }
  root.VeilbreakAtmosphere = Object.freeze({ draw, stageIds: Object.freeze(Object.keys(scenes)) });
})(globalThis);
