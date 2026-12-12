// Coordinates in the four original PNGs before alpha trimming. The load-bearing
// chassis stays rigid. Only the smaller mechanisms below have their own axes.
(function (root) {
  'use strict';
  const { PI, sin, cos, hypot, atan2, max, min } = Math;
  const turn = 2 * PI;
  const iron = '#201e20', brass = '#bd925b', amber = '#ffb34e';
  const clamp = x => min(1, max(0, x));
  const smooth = x => x * x * (3 - 2 * x);

  function signals(p) {
    const frozen = p.still || p.dead;
    const frame = frozen ? 0 : p.frame;
    const gait = frozen || p.walk == null ? 0 : p.walk * p.direction;
    // Keep the rotary parts indexed to distance when the gait stops or reverses.
    const travel = frozen ? 0 : p.distance == null ? gait : p.distance * turn / (.8 * p.height);
    const charge = p.strike ? 1 : p.recover ? 1 - smooth(p.recover) : smooth(p.windup);
    const release = p.recover > 0 && p.recover < 1 ? sin(PI * p.recover) : 0;
    const phase = p.dead ? 0 : p.phase;
    const load = frozen ? 0 : clamp(charge + (p.guard ? .34 : 0) - (p.hit ? .23 : 0));
    const heartbeat = .5 - .5 * cos(turn * frame / [118, 79, 48][phase]);
    return {
      frame, phase, load, gait, travel, dead: p.dead,
      purge: frozen ? 0 : release,
      idle: frozen ? 0 : sin(frame * .048),
      tint: p.guard ? '#98e4ec' : p.hit ? '#ff7552' : [amber, '#ff873b', '#ff5333'][phase],
      power: p.dead ? 0 : p.still ? .55 : clamp(.22 + .49 * heartbeat + charge * .5 + (p.hit ? .3 : 0))
    };
  }

  function disc(c, x, y, rx, ry, fill) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, turn);
    c.fillStyle = fill;
    c.fill();
  }
  function line(c, x, y, a, b, w, color) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function metal(c, y, h, bronze = false) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, bronze ? '#87613e' : '#55545a');
    g.addColorStop(.24, bronze ? '#edc688' : '#dcd6cd');
    g.addColorStop(.46, bronze ? '#a6743a' : '#77777e');
    g.addColorStop(.91, bronze ? '#54341d' : '#302f36');
    g.addColorStop(1, iron);
    return g;
  }
  function glow(c, x, y, r, color, strength) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(.35, color + '88');
    g.addColorStop(1, color + '00');
    c.save();
    c.globalAlpha *= strength;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  function lamp(c, s, x, y, r) {
    if (s.dead) {
      disc(c, x, y, r, r, '#282529');
      return;
    }
    glow(c, x, y, r * 4.6, s.tint, s.power);
    disc(c, x, y, r * .78, r * .85, s.tint);
    disc(c, x, y, r * (.19 + s.power * .4), r * .53, '#fff3cf');
  }
  // An eccentric steel pin runs inside the existing elliptical bearing.
  function bearing(c, x, y, radius, angle, bronze = false) {
    c.save();
    c.translate(x, y);
    c.scale(.81, 1);
    disc(c, 0, 0, radius, radius, iron);
    disc(c, 0, 0, radius * .89, radius * .89, metal(c, -radius, radius * 2, bronze));
    c.rotate(angle);
    disc(c, 0, 0, radius * .58, radius * .58, '#393334');
    line(c, 0, 0, radius * .78, 0, radius * .33, bronze ? '#fde2a7' : '#cfb177');
    disc(c, 0, 0, radius * .23, radius * .23, '#8c7d69');
    c.restore();
  }
  // Sleeve length is fixed. The connecting rod follows the crank pin, letting
  // its exposed section grow or shorten without moving either mounting plate.
  function ram(c, x, y, a, b, sleeve, width) {
    const dx = a - x, dy = b - y;
    const length = hypot(dx, dy), r = width / 2;
    c.save();
    c.translate(x, y);
    c.rotate(atan2(dy, dx));
    c.fillStyle = iron;
    c.fillRect(0, -r * .7, length, r * 1.4);
    c.fillStyle = metal(c, -r * .49, r);
    c.fillRect(0, -r * .49, length, r);
    c.fillStyle = metal(c, -r, width);
    c.fillRect(0, -r, sleeve, width);
    c.fillStyle = metal(c, -r, width, true);
    c.fillRect(sleeve - width * .4, -r, width * .4, width);
    c.restore();
    disc(c, x, y, r, r, iron);
    disc(c, x - 1, y - 1, r * .64, r * .64, '#81766b');
    disc(c, a, b, r * .69, r * .69, iron);
    disc(c, a, b, r * .43, r * .43, '#a69885');
  }
  function crank(c, x, y, radius, angle, anchorX, anchorY, sleeve) {
    bearing(c, x, y, radius, angle);
    ram(c, anchorX, anchorY, x + radius * .49 * cos(angle), y + radius * .6 * sin(angle), sleeve, 15);
  }
  function dial(c, x, y, r, pressure, bronze) {
    c.save();
    c.translate(x, y);
    c.scale(.91, 1);
    disc(c, 0, 0, r, r, iron);
    disc(c, 0, 0, r - 2, r - 2, metal(c, -r, r * 2, bronze));
    disc(c, 0, 0, r - 6, r - 6, '#2b3030');
    for (let i = 0; i < 7; i++) {
      const a = 2.45 + .75 * i;
      line(c, cos(a) * r * .56, sin(a) * r * .56, cos(a) * r * .72, sin(a) * r * .72, 2.8, i > 4 ? '#df7241' : '#cabab0');
    }
    const a = 2.45 + 4.5 * pressure;
    line(c, 0, 0, cos(a) * r * .62, sin(a) * r * .62, 4, '#ffd27b');
    disc(c, 0, 0, 4, 4, brass);
    c.restore();
  }
  function vent(c, x, y, w, h, pitch, aperture) {
    c.save();
    c.translate(x, y);
    c.transform(1, pitch, -.043, 1, 0, 0);
    c.fillStyle = '#171619';
    c.fillRect(0, 0, w, h);
    const spacing = h / 6, blade = spacing * (.9 - .64 * aperture);
    for (let i = 0; i < 6; i++) {
      const top = i * spacing;
      c.fillStyle = metal(c, top, blade);
      c.fillRect(0, top, w, blade);
      c.fillStyle = '#16161d7a';
      c.fillRect(0, top + 1, w, blade * .65);
    }
    if (w > 100) {
      c.fillStyle = '#57535a';
      c.fillRect(w * .49, 0, 6, h);
    }
    c.restore();
  }
  // A short, repeatable pressure release. No particles carry over after pause.
  function mist(c, s, x, y, width, color) {
    if (!s.purge) return;
    for (let i = 0; i < 7; i++) {
      const t = (s.frame / 45 + i * .38197) % 1;
      glow(c, x - t * 80 + width * sin(i * 5), y - t * 142, 20 + 49 * t,
        color, .44 * s.purge * sin(PI * t));
    }
  }

  function umbra(c, s) {
    // The rear propeller sits behind the three fixed struts and the shaft.
    c.save();
    c.beginPath();
    c.moveTo(145, 395);
    c.bezierCurveTo(145, 310, 202, 249, 272, 264);
    c.lineTo(309, 283);
    c.lineTo(262, 376);
    c.lineTo(262, 427);
    c.lineTo(304, 500);
    c.bezierCurveTo(233, 596, 144, 513, 145, 395);
    c.clip();
    c.fillStyle = '#1b1919';
    c.fillRect(135, 250, 190, 310);
    c.save();
    c.translate(231, 400);
    c.scale(.65, 1);
    const angle = .13 + s.frame * .038 + s.travel + s.load * .9;
    c.rotate(angle);
    const blade = metal(c, -110, 110, true);
    for (let i = 0; i < 4; i++) {
      c.rotate(PI / 2);
      c.fillStyle = blade;
      c.beginPath();
      c.moveTo(2, -13);
      c.bezierCurveTo(-40, -48, -3, -120, 34, -116);
      c.bezierCurveTo(92, -110, 80, -57, 14, -20);
      c.closePath();
      c.fill();
    }
    c.restore();
    for (const [x, y] of [[145, 396], [208, 267], [214, 541]]) {
      line(c, 231, 400, x, y, 16, iron);
      line(c, 231, 397, x, y - 3, 5, '#666061');
    }
    c.fillStyle = metal(c, 379, 43, true);
    c.fillRect(230, 379, 38, 43);
    bearing(c, 231, 400, 23, angle, true);
    c.restore();
    dial(c, 689, 446, 39, s.dead ? 0 : .27 + s.load * .59 + s.idle * .05 + s.phase * .05, true);
    for (const [x, y, r, sign] of [[314, 615, 19, 1], [851, 650, 18, -1], [1299, 663, 16, 1]]) {
      bearing(c, x, y, r, sign * (sin(s.gait) * 1.8 + s.load * .82), true);
    }
    lamp(c, s, 978, 108, 13);
    if (s.dead) {
      c.fillStyle = '#292626';
      c.fillRect(934, 160, 42, 27);
      c.fillRect(1084, 173, 36, 24);
    } else {
      glow(c, 953, 175, 75, '#fff7de', s.power * .55);
      glow(c, 1101, 184, 67, '#fff7de', s.power * .55);
    }
    mist(c, s, 676, 90, 9, '#c6e2e8');
  }

  function cinder(c, s) {
    const relief = clamp(.13 + s.purge * .77 + s.phase * .1 + s.idle * .1 - s.load * .12);
    vent(c, 381, 368, 239, 117, -.077, relief);
    dial(c, 843, 482, 29, s.dead ? 0 : clamp(.37 + s.load * .5 - s.purge * .3 + s.idle * .04 + .055 * s.phase), true);
    lamp(c, s, 1238, 240, 13);
    // Three guide collars follow the chrome shafts in alternating diagonals.
    for (const [x, y, dx, dy, sign] of [[200, 755, 30, -52, -1], [720, 762, -27, -68, 1], [1266, 750, -40, -62, -1]]) {
      const t = .45 + .29 * sin(s.gait) * sign + .15 * s.load;
      c.save();
      c.translate(x + dx * t, y + dy * t);
      c.rotate(atan2(dy, dx));
      c.fillStyle = metal(c, -20, 40, true);
      c.fillRect(-6, -20, 12, 40);
      line(c, -6, -20, -6, 20, 3, iron);
      line(c, 6, -20, 6, 20, 3, iron);
      c.restore();
    }
    mist(c, s, 496, 414, 90, '#c9e8f5');
  }

  function counterweight(c, s) {
    // The traveller rises as the twin cranks load. It stays between the stops.
    const y = 670 - 36 * s.load + 19 * s.purge + 8 * sin(s.gait) + 2 * s.idle - 4 * s.phase;
    c.save();
    c.translate(518, 668);
    c.transform(1, .07, -.069, 1, 0, 0);
    c.fillStyle = '#1d1b1b';
    c.fillRect(-34, -94, 68, 181);
    for (const dx of [-24, 24]) {
      line(c, dx, -91, dx, 85, 10, '#6d6967');
      line(c, dx - 1, -91, dx - 1, 85, 3, '#aba495');
    }
    c.translate(0, y - 668);
    c.fillStyle = iron;
    c.fillRect(-39, -40, 78, 80);
    for (let n = -36; n < 36; n += 24) {
      c.fillStyle = metal(c, n, 22);
      c.fillRect(-36, n, 72, 22);
      c.fillStyle = '#373332';
      c.fillRect(-36, n + 4, 72, 15);
      c.fillStyle = '#cf9d39';
      c.fillRect(-33, n + 4, 8, 14);
      disc(c, 26, n + 11, 4, 4, iron);
      disc(c, 25, n + 10, 2, 2, '#c6b8a5');
    }
    c.restore();
    const step = sin(s.gait);
    crank(c, 1133, 304, 29, -.62 + 2.1 * s.load - .54 * s.purge + .28 * step, 1084, 225, 49);
    crank(c, 318, 616, 28, .37 - 2.2 * s.load + .55 * s.purge - .3 * step, 361, 791, 113);
    bearing(c, 443, 896, 13, step * 2 + s.load);
    bearing(c, 915, 911, 12, -step * 2 - s.load);
    lamp(c, s, 847, 202, 12);
  }

  function spanbreaker(c, s) {
    // The guide traverses the upper coils. The front rail occludes the flange.
    const spin = s.frame * .031 + s.travel + s.load * 1.15;
    c.save();
    c.beginPath();
    c.rect(343, 13, 184, 93);
    c.clip();
    c.translate(432, 117);
    c.scale(.82, 1);
    const flange = c.createRadialGradient(0, 0, 34, 0, 0, 94);
    flange.addColorStop(0, '#1c1b22');
    flange.addColorStop(.52, '#34343d');
    flange.addColorStop(.91, '#1d1d24');
    flange.addColorStop(.94, '#777779');
    flange.addColorStop(1, '#37373f');
    disc(c, 0, 0, 96, 96, flange);
    c.rotate(spin);
    for (let i = 0; i < 10; i++) {
      c.rotate(turn / 10);
      line(c, 0, -37, 0, -89, 15, '#1c1c24');
      line(c, 0, -37, 0, -89, 11, '#494a57');
      line(c, -5, -42, -5, -87, 2, '#979490');
      disc(c, 0, -80, 4, 4, '#1e1e23');
      disc(c, -1, -81, 2, 2, '#9b8b74');
    }
    disc(c, 0, 0, 42, 42, '#1d1d24');
    disc(c, 0, 0, 39, 39, metal(c, -39, 78));
    disc(c, 0, 0, 32, 32, '#3c3b42');
    c.restore();
    // A bronze marker on the turns of cable travels behind the yellow rail.
    const x = 513 + 46 * (1 + sin(spin * .4));
    c.save();
    c.beginPath();
    c.rect(491, 32, 170, 81);
    c.rect(457, 128, 112, 62);
    c.rect(584, 113, 73, 82);
    c.clip();
    const start = 38 + (x - 513) * .112;
    c.beginPath();
    c.moveTo(x, start);
    c.bezierCurveTo(x + 37, start + 24, x + 47, 150, x + 14, 201);
    c.lineWidth = 12;
    c.strokeStyle = '#6f341d';
    c.stroke();
    c.lineWidth = 8;
    c.strokeStyle = metal(c, start, 168, true);
    c.stroke();
    c.restore();
    vent(c, 253, 197, 31, 51, -.03, clamp(.18 + s.phase * .14 + s.purge * .5 + s.idle * .13));
    for (const [x, y, sign] of [[235, 423, 1], [600, 448, -1], [988, 460, 1]]) {
      const angle = sign * (sin(s.gait) * 2 + s.load * 1.47 + s.idle * .09);
      bearing(c, x, y, 26, angle);
    }
    lamp(c, s, 1363, 339, 15);
    for (const x of [1264, 1453]) {
      if (s.dead) {
        c.fillStyle = '#27282e';
        c.fillRect(x - 7, 330, 14, 30);
      } else glow(c, x, 346, 51, '#fff8dc', s.power * .55);
    }
  }

  const mechanisms = {
    vb_boss_umbra_r1: umbra,
    vb_boss_cinder_pump: cinder,
    vb_boss_counterweight: counterweight,
    vb_boss_spanbreaker: spanbreaker
  };
  function draw(ctx, image, bounds, pose) {
    const { x, y, w, h } = bounds;
    ctx.drawImage(image, x, y, w, h, 0, 0, pose.width, pose.height);
    const render = mechanisms[pose.id];
    if (!render) return;
    ctx.save();
    ctx.scale(pose.width / w, pose.height / h);
    ctx.translate(-x, -y);
    render(ctx, signals(pose));
    ctx.restore();
  }

  root.VeilbreakIndustrial = Object.freeze({ draw });
})(globalThis);
