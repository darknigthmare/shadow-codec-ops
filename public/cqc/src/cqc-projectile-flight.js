/* Draw-only. The paused frame, the simulation tick and the same replay frame
 * must all paint the same wake without keeping a second projectile clock. */
(function(root){
  'use strict';
  const {sin,cos,min,max,hypot,PI}=Math;
  const copper='#ffb865',ivory='#fff0c1',ice='#a4e7ff',mint='#84f6c6',violet='#dfa8ff';

  // These rows on the supplied 1536 x 1024 sheets are not 128 px apart.
  // Read the complete silhouette, excluding loose pixels from its neighbours.
  // Keep the shared catalogue, per-sheet scale and all source PNGs untouched.
  const bands={
    'tranquilizer-dart':[407,44], 'shotgun-pellets':[744,110], 'muzzle-flash':[488,114],
    'pineapple-grenade':[134,136], 'launcher-grenade':[280,90],
    'stinger-missile':[382,94], 'nikita-missile':[506,100], 'rpg-rocket':[619,98],
    boomerang:[106,158], 'crossbow-bolt':[265,68], 'four-point-shuriken':[332,149],
    'acid-card':[480,116], 'heavy-rail':[379,94], 'volgin-lightning':[478,132],
    'emp-pulse':[613,134], 'telekinetic-fragment':[128,123], 'magnetic-metal':[248,128],
    'small-drone':[875,141]
  };
  const views=new WeakMap();
  for(const a of Object.values(root.CQC_PASS18_VFX_CATALOG?.effects||{})){
    const id=a.sourceEffectID||a.id,band=bands[id];
    if(!band||a.width!==1536||a.height!==1024)continue;
    views.set(a,a.frames.map((frame,i)=>{
      let [x,,w]=frame.rect,[y,h]=band,pivot=frame.pivot;
      if(id==='boomerang'&&i===1){x=527;w=120;}
      if(id==='boomerang'&&i===2){x=913;w=104;}
      if(id==='acid-card'&&i===0){y=490;h=90;}
      if(id==='tranquilizer-dart')pivot=[([197,584,971,1357][i]-x)/w,.5];
      if(id==='muzzle-flash')pivot=[([168,527,919,1316][i]-x)/w,.5];
      return {rect:[x,y,w,h],pivot};
    }));
  }
  const cell=(a,i)=>views.get(a)?.[i]||a.frames[i];

  // Miller's gala costume throws a knife even though the move costs ammo.
  function gala(f,m){
    return f?.uid==='roster50__miller_mg2'&&f.costume==='tuxedo'&&
      m.id==='roster50__miller_mg2::specialDown'&&m.tag==='ballistic'&&m.count===3;
  }
  function effect(q,owner){
    const m=q?.def;
    if(!m||q.dead||q.delay>0||q.age===0)return null;
    if(m.kind==='chaff'&&m.tag==='chaff'&&m.id==='core__old_snake::specialDown')return 'chaff-canister';
    if(gala(owner?.f,m)&&owner.slot===q.owner)return 'thrown-knife';
    return root.CQC_PASS18_VFX?.versusEffect(q)||null;
  }
  function armed(p,m){
    if(!p?.f||gala(p.f,m))return false;
    const entry=root.CQC_COMBAT_SPRITES?.getEntry?.(p.f.uid,p.f);
    return entry?.visualFirearmPresent!==false&&entry?.visualBallisticMuzzlePresent!==false;
  }
  function release(p,shots){
    const a=p.attack,m=a.def;
    let age=a.t-m.startup,angle=0;
    for(const q of shots){
      if(q.burstId!==a.id||q.def!==m||q.owner!==p.slot||q.reflections||q.dead||q.delay>0||
        q.age<1||q.age-1>age||q.ownerActorId&&q.ownerActorId!==p.actorId)continue;
      age=q.age-1;
      angle=Math.atan2(q.vy-(m.gravity||0)*q.age,p.face*q.vx);
    }
    return {age,angle};
  }

  function stroke(c,ink,w,x,y,u,v,a,b){
    c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(x,y);
    if(a==null)c.lineTo(u,v);else c.quadraticCurveTo(a,b,u,v);
    c.stroke();
  }
  function arc(c,ink,w,x,y,rx,ry,angle=0,length=PI*2){
    c.strokeStyle=ink;c.lineWidth=w;c.beginPath();
    c.ellipse(x,y,rx,ry,0,angle,angle+length);c.stroke();
  }
  function taper(c,ink,x,y,tail,dy,w){
    c.fillStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(x-w*2,y-w);
    c.lineTo(tail,dy);c.lineTo(x-w*2,y+w);c.fill();
  }
  // A soft edge behind the hard leading point keeps fast shots readable on
  // both white snow and a black hangar. Low-detail devices use the solid core.
  function ribbon(c,ink,x,y,tail,dy,w,alpha){
    const gradient=c.createLinearGradient(x,y,tail,dy);
    gradient.addColorStop(0,ink+'31');gradient.addColorStop(.16,ink+alpha);
    gradient.addColorStop(.64,ink+'37');gradient.addColorStop(1,ink+'00');
    const lip=x+(tail-x)*.16;
    c.fillStyle=gradient;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x-w,y-w,lip,y-w);
    c.quadraticCurveTo(x+(tail-x)*.45,y-w*.56,tail,dy);
    c.quadraticCurveTo(x+(tail-x)*.41,y+w*.77,lip,y+w);
    c.quadraticCurveTo(x-w,y+w,x,y);c.fill();
  }
  function plume(c,x,y,r,ink){
    const mist=c.createRadialGradient(x,y,0,x,y,r);
    mist.addColorStop(0,ink+'af');mist.addColorStop(.42,ink+'52');mist.addColorStop(1,ink+'00');
    c.fillStyle=mist;c.fillRect(x-r,y-r,r*2,r*2);
  }

  // Called in the selected weapon's local frame, only after the reviewed
  // flash has drawn. The gas opens out and the powder cools off independently.
  function muzzle(c,m,age,zoom,opts){
    if(opts.reducedMotion||opts.noFlash||age<0||age>8)return;
    const dart=m.tag==='tranq',shell=!!m.fuse;
    const ink=dart?mint:m.tag==='smoke'||m.tag==='precision'?ice:copper;
    c.save();c.scale(zoom,zoom);
    const t=(age+1)/10,rise=1-t,extent=(shell?52:dart?23:39)*t;
    c.globalAlpha*=rise*(dart ? .54 : .86);
    if(opts.quality!==2){
      plume(c,extent*.62,0,6+15*t,ink);
      if(!dart)for(let i=0;i<4;i++){
        const d=extent*(1+i*.11),y=(i%2?1:-1)*t*(i*2+4);
        taper(c,i%2?ink:ivory,d+7*rise,y,d-6*rise,y*.75,1.3*rise);
      }
    }
    for(const side of [-1,1]){
      const x=extent*(side>0?1:.82),y=side*(shell?18:11)*t;
      stroke(c,ink,1.3*rise,x,y,x+8*rise,y+side*2,x+4,y);
      stroke(c,ink+'9f',1,3,side,x,y,extent*.74,side*1.6);
    }
    if(!dart)stroke(c,ivory,1.8*rise,extent*.4,0,extent+22*rise,0);
    c.restore();
  }

  // Common canister for the two chaff moves. Its painted band stays visible
  // without motion or sparks, and no smoke field is introduced here.
  function canister(c,age,zoom){
    c.save();c.scale(zoom,zoom);c.rotate(age*.035);
    c.fillStyle='#13222b';c.fillRect(-6,-8,12,17);
    c.fillStyle='#677883';c.fillRect(-5,-7,10,15);
    c.fillStyle='#9fb7be';c.fillRect(-4,-7,3,14);
    c.fillStyle='#344752';c.fillRect(2,-7,3,14);
    c.fillStyle='#ddd9ba';c.fillRect(-5,-6,10,2);c.fillRect(-5,5,10,1);
    c.fillStyle='#b8eeee';c.fillRect(-5,-1,10,2);
    c.fillStyle='#35404a';c.fillRect(-4,-10,8,2);
    arc(c,'#d7e5df',1,-3,-9,2.4,2.5);
    c.restore();
  }

  // Inverse of x += vx, y += vy, vy += g. A bounce clips the old segment
  // at the floor instead of projecting a second arc below the stage.
  function lob(c,id,q,vx,vy,ticks,age){
    const mgd=q.kind==='mgdGrenade',floor=q.def?(root.CQCCombat048Pass8?.FLOOR??568)-10:mgd?-10:-8;
    const g=q.def?.gravity||(mgd ? .52 : .42),b=vy-g*.5;
    const t=min(8,ticks,(b+Math.sqrt(b*b+2*g*max(0,floor-(q.def?q.y:-q.y))))/g);
    const ink=id==='stun-shell'?mint:id==='smoke-shell'?'#d0e6f4':
      id==='crystal-grenade'?'#adadff':id==='pineapple-grenade'?'#eec577':
      id==='chaff-cloud'||id==='chaff-canister'?ice:id==='plastic-charge'?'#ec8677':copper;
    const x=-vx*t,y=t*(g*t*.5-b);
    if(t>.3){
      const wake=c.createLinearGradient(0,0,x,y);
      wake.addColorStop(0,ink+'e3');wake.addColorStop(.58,ink+'8e');wake.addColorStop(1,ink+'00');
      c.save();c.globalAlpha*=.38;stroke(c,wake,4.2,0,0,x,y,x*.5,-b*t*.5);c.restore();
      stroke(c,wake,1.25,0,0,x,y,x*.5,-b*t*.5);
      for(let j=0;j<3;j++){
        const d=(age%3)+j*3;
        if(!d||d>t)continue;
        const px=-vx*d,py=d*(g*d*.5-b);
        const shard=id==='crystal-grenade',w=shard?2.3:1.2;
        c.save();c.translate(px,py);c.rotate(shard?age*.14+d:.7);
        c.fillStyle=ink+'be';c.fillRect(-w,-1,w*2,2);c.restore();
      }
    }
    const fuse=q.def?.fuse;
    if(fuse){
      const k=max(0,1-age/fuse);
      const end=-PI/2+k*PI*2;
      arc(c,ink+'ab',1.2,0,0,14,14,-PI/2,k*PI*2);
      c.fillStyle=ink;c.fillRect(cos(end)*14-1.25,sin(end)*14-1.25,2.5,2.5);
      if(id==='crystal-grenade'){
        for(let i=0;i<3;i++){
          const a=age*.12+i*2*PI/3;
          taper(c,'#c7caffdc',cos(a)*28,sin(a)*19,cos(a)*17,sin(a)*11,2.2);
        }
      }
    }
  }

  function exhaust(c,id,age,length,detail,recorded){
    // Motor starts under the casing on the first stepped frame. In a turn
    // the long trail is already painted in world coordinates from the log.
    const arm=id==='rocket-arm',wire=id==='nikita-missile',drone=id==='small-drone';
    const ink=arm?'#ff7856':wire?'#ffc157':drone?ice:id==='rpg-rocket'?'#ff9b46':'#ffe3a2';
    const start=drone?12:19;
    const end=min(max(start+6,length),start+(recorded?16:drone?32:arm?48:79));
    const width=drone?1.6:arm?4.5:3.3;
    if(detail){
      plume(c,-start,0,(drone?6:11)+sin(age*.83),ink);
      if(age<=6&&!drone){
        c.save();c.globalAlpha*=(7-age)/9;
        for(const side of [-1,1])plume(c,-start-age,side*age,4+age*1.35,'#b4bdc8');
        c.restore();
      }
    }
    if(detail&&!drone&&!recorded)for(let i=0;i<5;i++){
      const k=(i+(age%4)/4)/5,v=start+k*80;
      if(v>end)break;
      c.save();c.globalAlpha*=(1-k)*.66;
      plume(c,-v,sin(age*.23-2*i)*k*6,5+k*10,i?'#c4cbd0':ink);c.restore();
    }
    if(detail)ribbon(c,ink,-start,0,-end,sin(age*.34)*3,width*1.5,'bf');
    taper(c,ink+'88',-start,0,-end,sin(age*.34)*3,width);
    taper(c,ink,-start,0,-min(end,start+22+4*sin(age*.69)),0,width*.5);
    for(let i=0;i<3;i++){
      const d=start+((age*4+i*17)%61);
      if(d+6>end)continue;
      const y=sin(d*.32+i)*d*.1;
      stroke(c,ink+'aa',1,-d,y,-d-6,y*.85);
    }
  }
  function recordedWake(c,q,age,flip,zoom,detail){
    const trail=q.trail;
    if(!trail||trail.length<2)return false;
    let x=0,y=0;
    for(let i=trail.length-1;i>=0;i--){
      const v=trail[i],u=(v.x-q.x)/zoom,w=(v.y-q.y)*flip/zoom;
      const k=(i+1)/trail.length;
      if(!Number.isFinite(u+w))return false;
      c.save();c.globalAlpha*=k;
      stroke(c,'#f3ab654c',3.5,x,y,u,w);
      stroke(c,'#ffd9a8b8',1.3,x,y,u,w);
      if(detail&&i%2===0)plume(c,u,w+sin(age*.17+i)*2,6+(1-k)*7,'#bdc9d4');
      c.restore();x=u;y=w;
    }
    return true;
  }
  function current(c,id,age,length,tag,detail){
    const spark=id==='volgin-lightning'||id==='emp-pulse',red=id==='red-laser';
    const ink=red?'#ff6855':id==='heavy-rail'?'#ffb971':id==='fortune-rail'?'#b8bdff':ice;
    const w=red?1.5:3+.35*sin(age*.6);
    if(detail)ribbon(c,ink,5,0,-length,0,w*2.35,'94');
    taper(c,ink+'90',0,0,-length,0,w);
    if(spark){
      for(const sign of [-1,1]){
        c.strokeStyle=ink+'c8';c.lineWidth=1.2;c.beginPath();c.moveTo(0,0);
        for(let j=1;j<=7;j++){
          c.lineTo(-length*j/7,sign*(5+sin(age*.36+j*2.7+sign)*4)*sin(j*.45));
        }
        c.stroke();
      }
    }else{
      const k=(age%17)/17;
      for(const s of [-1,1])stroke(c,ink+'ae',1,0,0,-length,s*(2+k*4),-length*.45,s*(red?2:9));
      if(!red&&tag!=='laser'){
        arc(c,ink+'b4',1.3,-length*k,0,3+3*k,7+8*k);
        if(detail&&k>.08)arc(c,ink+'75',.9,-length*(k-.08),0,3+3*k,6+8*k);
      }
    }
  }
  function mist(c,id,age,length){
    const hot=id==='flamethrower-stream'||id==='fire-projectile';
    const ink=hot?'#ffae46':id==='parasite-mist'?'#c9cbef':'#bdefff';
    for(let i=0;i<6;i++){
      const k=((age+i*3)%17)/17;
      const x=-k*81,y=(5*sin(i*2.4+k*5)+(i%2?7:-7))*(.6+k);
      if(-x>length)continue;
      c.save();c.globalAlpha*=1-k;
      if(hot)taper(c,i%2?ivory:ink,x,y,x-9,y-sin(k*6)*3,1.5);
      else{
        c.translate(x,y);c.rotate(i+age*.08);
        c.fillStyle=ink;c.fillRect(-2,-1,4,2);
        if(id==='nitrogen-cloud')c.fillRect(-.7,-2,1.4,4);
      }
      c.restore();
    }
  }
  function orbit(c,id,age,length,tag,detail){
    const swarm=id==='hornet-swarm',voice=tag==='voice',metal=id==='magnetic-metal';
    const ink=swarm?'#ffd36b':metal?'#98e6f4':tag==='bind'?'#ed91cd':voice?'#f2dfbe':violet;
    if(voice){
      for(let i=0;i<3;i++){
        const d=((age+i*6)%19)/19;
        arc(c,ink+'9f',1.7,-d*length,0,4+d*4,11+d*12,-1.34,2.68);
      }
      return;
    }
    for(let j=0;j<3;j++){
      const spin=age*.25+j*PI*2/3;
      const x=-length*.55*(1+cos(spin))*.88,y=sin(spin)*(swarm?11:16);
      const axis=sin(spin)*8;
      if(detail){
        const thread=c.createLinearGradient(x,y,-length,-y*.32);
        thread.addColorStop(0,ink+'bd');thread.addColorStop(1,ink+'00');
        stroke(c,thread,j?1.35:2,x,y,-length,-y*.32,x-length*.2,y+axis);
        plume(c,x,y,swarm?3.5:6,ink);
      }else stroke(c,ink+'85',1,x,y,-length,-y*.32,x-length*.2,y+axis);
      if(swarm||metal||tag==='object')taper(c,ink,x,y,x-4,y-2,1.9);
      else arc(c,ink,1,x,y,1.2,1.2);
    }
    if(!swarm)arc(c,ink+'af',1.6,0,0,19,19,age*.17,1.6);
  }

  function draw(c,id,q,age,zoom,opts,ticks=age,flip=1){
    if(!id||opts.reducedMotion||!(ticks>0)||q.dead||q.hit||q.delay>0||q.nativePending||q.exploding)return;
    const rate=opts.coordinateY==='down'?60:1,vx=q.vx/rate,vy=(q.vy||0)*flip/rate;
    const speed=hypot(vx,vy);
    if(!(speed>0)||![speed,age,zoom].every(Number.isFinite)||zoom<=0||zoom>6)return;
    const length=min(ticks*speed,112),tag=q.def?.tag,detail=opts.quality!==2&&!opts.noFlash;
    const wave=sin(age*.44),phase=age*.25;
    c.save();c.scale(zoom,zoom);
    if(opts.noFlash)c.globalAlpha*=.48;
    if(q.def?.gravity||q.kind==='grenade'||q.kind==='zgGrenade'||q.kind==='mgdGrenade'){
      lob(c,id,q,vx,vy,ticks,age);c.restore();return;
    }
    const recorded=(id==='rpg-rocket'||id==='stinger-missile'||id==='nikita-missile')&&
      recordedWake(c,q,age,flip,zoom,detail);
    c.rotate(Math.atan2(vy,vx));
    switch(id){
      case 'pistol-tracer':case 'rifle-tracer':case 'sniper-tracer':case 'tranquilizer-dart':{
        const dart=id==='tranquilizer-dart',rifle=id==='rifle-tracer',scope=id==='sniper-tracer';
        const ink=dart?mint:scope?ice:rifle?'#ffd087':copper;
        const l=min(length,dart?46:scope?111:rifle?75:50);
        if(detail){
          ribbon(c,ink,3,0,-l,0,scope?5:3.8,'ba');
          plume(c,2,0,dart?4:scope?9:6,ink);
        }
        taper(c,ink+'87',0,0,-l,0,scope?2.1:1.5);
        for(const side of [-1,1]){
          const y=side*(dart?3:scope?6:4),p=.13*wave*side;
          if(detail)ribbon(c,ink,-l*(.2+p),y*.6,-l*(.95+p),y,.89,'e2');
          else stroke(c,ink+'a9',1,-l*(.25+p),y*.6,-l*(.82+p),y);
        }
        if(scope||dart)arc(c,ink+'d9',1.15,-l*(.36+wave*.18),0,1.75,dart?4:8);
        break;
      }
      case 'launcher-grenade':{
        // Straight M1 shells and descending mortars use this same physical
        // casing. Gravity-driven shells already took the ballistic path.
        const end=min(length,86);
        taper(c,copper+'ac',0,0,-end,0,3.8);
        for(const side of [-1,1]){
          const y=side*(5+wave);
          stroke(c,ivory+'d0',1.3,-4,y*.4,-end,y,-end*.3,y*1.6);
        }
        break;
      }
      case 'shotgun-pellets':
        for(let j=-2;j<=2;j++){
          const a=sin(phase+j)*.11+.78;
          if(detail)ribbon(c,j%2?copper:ivory,0,j*3,-length*a,j*4.3,1.4,'e0');
          else stroke(c,j%2?copper:ivory,1.2,0,j*3,-length*a,j*4.3);
        }
        break;
      case 'rpg-rocket':case 'stinger-missile':case 'nikita-missile':case 'rocket-arm':case 'small-drone':
        exhaust(c,id,age,length,detail,recorded);break;
      case 'red-laser':case 'cyan-laser':case 'heavy-rail':case 'fortune-rail':case 'volgin-lightning':case 'emp-pulse':
        current(c,id,age,length,tag,detail);break;
      case 'flamethrower-stream':case 'fire-projectile':case 'nitrogen-cloud':case 'parasite-mist':case 'water-cannon':
        mist(c,id,age,length);break;
      case 'boomerang':case 'four-point-shuriken':case 'acid-card':case 'hf-blue-slash':{
        const card=id==='acid-card',ink=card||q.returned||id==='hf-blue-slash'?ice:id==='boomerang'?ivory:'#c1d9e8';
        const spin=(q.returned?-1:1)*age*.42,r=card?13:id==='boomerang'?20:16;
        for(const side of [-1,1]){
          const y=side*(r-3);
          arc(c,ink+'d6',1.4,0,0,r,card?8:r,spin+side*PI/2,1.75);
          if(detail){
            arc(c,ink+'76',2.2,0,0,r+2,card?10:r+2,spin+side*PI/2+.92,.91);
            ribbon(c,ink,0,y,-min(length,56),y*.4,1.65,'ab');
          }else stroke(c,ink+'96',1.4,0,y,-min(length,56),y*.4,-22,y+side*5*wave);
        }
        break;
      }
      case 'hawk-dive':case 'owl-puppet':case 'mantis-doll':case 'crossbow-bolt':case 'thrown-knife':{
        const wing=id==='hawk-dive',thread=id==='owl-puppet'||id==='mantis-doll';
        const ink=wing?'#efdbc1':thread?'#f4afae':id==='crossbow-bolt'?'#d5e59e':'#d6edff';
        const h=wing?16:thread?10:4;
        for(const side of [-1,1]){
          const y=h*side,k=sin(phase+side)*(thread?14:wing?8:2);
          const d=min(length,71);
          if(detail)ribbon(c,ink,-8,y,-d,y+k,wing?1.9:1.4,'bc');
          stroke(c,ink+'91',.8,-8,y,-d,y+k,-min(d,32),y-k);
        }
        break;
      }
      case 'psychic-distortion':case 'telekinetic-fragment':case 'magnetic-metal':case 'hornet-swarm':
        orbit(c,id,age,length,tag,detail);break;
    }
    c.restore();
  }
  // Core stores some guided objects without instantaneous velocity. Derive
  // their orientation on a render copy, leaving the replay state untouched.
  function toward(q,x,y,speed,age){
    const dx=x-q.x,dy=y-q.y,k=speed/(hypot(dx,dy)||1);
    return {...q,age,vx:k*dx,vy:k*dy};
  }
  function coreShot(p,owner){
    if(p.kind==='rocketArm'&&p.returning&&owner)
      return toward(p,owner.x,owner.y+136,22,110-p.ttl);
    if(p.kind==='boomerang'&&p.leg===1&&owner)
      return toward(p,owner.x,owner.y+p.originalHeight,16,p.age);
    if(p.kind==='hawkDive')return {...p,vy:p.age<=31?(p.y<=63?0:-8):11};
    return p;
  }
  // Core counts down ticks. The two machine episodes count down seconds.
  // Read their launch durations only when the projectile lacks an age.
  const lifetime={
    stinger:180,rayStinger:180,raySocom:46,zkRocket:180,zkSocom:55,shgRpg:95,
    harrierStinger:140,harrierSocom:50,ganderNikita:240,sahelRocket:150,sahelBullet:50,
    pwRocket:140,pwBullet:55
  };
  const seconds={stinger:3.2,nikita:3.2,drone:4,orb:5,missile:1.18,bullet:4};
  function elapsed(q,kind,opts){
    if(Number.isFinite(q.age))return q.age;
    const episode=opts.coordinateY==='down',start=(episode?seconds:lifetime)[kind];
    const left=episode?q.life:q.ttl;
    if(start&&left>=0&&left<=start)return (start-left)*(episode?60:1);
    return (opts.time||0)*60;
  }

  // Older boss scenes only persist the position and remaining lifetime for
  // some hazards. Use the same step as each scene's own controller. Preserve
  // authored machine angles, trails, warnings, ground waves and labelled drones.
  const hostileTicks={
    rex:{bullet:75,missile:120},ray:{rayBullet:65,rayMissile:100},
    mgd:{bullet:90,missile:100},shagohod:{bullet:80,missile:85},
    harrier:{bullet:100,missile:100},gander:{bullet:100,missile:90},
    portable:{bullet:90,missile:85}
  };
  const moving=new Set(['bullet','missile','mortar','seeker','rayBullet','rayMissile']);
  function hostile(c,h,scene,reducedMotion){
    if(!moving.has(h.kind)||h.warning||h.active===false)return false;
    const shell=h.kind==='missile',rex=scene==='rex',life=hostileTicks[scene]?.[h.kind];
    const q=life?{...h,age:life-h.ttl,vx:h.vx??(shell?0:rex?-22:-23),
      vy:h.vy??(shell?(rex?-11:-12):0)}:h;
    return root.CQC_PASS18_VFX?.drawBossProjectile(c,q,{reducedMotion,noFlash:true})===true;
  }
  function versus(c,q,p,zoom,opts,s){
    if(opts.reducedMotion||q.age<1)return;
    let ticks=q.age;
    // A turn or a parry starts a new segment. The old trace may belong to
    // another fighter or even to the opposite side of the arena.
    if(q.returned||q.reflections||q.bounces<q.def.bounces){
      for(let i=s.events.length-1;i>=0;i--){
        const e=s.events[i],t=s.frame-e.frame;
        if(t>16)break;
        if((e.type==='reflect'&&e.projectile===q.id)||
           ((e.type==='return'||e.type==='ricochet')&&e.id===q.id)){ticks=t;break;}
      }
    }
    draw(c,effect(q,p),q,q.age,zoom,opts,ticks);
  }
  root.CQC_PROJECTILE_FLIGHT=Object.freeze({cell,armed,effect,release,muzzle,canister,draw,versus,coreShot,toward,elapsed,hostile});
})(globalThis);
