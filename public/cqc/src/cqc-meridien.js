/* CQC · Station Méridien. Choreography for the four optional conclusions.
 * Coordinates are in the same 1280 × 720 world as the duel. All motion
 * is sampled from the scene clock. Drawing never advances combat or audio. */
(function(root){
  'use strict';
  const uid='oc__parallaxe',floor=568,mid=640,scale=1.23;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const section=(t,a,b)=>ease((t-a)/(b-a));
  const families=['trap','cqc','ballistic','tactical'];
  const slots=['neutral','down','forward','back'];
  const parts=[
    {name:'Dernière balise',role:'super',length:198,
      text:'Parallaxe suit un déplacement visible, pose une balise sur le passage et referme le piège.',
      phases:['scan','plant','arm','secure'],labels:['Lecture locale','Pose','Armement','Zone tenue'],
      cues:[[14,'scan'],[54,'latch'],[60,'meridianPad'],[85,'step',1],[100,'meridianWave',1],[115,'land',1],[148,'meridianCatch']]},
    {name:'Rupture d’appui',role:'throw',length:166,
      text:'Une feinte haute ouvre la garde. Parallaxe tire le bras vers lui, fauche l’appui et relâche la prise.',
      phases:['approach','grapple','sweep','fall'],labels:['Feinte','Saisie','Balayage','Relâche'],
      cues:[[11,'step'],[31,'swing'],[56,'grab',1],[79,'swing'],[85,'hit',1],[103,'land',1],[124,'step']]},
    {name:'Ligne de fuite',role:'specialForward',length:174,
      text:'Parallaxe observe le recul, épaule la carabine et coupe la retraite d’un tir unique.',
      phases:['mark','aim','shot','clear'],labels:['Relèvement','Mise en joue','Tir unique','Bretelle'],
      cues:[[15,'scan'],[38,'step',1],[54,'latch'],[87,'rifle'],[95,'hit',1],[112,'land',1],[135,'latch']]},
    {name:'Écho court',role:'special',length:190,
      text:'Un leurre au sol attire la poursuite. Parallaxe décroche, laisse passer la charge et rappelle le capteur.',
      phases:['place','retreat','lure','extract'],labels:['Leurre','Décrochage','Déviation','Rappel'],
      cues:[[9,'latch'],[33,'meridianPad'],[54,'dash'],[74,'step',1],[88,'step',1],[97,'meridianWave',1],[113,'land',1],[147,'meridianCatch']]}
  ];
  function install(catalog,fighters){
    const fighter=fighters.find(f=>f.uid===uid&&f.source==='ORIGINAL');
    if(!fighter||catalog.profiles[uid])return false;
    const {name,ep,source,visual,combat,color,accent,power,speed,reach}=fighter;
    const bindings=Object.values(catalog.profiles).find(p=>p.finishers?.length===4)?.finishers;
    const basis='Station Méridien · Observation locale, déplacements courts et un seul leurre au sol.';
    const finishers=parts.map((spec,index)=>({
      id:uid+'::finisher'+(index+1),index,slot:slots[index],
      commandP1:bindings?.[index].commandP1||['O','↓ + O','→ + O','← + O'][index],
      commandP2:bindings?.[index].commandP2||['Y','S + Y','A + Y','D + Y'][index],
      name:spec.name,family:families[index],tone:'stylized',duration:spec.length,camera:'close',
      description:spec.text,loreBasis:basis,sourceMoves:[combat.moves[spec.role].name],
      phases:spec.phases.slice(),victimRule:'any',rating:'stylized',gore:false,canonical:false,evidence:'original'
    }));
    catalog.profiles[uid]={uid,fighterName:name,episode:ep,source,visual,color,accent,power,speed,reach,
      family:'tactical',tone:'stylized',basis,evidence:'original',finishers};
    root.CQC_PASS19_ROSTER_NATIVE.recountFinishers(catalog);
    return true;
  }
  function specFor(fin){
    const p=parts[fin?.index];
    return p&&fin.id===uid+'::finisher'+(fin.index+1)&&fin.duration===p.length?p:null;
  }
  function tick(scene){
    return Math.max(0,Math.min(scene.fin.duration-1,Math.floor(scene.frame*scene.fin.duration/scene.duration+1e-7)));
  }
  // The accumulator can advance several ticks between two paints. Cue
  // numbers live in the unscaled clip, including in the longer film mode.
  function sound(scene,last,play){
    const spec=specFor(scene.fin);
    if(!spec)return null;
    const t=tick(scene),dir=scene.winner?-1:1;
    for(const [at,key,target]of spec.cues)if(at>last&&at<=t&&t-at<16)
      play(key,mid+dir*(target?122:-122),target?1-scene.winner:scene.winner,at,'meridien');
    return t;
  }
  const stance=(t,flags)=>({time:t/60,actionTime:t/60,inMatch:true,...flags});
  // Use the entry's own phase map in either direction. A stretched hold
  // stays on the firing or grasping cell and cannot skip a one-tick action.
  function gesture(f,slot,t,start,hit,release,end){
    const m=f.combat.moves[slot];
    const before=t<hit,active=!before&&t<release;
    const phase=before?'startup':active?'active':'recovery';
    const u=clamp(before?(t-start)/(hit-start):active?(t-hit)/(release-hit):(t-release)/(end-release));
    const time=(before?u*m.startup:active?m.startup+u*m.active:m.startup+m.active+u*m.recovery)/60;
    return stance(t,{animationActive:true,attack:active||before&&u>.6,attackPhase:phase,phaseProgress:u,
      moveSlot:slot,moveKind:m.kind,moveTag:m.tag,versusMove:m,attackTime:time,actionTime:time,
      crouch:!!m.lowProfile,walk:m.kind==='mobility'});
  }
  function sizes(f,side){
    const b=root.CQC_PASS19_WORLD_SCALE?.worldBounds?.(f,undefined,side);
    const h=(b?.height||root.CQC_COMBAT_SPRITES?.getEntry(f.uid,f)?.displayHeight||200)*1.17;
    const w=b?.width*1.17||h*.45;
    return {h,w};
  }
  // The first suit has a baked flare, the other eight have individually
  // measured carbine sockets. Never place a second flare on the former.
  function muzzle(f,dir,x,quiet){
    const e=root.CQC_COMBAT_SPRITES?.getPlayableEntry(uid,f);
    const actions=dir===e?.facing?e?.actions:e?.oppositeActions;
    const tip=e?.nativeAttachments?.sides?.[dir===1?'right':'left']?.carbine;
    const frame=actions?.shoot?.frames[quiet&&!tip?1:e?.phaseMap?.shoot?.active?.[0]];
    if(!frame)return null;
    const [l,top,w,h]=frame.rect,[px,py]=frame.pivot;
    const k=scale*e.displayHeight/(e.sourceFrameHeights?.[frame.file]||e.baseFrameHeight);
    let u,v;
    if(tip&&tip.file===frame.file&&tip.sourceSHA256===frame.sha256&&tip.rect.every((n,i)=>n===frame.rect[i])){
      u=tip.frameFraction[0]*w;v=tip.frameFraction[1]*h;
    }else if(!f.costume||f.costume==='original'){
      const point=dir>0?(quiet?[745,797]:[1079,800]):(quiet?[389,810]:[808,806]);
      u=point[0]-l;v=point[1]-top;
    }else return null;
    if(!(u>=0&&u<w&&v>=0&&v<h&&k>0))return null;
    return {x:x+(u-w*px)*k,y:floor+(v-h*py)*k,baked:!tip};
  }
  function frame(sc,winner,loser,view={}){
    const spec=specFor(sc.fin);
    if(winner.uid!==uid||!spec||!(sc.duration>0)||!Number.isFinite(sc.frame))return null;
    const t=tick(sc),dir=sc.winner?-1:1,i=sc.fin.index;
    const calm=!!view.reducedMotion,dark=calm||!!view.noFlash;
    const body=sizes(loser,-dir);
    const gap=Math.min(210,Math.max(0,body.w*.38-50));
    let ax,vx,land,hit,trace,pad,hand;
    let a=stance(t,{restFrame:t}),v=stance(t,{guard:true});
    const use=(slot,start,strike,exit,end)=>{
      if(t>=start&&t<end)a=gesture(winner,slot,t,start,strike,exit,end);
    };
    const walk=(start,end)=>{
      if(t>=start&&t<end)v=stance(t-start,{walk:true});
    };
    switch(i){
      case 0:{
        // Follow a real step. The sensor is placed before the pursuer
        // reaches it, and has twenty full ticks to arm.
        ax=-120;vx=gap+162-38*section(t,5,39)-78*section(t,68,99);
        walk(5,39);walk(68,99);
        use('super',0,60,65,112);
        use('specialDown',126,148,151,179);
        hit=100;land=115;
        trace=[5,37];
        pad={x:ax+120*scale/1.12,drop:60,armed:80,contact:100,recall:148};
        break;
      }
      case 1:{
        ax=-181+110*section(t,0,45)-47*section(t,111,137);
        vx=gap+85-28*section(t,55,72)+25*section(t,85,103);
        if(t<22||t>=111&&t<137)a=stance(t<22?t:t-111,{walk:true});
        use('light',22,31,34,43);
        use('throw',43,56,62,72);
        use('low',72,85,91,111);
        if(t>=56&&t<85)v=stance(t-56,{hit:true,hitTime:(t-56)/60});
        hit=85;land=103;
        hand={x:mid+dir*(gap+48),y:floor-Math.min(164,body.h*.58)};
        break;
      }
      case 2:{
        ax=-250;vx=gap+121+86*section(t,24,66);
        use('utility',0,15,20,46);
        use('specialForward',46,87,89,148);
        const baked=!winner.costume||winner.costume==='original';
        // The original page goes straight from the flash to a lowered
        // rifle. Reuse its unlit shoulder drawing until impact, then
        // lower it. The eight newer suits have a dedicated kick cell.
        if(baked&&t>=(dark?87:89)&&t<97)
          a=gesture(winner,'specialForward',86,46,87,89,148);
        else if(baked&&t>=97&&t<148)
          a=gesture(winner,'specialForward',t,46,87,97,148);
        walk(24,66);
        hit=95;land=112;
        trace=[11,46];
        break;
      }
      case 3:{
        ax=-86-60*scale/1.12*section(t,54,76);
        vx=gap+169-137*section(t,62,97);
        use('special',0,33,38,53);
        use('specialBack',53,56,76,108);
        use('specialDown',121,147,150,178);
        walk(62,97);
        hit=97;land=113;
        pad={x:-86+72*scale/1.12,drop:33,armed:53,contact:97,recall:147};
        break;
      }
    }
    const age=t-hit;
    const push=i===1?0:(i===2?34:14);
    vx+=push*section(t,hit,land);
    const contact=mid+dir*(vx-push*section(t,hit,land)-Math.min(body.w*.19,85));
    const chest=floor-Math.min(204,body.h*.56);
    if(age>=0){
      const disabled=t>=land;
      const elapsed=disabled?t-land:age;
      v=stance(elapsed,disabled?{ko:true}:{hit:true,hitTime:elapsed/60});
    }
    ax=mid+dir*ax;vx=mid+dir*vx;
    if(!calm){
      // Supply the two owners to the normal stance and guard renderer.
      // Keep them local so an archive seek cannot update a live fighter.
      a.frame=v.frame=t;
      a.nativeSpriteMotion={source:'meridien',worldX:ax,velocityX:0};
      v.nativeSpriteMotion={source:'meridien',worldX:vx,velocityX:0};
    }
    if(pad)pad.x=mid+dir*pad.x;
    const shot=i===2?muzzle(winner,dir,ax,dark):null;
    const phase=Math.min(3,Math.floor(t*4/spec.length));
    // Keep idle recovery alive in normal playback while fixing all
    // exposed gestures in reduced motion to their key drawings.
    if(calm)for(const pose of [a,v]){
      if(pose.animationActive){
        pose.phaseProgress=pose===a&&i===2&&dark&&t>=87&&t<89?.95:0;
        pose.attack=pose.attackPhase==='active'||pose.phaseProgress>.6;
      }
      pose.reducedMotion=true;pose.motion=false;delete pose.restFrame;
    }
    return {i,t,dir,ax,vx,vy:floor,aPose:a,vPose:v,label:spec.labels[phase],
      body,age,land,hand,shot,pad,trace,chest,contact,calm,dark,spray:!calm&&view.spray!==false};
  }
  const lime='#c8ef98',amber='#ffca76',ink='#101e22',blue='#89f3dd',tau=Math.PI*2;
  function line(c,x,y,u,v,colour,w=2){
    c.strokeStyle=colour;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function disk(c,x,y,w,h,colour){
    c.fillStyle=colour;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
  }
  function shine(c,x,y,r,colour){
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,colour+'99');glow.addColorStop(.4,colour+'39');glow.addColorStop(1,colour+'00');
    c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
  }
  // The field lives on the far plane, below both actors.
  function behind(c,s){
    if(!s?.pad)return;
    const {t,pad,calm,i}=s,{x,drop,armed,contact,recall}=pad;
    if(t<drop||t>=recall)return;
    c.save();
    try{
      const armedNow=t>=armed;
      const radius=(i===0?78:54)*(calm?1:.3+.7*section(t,drop,armed));
      const color=t>=contact?amber:armedNow?blue:lime;
      c.globalAlpha=calm?.45:1-section(t,recall-10,recall);
      disk(c,x,floor,radius,radius*.21,color+'13');
      const angle=calm?0:(t-drop)*.018;
      for(let j=0;j<4;j++){
        const a=angle+j*tau/4;
        c.strokeStyle=color;c.lineWidth=1.6;
        c.beginPath();c.ellipse(x,floor,radius,.21*radius,0,a,a+1.31);c.stroke();
      }
      if(!calm&&armedNow&&t<contact){
        const wave=radius*(((t-armed)%20)+1)/20;
        c.strokeStyle=color+'8c';c.beginPath();c.ellipse(x,floor,wave,wave*.21,0,0,tau);c.stroke();
        for(const k of [-1,1]){
          const a=x+k*radius*.78;
          line(c,a,floor+1,a,floor-35,color+'50',1);
          line(c,a-3,floor-33,a+3,floor-33,color,1.5);
        }
      }
    }finally{c.restore();}
  }
  function equipment(c,s){
    const {pad,t,calm,dark}=s,{x,drop,armed,contact,recall}=pad;
    if(t<drop||t>recall+5)return;
    const retract=calm?Number(t>=recall):section(t,recall-6,recall+4);
    if(retract>=1)return;
    const rise=(calm?1:section(t,drop,drop+8))*(1-retract);
    const y=floor-3;
    c.save();
    try{
      c.globalAlpha=1-retract;
      const color=t>=contact?amber:t>=armed?blue:lime;
      disk(c,x,y+3,23,4,'#0b171b91');
      for(const sign of [-1,1]){
        const end=x+sign*(10+rise*12);
        line(c,x+sign*7,y-5,end,y+2,ink,6);
        line(c,x+sign*7,y-6,end,y,'#b3b498',2);
        line(c,end-2,y+2,end+2,y+2,ink,3);
      }
      disk(c,x,y-5,15,7,ink);
      disk(c,x,y-7,13,5,'#8d987d');
      disk(c,x,y-7,9,3,'#2c443a');
      const z=y-10-12*rise;
      line(c,x,y-7,x,z,ink,7);line(c,x-1,y-7,x-1,z,'#abb3a0');
      c.fillStyle=ink;c.fillRect(x-9,z-5,18,8);
      c.fillStyle=color;c.fillRect(x-6,z-3,12,3);
      if(!dark)shine(c,x,z-2,14+4*Math.sin((t-drop)*.16),color);
    }finally{c.restore();}
  }
  function reticle(c,x,y,r,colour){
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=x+a*r,v=y+b*r;
      for(const [w,col]of [[4,ink],[1.7,colour]]){
        line(c,u,v,u-a*9,v,col,w);line(c,u,v,u,v-b*9,col,w);
      }
    }
    line(c,x-4,y,x+4,y,colour,1);line(c,x,y-4,x,y+4,colour,1);
  }
  function contactBurst(c,s,x,y,n,col){
    if(n<0||n>18)return;
    const u=s.calm?.35:n/18;
    c.save();
    try{
      c.globalAlpha=s.calm?.62:1-u;
      if(!s.dark)shine(c,x,y,36+24*u,col);
      const r=7+22*ease(u);
      for(const k of [-1,1]){
        c.lineWidth=3*(1-u)+.7;c.strokeStyle=col;
        const a=k>0?.25:Math.PI+.25;
        c.beginPath();c.arc(x,y,r,a,a+1.85);c.stroke();
      }
      if(!s.spray)return;
      for(let j=0;j<11;j++){
        const a=(j*2.39-1.6),reach=(19+(j*13%43))*Math.sqrt(u);
        const dx=Math.cos(a)*s.dir,dy=Math.sin(a);
        const xx=x+dx*reach,yy=y+dy*reach+u*u*27;
        if(yy>floor+3)continue;
        line(c,xx,yy,xx-dx*(5+j%6),yy-dy*(5+j%6),j%3?col:'#fff9da',1+(j%3)*.65);
      }
    }finally{c.restore();}
  }
  function draw(c,s){
    if(!s)return;
    const {t,dir,calm,dark,trace,pad,hand,shot,vx,chest,contact,age,land}=s;
    c.save();
    try{
      c.lineCap='round';
      if(trace&&t>=trace[0]&&t<trace[1]){
        const u=(t-trace[0])/(trace[1]-trace[0]);
        const radius=calm?29:51-24*ease(u);
        reticle(c,vx,chest,radius,lime);
        if(!calm){
          const y=chest+radius*(2*u-1);
          line(c,vx-radius-5,y,vx+radius+5,y,lime+'9b',1.25);
        }
      }
      if(pad){
        equipment(c,s);
        if(age>=0&&age<14){
          const rise=calm?.3:section(age,0,13);
          line(c,pad.x,floor-16,contact,floor-18-rise*27,blue+'b1',1.4);
        }
        contactBurst(c,s,contact,floor-20,age,blue);
      }else if(hand){
        if(t>=55&&t<70)reticle(c,hand.x,hand.y,calm?17:24-(t-55)*.76,amber);
        contactBurst(c,s,contact,floor-32,age,amber);
      }else if(shot){
        const a=t-87;
        if(a>=0&&a<4&&!dark&&!shot.baked)shine(c,shot.x,shot.y,42-7*a,amber);
        // Keep the release point in world space even during recoil.
        if(a>=0&&a<=9&&!calm){
          const p=Math.min(1,(a+1)/9),q=Math.max(0,(a-1)/9);
          const dx=contact-shot.x,dy=chest-shot.y;
          const x=shot.x+p*dx,y=shot.y+p*dy;
          line(c,shot.x+dx*q,shot.y+dy*q,x,y,amber+'a3',4);
          line(c,x-dx*.044,y-dy*.044,x,y,'#fff2b0',2);
        }
        if(calm&&age>=-8&&age<1)reticle(c,contact,chest,22,amber);
        contactBurst(c,s,contact,chest,age,amber);
      }
      if(s.spray&&t>=land&&t<land+26){
        const u=(t-land)/26;
        for(let j=0;j<7;j++){
          const side=(j%2?1:-1)*dir;
          const x=vx+side*(12+j*4+u*(25+7*j));
          const y=floor-3-u*(1-u)*(34+j*9);
          disk(c,x,y,7+14*u,3+6*u,'rgba(188,188,153,'+.35*(1-u)+')');
        }
      }
    }finally{c.restore();}
  }
  root.CQC_MERIDIEN=Object.freeze({install,frame,behind,draw,sound});
})(globalThis);
