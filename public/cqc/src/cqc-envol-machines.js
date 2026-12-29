/* Free jumps of the native assemblies. The owner supplies vertical speed
 * and the same exposures as the on-foot cast. The world transform remains
 * at the actor. No interpolated position, cached clock or extra landing. */
(function(root){
  'use strict';
  const geometry=new WeakMap();
  const finite=Number.isFinite;
  function take(owner,p,face,reduced=false){
    if(!p?.jump||p.animationActive||p.attack||p.attacking||p.versusMove||p.versusAttack||p.moveSlot||
       p.hit||p.ko||p.defeated||p.guard||p.block||p.blockstun||p.crouch||p.getup||p.ritual||p.motionEvent||
       p.machineAim||finite(p.cueLevel)||finite(p.machineMotion?.codexPhase)||
       p.action&&!/^(jump|idle|walk)$/.test(p.action))return;
    const uid=typeof owner==='string'?owner:owner?.f?.uid||owner?.uid;
    if(uid!=='core__cunningham'&&uid!=='pass19__fenrir_mgr'&&
       !Object.hasOwn(root.CQC_PASS18_MACHINE_DATA?.playable||{},uid))return;
    const still=reduced||p.reducedMotion||p.motion===false||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false;
    // The reduced path deliberately omits airVelocity. It still owns a
    // static jumping pose instead of stepping against a fictitious floor.
    const m=still?null:root.CQC_ENVOL?.sample(uid,p,face);
    if(!still&&!m)return;
    return {...p,action:'jump',walk:false,face,reducedMotion:!!still,machineAir:{uid,face,m}};
  }

  // Record the actual axes of this view, including the offset of the
  // Mk.II's right bracket and the tripod's two load-bearing palms.
  function sockets(def,parts,p){
    if(geometry.has(def))return geometry.get(def);
    const id=def.id,tripod=id==='dwarf_gekko_mgs4_ps3_2008';
    const coat=id.includes('trenchcoat'),right=id.endsWith('_right');
    const view=parts.pose(def,p),legs=[];
    for(const [i,side]of ['near','far'].entries()){
      const upper=tripod?'arm'+i+'_upper':side+'_upper';
      const lower=tripod?'arm'+i+'_forearm':side+'_lower';
      const end=tripod?'arm'+i+'_hand':side==='near'&&id==='gekko_mgs4_right'?'near_foot_other':side+'_foot';
      if(!view.has(upper)||!view.has(lower)||!coat&&!view.has(end))continue;
      const a=view.get(upper).matrix,b=view.get(lower).matrix;
      let tip;
      if(coat){
        // The lower link AND palm share a single cut. Use the same native
        // toe as the grounded solver, without fabricating a wrist hinge.
        const palm=right?(i?[1130,1240]:[512,1242]):(i?[1004,1343]:[450,1335]);
        const part=view.get(lower),x=(palm[0]-part.rect[0]-part.pivot[0])*part.imageScale;
        const y=(palm[1]-part.rect[1]-part.pivot[1])*part.imageScale;
        tip=[b[4]+b[0]*x+b[2]*y,b[5]+b[1]*x+b[3]*y];
      }else tip=view.get(end).matrix.slice(4);
      const u=[b[4]-a[4],b[5]-a[5]],v=[tip[0]-b[4],tip[1]-b[5]];
      // Preserve the actual bend of each asymmetrical side. Resolve a
      // fully extended socket toward the front of its own native camera.
      const area=u[1]*v[0]-u[0]*v[1];
      const bend=Math.abs(area)>1e-4?Math.sign(area):right?-1:1;
      legs.push({upper,lower,end:coat?null:end,u,v,bend,x:u[0]+v[0],y:u[1]+v[1]});
    }
    geometry.set(def,legs);
    return legs;
  }

  // Fractional shortening of the hip-to-ankle chord, forward reach,
  // and toe angle. Both rigid segment lengths are retained by solve().
  const folds={
    completion__gekko_mgs4:[.12,.155,16],
    pass19__gekko_suicide_mgs4:[.16,.135,17],
    pass19__gekko_missile_mgs4:[.105,.12,12],
    pass19__gekko_mgr:[.175,.17,19],
    archive__dwalker:[.125,.16,10],
    archive__walker_gear:[.108,.13,9],
    core__khamsin:[.085,.11,8],
    completion__mk2_mgs4:[.105,.10,7],
    completion__mk3_mgs4:[.13,.13,8],
    completion__dwarf_gekko_mgs4:[.16,.21,14],
    pass19__dwarf_gekko_trenchcoat_mgs4:[.085,.15,0],
    pass19__dwarf_gekko_humanoid_mgr:[.14,.20,15]
  };
  function fold(def,parts,p,air,joints){
    const {uid,face,m}=air,profile=folds[uid],solver=root.CQC_PASS34_LIGHT_ARTICULATION;
    if(!profile||!solver?.solve)return;
    const links=sockets(def,parts,p),[amount,reach,pitch]=profile;
    const tripod=uid==='completion__dwarf_gekko_mgs4',pitching=Math.sin(2*Math.PI*m.u);
    const rotate=(name,angle)=>{
      const base=joints[name];
      joints[name]={...base,rotation:(base?.rotation||0)+angle};
    };
    for(let i=0;i<links.length;i++){
      const leg=links[i],lead=tripod?(i===0)===(face<0):i===0;
      const tuck=lead ? .82*m.fold+.18*m.toe : .79*m.trail+.21*m.fold;
      const contraction=amount*tuck*tuck;
      const span=1-contraction;
      const twist=face*reach*((lead ? .91:-.68)*tuck+.32*m.travel*m.toe-(lead ? .35:.18)*m.land+.17*pitching);
      const a=Math.sin(twist),b=Math.cos(twist);
      const target=tripod?[leg.x*span,leg.y-(lead?31:24)*tuck*tuck*(1+.12*pitching)]:
        [span*(leg.x*b+leg.y*a),span*(leg.y*b-leg.x*a)];
      const {upper,lower}=solver.solve(leg.u,leg.v,target,[0,0],leg.bend);
      rotate(leg.upper,upper);rotate(leg.lower,lower);
      if(leg.end)rotate(leg.end,-upper-lower+face*pitch*((lead ? .55:.88)*tuck-.5*m.land));
    }
  }

  // Pass the raised axe through the existing grip solver before the
  // lower body tucks. The rider keeps both hands on the same shaft.
  function brace(id,raw,{m}){
    if(!m||!id.startsWith('khamsin_'))return;
    const lift=.20*m.trail+.09*m.fold-.045*m.land;
    raw.channels.nearAxeRaise=64*lift;
    raw.channels.nearAxeElbow=26*lift;
    raw.channels.axeSwing=(id.endsWith('_right')?42:-42)*lift;
  }
  function pose(def,parts,base,original){
    const id=def.id,air=original.machineAir,{uid,face,m}=air;
    const result={...base,action:'jump',walk:false,jump:true,frame:original.frame,time:original.time,
      face,machineAir:air};
    // An air pose has no planted leg, even when it borrows its unloaded
    // bearings from the ground rig. Never publish a stale contact report.
    delete result.pass34LightMotion;
    if(!m)return result;
    if(uid.startsWith('npc53__'))return root.CQC_MACHINES_SIGNAUX?.air?.(id,result,m)||result;
    const joints={...base.support?.joints},c=result.channels;
    const scan=Math.sin(2*Math.PI*m.u),rise=face*scan;
    fold(def,parts,base,air,joints);
    if(uid==='archive__virgil_at9'){
      joints.top_cap={y:4*m.fold};joints.red_vents={y:2*m.trail};
      joints.red_optic={y:11.5*scan-2*m.land,rotation:face*7*m.fold};
      c.terminalPulse=-1.25*m.trail;
    }else if(uid==='core__cunningham'){
      c.pass34CunninghamNearAim=8.5*scan-2*m.land;
      c.pass34CunninghamFarAim=-6.5*scan+3*m.trail;
    }else if(uid==='pass19__hammerhead_mgr'){
      // Keep every native rotor exposure. Fall and lift are already in y.
      c.hammerheadHover=0;
      c.hammerheadPitch=3.1*rise-2.2*face*m.travel*m.toe;
      c.pass34HammerheadAim=-c.hammerheadPitch+1.3*rise;
      const trim=-c.hammerheadPitch+face*(4*m.trail-3*m.land);
      joints.near_canard={rotation:trim};joints.far_canard={rotation:trim};
    }else if(uid==='completion__dwarf_gekko_mgs4'){
      joints.arm2_upper={rotation:face*(15*m.trail-5*m.land)};
      joints.arm2_forearm={rotation:-face*21*m.fold};
      joints.arm2_hand={rotation:face*12*m.toe};
    }else if(id.includes('dwarf_gekko_')){
      const swing=face*(id.includes('trenchcoat')?9:15);
      c.nearArmSwing=-swing*m.arm;c.farArmSwing=swing*m.trail;
      c.nearArmBend=swing*(.7*m.toe-.45*m.land);c.farArmBend=-swing*.58*m.fold;
      c.cameraSweep=3*rise;
    }else if(/^mk[23]_/.test(id)){
      c.cameraSweep=face*(5*m.fold-2.2*m.land);
      joints.camera={rotation:-c.cameraSweep+2.6*rise};
      c.pass30MkShoulder=face*9*m.trail;c.pass30MkWrist=-face*11*m.fold;
    }else if(id.includes('gekko')||id.startsWith('dwalker_')||id.startsWith('walker_gear_')){
      c.pass34LightAim=3.7*rise-3*face*m.land;
      c.cameraSweep=0;
      const sight=id.includes('gekko')?'optic':'sensor';
      if(def.parts.some(p=>p.id===sight))joints[sight]={rotation:face*(5*m.toe-4*m.land)};
      if(id.startsWith('pass19__gekko_missile_'))joints.paired_missile_pod={rotation:3.2*rise};
    }
    return {...result,support:{id,joints}};
  }

  // Fenrir owns a private four-legged model. The session still receives
  // the real airborne sample for the next landing. Only the free-jump view
  // uses independent targets for the forepaws and trailing hocks.
  function paws(model,input,air,pads){
    const {m,face}=air,feet={};
    for(const {name,foot} of pads){
      const front=name.startsWith('front'),far=name.endsWith('far');
      const bend=m?(front?m.fold:m.trail):0;
      const lift=(front?27:23)*(far ? .79:1)*bend*(1+(m ? .11*Math.sin(2*Math.PI*m.u):0));
      const reach=m?(front?13*m.toe-24*m.fold:17*m.trail-6*m.land)+5*m.travel*bend:0;
      feet[name]={position:[input.position[0]+foot[0]+face*reach,input.position[1]-lift],contact:false};
    }
    const p=model.sample({...input,stillIdle:true,velocityX:0,feet});
    return {...p,machineAir:true,flags:{},debris:[],reachLimitedFeet:p.feet.filter(f=>f.reachLimited).map(f=>f.name),
      gaitPhase:0,authoritativePosition:input.position.slice()};
  }
  root.CQC_ENVOL_MACHINES=Object.freeze({take,brace,pose,paws});
})(globalThis);
