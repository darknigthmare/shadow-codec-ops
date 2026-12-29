/* Command feedback for the nine fixed emitters. Coordinates refer to the
 * original projected nodes and indicator lights, in percent of the art.
 * The display reads the attack clock and never schedules a second event.
 * In the Codex a scrubbed cycle also drives sights and control surfaces. */
(function(root){
  'use strict';
  const projectors={
    patriot_jd_authored_vr:'jd',patriot_gw_authored_vr:'gw',patriot_tj_authored_vr:'tj',
    patriot_tr_authored_vr:'tr',patriot_al_authored_vr:'al'
  };
  // Lens centre, lens radius, colour and travel of the collar into its seat.
  const pods={
    reptile_pod_pw2010:[26.5,19.5,5,'#ff5531',3.4],
    avian_pod_pw2010:[28,62,5.6,'#ff7053',2],
    arthropod_pod_pw2010:[28.5,19,6,'#ff3427',4.5],
    mammal_pod_pw2010:[71,55,14,'#ffad66',0]
  };
  // First path, paths in use, direction and pressure. Draw the contact
  // even when a projectile or a mark lasts exactly one simulation tick.
  const patterns={
    light:[1,1,1,.48],heavy:[0,3,1,.88],low:[2,2,1,.68],throw:[3,2,-1,.80],
    special:[4,3,1,.72],specialDown:[2,4,-1,.62],specialForward:[1,2,1,.94],
    specialBack:[0,4,-1,.76],super:[0,5,1,1],utility:[4,5,-1,.38]
  };
  // Drive joints in order on the original move timeline. The loaded
  // silhouette is reached on the first active tick, even for one-tick moves.
  // During contact the suspension unloads before the wrist or the sight.
  const ease=t=>t*t*(3-2*t);
  function command(p){
    const m=p.versusMove;
    if(!m||!p.animationActive||p.hit||p.ko||p.defeated||p.reducedMotion||p.motionEvent||
       !Object.hasOwn(patterns,p.moveSlot)||!Number.isFinite(p.phaseProgress)||
       !(m.startup>0&&m.active>0&&m.recovery>0)||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false)return;
    const t=Math.max(0,Math.min(1,p.phaseProgress));
    const start=p.attackPhase==='startup',active=p.attackPhase==='active',end=p.attackPhase==='recovery';
    if(!start&&!active&&!end)return;
    const push=t*(1-t),release=m.active/(m.active+3);
    const stroke=(lead,loss)=>start?ease(t+lead*push):
      active?1-loss*release*ease(t):(1-loss*release)*(1-ease(t+(.28-lead)*push));
    const result={load:stroke(.49,.26),arm:stroke(.18,.13),tool:stroke(-.14,.11),tip:stroke(-.46,.22)};
    if(Number.isFinite(m.travel)&&m.travel!==0&&m.active>=4&&!p.jump){
      const face=p.face===-1?-1:1;
      // The Codex has no simulation actor. Ask the same display geometry
      // for native units before camera zoom, as in the actual match.
      let unit=p.machineMotion?.nativeWorldScale;
      if(!(unit>0)){
        const uid=m.id?.split('::')[0];
        unit=root.CQC_PASS18_MACHINES?.motionContext?.({f:{uid},face,x:0,vx:0})?.nativeWorldScale;
      }
      if(unit>0){
        // Pass8 moves the actor on the first active tick. The last active
        // tick returns the supports to neutral before recovery begins.
        const count=active?Math.min(m.active,1+t*m.active):end?m.active:0;
        result.advance=face*m.travel*m.active/unit;
        result.progress=count/m.active;
        result.ticks=m.active;
      }
    }
    return result;
  }

  // A pair takes one complete stride per cycle. During stance, world travel
  // and the local support offset exactly cancel. The opposite endpoint
  // swings over the floor and arrives with zero world velocity.
  function transfer(motion,span,lift,nearFirst=true){
    if(!motion?.advance)return;
    const {ticks,advance,progress}=motion;
    // Round each landing to a simulation tick. Both supports touch down
    // together before the next release, including odd-length attacks.
    const n=Math.max(1,Math.min(Math.floor(ticks/4),Math.ceil(Math.abs(advance)/(2*span))));
    const tick=progress*ticks;
    let first=0,last;
    for(let i=1;i<=n;i++){
      last=Math.round(i*ticks/n);
      if(tick<=last+1e-8)break;
      first=last;
    }
    const mid=Math.round((first+last)/2),second=tick>mid;
    const t=second?(tick-mid)/(last-mid):(tick-first)/(mid-first);
    const sweep=(last-first)*advance/ticks,shift=(first-tick)*advance/ticks;
    const h=lift*Math.sin(Math.PI*t)**2;
    const phase=(+second+t)*.5;
    const lead={phase,stance:second||h<1e-8,shift:shift+(second?1:ease(t))*sweep,lift:second?0:h};
    const trail={phase,stance:!second||h<1e-8,shift:shift+(second?ease(t):0)*sweep,lift:second?h:0};
    return nearFirst?[lead,trail]:[trail,lead];
  }

  // The dossier can seek to any tick. Read one closed cycle from the
  // supplied phase while retaining the joints and flags of the live rig.
  function inspect(id,p,q){
    const a=2*Math.PI*q,side=p.machineMotion.direction===-1?-1:1;
    const c=p.channels,shape=projectors[id],pod=pods[id];
    if(shape||pod){
      const gain=Math.sin(Math.PI*q)**2,pressure=.59+.21*Math.sin(a-.44);
      const signal={first:0,count:shape?5:3,progress:q,load:Math.min(1,7*gain),pressure,shape,pod,face:side};
      if(shape)return {...p,signal,channels:{...c,terminalPulse:-1.4*gain}};
      // Only the three cylindrical caps can telescope into their seats.
      if(!pod[4])return {...p,signal};
      const joints={top_cap:{y:-pod[4]*gain}};
      return {...p,signal,support:{id,joints},channels:{...c,podCapLift:0}};
    }
    if(id==='virgil_at9_survive2018'){
      const lift=3.8*(1-Math.cos(a-.52));
      const joints={top_cap:{y:lift},red_vents:{y:.63*lift},red_optic:{y:14*Math.sin(a),rotation:side*8*Math.cos(a)}};
      return {...p,support:{id,joints},channels:{...c,terminalPulse:-.85*(1+Math.cos(2*a))}};
    }
    if(id.startsWith('pass19__hammerhead_mgr')){
      const pitch=side*(.83+1.85*Math.sin(a)),trim=-pitch+side*2*Math.sin(a-.91);
      const joints={near_canard:{rotation:trim},far_canard:{rotation:trim}};
      return {...p,support:{id,joints},channels:{...c,hammerheadPitch:pitch,
        hammerheadHover:2.1*Math.cos(a-.16),pass34HammerheadAim:-pitch+side*2.7*Math.sin(a-.53)}};
    }
    if(id==='dwarf_gekko_mgs4_ps3_2008'){
      return {...p,channels:{...c,arm2Swing:side*12*Math.sin(a+.33),arm2Bend:4*Math.cos(a-.27)}};
    }
    const scan=side*3*Math.sin(a-.16);
    if(id.startsWith('pass19__dwarf_gekko_')){
      const lean=side*(id.includes('trenchcoat')?9:13)*Math.cos(a-.53);
      return {...p,channels:{...c,cameraSweep:scan,nearArmSwing:lean,farArmSwing:-lean,
        nearArmBend:3.2*Math.cos(a-1),farArmBend:-3.2*Math.cos(a-1)}};
    }
    // A sight can finish its scan without moving a planted foot.
    if(c.cameraSweep!=null)return {...p,channels:{...c,cameraSweep:scan}};
    return p;
  }
  // The dossier loops after 90 frames. Return to the unlit, unloaded
  // drawing at every join. Frame zero also belongs to the static portraits.
  function standbyPhase(p){
    if(p.action!=='idle'||!Number.isFinite(p.frame)||p.frame<0||p.animationActive||p.versusMove||
       p.attack||p.attacking||p.guard||p.crouch||p.jump||p.walk||p.hit||p.ko||p.defeated||
       p.motionEvent||p.motionState||p.motionPhase||p.machineAim||p.support||p.flags?.part0Destroyed||p.flags?.part1Destroyed||
       p.channels?.collapse>0||Number.isFinite(p.cueLevel)||Number.isFinite(p.machineMotion?.codexPhase))return;
    if(p.reducedMotion||p.motion===false||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false)return 0;
    const beat=p.frame%90/90,pass=Math.floor(p.frame/90)%3;
    // Successive scans accelerate, then linger on the return. The velocity
    // and position at each join stay the same as in the dossier loop.
    return beat+(pass===0?0:pass===1?.075:-.075)*Math.sin(Math.PI*beat)**2;
  }

  function standby(id,p,phase,shape=projectors[id],pod=pods[id]){
    const angle=tau*phase,weight=Math.sin(Math.PI*phase);
    // A projector is a single printed circuit. Keep its silhouette opaque.
    // The light follows the existing connections, one branch per cycle.
    const c=p.channels;
    if(!phase)return !pod&&c?.terminalPulse?{...p,channels:{...c,terminalPulse:0}}:p;
    const gain=weight*weight,sweep=Math.sin(angle);
    if(!pod&&!shape){
      // Virgil's central sight runs independently of the vent collar.
      const lift=gain*(3.5-.7*sweep);
      const joints={top_cap:{y:lift},red_vents:{y:lift*(.56+.12*sweep)},
        red_optic:{y:7.8*sweep-6.4*gain,rotation:7*sweep+3*Math.sin(2*angle)}};
      return {...p,support:{id,joints},channels:{...c,terminalPulse:-gain*(1.55-.35*sweep)}};
    }
    const signal={shape,pod,load:weight,standby:phase,branch:Math.floor(p.frame/90)};
    if(shape)return {...p,signal,channels:{...c,terminalPulse:0}};
    if(!pod[4])return {...p,signal};
    // The top ring can only travel inwards. It stays behind the stationary
    // case and returns to its seat without pulling apart a row of lamps.
    const depth=pod[4]*gain*(.35+.07*sweep);
    signal.collar=depth/2.45;
    return {...p,signal,support:{id,joints:{top_cap:{y:-depth}}}};
  }
  // The lens and the engraved paths travel with the emitter. Pull the
  // cylindrical collars inward under load, then let them settle before
  // contact. The spherical shell remains a single closed surface.
  function air(id,p,m){
    const shape=projectors[id],pod=pods[id];
    if(!shape&&!pod)return p;
    const signal={shape,pod,load:Math.sin(Math.PI*m.u),standby:m.u,branch:m.travel<0?2:1};
    if(!pod?.[4])return {...p,signal};
    const depth=pod[4]*(.48*m.fold+.28*m.land);
    signal.collar=depth/2.45;
    return {...p,signal,support:{id,joints:{top_cap:{y:-depth}}}};
  }
  function prepare(id,p){
    if(p.shieldPose&&(projectors[id]||pods[id]||id==='virgil_at9_survive2018')){
      const {lens,high,low}=p.shieldPose;
      const frame=high>low?0:low>.1?90:180;
      // Use distinct circuit paths for the upper and lower shields.
      return {...standby(id,{...p,frame},lens),frame:p.frame};
    }
    const q=p.machineMotion?.codexPhase;
    if(Number.isFinite(q)&&!p.reducedMotion&&q>=0&&q<1)return inspect(id,p,q);
    if(p.action==='idle'&&(projectors[id]||pods[id]||id==='virgil_at9_survive2018')){
      const phase=standbyPhase(p);
      if(phase!==undefined)return standby(id,p,phase,projectors[id],pods[id]);
    }
    if(!p.animationActive||!p.versusMove||!p.attackPhase||!Object.hasOwn(patterns,p.moveSlot)||
      p.hit||p.ko||p.defeated||p.flags?.part0Destroyed||p.channels?.collapse>0)return p;
    const shape=projectors[id],pod=pods[id];
    if(!shape&&!pod)return p;
    const [first,count,direction,pressure]=patterns[p.moveSlot];
    const t=Math.max(0,Math.min(1,p.phaseProgress||0)),ramp=t*t*(3-2*t);
    const start=p.attackPhase==='startup',end=p.attackPhase==='recovery';
    const load=start?ramp:end?1-ramp:1;
    const phase=start?.62*ramp:end?.76+.24*ramp:.62+.14*ramp;
    const progress=direction===1?phase:1-phase;
    const signal={first,count,pressure,load,progress,shape,pod,face:p.face};
    if(shape||!pod[4])return {...p,signal};
    // The top ring can retract into the cylinder. Never lift it into open
    // air or shear the continuous shell of the fourth, spherical pod.
    const joints={top_cap:{y:-pod[4]*pressure*load}};
    return {...p,signal,support:{id,joints},channels:{...p.channels,podCapLift:0}};
  }
  const nodes={
    jd:[[50,12],[89,42],[75,85],[26,85],[11,42]],
    tj:[[50,13],[89,31],[89,69],[50,86],[11,69],[11,31]],
    al:[[50,9],[85,23],[90,45],[10,45],[15,23]]
  };
  const tau=Math.PI*2;
  // Local coordinates on the original emblems. Dim tracking reflections
  // stay inside the instrument, separate from the firing arcs below.
  const avianLEDs=[[[67.3,12.5],[66.5,19.5],[65.4,26.6]],[[64.6,50],[63.2,54.8],[62.6,59.2]]];
  function pilotLights(c,id,s,color){
    const {shape,pod,standby:q,branch}=s,a=tau*q;
    function spot(x,y,r){
      const light=c.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,'#ffffe8');light.addColorStop(.21,color);
      light.addColorStop(1,color+'00');
      c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
    }
    if(pod){
      const [x,y,r]=pod;
      if(id==='mammal_pod_pw2010'){
        // Reflections of the internal scan on the curved, one-piece lens.
        spot(x+r*.51*Math.sin(a),y-r*.36*Math.cos(a),r*.45);
        spot(x-r*.39*Math.sin(a),y+r*.28*Math.cos(a),r*.21);
      }else if(id==='avian_pod_pw2010'){
        spot(x+.9*Math.cos(a),y-.85*Math.sin(a),r*.75);
        const row=avianLEDs[branch%2];
        for(let i=0;i<3;i++){
          const level=1-Math.abs(2.6*q-.3-i);
          if(level>0)spot(row[i][0],row[i][1]+(!i&&row===avianLEDs[0]?s.collar:0),2.7*level);
        }
      }else if(id==='arthropod_pod_pw2010'){
        spot(x,y+.9*Math.sin(a),r*(.58+.18*Math.cos(a)));
        const shift=4.8*Math.sin(a);
        spot(60+shift,8.5+s.collar,3.2);spot(60-shift,75.4,3.4);
      }else{
        spot(x+.66*Math.sin(a),y,r*(.83-.17*Math.cos(a)));
        const band=3.1*Math.sin(a);
        spot(52+band,8.2+s.collar,4.1);spot(52-band,74.9,3.8);
      }
      return;
    }
    function link(x,y,u,v,t){
      const dx=u-x,dy=v-y,k=Math.max(0,t-.16);
      c.beginPath();c.moveTo(x+k*dx,y+k*dy);c.lineTo(x+t*dx,y+t*dy);
      c.strokeStyle='#e7ffd396';c.lineWidth=.85;c.stroke();
      spot(x+t*dx,y+t*dy,4.25);
    }
    if(shape==='gw'){
      // Opposite edges of a single layer, from the front to the back.
      const y=26+11.45*(branch%5);
      link(8,y,50,y+15.4,q);link(92,y,50,y-15.4,q);
    }else if(shape==='tr'){
      spot(50+36.5*Math.cos(a),50.7+33.8*Math.sin(a),4.8);
      spot(50-26*Math.cos(a),50.7+23.8*Math.sin(a),3.7);
    }else if(shape==='al'){
      const b=nodes.al[branch%5],fork=b[1]<30?48.6:64.3;
      if(q<.35)link(50,87,50,fork,q/.35);
      else link(50,fork,b[0],b[1],(q-.35)/.65);
    }else if(shape==='tj'){
      const k=branch%6,points=nodes.tj;
      link(...points[k],...points[(k+2)%6],q);
      link(...points[(k+3)%6],...points[(k+5)%6],q);
    }else{
      const k=branch%5,points=nodes.jd;
      link(50,55.6,...points[k],.49+.51*q);
      link(50,55.6,...points[(k+2)%5],1-.51*q);
    }
  }
  function paint(c,def,state,parts){
    const s=state.signal,id=def.id;
    if(!s?.load)return;
    const p=parts.pose(def,state).get(s.pod?'casing':'network_projection');
    if(!p?.visible||p.opacity<=0)return;
    const color=s.pod?s.pod[3]:'#b7ff99';
    c.save();
    try{
      c.transform(...p.matrix);
      if(s.pod)c.translate(0,def.parts.find(part=>part.id==='casing').offset[1]-122.5);
      c.scale(p.rect[2]*p.imageScale/100,s.pod?2.45:p.rect[3]*p.imageScale/100);
      c.translate(-50,-50);
      c.globalAlpha*=p.opacity*s.load;
      c.lineCap='round';c.lineJoin='round';
      if(s.standby){pilotLights(c,id,s,color);return;}
      function arc(x,y,r,width=1,angle=0,length=tau){
        c.beginPath();c.arc(x,y,r,angle,angle+length);c.lineWidth=width;c.stroke();
      }
      function dot(x,y,r){
        const glow=c.createRadialGradient(x,y,0,x,y,r);
        glow.addColorStop(0,'#fffae9');glow.addColorStop(.24,color);
        glow.addColorStop(1,color+'00');
        c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
      }
      function route(a,b,t){
        const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
        c.beginPath();c.moveTo(...a);c.lineTo(x,y);c.lineWidth=.85;c.stroke();
        dot(x,y,2.4+s.pressure*2.7);
      }
      c.strokeStyle=color;
      const {load,pressure,shape,progress,first,count}=s;
      if(s.pod){
        const [u,v,r]=s.pod;
        dot(u,v,r*(1.15+.68*pressure));
        for(let i=0;i<count;i++){
          const angle=(first+i)*tau/5+progress*.9;
          arc(u,v,r*(.75+.29*progress),.7+pressure*.54,angle,tau*.135);
        }
        if(id==='reptile_pod_pw2010'){
          for(const y of [8,74])for(let i=-1;i<=1;i++)route([50,y+2*i],[50+13*pressure,y+2*i],progress);
        }else if(id==='avian_pod_pw2010'){
          for(let i=0;i<5;i++)dot(66-i,12+i*7,1.3+2*(1-Math.abs(i-progress*4)/4));
        }else if(id==='arthropod_pod_pw2010'){
          for(const y of [8,76])for(const x of [28,60,82])dot(x,y,2+pressure*4*load);
        }else{
          for(let i=0;i<5;i++)route([6+10*i,56+i],[6+10*i,56+i-6*pressure],Math.abs(Math.sin(progress*3+i)));
        }
        return;
      }
      for(let i=0;i<count;i++){
        const k=(i+first)%5;
        if(shape==='gw'){
          const y=26+k*12,w=39-6*progress;
          const path=[[50,y-10],[50+w,y],[50,y+10],[50-w,y],[50,y-10]];
          const side=Math.floor(progress*3.999);
          route(path[side],path[side+1],progress*4-side);
        }else if(shape==='tr'){
          arc(50,50,21+15*progress,1+pressure*1.6,k*tau/5+.45*progress,tau*.12);
        }else{
          const points=nodes[shape],j=s.face===-1?(points.length-k)%points.length:k;
          const b=points[j];
          if(shape==='al'){
            const joint=[50,b[1]+18];
            route([50,83],joint,Math.min(1,progress*2));route(joint,b,Math.max(0,progress*2-1));
          }else if(shape==='tj'){
            route(points[(j+2)%points.length],b,progress);
          }else route([50,54],b,progress);
          arc(b[0],b[1],3+load*pressure*4,.85);
        }
      }
      if(shape!=='al')arc(50,shape==='jd'?54:50,5+pressure*load*13,.72+pressure);
    }finally{c.restore();}
  }
  root.CQC_MACHINES_SIGNAUX=Object.freeze({prepare,paint,command,transfer,standby,standbyPhase,air});
})(globalThis);
