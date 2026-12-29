/* A change of guard selects its own cell on that very tick. Only the
 * distribution of weight between the shoulders and the planted feet
 * follows through. Nothing here participates in a hit or a block test. */
(function(root){
  'use strict';
  const watches=new WeakMap();
  const raise=[.24,.54,.87,1.08,1.14,1.07,1.03];
  const lower=[.18,.39,.66,.92,1.08,1.12,1.08,1.03];
  const release=[.92,.74,.50,.27,.12,.04];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const mix=(x,y,t)=>x+(y-x)*t;
  function stance(guard,crouch){
    return guard?crouch?'low':'high':crouch?'duck':'';
  }
  function versusKey(s,p){
    if(s.phase!=='fight'||s.finished||!p.onGround||p.life<=0||p.hit||p.attack)return null;
    const k=stance(p.block||p.blockstun,p.crouch);
    return k||(Math.abs(p.vx)<=.5?'':null);
  }
  function coreKey(s,f){
    if(s.phase!=='fight'||s.finale?.transition>0||s.grapple||f.attack||f.hitstun||f.knockdown||
      f.vigilance<=0||f.health<=0||f.y>0&&(!s.boss||f.vy))return null;
    if(f.animKey==='guardLow')return 'low';
    if(f.animKey==='guard')return 'high';
    if(f.animKey==='crouch')return 'duck';
    return f.animKey==='idle'?'':null;
  }
  function live(s,p){
    const v=watches.get(p);
    if(v&&v.owner===s&&v.round===s.round&&v.frame===s.frame)return v;
  }
  // The press reaches its maximum just behind contact. A just guard
  // turns the wrist into the strike and needs less recovery at the hips.
  function press(v){
    if(!v.stun)return 0;
    const n=v.impact,t=n/(n+v.stun);
    if(n===0)return .72;
    if(n===1)return 1;
    return (1-t)*(1-t)*(1+2*t)*Math.cos(2.42*t);
  }
  // Capture the present load, including an unfinished reversal, without
  // chaining past states together when high and low alternate every tick.
  function weight(v){
    const {key,age,from}=v;
    if(!key)return {...from,returning:release[age]};
    const k=(key==='duck'?lower:raise)[age]??1;
    const prior=from?.returning??1;
    const blend=(name,target)=>mix((from?.[name]||0)*prior,target,k);
    return {high:blend('high',+(key==='high')),low:blend('low',+(key==='low')),
      duck:blend('duck',+(key==='duck')),pulse:press(v),perfect:v.perfect};
  }
  function observe(s,p,key,advance,core){
    if(key===null){watches.delete(p);return;}
    let v=watches.get(p);
    if(v&&(v.owner!==s||v.round!==s.round||v.frame!==s.frame-1)){
      if(v===live(s,p))return;
      watches.delete(p);v=null;
    }
    if(!key&&!v)return;
    if(v&&!advance){v.frame=s.frame;return;}
    const stun=p.blockstun||0;
    const fresh=stun>0&&(!v?.stun||stun>=v.stun||core&&p.animFrame===0);
    const changed=v?.key!==key;
    if(changed){
      const from=v?weight(v):null;
      // Guard low and unguarded crouch use the same authored low strip.
      // Carry its phase through a grip change, even if a draw was skipped.
      const clock=key&&v?.key&&key!=='high'&&v.key!=='high'?v.clock+1:0;
      v={owner:s,round:s.round,key,clock,from,age:0,beat:v?.beat??0,impact:v?.impact??0,perfect:v?.perfect};
      watches.set(p,v);
    }else{
      v.age++;v.clock++;if(key)v.beat++;
      if(!key&&v.age>=release.length){watches.delete(p);return;}
      if(v.age>=lower.length)v.from=null;
    }
    v.frame=s.frame;
    v.impact=fresh?0:v.impact+1;
    if(fresh)v.perfect=core&&s.frame-p.guardEdge>=0&&s.frame-p.guardEdge<=3;
    v.stun=stun;
  }
  function versusStep(s,engine){
    for(const p of engine.onField(s))observe(s,p,versusKey(s,p),true,false);
  }
  function coreStep(s,advance=true){
    for(const f of s.fighters)observe(s,f,coreKey(s,f),advance,true);
  }
  function visual(v,face,restFrame){
    const w=weight(v);
    return {...w,key:v.key,age:v.age,beat:v.beat,face:face===-1?-1:1,restFrame};
  }
  function eligible(pose){
    return !pose.ko&&!pose.getup&&!pose.jump&&!pose.attack&&!pose.animationActive&&!pose.hit&&
      !pose.ritual&&!pose.moveSlot&&!pose.versusMove;
  }
  function quiet(pose){
    return pose.reducedMotion||pose.motion===false||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false;
  }
  function versus(s,p,pose,reduced=false){
    if(!eligible(pose))return;
    const key=versusKey(s,p);
    if(key===null)return;
    if(key){
      // A retreating guard still covers the head. During block stun the
      // simulator clears p.block but keeps the defender in this stance.
      pose.guard=key!=='duck';pose.crouch=key!=='high';pose.walk=false;
    }
    if(reduced||quiet(pose)){
      // Pass the player's option to the real guard pose. A bare guard
      // request for a weapon socket must still ignore profile settings.
      if(key)pose.reducedMotion=true;
      return;
    }
    const v=live(s,p);
    if(!v||v.key!==key||!key&&!Number.isFinite(pose.restFrame))return;
    if(key)pose.actionTime=v.clock/60;
    pose.defense=visual(v,p.face,pose.restFrame);
  }
  function core(s,f,pose){
    if(!eligible(pose)||pose.walk)return;
    if(quiet(pose)){
      if(coreKey(s,f))pose.reducedMotion=true;
      return;
    }
    // Core's mechanical fallback uses a visual copy. Read its owning
    // slot only while it shows the very same local exposure and stance.
    const owner=s.fighters?.[f.slot]||f;
    if(owner.id!==f.id||owner.animKey!==f.animKey||owner.animFrame!==f.animFrame)return;
    const v=live(s,owner);
    if(!v||v.key!==coreKey(s,f))return;
    if(v.key){
      pose.cadenceCore=true;
      pose.frame=f.animFrame;
      pose.guard=v.key!=='duck';pose.crouch=v.key!=='high';
    }else pose.restFrame=f.animFrame;
    pose.nativeSpriteMotion={worldX:f.x,velocityX:f.vx,source:'engine-core-owner'};
    pose.defense=visual(v,f.facing,pose.restFrame);
    return true;
  }
  // Hips, wrist and gaze have separate beats. Preserve each actor's
  // pace and range from the existing entrance and recovery sheet.
  const forwardKnee={block:3.12,open:-.26,grip:5.55,release:2.36,sink:2.22,hold:.84};
  const fixedBase={block:2.08,open:.54,grip:4.04,release:1.48,sink:1.58,hold:1.16};
  function score(a,w,kind,rest){
    const {high:h,low:l,duck:d,pulse:b,perfect}=w;
    const t=2*Math.PI*Math.floor(Math.max(0,w.beat-6)/3)/a.period;
    const reach=Math.sin(t),look=Math.sin(2*t+.45),lift=(1-Math.cos(t))*.5;
    const push=b*(perfect ? .59 : 1);
    const metal=kind==='metal'||kind==='walker'||kind==='wheel'||kind==='wings';
    // On the human low strip the open hand trails the centre of mass.
    // Close it while leaning into the leading knee for a low block.
    const low=kind==='roll'?forwardKnee:fixedBase;
    const load={
      tilt:clamp(a.lean*(h*(1.12+.85*reach)+l*(low.block-.65*reach)+d*(low.open+.82*look)-
        push*(metal?3.9:3.34)),-4.65,4.55),
      arm:clamp(a.hand*(-h*(3.28+.86*look)-l*(low.grip-.92*reach)+d*(low.release-.83*reach)-
        b*(perfect?3.85:2.24)),-8.4,4),
      nod:clamp(a.eyes*(h*(.62-.91*look)+l*(1.31+.8*reach)-d*(1.12+.78*look)+
        push*1.82),-3.1,3.8),
      drop:clamp(a.sink*(h*(.52+.87*lift)+l*(low.sink+.92*lift)+d*(low.hold+.75*lift)+
        push*(metal?2.45:1.55)),.04,3.88)
    };
    if(kind==='staff'){
      // The wrist is tied to the cane. Settle toward it in low guard,
      // and back off it when crouching with the free hand extended.
      // Keep roll below the shortest cane's mechanical stop.
      load.tilt=clamp((.72+.25*a.lean)*(h*(.56+.31*reach)+l*(.85-.24*reach)-
        d*(.43+.23*look)-push*1.14),-1.11,1.11);
      load.drop*=.1;
    }
    if(w.returning!==undefined){
      const neutral=rest(a,w.restFrame,kind);
      for(const field of ['tilt','arm','nod','drop'])load[field]=mix(neutral[field],load[field],w.returning);
    }
    return load;
  }
  // Drive the existing chassis and feet from the same hold and impact
  // as the painted body. Travels below are in the native rig's units.
  function bearing(w){
    if(!w)return;
    const gain=w.returning??1;
    const h=w.high*gain,l=w.low*gain,d=w.duck*gain;
    const pulse=w.pulse*(w.perfect ? .63 : 1)*gain;
    const t=Math.max(0,w.beat-6)*Math.PI*2/87;
    const scan=Math.sin(t),level=Math.sin(t*2+.45),sway=(h+l+d)*scan;
    const reach=clamp(.65*h+.89*l+.47*d+.08*sway+.18*pulse,0,1.08);
    return {face:w.face,high:h,low:l,duck:d,pulse,reach,sway,
      grip:.85*h+.59*l+.12*d+.068*sway+.18*pulse,
      sight:2.45*h-2.95*l-.83*d+1.6*sway+2.55*pulse,
      lens:clamp(.32*h+.64*l+.18*d+.07*sway+.06*(h+l+d)*level+.1*pulse,.015,.88)};
  }
  function chassis(id,p){
    const contact=p.hit&&p.impact&&root.CQC_CHOC?.bearing(p.impact);
    if(!(p.hit?contact:p.defense)||p.reducedMotion||p.motion===false||p.defeated||p.machineAim||
       p.flags?.part0Destroyed||p.flags?.part1Destroyed)return p;
    const v=contact||bearing(p.defense),{face,grip,sight,reach,low,high,sway,pulse}=v;
    const c=p.channels;
    if(id.startsWith('khamsin_')){
      // Both hands must keep the red grips. The native solver computes
      // the far wrist after the near hand turns the axe across the chest.
      c.nearAxeRaise=20*grip;
      c.nearAxeElbow=9.5*grip;
      c.axeSwing=face*(14*grip+4*low);
    }else if(id.startsWith('pass19__hammerhead_mgr')){
      const joints={};
      const trim=face*(5.2*grip+1.5*sight-2*pulse);
      if(!p.flags?.hammerheadNearWingDestroyed)joints.near_canard={rotation:trim};
      if(!p.flags?.hammerheadFarWingDestroyed)joints.far_canard={rotation:trim};
      p.support={id,joints};
      if(!p.flags?.hammerheadGunDestroyed)c.hammerheadGunAim=face*sight;
    }else if(id==='cunningham_hover_platform_mpo2006'){
      if(!Number.isFinite(p.nearWeaponAimDegrees))p.nearWeaponAimDegrees=sight+3.5*grip;
      if(!Number.isFinite(p.farWeaponAimDegrees))p.farWeaponAimDegrees=-sight+2.4*grip;
    }else if(id.includes('dwarf_gekko_')&&id!=='dwarf_gekko_mgs4_ps3_2008'){
      c.nearArmSwing=-31*grip-6*low;
      c.farArmSwing=19*grip+3*high;
      c.nearArmBend=-35*grip+4*low;
      c.farArmBend=-33*grip+6*low;
      c.cameraSweep=face*sight;
    }else if(id==='dwarf_gekko_mgs4_ps3_2008'){
      // The third arm is free. The first two palms must remain planted.
      c.arm2Swing+=face*(14*grip+4*low);
      c.arm2Bend-=20*grip+4*pulse;
      c.cameraSweep=face*sight;
    }else if(/^mk[23]_/.test(id)){
      c.cameraSweep=face*sight;
    }
    return {...p,shieldPose:v};
  }
  root.CQC_GARDE=Object.freeze({versusStep,versus,coreStep,core,score,bearing,chassis});
})(globalThis);
