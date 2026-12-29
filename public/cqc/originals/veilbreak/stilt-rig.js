// VEILBREAK • STILT-04. Each pivot is in the untrimmed PNG's native pixels.
// Draw order follows the two depth planes of the original three-quarter view.
(function (root) {
  'use strict';
  const assets = Object.freeze({
    core:'originals/veilbreak/assets/rigs/stilt/core.png',
    port:'originals/veilbreak/assets/rigs/stilt/port.png',
    starboard:'originals/veilbreak/assets/rigs/stilt/starboard.png',
    ballast:'originals/veilbreak/assets/rigs/stilt/ballast.png',
    spreader:'originals/veilbreak/assets/rigs/stilt/spreader.png',
    leftGrip:'originals/veilbreak/assets/rigs/stilt/leftGrip.png',
    rightGrip:'originals/veilbreak/assets/rigs/stilt/rightGrip.png',
    thigh:'originals/veilbreak/assets/rigs/stilt/thigh.png',
    farThigh:'originals/veilbreak/assets/rigs/stilt/farThigh.png',
    link:'originals/veilbreak/assets/rigs/stilt/link.png',
    shin:'originals/veilbreak/assets/rigs/stilt/shin.png',
    farShin:'originals/veilbreak/assets/rigs/stilt/farShin.png',
    foot:'originals/veilbreak/assets/rigs/stilt/foot.png',
    farFoot:'originals/veilbreak/assets/rigs/stilt/farFoot.png'
  });
  const tau = 2*Math.PI;

  function pin(parent, x, y) {
    const dx = (x-parent.ox)*parent.scale, dy = (y-parent.oy)*parent.scale;
    const c = Math.cos(parent.angle), s = Math.sin(parent.angle);
    return {x:parent.x + dx*c - dy*s, y:parent.y + dx*s + dy*c};
  }
  function part(at, ox, oy, scale, angle) {
    return {x:at.x, y:at.y, ox, oy, scale, angle};
  }
  // Constant bolt-to-bolt length for the lifetime of a link. Its direction is
  // solved from the two joints, never by independently scaling its axes.
  function link(from, to, length, x0, y0, x1, y1) {
    const scale = length / Math.hypot(x1-x0,y1-y0);
    return part(from, x0,y0,scale, Math.atan2(to.y-from.y,to.x-from.x) - Math.atan2(y1-y0,x1-x0));
  }
  function paint(ctx, image, p) {
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.rotate(p.angle);
    ctx.scale(p.scale,p.scale);
    ctx.drawImage(image,-p.ox,-p.oy);
    ctx.restore();
  }

  // A stride covers 22% of standing height. Contacts overlap for 8% of a
  // cycle every half-step. While planted, local travel exactly cancels dx.
  const stance = .58, stride = 220;
  function smooth(t) {
    const x = Math.max(0,Math.min(1,t));
    return x*x*(3-2*x);
  }
  function step(cycles, far, settle) {
    // At the first step both soles start grounded and centred. The leading
    // foot takes a half stride to enter the normal gait. Using signed travel
    // makes reversing direction retrace the same path instead of swapping feet.
    const elapsed = cycles + stance/2 + (far ? .5 : 0);
    const u = elapsed - Math.floor(elapsed);
    const half = (1-stance)/2, first = far && Math.abs(cycles) < half;
    const swing = first ? Math.abs(cycles)/half : Math.max(0, (u-stance)/(1-stance));
    const pass = smooth(swing);
    const x = stride*(first ? Math.sign(cycles)*.5*pass - cycles : stance/2 - u + pass);
    const arc = Math.sin(Math.PI * swing)**2;
    // Finish the airborne step first, then lift the other foot into neutral.
    // The ankle tilt is proportional to clearance, never rolled on the floor.
    const home = smooth(2*settle - (u >= .5 ? 0 : 1));
    const lift = 55*arc*(1-home) + Math.min(30, Math.abs(x)) * 4*home*(1-home);
    const pitch = .1 * arc * Math.sin(tau*swing) * (1-home);
    return {dx:x*(1-home), lift, pitch:first ? pitch*Math.sign(cycles) : pitch};
  }

  // Subtract the middle rocker vector. The upper and lower pins then form
  // an ordinary two-circle intersection. Rotate the rocker at full reach
  // rather than stretching either ram. Branch signs select opposite knees.
  function solve(hip, ankle, upper, rocker, lower, bend, pole) {
    const dx = ankle.x-hip.x, dy = ankle.y-hip.y, d = Math.hypot(dx,dy);
    const cosLimit = (d*d + rocker*rocker - (upper+lower-4)**2) / (2*d*rocker);
    const limit = Math.acos(Math.max(-1, Math.min(1, cosLimit)));
    const angle = Math.min(bend, Math.atan2(dy,dx) + limit);
    const rx = rocker*Math.cos(angle), ry = rocker*Math.sin(angle);
    const vx = dx-rx, vy = dy-ry, span = Math.hypot(vx,vy);
    const t = (span*span + upper*upper - lower*lower) / (2*span);
    const normal = pole*Math.sqrt(Math.max(0, upper*upper - t*t));
    const knee = {x:hip.x + (t*vx - normal*vy)/span, y:hip.y + (t*vy + normal*vx)/span};
    return {knee, hock:{x:knee.x+rx,y:knee.y+ry}};
  }

  function leg(ctx, images, core, far, step, brace) {
    const hip = far ? pin(core,850,1243) : pin(core,252,1235);
    const foot = far ? part({x:386+step.dx,y:1000-step.lift},1030,681,.148,step.pitch)
                     : part({x:-386+step.dx,y:1000-step.lift},971,799,.157,step.pitch);
    const ankle = far ? pin(foot,1026,279) : pin(foot,858,226);
    const upper = far ? 248 : 232, rocker = far ? 146 : 155, lower = far ? 280 : 269;
    const bend = (far ? 2.58 : 3.11) - step.lift*.002 + brace*(far ? .1 : .24);
    const {knee,hock} = solve(hip,ankle,upper,rocker,lower,bend,far ? -1 : 1);
    const thigh = far ? link(hip,knee,upper,150,246,972,871)
                      : link(hip,knee,upper,984,300,128,1250);
    const shin = far ? link(hock,ankle,lower,395,220,1059,896)
                     : link(hock,ankle,lower,792,211,109,1608);
    paint(ctx,far ? images.farFoot : images.foot,foot);
    paint(ctx,far ? images.farShin : images.shin,shin);
    paint(ctx,far ? images.farThigh : images.thigh,thigh);
    paint(ctx,images.link,link(knee,hock,rocker,1774,331,346,430));
    return knee;
  }

  function arm(ctx, images, core, far, rotation, close, slide, sway) {
    const shoulder = far ? pin(core,1044,647) : pin(core,151,614);
    const boom = far ? part(shoulder,112,168,.215,rotation)
                     : part(shoulder,2066,470,.244,rotation);
    paint(ctx,far ? images.starboard : images.port,boom);
    // Each trolley translates on the pitched upper track of its own boom.
    const dx = far ? -slide : slide;
    const base = far ? pin(boom,1650+dx,274+.126*dx) : pin(boom,658+dx,119+.15*dx);
    paint(ctx,images.ballast,part(base,882,734,far ? .105 : .126,rotation+.05));
    // The wrist levels the suspended crosshead independently of the boom.
    const socket = far ? pin(boom,1965,668) : pin(boom,326,601);
    const k = far ? .85 : 1;
    const wrist = part(socket,972,98,.164*k,sway);
    const left = part(pin(wrist,271,572),464,251,.135*k,sway-close);
    const right = part(pin(wrist,1808,563),702,174,.157*k,sway+close);
    paint(ctx,images.rightGrip,right);
    paint(ctx,images.leftGrip,left);
    paint(ctx,images.spreader,wrist);
  }

  function layout(pose) {
    const still = pose.still || pose.dead;
    const dead = pose.dead ? smooth(pose.still ? 1 : pose.collapse ?? 1) : 0;
    const phase = pose.phase || 0, t = still ? 0 : pose.frame || 0;
    const walking = !pose.still && Number.isFinite(pose.walk);
    const angle = walking ? pose.walk*(pose.direction || 1) : 0;
    const settle = walking ? pose.settle || 0 : 0;
    const near = step(angle/tau,false,settle), far = step(angle/tau,true,settle);
    const gait = Math.sin(angle)*(1-settle);
    const hit = still ? 0 : pose.kick ?? Number(!!pose.hit);
    const recovery = pose.recover || 0, strike = pose.strike || 0;
    // Load the counterweight, then begin the descent before the active tick.
    const windup = pose.windup || 0;
    const fall = strike ? .75+.25*smooth(strike*3) : .75*smooth((windup-.7)/.3);
    const prepare = still ? 0 : pose.stroke?.prepare ?? (1-fall)*(strike ? 1 : smooth(windup/.7));
    const drive = still ? 0 : pose.stroke?.drive ?? (recovery ? 1-smooth(recovery) : fall);
    const low = pose.actor?.attack?.def?.level === 'low' ? drive : 0;
    const guard = still ? 0 : (1-drive)*(pose.brace ?? Number(!!pose.guard));
    const brace = guard*.57 + drive + dead;
    const idle = Math.sin(t*(.04+phase*.005));
    const shift = 5*gait - 19*prepare + 47*drive - 14*guard - 10*hit;
    const sink = 3*idle - 10*gait*gait + 21*prepare + 74*drive + 16*low + 42*guard + 15*hit + 148*dead;
    const tilt = .01*gait - .058*prepare + .086*drive - .036*guard - .038*hit + .13*dead;
    const core = part({x:52+shift,y:452+sink},550,1235,.353,tilt);
    const slide = 36*idle + 44*gait - 114*prepare + 136*drive + 87*guard;
    const swing = .011*idle + .034*gait;
    const port = .076 + swing - .18*prepare + .092*drive - .22*guard - .085*hit - .39*dead;
    const starboard = -.009 - swing - .30*prepare + .66*drive + .075*low + .32*guard - .17*hit + .56*dead;
    const pinch = .018*idle + .027*phase + .16*guard + .15*dead;
    return {still,phase,t,idle,near,far,core,brace,starboard,pinch,prepare,drive,slide,gait,port,hit};
  }

  function draw(ctx, images, pose) {
    const {still,phase,t,idle,near,far,core,brace,starboard,pinch,prepare,drive,slide,gait,port,hit}=layout(pose);
    ctx.save();
    ctx.translate(.47*pose.width,0);
    ctx.scale(pose.height/1000,pose.height/1000);
    const frontKnee=leg(ctx,images,core,true,far,brace);
    paint(ctx,images.core,core);
    root.VeilbreakPanels?.surface(ctx,images.core,pose,core);
    arm(ctx,images,core,true,starboard,pinch - .17*prepare + .31*drive,slide, .058 + .10*gait + .13*prepare - .23*drive);
    leg(ctx,images,core,false,near,brace);
    arm(ctx,images,core,false,port,pinch + .11*prepare - .054*drive + .12*hit,slide, .088 - .066*gait - .1*prepare + .055*drive);
    root.VeilbreakPanels?.marker?.(ctx,pose,frontKnee,32);
    const lamp = root.VeilbreakJoints?.lamp;
    if (lamp && !still) {
      const color = ['#ffb244','#ff922f','#ff6c22'][phase] || '#ffb244';
      for (const x of [865,944]) {
        const eye = pin(core,x,719);
        lamp(ctx,eye.x,eye.y,25,color,.13+.06*idle+.34*prepare);
      }
    }
    ctx.restore();
  }

  root.VeilbreakStilt = Object.freeze({assets,layout,draw});
})(globalThis);
