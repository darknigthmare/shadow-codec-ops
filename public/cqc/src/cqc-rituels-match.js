/* Versus presentation. All cues are measured in simulation frames except the
 * result card, whose clock starts after the simulation and any finisher end. */
(function(root){
  'use strict';

  const tauntFrames=72;
  const sheets=/^assets\/combat-(?:sprites(?:-pass(?:16|18|19-boxes|19-survive|20-boxes|20-roster|31|35-boxes))?|costumes-pass(?:17|18|19|20|21|22|27|28))\//;
  // Later replacements in the same P38 directory are separate sources.
  const later=/^assets\/combat-costumes-pass21\/(?:core__snake_acid|completion44__(?:gurlukovich_merc|xof_trooper)_44)\/tuxedo\/(?:left|right)-v2\.png$/;
  const directions=new WeakMap(), cards=new WeakMap();
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

  function nativeSheet(entry,face){
    const actions=face===entry.facing?entry.actions:entry.oppositeActions || (entry.mirror && entry.actions);
    const idle=actions?.idle?.frames[0];
    if(!idle)return null;
    const terrain=entry.coverage==='action-frames' && !!entry.archiveActionFrame;
    const original=entry.uid.startsWith('oc__') ||
      (entry.costumeConcept?.originalDesign===true && entry.costumeConcept.sourceUID===entry.uid);
    if(!terrain && entry.review?.status!=='approved')return null;
    const clips={};
    const permitted=frame=>terrain || original || (sheets.test(frame.file) && !later.test(frame.file));
    for(const key of ['idle','guard','crouch','hit','ko']){
      const clip=actions[key];
      if(!clip?.frames?.length || !clip.frames.every(permitted))return null;
      clips[key]=clip;
    }
    // A duplicated neutral tile (or a pose-only archive) is not a gesture.
    const distinct=frame=>frame.file!==idle.file || frame.rect.some((n,i)=>n!==idle.rect[i]);
    if(!clips.crouch.frames.some(distinct) || !clips.ko.frames.some(distinct))return null;
    // D-Dog holds the same tile for idle and guard when facing left.
    clips.lowStance=!clips.guard.frames.some(distinct);
    // Venom and one side of Venus share the impact and downed drawing.
    // Use their real kneeling transition before settling on the KO tile.
    const impact=clips.hit.frames[0],down=clips.ko.frames[0];
    clips.sharedImpact=impact.file===down.file && impact.rect.every((n,i)=>n===down.rect[i]);
    return clips;
  }
  function sheet(fighter,face){
    if(!fighter || (face!==1 && face!==-1) || root.CQC_PASS18_MACHINES?.hasComposite(fighter))return null;
    const entry=root.CQC_COMBAT_SPRITES?.getEntry(fighter.uid,fighter);
    if(!entry || entry.uid!==fighter.uid)return null;
    if(!directions.has(entry))directions.set(entry,new Map());
    const cache=directions.get(entry);
    if(!cache.has(face))cache.set(face,nativeSheet(entry,face));
    return cache.get(face);
  }

  // The rhythm follows the fighter's existing signature. Cues switch to
  // authored frames at their own FPS. Non-looping poses hold their last tile.
  const watch={
    intro:[[0,'idle'],[22,'guard'],[72,'idle']],
    victoire:[[0,'guard'],[32,'idle']],
    resultat:[[0,'idle'],[28,'guard'],[68,'idle']],
    provocation:[[0,'idle'],[12,'guard'],[52,'idle']]
  };
  const low={
    intro:[[0,'crouch'],[25,'guard'],[70,'idle']],
    victoire:[[0,'idle'],[14,'guard'],[54,'idle']],
    resultat:[[0,'crouch'],[26,'guard'],[66,'idle']],
    provocation:[[0,'crouch'],[22,'guard'],[55,'idle']]
  };
  const advance={
    intro:[[0,'idle'],[15,'crouch'],[35,'guard'],[76,'idle']],
    victoire:[[0,'guard'],[20,'crouch'],[45,'idle']],
    resultat:[[0,'guard'],[35,'idle']],
    provocation:[[0,'guard'],[20,'idle'],[37,'guard'],[57,'idle']]
  };
  const endings={
    ko:[[0,'hit'],[12,'ko']],
    defaite:[[0,'guard'],[25,'crouch']],
    nul:[[0,'guard'],[27,'crouch'],[54,'idle']],
    auSol:[[0,'ko']],
    repos:[[0,'crouch']]
  };
  function pose(fighter,face,type,age,reduced=false){
    if(!Number.isFinite(age) || age<0 || (type==='provocation' && age>=tauntFrames))return null;
    const clips=sheet(fighter,face);
    if(!clips)return null;
    const sig=fighter.combat?.signature;
    const rhythm=sig?.from==='low'?low:['elan','rupture','rebond','pression'].includes(sig?.bonus)?advance:watch;
    const cues=endings[type] || rhythm[type];
    if(!Array.isArray(cues))return null;
    const [start,requested]=reduced?cues.at(-1):cues.findLast(([at])=>age>=at);
    const action=clips.lowStance && requested==='guard'?(type==='defaite'?'idle':'crouch'):
      clips.sharedImpact && requested==='hit'?'crouch':requested;
    const clip=clips[action];
    const stop=reduced || type==='auSol' || type==='repos';
    const index=stop?(action==='idle'?0:clip.frames.length-1):Math.floor((age-start)*clip.fps/60);
    const tile=clip.loop?index%clip.frames.length:Math.min(index,clip.frames.length-1);
    return {time:0,motion:false,frame:0,actionTime:clip.fps?(tile+.25)/clip.fps:0,
      guard:action==='guard',hit:action==='hit',ko:action==='ko',crouch:action==='crouch'};
  }
  function drawActor(c,actor,x,y,scale,type,age,reduced=false){
    const f=actor.f,face=actor.face,frame=pose(f,face,type,age,reduced);
    if(!frame)return false;
    frame.entityKey='rituel-'+(actor.actorId??actor.slot);
    return root.CQC_COMBAT_SPRITES.draw(c,f,x,y,face,scale,frame);
  }
  function stageCue(s,p){
    if(s.phase==='intro')return {type:'intro',age:(s.round===1?100:90)-s.phaseT};
    if(s.phase!=='roundEnd')return null;
    const type=p.life<=0?'ko':s.roundWinner<0?'nul':s.roundWinner===p.slot?'victoire':'defaite';
    return {type,age:90-s.phaseT};
  }

  // One short transmission, including for silhouettes without an action sheet.
  function signal(c,x,y,size,age){
    if(age>=36)return;
    c.save();
    c.translate(x,y);
    c.strokeStyle='#ffe896';c.lineWidth=2.5;
    for(let i=0;i<3;i++){
      const t=(age-i*5)/25;
      if(t<0 || t>=1)continue;
      c.globalAlpha=.9*(1-t*t);
      c.beginPath();c.arc(0,0,(9+t*35)*size,-2.24,-.90);c.stroke();
    }
    c.restore();
  }
  function actor(c,s,p,x,y,zoom,toY,reduced){
    const cue=stageCue(s,p);
    if(cue){
      // The engine freezes at the decisive hit. Land only the visible body,
      // leaving world position, collision boxes, timers and replay data intact.
      if(s.phase==='roundEnd' && p.y<568){
        const t=cue.age;
        y=toY(reduced?568:Math.min(568,p.y+Math.max(0,p.vy)*t+.36*t*(t+1)));
      }
      return drawActor(c,p,x,y,1.12*zoom,cue.type,cue.age,reduced);
    }
    if(s.phase!=='fight' || s.finished)return false;
    const age=root.CQC_PROVOCATION?.age(s,p);
    if(!Number.isFinite(age) || age<0 || age>=tauntFrames)return false;
    if(!reduced)signal(c,x,y-6,zoom,age);
    return drawActor(c,p,x,y,1.12*zoom,'provocation',age,reduced);
  }

  function banner(c,s,reduced){
    if(s.finished || (s.phase!=='intro' && s.phase!=='roundEnd'))return;
    const intro=s.phase==='intro',tie=!intro&&s.roundWinner<0;
    const age=(intro&&s.round===1?100:90)-s.phaseT;
    const title=intro?(s.phaseT>45?'MANCHE '+s.round:'COMBAT'):
      tie?'ÉGALITÉ':s.timerStart>0&&s.timer===0?'TEMPS ÉCOULÉ':'K.O.';
    const note=intro||tie?'':'J'+(s.roundWinner+1)+'  ·  MANCHE GAGNÉE';
    const width=title.length>9?436:364,x=640-width/2,y=129,h=note?100:76;
    const progress=reduced?1:clamp(age/12,0,1);
    c.save();
    c.globalAlpha=reduced?1:clamp(s.phaseT/8,0,1);
    c.fillStyle='#06110fe6';c.fillRect(x,y,width,h);
    c.fillStyle=tie?'#91dacf':'#e2cc8a';
    for(const side of [-1,1]){
      c.fillRect(640+side*(width/2+4),y,3,h);
      c.fillRect(640+side*(width/2+14),y+h/2,side*86*progress,2);
    }
    c.textAlign='center';c.font='900 46px ui-monospace,monospace';
    c.fillStyle='#fff5d9';c.fillText(title,640,y+53);
    if(note){c.fillStyle='#e2cc8a';c.font='bold 20px ui-monospace,monospace';c.fillText(note,640,y+83);}
    c.restore();
  }

  // One shared card, reset per match. No extra RAF, timeout or input lock.
  function result(canvas,s,reduced=false,paused=false){
    if(!s.finished)return;
    const now=root.performance.now();
    let card=cards.get(canvas);
    if(card?.state!==s){
      card={state:s,elapsed:0,last:now,frame:-1};
      cards.set(canvas,card);
      canvas.hidden=true;
    }
    if(!paused)card.elapsed+=Math.min(100,now-card.last);
    card.last=now;
    const age=reduced?100:Math.min(100,Math.floor(card.elapsed*.06));
    if(age===card.frame && card.reduced===reduced)return;
    card.frame=age;card.reduced=reduced;
    const actors=[s.a,s.b],parts=[];
    for(const p of actors){
      const face=p.slot?-1:1;
      const type=s.winner<0?'nul':s.winner===p.slot?'resultat':p.life<=0?'auSol':'repos';
      const frame=pose(p.f,face,type,age,reduced);
      if(!frame)continue;
      const sprites=root.CQC_COMBAT_SPRITES,action=sprites.actionName(frame);
      if(!sprites.status(p.f.uid,{costume:p.f.costume,action,face}).ready)continue;
      parts.push({p,face,frame});
    }
    if(!parts.length || (s.winner>=0 && !parts.some(({p})=>p.slot===s.winner))){canvas.hidden=true;return;}
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);
    const glow=c.createLinearGradient(0,0,0,h);
    glow.addColorStop(0,'#07130f');glow.addColorStop(1,'#1d3c31');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    const span=w/parts.length;
    let shown=false;
    for(const [i,{p,face,frame}] of parts.entries()){
      const x=span*i,win=p.slot===s.winner;
      c.save();c.beginPath();c.rect(x,0,span,h);c.clip();
      c.fillStyle=win?'#dcc786':'#93b4a8';
      c.fillRect(x+8,h-12,span-16,3);
      c.font='bold 26px ui-monospace,monospace';c.textAlign=p.slot?'right':'left';
      c.fillText('J'+(p.slot+1),x+(p.slot?span-23:23),39);
      c.fillStyle='#01100cb3';c.beginPath();c.ellipse(x+span/2,h-26,136,11,0,0,Math.PI*2);c.fill();
      const box={x:x+10,y:4,width:span-20,height:h-18,padding:6};
      const drawn=root.CQC_COMBAT_SPRITES.drawFitted(c,p.f,box,face,{...frame,entityKey:'resultat-'+p.slot});
      shown=drawn||shown;
      c.restore();
    }
    canvas.hidden=!shown;
  }
  root.CQC_RITUELS_MATCH=Object.freeze({eligible:(fighter,face)=>!!sheet(fighter,face),
    tauntFrames,pose,drawActor,stageCue,actor,banner,result});
})(globalThis);
