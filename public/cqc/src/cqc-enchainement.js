/* Additional, existing drawings between the registered poses of a move.
 * Decisions are measured per facing. The attack clock is read, never owned,
 * and a seek or a costume change needs no previous frame. */
(function(root){
  'use strict';
  const actions=new Map(),parts=new Map();
  let selected=new WeakMap();
  for(const [name,letters] of Object.entries({idle:'ijkl',walk:'wxyz',guard:'ghab',crouch:'cdef'})){
    for(let i=0;i<letters.length;i++)parts.set(letters[i],{name,index:i});
  }
  function register(slots,clocks,strings,actors){
    const paths=strings.map(code=>{
      const [prep,end]=code.split('-');
      const rest=end.endsWith('i');
      return {prep,end,rest};
    });
    for(const [uid,clockIds,looks]of actors){
      const windows=new Map();
      for(const [index,slot]of slots.entries()){
        const [kind,tag,startup,active,recovery,count,gap,telegraph,opening,exit,neutral]=clocks[clockIds[index]];
        windows.set(slot,{index,kind,tag,startup,active,recovery,count,gap,telegraph,opening,exit,neutral});
      }
      const cells=new Map();
      for(const [sha,x,y,w,h,ix,iy,iw,ih,...ids]of looks){
        cells.set(sha+':'+[x,y,w,h,ix,iy,iw,ih].join(','),ids.map(id=>paths[id]));
      }
      actions.set(uid,{cells,windows});
    }
    selected=new WeakMap();
  }
  function table(entry,actor){
    const walk=entry.actions?.walk?.frames?.[0];
    const idle=entry.actions?.idle?.frames?.[0];
    if(!walk?.rect||!idle?.rect)return;
    const known=selected.get(entry.actions);
    if(known&&known.actor===actor)return known.plans;
    const plans=actor.cells.get(walk.sha256+':'+walk.rect.join(',')+','+idle.rect.join(','));
    selected.set(entry.actions,{actor,plans});
    return plans;
  }
  function select(entry,pose,source,enabled){
    const phase=pose.attackPhase;
    if(!source?.frame||pose.animationActive!==true||pose.cadenceCore||
       (phase!=='startup'&&phase!=='recovery')||pose.ko||pose.hit||pose.jump||
       pose.getup||pose.defeated||pose.ritual||pose.reducedMotion||pose.motion===false||
       !Number.isFinite(pose.phaseProgress)||pose.phaseProgress<0||pose.phaseProgress>=1)return source;
    const actor=actions.get(entry.uid),m=pose.versusMove;
    const timing=actor?.windows.get(pose.moveSlot);
    if(!m||!timing||pose.moveKind!==m.kind||pose.moveTag!==m.tag||
       timing.kind!==m.kind||timing.tag!==m.tag||timing.startup!==m.startup||
       timing.active!==m.active||timing.recovery!==m.recovery||
       timing.count!==(m.count||1)||timing.gap!==(m.interval||0)||
       timing.telegraph!==+!!m.telegraph)return source;
    const span=m[phase],tick=Math.round(pose.phaseProgress*span);
    if(tick<0||tick>=span)return source;
    const prep=phase==='startup';
    // No earlier move can overwrite a real contact or a simulated barrel.
    // The last muzzle flare remains with its firing cell through age 8.
    if(prep?tick>=span-2:tick<3)return source;
    if(m.kind==='projectile'){
      if(prep&&m.telegraph&&tick>=span*.3)return source;
      if(!prep&&tick+m.active<=(timing.count-1)*timing.gap+9)return source;
    }
    const plan=table(entry,actor)?.[timing.index];
    if(!plan)return source;
    // Enter from the opening tick or count back from the end. Boundaries
    // are whole exposures, or divide an existing hold on pairs of ticks.
    const letters=prep?plan.prep:plan.end;
    if(!letters.length)return source;
    const steps=(prep?timing.opening:plan.rest?timing.neutral:timing.exit)[letters.length-1];
    let age=prep?tick:span-1-tick;
    let n=0;
    while(n<steps.length&&age>=steps[n])age-=steps[n++];
    if(n===letters.length)return source;
    const part=parts.get(letters[prep?n:letters.length-1-n]);
    if(!part)return source;
    const frame=entry.actions[part.name]?.frames?.[part.index];
    if(!frame||frame===source.frame||!enabled())return source;
    return {...source,frame,action:part.name,index:part.index,phase,interval:true};
  }
  root.CQC_ENCHAINEMENT=Object.freeze({register,select});
})(globalThis);
