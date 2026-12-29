/* Local contact drawings, timed by the existing FX clock. The contact lives
 * only as long as its effect, outside the match and the replay stream. */
(function(root){
  'use strict';
  const contacts=new WeakMap(),rounds=new WeakMap();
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
    const low=m.level==='low';
    const metal=d.f.visual?.kind==='machine'||!!d.f.combat.passive?.machine||
      d.f.visual?.outfit==='cyborg'||/cyborg|chassis|mecha|metal[-_]gear/.test(d.f.costume||'');
    let x=near,y=b.y+b.h*(low?.8:.45),angle=0;
    if(q){
      // Project the leading edge onto the tick's swept segment. A short hold
      // or a subsequent side switch must not drag the spark to the torso.
      const distance=q.vx?clamp((q.x-near)/q.vx,0,1):0;
      x=clamp(q.x-distance*(q.vx||0),b.x,b.x+b.w);
      y=clamp(q.y-distance*(q.vy||0),b.y,b.y+b.h);
      angle=Math.atan2(q.vy||0,Math.abs(q.vx||0));
    }else if(h){
      const top=Math.max(h.y,b.y),bottom=Math.min(h.y+h.h,b.y+b.h);
      if(top<=bottom)y=clamp(line(h,m),top,bottom);
      const left=Math.max(h.x,b.x),right=Math.min(h.x+h.w,b.x+b.w);
      if(left<=right)x=clamp(near+face*Math.min(15,b.w*.16),left,right);
    }else if(m.tag==='wire')y=clamp(d.y-152,b.y,b.y+b.h);
    else if(m.kind==='trap'||m.kind==='stationaryMine')y=b.y+b.h*.81;
    const tag=m.tag,heavy=m.slot==='heavy'||m.slot==='super';
    return (f,result,amount)=>{
      // A timed charge has a separate blast at its fuse. Do not explode the body too.
      const splash=!q&&tags[tag]==='blast'&&(m.fuse||m.kind==='trap'||m.kind==='stationaryMine');
      const kind=result==='hit'?(splash?'heavy':tags[tag]||(metal?'metal':heavy?'heavy':'strike')):result;
      if(result==='escape'){x=f.x;y=f.y;}
      else if(result!=='hit'&&!q)x=near;
      const power=result==='hit'?clamp(.79+(amount||0)/2200,.79,1.26):1;
      const effect=kind==='armour'||kind==='reactive'||kind==='metal'?'metal-hit':splash&&result==='hit'?'cqc-impact':null;
      const mark=bind(f,kind,face,power,tag,{x,y,angle,metal,low,effect,
        projectile:!!q,detonation:kind==='blast',floor:d.onGround?d.y:null});
      // Two allied melee strikes may share a slot and tag on this tick.
      if(a.actorId&&!q&&m.kind==='melee')mark.actorId=a.actorId;
      // A stopped projectile disappears before scenery observes this step.
      // Keep its identity off the effect and retain the original point.
      if(q){
        rounds.set(f,q);
        if(tag==='ballistic'&&root.CQC_PASS18_VFX_CATALOG?.versusMoveEffects?.[m.id]?.effect==='shotgun-pellets')mark.spread=7;
      }
      else if(m.fuse||m.kind==='trap'||m.kind==='stationaryMine')mark.device=true;
      else if(result==='hit'&&m.level==='throw')mark.toss=true;
    };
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
    const tag=f.tag||(move?.blade?'blade':f.grapple?'grapple':coreTags[material]||material);
    const kind=hit?(f.counter?'counter':contact?.splash?'heavy':tags[tag]||(f.damage>=900?'heavy':'strike')):
      f.type==='block'&&f.barrier?'barrier':coreKinds[f.type];
    if(!kind)return;
    const face=contact?.face||(p?.facing||(f.slot===1?-1:1))*(hit||f.type==='shieldCut'?1:-1);
    const effect=hit?(contact?.splash?'cqc-impact':root.CQC_PASS18_VFX_CATALOG?.fxTags[tag]):null;
    const mark=bind(f,kind,face,hit?clamp(.8+(f.damage||0)/3400,.8,1.26):1,tag,{x:f.x,y:-f.y,effect});
    if(contact){
      mark.floor=0;mark.projectile=hit;mark.spread=contact.spread;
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
  function plate(c,t,ink,reactive){
    const r=17+22*t;
    c.beginPath();
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,dx=Math.sin(a)*r,dy=Math.cos(a)*r;
      c.lineTo(dx*.8,dy);
    }
    c.closePath();c.lineWidth=7*(1-t)+1;c.strokeStyle=edge;c.stroke();
    c.lineWidth=4*(1-t)+1;c.strokeStyle=ink;c.stroke();
    if(reactive)burst(c,steel,t,ink,true);
    else wave(c,-r*.9,r*.84,6,.16,white);
  }
  function arc(c,t,ink){
    const reach=19+62*(1-(1-t)**2);
    for(let side=-1;side<=1;side+=2){
      c.beginPath();c.moveTo(reach*side*t*.6,5*t);
      c.lineTo(reach*side*.38,-12*side);
      c.lineTo(reach*side*.32,7*side);
      c.lineTo(reach*side*.67,-(9+15*t)*side);
      c.lineTo(reach*side*.6,-4*side);
      c.lineTo(reach*side,(-31+19*t)*side);
      c.lineJoin='miter';c.lineWidth=6*(1-t)+1;c.strokeStyle=ink;c.stroke();
      c.lineWidth=2*(1-t);c.strokeStyle=white;c.stroke();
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

  function draw(c,mark,progress,opts){
    const reduced=opts.reducedMotion,t=reduced?.22:progress;
    const k=mark.kind,ink=mark.colour,r=18+63*(1-(1-t)**3);
    const tip=reduced||opts.noFlash!==false?ink:white;
    const w=1-t;
    c.save();
    c.globalAlpha*=reduced?.61:opts.noFlash!==false?.54:.96;
    if(mark.low)c.scale(1,.74);
    const quiet=reduced||opts.noFlash!==false;
    if(!quiet&&t<.62)shine(c,r*.8+15,ink,t);
    switch(k){
      case 'guard':case 'break':
        if(k==='break'){
          c.rotate(-.16);
          burst(c,punch,t,ink,quiet);
          c.rotate(.31);
        }else{
          wave(c,1,r*.87,21,.29*w,ink+'50');
          wave(c,1,r*.87,21,.066*w,tip);
        }
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          const split=k==='break'?t*67:t*17;
          if(k==='break'){
            const x=12+t*30,y=13+split;
            c.beginPath();c.moveTo(x,-y);c.lineTo(x+10,-y-r*.61);
            c.lineTo(x-11,-y-r*.18);c.lineTo(x-2,-y-r*.21);c.closePath();
            outline(c,colours.guard);
            ribbon(c,x-4,-y-r*.21,x+5,-y-r*.43,x+10,-y-r*.61,.18*w,tip);
          }
          ribbon(c,3,-split,-9,-r*.62,23,-r-split*.37,-.34*w,edge);
          ribbon(c,3,-split,-8,-r*.62,21,-r-split*.37,-.28*w,ink);
          ribbon(c,2,-split,0,-r*.62,21,-r-split*.37,-.075*w,tip);
          ribbon(c,-8,-8,-27,-12,-r*.84,-r*.56,-.11*w,ink);
          c.restore();
        }
        break;
      case 'reflect':
        for(const s of [-1,1]){
          c.save();c.scale(1,s);
          ribbon(c,r*.13,0,-r*.22,-12,-r,-r*.59,-.18*w,ink);
          ribbon(c,-r*.19,-13,-r*.48,-18,-r,-r*.59,-.067*w,tip);
          c.restore();
        }
        wave(c,t*14,r,-33,-.18*w,ink);
        wave(c,t*14,r,-33,-.055*w,tip);
        break;
      case 'parry':case 'counter':case 'blade':
        if(k==='counter')c.rotate(.19);
        ribbon(c,-r*.86,r*.67,8,-2,r*.92,-r*1.03,-.16*w,ink);
        ribbon(c,-r*.86,r*.67,1,-7,r*.92,-r*1.03,-.055*w,tip);
        if(k==='blade'){
          ribbon(c,-r*.67,r*.66,47,-21,r*.56,-r*.83,-.1*w,ink);
          ribbon(c,-r*.8,r*.45,4,-5,r*.41,-r*.65,-.048*w,ink);
          ribbon(c,-r*.43,-r*.1,5,0,r*.44,r*.13,.078*w,tip);
        }else{
          ribbon(c,-r*.75,-r*.54,9,-11,r*.48,r*.71,.18*w,ink);
          ribbon(c,-r*.75,-r*.54,15,-14,r*.48,r*.71,.06*w,tip);
          wave(c,-t*31,r*.72,25,.17*w,ink);
        }
        break;
      case 'armour':case 'barrier':case 'reactive':
        plate(c,t,ink,k==='reactive');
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
      case 'electric':arc(c,t,ink);break;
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
        }else if(k==='heavy'||k==='strike'){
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
    if(!parry&&!p.block||p.life<=0)return;
    const z=view.zoom,front=p.face>0?b.x+b.w:b.x;
    const t=!parry||view.reducedMotion?.5:(a.t-m.startup+.5)/m.active;
    const r=clamp(b.h*(parry?.36:.29),22,108);
    const ink=parry?colours.parry:p.guard<=25?colours.break:colours.guard;
    c.save();c.translate(view.toX(front),view.toY(b.y+b.h*.5));c.scale(p.face*z,z);
    c.globalAlpha*=view.noFlash||view.reducedMotion?.74:.93;
    const x=4+(parry?Math.sin(t*Math.PI)*9:0);
    wave(c,x,r,-16,-.095,edge);wave(c,x,r,-16,-.04,ink);
    if(parry){
      if(m.parryMode==='projectile')wave(c,x+10,r*.77,-16,-.083,ink);
      else ribbon(c,-10,r*.68,x*2,0,x+18,-r*.77,-.085,ink);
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
      ribbon(c,x*.44,-r*.21,x*.69,-r*.72,x,y,.067,white);
    }else if(kind==='electric'){
      c.translate(x*.64,0);c.scale(x/140,.55);arc(c,t,ink);
    }else{
      for(const s of [-1,1])ribbon(c,x*.18,r*s,x*.66,r*.73*s,x,r*.15*s,.062*s,ink);
      wave(c,x,r*.82,-12,-.115,ink);
    }
    c.restore();
  }
  root.CQC_IMPACTS=Object.freeze({capture,core,linkedBlast,point,round:f=>rounds.get(f),line,draw,guard,melee});
})(globalThis);
