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
    clips.choices=buildChoices(entry,actions,permitted,clips);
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

  // A score belongs to an incarnation, not its costume or its combat bonus.
  // Capital letters are held for five units, lower case for two. Absolute
  // boundaries avoid accumulating rounding error during replays or pauses.
  const durations=Object.freeze({
    selection:26,retrait:17,intro:90,provocation:tauntFrames,victoire:90,
    defaite:90,nul:90,ko:90,resultat:100,final:64,repos:1,auSol:1
  });
  const scores=new Map();
  const info=f=>root.CQC_GESTES?.[f?.uid];
  function beats(f,type){
    const row=info(f);
    if(!row || !Object.hasOwn(durations,type))return null;
    if(!scores.has(row)){
      const words=[...row[3].split(' '),'c','k'];
      const cues={};
      for(const [key,span] of Object.entries(durations)){
        const word=Array.from(words.shift());
        const weights=word.map(code=>code===code.toUpperCase()?5:2);
        const total=weights.reduce((a,b)=>a+b,0);
        let time=0,end=0;
        cues[key]=Object.freeze(word.map((letter,i)=>{
          const start=end;
          time+=weights[i];
          end=Math.round(span*time/total);
          return Object.freeze({start,end,code:letter.toLowerCase()});
        }));
      }
      scores.set(row,cues);
    }
    return scores.get(row)[type];
  }
  function beatAt(f,type,age){
    const track=beats(f,type);
    if(!track||!Number.isFinite(age)||age<0||(type==='provocation'&&age>=tauntFrames))return null;
    return track.findLast(b=>age>=b.start);
  }

  const flags={i:{},c:{crouch:true},g:{guard:true},w:{walk:true},
    h:{hit:true},k:{ko:true},a:{attack:true,moveSlot:'light'},u:{animationActive:true,moveSlot:'utility'}};
  function buildChoices(entry,actions,permitted,clips){
    const sprites=root.CQC_COMBAT_SPRITES;
    const direction=actions===entry.actions?entry:{...entry,actions};
    const choice={};
    for(const [letter,pose] of Object.entries(flags)){
      const action=sprites.actionName(pose,direction),clip=actions[action];
      if(!clip?.frames?.length||!clip.frames.every(permitted))continue;
      const visible=clip.frames.some(frame=>frame.file!==clips.idle.frames[0].file||
        frame.rect.some((n,i)=>n!==clips.idle.frames[0].rect[i]));
      if(visible||letter==='i')choice[letter]={pose,clip,action};
    }
    // Some drawings really are identical in the archive. A crouch can
    // articulate a guard or an impact without borrowing a different outfit.
    if(clips.sharedImpact)choice.h=choice.c;
    choice.g??=choice.c;
    choice.w??=choice.g;
    choice.a??=choice.g;
    choice.u??=choice.g;
    choice.h??=choice.c;
    return choice;
  }
  function pose(fighter,face,type,age,reduced=false){
    const beat=beatAt(fighter,type,age);
    if(!beat)return null;
    const clips=sheet(fighter,face);
    if(!clips)return null;
    const {code,start,end}=reduced?beats(fighter,type).at(-1):beat;
    const selected=clips.choices[code];
    if(!selected)return null;
    const {clip,action}=selected;
    const stop=reduced || type==='auSol' || type==='repos';
    const last=clip.frames.length-1;
    const elapsed=Math.min(end-start-1,age-start);
    // Keep a walking cycle at its native rate. For a short single gesture
    // show the full authored range before handing off to the next pose.
    const index=stop?(action==='idle'?0:last):clip.loop?
      Math.floor(elapsed*clip.fps/60)%(last+1):
      Math.min(last,Math.floor(elapsed*Math.max(clip.fps/60,(last+1)/(end-start))));
    return {...selected.pose,time:0,motion:false,frame:0,actionTime:clip.fps?(index+.25)/clip.fps:0};
  }
  function accent(c,f,face,type,age,x,y,height,reduced){
    if(reduced)return;
    const beat=beatAt(f,type,age);
    if(!beat||age>=durations[type])return;
    root.CQC_MOTIFS?.draw(c,info(f)[1],type,beat,age/durations[type],
      (age-beat.start)/(beat.end-beat.start),x,y,height,face);
  }
  function drawActor(c,actor,x,y,scale,type,age,reduced=false){
    const f=actor.f,face=actor.face,frame=pose(f,face,type,age,reduced);
    const height=root.CQC_COMBAT_SPRITES?.getEntry(f.uid,f)?.displayHeight||200;
    accent(c,f,face,type,age,x,y,scale*height,reduced);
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

  // The existing scene owns contact, victim responses, special props, damage
  // and camera. Let the winner prepare and settle in their own stance.
  function finish(c,f,face,x,y,t,phase,current,reduced){
    if(reduced || !info(f))return current;
    const age=Math.min(durations.final-1,Math.floor(t*durations.final));
    const height=root.CQC_COMBAT_SPRITES.getEntry(f.uid,f)?.displayHeight||200;
    accent(c,f,face,'final',age,x,y,height*1.23,false);
    if(t>=.24&&t<.80 || current.moveSlot || current.attackPhase ||
       /^(grapple|crosscut|volley|shot|trigger|arc|barrage|chain|pounce|fracture|confirm|crush|takedown)$/.test(phase))return current;
    return pose(f,face,'final',age)||current;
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
      if(!frame){
        // Keep a machine or an unsupported outfit in its own channel. A
        // signed transmission never substitutes a different body or skin.
        if(info(p.f))parts.push({p,face,frame:null,type});
        continue;
      }
      const sprites=root.CQC_COMBAT_SPRITES,action=sprites.actionName(frame,sprites.getEntry(p.f.uid,p.f));
      if(!sprites.status(p.f.uid,{costume:p.f.costume,action,face}).ready)continue;
      parts.push({p,face,frame,type});
    }
    if(!parts.length || (s.winner>=0 && !parts.some(({p})=>p.slot===s.winner))){canvas.hidden=true;return;}
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);
    const glow=c.createLinearGradient(0,0,0,h);
    glow.addColorStop(0,'#07130f');glow.addColorStop(1,'#1d3c31');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    const span=w/parts.length;
    let shown=false;
    for(const [i,{p,face,frame,type}] of parts.entries()){
      const x=span*i,win=p.slot===s.winner;
      c.save();c.beginPath();c.rect(x,0,span,h);c.clip();
      c.fillStyle=win?'#dcc786':'#93b4a8';
      c.fillRect(x+8,h-12,span-16,3);
      c.font='bold 26px ui-monospace,monospace';c.textAlign=p.slot?'right':'left';
      c.fillText('J'+(p.slot+1),x+(p.slot?span-23:23),39);
      if(!frame){
        const color=root.CQC_MOTIFS.ink[info(p.f)[1]];
        c.textAlign='center';c.fillStyle=color;c.font='bold 27px system-ui,sans-serif';
        c.fillText(p.f.name,x+span/2,98,span-52);
        c.fillStyle='#e6eee9';c.font='23px system-ui,sans-serif';
        c.fillText(root.CQC_REPLIQUES[p.f.uid],x+span/2,139,span-44);
        c.fillStyle=color;c.fillRect(x+span*.33,174,span*.34,2);
        const cue=win?'resultat':s.winner<0?'nul':p.life<=0?'ko':'defaite';
        accent(c,p.f,face,cue,age,x+span/2,h-26,92,reduced);
        shown=true;c.restore();continue;
      }
      c.fillStyle='#01100cb3';c.beginPath();c.ellipse(x+span/2,h-26,136,11,0,0,Math.PI*2);c.fill();
      const box={x:x+10,y:4,width:span-20,height:h-18,padding:6};
      if(win)accent(c,p.f,face,type,age,x+span/2,h-26,h-42,reduced);
      const drawn=root.CQC_COMBAT_SPRITES.drawFitted(c,p.f,box,face,{...frame,entityKey:'resultat-'+p.slot});
      shown=drawn||shown;
      c.restore();
    }
    canvas.hidden=!shown;
  }
  root.CQC_RITUELS_MATCH=Object.freeze({eligible:(fighter,face)=>!!sheet(fighter,face),
    tauntFrames,durations,beats,beatAt,pose,accent,drawActor,stageCue,actor,banner,result,finish});
})(globalThis);
