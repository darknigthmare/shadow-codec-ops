/* The Codex owns an isolated training action. No match state, animation
 * clock, opponent drawings or hit feedback cross into its effects layer. */
(function(root){
  'use strict';
  let track;
  const emission=e=>e.type==='projectile'||e.type==='chaffProjectile';
  const actions=new Set(['start','activate','return','ricochet','explosion','smokeCloud','chaffDispersed',
    'trapPlaced','reload','recover','detonator','trapRecall','reposition']);

  function open(engine,fighter,slot,face,move){
    // Use the ordinary mirrored training setup, including the native aim
    // reference, the arena limits for large machines and the real burst IDs.
    const state=engine.create(fighter,fighter,{training:true,freeMeter:true,freeResource:true});
    const owner=face>0?state.a:state.b;
    const reference=face>0?state.b:state.a;
    // Leave room for long launchers. At the normal round spacing the
    // Slider's forward rack can already reach the training reference.
    if(move.kind==='projectile'){
      const range=root.CQC_PASS19_VERSUS_SPATIAL?.actorLimits?.(state,reference);
      if(range)reference.x=face>0?range.right:range.left;
    }
    // A Zandatsu needs a prior opening. Prime only the isolated training
    // reference, just long enough for start() to apply the normal rule.
    // No synthetic hit, energy reward or stagger is sent to the duel.
    if(move.kind==='melee'&&move.requiresStagger&&move.tag==='zandatsu'&&move.level!=='throw'){
      reference.lastHit=state.frame;reference.hit=1;
    }
    // Only the isolated demonstration needs an established observation.
    // Wait with both actors at rest. The real engine still checks the
    // target's distance, movement, ground contact and cloak on activation.
    // Put the reference inside the inspection frame, with room for its feet.
    if(move.kind==='stationaryMine'&&move.requiresStillFrames===60){
      reference.x=owner.x+face*148;
      for(let t=0;t<move.requiresStillFrames;t++)
        engine.step(state,[engine.empty(),engine.empty()]);
    }
    const lead=state.frame;
    owner.meter=100;
    if(!engine.start(state,owner,slot))return null;
    if(move.kind==='projectile')root.CQC_PASS19_NATIVE_AIM?.prepare?.(owner,move,
      engine.box(reference),{frame:state.frame});
    return {engine,fighter,costume:fighter.costume,slot,face,move,state,owner,lead,frames:[],pending:new Map(),turns:[]};
  }

  function capture(run){
    const {state:s,owner:p,move,slot,face,pending}=run;
    const tick=s.frame-run.lead,events=[],shots=[],projectiles=[];
    for(const e of s.events){
      if(e.frame!==s.frame||e.actor!==p.slot)continue;
      if(emission(e))pending.set(e.id,e);
      else if(actions.has(e.type)||e.type.startsWith('buff:')&&e.target===p.slot){
        events.push(run.lead?{...e,frame:tick}:e);
        if(e.type==='return'||e.type==='ricochet')run.turns=run.turns.concat(e);
      }
    }
    function keep(q){
      // A burst allocates all rounds together. At delay zero an unstepped
      // round still has no firing pose. Wait for its first real movement.
      if(q.owner!==p.slot||q.dead||q.delay>0||q.age<1)return;
      const shot={...q,hitTargets:{...q.hitTargets}};
      projectiles.push(shot);
      if(q.age===1){
        shots.push(shot);
        const e=pending.get(q.id);
        if(e){events.push({...e,frame:tick});pending.delete(q.id);}
      }
    }
    s.projectiles.forEach(keep);
    if(move.kind==='chaff')root.CQC_PASS7_COMBAT_FIDELITY?.chaffProjectiles?.(s)?.forEach(keep);
    if(shots.length)run.lastShot={tick,shots};
    // The native nose cannon keeps its lock by attack identity. Borrow
    // that lock for the snapshot, retaining the current time on its copy.
    const release=p.attack&&move.kind==='projectile'&&root.CQC_PASS19_NATIVE_AIM?.releaseActor?.(p,move);
    const attack=release?.attack||(p.attack&&{...p.attack});
    if(release)attack.t=p.attack.t;
    const actor={f:p.f,slot:p.slot,x:p.x,y:p.y,vx:p.vx,vy:p.vy,face:p.face,life:p.life,hit:p.hit,r:p.r,
      crouch:p.crouch,onGround:p.onGround,attack,projectiles};
    const fx=s.fx.filter(f=>f.t>0&&(f.kind==='blast'||f.kind==='smoke-cloud')).map(f=>({...f}));
    const traps=s.traps.filter(t=>!t.dead&&t.owner===p.slot).map(t=>({...t}));
    return {tick,slot,face,actor,events,shots,lastShot:run.lastShot,projectiles,fx,traps,activation:events.some(e=>e.type==='activate'),
      telegraph:!!(move.telegraph&&p.attack&&p.attack.t<move.startup),turns:run.turns,spatialArena:s.spatialArena};
  }

  // Read-only snapshots of just the selected move. Pausing or seeking
  // backwards never emits sound, repeats an action or reuses another look.
  function sample(fighter,slot,tick,face=1){
    const engine=root.CQCCombat048Pass8,move=fighter?.combat?.moves?.[slot];
    if(!engine||!move||!Number.isInteger(tick)||tick<0||
       !(tick<move.startup+move.active+move.recovery)||(face!==1&&face!==-1))return null;
    if(!track||track.engine!==engine||track.fighter!==fighter||track.costume!==fighter.costume||track.slot!==slot||track.face!==face||track.move!==move){
      track=open(engine,fighter,slot,face,move);
      if(!track)return null;
    }
    while(track.frames.length<=tick){
      if(track.frames.length)engine.step(track.state,[engine.empty(),engine.empty()]);
      track.frames.push(capture(track));
    }
    return track.frames[tick];
  }

  function prepare(fighter){
    return root.CQC_PASS18_VFX?.whenReady?.([fighter],{engine:'versus'})??Promise.resolve(false);
  }
  // Approved positions inside each exact firing cell, in source pixels.
  // A third value marks a flash already drawn. Zero means no visible gun.
  // These bearings belong to the preview only. Never change a sprite,
  // a roster definition or the original release coordinates in a duel.
  const mounts={
    "c4d9fb1a72f080e398ca6879d1f2f53294eceb851cc90d2105c448c2a47f985a:972,695,249,262":[2.5,39.5],
    "4a8acf972c8b3a9dfbbf3521700b031ffd2f678c0c807922a892dff43ffebc92:981,693,238,265":[236.5,36],
    "de91f83139902e5eddac2df517382195f91e66867f199032a9fb2491784f8333:984,635,234,301":[2.5,43],
    "4846c12997ba1fc253a7a11b6881bb030c2814c176f1fb89d027dcfab532af24:1002,627,205,293":[202.5,45],
    "d25ab9c9368311e5fe49210f296dc9bf96f23e48f97837721bf7ae80268a0dfd:936,629,291,303":[2.5,37.5],
    "c3ce48e3c6c5dd49e0c8a88f5297258c0198c61d86a2859b09dbd7538d56b1d9:962,642,277,292":[274.5,28],
    "903cd3de49b87e853630403293f96d353ab0f909f1fe9d42fd599c1bb9c1f8e7:978,641,263,328":[3.5,33],
    "7100ca8fef4b556f043247ff332cbce596fe65bc9d1af360a337fa5a95e1a71e:972,638,263,326":[260.5,28.5],
    "7991c51f2b83ff90aab4a8bfacd8a31530c3f98fbaadf17d84368652e8aa9724:957,625,297,325":[2.5,73.5],
    "4d2e6177b5ee8e7094f9e4b69018ec3f4d5e2741bf27bb250e70c8556f03509e:958,630,282,324":[279.5,74.5],
    "b0bde317db81043d0038b244f9b2a8ac97cfee9075f02842c3374f369811be14:934,646,269,279":[2.5,55.5],
    "34a8e81701e54884fcdb17636ef485e23aa4c7c66fa994efa1ee6fa0bf2af706:1004,646,223,270":[221.5,58.5],
    "b0b0c7c7fcaadeb576422d81e09a0bf620e0804c5efbed4136c2be0243c29c3f:665,617,260,298":[4.5,38.5],
    "87df51d95e99a43f87e9e34b7ca4f888b3374ba3850bc5cd3bb59246c021b3d2:638,651,311,278":[252,35,1],
    "cac9b23c8ebfb8e6d48f2319249795f6b8f1e2f88a5c972ad75b2ebf5f34fc05:622,645,323,281":[4.5,28.5],
    "84eeafe2ea71cee78447f4fcd43fc3fd0a463469a0e0b6f27266830b85dcd1f8:663,651,314,260":[254,31,1],
    "572202b35de8cff3457d67606837fb829e1439dd54aee77926d48774868fb37f:667,663,241,261":[4.5,41],
    "71b1970667dcee18c9a293df34eb8d5a3d131b3e0c78262abf117c09e51f58d5:641,638,294,296":[289.5,51.5],
    "7cb96d9234f145e964e2bb19ad6a5df653d556d481cdef517e69559985257c65:660,631,237,288":[5.5,43.5],
    "3210015d66c7d05f8a64d67db959d2abc22e8d24e01b1f10f8980f81fbf22bbb:685,641,228,284":[222.5,41],
    "2f1303777ee2522aad8d44d4e8143b9f6579df3b9a03cc4c80688165d0e8c7d1:586,657,370,230":[5.5,51.5],
    "bb73f9d4c3d4d1bfbe00fc8ae87aa790e441b0c0047089e808200d7039e21b0d:631,655,374,264":[369.5,46.5],
    "3277cbe700a9ed74eb8cdf0e94cc8550d1084d407af8a85434a9a0e50fbd9388:672,665,276,288":[5.5,53.5],
    "f3ee96cab911b9c08f643db1e69254f9bb61bced052b18d22c66e0f3bfa06ab7:662,645,260,306":[255.5,46],
    "2a8407d4f2252eaaee6524f53479f299c6b5d1c7df65d05dd437082153cfd08f:610,628,300,289":[58,61,1],
    "7b7a2a2df3288f8edd141b0cb7b18f89a0c71ab0be7f591a20036430d55610a1:668,642,271,293":[265.5,58],
    "2bb00687c998f6720d58e6f6f4a2033c91760e96a00d783e843a4d4f8484c364:953,671,267,252":[2.5,42.5],
    "2afccc5b0196eec1fa449b7d43543687372f01d0f87edaa3eac260fc9ae32582:983,675,242,249":[240.5,38],
    "701695c2c80ad89e909f8f020391838162b48fc936d528b12a6c984c8bb181fc:48,757,318,324":[5.5,55.5],
    "909fc948a09bdc87df97f44baec970c016e5b8c2cf0a68cd944c023552996bfc:49,743,295,333":[287.5,56.5],
    "1df1db4a60235f1811c93c51c6f9a21d58051128acdc7fa9e1987bc3c5f17bd5:368,848,303,378":[5.5,72.5],
    "c7fc8aeef6299f9016a5f99fb55afc53617c2996125ba1e31f6862a6ce454fde:371,870,271,351":[264.5,62.5],
    "15d078b67cd3b102d832fd98051ea6bf939e60c904171664158692970c692af0:344,854,293,357":[6.5,57],
    "398abdf88e7bdabb8ed6b451c2558d35a3fe4feb3e82c5d12d0cabb759ea9411:334,852,307,366":[301.5,59],
    "ca5d3ac4773a81abf6761c69f0f29a998e7731befccb561098a16cf1ba78e5dd:334,875,338,350":[43,56.5,1],
    "120fde3bd5b4f78dee319e06bafe690950e689c2546bac1d0c245993b1b31565:344,867,337,355":[290,57,1],
    "3c4a2269074fefde9254e2db5d97344e6a5dd01fd52a38f6ca2dd09a2ad96d91:984,694,256,263":[3.5,44],
    "0381b18e0af117dff371ea0796da8e46b5cba3160cfe58747bea3a5b7cbe23d8:985,686,255,296":[251.5,57],
    "9a49eedca24cb8a49ea23f5e04417e1b327f7b32f51014c2d5737366b1f02f01:1099,620,268,228":[3.5,37.5],
    "5431b81ab8bb1ce0362b666d89501f7b3afd154060adec3228256eaecd5d0934:1005,673,297,292":[294.5,37],
    "3ac3bc8b9d02a542a02d640ea46dc04800274d4ab03c4c6068ff8e2b2cc1d57c:1042,610,363,254":[3,54],
    "fbbb2d0c6bd3e499a70e0bda49ee6761def86b52f1f6a61cb0481db054280e17:996,664,245,298":[241.5,39],
    "0601615c0262ce579f05f00f193aff197ec690ab19c37a1e47b7b32a1b84a58b:722,335,297,249":0,
    "f1001375ba7ee2b667d95ed033d6df285b1e7f337036da2893709202700807f3:738,327,281,246":0,
    "5906a011525f20ff40f11d86c7b5fa53d45984c803870148551f405964cdb67f:706,368,278,250":0,
    "870ae57e66aab10a44d9e0f3bd82ad8b755574029271714ce9be55bce7c6f9dd:810,320,277,243":0,
    "5167a3a5d710115bb2ed27efa73b2cb441c6c93c5c2fb491cfa5240b9a5abd35:804,312,281,237":0,
    "c02091b68168eabf955862bdcca4adeeddf1fe51dd624df2cde14551b96e2e28:689,369,294,256":0,
    "893eb00553dba806a857ecabe18b47b1ee693cf8d5dd4fc41e13c05087713520:742,340,281,274":0,
    "95503d75d0d2ac5e0bad305117c4760bbe6531b18990605d5a9e395d882fed78:720,375,300,253":0,
    "2bb3170f84d8428f83f08c4ab5bea7c4b395593af8d7687584ded483f05c92b6:338,460,331,347":[5.5,50.5],
    "02725c12d8abb2d618d5361a3913a509c6376d40ac8160bb1df3b4c0365db084:331,423,298,385":[292.5,69.5],
    "b402467588b28381fddf05b9be5a246d007c8452f57814c36822dc44470cb3ac:1082,569,316,262":[3.5,44.5],
    "93aa30e05cfecd8d15962d66a1fb87bd293b03c76c1f7e25116ed05ad35fa363:1041,685,242,248":[239.5,41.5],
    "0e4ee65938bceb787b16e5b06356d97f58f816e4619488022da2a07fb746ea8f:1006,672,243,297":[7.5,49],
    "2f6404830fbe83ff7761b600908ee5bd6eb29c6663441614f41d00a23acd9769:1032,673,273,304":[249.5,45],
    "2f1303777ee2522aad8d44d4e8143b9f6579df3b9a03cc4c80688165d0e8c7d1:380,632,216,260":0,
    "bb73f9d4c3d4d1bfbe00fc8ae87aa790e441b0c0047089e808200d7039e21b0d:355,631,247,290":0,
    "7d0f7eea2f20d605130f0db3d4b221ada75b40cfb2f3add683bdbb296f161339:741,743,368,327":[62,67.5,1],
    "eb559c00f6f9fc27fb184178acbbaa313b1c5ccdee471cc5884ca0c3c30cfce1:736,733,406,349":[346,68.5,1],
    "a6ed9ff1cff4b14ed60f6ea9bc1184b8b0ecdab02e53807bbd314c73add80300:39,561,417,455":0
  };
  // Resolve the release cell even when the scrubber opens in recovery.
  // Active poses use the same directional entry and clock as drawFitted.
  function bearing(fighter,slot,face){
    const m=fighter?.combat?.moves?.[slot];
    if(fighter?.costume&&fighter.costume!=='original')
      return root.CQC_PROJECTILE_FLIGHT?.rack?.(fighter,m,face);
    if(m?.kind!=='projectile'||!['ballistic','precision','tranq'].includes(m.tag)||m.projectileOrigin?.[face])return null;
    const sprites=root.CQC_COMBAT_SPRITES,entry=sprites?.getPlayableEntry?.(fighter.uid,fighter);
    if(!entry||!sprites.selectFrame)return null;
    const opposite=face!==entry.facing&&entry.oppositeActions;
    const source=opposite?{...entry,actions:opposite}:entry;
    const frame=sprites.selectFrame(source,{face,animationActive:true,attack:true,attackPhase:'active',
      moveSlot:slot,moveKind:m.kind,moveTag:m.tag,versusMove:m,time:m.startup/60,
      attackTime:m.startup/60,phaseProgress:0,actionTime:0})?.frame;
    if(!frame)return null;
    const mark=mounts[frame.sha256+':'+frame.rect];
    if(mark===undefined)return null;
    if(!mark)return {dark:true};
    const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
    const unit=entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||h);
    const reflect=face!==entry.facing&&(!opposite||frame.reflected===true);
    return {frame,dark:!!mark[2],point:[x+mark[0],y+mark[1],0],
      dx:(mark[0]-w*px)*unit*(reflect?-1:1),dy:(mark[1]-h*py)*unit};
  }

  // Optional recoil observation. The source rectangle is never edited.
  function motion(fighter,slot,face){
    const b=bearing(fighter,slot,face);
    return b&&!b.dark?{source:'codex',codexMuzzle:frame=>frame===b.frame?b.point:null}:{};
  }

  // The viewed move owns an isolated native lock. The unequipped viewer
  // and archive drawings never borrow it. In particular a constrained
  // helicopter cannon keeps the limited launch axis supplied by the duel.
  function orient(fighter,slot,tick,face){
    const move=fighter?.combat?.moves?.[slot];
    if(!move?.aimAtBody||move.kind!=='projectile'||fighter.costume&&fighter.costume!=='original'||
       !root.CQC_PASS18_MACHINES?.hasComposite?.(fighter.uid))return;
    const actor=sample(fighter,slot,tick,face)?.actor;
    if(!actor?.attack)return;
    const lock=root.CQC_PASS19_NATIVE_AIM?.solve?.(actor,move,{frame:tick});
    if(!lock?.valid||!lock.target)return;
    return {weaponAim:lock.weaponAim,machineAim:lock.machineAim,versusAttack:actor.attack};
  }

  // Resolve the socket on the exact posed parts, not on the neutral chassis.
  // Only fully verified native axes use this projection. Missing or hidden
  // launchers keep their ordinary engine geometry.
  function socket(actor,move,pose,g){
    if(!g.rig||!pose||move.kind!=='projectile')return null;
    const tag=move.tag==='rocket'?'missile':move.tag==='rail'?'rail':
      ['ballistic','precision','tranq'].includes(move.tag)?'ballistic':null;
    if(!tag)return null;
    const {f,face}=actor;
    const pin=root.CQC_PASS18_MACHINES?.rigSourcePoint?.(f.uid,tag,face,pose);
    if(!pin?.visible||!pin.pinsVerified||!Number.isFinite(pin.x+pin.y))return null;
    const b=g.rig;
    return {rig:true,forward:face*(pin.x-b.left-b.width/2)*g.native,height:(b.top+b.height-pin.y)*g.native};
  }

  // A later shot can have its own recoil or a changing rack height. Keep
  // each round tied to its own release. Reconstruct that exposure on a
  // direct seek, without running a second simulation or moving a live shot.
  const sockets=new WeakMap();
  function departure(s,first,move,g,quiet,current){
    if(current?.rig){sockets.set(first,{quiet,mark:current});return current;}
    const cached=sockets.get(first);
    if(cached&&cached.quiet===quiet)return cached.mark;
    const {actor,slot,tick,face}=s;
    const t=tick-move.startup,active=t<move.active,age=active?t:t-move.active;
    const phase=active?'active':'recovery';
    const pose={face,time:tick/60,actionTime:age/60,versusMove:move,moveSlot:slot,
      moveKind:move.kind,moveTag:move.tag,attackPhase:phase,animationActive:true,
      attackTime:tick/60,attack:active,phaseProgress:age/Math.max(1,move[phase])};
    if(!quiet)Object.assign(pose,orient(actor.f,slot,tick,face));
    const mark=socket(actor,move,pose,g);
    if(mark)sockets.set(first,{quiet,mark});
    return mark;
  }

  // drawFitted bypasses the in-match world scale wrapper. Reapply the
  // inverse here so one unit of the isolated duel lands on the same pixel
  // as the character. The pose canvas, its alpha and its bounds stay intact.
  function placement(actor,box){
    const {f,face}=actor,parts=root.CQC_PASS18_MACHINES;
    const world=root.CQC_PASS19_WORLD_SCALE?.height?.(f);
    // A native alternate is fitted with the source skeleton too. It has
    // no sprite preview geometry. Resolve this from the registered entry.
    const nativePlate=f.costume&&f.costume!=='original'&&root.CQC_PASS21_MACHINE_COSTUME_RUNTIME?.has?.(f);
    if((!f.costume||f.costume==='original'||nativePlate)&&parts?.hasComposite?.(f.uid)){
      const pad=box.padding,w=box.width-2*pad,h=box.height-2*pad,x=box.x+box.width/2;
      if(f.uid==='core__cunningham'){
        const scale=Math.min(w/260,h/445);
        return {x,y:box.y+(box.height+445*scale)/2,zoom:scale/(1.12*(world?.ratio||1))};
      }
      const pursuit=root.CQC_PASS40_FENRIR_CANDIDATE;
      const wolf=pursuit?.uid===f.uid;
      const b=wolf?pursuit.neutralBounds(face):parts.bounds(parts.physical(f.uid,face));
      if(!b)return null;
      const scale=Math.min(w/b.width,h/b.height);
      const native=parts.motionContext?.(actor,1.12)?.nativeWorldScale||1.12*world?.pixels/b.height;
      return {x,y:box.y+(wolf?box.height-pad:(box.height+scale*b.height)/2),zoom:scale/native,rig:!wolf&&b,native};
    }
    const g=root.CQC_COMBAT_SPRITES?.previewGeometry?.(f,box,face);
    return g&&{x:g.x,y:g.y,scale:g.scale,zoom:g.scale/(1.12*(world?.ratio||1))};
  }

  function projectile(c,q,owner,zoom,opts,state){
    root.CQC_PROJECTILE_FLIGHT?.versus(c,q,owner,zoom,opts,state);
    const prop=opts.reducedMotion?{...q,age:0}:q;
    if(root.CQC_PASS9_PROJECTILE_ART?.drawProjectile(c,prop,zoom,owner))return;
    c.rotate(Math.atan2(q.vy,q.vx));
    root.CQC_PASS4_PROJECTILE_ART?.draw(c,prop,zoom)||
      root.CQC_PASS5_PROP_ART?.drawProjectile(c,prop,zoom)||
      root.CQC_PASS6_PROP_ART?.drawProjectile(c,prop,zoom)||
      root.CQC_PASS7_COMBAT_FIDELITY?.drawChaffProjectile(c,prop,zoom)||
      root.CQC_PASS18_VFX?.drawProjectile(c,q,zoom,owner,opts);
  }

  function muzzle(c,s,move,engine,view,pose,opts,mark){
    const p=s.actor,flight=root.CQC_PROJECTILE_FLIGHT,spatial=root.CQC_PASS19_VERSUS_SPATIAL;
    if(!s.lastShot||mark?.dark||pose?.nativeSpriteMotion?.muzzleHidden||opts.reducedMotion||opts.noFlash||!flight?.armed(p,move))return false;
    const age=s.tick-s.lastShot.tick;
    if(age<0||age>8)return false;
    const p46=root.CQC_PASS46_NATIVE_ORIGINS,native=p46?.owns?.(p);
    const special=native&&p46.presentationOrigin(p,move,{frame:s.tick});
    if(native&&!special)return false;
    const tip=age>0&&pose?.nativeSpriteMotion?.barrel;
    // Release-only fallback when the painted rifle has already lowered
    // and no moving barrel has been reported for this cell.
    if(mark&&!mark.rig&&age>0&&!tip)return false;
    const {x,y,zoom}=view;
    const visualOrigin=tip?{forward:(tip.x-x)*p.face/zoom,height:(y-tip.y)/zoom}:
      mark||special||spatial?.projectileOrigin(p,move,{h:engine.box(p).h/(spatial.ratio(p)||1)},{frame:s.tick});
    const angle=tip?tip.angle:flight.release(p,s.lastShot.shots).angle;
    return root.CQC_PASS18_VFX?.drawMuzzle(c,p,move,age,zoom,
      {...opts,position:{x,y},spriteScale:1.12,visualOrigin,shotAngle:angle});
  }

  function draw(c,options){
    const {fighter,slot,tick,face=1,box,transform,pose,canvas,frame}=options;
    const move=fighter?.combat?.moves?.[slot];
    if(!c||!box||frame===false||canvas&&c.canvas===canvas||!move||
       !['projectile','chaff','melee','trap'].includes(move.kind)||move.level==='throw')return false;
    const s=sample(fighter,slot,tick,face);
    if(!s||!s.actor.attack)return false;
    const engine=root.CQCCombat048Pass8,actor=s.actor;
    const hit=move.kind==='melee'&&engine.hitbox(actor);
    if(!hit&&!s.telegraph&&!s.projectiles.length&&!s.traps.length&&!s.fx.length&&!s.lastShot)return false;
    const g=placement(actor,box);
    if(!g)return false;
    const k=transform?.a??1,zoom=k*g.zoom,x=g.x*k+(transform?.e??0),y=g.y*k+(transform?.f??0);
    if(!(zoom>0)||!Number.isFinite(x+y+zoom))return false;
    const opts={reducedMotion:!!options.reducedMotion,noFlash:!!options.noFlash,quality:0,
      weather:false,rotationHandled:true,spray:root.CQC_OPTIQUE_OPTIONS?.get?.()?.spray!==false};
    const toX=u=>x+(u-actor.x)*zoom,toY=v=>y+(v-actor.y)*zoom;
    const view={...opts,x,y,zoom,toX,toY,lights:root.CQC_OPTIQUE_OPTIONS?.get?.()?.lights!==false};
    const state={frame:tick,events:s.turns,spatialArena:s.spatialArena};
    let painted=false;
    c.save();
    try{
      const now=s.telegraph||s.shots.length||s.lastShot&&tick-s.lastShot.tick<=8;
      const b=g.rig?(now&&socket(actor,move,pose,g)):bearing(fighter,slot,face);
      const mark=b?.point&&g.scale?{dark:b.dark,forward:face*b.dx*g.scale/g.zoom,height:-b.dy*g.scale/g.zoom}:b;
      const source=mark&&Number.isFinite(mark.forward)?{x:x+face*mark.forward*zoom,y:y-mark.height*zoom}:null;
      if(s.telegraph){
        const line=source&&root.CQC_VISEE?.path?.(state,actor,engine);
        c.save();
        if(line)c.translate(source.x-toX(line.start),source.y-toY(line.y));
        painted=root.CQC_VISEE?.draw(c,state,actor,engine,view);
        c.restore();
      }
      if(hit&&(root.CQC_FRAPPE_MACHINES?.draw(c,pose?.nativeSpriteMotion,view,actor,hit)||
               root.CQC_TRANCHANT?.draw(c,pose?.nativeSpriteMotion,opts)))painted=true;
      else if(hit&&root.CQC_IMPACTS){
        // Only the free sweep. The impact fan belongs to a confirmed hit.
        const phase=(tick-move.startup)/move.active;
        const ratio=root.CQC_PASS19_VERSUS_SPATIAL?.ratio(actor)||1;
        c.save();c.translate(toX(face>0?hit.x:hit.x+hit.w),toY(root.CQC_IMPACTS.line(hit,move)));
        c.scale(face,1);root.CQC_IMPACTS.melee(c,{...move,reach:hit.w/ratio},phase,zoom*ratio,opts);
        c.restore();painted=true;
      }
      if(move.kind==='projectile'&&muzzle(c,s,move,engine,view,pose,opts,mark))painted=true;
      for(const q of s.projectiles){
        c.save();
        const at=tick-q.age+1;
        const fire=(source||g.rig)&&sample(fighter,slot,at,face);
        const first=fire&&fire.shots.find(v=>v.id===q.id);
        const launch=first&&(g.rig?departure(fire,first,move,g,opts.reducedMotion,at===tick&&mark):mark);
        if(launch){
          c.translate(toX(fire.actor.x+face*launch.forward+q.x-first.x+first.vx),
            toY(fire.actor.y-launch.height+q.y-first.y+first.vy));
        }else c.translate(toX(q.x),toY(q.y));
        projectile(c,q,actor,zoom,opts,state);c.restore();painted=true;
      }
      for(const trap of s.traps){
        const tr=opts.reducedMotion?{...trap,age:0}:trap;
        c.save();c.translate(toX(tr.x),toY(tr.y));
        root.CQC_PASS5_PROP_ART?.drawTrap(c,tr,zoom)||root.CQC_PASS6_PROP_ART?.drawTrap(c,tr,zoom)||
          root.CQC_PROJECTILE_FLIGHT?.trap(c,trap,zoom,opts);
        c.restore();painted=true;
      }
      for(const fx of s.fx)if(fx.kind==='blast'){
        if(root.CQC_PASS18_VFX?.drawFX(c,fx,toX(fx.x),toY(fx.y),zoom,opts))painted=true;
      }
      return !!painted;
    }finally{c.restore();}
  }
  root.CQC_CODEX_VISEE=Object.freeze({sample,prepare,motion,orient,draw});
})(globalThis);
