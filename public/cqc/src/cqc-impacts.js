/* Local contact drawings, timed by the existing FX clock. The contact lives
 * only as long as its effect, outside the match and the replay stream. */
(function(root){
  'use strict';
  const contacts=new WeakMap(),rounds=new WeakMap(),deflections=new WeakMap();
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const edge='#10202dcc',white='#fffee6';
  const colours={
    strike:'#ffa54e',heavy:'#ff723e',throw:'#ffcb70',shot:'#ffca58',precision:'#b6f1ff',
    metal:'#abcfe7',blade:'#9cdcff',electric:'#42cfff',cold:'#a5ffff',pressure:'#6de9c2',
    psychic:'#dc94ff',snare:'#e4c487',blast:'#ff8635',flame:'#ff6234',guard:'#57caff',
    break:'#ff884e',parry:'#58ffdf',reflect:'#62ffe2',escape:'#a7fcd0',barrier:'#78bfff',
    armour:'#b8ccd9',reactive:'#ffc061',counter:'#ffcf73'
  };
  const tags={
    blade:'blade',machete:'blade',knife:'blade',spear:'blade',zandatsu:'blade',shuriken:'blade',
    ballistic:'shot',bolt:'shot',card:'shot',precision:'precision',laser:'precision',rail:'precision',
    electric:'electric',emp:'electric',cold:'cold',tranq:'pressure',voice:'psychic',bind:'psychic',
    puppet:'psychic',psychic:'psychic',mist:'psychic',swarm:'psychic',decoy:'psychic',
    grapple:'throw',tentacle:'throw',snare:'snare',wire:'snare',fire:'flame',counter:'counter',
    boomerang:'metal',metal:'metal',barricade:'metal',object:'metal',drone:'metal',armor:'metal',
    explosive:'blast',volatile:'blast',mine:'blast',rocket:'blast'
  };
  const duration={
    shot:13,precision:16,guard:14,reflect:19,parry:18,break:22,armour:15,
    escape:17,heavy:19,blade:16,cold:21,psychic:22,blast:26,pressure:22
  };
  function bind(f,kind,face,power,tag,details){
    const mark={kind,face,power,tag,duration:duration[kind]||16,colour:colours[kind],...details};
    // The pressure front reaches the deck after the initial burst. The spray
    // and the water sample the same delay, including during camera changes.
    if(mark.detonation||f.kind==='blast'&&(kind==='blast'||kind==='flame')){
      const h=Math.abs((root.CQCCombat048Pass8?.FLOOR??568)-mark.y);
      if(h<140)mark.ground={delay:Math.round(h/22),power:1.3-h/170};
    }
    contacts.set(f,mark);
    return mark;
  }

  // Read the same costume, command and direction as the active drawing. A
  // blade command can make contact with a closed fist, a boot or a stock.
  // Never apply that correction to a round fired by the same fighter.
  const sourceCuts={hf:'hf-blue-slash',red:'hf-red-slash',saw:'chainsaw-sparks'};
  const pressure=new WeakMap();
  function surface(f,slot,tag,face){
    return root.CQC_TRANCHANT?.material?.(f,slot,tag,face)||
      root.CQC_FRAPPE?.material?.(f,slot,tag,face);
  }
  function blunt(part){
    return part==='fist'||part==='kick'||part==='stock';
  }
  function corePart(a,name,m){
    const slot=name===a.special?'special':name===a.secondary?'specialDown':
      name===a.backSpecial?'specialBack':name===a.forwardSpecial?'specialForward':
      name==='super'?'super':m.level==='low'?'low':
      name==='light'||name==='airLight'?'light':
      ['medium','heavy','airHeavy','launcher','rush'].includes(name)?'heavy':null;
    if(slot)return surface(a,slot,undefined,a.facing);
  }

  // The same line goes through the attack stroke and the overlap with the defender.
  function line(b,m){
    const height=m.level==='low'?.5:m.slot==='heavy'&&m.tag==='strike'?.045:
      m.level==='high'||m.slot==='light'?.14:.33;
    return b.y+b.h*height;
  }
  // Sample before a reflection moves its round, or a throw displaces its target.
  function capture(a,d,m,q,b,h){
    const face=Math.sign(q?.vx||d.x-a.x||a.face)||1;
    const near=face>0?b.x:b.x+b.w;
    const floor=d.onGround?d.y:root.CQCCombat048Pass8?.FLOOR;
    const low=m.level==='low';
    const metal=d.f.visual?.kind==='machine'||!!d.f.combat.passive?.machine||
      d.f.visual?.outfit==='cyborg'||/cyborg|chassis|mecha|metal[-_]gear/.test(d.f.costume||'');
    let rim=near,x=near,y=b.y+b.h*(low?.8:.45),angle=0;
    // A point-blank reflection can relocate the projectile on its first tick.
    const incomingX=q&&q.x-(q.vx||0),incomingY=q&&q.y-(q.vy||0);
    let inbound;
    if(q){
      // Project the leading edge onto the tick's swept segment. A short hold
      // or a subsequent side switch must not drag the spark to the torso.
      const distance=q.vx?clamp((q.x-near)/q.vx,0,1):0;
      x=clamp(q.x-distance*(q.vx||0),b.x,b.x+b.w);
      y=clamp(q.y-distance*(q.vy||0),b.y,b.y+b.h);
      angle=Math.atan2(q.vy||0,Math.abs(q.vx||0));
      // A straight shot can start inside the guard. Measure its path from
      // launch or reflection before the next parry overwrites the velocity.
      const start=q.reflections?deflections.get(q):0;
      if(q.age>start&&q.vx&&!q.returned&&!m.gravity&&!m.homing&&!m.fuse&&!(q.bounces<m.bounces)){
        const speed=Math.hypot(q.vx,q.vy||0);
        const along=((x-incomingX)*q.vx+(y-incomingY)*(q.vy||0))/speed;
        inbound=Math.max(0,(q.age-start-1)*speed+along);
      }
    }else if(h){
      const top=Math.max(h.y,b.y),bottom=Math.min(h.y+h.h,b.y+b.h);
      if(top<=bottom)y=clamp(line(h,m),top,bottom);
      const left=Math.max(h.x,b.x),right=Math.min(h.x+h.w,b.x+b.w);
      if(left<=right){
        // A wide defender can overlap the attacker's feet. Its outer
        // edge may then sit behind the start of the active strike.
        rim=clamp(near,left,right);
        x=clamp(near+face*Math.min(15,b.w*.16),left,right);
      }
    }else if(m.tag==='wire')y=clamp(d.y-152,b.y,b.y+b.h);
    else if(m.kind==='trap'||m.kind==='stationaryMine')y=b.y+b.h*.81;
    const tag=m.tag,heavy=m.slot==='heavy'||m.slot==='super';
    return (f,result,amount)=>{
      // A timed charge has a separate blast at its fuse. Do not explode the body too.
      const splash=!q&&tags[tag]==='blast'&&(m.fuse||m.kind==='trap'||m.kind==='stationaryMine');
      const close=!q&&m.kind==='melee'&&m.level!=='throw';
      const part=close?surface(a.f,m.slot,tag,a.face):null;
      const held=blunt(part)&&tags[tag]==='blade';
      const direct=metal?'metal':heavy?'heavy':'strike';
      const kind=result==='hit'?(splash?'heavy':held?direct:tags[tag]||direct):result;
      if(result==='escape'){x=f.x;y=f.y;}
      else if(result!=='hit'&&!q)x=rim;
      const power=result==='hit'?clamp(.79+(amount||0)/2200,.79,1.26):1;
      const effect=kind==='armour'||kind==='reactive'||kind==='metal'?'metal-hit':
        (splash||held)&&result==='hit'?'cqc-impact':kind==='blade'?sourceCuts[part]:null;
      const mark=bind(f,kind,face,power,tag,{x,y,angle,metal,low,effect,close,part,
        projectile:!!q,detonation:kind==='blast',floor:floor??null});
      if(result==='guard'&&d.blockstun>0){
        pressure.set(d,{x:x-d.x,y:(y-b.y)/b.h,length:d.blockstun,face:d.face});
      }
      // Two allied melee strikes may share a slot and tag on this tick.
      if(a.actorId&&!q&&m.kind==='melee')mark.actorId=a.actorId;
      // A stopped projectile disappears before scenery observes this step.
      // Keep its identity off the effect and retain the original point.
      if(q){
        rounds.set(f,q);
        if(inbound!==undefined)mark.inbound=inbound;
        if(result==='reflect'){
          deflections.set(q,q.age);
          mark.approach={x:incomingX,y:incomingY};
        }
        if(tag==='ballistic'&&root.CQC_PASS18_VFX_CATALOG?.versusMoveEffects?.[m.id]?.effect==='shotgun-pellets')mark.spread=7;
      }
      else if(m.fuse||m.kind==='trap'||m.kind==='stationaryMine')mark.device=true;
      else if(result==='hit'&&m.level==='throw')mark.toss=true;
    };
  }
  // A parry clears the source attack before the Core renderer runs. Keep its
  // name and tick for one step only. A replay seek, rematch or changed actor
  // cannot supply that sample. No collision or action is triggered here.
  const duels=new WeakMap();
  const closeKinds=new Set(['hit','block','justguard','guardbreak','parry','bladeParry',
    'cqcIntercept','armor','nanoArmor','shieldCut','shieldBlast','objectiveImmune']);
  function clash(e,s,old,hurtbox,hitbox,getMove){
    if(!closeKinds.has(e.type)||e.grapple||e.frame!==s.frame)return;
    const direct=e.type==='hit'||e.type==='shieldCut';
    const target=direct?e.target:e.slot;
    const d=s.fighters[target],a=s.fighters[1-target];
    if(!a||!d||!Number.isFinite(e.y))return;
    const prev=old?.[a.slot],hit=e.type==='hit';
    let source=a;
    if(!a.attack){
      // A regular parry starts a grab. Blade, shield or simultaneous hits
      // can also interrupt the arm before we get to see it.
      if(!prev?.name||prev.actor!==a||prev.used)return;
      source={...a,facing:prev.face,attack:{name:prev.name,t:prev.t+1}};
    }else if(!a.attack.touched||prev?.actor===a&&prev.name===a.attack.name&&prev.used)return;
    if(hit&&(!e.move||source.attack.name!==e.move||a.slot!==e.slot))return;
    const h=hitbox(source);
    if(!h)return;
    const m=getMove(source,source.attack.name);
    if(!m||m.level==='throw')return;
    let receiver=d;
    if(hit&&(e.interruptedMove||m.launch&&d.y===.1)){
      receiver={...d};
      if(m.launch&&d.y===.1)receiver.y=0;
      if(e.interruptedMove)receiver.attack={name:e.interruptedMove,t:e.interruptedFrame};
    }
    const b=hurtbox(receiver);
    const l=Math.max(b.x,h.x),r=Math.min(b.x+b.w,h.x+h.w);
    const low=Math.max(b.y,h.y),high=Math.min(b.y+b.h,h.y+h.h);
    if(!(l<r&&low<high))return;
    const face=source.facing;
    const x=hit?clamp(e.x,l,r):face>0?l:r;
    const y=clamp(!hit&&m.level==='low'?receiver.y+50:e.type==='parry'?receiver.y+145:e.y,low,high);
    return {x,y,face,projectile:false,level:m.level,part:corePart(source,source.attack.name,m)};
  }
  function blows(s,events,hurtbox,hitbox,getMove){
    if(!s||s.boss||!s.fighters||!events||!Number.isFinite(s.frame)||!hurtbox||!hitbox||!getMove)return;
    let view=duels.get(s);
    if(!view){view={0:{},1:{}};duels.set(s,view);}
    const current=view.round===s.round&&view[0].actor===s.fighters[0]&&view[1].actor===s.fighters[1];
    if(current&&view.frame===s.frame&&view.events===events)return view.points;
    const old=current&&view.frame+1===s.frame?view:null;
    let points;
    for(const e of events){
      const p=clash(e,s,old,hurtbox,hitbox,getMove);
      if(p)(points??=new Map()).set(e,p);
    }
    for(const a of s.fighters){
      const prev=view[a.slot];if(!prev)continue;
      prev.actor=a;prev.face=a.facing;prev.name=a.attack?.name;
      prev.used=a.attack?.touched;prev.t=a.attack?.t;
    }
    view.frame=s.frame;view.round=s.round;view.events=events;view.points=points;
    return points;
  }
  const coreKinds={
    block:'guard',justguard:'parry',parry:'parry',bladeParry:'parry',deflect:'reflect',
    throwtech:'escape',guardbreak:'break',armor:'armour',nanoArmor:'armour',shieldCut:'break',
    fieldDeflect:'barrier',objectiveImmune:'barrier',shieldBlast:'reactive',disarm:'metal',
    explosion:'blast',shatter:'metal',burst:'escape'
  };
  // Core records the move name, including encounter prefixes on incoming fire.
  const coreTags={
    bullet:'ballistic',ricochet:'ballistic',ohBuckshot:'ballistic',gatling:'ballistic',
    gun:'ballistic',guns:'ballistic',aimed:'ballistic',volley:'ballistic',
    hornet:'swarm',nitrogen:'cold',coldField:'cold',flamePatch:'fire',napalm:'fire',
    laserBolt:'laser',railgun:'rail',beam:'laser',debris:'metal',rod:'metal',
    shock:'electric',orb:'electric',zgShuriken:'blade',whip:'blade',dwarf:'drone',
    rocketArm:'metal',water:'tranq',wave:'tranq',seeker:'explosive',missile:'explosive',
    rocket:'explosive',mortar:'explosive',grenade:'explosive',zgGrenade:'explosive'
  };
  const detonations=new WeakMap();
  function linkedBlast(q){
    const f=detonations.get(q);
    return !!f&&Math.round((.65-f.life)*60)<duration.blast;
  }
  function core(f,p,move,contact){
    const hit=f.type==='hit';
    // The effect is a visual copy. Keep the original event for audio and replay.
    if(contact){f.x=contact.x;f.y=contact.y;}
    const material=contact?.kind||move?.projectile?.kind||f.move?.split('-').at(-1);
    const tag=f.tag||(move?.blade&&!blunt(contact?.part)?'blade':f.grapple?'grapple':coreTags[material]||material);
    const kind=hit?(f.counter?'counter':contact?.splash?'heavy':tags[tag]||(f.damage>=900?'heavy':'strike')):
      f.type==='block'&&f.barrier?'barrier':coreKinds[f.type];
    if(!kind)return;
    const face=contact?.face||(p?.facing||(f.slot===1?-1:1))*(hit||f.type==='shieldCut'?1:-1);
    const effect=hit?(contact?.splash?'cqc-impact':kind==='blade'&&sourceCuts[contact?.part]||
      root.CQC_PASS18_VFX_CATALOG?.fxTags[tag]):f.type==='shieldBlast'&&!f.damage?'metal-hit':null;
    const mark=bind(f,kind,face,hit?clamp(.8+(f.damage||0)/3400,.8,1.26):1,tag,{x:f.x,y:-f.y,effect});
    if(contact){
      mark.floor=0;mark.projectile=contact.projectile??hit;mark.spread=contact.spread;
      mark.low=contact.level==='low';mark.close=contact.projectile===false;mark.part=contact.part;
      if(contact.reflected===false&&f.type==='deflect')mark.cut=true;
      if(contact.field){
        mark.field=contact.field;
        mark.colour=contact.field==='swarmBlock'?'#f8c763':'#a2e8cd';
      }
      if(f.type==='bladeParry')mark.blade=true;
      if(f.type==='justguard')mark.perfect=true;
      if(contact.shell){
        mark.shell=contact.shell.kind;mark.grounded=mark.shell!=='zgGrenade'||contact.shell.y<=87;
        detonations.set(contact.shell,f);
      }
    }
  }
  function point(f){
    const mark=contacts.get(f);
    if(mark)return mark;
    if(f.kind==='blast'){
      const kind=tags[f.tag]||'blast';
      // The trap already has an impact on the victim. Keep its dust or casing
      // at the foot of the device without emitting a second hit.
      const secondary=['snare','wire','barricade','decoy','drone','puppet'].includes(f.tag);
      return bind(f,kind,1,1,f.tag,{x:f.x,y:f.y,floor:568,secondary});
    }
    if(f.kind==='hit')return bind(f,tags[f.tag]||'strike',1,.84,f.tag,{x:f.x,y:f.y});
    if(f.kind==='ring'&&f.tag==='counter'&&!f.text)
      return bind(f,'metal',1,.84,f.tag,{x:f.x,y:f.y});
  }

  // Each stroke has two tips and a displaced spine. The two edges separate
  // on contact and coalesce as the wave travels away from its origin.
  function ribbon(c,x,y,u,v,a,b,w,ink){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);
    c.quadraticCurveTo(u+w*(b-y),v-w*(a-x),x,y);c.fillStyle=ink;c.fill();
  }
  function wave(c,x,r,bend,w,ink){
    ribbon(c,x+bend,-r,x-bend,0,x+bend,r,w,ink);
  }
  function outline(c,colour,width=1.8){
    c.lineJoin='round';c.lineWidth=width;c.strokeStyle=edge;c.stroke();
    c.fillStyle=colour;c.fill();
  }
  const punch=[[83,-4],[42,-38],[19,41],[-25,-50],[-55,18],[-33,39],[62,21],[-69,-12]];
  const steel=[[-104,-35],[-38,-51],[18,-35],[-80,20],[-35,44],[48,4],[-76,-8]];
  const fire=[[-96,-14],[73,-44],[18,-76],[-57,-50],[87,14],[-36,35],[39,49],[-12,-59]];
  const needle=[[-91,-4],[47,-32],[66,14],[18,30],[-30,29],[-52,-23],[100,-7]];
  const ice=[[-8,-62],[37,-47],[48,28],[-43,-23],[28,59],[-18,34],[-62,21],[59,-4]];
  function burst(c,points,t,ink,reduced){
    for(let layer=0;layer<(reduced?1:2);layer++){
      c.beginPath();
      for(let i=0;i<points.length;i++){
        const [x,y]=points[i],u=clamp(t*(1+.06*(i%3)),0,1);
        const outer=(layer?.88:1)*(.32+.68*(1-(1-u)**3));
        const inner=outer*Math.min(.95,u*u*1.6);
        const width=(layer?.029:.083)*(1-u)*(i%3===0?1:.64);
        const centre=inner+(outer-inner)*.32;
        // Tip, two bevels and a notch. Different weights give the shards a
        // small downward arc after they leave the point of contact.
        const drop=u*u*(7+i*2);
        c.moveTo(x*inner,y*inner+drop);c.lineTo(x*centre-y*width,y*centre+x*width+drop);
        c.lineTo(x*outer,y*outer+drop);
        c.lineTo(x*centre+y*width*.65,y*centre-x*width*.65+drop);
        c.closePath();
      }
      if(layer){c.fillStyle=white;c.fill();}
      else outline(c,ink,1.3);
    }
  }
  function shine(c,r,ink,t){
    const glow=c.createRadialGradient(0,0,1,0,0,r);
    glow.addColorStop(0,white+'cf');glow.addColorStop(.24,ink+'72');glow.addColorStop(1,ink+'00');
    c.save();c.globalAlpha*=Math.max(0,1-1.6*t);
    c.fillStyle=glow;c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  function plate(c,t,ink,reactive,tip){
    const r=17+22*t;
    c.beginPath();
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,dx=Math.sin(a)*r,dy=Math.cos(a)*r;
      c.lineTo(dx*.8,dy);
    }
    c.closePath();c.lineWidth=7*(1-t)+1;c.strokeStyle=edge;c.stroke();
    c.lineWidth=4*(1-t)+1;c.strokeStyle=ink;c.stroke();
    if(reactive)burst(c,steel,t,ink,true);
    else wave(c,-r*.9,r*.84,6,.16,tip);
  }
  function arc(c,t,ink,tip){
    const reach=19+62*(1-(1-t)**2);
    for(let side=-1;side<=1;side+=2){
      c.beginPath();c.moveTo(reach*side*t*.6,5*t);
      c.lineTo(reach*side*.38,-12*side);
      c.lineTo(reach*side*.32,7*side);
      c.lineTo(reach*side*.67,-(9+15*t)*side);
      c.lineTo(reach*side*.6,-4*side);
      c.lineTo(reach*side,(-31+19*t)*side);
      c.lineJoin='miter';c.lineWidth=6*(1-t)+1;c.strokeStyle=ink;c.stroke();
      c.lineWidth=2*(1-t);c.strokeStyle=tip;c.stroke();
    }
  }
  // A planted block vents sideways. A round shell throws a small fan over
  // the fireball. The mine ejects more steeply, in the same footprint.
  const splinters=[[-71,59],[94,48],[38,97],[-31,114],[-97,35],[69,82]];
  function casing(c,mark,t,ink,opts){
    if(t>=.72)return;
    const floor=-mark.y-1,u=t/.72,w=1-u;
    const block=mark.shell==='ohPlastic'||mark.shell==='charge',mine=mark.shell==='zgMine';
    if(mark.grounded){
      const span=22+88*(1-(1-Math.min(1,t*3))**3);
      ribbon(c,-span,floor,0,floor-6,span,floor,.03*w,ink);
      if(block)for(const side of [-1,1]){
        const end=span*side;
        ribbon(c,end*.26,floor-8,end*.74,floor-30,end,floor-5,-.11*w*side,ink);
      }
    }
    if(block||opts.spray===false)return;
    const count=opts.quality===2?2:opts.noFlash?4:6;
    for(let i=0;i<count;i++){
      const [x,h]=splinters[i],reach=mine?x*.58:x,height=mine?h+16:h;
      const v=.08+u*.92,a=v-.065;
      const base=mark.grounded?floor-3:0;
      const head=base-4*height*v*(1-v),tail=base-4*height*a*(1-a);
      ribbon(c,reach*a,tail,reach*(a+v)*.5,(tail+head)*.5,reach*v,head,.24*w,ink);
    }
  }

  // Three unequal facets peel off each lip of the guard. Position and
  // angular velocity are sampled on the original contact clock.
  const flakes=[[-68,-84,6,2.1],[-45,11,4,-3.6],[-24,-112,5,4.2],
    [-94,-38,3,-1.7],[-34,-43,3,3.8],[-59,24,3,-2.8]];
  function chips(c,t,ink,tip,opts,split=false){
    if(opts.reducedMotion||opts.spray===false||t>.94)return;
    const count=opts.quality===2?2:opts.noFlash?3:split?6:4;
    for(let i=0;i<count;i++){
      const [x,y,size,spin]=flakes[i],u=clamp((t-.034*(i%3))*1.16,0,1);
      if(!u||u===1)continue;
      const flight=u*(1.46-.46*u);
      const px=x*flight*(split&&i%3!==0?-.85:1);
      const py=y*u+(45+6*i)*u*u;
      const r=size*Math.min(1,6*u,2.3*(1-u))*(split?1.32:.76);
      const a=spin*(.7+u),dx=Math.cos(a)*r,dy=Math.sin(a)*r;
      c.beginPath();c.moveTo(px+dx,py+dy);
      c.lineTo(px-dy*.54,py+dx*.54);c.lineTo(px-dx*1.6,py-dy*1.6);
      c.lineTo(px+dy*.39,py-dx*.39);c.closePath();
      outline(c,i%3===0?tip:ink,1);
    }
  }
  // Three adjoining cells close on the stopped round. The magnetic
  // screen uses two concentric sweeps at its own interception point.
  function screen(c,field,t,ink,tip){
    const u=1-(1-t)**3,r=6+u*7;
    if(field==='swarmBlock'){
      for(const row of [-1,0,1]){
        const x=row?r*1.5:0,y=row*r*.866;
        c.beginPath();
        for(let i=0;i<6;i++){
          const a=Math.PI*i/3;
          c.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
        }
        c.closePath();
        c.lineWidth=5*(1-t)+.9;c.strokeStyle=edge;c.stroke();
        c.lineWidth=2.5*(1-t)+.8;c.strokeStyle=row===0?tip:ink;c.stroke();
      }
      wave(c,-r,2.1*r,-12,-.17*(1-t),ink);
    }else{
      for(const i of [0,1]){
        const x=6-(14+32*u)*i,h=1.6*r+19+5*i;
        wave(c,x,h,-21,-.19*(1-t),ink);
        wave(c,x,h,-20,-.06*(1-t),tip);
      }
    }
  }
  function stop(c,mark,t,ink,tip,opts){
    const broken=mark.kind==='break',w=1-t;
    const radius=15+(broken?58:49)*(1-w*w*w);
    const split=broken?3+34*t:2+10*t;
    const notch=broken?-2+7*t:7*w;
    // The compressed rim opens in two. On a break, the two edges leave
    // the centre independently and retain traces of the old blue guard.
    for(const sign of [-1,1]){
      const x=notch+(broken?sign*9*t:0),y=sign*split;
      const end=x+12+(broken?32:8)*t;
      const top=y+sign*radius*(sign===1?.83:1);
      const turn=y+sign*radius*.56;
      ribbon(c,x,y,x-17,turn,end,top,-sign*.36*w,edge);
      ribbon(c,x,y,x-15,turn,end,top,-sign*.29*w,broken?colours.guard:ink);
      ribbon(c,x,y,x-13,turn,end,top,-sign*.083*w,tip);
      if(broken){
        const chip=sign*(6+18*t);
        ribbon(c,x-1,y,x-19+chip,turn*.38,x-25,turn,.19*w*sign,ink);
      }else{
        const end=-radius*(sign<0?.96:.63);
        ribbon(c,-3,y,-22,y+sign*5,end,y+sign*radius*.42,-sign*.115*w,ink);
      }
    }
    if(broken){
      c.beginPath();c.moveTo(-26*t,-12);c.lineTo(1,-5);c.lineTo(-8,1);
      c.lineTo(7,6);c.lineTo(9+20*t,16);c.strokeStyle=ink;c.lineWidth=3.5*w+.6;c.stroke();
    }
    chips(c,t,broken?colours.guard:ink,tip,opts,broken);
  }
  function riposte(c,mark,t,ink,tip,opts){
    const w=1-t,r=14+62*(1-w*w*w),rail=mark.blade||mark.cut;
    // A cut continues through the incoming object. A reflection instead
    // forks back along its arrival, towards the firing side.
    if(mark.kind==='reflect'&&!mark.cut){
      for(const s of [-1,1]){
        const end=-r*(s<0?1.12:.9),y=s*r*(s<0?.42:.28);
        ribbon(c,3-t*12,0,-r*.27,s*13,end,y,s*.18*w,ink);
        ribbon(c,2-t*12,0,-r*.29,s*10,end,y,s*.064*w,tip);
      }
      wave(c,6+t*12,r*.7,-23,-.15*w,ink);
      wave(c,6+t*12,r*.7,-23,-.048*w,tip);
    }else if(mark.perfect){
      const offset=6+14*t;
      wave(c,offset,r*.8,-18,-.21*w,ink);
      wave(c,offset,r*.8,-18,-.065*w,tip);
      ribbon(c,0,0,-16,-r*.44,-r*.67,-r*.69,.109*w,ink);
      ribbon(c,0,0,-20,-r*.14,-r*.79,-r*.12,.063*w,tip);
    }else{
      const k=rail?.66:.95;
      ribbon(c,-r*k,r*.64,7,-4,r*.61,-r,-.15*w,ink);
      ribbon(c,-r*k,r*.64,4,-7,r*.61,-r,-.049*w,tip);
      if(rail)ribbon(c,-r*.35,r*.61,13,-2,r*.58,-r*.77,-.063*w,ink);
      else wave(c,-t*31,r*.65,21,.14*w,ink);
      ribbon(c,-r*.64,-r*.38,1,-6,r*.47,r*.56,.13*w,ink);
    }
    chips(c,t,ink,tip,opts,!!mark.cut);
  }
  // Match the footprint of a boot, claw, stock or casing to the surface
  // on the source frame. Keep the centre hollow while the body recoils.
  function imprint(c,part,t,r,ink,tip,opts){
    const w=1-t;
    switch(part){
      case 'kick':case 'boot':
        ribbon(c,-r*.95,6,-3,-9,r*.98,-4,.09*w,ink);
        ribbon(c,-r*.64,2,3,-7,r*.65,-2,.033*w,tip);
        wave(c,15+t*19,r*.46,-21,-.19*w,ink);
        c.scale(1.13,.77);
        break;
      case 'saw':
        for(let i=0;i<4;i++){
          const x=i*7-12,y=-x*.48;
          ribbon(c,x-r*.45,y+r*.37,x-2,y+3,x+r*.23,y-r*.29,-.20*w,ink);
        }
        ribbon(c,-r*.81,r*.42,2,2,r*.66,-r*.51,-.059*w,tip);
        chips(c,t,ink,tip,opts,true);
        return true;
      case 'claw':
        for(let i=-1;i<=1;i++){
          const a=i*11,len=r*(i?.69:.91);
          ribbon(c,a-len,len*.67,9+a,2,len*.46+a,-len,-.116*w,ink);
          ribbon(c,a-len,len*.67,6+a,1,len*.46+a,-len,-.044*w,tip);
        }
        return true;
      case 'tentacle':
        ribbon(c,-r*.88,r*.42,-12,-r*.97,r*.54,7,.16*w,ink);
        ribbon(c,-r*.58,r*.26,8,-r*.69,r*.68,12,.074*w,tip);
        wave(c,2+t*18,r*.55,-19,-.122*w,ink);
        return true;
      case 'box':{
        // A broad fold under pressure, with one crease at each corner.
        for(const s of [-1,1]){
          const x=8+22*t,y=s*r*.47;
          ribbon(c,x,0,x+6,y*.52,x-2,y,.21*w*s,ink);
          ribbon(c,x-2,y,1,y*.72,-r*.54,y*.74,-.08*w*s,ink);
          ribbon(c,x-4,y,x-9,y*.45,x-19,y*.12,.098*w*s,tip);
        }
        return true;
      }
      case 'gear':
        for(const s of [-1,1]){
          const y=s*r*.41;
          ribbon(c,-r*.82,y*.25,-9,y*.56,r*.13,y,-.13*w*s,tip);
          ribbon(c,3,y,13,y*1.1,r*.48,0,.19*w*s,ink);
          ribbon(c,18,y*1.26,30,y*1.21,r*.79,0,.12*w*s,ink);
        }
        chips(c,t,ink,tip,opts);
        return true;
      case 'stock':{
        const span=.42;
        for(const s of [-1,1]){
          const x=10+t*31,y=s*r*span;
          ribbon(c,x,0,x+1,y*.62,x-9,y,.26*w*s,ink);
          ribbon(c,x-9,y,-r*.12,y*.94,-r*.73,y*.34,-.126*w*s,tip);
        }
        chips(c,t,ink,tip,opts);
        return true;
      }
    }
    return false;
  }

  function draw(c,mark,progress,opts){
    const reduced=opts.reducedMotion,t=reduced?.22:progress;
    const k=mark.kind,r=18+63*(1-(1-t)**3);
    const ink=k==='blade'&&mark.part==='red'?'#ff8b79':k==='blade'&&mark.part==='saw'?'#ffc677':
      (k==='strike'||k==='heavy')&&mark.part==='box'?'#edce96':mark.colour;
    const tip=reduced||opts.noFlash!==false?ink:white;
    const w=1-t;
    c.save();
    c.globalAlpha*=reduced?.61:opts.noFlash!==false?.54:.96;
    if(mark.low)c.scale(1,.74);
    const quiet=reduced||opts.noFlash!==false;
    if(!quiet&&t<.62)shine(c,r*.8+15,ink,t);
    if(mark.field)screen(c,mark.field,t,ink,tip);
    else switch(k){
      case 'guard':case 'break':stop(c,mark,t,ink,tip,opts);break;
      case 'reflect':case 'parry':riposte(c,mark,t,ink,tip,opts);break;
      case 'counter':
        // The opposing parry already has a cross. Keep its immediate
        // counter closer to the recipient, travelling the other way.
        wave(c,6+t*27,r*.62,-26,-.21*w,ink);
        wave(c,6+t*27,r*.62,-26,-.072*w,tip);
        ribbon(c,-r*.73,r*.24,1,1,r*.56,-r*.46,-.089*w,ink);
        break;
      case 'blade':
        if(mark.part==='claw'||mark.part==='saw'){
          imprint(c,mark.part,t,r,ink,tip,opts);
          break;
        }
        if(mark.part==='knife')c.scale(.65,.78);
        ribbon(c,-r*.86,r*.67,8,-2,r*.92,-r*1.03,-.16*w,ink);
        ribbon(c,-r*.86,r*.67,1,-7,r*.92,-r*1.03,-.055*w,tip);
        ribbon(c,-r*.67,r*.66,47,-21,r*.56,-r*.83,-.1*w,ink);
        ribbon(c,-r*.8,r*.45,4,-5,r*.41,-r*.65,-.048*w,ink);
        ribbon(c,-r*.43,-r*.1,5,0,r*.44,r*.13,.078*w,tip);
        if(mark.metal)chips(c,t,ink,tip,opts);
        break;
      case 'armour':case 'barrier':case 'reactive':
        plate(c,t,ink,k==='reactive',tip);
        if(k==='barrier')wave(c,-8,r,20,.14*w,ink);
        break;
      case 'throw':case 'escape':case 'snare':
        for(const s of [-1,1]){
          c.save();c.scale(s,1);
          const x=k==='escape'?-r:-(7+34*w);
          if(k==='escape'){
            const a=x*.5;
            c.beginPath();c.moveTo(x,0);c.lineTo(a,r*.51);c.lineTo(a-5,10);
            c.lineTo(x+10,0);c.lineTo(a-5,-10);c.lineTo(a,-r*.51);c.closePath();
            outline(c,ink);wave(c,x+3,r*.4,19,.064*w,tip);
          }else{
            wave(c,x,r*.52,22,.27*w,ink);wave(c,x,r*.52,22,.082*w,tip);
            wave(c,x-7,r*.32,18,.095*w,ink);
          }
          if(k==='snare')ribbon(c,-r,8,r*.1,5,r*.55,-r*.68,.066*w,ink);
          c.restore();
        }
        break;
      case 'electric':arc(c,t,ink,tip);break;
      case 'pressure':
        wave(c,-t*16,r*.63,26,.17*w,ink);
        wave(c,t*16,r*.63,-26,-.17*w,ink);
        wave(c,t*38,r*.41,-15,-.095*w,tip);
        break;
      case 'psychic':
        c.rotate(2*t-.64);
        for(let i=0;i<3;i++){
          ribbon(c,-r*.6,r*.16,-r*.14,-r*.92,r*.67,-r*.22,.19*w,ink);
          ribbon(c,-r*.4,-r*.05,-r*.14,-r*.72,r*.5,-r*.31,.07*w,tip);
          c.rotate(Math.PI*2/3);
        }
        break;
      case 'flame':case 'blast':
        if(mark.shell&&!reduced)casing(c,mark,t,tip,opts);
        if(k==='flame')c.rotate(-.6);
        c.scale(1,.8);
        burst(c,fire,t,ink,quiet);
        if(k==='blast'){
          ribbon(c,-r*1.3,4,0,-8,r*1.3,4,-.038*w,tip);
          ribbon(c,-r*.8,-r*.18,0,-r*.93,r*.56,-r*.4,.057*w,ink);
        }
        break;
      default:
        if(mark.part&&(k==='heavy'||k==='strike'||k==='metal')&&
           imprint(c,mark.part,t,r,ink,tip,opts))break;
        if(k==='shot'&&mark.spread){
          const half=mark.spread/mark.power;
          for(const side of [-1,1]){
            const h=side*(half+r*.24*t);
            ribbon(c,-r*1.14,h*.52,-r*.32,h*.82,r*.36,h,.046*w*side,tip);
          }
          c.scale(1,.74);
        }else if(k==='shot'||k==='precision'){
          c.scale(1,.66);
          ribbon(c,-r*1.42,0,-7,-4,r*.61,3,.08*w,tip);
        }else if((k==='heavy'||k==='strike')&&mark.part!=='boot'&&mark.part!=='kick'){
          wave(c,13+t*21,r*.72,-19,-.17*w,ink);
          if(k==='heavy')wave(c,22+t*34,r,-28,-.06*w,tip);
        }else if(k==='cold')c.rotate(.95);
        const rays=k==='metal'||mark.metal?steel:k==='precision'||k==='shot'?needle:k==='cold'?ice:punch;
        burst(c,rays,t,ink,quiet);
    }
    c.restore();
  }

  function guard(c,p,b,view){
    const a=p.attack,m=a?.def,parry=m?.kind==='parry'&&a.t>=m.startup&&a.t<m.startup+m.active;
    if(!parry&&!p.block&&!p.blockstun||p.life<=0||p.hit&&!parry)return;
    const z=view.zoom,front=p.face>0?b.x+b.w:b.x;
    const t=!parry||view.reducedMotion?.5:(a.t-m.startup+.5)/m.active;
    let centre=.5,push=0;
    // The block input is unavailable during blockstun. Follow its actual
    // duration, including after a released key, without sampling wall time.
    const impact=!parry&&p.blockstun>0&&!view.reducedMotion&&pressure.get(p);
    if(impact&&impact.face===p.face&&p.blockstun<=impact.length){
      const u=1-p.blockstun/impact.length;
      push=(u===0?.72:(1-u*u*(3-2*u))*Math.cos(2.42*u));
      centre+=clamp(impact.y-.5,-.17,.17)*Math.max(0,push);
    }
    const r=Math.min(clamp(b.h*(parry?.36:.29),22,108),b.h*.44);
    const ink=parry?colours.parry:p.guard<=25?colours.break:colours.guard;
    const rim=push>0?front+(clamp(p.x+impact.x,b.x,b.x+b.w)-front)*push:front;
    c.save();c.translate(view.toX(rim),view.toY(b.y+b.h*centre));c.scale(p.face*z,z);
    c.globalAlpha*=view.noFlash||view.reducedMotion?.74:.93;
    const x=4+(parry?Math.sin(t*Math.PI)*9:0)-push*8;
    const bend=-16+8*push;
    wave(c,x,r,bend,-.095,edge);wave(c,x,r,bend,-.04,ink);
    if(parry){
      if(m.parryMode==='projectile')wave(c,x+10,r*.77,-16,-.083,ink);
      else ribbon(c,-10,r*.68,x*2,0,x+18,-r*.77,-.085,ink);
    }else if(push>0){
      c.globalAlpha*=push;
      wave(c,x+5,r*.68,-12,-.068,ink);
    }
    c.restore();
  }

  // A whiff gets a stroke with a thin leading edge. Only confirmed contacts
  // get the opposing fan and fragments drawn by draw().
  function melee(c,move,phase,zoom,opts){
    const t=opts.reducedMotion?.5:phase;
    const reach=move.reach;
    if(!(reach>0))return;
    c.save();c.scale(zoom,zoom);
    c.globalAlpha*=opts.noFlash||opts.reducedMotion?.52:.83;
    const kind=tags[move.tag],low=move.level==='low';
    const ink=colours[kind]||(low?'#ffcf84':'#ffeba7');
    const x=reach*(.82+.18*(1-(1-t)**2)),r=Math.min(low?18:42,x*.31);
    if(kind==='blade'||kind==='throw'||low){
      const y=r*(.75-t*1.5);
      ribbon(c,x*.13,r,x*.57,-r*1.16,x,y,.17,ink);
      ribbon(c,x*.44,-r*.21,x*.69,-r*.72,x,y,.067,opts.noFlash||opts.reducedMotion?ink:white);
    }else if(kind==='electric'){
      c.translate(x*.64,0);c.scale(x/140,.55);arc(c,t,ink,opts.noFlash||opts.reducedMotion?ink:white);
    }else{
      for(const s of [-1,1])ribbon(c,x*.18,r*s,x*.66,r*.73*s,x,r*.15*s,.062*s,ink);
      wave(c,x,r*.82,-12,-.115,ink);
    }
    c.restore();
  }
  root.CQC_IMPACTS=Object.freeze({capture,core,blows,linkedBlast,point,round:f=>rounds.get(f),line,draw,guard,melee});
})(globalThis);
