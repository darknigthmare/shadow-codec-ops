/* Cosmetic world-space scenery. A match owns the damage; sprites, attacks
 * and the simulation's collision boxes remain untouched. */
(function(root){
  'use strict';
  const matches=new WeakMap(),floor=568,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const warm=[1,.79,.51],cold=[.62,.87,1],fire=[1,.4,.11];
  const script=root.document?.currentScript?.src,art={};
  const sheets=[
    {file:'assets/maree/fret.png',cells:{
      drum:[166,43,301,537],wood:[717,57,451,504],steel:[87,713,456,467],lamp:[823,652,237,571]
    }},
    {file:'assets/maree/atelier.png',cells:{
      valve:[171,15,281,601],relay:[781,6,317,609],reel:[68,682,489,525],broken:[775,638,323,603]
    }}
  ];
  // Keep the eight cropped tiles, not two full-size decoded PNGs. The
  // vector props remain playable offline or if one sheet cannot decode.
  function loadSheet(sheet){
    if(sheet.ready)return true;
    if(sheet.loading)return sheet.loading;
    sheet.loading=new Promise(resolve=>{
      const image=new root.Image();
      // Release callers after three seconds. A slow sheet can still replace
      // the vector props when its load event arrives.
      const timeout=root.setTimeout(()=>resolve(true),3000);
      function finish(){
        root.clearTimeout(timeout);
        image.onload=image.onerror=null;
        resolve(true);
      }
      image.decoding='async';image.fetchPriority='low';
      image.onerror=finish;
      image.onload=()=>{
        try{
          if(sheet.ready)return; // A retry already supplied these tiles.
          const tiles={};
          for(const [name,[x,y,w,h]] of Object.entries(sheet.cells)){
            if(x+w>image.naturalWidth||y+h>image.naturalHeight)return;
            const tile=root.document.createElement('canvas');
            tile.width=Math.ceil(w/2);tile.height=Math.ceil(h/2);
            const c=tile.getContext('2d');
            if(!c)return;
            c.imageSmoothingQuality='high';
            c.drawImage(image,x,y,w,h,0,0,tile.width,tile.height);
            tiles[name]=tile;
          }
          Object.assign(art,tiles);sheet.ready=true;
          root.CQC_OPTIQUE?.invalidate?.();
        }catch{
          // A lost canvas or a decoding error leaves the vector art active.
        }finally{finish();}
      };
      image.src=new URL('../'+sheet.file,script).href;
    }).catch(()=>true).finally(()=>{sheet.loading=null;});
    return sheet.loading;
  }
  function preload(){
    if(!script||!root.Image||!root.CQC_OPTIQUE_OPTIONS?.get?.()?.sceneryDamage)return true;
    return Promise.all(sheets.map(loadSheet)).then(()=>true);
  }
  if(!root.document?.currentScript?.hasAttribute?.('data-smoke-only'))
    root.addEventListener?.('cqc-optique-change',preload);
  const lensHeight=()=>art.lamp?161:158;
  function create(s,id,stage){
    const arena=root.VeilbreakSpace?.view?.(s)||s.spatialArena;
    const left=arena?.left??65,right=arena?.right??1215;
    const at=x=>left+(right-left)*(x-65)/1150;
    const painting=root.CQC_STAGE_LAYER_DATA?.stages?.find(r=>r.id===id);
    const info=stage?.legacyVisualDefinition||stage;
    const weather=painting?.weather?.enabled===false?'none':painting?.weather?.type||stage?.weather?.type||info?.weather;
    const site=[id,info?.family,weather].join(' ');
    const field=/flower|jungle|forest|river|grove|garden|mountain|swamp|ravine|desert|village/.test(site);
    const virtual=/(^|[ _])vr([ _-]|$)|simulation|training_grid/.test(site);
    const snow=/snow|shadow_heliport|neige|arctic|glacier|(?:^|[ _])ice_/.test(site);
    const dock=/tanker|deck|harbor|ocean|carrier(?!e)|dock|pier|ferry|causeway|wharf|ship|terminal/.test(site);
    const props=[];
    function add(type,x,w,h,hp,material){
      props.push({type,x:at(x),y:floor,w,h,hp,max:hp,material,seen:new WeakSet(),hits:[]});
    }
    if(!field&&!virtual)add('lamp',240,74,178,2,'steel');
    else add('crate',240,96,88,2,virtual?'grid':'wood');
    add('crate',1035,116,110,field?2:3,virtual?'grid':field?'wood':'steel');
    // Fuel is stored only on cargo decks, in depots and at heavy plant.
    // Spacing is in world units, even with a giant machine in the arena.
    if(!field&&!virtual&&/tanker|depot|hangar|carriere|carrier(?!e)|mother_base|dry_dock|gantry|marshalling_yard|evac_runway|barge|refinery|fuel/.test(site)){
      const crate=props[1];
      crate.fuel=true;
      for(const side of [-1,1]){
        add('drum',1035,54,86,2,'steel');
        const drum=props.at(-1);
        drum.x=crate.x+side*162;drum.fuel=true;
      }
    }
    // Keep an empty lane around the pilot spawns and the fuel chain.
    // The target belongs to the site, not to the random fighter pairing.
    // At Nacre the gantry, lift and bridge can house a stationary hull.
    // Keep the new fixture in the open approach, even in a human duel.
    const rigging=props[1].fuel?466:/^vb_/.test(id)?486:805;
    if(virtual)add('relay',466,66,138,2,'grid');
    else if(field||snow||/airfield|heliport|_piste|_runway|roof|montagnes|badlands|ruines|valley|pont_|crevasse|canyon|riviere|lac_|champ_de_mines|wind_tunnel|dite_/.test(site))
      add('vane',466,82,151,2,'wood');
    else if(dock||/cold_hold|cryog|freezer|furnace|thermal|thermique|kiln|engine_room|filtration|desalination|refinery|strut|basin|hopital|tunnel_the_fury/.test(site))
      add('valve',466,64,102,2,'steel');
    else if(/cargo|warehouse|entrepot|hangar|gantry|cable|train|yard|lift|elevator|industrial_green|marshalling|cour|quai|base|portuaire|carriere|cave|grotte|peshchera/.test(site))
      add('reel',rigging,94,89,2,'steel');
    else add('relay',rigging,66,138,2,'steel');
    const side=['rain','storm','spray'].includes(weather)?-1:1;
    return {id,props,marks:[],clouds:[],snow,dock,side,color:snow||!dock?cold:warm,round:s.round||1,frame:s.frame||0,
      shots:new WeakMap(),contacts:new WeakSet(),air:new WeakMap(),landings:[],
      feet:new WeakMap(),jumps:[],weather,
      surface:virtual?'grid':stage&&(stage.wet??root.CQC_OPTIQUE_MATIERES?.wet?.(stage,painting))?'wet':
        snow?'snow':field||/dust|sand|ash/.test(weather)?'dust':'hard'};
  }
  function world(s,stage){
    let d=matches.get(s);
    const id=stage?.id||stage||d?.id||'';
    if(!d||d.id!==id||d.frame>s.frame||d.round>(s.round||1)||(d.finished&&!s.finished)){
      d=create(s,id,stage);matches.set(s,d);
    }
    if(d.round!==(s.round||1))d.jumps.length=0;
    d.frame=s.frame||0;d.round=s.round||1;d.finished=!!s.finished;
    return d;
  }
  // Clip the whole shot segment to the expanded prop. Fast rounds can cross
  // a complete crate between two observations, including on their first tick.
  function cross(p,x,y,u,v,r){
    let lo=0,hi=1;
    for(const [a,b,min,max] of [[x,u,p.x-p.w/2-r,p.x+p.w/2+r],[y,v,p.y-p.h-r,p.y+r]]){
      if(a===b){if(a<min||a>max)return null;continue;}
      const t=(min-a)/(b-a),q=(max-a)/(b-a);
      lo=Math.max(lo,Math.min(t,q));hi=Math.min(hi,Math.max(t,q));
      if(lo>hi)return null;
    }
    return lo;
  }
  function mark(d,x,size,prop){
    let m=d.marks.find(m=>Math.abs(m.x-x)<10);
    if(m)m.size=Math.max(size,m.size);
    else{
      m={x,size};d.marks.push(m);
      if(d.marks.length>16)d.marks.shift();
    }
    if(prop)m.prop=prop;
  }
  function destroy(d,p,frame,depth=0){
    // A previous dent cannot move the ignition point of a delayed charge.
    // Impacts keep their inset scar and the actual contact on the outer skin.
    const impact=p.hits.at(-1),fuse=p.fuse;
    p.origin=depth?{x:fuse.x,y:fuse.y,face:-fuse.side}:
      {x:impact.edge,y:impact.height,face:impact.face};
    p.hp=0;p.brokenAt=frame;p.depth=depth;p.fuse=null;
    mark(d,p.x,p.w*.61,p);
    if(!p.fuel)return;
    // A pressure wave arms its nearest neighbours. At most one fuse per
    // prop, with a precise simulation deadline independent of render rate.
    for(const next of d.props){
      if(!next.hp||!next.fuel||next.fuse)continue;
      const distance=Math.abs(next.x-p.x);
      if(distance>190)continue;
      const side=Math.sign(p.x-next.x);
      next.fuse={start:frame,due:frame+Math.round(distance/8),depth:depth+1,side,
        fromX:p.x-next.x+p.origin.x,fromY:p.origin.y,x:next.w*.41*side,y:-next.h*.76};
    }
  }
  function advance(d){
    while(d.clouds.length&&d.frame-d.clouds[0].start>=180)d.clouds.shift();
    // If a replay skips rendered frames, process pending contacts in order,
    // including fuses lit by an earlier contact within the same interval.
    for(;;){
      let next;
      for(const p of d.props){
        if(p.fuse&&p.fuse.due<=d.frame&&(!next||p.fuse.due<next.fuse.due))next=p;
      }
      if(!next)return;
      destroy(d,next,next.fuse.due,next.fuse.depth);
    }
  }
  function strike(d,p,source,x,y,power,tag,dx){
    if(!p.hp||p.seen.has(source))return;
    p.seen.add(source);
    p.hp=Math.max(0,p.hp-power);
    const pole=p.type==='lamp'&&y>p.y-140;
    p.hits.push({x:pole?0:clamp(x-p.x,-p.w*.4,p.w*.4),y:clamp(y-p.y,8-p.h,-8),frame:d.frame,tag,
      edge:pole?0:clamp(x-p.x,-p.w*.5,p.w*.5),height:clamp(y-p.y,-p.h,-3),face:Math.sign(dx||p.x-x)||1});
    if(!p.hp)destroy(d,p,d.frame);
  }
  // The passing carrier of a timed charge cannot set fuel alight before
  // its fuse. A non-physical pulse cannot leave a permanent hole.
  const inert=tag=>/^(smoke|tranq|emp|electric|cold|psychic|voice|bind|mist|swarm|decoy|puppet|snare|wire|drone|barricade)$/.test(tag);
  function trace(d,q,u,v,approach){
    const m=q.def||{},tag=m.tag||q.kind;
    if(m.fuse||inert(tag))return;
    const prev=d.shots.get(q),start=prev||approach;
    const x=start?.x??q.x-(q.vx||0),y=start?.y??q.y-(q.vy||0);
    for(const p of d.props){
      if(!p.hp||p.seen.has(q))continue;
      const t=cross(p,x,y,u,v,clamp(m.radius||4,2,20));
      if(t!==null)strike(d,p,q,x+(u-x)*t,y+(v-y)*t,/rail|rocket|explosive/.test(tag)?2:1,tag,u-x);
    }
    // A reflection moves the round to a new muzzle. Keep the end of the
    // incoming path separate from the start of its next visible segment.
    const last=prev||{};
    last.x=q.x;last.y=q.y;last.frame=d.frame;last.age=q.age;last.reflections=q.reflections;
    if(!prev&&!q.dead)d.shots.set(q,last);
  }
  function land(d,x,face,power,kind,time){
    if(!Number.isFinite(x+time)||d.frame-time>=24)return;
    d.landings.push({x,face,power,kind,time,surface:d.surface});
    if(d.landings.length>6)d.landings.shift();
  }
  function landings(s){
    const d=matches.get(s);
    if(d&&d.frame===s.frame&&d.landings.length)return d.landings;
  }
  // Free jumps do not strike props, trigger a blast, or count as hit reactions.
  // Read the input accepted by the engine, never an inferred upward velocity
  // (an attack can lift its owner, and team members may share a slot).
  function jumped(s,p){
    if(p!==s.a&&p!==s.b)return false;
    const events=s.events;
    for(let i=(events?.length||0)-1;i>=0&&events[i].frame===s.frame;i--){
      if(events[i].type==='jump'&&events[i].actor===p.slot)return true;
    }
    return false;
  }
  function jumps(s){
    const d=matches.get(s);
    if(d&&d.frame===s.frame&&d.jumps.length)return d.jumps;
  }
  // Some standing cells carry an outline instead of an articulated rig.
  // Intersect it just above ground and admit only two distinct soles. Cache
  // by cell, not by player: the same bitmap can face either way on screen.
  const soles=new WeakMap();
  function solePair(frame){
    const path=frame?.clipPolygon;
    if(!path?.length||!frame.pivot||!frame.rect)return;
    if(soles.has(frame))return soles.get(frame);
    const y=frame.pivot[1]-.04,width=frame.rect[2]*200/frame.rect[3],hits=[];
    for(let i=0,j=path.length-1;i<path.length;j=i++){
      const a=path[j],b=path[i];
      if((a[1]<=y)!==(b[1]<=y))hits.push(100+width*(a[0]-.5+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])));
    }
    hits.sort((a,b)=>a-b);
    const pair=[];
    for(let i=1;i<hits.length;i+=2){
      const size=hits[i]-hits[i-1];
      if(size>=5&&size<=64)pair.push((hits[i]+hits[i-1])*.5);
    }
    const origin=100+(frame.pivot[0]-.5)*width;
    const value=pair.length===2&&pair[1]-pair[0]>13&&pair[0]<=origin+7&&pair[1]>=origin-7?pair:null;
    soles.set(frame,value);
    return value;
  }
  // Composite machines have an independent sheet per facing. The whole
  // image can be much wider than its undercarriage, especially with a tool
  // extended. Measure only grounded parts in the neutral mounting once.
  const supports=new WeakMap();
  function chassis(id){
    const art=root.CQC_MACHINE_PARTS_CATALOG,parts=root.CQC_MACHINE_PARTS,geometry=root.CQC_PASS28_MACHINE_GEOMETRY;
    const raw=art?.machines?.find(m=>m.id===id);
    if(!raw||!geometry?.bounds||!parts?.normalizeCatalog||!root.CQC_PASS18_MACHINES?.bounds)return;
    if(supports.has(raw))return supports.get(raw);
    const pads=raw.parts.filter(p=>/_(foot|foot_other|wheel|paw)$/.test(p.id));
    if(!pads.length){supports.set(raw,null);return;}
    const rig=parts.normalizeCatalog({schema:art.schema,machines:[raw]}).get(id);
    const base=root.CQC_PASS18_MACHINES.bounds(id);
    let lo=Infinity,hi=-Infinity,rolling=false;
    for(const pad of pads){
      const cell=rig.parts.find(p=>p.id===pad.id);
      const box=geometry.bounds({...rig,paintOrder:[cell]},parts);
      if(!box||box.bottom<base.bottom-.06*base.height)continue;
      const wheel=pad.id.endsWith('_wheel');
      const u=(box.left+box.width*.5-base.left-base.width*.5)/base.height;
      const rim=wheel?box.width*.22/base.height:0;
      lo=Math.min(lo,u-rim);hi=Math.max(hi,u+rim);rolling||=wheel;
    }
    const value=lo<hi?{lo,hi,rolling}:null;
    supports.set(raw,value);
    return value;
  }
  // Standing contacts in the 200-unit coordinate system of the costume.
  // No air pose, render history, camera zoom or decoded bitmap is involved.
  function impulse(d,p,x,lift,speed){
    if(!p.f||!Number.isFinite(x+speed)||p.buffs?.cloak)return;
    const f=p.f,face=p.face||1;
    const entry=root.CQC_COMBAT_SPRITES?.getEntry?.(f.uid,f);
    const opposite=entry&&face!==entry.facing&&entry.oppositeActions;
    let profile=root.CQC_APPUIS?.get(f.uid+':'+(f.costume??'original'));
    if(opposite&&profile?.opposite)profile=profile.opposite;
    const rig=profile?.rig,detail=rig?.[6],drive=detail?.propulse;
    const native=root.CQC_PASS19_VERSUS_SPATIAL?.machineBounds?.(p);
    const engine=root.CQC_PASS18_MACHINE_DATA?.states?.[native?.machine]?.kind;
    const hovering=!!(drive?.eye||drive?.wings||engine==='pod'||engine==='authored_vr'||
      f.visual?.species==='bird'||f.visual?.outfit==='hologram'||
      !rig&&!native&&(f.uid==='pass19__slider_mgr'||f.uid==='core__cunningham'));
    const mount=native&&chassis(native.machine);
    const rolling=!!(mount?.rolling||!rig&&f.uid==='core__fatman'||drive?.wheel||drive?.tyres||detail?.skates||detail?.metal?.legs?.some(l=>l.axles));
    const mechanical=!!(native||drive||detail?.metal||f.visual?.kind==='machine'||f.combat?.passive?.machine);
    const height=1.12*(root.CQC_PASS19_WORLD_SCALE?.height?.(f)?.pixels||entry?.displayHeight||260);
    let lo=Infinity,hi=-Infinity;
    function support(u){
      if(Number.isFinite(u)){lo=Math.min(lo,u);hi=Math.max(hi,u);}
    }
    const actions=opposite||entry?.actions;
    let frame=actions?.walk?.frames?.[0];
    if(!native&&rig){
      if(detail?.metal)for(const leg of detail.metal.legs)support(leg.step[2]);
      else if(detail?.fauna)for(const leg of detail.fauna[5])support(leg[3]);
      else if(drive?.talon)for(const leg of drive.talon.legs)support(leg.stride[1]);
      else if(drive?.walker)for(const leg of drive.walker)support(leg[2]);
      else if(drive?.tyres)for(const tyre of drive.tyres)support(tyre[0]);
      else if(drive?.wheel){
        support(drive.wheel[0]);
        for(const caster of drive.casters||[])support(caster[0]);
      }else if(rig[5])for(const leg of rig[5])support(leg[4]);
    }else if(!native&&!hovering){
      if(lift||Math.abs(p.vx)<=.5||!frame)frame=actions?.idle?.frames?.[0];
      const pair=solePair(frame);
      if(pair){lo=pair[0];hi=pair[1];}
    }
    let center=x,span;
    if(mount){
      center+=height*(mount.lo+mount.hi)*.5;
      span=height*(mount.hi-mount.lo)*.5;
    }else if(lo<hi){
      const rect=profile?.rect||frame.rect,w=rect[2],h=rect[3];
      const registered=frame?.rect&&(!profile||frame.sha256===profile.sha&&rect.every((v,i)=>frame.rect[i]===v));
      const base=registered&&(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight);
      const unit=height*h/(base||h)/200;
      const sign=face!==(entry?.facing??1)&&(!opposite||frame?.reflected)?-1:1;
      const pivot=registered&&frame.pivot?(frame.pivot[0]-.5)*200*w/h:0;
      center+=sign*unit*((lo+hi)*.5-100-pivot);
      span=(hi-lo)*.5*unit;
    }else{
      // No registered sole: use the stable body width, never an extended gun.
      const body=root.CQCCombat048Pass8?.box?.(p);
      if(body)center+=body.x+body.w*.5-p.x;
      span=native?(native.right-native.left)*.19:(body?.w||height*.33)*.43;
    }
    span=clamp(span,height*.035,height*(mechanical||detail?.fauna ? .64 : .3));
    const drift=clamp((p.vx||0)/5,-1,1);
    const force=clamp(speed/12,.55,1.12)*clamp(Math.sqrt(height/250),.72,1.45);
    const power=force*(mechanical?1.12:1)*(rolling?.86:hovering?.7:1);
    d.jumps.push({actor:p,time:d.frame,duration:lift?16:22,x,left:center-span,right:center+span,lift,drift,
      power,rolling,mechanical,hovering,surface:d.surface,weather:d.weather});
    if(d.jumps.length>6)d.jumps.shift();
  }
  // Follow each actor through all simulated steps, including those between
  // paints. A fresh air hit replaces the pending voluntary landing.
  function follow(d,s,p){
    let a=d.air.get(p);
    if(a&&(a.round!==d.round||d.frame-a.frame>1)){d.air.delete(p);a=null;}
    if(a?.frame===d.frame)return;
    if(!p.onGround&&p.hit>0&&p.lastHit===d.frame){
      d.air.set(p,{frame:d.frame,round:d.round,face:Math.sign(p.vx)||1,top:p.y});
      return;
    }
    if(!a&&!p.onGround&&p.vy<0&&jumped(s,p)){
      const foot=d.feet.get(p);
      const x=foot?.round===d.round&&foot.frame===d.frame-1?foot.x:p.x-p.vx;
      impulse(d,p,x,true,-p.vy);
      d.air.set(p,{frame:d.frame,round:d.round,free:true,top:p.y,y:p.y,speed:0});
      return;
    }
    if(a){
      // A decisive hit freezes simulation height during the visible fall.
      const ending=s.phase==='roundEnd'&&!p.onGround&&root.CQC_RITUELS_MATCH?.fallY;
      const y=ending?ending(p,90-s.phaseT,false):p.y;
      if(p.onGround||ending&&y===floor){
        d.air.delete(p);
        if(y===floor&&a.top<floor-8){
          if(a.free)impulse(d,p,p.x,false,Math.max(a.speed,floor-a.y));
          else land(d,p.x,a.face,clamp((floor-a.top)/46,.48,1.3),'drop',d.frame);
        }
      }else{
        a.frame=d.frame;a.top=Math.min(a.top,y);
        if(a.free)a.speed=Math.max(0,y-a.y);
        a.y=y;
      }
    }
    if(p.onGround){
      let foot=d.feet.get(p);
      if(!foot){foot={};d.feet.set(p,foot);}
      foot.x=p.x;foot.frame=d.frame;foot.round=d.round;
    }
  }
  function record(s,stage=s.stage){
    const d=world(s,stage),engine=root.CQCCombat048Pass8;
    advance(d);
    const actors=engine?.onField?.(s)||[s.a,s.b];
    for(let i=d.jumps.length-1;i>=0;i--)if(d.frame-d.jumps[i].time>=d.jumps[i].duration)d.jumps.splice(i,1);
    for(let i=d.landings.length-1;i>=0;i--)if(d.frame-d.landings[i].time>=24)d.landings.splice(i,1);
    for(const actor of actors){
      if(actor)follow(d,s,actor);
      const a=actor?.attack,m=a?.def;
      if(!m||m.kind!=='melee'||a.t<m.startup||a.t>=m.startup+m.active||m.level==='throw'||actor.hit||actor.life<=0)continue;
      const b=engine?.hitbox?.(actor);
      if(!b)continue;
      for(const p of d.props){
        if(!p.hp||p.seen.has(a)||b.x>p.x+p.w/2||b.x+b.w<p.x-p.w/2||b.y>p.y||b.y+b.h<p.y-p.h)continue;
        const x=actor.face<0?b.x+b.w:b.x;
        const y=root.CQC_IMPACTS?.line?.(b,m)??b.y+b.h/2;
        strike(d,p,a,x,y,m.tag==='impact'||m.tag==='hammer'?2:1,m.tag,actor.face);
      }
    }
    for(const q of s.projectiles||[]){
      if(q.dead||q.delay>0||q.age===0||q.life<=0||!Number.isFinite(q.x+q.y))continue;
      const last=d.shots.get(q);
      if(last?.frame===d.frame&&last.age===q.age&&last.x===q.x&&last.y===q.y)continue;
      if(q.def?.homing)root.CQC_PROJECTILE_FLIGHT?.guided?.(q);
      if(q.reflections&&q.reflections!==last?.reflections){
        const ring=s.fx?.find(f=>f.kind==='ring'&&f.t===f.max&&root.CQC_IMPACTS?.round?.(f)===q);
        const point=ring&&root.CQC_IMPACTS.point(ring);
        if(point?.kind==='reflect'){
          trace(d,q,point.x,point.y,point.approach);
          d.contacts.add(ring);
          continue;
        }
      }
      trace(d,q,q.x,q.y);
    }
    for(const f of s.fx||[]){
      const stopped=f.kind==='ring'&&f.t===f.max&&root.CQC_IMPACTS?.round?.(f)?.dead;
      if((!stopped&&f.kind!=='blast'&&f.kind!=='hit'&&f.kind!=='guard')||f.t<=0||d.contacts.has(f))continue;
      d.contacts.add(f);
      const point=root.CQC_IMPACTS?.point(f)||f;
      if(point.secondary||point.device||inert(f.tag)||!Number.isFinite(point.x+point.y))continue;
      const blast=f.kind==='blast'||point.detonation;
      const q=point.projectile&&root.CQC_IMPACTS?.round?.(f);
      // The final clipped segment replaces the old radius around the torso.
      // Keep using q as the key if the same round already crossed this prop.
      if(q?.dead)trace(d,q,point.x,point.y);
      if(f.kind==='guard'||(q&&!blast))continue;
      const {x:u,y:v}=point;
      if(blast){
        if(Math.abs(floor-v)<175)mark(d,u,47);
        // A fireball may outlive the simulation's flash. Co-located bursts
        // share one plume. Cold, electronic and psychic attacks stay cold.
        if(/^(rocket|fire|explosive|grenade|missile|napalm|bomb|volatile|mine)$/.test(f.tag)&&
            !d.clouds.some(b=>d.frame-b.start<8&&Math.abs(u-b.x)+Math.abs(v-b.y)<48)){
          d.clouds.push({x:u,y:v,start:d.frame});
          if(d.clouds.length>6)d.clouds.shift();
          if(point.ground)land(d,u,point.face||1,point.ground.power,'blast',d.frame-(f.max-f.t)+point.ground.delay);
        }
      }else if(point.toss&&point.floor===floor){
        // The grip is at the original overlap. The skid is at the displaced feet.
        land(d,f.x,point.face,point.power,'skid',d.frame-(f.max-f.t));
        continue;
      }
      for(const p of d.props){
        if(!p.hp||p.seen.has(f))continue;
        const x=clamp(u,p.x-p.w/2,p.x+p.w/2),y=clamp(v,p.y-p.h,p.y);
        // Fuel ignition requires the pressure front to reach the contents.
        // An edge alone may be in range when a neighbouring drum explodes.
        const dist=blast&&p.fuel?Math.hypot(u-p.x,v-(p.y-p.h*.5)):Math.hypot(u-x,v-y);
        if(dist>(blast?126:15))continue;
        // A hit effect is often the second representation of a contact.
        if(!blast&&(p.hits.some(h=>h.frame===d.frame&&h.tag===f.tag)||
          actors.some(a=>a?.attack?.def?.tag===f.tag&&p.seen.has(a?.attack)))){
          p.seen.add(f);continue;
        }
        strike(d,p,f,x,y,blast?3:1,f.tag,p.x-u||point.face);
      }
    }
    // Expired rounds disappear from the live list after their last step.
    // A cancelled shot has not advanced. A stamped contact already supplied
    // its shortened path above. Neither may leave another mark behind it.
    if(d.live)for(const q of d.live){
      if(!q.dead)continue;
      const last=d.shots.get(q);
      if(last?.frame===d.frame-1&&last.age+1===q.age&&Number.isFinite(q.x+q.y))trace(d,q,q.x,q.y);
    }
    d.live=s.projectiles;
  }
  function lamps(s,view,stage=s?.stage){
    if(!s||!view)return [];
    const d=world(s,stage),lamp=d.props.find(p=>p.type==='lamp'&&p.hp);
    if(!lamp)return [];
    return [{x:view.toX(lamp.x),y:view.toY(lamp.y-lensHeight()),dx:.6,dy:.8,color:d.color.slice()}];
  }
  // Only for the reflected-light term. Neither the simulation's FX list
  // nor the six direct light slots are consumed by decorative sources.
  function reflectors(s,view){
    const d=matches.get(s),out=[];
    if(!d||!view)return out;
    for(const p of d.props){
      const z=view.zoom||1;
      if(p.type==='lamp'&&p.hp)out.push({x:view.toX(p.x),y:view.toY(p.y-lensHeight()),radius:460*z,color:d.color.slice(),intensity:.65,lamp:true});
      if(!p.fuel||p.hp||view.noFlash||view.reducedMotion)continue;
      const age=d.frame-p.brokenAt,t=age/36,spread=Math.max(0,1-age/8);
      if(t>0&&t<1)out.push({x:view.toX(p.x+p.origin.x*spread),
        y:view.toY(p.y+p.origin.y*spread-p.h*.52*(1-spread)),radius:310*z,color:fire.slice(),
        intensity:Math.min(1,t*6)*(1-t)*(1-t)});
    }
    return out;
  }
  function surface(s){
    const d=matches.get(s);
    if(d&&d.frame===s.frame)return d.surface;
  }
  // Snapshot only this simulation tick. The sound mixer never receives
  // a mutable prop, schedules a fuse, or consumes the renderer's contacts.
  function sounds(s){
    const d=matches.get(s);
    if(!d||d.frame!==s.frame)return;
    let out;
    for(const p of d.props){
      const age=d.frame-p.brokenAt,hit=p.hits.at(-1);
      const {type,material}=p;
      if(age===0){
        // The pressure test uses the centre of the reservoir. Its skin
        // or the fuse facing its neighbour is what we hear tearing open.
        (out||=[]).push({x:p.x+(p.origin?.x||0),centre:p.x,type,material,kind:p.fuel?'fuel':'break'});
      }else if(p.hp&&hit?.frame===d.frame){
        (out||=[]).push({x:p.x+(hit.edge??hit.x),type,material,kind:'dent'});
      }else if(age>0&&age<90&&material!=='grid'){
        // Piece zero is present even at low quality. Its contact is the
        // same one used for spray, before the short bounce.
        const f=fragmentPlan(p,0);
        if(age===Math.ceil(f.land))(out||=[]).push({x:p.x+f.impact,type,material,glass:f.glass,kind:'drop'});
      }
    }
    return out;
  }
  function status(s){
    const d=matches.get(s);
    if(!d)return {props:[],broken:0,marks:0,clouds:0,pending:0,chained:0};
    const props=d.props.map(({type,x,y,w,h,hp,max,material,brokenAt,fuel,fuse,depth})=>
      ({type,x,y,w,h,hp,max,material,brokenAt,fuel:!!fuel,due:fuse?.due,depth:depth||0}));
    return {props,broken:props.filter(p=>!p.hp).length,marks:d.marks.length,clouds:d.clouds.length,
      pending:props.filter(p=>p.due!=null).length,chained:props.filter(p=>p.depth>0).length};
  }

  function line(c,x,y,u,v,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function shadow(c,x,y,w,h,ink){
    c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  function footprint(c,p,settings,wet){
    if(wet&&settings.reflections){
      // Only the bottom half survives the rough floor. Sample the stored
      // bitmap, never the main canvas, and never mirror an intact wreck.
      const tile=p.hp?art[p.type==='crate'?p.material:p.type]:p.type==='lamp'?art.broken:null;
      if(tile){
        const n=settings.quality===2?1:3;
        const step=tile.height*.5/n,h=p.h*.18/n;
        c.save();c.scale(1,-1);
        for(let i=0;i<n;i++){
          c.globalAlpha=n===1?.13:.26-i*.105;
          c.drawImage(tile,0,tile.height-(i+1)*step,tile.width,step,
            -p.w/2-(i===1?1.5:0),-(i+1)*h,p.w,h);
        }
        c.restore();
      }
    }
    c.save();c.translate(0,1);c.scale(p.w*.78,10);
    const contact=c.createRadialGradient(0,0,0,0,0,1);
    contact.addColorStop(0,'#04080ad6');contact.addColorStop(.52,'#04080a97');contact.addColorStop(1,'#04080a00');
    c.fillStyle=contact;c.fillRect(-1,-1,2,2);c.restore();
  }
  // Reflect a narrow field of the already painted action layer. The HUD
  // and stage are absent, and no canvas readback is needed for the mirror.
  function mirror(c,p,r,x,y,w,h,opacity){
    if(!r)return;
    c.save();
    c.beginPath();c.rect(x,y,w,h);c.clip();
    const cx=r.view.toX(p.x),cy=r.view.toY(p.y),z=r.view.zoom||1;
    if(r.action){
      c.save();c.globalAlpha=opacity;
      c.translate(x+w,y);c.scale(-1,1);
      c.drawImage(r.action,cx-365*z,cy-325*z,730*z,325*z,0,0,w,h);
      c.restore();
    }
    // Curved or polished metal concentrates the nearest light in a narrow
    // highlight. Its horizontal position changes with the reflected source.
    c.globalCompositeOperation='lighter';
    for(const light of r.lights){
      if(light.lamp&&p.type==='lamp')continue;
      const dx=light.x-cx,dy=light.y-(cy+(p.type==='lamp'?-lensHeight():y+h*.5)*z);
      const falloff=1-(dx*dx+dy*dy)/(light.radius*light.radius);
      if(falloff<=0)continue;
      c.globalAlpha=opacity*light.intensity*falloff;
      const u=x+w*(.5-.46*dx/light.radius);
      const ink='rgb('+light.color.map(v=>Math.round(v*255)).join(',')+')';
      line(c,u-1,y+h,u+3,y,ink,w*.19);
      line(c,u+1,y+h,u+5,y,ink,1.7);
    }
    c.restore();
  }
  function hazard(c,x,y){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);
    c.fillStyle='#24282a';c.fillRect(-10,-10,20,20);
    c.fillStyle='#e49d42';c.fillRect(-8,-8,16,16);
    c.rotate(-Math.PI/4);line(c,0,-6,0,2,'#262125',3);
    shadow(c,0,5,1.5,1.5,'#262125');c.restore();
  }
  function drum(c,p,r){
    const h=p.h,w=p.w;
    if(art.drum){
      c.drawImage(art.drum,-w/2,-h,w,h);
      mirror(c,p,r,5-w/2,-h+13,w-10,h-20,.2);
      return;
    }
    const finish=c.createLinearGradient(-w/2,0,w/2,0);
    for(const [x,color] of [[0,'#2c201e'],[.24,'#7c3d30'],[.4,'#a35540'],[.84,'#532c27'],[1,'#291c1f']]){
      finish.addColorStop(x,color);
    }
    c.fillStyle=finish;c.fillRect(-w/2,-h+4,w,h-8);
    shadow(c,0,-h+4,w/2,5,'#754033');shadow(c,0,-h+3,w*.42,3,'#462524');
    shadow(c,11,-h+3,4,2,'#9b795a');
    shadow(c,0,-4,w/2,4,'#382421');
    mirror(c,p,r,2-w/2,-h+6,w-4,h-12,.3);
    for(const y of [-7,-h*.29,-h*.72,9-h]){
      line(c,-w/2,y,w/2,y,'#2c2927',5);line(c,-w/2+2,y-2,w/2-2,y-2,'#9b7460',1.8);
    }
    hazard(c,0,-h*.5);
  }
  function crate(c,p,d,r){
    const wood=p.material==='wood',grid=p.material==='grid',w=p.w,h=p.h,l=-w/2;
    const tile=art[p.material];
    if(tile){
      c.drawImage(tile,l,-h,w,h);
      if(!wood)mirror(c,p,r,l+13,-h*.64,w-26,h*.5,.17);
      if(p.fuel)hazard(c,0,-h*.34);
      if(d.snow)for(let i=0;i<10;i++)shadow(c,l+11+i*(w-22)/9,-h+4,10,3+i%3,'#cadbe1');
      return;
    }
    const edge=grid?'#59c9ce':wood?'#af8654':'#778078';
    const panel=c.createLinearGradient(0,-h,0,0);
    panel.addColorStop(0,grid?'#154055':wood?'#876237':'#47564e');
    panel.addColorStop(1,grid?'#132532':wood?'#442e1b':'#1c2929');
    c.fillStyle=panel;c.fillRect(l,-h+6,w,h-6);
    c.fillStyle=wood?'#9a7244':grid?'#477e85':'#546361';
    c.beginPath();c.moveTo(l,-h+7);c.lineTo(l+9,-h);c.lineTo(-l-9,-h);
    c.lineTo(-l,-h+7);c.closePath();c.fill();
    for(let i=1;i<6;i++)line(c,l,-h*i/6,-l,-h*i/6,'#08101189',2);
    for(const x of [l+5,-l-6]){
      line(c,x,-h+7,x,0,'#1b2320',10);line(c,x-1,-h+7,x-1,0,edge,4);
      for(const y of [-h+12,-11])shadow(c,x,y,2,2,'#141914');
    }
    for(const y of [-h+9,-5])line(c,l,y,-l,y,edge,6);
    if(wood){
      for(const dir of [-1,1])line(c,dir*(l+9),-8,-dir*(l+9),-h+7,edge,6);
    }else{
      if(!grid)mirror(c,p,r,l+8,-h+12,w-16,h-20,.2);
      for(const x of [l+20,-l-25]){
        c.fillStyle='#192327';c.fillRect(x,-h+6,7,h-11);
        c.fillStyle=edge;c.fillRect(x-2,-h+13,11,8);
        line(c,x,-h+18,x+7,-h+18,'#252b2a',3);
        line(c,x,-h+14,x+7,-h+14,'#bec9bb',1);
      }
      c.fillStyle='#172321';c.fillRect(-18,-h+20,36,7);
      line(c,-18,-h+28,18,-h+28,edge,1);
      c.fillStyle='#c1bd90';c.font='bold 10px monospace';c.textAlign='center';
      if(p.fuel)hazard(c,0,-h*.51);
      else c.fillText(d.dock?'D-04':grid?'VR':'A-17',0,-h*.5);
      for(let i=0;i<5;i++)line(c,-19+i*8,-23,-14+i*8,-32,d.dock?'#d6a53f':edge,4);
    }
    // Chipped lower edges and an uneven snow cap follow the lid.
    for(let i=0;i<11;i++){
      const x=l+5+((i*37)%(w-14)),y=-4-i%3;
      line(c,x,y,x+2+i%4,y-1,i%2?'#2126199c':'#dcd3af82',1);
    }
    if(d.snow)for(let i=0;i<10;i++)shadow(c,l+11+i*(w-22)/9,-h+4,10,3+i%3,'#cadbe1');
  }
  function lamp(c,p,d,muted,r){
    const tile=p.hp?art.lamp:art.broken;
    if(tile){
      // The broken yoke has lost the light itself and sits below the lens.
      const h=p.hp?p.h:p.h-22;
      c.drawImage(tile,-p.w/2,-h,p.w,h);
      if(!p.hp)return;
      mirror(c,p,r,-18,-172,35,22,.55);
      if(!muted){
        const rgb=d.color.map(n=>Math.round(n*255)).join(',');
        const glow=c.createRadialGradient(0,-161,0,0,-161,51);
        glow.addColorStop(0,'rgba('+rgb+',.42)');glow.addColorStop(1,'rgba('+rgb+',0)');
        c.fillStyle=glow;c.fillRect(-51,-212,102,102);
      }
      return;
    }
    c.strokeStyle='#101616';c.lineWidth=3;c.beginPath();c.moveTo(-7,-135);
    c.bezierCurveTo(-31,-126,-6,-49,-8,-14);c.bezierCurveTo(-12,6,-55,-12,-62,0);c.stroke();
    for(const x of [-32,32]){
      line(c,0,-68,x,-3,'#151d22',8);line(c,0,-68,x,-3,'#626968',3);
      c.fillStyle='#162025';c.fillRect(x-5,-5,11,5);
    }
    line(c,0,-3,0,-144,'#162025',10);line(c,-2,-3,-2,-144,'#778184',2);
    c.fillStyle='#bc8b38';c.fillRect(-8,-98,16,12);
    c.fillStyle='#1a2021';c.fillRect(-13,-144,26,12);
    shadow(c,0,-138,4,4,'#757e7d');
    for(let i=0;i<3;i++)line(c,-7+i*5,-88,-3+i*5,-96,'#352f22',2);
    if(!p.hp)return;
    const rgb=d.color.map(n=>Math.round(n*255)).join(',');
    c.save();c.translate(0,-158);c.rotate(.19);
    c.fillStyle='#222a2e';c.fillRect(-34,-20,68,40);
    c.fillStyle='#495358';c.fillRect(-30,-18,60,35);
    c.fillStyle='#10171c';c.fillRect(-27,-15,54,30);
    c.fillStyle='rgb('+rgb+')';c.fillRect(-23,-11,46,22);
    mirror(c,p,r,-23,-11,46,22,.46);
    for(let x=-15;x<=18;x+=9)line(c,x,-12,x,12,'#27303373',2);
    if(!muted){
      const glow=c.createRadialGradient(0,0,0,0,0,51);
      glow.addColorStop(0,'rgba('+rgb+',.42)');glow.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=glow;c.fillRect(-51,-51,102,102);
    }
    c.restore();
  }
  // Articulations are specified in the unscaled coordinates of each cell.
  // The actual bitmaps can be cached at a lower resolution on mobile.
  function band(c,tile,w,h,top,bottom){
    const scale=tile.height/h;
    c.drawImage(tile,0,top*scale,tile.width,(bottom-top)*scale,0,top,w,bottom-top);
  }
  function handwheel(c,p,t,fall){
    const tile=art.valve;
    if(p.hp===p.max){c.drawImage(tile,-p.w/2,-p.h,p.w,p.h);return;}
    c.save();c.translate(-p.w/2,-p.h);c.scale(p.w/281,p.h/601);
    if(p.hp){
      band(c,tile,281,601,0,198);
      // Move only the face of the dial. The housing stays on the pipe.
      c.save();c.translate(143,66);c.rotate(t*1.82);
      c.beginPath();c.arc(0,0,43,0,Math.PI*2);c.clip();
      c.drawImage(tile,-143,-66,281,601);c.restore();
    }
    // Continue the pipe behind the spokes using its exposed lower section.
    const y=p.hp?196:379;
    c.drawImage(tile,78*tile.width/281,488*tile.height/601,126*tile.width/281,20*tile.height/601,
      78,y,126,491-y);
    band(c,tile,281,601,489,601);
    if(!p.hp){
      shadow(c,141,y,63,12,'#939799');shadow(c,141,y-1,52,9,'#171a1d');
    }
    // Clip out the fixed pipe behind the six spokes before rotating.
    c.translate(141-132*fall,343+193*fall);c.scale(1,1-.55*fall);
    c.rotate(t*2.7);
    c.beginPath();c.arc(0,0,144,0,Math.PI*2);
    c.moveTo(111,0);c.arc(0,0,111,Math.PI*2,0,true);
    c.moveTo(41,0);c.arc(0,0,41,0,Math.PI*2);
    for(let i=0;i<6;i++){c.rect(-10,-114,20,78);c.rotate(Math.PI/3);}
    c.clip();c.drawImage(tile,-141,-343,281,601);c.restore();
  }
  function cableDrum(c,p,fall,loose){
    const tile=art.reel;
    if(p.hp===p.max){c.drawImage(tile,-p.w/2,-p.h,p.w,p.h);return;}
    c.save();c.translate(-p.w/2,-p.h);c.scale(p.w/489,p.h/525);
    // The stand and the cable both stay on the ground as the drum falls.
    c.fillStyle='#342f28';c.fillRect(83,422,320,85);
    c.beginPath();c.rect(0,0,489,525);c.moveTo(490,243);
    c.arc(246,243,244,0,Math.PI*2);c.clip('evenodd');
    band(c,tile,489,525,410,525);c.restore();
    c.save();c.translate(-28*fall,-48+34*fall);c.scale(p.w/489,p.h/525*(1-fall*.68));
    c.rotate(-loose*.05);c.beginPath();c.arc(0,0,244,0,Math.PI*2);c.clip();
    c.drawImage(tile,-246,-243,489,525);c.restore();
  }
  function radio(c,p,d,fall,muted,r){
    const tile=art.relay,damaged=p.hp<p.max;
    c.save();c.translate(-p.w/2,-p.h);c.scale(p.w/317,p.h/609);
    // Hinge the cabinet at the bolted feet. The far corner meets the floor.
    if(fall){
      band(c,tile,317,609,442,609);
      c.translate(158,442);c.rotate(fall*1.65);c.translate(-158,-442);
      band(c,tile,317,609,0,442);
    }else c.drawImage(tile,0,0,317,609);
    if(p.hp){
      const phase=muted?0:d.frame*.036;
      const glow=damaged?'#ff9b47':p.material==='grid'?'#65ddff':'#8de1c5';
      c.fillStyle=damaged?'#78381b63':'#0e75655e';c.fillRect(61,184,200,116);
      for(let i=0;i<12;i++){
        const height=damaged?12:50+Math.sin(phase+i*.42)*29;
        line(c,78+i*15,285,78+i*15,285-height,glow,7);
      }
      shadow(c,damaged?161:78,341,8,8,glow);
    }
    c.restore();
    if(p.hp&&r)mirror(c,p,r,-20,-98,42,26,.27);
  }
  const stripe=[['#742617','#973622','#be4c2b','#dd7043','#e9915c'],['#988460','#af986d','#d5ba89','#e5cf9f','#f4e0b7']];
  function timber(c,x,y,u,v,width){
    const length=Math.hypot(u-x,v-y);
    c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
    const edge=c.createLinearGradient(0,-width/2,0,width/2);
    edge.addColorStop(0,'#2d2119');edge.addColorStop(.3,'#ac8254');
    edge.addColorStop(.52,'#825934');edge.addColorStop(1,'#36261e');
    line(c,0,0,length,0,edge,width);
    line(c,length*.08,-2,length*.73,-1,'#d7b89187',.8);
    line(c,length*.39,1,length*.94,1.3,'#21160f70',.9);
    c.restore();
  }
  function pennant(c,p,d,wind,fall,damaged){
    line(c,-34,-2,34,-2,'#262624',5);line(c,-34,-4,34,-4,'#84785e',1.2);
    timber(c,0,0,0,-43,12);
    for(const x of [-26,26]){
      timber(c,x,-3,0,-32,8);
      line(c,x-4,-3,x+4,-3,'#292622',5);shadow(c,x,-4,1.8,1.6,'#a8987e');
    }
    c.save();c.translate(0,-40);c.scale(d.side,1);c.rotate(-fall*1.93);
    timber(c,0,0,0,-109,8);
    for(const y of [-101,-82,-19,-14]){
      line(c,-5,y,5,y,'#2c2521',4);line(c,-4,y-1,4,y-1,'#b1aa8a',1.3);
    }
    // The hoist remains tied to the pole. Folds travel towards the loose
    // end, which frays on impact and collapses back onto the ground.
    const power=wind?clamp(Math.abs(wind.wind),.2,1.5):0;
    const phase=wind?d.frame*.079+.09*(wind.drift||0):0;
    const span=(damaged?25:44)*(1-.83*fall);
    const drop=8+(damaged?10:0)-4*power;
    const count=damaged?10:16;
    let x=2,y=-101,bottom=-81;
    for(let i=1;i<=count;i++){
      const u=i/count,angle=7*u-phase;
      const end=2+span*u,top=-101+u*(drop+power*4.5*Math.sin(angle));
      const seam=top+20-6*u+(damaged?Math.sin(i*3.8)*1.8:0);
      const tone=Math.round(2+1.85*Math.cos(angle));
      c.fillStyle=stripe[((i-1)>>2)%2][tone];c.beginPath();
      c.moveTo(x-.45,y);c.lineTo(end,top);c.lineTo(end,seam);c.lineTo(x-.45,bottom);c.closePath();c.fill();
      line(c,x,y,end,top,'#fff2c2a8',.8);line(c,x,bottom,end,seam,'#4d301893',1);
      x=end;y=top;bottom=seam;
    }
    if(damaged){
      line(c,x,y+1,x+6,y+5,'#c67547',1.7);
      line(c,x,bottom-5,x+4,bottom+1,'#dcc391',1.2);
    }
    if(d.snow&&p.hp)shadow(c,1,-109,6,2,'#d3e2e4');
    c.restore();
    shadow(c,0,-40,6,6,'#242525');shadow(c,0,-41,3,3,'#91836d');
  }
  function equipment(c,p,d,view,wind,r){
    const broken=!p.hp,damaged=p.hp<p.max;
    const age=broken?d.frame-p.brokenAt:damaged?d.frame-p.hits[0].frame:0;
    const t=damaged?(view.reducedMotion?1:clamp(age/32,0,1)):0;
    const bounce=!view.reducedMotion&&broken?clamp((age-32)/12,0,1):0;
    const fall=broken?t*t-.09*Math.sin(Math.PI*bounce)*(1-bounce):0;
    // Two quick hits can overlap. Finish unwinding the first impulse while
    // the second one starts, without jumping to its final angle or length.
    const twice=broken&&p.hits.length>1;
    const first=twice?(view.reducedMotion?1:clamp((d.frame-p.hits[0].frame)/32,0,1)):0;
    const muted=view.reducedMotion||view.noFlash;
    if(p.type==='vane'){
      pennant(c,p,d,wind,fall,damaged);
    }else if(p.type==='valve'){
      if(art.valve)return handwheel(c,p,t+first,fall);
      const top=broken?-38:-80;
      c.fillStyle='#192832';c.fillRect(-28,-11,56,11);
      for(const x of [-21,21])line(c,x,-3,x,-11,'#879193',4);
      line(c,0,-9,0,top,'#243138',32);line(c,-7,-9,-7,top,'#73868a',10);
      line(c,-7,-9,-7,top,'#9babad',3);line(c,7,-9,7,top,'#172730',5);
      for(const y of [-22,top]){
        line(c,-21,y,21,y,'#223033',9);line(c,-21,y-3,21,y-3,'#9b9784',2);
      }
      shadow(c,0,top-3,17,5,'#08151b');
      if(!broken){
        shadow(c,0,-88,15,15,'#142228');shadow(c,0,-88,11,11,'#c8d1bd');
        for(let i=0;i<7;i++){
          const x=Math.cos(i*.52),y=-Math.sin(i*.52);
          line(c,8*x,-88+8*y,10*x,-88+10*y,'#314243',1);
        }
        const angle=.76+(damaged?t*1.7:0);
        line(c,0,-88,Math.cos(angle)*9,-88-Math.sin(angle)*9,'#932e1d',2);
      }
      c.save();c.translate(-30*fall,-53+41*fall);c.scale(1,1-fall*.55);
      c.rotate((t+first)*2.7);
      for(let i=0;i<3;i++){c.rotate(Math.PI/3);line(c,-21,0,21,0,'#bf4830',4);}
      c.strokeStyle='#843121';c.lineWidth=7;c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.stroke();
      c.strokeStyle='#e8724c';c.lineWidth=2;c.stroke();
      shadow(c,0,0,6,6,'#49302e');shadow(c,0,-1,4,4,'#a79a8a');c.restore();
    }else if(p.type==='reel'){
      // The cable pays out a short length on the first hit and the rest
      // on failure. Leave the loose end on this patch of ground.
      const loose=broken?(twice?30*first+80*t:110*t):30*t;
      c.lineWidth=5;c.strokeStyle='#161c1d';c.beginPath();c.moveTo(20-28*fall,-42+28*fall);
      c.bezierCurveTo(45-28*fall,-38+34*fall,30,-5,51,-4);
      c.bezierCurveTo(66+loose*.3,-4,40+loose*.5,4,58+loose,1);c.stroke();
      line(c,55+loose,1,65+loose,1,'#797875',7);
      if(art.reel)return cableDrum(c,p,fall,loose);
      c.fillStyle='#232c30';c.fillRect(-42,-12,84,12);
      for(const x of [-38,38])line(c,x,-7,0,-53,'#796653',8);
      c.save();c.translate(-28*fall,-46+29*fall);c.scale(1,1-fall*.68);c.rotate(-loose*.05);
      shadow(c,0,0,43,43,'#242a2c');shadow(c,0,0,40,40,'#8e7451');
      for(let i=broken?2:damaged?3:4;i>=0;i--){
        const r=15+5*i;
        shadow(c,0,0,r+2,r+2,'#191a1c');shadow(c,0,0,r,r,'#3e4343');
        shadow(c,0,0,r-2,r-2,'#191a1c');
      }
      for(let i=0;i<3;i++){
        c.rotate(Math.PI/3);line(c,-40,0,40,0,'#6b5945',7);line(c,-40,-3,40,-3,'#b29673',1.3);
        for(const x of [-36,36])shadow(c,x,0,1.9,1.9,'#171c1b');
      }
      shadow(c,0,0,13,13,'#232a2c');shadow(c,0,0,7,7,'#8f876f');c.restore();
    }else{
      if(art.relay)return radio(c,p,d,fall,muted,r);
      const grid=p.material==='grid',edge=grid?'#47bcce':'#848f81';
      for(const x of [-23,23]){
        line(c,x,-3,x,-63,'#18282a',7);line(c,x-1,-3,x-1,-63,edge,2);
      }
      line(c,-31,-4,31,-4,'#1a2727',8);
      c.save();c.translate(0,-54);c.rotate(fall*1.8);
      line(c,-20,-35,-20,-81,edge,3);line(c,-25,-76,-15,-76,edge,3);
      c.fillStyle='#162324';c.fillRect(-33,-62,66,66);
      c.fillStyle=grid?'#135674':'#425451';c.fillRect(-30,-60,60,56);
      line(c,-29,-60,29,-60,edge,2);line(c,-27,-6,27,-6,edge,2);
      c.fillStyle='#091617';c.fillRect(-24,-52,48,31);
      if(!broken){
        const phase=muted?0:d.frame*.036;
        for(let i=0;i<10;i++){
          const height=damaged?3:10+Math.sin(phase+i*.42)*6;
          line(c,-19+i*4,-26,-19+i*4,-26-height,damaged?'#cb7e43':'#63d6bf',2);
        }
      }
      for(let i=0;i<4;i++)shadow(c,8+i*5,-14,1.8,1.8,broken?'#142d2a':edge);
      line(c,-21,-14,-8,-14,broken?'#19202a':damaged?'#bf5347':'#deb05e',4);
      c.restore();
      if(!broken&&r)mirror(c,p,r,-24,-106,48,31,.27);
    }
  }
  function chips(c,p,hit,age,muted,quality){
    const wood=p.material==='wood',grid=p.material==='grid';
    const ink=wood?'#ba8b57':muted?'#737977':grid?'#59b6be':p.type==='lamp'?'#addde4':'#ffc779';
    c.save();c.globalAlpha=1-age/16;
    for(let i=0;i<(quality===2?3:6);i++){
      const vx=hit.face*((i%3===0?1:-1)*(.9+i*.6)-.28),vy=1.5+(i*3%7)*.56;
      const x=hit.edge+vx*age,y=hit.height-vy*age+.21*age*age;
      if(y<-2)line(c,x,y,x-vx*1.6,Math.min(-2,y+(vy-.42*age)*1.6),ink,wood?2.8:1.6);
    }
    c.restore();
  }
  // Integrate an irregular density volume front-to-back. Each vertical
  // column also tracks light lost on its way down through the cloud.
  // Bake the four temperatures once, not once per particle or frame.
  const N=56,depth=16;
  let atlas,baking;
  function bakeCloud(rows=N){
    if(!baking){
      const sheet=root.document?.createElement('canvas');
      if(!sheet)return;
      sheet.width=N*4;sheet.height=N;
      const c=sheet.getContext('2d');
      if(!c?.createImageData||!c.putImageData)return;
      baking={c,sheet,pixels:c.createImageData(N*4,N),sky:new Float32Array(depth*N).fill(1),row:0};
    }
    const {c,sheet,pixels,sky,row}=baking,rgba=pixels.data;
    const end=Math.min(N,row+rows);
    for(let j=row;j<end;j++)for(let i=0;i<N;i++){
      const x=(i+.5)*2/N-1,y=(j+.5)*2/N-1;
      const u=x*x+y*y;
      if(u>=1)continue;
      let light=0,heat=0,a=0;
      for(let k=0;k<depth;k++){
        const z=(k+.5)*2/depth-1,r=u+z*z;
        if(r>=1)continue;
        const billow=.19*Math.sin(8*x-5*y+3*z)*Math.cos(8*y+5*z)
          +.1*Math.cos(17*x+12*y+6*z)+.045*Math.sin(29*y-11*x+17*z);
        const density=clamp((.69-r+billow)*1.9,0,1);
        const opacity=.31*density*(1-a),index=k*N+i;
        light+=opacity*sky[index];heat+=opacity*(1-r);
        sky[index]*=1-.19*density;a+=opacity;
      }
      if(!a)continue;
      light/=a;heat/=a;
      const gray=18+114*light;
      heat=clamp((heat-.18)*1.85,0,1);
      let out=4*(j*4*N+i);
      rgba[out]=gray;rgba[out+1]=gray*.94;rgba[out+2]=gray*.93;rgba[out+3]=a*255;
      out+=N*4;
      rgba[out]=138+heat*89;rgba[out+1]=70*light+35;rgba[out+2]=38*light+12;rgba[out+3]=a*255;
      out+=N*4;
      rgba[out]=156+heat*210;rgba[out+1]=23+heat*237;rgba[out+2]=4+heat**4*206;rgba[out+3]=a*255;
      out+=N*4;
      rgba[out]=138+108*light;rgba[out+1]=156+94*light;rgba[out+2]=186+68*light;rgba[out+3]=a*255;
    }
    baking.row=end;
    if(end<N)return;
    c.putImageData(pixels,0,0);
    baking=undefined;
    return sheet;
  }
  function puff(c,x,y,size,turn,tone,opacity){
    if(opacity<=0)return;
    c.globalAlpha=clamp(opacity,0,1);
    atlas??=bakeCloud();
    if(atlas){
      c.save();c.translate(x,y);c.rotate(turn);
      c.drawImage(atlas,tone*N,0,N,N,-size,-size,2*size,2*size);c.restore();
    }else shadow(c,x,y,size,size*.84,['#423f3b','#c16930','#ffb43d','#a9bcc4'][tone]);
  }
  function plume(c,age,height,seed,wind,view,settings,pressure=false){
    if(view.reducedMotion||age<0||age>=180)return;
    const t=age/180,fly=1-Math.exp(-age/9);
    const heat=pressure||view.noFlash?0:clamp((age+1)/6,0,1)*clamp(1-age/38,0,1);
    const drift=(wind?.travel(age)??.36*age)*.55;
    c.save();c.beginPath();c.rect(-450,-550,900,550+height);c.clip();
    const count=[12,9,6][settings.quality||0];
    if(heat){
      const r=60+fly*89;
      const glow=c.createRadialGradient(0,0,0,0,0,r);
      glow.addColorStop(0,'#ffb83c');glow.addColorStop(.51,'#ef5f24a6');glow.addColorStop(1,'#c6471200');
      c.fillStyle=glow;c.globalAlpha=heat*.85;c.fillRect(-r,-r,r*2,r*2);
    }
    for(let i=0;i<count;i++){
      const phase=seed+i*2.4;
      const spread=pressure?14:35+19*Math.sin(i*4.6)+35*t;
      const x=Math.sin(phase)*spread*fly+drift+24*Math.sin(.04*age+phase)*t;
      const y=-fly*(pressure?17:19+34*Math.cos(phase))-age*(.39+(i%7)*.21);
      const size=(pressure?13:18)+fly*(pressure?7:12)+(i%5)*3+t*(pressure?31:51);
      const turn=Math.cos(phase)*(.28+.008*age);
      const alpha=clamp(age/8,0,1)*(1-t)*(1-t)*(pressure?.42:.72);
      puff(c,x,y,size,turn,pressure?3:0,alpha);
      if(heat&&i%2===0)puff(c,x,y+12,size*.9,-turn,1,alpha*heat);
    }
    if(heat){
      for(let i=0;i<count/2;i++){
        const phase=2.4*i+seed,spin=(i%2?1:-1)*.063*age;
        const x=fly*((32+i*3)*Math.sin(phase)+drift*.5);
        const y=-fly*(16+28*Math.cos(phase))-age*(.49+i*.13);
        puff(c,x,y,14+(13+19*Math.abs(Math.sin(phase)))*fly,spin,2,heat);
        if(i%2)puff(c,x*.6,y*.5,19+fly*16,-spin,2,heat*.93);
      }
      c.globalAlpha=heat;
      if(settings.spray)for(let i=0;i<count+5;i++){
        const angle=i*2.4+seed,v=4.5+(i*7%11)*.52;
        const vx=Math.sin(angle)*v,vy=Math.cos(angle)*v-2.6;
        const x=vx*age+drift*.5,y=vy*age+.13*age*age;
        line(c,x,y,x-vx*2,y-2*(vy+.26*age),'#ee6d27',2.4);
        line(c,x,y,x-vx,y-(vy+.26*age),'#fff4c4',1.1);
      }
    }
    c.restore();
  }
  // Soft silhouettes for the classic tier. Reuse four small gradients
  // without warming the full smoke volume on a mobile device.
  const hazeTiles=new Map();
  function haze(c,x,y,w,h,ink){
    let tile=hazeTiles.get(ink);
    if(!tile){
      tile=root.document?.createElement?.('canvas');
      const brush=tile?.getContext('2d');
      if(!brush?.createRadialGradient||!brush.fillRect)return shadow(c,x,y,w,h,ink);
      tile.width=tile.height=32;
      const g=brush.createRadialGradient(16,16,0,16,16,16);
      g.addColorStop(0,ink);g.addColorStop(.52,ink+'bc');g.addColorStop(1,ink+'00');
      brush.fillStyle=g;brush.fillRect(0,0,32,32);hazeTiles.set(ink,tile);
    }
    c.drawImage(tile,x-w,y-h,w*2,h*2);
  }
  function combustion(c,p,d,view,settings,wind){
    if(!p.fuel||view.reducedMotion)return;
    const fuse=p.fuse,{quality}=settings;
    if(!fuse&&p.hp)return;
    const age=d.frame-(fuse?fuse.start:p.brokenAt);
    if(age<0||age>=180)return;
    const spread=Math.max(0,1-age/8);
    const x=fuse?fuse.x:p.origin.x*spread;
    const y=fuse?fuse.y:p.origin.y*spread-p.h*.52*(1-spread);
    if(settings.volumes&&!fuse){
      c.save();c.translate(x,y);
      plume(c,age,-y,p.x,wind,view,settings);
      c.restore();
      return;
    }
    if(age>=66)return;
    const t=age/66;
    c.save();c.beginPath();c.rect(-450,-550,900,550);c.clip();c.translate(x,y);
    if(fuse){
      // Follow the front from the previous rupture to the receiving wall.
      // Even with flashes disabled a short, dark smoke trail shows the path.
      const duration=fuse.due-fuse.start,progress=clamp(age/duration,0,1);
      const dx=fuse.fromX-x,dy=fuse.fromY-y,lift=clamp(Math.abs(dx)*1.48,150,240);
      c.translate(dx*(1-progress),(dy-lift*progress)*(1-progress));
      const tail=Math.min(3/duration,progress);
      const u=dx*tail,v=(dy+lift*(1-2*progress+tail))*tail;
      line(c,0,0,u,v,'#39251ded',6.6);
      line(c,0,0,u*.83,v*.83,view.noFlash?'#c19874':'#ec843d',3);
      if(age>0)shadow(c,0,0,4.2,3.8,view.noFlash?'#957356':'#ffce6d');
      if(!view.noFlash){
        const radius=7+22*progress;
        const glow=c.createRadialGradient(0,0,0,0,0,radius);
        glow.addColorStop(0,'#ffecac');glow.addColorStop(.21,'#fd9d36db');glow.addColorStop(1,'#e0430500');
        c.globalAlpha=.22+progress*.74;c.fillStyle=glow;
        c.fillRect(-radius,-radius,2*radius,2*radius);
        if(settings.spray)for(let i=0;i<(quality===2?3:6);i++){
          const life=(age+7*i)%12;
          if(life>age)continue;
          const back=life/duration;
          const vx=(.8+1.6*Math.sin(5.3*i))*fuse.side,vy=1.6+i*.64;
          const sx=dx*back+vx*life,sy=(dy+lift*(1-2*progress+back))*back-vy*life+.14*life*life;
          c.globalAlpha=.88*(1-life/12);
          line(c,sx,sy,sx-vx*2,sy+2*(vy-.28*life),i%2?'#e4681f':'#ffce70',1.7);
        }
      }
    }else if(!view.noFlash&&age<36){
      const r=30+87*Math.sqrt(age/36);
      const glow=c.createRadialGradient(0,0,0,0,0,r);
      glow.addColorStop(0,'#ffd472');glow.addColorStop(.36,'#ef7523d9');glow.addColorStop(1,'#b52f1000');
      c.globalAlpha=Math.min(1,(age+3)/6)*(1-age/36);
      c.fillStyle=glow;c.fillRect(-r,-r,r*2,r*2);
    }
    const drift=(wind?.travel?.(age)??age*.36)*.44;
    c.globalAlpha=Math.min(1,(age+1)/8)*(1-t)*(fuse?.18:.48);
    for(let i=0;i<(quality===2?3:6);i++){
      const r=(fuse?4:18)*(1+t*1.6);
      haze(c,Math.sin(i*7+p.x)*r*.9+drift,-age*(.65+i*.23),r,r*.83,i%2?'#312b28':'#534c47');
    }
    c.restore();
  }
  function wreck(c,p,d,view,settings){
    const drum=p.type==='drum',wood=p.material==='wood',grid=p.material==='grid';
    const a=p.w*.47,age=d.frame-p.brokenAt;
    const lip=drum?'#93634c':wood?'#bc905a':grid?'#59a2ac':'#8c8473';
    const finish=c.createLinearGradient(0,-29,0,0);
    finish.addColorStop(0,drum?'#793928':wood?'#705037':grid?'#214255':'#373d39');
    finish.addColorStop(1,'#111414');
    c.fillStyle=finish;c.beginPath();c.moveTo(-a,0);
    for(let i=0;i<=12;i++){
      const x=a*(i/6-1),y=-(i%2?7:13+((i*17+Math.floor(p.x))%15));
      c.lineTo(x,y);
    }
    c.lineTo(a,0);c.closePath();c.fill();
    line(c,-a,-6,a,-6,lip,2);line(c,-a,-4,a,-4,'#141714',3);
    const tile=drum?art.drum:art[p.material];
    if(tile)c.drawImage(tile,0,tile.height*.88,tile.width,tile.height*.12,-a,-11,a*2,11);
    for(let i=0;i<4;i++){
      const x=a*(i*.53-.85);
      line(c,x,-5,x+5,-13-i%3*3,lip,1.3);
    }
    if(drum){
      c.save();c.translate(-a*1.9,-4);c.rotate(-.16);
      shadow(c,0,0,a*.97,4,'#392622');shadow(c,0,-2,a*.8,1.7,'#8e5a44');c.restore();
    }
    if(p.fuel&&age<140&&settings.volumes&&!view.noFlash&&!view.reducedMotion){
      c.save();c.globalAlpha=(1-age/140)**2;
      for(let i=0;i<5;i++){
        const x=a*(i*.39-.8);
        line(c,x,-9,x+4,-13-i%3,'#ee6d27',3);
      }
      c.restore();
    }
  }
  // One ballistic model for the fragments and their first contact with
  // water. Evaluate from the destruction tick even after skipped frames.
  // Resolve launch, first contact, rebound and rest once per piece. The
  // leading chip leaves the struck surface. The rest tear away across the
  // panel, with lighter shards travelling farther than steel of the same size.
  function fragmentPlan(p,i){
    const plans=p.fragments??=[];
    if(plans[i])return plans[i];
    const wood=p.material==='wood',grid=p.material==='grid',lamp=p.type==='lamp';
    const hit=p.origin,face=hit.face,glass=lamp&&i%3===0&&(i!==0||hit.y<-140);
    const dir=face*(i%2?-1:1),sign=i%3===1?-dir:dir;
    const panel=(i===3||i===7)&&!grid&&(p.type==='drum'||p.type==='crate');
    const x0=i===0?hit.x:i===1?hit.x*.85:panel?p.w*face*(i===3?-.18:.18):p.w*(i*7%13-6)*.063*face;
    const start=i===0?-hit.y:lamp?154+(i*5%17):p.h*(.29+(i*4%7)*.093);
    const vx=(dir*(.8+(i*5%9)*.3+.33*Math.sin(p.x+i))+face*.42)*
      (glass?1.28:wood?1.13:grid?.8:1);
    const vy=1.5+(i*7%11)*.5+(p.fuel?1.25:glass?.74:wood?.54:0);
    const land=(vy+Math.sqrt(vy*vy+1.14*start))/.57;
    const bounce=clamp((.57*land-vy)*(grid?.48:glass?.68:wood?.76:1.04),3,12);
    const slide=vx*bounce*(wood?.19:glass?.4:.28);
    const speed=sign*(.09+.057*(i%3)),turn=sign*i+land*speed;
    const rest=Math.PI*.06*(i%3-1)*sign,delta=rest-turn;
    const settle=delta-Math.round(delta/(2*Math.PI))*2*Math.PI;
    return plans[i]={x0,start,vx,vy,land,bounce,impact:x0+land*vx,slide,turn,speed,settle,glass,size:panel?1.6:1};
  }
  function fragment(p,i,age){
    const f=fragmentPlan(p,i),{land,impact,bounce}=f;
    if(f.rest&&age>=land+bounce)return f.rest;
    const t=Math.min(land,age),u=clamp((age-land)/bounce,0,1);
    const x=f.x0+f.vx*t+f.slide*u*(2-u);
    const y=age<land?-f.start-f.vy*t+.285*t*t:-.285*bounce*bounce*u*(1-u);
    const turn=f.turn+f.speed*(t-land)+f.settle*u;
    const w=3+i%5*1.65,wood=p.material==='wood',glass=f.glass;
    let centre=y;
    // At touchdown put the lowest rotated vertex on the floor, including
    // the bright cut edge. The visual pivot stays free during the flight.
    if(y>-12*f.size){
      const a=w*Math.sin(turn),b=Math.cos(turn);
      let bottom=Math.max(-a-3*b+.63,a+(glass?2:wood?-1:-1-i%3)*b+.63);
      if(p.material==='grid')bottom=Math.abs(a)+2*Math.abs(b)+.63;
      else if(wood||glass)bottom=Math.max(bottom,(wood?.42:-1)*a+4*b+.53);
      else{
        bottom=Math.max(bottom,.54*a+(2+i%2)*b,-.8*a+b);
        if(i%3===0)bottom=Math.max(bottom,.45*a+2*b+.6);
      }
      centre-=Math.max(0,bottom+.15)*(f.size+y/12);
    }
    const pose={x,y,turn,land,impact,centre,w,glass,size:f.size,settled:u===1};
    if(u===1)f.rest=pose;
    return pose;
  }
  // Tear two larger plates from the actual source panel. The same cut
  // polygon is already filled underneath when the optional sheet is absent.
  function plate(c,p,i,w,shape){
    const tile=art[p.type==='crate'?p.material:p.type];
    if(!tile)return;
    const {x0,start,size}=p.fragments[i],sx=tile.width/p.w,sy=tile.height/p.h;
    c.save();if(shape)c.clip(shape.path);else c.clip();
    c.drawImage(tile,(p.w/2+x0-w*size)*sx,(p.h-start-4*size)*sy,
      w*2*size*sx,8*size*sy,-w,-4,2*w,8);
    c.restore();
  }
  function splashes(s,quality){
    const d=matches.get(s),out=[];
    if(!d||d.frame!==s.frame)return out;
    for(const p of d.props){
      if(p.hp||p.material==='grid')continue;
      const age=d.frame-p.brokenAt;
      if(age<0||age>84)continue;
      if(p.fuel&&age<30)out.push({x:p.x,age,duration:30,radius:155});
      for(let i=0;i<(quality===2?2:5);i++){
        const f=fragmentPlan(p,i);
        if(age>=f.land&&age<f.land+18)out.push({x:p.x+f.impact,age:age-f.land,duration:18,radius:18+4*i});
      }
    }
    return out;
  }
  // At most 45 local cuts. Once the pieces settle, reuse their positions
  // without a separate pair of canvas state changes for every small chip.
  const cuts=[];
  function cut(c,i,w,wood,glass){
    const key=i+(glass?15:wood?30:0);
    if(cuts[key])return cuts[key];
    const path=root.Path2D?new root.Path2D():c,end=glass?2:wood?-1:-1-i%3;
    if(path===c)c.beginPath();
    path.moveTo(-w,-3);path.lineTo(w,end);
    if(wood||glass)path.lineTo(wood?w*.42:-w,4);
    else{path.lineTo(.54*w,2+i%2);path.lineTo(-.8*w,1);}
    path.closePath();
    if(path===c)return;
    const edge=new root.Path2D();
    edge.moveTo(-w,-3);edge.lineTo(w,end);
    return cuts[key]={path,edge};
  }
  function atRest(cut,f){
    const a=Math.cos(f.turn),b=Math.sin(f.turn);
    const map={a,b,c:-b,d:a,e:f.x,f:f.centre};
    const path=new root.Path2D(),edge=new root.Path2D();
    path.addPath(cut.path,map);edge.addPath(cut.edge,map);
    return {path,edge};
  }
  function debris(c,p,d,moving,quality,climate,wind){
    const wood=p.material==='wood',grid=p.material==='grid';
    const age=moving?d.frame-p.brokenAt:90;
    for(let i=0;i<(quality===2?9:15);i++){
      const f=fragment(p,i,age),w=f.w;
      // Plates keep their source texture. Folded edges retain a second stroke.
      const fold=!wood&&!f.glass&&i%3===0;
      const fixed=f.settled&&!grid&&!fold&&f.size===1&&root.Path2D?.prototype.addPath;
      if(!fixed){
        c.save();c.translate(f.x,f.centre);c.rotate(f.turn);
        if(f.size!==1)c.scale(f.size,f.size);
      }
      if(grid){
        c.fillStyle='#153646';c.fillRect(-w,-2,2*w,4);
        line(c,-w,-2,w,-2,'#6ac8c7',1.2);
        if(i%3===0)line(c,w-1,-1,w-1,2,'#9bdef0',1.2);
      }else{
        const shape=fixed?(f.cut??=atRest(cut(c,i,w,wood,f.glass),f)):cut(c,i,w,wood,f.glass);
        const ink=wood?'#dbb374':f.glass?'#b8ecfc':p.fuel?'#ad7653':'#899792';
        const width=wood||f.glass?1.25:1.2;
        c.fillStyle=wood?'#86582d':f.glass?'#83c3d6c0':p.fuel&&i%2?'#592b23':'#202829';
        if(shape)c.fill(shape.path);else c.fill();
        if(wood||f.glass){
          c.strokeStyle=wood?'#2d180d98':'#294a618c';c.lineWidth=1;c.lineJoin='round';
          if(shape)c.stroke(shape.path);else c.stroke();
        }
        if(f.size!==1&&(quality!==2||i===3))plate(c,p,i,w,shape);
        if(shape){c.strokeStyle=ink;c.lineWidth=width;c.stroke(shape.edge);}
        else line(c,-w,-3,w,f.glass?2:wood?-1:-1-i%3,ink,width);
        if(fold)line(c,w*.45,2,w,-1-i%3,'#d7c6a9',1.2);
      }
      if(!fixed)c.restore();
      if(!moving||!climate||p.material==='grid'||i>=(quality===2?2:5))continue;
      const t=age-f.land;
      if(t<0||t>=14)continue;
      const drift=(wind?.travel?.(t)||0)*.47;
      c.save();c.globalAlpha=.78*(1-t/14);
      if(climate==='wet'){
        for(const sign of [-1,1]){
          const x=f.impact+sign*t*1.6+drift*.48,y=t*(.3*t-4.1)-1;
          line(c,x,y,x-sign*1.6,Math.min(-1,y+3),'#b1daee',1.5);
        }
      }else{
        shadow(c,f.impact+drift,-2.3-t*.82,3+t,2+t*.44,climate==='snow'?'#dcebf9':'#b99b78');
      }
      c.restore();
    }
  }
  function environment(scene){
    if(scene?.wet)return 'wet';
    if(scene?.weather==='snow'||scene?.weather==='petals')return scene.weather;
    if(['dust','sand','ash','embers'].includes(scene?.weather))return 'dust';
  }
  function spray(c,p,age,climate,quality,wind){
    if(age<0||age>=33||p.material==='grid')return;
    c.save();
    // Only loose matter follows the integrated gust. The metal remains on
    // the same path for the low tier, the water ring and the sound cue.
    const wet=climate==='wet',snow=climate==='snow',petals=climate==='petals',t=age/33;
    const drift=(wind?.travel?.(age)||0)*(wet?.23:snow?.64:petals?1.18:.81);
    const origin=p.origin.x*.36+p.origin.face*age*.31;
    c.globalAlpha=.64*(1-t)*Math.min(1,age/3);
    for(let i=0;i<(quality===2?6:14);i++){
      const sign=i%2?1:-1,v=sign*(1.15+(i*3%7)*.53);
      const x=origin+sign*p.w*(.14+i%5*.046)+v*age+drift*(.66+i%4*.19);
      const y=age*((wet?.19:snow?.15:.11)*age-(2+(i*11%9)*.42));
      if(wet){
        if(y<0)line(c,x,y-1.3,x-v,Math.min(-1.3,y+3),'#c7e8f4',1.8);
      }else if(petals){
        const angle=i+age*.16;
        c.fillStyle=i%3?'#e7d2c8':'#d99d8e';
        c.beginPath();c.ellipse(x+Math.sin(angle)*4,Math.min(-4,y*.69-4),3.6,1.5,angle,0,Math.PI*2);c.fill();
      }else{
        const r=(snow?2.2:5)+t*(snow?6:15);
        haze(c,x,Math.min(0,y)*.46-r*.79-.25,r,r*.79,snow?'#e7f2ff':'#b89a77');
      }
    }
    c.restore();
  }
  function scars(c,m,climate,quality){
    const p=m.prop,wood=p?.material==='wood',grid=p?.material==='grid',hot=!p||p.fuel;
    const ink=grid?'#56b2c395':hot?'#16151195':wood?'#98704ca8':p.type==='lamp'?'#8fb1bd92':'#74797399';
    const face=p?.origin.face||1;
    shadow(c,m.x,2,m.size,9,hot?'#0c090682':'#0a111459');
    shadow(c,m.x-3,-1,m.size*.76,5,hot?'#14141496':'#10181d76');
    // Match the footprint to the broken fitting. A dead VR panel keeps
    // straight scan lines while a fuel rupture leaves a fan of soot.
    for(let i=0;i<(quality===2?4:7);i++){
      const side=face*(i%2?1:-1),x=side*m.size*(.6+(i*7%5)*.24),y=i*17%19-9;
      line(c,m.x+x*.41,grid?y:y*.53,m.x+x,y,ink,grid?1:hot?2+i%3:1.5);
    }
    if(!climate||grid)return;
    const rim=climate==='wet'?'#83b1c169':climate==='snow'?'#cadaec9c':climate==='petals'?'#e7d2c8a9':'#b59b7491';
    for(let i=0;i<3;i++){
      const x=m.x+m.size*face*(i*.68-.53),y=5+i%2*4;
      line(c,x,y,x+m.size*.24,y-.8,rim,climate==='wet'?1.3:2.2);
    }
  }
  // The cover ellipse is fixed in world coordinates. Only the fine structure
  // inside it rolls with the weather. Keep this layer behind both fighters.
  function cover(c,f,wind,quality){
    const age=f.max-f.t,rx=f.radius,ry=f.verticalRadius;
    if(age<0||f.t<=0||!Number.isFinite(f.x+f.y+rx+ry+age)||rx<=0||ry<=0)return;
    const alpha=Math.min(1,(age+3)/13,f.t/26);
    const count=[11,8,6][quality]||6;
    c.save();c.translate(f.x,f.y-floor);
    c.beginPath();c.rect(-rx,-ry,2*rx,Math.min(2*ry,ry+floor-f.y+3));c.clip();
    c.scale(rx,ry);
    // Density decays at the periphery, with a bright upper lobe and a
    // shadowed underside. A gust can never push cover into an open lane.
    const drift=Math.sin((wind?.travel(age)??age*.26)*.04)*.085;
    puff(c,0,0,1.05,.08,0,.4*alpha);
    for(let i=0;i<count;i++){
      const a=i*2.4+(f.id||0)*.65,life=age*(.008+i*.0006);
      const x=.53*Math.cos(a)+drift+.04*Math.cos(life+a);
      const y=.5*Math.sin(a)-.085*Math.sin(life+a);
      const r=.39+.064*Math.sin(.047*age+i)+.06*(i%3);
      puff(c,x,y,r,a+life*.35,i%3===0?0:3,alpha*(.53-y*.27));
    }
    c.restore();
  }
  function draw(c,s,view,settings={},stage=s?.stage,sources=[],action,scene){
    if(!s||!view)return;
    const d=world(s,stage),z=view.zoom||1;
    const props=settings.sceneryDamage!==false;
    const plumes=settings.volumes&&!view.reducedMotion&&d.clouds.length;
    // Warm up during the intro. A replay starting on an explosion finishes
    // any remaining rows synchronously and displays exactly the same cloud.
    if(!atlas&&settings.volumes&&!view.reducedMotion&&!plumes)atlas=bakeCloud(4);
    const smoke=settings.volumes&&!view.reducedMotion&&s.fx?.some(f=>f.kind==='smoke-cloud');
    if(!props&&!plumes&&!smoke)return;
    const muted=view.noFlash||view.reducedMotion;
    const climate=settings.weather&&!view.reducedMotion&&environment(scene);
    const loose=settings.spray!==false&&climate;
    const wind=settings.weather&&!view.reducedMotion?root.CQC_OPTIQUE_METEO?.flow?.(stage,scene?.weather,d.frame):null;
    const r=props&&settings.reflections?{view,action,lights:muted?[]:sources.concat(reflectors(s,view))}:null;
    c.save();
    try{
      c.translate(view.toX(0),view.toY(floor));c.scale(z,z);
      if(smoke)for(const f of s.fx)if(f.kind==='smoke-cloud')cover(c,f,wind,settings.quality||0);
      if(plumes)for(const b of d.clouds){
        // A drum already supplies the volume at its own ignition point.
        if(props&&d.props.some(p=>p.fuel&&p.brokenAt===b.start&&Math.hypot(b.x-p.x,b.y-p.y+p.h*.5)<76))continue;
        const h=Math.max(0,floor-b.y);
        c.save();c.translate(b.x,-h);plume(c,d.frame-b.start,h,b.x,wind,view,settings);c.restore();
      }
      if(!props)return;
      for(const m of d.marks)scars(c,m,climate,settings.quality);
      let pending=false;
      for(const p of d.props){
        c.save();c.translate(p.x,0);
        footprint(c,p,settings,scene?.wet);
        if(p.type==='lamp')lamp(c,p,d,muted,r);
        else if(p.type!=='drum'&&p.type!=='crate')equipment(c,p,d,view,wind,r);
        else if(p.hp&&p.type==='drum')drum(c,p,r);
        else if(p.hp)crate(c,p,d,r);
        else wreck(c,p,d,view,settings);
        if(p.fuse)pending=true;
        else combustion(c,p,d,view,settings,wind);
        if(p.type==='valve'&&p.hits.length&&!view.reducedMotion){
          const age=d.frame-p.hits.at(-1).frame,h=p.hp?53:38;
          if(age<(settings.volumes&&!p.hp?180:65)){
            c.save();c.translate(0,-h);
            if(settings.volumes&&!p.hp)plume(c,age,h,p.x,wind,view,settings,true);
            else{
              const strength=.6*clamp(1-age/65,0,1);
              c.globalAlpha=strength;
              for(let i=0;i<5;i++){
                const t=(age+7*i)%24;
                if(settings.volumes)puff(c,-t*.96,-t*1.7,t*.77+4,i,3,strength*(1-t/24));
                else shadow(c,-t*.96,-t*1.7,t*.45+2,t*.5+3,'#b1d3dc');
              }
            }
            c.restore();
          }
        }
        if(!p.hp){
          if(loose)spray(c,p,d.frame-p.brokenAt,loose,settings.quality,wind);
          debris(c,p,d,!view.reducedMotion,settings.quality,loose,wind);
        }
        else for(const hit of p.hits){
          if(settings.spray!==false&&!view.reducedMotion&&d.frame-hit.frame<16)chips(c,p,hit,d.frame-hit.frame,muted,settings.quality);
          shadow(c,hit.x,hit.y,7,5,'#12100ee8');
          line(c,hit.x-3,hit.y-4,hit.x+4,hit.y+2,'#b4ac89',1.4);
        }
        c.restore();
      }
      // A propagating front crosses the space between objects. Draw it
      // after both props so depth never depends on their insertion order.
      if(pending&&!view.reducedMotion)for(const p of d.props){
        if(!p.fuse)continue;
        c.save();c.translate(p.x,0);combustion(c,p,d,view,settings,wind);c.restore();
      }
    }finally{c.restore();}
  }
  root.CQC_DEGATS_DECOR=Object.freeze({preload,record,surface,sounds,landings,jumps,draw,lamps,reflectors,status,splashes,plume});
})(globalThis);
