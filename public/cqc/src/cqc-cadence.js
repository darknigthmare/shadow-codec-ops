/* Guided by the actor's entry and exit, between the registered drawings.
 * Exposure lengths are simulation ticks. No elapsed wall time, previous
 * frame, damage event or additional input affects a pose. */
(function(root){
  'use strict';
  const clips=new Map(),cells=new WeakMap(),actors=new Map();
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const radians=Math.PI/180;
  const strike={light:1,heavy:1.55,throw:1.22,low:1.18,super:1.47,utility:.76};
  // Wind-up, elbow travel, counter-rotation at the collar and compression.
  // CQC_GESTES stores the same actor motifs as the match entrances.
  const approach={
    etincelle:[1.08,1.30,.72,.92],oeil:[.66,.6,1.3,.82],ondelette:[.94,.98,.91,1.12],
    trace:[1.22,1.12,1,1.18],faille:[.91,1.45,.62,1.1],reflet:[.82,1.07,1.24,.8],
    reseau:[.88,.97,1.2,.88],echo:[1.12,1.06,.53,1.13],cristal:[.72,.61,.8,1.31],
    coeur:[1.16,.94,.46,.88],aile:[1.18,1.4,.84,.83],neige:[.83,.64,1.08,1.38],
    cadran:[.84,.77,.96,1.15],cible:[.72,.67,1.23,.69],griffe:[1.24,1.12,1.19,1.28],
    sable:[1.13,.77,.74,1.34],plume:[1.04,1.27,1.04,.64],brume:[1.04,.91,.72,1.14],
    carte:[.83,1.21,1,.91],onde:[.89,1.12,.46,.73],spirale:[1.29,1.18,.79,1.16],
    note:[.8,1.22,.71,.83],fleur:[.97,.92,1.22,.92],eclair:[1.25,1.14,1.11,1.23]
  };
  function actor(uid){
    let a=actors.get(uid);
    if(a)return a;
    const cue=root.CQC_GESTES?.[uid];
    const parts=cue?.[3]?.split(' ')||[];
    // A low opening loads the legs. A guard leads with the arm. A long
    // opening holds the weight longer before the transfer, even on a feint.
    const lead=parts[2]||'',tail=parts[1]||'';
    const [lean,hand,eyes,sink]=approach[cue?.[1]]||[1,1,1,1];
    const wait=(lead.match(/[A-Z]/g)||[]).length;
    a={lean:lean*(/^w/i.test(lead)?1.07:1),hand:hand*(/^g/i.test(lead)?1.15:1),
      period:clamp(23+2*lead.length+wait+Math.round(4*sink-2*hand),26,50),
      look:parts[0]?.length*3+tail.length||0,
      eyes,sink:sink*(/^c/i.test(lead)?1.2:1),hold:clamp(.5+.045*wait+.018*lead.length,.51,.77),
      finish:/c/i.test(tail)?1.14:/w/i.test(tail) ? .87 : 1};
    Object.freeze(a);
    if(cue)actors.set(uid,a);
    return a;
  }
  // Timed from the owning simulation. The Core supplies its own animation
  // counter so that the stance is held during a hit stop or a pause.
  function resting(pose){
    return Number.isFinite(pose.restFrame)&&pose.restFrame>=0&&!!pose.nativeSpriteMotion&&
      !pose.ritual&&!pose.ko&&!pose.getup&&!pose.hit&&!pose.attack&&!pose.animationActive&&
      !pose.guard&&!pose.crouch&&!pose.jump&&!pose.walk&&!pose.moveSlot;
  }
  function rest(a,frame,kind){
    // One exposure every four simulation ticks. Count the actor's opening
    // beats for the breath. A short two-beat look crosses the longer cycle.
    const n=Math.floor(frame/4),tau=2*Math.PI;
    const t=tau*(n%a.period)/a.period;
    const u=((n+a.look)%(a.period*2))/a.period;
    const lift=.5-.5*Math.cos(t);
    const look=u>.86&&u<1.38 ? .5-.5*Math.cos(tau*(u-.86)/.52) : 0;
    if(kind==='metal'||kind==='walker'||kind==='wings'){
      // Reorient, lock, then let the actuator settle on its stops.
      const bend=Math.sin(t)*.55+.45*Math.sin(2*t-.2);
      return {tilt:a.lean*(2.2*bend-2.6*look),arm:0,nod:0,drop:1.55*lift+.55*look};
    }
    if(kind==='fauna'||kind==='talon'){
      const sniff=Math.sin(3*t)*lift;
      return {tilt:a.lean*(1.9*Math.sin(t)+sniff),arm:0,nod:-1.6*sniff,drop:2.1*lift+.7*look};
    }
    // A trained guard lets the head lead the collar. Operators who enter
    // low load their knees a little more before rising to scan the field.
    const lean=a.lean*(1.22*Math.sin(t-.16)+.41*Math.sin(2*t)+.59*look);
    const grip=a.hand*(1.28*Math.sin(t-.71)-1.12*look);
    const gaze=a.eyes*(-.94*Math.sin(t+.38)-1.55*look);
    return {tilt:lean,arm:grip,nod:gaze,drop:a.sink*(.16+1.24*lift+.24*look)};
  }

  // An exposure starts exactly on a phase boundary. A three-tick jab
  // holds its contact, then follows through. A sweep can take more poses.
  function timing(pose){
    const m=pose.versusMove,phase=pose.attackPhase;
    if(!m||!pose.animationActive||!pose.moveSlot||!['startup','active','recovery'].includes(phase))return null;
    const span=m[phase];
    if(!Number.isInteger(span)||span<1||!Number.isFinite(pose.phaseProgress))return null;
    const t=clamp(Math.round(span*pose.phaseProgress),0,span-1);
    // A long load or field dressing can exceed nine six-tick holds.
    // Do not alter Core command boundaries or the independent sight lock.
    const winds=phase==='startup'&&span>54&&!pose.cadenceCore?
      Math.ceil(span/6):9;
    const count=phase==='active'?Math.min(6,Math.ceil(span/2)):
      phase==='startup'?Math.min(winds,Math.ceil(span/(span<=10?2.45:3.75))):
        Math.min(10,Math.ceil(span/(span<=13?3.5:4.7)));
    const i=Math.floor(t*count/span);
    return {t,count,i,u:count>1?i/(count-1):phase==='startup' ? .66 : 0};
  }
  // The simulation creates delayed rounds at the first contact. The
  // muzzle must stay on the authored cell both when the delay reaches
  // zero and when the round leaves it one tick later. The two intervening
  // poses come from the kick of the weapon, never from a second clock.
  function salvo(uid,pose){
    const m=pose.versusMove;
    if(!pose.animationActive||pose.cadenceCore||pose.attackPhase!=='recovery'||
       pose.hit||pose.ko||pose.getup||pose.reducedMotion||pose.motion===false||
       m?.kind!=='projectile'||!Number.isInteger(m.count)||m.count<2||
       !Number.isInteger(m.interval)||m.interval<1||!Number.isFinite(pose.phaseProgress)||
       root.CQC_PASS35_PW_BOX_ARTICULATION?.tankUIDs?.includes(uid))return null;
    const age=m.active+Math.round(pose.phaseProgress*m.recovery);
    const last=(m.count-1)*m.interval;
    if(age<1||age>last)return null;
    const t=age%m.interval;
    return {t,lock:t===0||t===m.interval-1};
  }
  function sustain(entry,pose,selected,select){
    if(selected?.presentation?.endsWith('-delayed-burst-source-frame')||
       !salvo(entry.uid,pose)||entry.costumeParts||entry.pixelArt)return selected;
    const at=pose.versusMove.startup/60;
    const fire=select(entry,{...pose,attackPhase:'active',attack:true,phaseProgress:0,
      attackTime:at,actionTime:at});
    const model=fire?.frame&&lookup(fire.frame);
    return model&&!model.restOnly?fire:selected;
  }
  function score(uid,pose,selected,kind){
    if(pose.ko||pose.getup||pose.reducedMotion||pose.motion===false)return null;
    const a=actor(uid);
    if(pose.hit&&pose.impact&&root.CQC_CHOC)return root.CQC_CHOC.score(a,pose.impact,kind,pose.nativeSpriteMotion?.source);
    if(pose.defense&&root.CQC_GARDE)return root.CQC_GARDE.score(a,pose.defense,kind,rest);
    if(resting(pose)){
      const hold=rest(a,pose.restFrame,kind);
      if(pose.landing!==undefined&&pose.nativeSpriteMotion.source==='engine-versus-owner'&&root.CQC_RETOMBEES)
        return root.CQC_RETOMBEES.settle(a,pose.landing,kind,hold);
      return hold;
    }
    let angle=0,arm=0,neck=0,sink=0;
    if(pose.hit){
      if(!Number.isFinite(pose.hitTime)||pose.hitTime<0)return null;
      const t=Math.floor((pose.hitTime*60+.001)/2);
      if(!t||t>8)return null;
      angle=[0,-3.3,-4.8,-2.9,-1.3,.8,1.25,.84,.35][t];
      arm=angle*1.72;neck=angle*.71;sink=Math.abs(angle)*.48;
    }else if(!pose.animationActive){
      if(pose.attack||pose.walk||pose.jump||(!pose.guard&&!pose.crouch)||
         !pose.nativeSpriteMotion||!Number.isFinite(pose.frame))return null;
      const t=2*Math.PI*Math.floor(pose.frame/4)/(pose.guard?22:27);
      angle=.78*Math.sin(t);arm=1.48*Math.sin(t-.77);neck=-angle*.76;
      sink=.64+.64*Math.cos(t);
    }else{
      const k=timing(pose);
      if(!k)return null;
      const {versusMove:m,attackPhase:phase,moveSlot:slot}=pose;
      const {u,i}=k;
      const gun=m.kind==='projectile';
      // In Core an entire salvo belongs to the active phase. The
      // controller supplies a zero on the two reserved muzzle ticks.
      if(gun&&pose.cadenceCore&&phase==='active'&&Number.isFinite(pose.cadencePulse)){
        const kick=clamp(pose.cadencePulse,0,1)*(m.tag==='ohBuckshot'?1.2:m.tag==='tranq' ? .61 : .84);
        if(!kick||!k.t)return null;
        return {tilt:-2.8*a.lean*kick,arm:-4.8*a.hand*kick,nod:1.55*a.eyes*kick,drop:1.3*a.sink*kick};
      }
      const burst=gun&&salvo(uid,pose);
      if(burst){
        if(burst.lock)return null;
        const power=m.tag==='explosive'||m.tag==='rocket'?1.26:m.tag==='ballistic' ? .86 : .66;
        const tick=Math.min(burst.t,m.interval-2);
        const j=Math.floor((tick-1)/2);
        const v=power*([1,-.28,.19,-.12,.08,-.05][j]??.035);
        return {tilt:-2.8*a.lean*v,arm:-4.8*a.hand*v,nod:1.55*a.eyes*v,drop:1.3*a.sink*Math.abs(v)};
      }
      // Never offset the live muzzle, a reserved source or the first
      // exposure of contact. The final sight picture stays locked.
      if((gun&&(phase==='active'||(phase==='startup'&&m.telegraph&&pose.phaseProgress>.6)))||
         selected?.presentation?.endsWith('-delayed-burst-source-frame')||
         (phase==='active'&&i===0))return null;
      const force=strike[slot]||1;
      const low=m.lowProfile||slot==='low';
      const blade=['blade','knife','spear','machete','shuriken','boomerang','zandatsu'].includes(m.tag);
      const grapple=slot==='throw'||m.tag==='grapple';
      const service=['reload','heal','mark','recover','observe','detonate','trap','stationaryMine','recallTrap'].includes(m.kind);
      const travel=m.kind==='mobility',reverse=travel&&slot==='specialBack';
      const guard=m.kind==='parry',aim=gun&&!blade;
      const depth=(low?1.32:travel||grapple?1.14:aim ? .57 : service ? .63 : 1);
      const drive=(reverse?-1:1)*(aim ? .55 : guard ? .74 : blade ? 1.12 : service ? .69 : 1);
      if(phase==='startup'){
        // Draw in first. Keep loading until the last exposure, then lead
        // with the hips. Scans and first aid bow toward the equipment.
        const load=Math.min(1,(.11+.89*u)/a.hold);
        const fire=clamp((u-a.hold)/(1-a.hold),0,1);
        const wind=load*(1-.52*fire);
        angle=service?3.85*load-1.6*fire:guard?3.3*wind:low ? .9*load+3.1*fire:
          (travel?1.75:grapple?-1.5:-3.85)*wind+fire*(aim?1.85:3.94);
        arm=(service?-6.5:guard?-5.8:blade?-9.2:grapple?6.6:aim?4.6:5.7)*wind;
        arm+=fire*(grapple?-7:blade?4.4:-3.7);
        neck=-angle*.61+(service?3.5:guard?-1.25:-.9)*load;
        sink=depth*(.18+2.28*load-1.46*fire);
      }else if(phase==='active'){
        angle=(travel?4.78:guard?1.45:service?1.23:grapple?4.2:2.65)*u;
        arm=(blade?10:guard?-4:grapple?-6.6:3.4)*u;
        neck=(service?1:-1.6)*u;sink=depth*(.45+1.6*u);
      }else{
        // Delayed salvos leave only the actual tail for recovery.
        const last=gun&&!pose.cadenceCore&&m.count>1&&m.interval>0?(m.count-1)*m.interval:0;
        const tail=m.recovery+m.active-last-1;
        const step=last>0&&tail>0?clamp((k.t+m.active-last-1)/Math.max(1,tail-1),0,1):u;
        const pace=Math.max(2,Math.min(10,Math.ceil(tail/3.5)));
        const exit=last?Math.round(step*(pace-1))/(pace-1):u;
        const rest=exit*exit*(3-2*exit);
        const catchUp=4*exit*(1-exit),turn=Math.sin(2*Math.PI*exit);
        angle=(gun?-3.8:service?3.6:guard?2.4:grapple?4.95:3.72)*(1-rest)
          +catchUp*(gun?1.77:-2.13)+turn*.96;
        arm=(gun?-6.27:blade?7.53:service?4.5:grapple?-6:4.3)*(1-rest)-turn*2.4;
        neck=-angle*.64+turn*.89;
        sink=depth*a.finish*(1.71*(1-rest)+1.55*catchUp);
      }
      angle*=force*drive;
      arm*=force;sink*=force;
    }
    return {tilt:clamp(angle*a.lean,-7,7),arm:clamp(arm*a.hand,-12,12),
      nod:clamp(neck*a.eyes,-5,5),drop:clamp(sink*a.sink,0,4.5)};
  }
  // Units are 1/200 of the selected cell. The prepared profile faces
  // forward. Return to the source orientation only at sampling time.
  // A transfer can reuse a jumping cell with different limits at the
  // same hinge. Keep both definitions and both warm models independent.
  const intervals=new Map(),intervalCells=new WeakMap();
  function register(sheet,restOnly=false,intervalOnly=false){
    const registry=intervalOnly?intervals:clips;
    for(const [sha,sign,kind,...rows] of sheet){
      let entries=registry.get(sha);
      if(!entries){entries=new Map();registry.set(sha,entries);}
      for(const row of rows){
        const [left,top,w,h,body,neck,arm]=row;
        const key=[left,top,w,h].join(',');
        if(!restOnly||!entries.has(key))entries.set(key,{sign,kind,body,neck,arm,restOnly,intervalOnly});
      }
    }
  }
  function lookup(frame,interval=false){
    if(interval){
      const extra=resolve(frame,intervals,intervalCells);
      if(extra)return extra;
    }
    return resolve(frame,clips,cells);
  }
  function resolve(frame,registry,cache){
    const cached=cache.get(frame);
    if(cached)return cached;
    const def=registry.get(frame.sha256)?.get(frame.rect.join(','));
    if(!def)return null;
    let mask=null;
    const width=frame.rect[2]*200/frame.rect[3];
    if(frame.clipPolygon&&root.Path2D){
      mask=new root.Path2D();
      const [[x0,y0]]=frame.clipPolygon;
      mask.moveTo(100+(x0-.5)*width,200*y0);
      for(let i=1;i<frame.clipPolygon.length;i++){
        const [x,y]=frame.clipPolygon[i];
        mask.lineTo(100+(x-.5)*width,200*y);
      }
      mask.closePath();
    }
    const model={...def,width,mask};
    cache.set(frame,model);
    return model;
  }
  // A coordinate on the rigid, two-handed weapon in the drawn cell.
  // Read only the current canvas transform. No change to a projectile,
  // actor, replay or shared frame when the barrel rises after a shot.
  function barrel(c,frame,motion,face,left,top,width,height){
    if(!motion||!c.getTransform||!frame.muzzle)return;
    const [sx,sy,sw,sh]=frame.rect,[tipX,tipY,angle]=frame.muzzle;
    const x=left+(tipX-sx)*width/sw,y=top+(tipY-sy)*height/sh;
    // A mirrored right-facing cell already carries the horizontal flip
    // in the canvas transform. Painted left-facing cells use world signs.
    const dx=(frame.muzzleLocal?1:face)*Math.cos(angle),dy=Math.sin(angle),m=c.getTransform();
    if(frame.muzzleLocal)motion.drawnRelease=true;
    motion.barrel={x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f,
      angle:Math.atan2(m.b*dx+m.d*dy,face*(m.a*dx+m.c*dy))};
  }
  // Only release a stop when several consecutive exposures would all
  // have the same angle AND compression. Keep the strongest drawing on
  // its old stop, and the weaker drawings in their original order.
  function spread(raw,cap,scale,link,uid,pose){
    const fixed=clamp(raw,-cap,cap),knee=.5*cap;
    if(pose?.hit&&pose.impact&&root.CQC_CHOC?.pitchLimit){
      const source=pose.nativeSpriteMotion?.source;
      if(source==='codex'||source==='engine-versus-owner'){
        const peak=root.CQC_CHOC.pitchLimit(actor(uid),pose.impact,link);
        return root.CQC_CHOC.cushion(raw,scale*peak,cap);
      }
    }
    if(Math.abs(raw)<=knee||!uid||!pose?.animationActive||pose.hit||pose.ko||
       pose.getup||pose.reducedMotion||pose.motion===false)return fixed;
    const {attackPhase:phase,versusMove:m}=pose,span=m?.[phase];
    if(!(span>=7)||phase==='active'&&(link!=='air'||m.kind!=='mobility')||
       phase==='startup'&&m.kind==='projectile'&&m.telegraph)return fixed;
    const k=timing(pose);
    if(!k)return fixed;
    const last=phase==='recovery'&&m.kind==='projectile'&&!pose.cadenceCore&&
      m.count>1&&m.interval>0?(m.count-1)*m.interval:0;
    const first=last?Math.max(0,last+1-m.active):0;
    if(k.t<first)return fixed;
    const tail=span-first;
    const count=last?Math.max(2,Math.min(10,Math.ceil(tail/3.5))):k.count;
    const direction=Math.sign(raw);
    const probe={animationActive:true,attackPhase:phase,versusMove:m,moveSlot:pose.moveSlot,
      cadenceCore:pose.cadenceCore,phaseProgress:0};
    let prior=false,held=false,peak=cap;
    for(let i=0;i<count;i++){
      const tick=last?first+Math.round(i*(tail-1)/(count-1)):Math.ceil(i*span/count);
      probe.phaseProgress=tick/span;
      const v=score(uid,probe);
      if(!v){prior=false;continue;}
      const n=(v.tilt+(link==='air'?.15*v.arm:link==='cane'?.37*v.drop:0))*scale*direction;
      const atStop=n>=cap&&(!!link||v.drop===4.5);
      if(atStop&&prior)held=true;
      prior=atStop;
      peak=Math.max(peak,n);
    }
    if(!held||peak<=cap)return fixed;
    return direction*(knee+(cap-knee)*Math.min(1,(Math.abs(raw)-knee)/(peak-knee)));
  }
  function paint(c,frame,image,factor,model,velocity,motion,pose,uid,flight){
    const {sign,kind,width,mask,body,arm,neck}=model;
    const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
    const [bx,by,r,edge,gain=100,strings]=body;
    if(gain<100){
      const k=gain*.01;
      velocity={tilt:velocity.tilt*k,drop:velocity.drop*k,arm:velocity.arm*k,nod:velocity.nod*k};
    }
    // A shared page may store both directions in the same measured
    // coordinates. Keep the cut and turn its angles into the view.
    if(pose?.plantedFacing===-sign)
      velocity={tilt:-velocity.tilt,nod:-velocity.nod,arm:-velocity.arm,drop:velocity.drop};
    const planted=Array.isArray(edge?.[0]);
    const [seam,hx,hy]=planted?edge:[edge,bx,by];
    const f=h/200*factor,left=100-width*.5,right=100+width*.5;
    const origin=sign>0?px:1-px;
    const {drop,tilt,nod}=velocity;
    // Keep the hinge under its armour. A long barrel or coat crossing
    // the seam has less play than an empty span beside a belt.
    const rigidity=kind==='metal'||kind==='box'||kind==='fauna'||kind==='wheel';
    // A planted cane holds the glove in place. Limit how far the belt
    // can travel around the grip, even if the cane is held away from it.
    const limitTilt=planted?Math.min(.056,4.4/(r+Math.hypot(hx-bx,hy-by)||1)):5.8/(r||1);
    const raw=(tilt+(planted?drop*.37:0))*radians*(rigidity ? .78 : 1);
    const fit=gain===100&&!strings&&pose?.plantedFacing!==-sign;
    const shell=kind==='box'&&uid==='pass19__assassin_box_pw'&&pose?.versusMove?.kind==='melee'&&!pose.cadenceCore;
    const lean=(pose?.hit&&pose.impact||fit&&(planted||kind==='roll'||shell)&&!neck)?
      spread(raw,limitTilt,radians*(rigidity ? .78 : 1),planted?'cane':null,uid,pose):
      clamp(raw,-limitTilt,limitTilt);
    const fall=planted?0:drop*(rigidity ? .65 : 1);
    // A long tool travels farther than a short glove at the same angle.
    // Keep its end on the same arc without tearing the edge of the sleeve.
    const sweep=arm?Math.min(.22,24/Math.max(1,right-arm[0]),4/Math.max(1,arm[3]-arm[1],arm[1]-arm[2])):0;
    const shoulder=arm?clamp(velocity.arm*radians,-sweep,sweep):0,turn=neck?nod*radians:0;
    if(!lean&&!fall&&!shoulder&&!turn)return false;
    const limit=width+110;
    const region=motion&&root.CQC_OPTIQUE?.articulated?.(c,motion);
    // A hanging prop belongs to the grasp above the belt even when
    // the threads cross the leg boundary. Clip both sides of that cut.
    function outline(item,overlap){
      const shape=item[5];
      c.moveTo(shape[0],shape[1]-overlap);
      for(let k=2;k<shape.length;k+=2)c.lineTo(shape[k],shape[k+1]-(k===2?overlap:0));
      c.closePath();
    }
    function exclude(){
      c.beginPath();c.rect(-limit,-10,2*limit+200,220);
      for(const item of strings)outline(item,0);
      c.clip('evenodd');
    }
    // Normalizing a left-facing drawing to 200 units then reflecting it
    // back can change which texel reaches the floor. Keep the clipping
    // plane but sample the grounded drawing in its original coordinates.
    const feet=pose?.plantedFacing&&c.setTransform&&c.getTransform?.();
    // Observe the flash on the actual moving slice, including the first
    // generation of guns whose source points are stored on the move.
    const codex=typeof pose?.entityKey==='string'&&pose.entityKey.startsWith('codex-');
    const tip=motion&&!frame.muzzle&&(
      codex&&motion.source==='codex'&&motion.codexMuzzle?.(frame)||
      (codex||motion.source==='engine-versus-owner')&&root.CQC_PROJECTILE_FLIGHT?.authoredTip?.(frame,sign,factor,pose,motion));
    let grip=false;
    if(tip&&arm){
      const u=(tip[0]-x)/w,v=(tip[1]-y)*200/h;
      grip=left+(sign>0?u:1-u)*width>=arm[0]+1&&v>=arm[2]&&v<=arm[3];
    }
    const readEdge=motion&&pose?.attackPhase==='active'&&pose.versusMove?.kind==='melee'&&
      root.CQC_TRANCHANT?.reader(frame,pose,uid);
    const sample=(torso=false,lower=false,forearm=false,mount='')=>{
      const native=lower&&feet;
      if(sign<0||mask||native)c.save();
      if(sign<0){c.translate(200,0);c.scale(-1,1);}
      if(mask&&!native)c.clip(mask);
      if(torso&&frame.muzzle)barrel(c,frame,motion,sign,left,0,width,200);
      if(tip&&(grip?forearm:torso))barrel(c,{rect:frame.rect,muzzle:tip},motion,sign,left,0,width,200);
      if(readEdge&&!native&&(torso||forearm||lower||mount))
        readEdge(c,forearm?'A':lower?'L':mount||'T',left,0,width,200);
      if(region)region(left,0,width,200);
      if(native){
        c.setTransform(feet);
        const sw=w*factor,sh=h*factor;
        if(readEdge)readEdge(c,'L',-sw*px,-sh*py,sw,sh);
        if(mask){
          c.beginPath();
          for(let i=0;i<frame.clipPolygon.length;i++){
            const p=frame.clipPolygon[i],u=(p[0]-px)*sw,v=(p[1]-py)*sh;
            if(i)c.lineTo(u,v);else c.moveTo(u,v);
          }
          c.closePath();c.clip();
        }
        c.drawImage(image,x,y,w,h,-sw*px,-sh*py,sw,sh);
      }else c.drawImage(image,x,y,w,h,left,0,width,200);
      if(sign<0||mask||native)c.restore();
    };
    function joint(x,y,angle,d=0){
      c.translate(x,y+d);c.rotate(angle);c.translate(-x,-y);
    }
    function slice(x0,y0,x1,y1){
      c.beginPath();c.rect(x0,y0,x1-x0,y1-y0);c.clip();
    }
    // A hard-edged underlap at each pivot keeps the material connected
    // even when a drawing is held for only two ticks. The legs and feet
    // stay on their original ground line throughout the attack.
    c.save();
    try{
      c.scale(sign*f,f);c.translate(-left-origin*width,-200*py);
      if(root.CQC_CADENCE_MACHINE?.paint(c,{frame,model,velocity,sample,uid,pose,spread:(fit||pose?.impact)&&spread}))return true;
      const legs=!planted&&(flight||root.CQC_TRANSFERT?.prepare(frame,model,velocity,lean,fall,pose));
      const shift=legs?.x||0,sink=legs?.y??fall;
      // The boundary runs through clear air around coat tails and
      // blades before it crosses the belt. The overlap is local to the
      // load-bearing joint, never a second drawing of a weapon tip.
      function divide(upper){
        // The leg still samples its exact source polygon. Its destination
        // may pass outside the original rectangle when the heel folds.
        const edge=upper?-2:flight?230:202;
        const margin=!upper&&flight?34:2;
        c.beginPath();c.moveTo(left-margin,edge);
        function point(u,v){
          const glue=clamp(1-(Math.abs(u-bx)-r-1)/9,0,1);
          const dx=(u-hx)*(Math.cos(lean)-1)-(v-hy)*Math.sin(lean)+shift;
          const dy=(u-hx)*Math.sin(lean)+(v-hy)*(Math.cos(lean)-1)+sink;
          if(upper)c.lineTo(u,v+.4*glue);
          else c.lineTo(u+glue*dx,v+glue*(dy-1.35));
        }
        if(seam?.length){
          point(left-margin,seam[1]);
          for(let i=0;i<seam.length;i+=2)point(seam[i],seam[i+1]);
          point(right+margin,seam.at(-1));
        }else{
          point(left-margin,by);point(bx-r-1,by);point(bx,by);point(bx+r+1,by);point(right+margin,by);
        }
        c.lineTo(right+margin,edge);c.closePath();c.clip();
      }
      c.save();
      divide(false);
      if(strings)exclude();
      if(legs)legs.paint(c,sample);
      else sample(false,true);
      c.restore();
      if(shift)c.translate(shift,0);
      joint(hx,hy,lean,sink);
      c.save();
      divide(true);
      if(strings)exclude();
      if(arm||neck){
        c.beginPath();c.rect(-limit,-10,2*limit+200,220);
        if(arm)c.rect(arm[0]+1,arm[2],right-arm[0]+1,arm[3]-arm[2]);
        if(neck)c.rect(neck[2],-5,neck[3]-neck[2],neck[1]+4);
        c.clip('evenodd');
      }
      if(pose?.ritualHead)pose.ritualHead(c,sample,pose);
      else sample(true);
      c.restore();
      if(arm){
        const [ex,ey,y0,y1]=arm;
        c.save();joint(ex,ey,shoulder);
        const sleeve=clamp(.65+Math.abs(shoulder)*Math.max(ey-y0,y1-ey),.65,4.5);
        slice(ex-sleeve,y0,right+1,y1);sample(false,false,true);c.restore();
      }
      if(strings)for(const item of strings){
        // The wrist leads and the bob tends back to vertical. Both the
        // acceleration and the damping are sampled from the current pose.
        const [u,v,tx,ty,cap,,ground,sole]=item;
        const arc=(velocity.arm*.27+velocity.nod*(u<bx ? .13 : -.13))*radians-.91*lean;
        const swing=clamp(arc,-cap*radians,cap*radians);
        const sin=Math.sin(lean+swing),cos=Math.cos(lean+swing);
        const wrist=hy+sink+(u-hx)*Math.sin(lean)+(v-hy)*Math.cos(lean);
        // When the weight reaches the floor, relax the thread. Translate
        // only the weight back up to the contact plane, in world vertical.
        let slack=0;
        for(let i=0;i<sole.length;i+=2){
          const y=wrist+(sole[i]-u)*sin+(sole[i+1]-v)*cos;
          slack=Math.max(slack,y-ground);
        }
        const dx=-sin*slack,dy=-cos*slack;
        c.save();joint(u,v,swing);
        c.save();c.translate(dx,dy);
        c.beginPath();outline(item,0);c.clip();
        slice(left-2,ty-10,right+2,203);sample();c.restore();
        // Keep the two fine filaments legible on a sub-pixel turn.
        c.strokeStyle='rgba(25,34,32,.86)';c.lineWidth=1.18;
        c.beginPath();
        for(const side of [-1,1]){
          c.moveTo(u+side,v-2.6);
          c.quadraticCurveTo((u+tx+dx)*.5+side*(1.9+.38*slack),(v+ty+dy)*.5,
            tx+dx+side*2.7,ty+2+dy);
        }
        c.stroke();c.restore();
      }
      if(neck){
        const [nx,ny,x0,x1]=neck;
        c.save();joint(nx,ny,turn);
        slice(x0,-2,x1,ny+Math.abs(turn)*(x1-x0)*.45+.4);sample(false,false,false,'N');c.restore();
      }
    }finally{c.restore();}
    return true;
  }
  function draw(c,entry,selected,image,factor,pose){
    if(!selected?.frame||entry.pixelArt||entry.costumeParts||pose.ko||pose.getup)return false;
    const idle=resting(pose);
    if(!pose.animationActive&&!pose.hit&&!pose.guard&&!pose.crouch&&!idle)return false;
    if(idle){
      const rig=root.CQC_PASS18_ARTICULATED_IDLES;
      if(rig?.uid===entry.uid&&Object.values(rig.geometries||{}).some(g=>
        g.file===selected.frame.file&&g.sha256===selected.frame.sha256&&
        g.rect.every((v,i)=>v===selected.frame.rect[i])))return false;
    }
    const model=lookup(selected.frame,selected.interval);
    if(!model||selected.frame.clipPolygon&&!model.mask)return false;
    if(model.restOnly&&!idle&&!pose.defense&&!selected.interval)return false;
    const facing=pose.defense||pose.impact;
    if(facing){
      const face=facing.face;
      const reflected=face!==entry.facing&&(!entry.oppositeActions||selected.frame.reflected===true);
      pose={...pose,plantedFacing:reflected?-face:face};
    }
    const velocity=score(entry.uid,pose,selected,model.kind);
    if(!velocity&&pose.versusMove?.telegraph&&root.CQC_CADENCE_VISEURS)
      return root.CQC_CADENCE_VISEURS.draw(c,entry,selected,image,factor,pose,model.sign);
    return !!velocity&&paint(c,selected.frame,image,factor,model,velocity,pose.nativeSpriteMotion,pose,entry.uid);
  }
  root.CQC_CADENCE=Object.freeze({register,lookup,score,sustain,salvo,timing,spread,paint,draw,barrel,actor,restTicks:uid=>8*actor(uid).period});
})(globalThis);
