/* Read the simulation's public cues. Replaying the same frame, pausing or
   moving the camera never advances the lifetime of an attention marker. */
(function(root){
  'use strict';
  const pictures={};
  if(typeof root.Image==='function'){
    for(const [type,path] of [['!','../assets/signals/alert.svg'],['?','../assets/signals/question.svg']]){
      const picture=new root.Image();
      picture.src=path;
      pictures[type]=picture;
    }
  }
  const span=45;
  const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
  function cue(s,p){
    if(!s||s.phase!=='fight'||s.finished||!p||p.life<=0||!s.events)return null;
    for(let i=s.events.length-1;i>=0;i--){
      const e=s.events[i],age=s.frame-e.frame;
      if(e.type==='roundReset'||age>=span)break;
      if(!Number.isFinite(age)||age<0)continue;
      const own=e.actor===p.slot;
      if(own&&(e.type==='tagComplete'||e.type==='knockoutTag'))break;
      let mark;
      if(own&&(e.type==='observeMiss'||e.type==='mineMiss'))mark='?';
      else if(own&&(e.type==='mark'||e.type==='observe'||e.type==='tagInterrupted'))mark='!';
      else if(e.type==='parry'&&e.target===p.slot)mark='!';
      else if(!own&&(e.type==='throwTech'||e.type==='guardBreak')&&e.actor===1-p.slot)mark='!';
      else continue;
      if(own&&e.actorId&&p.actorId!==e.actorId)continue;
      return {mark,age};
    }
    return null;
  }
  function draw(c,s,projectX,projectY,box,options={}){
    const result=[];
    for(const p of [s.a,s.b]){
      const signal=cue(s,p);
      if(!signal)continue;
      const {mark,age}=signal,image=pictures[mark];
      if(!image?.complete||!image.naturalWidth)continue;
      const bounds=box(p),fixed=options.reducedMotion||options.noFlash;
      const height=fixed?64:age<6?48+age*5:age<12?78-(age-6)*2.4:64;
      const width=height*2/3;
      // Collision boxes exclude hair, headgear and raised machine parts.
      const visual=root.CQC_PASS19_WORLD_SCALE?.height?.(p.f)?.pixels;
      const crown=visual?visual*1.12:bounds.h*1.2;
      const head=projectY(Math.min(bounds.y,p.y-crown));
      const center=projectX(p.x),side=center<c.canvas.width/2?1:-1;
      const gap=p.feedbackT>0?45:15;
      const crowded=head-gap-height<126;
      const x=limit(center+(crowded?side*Math.max(70,Math.abs(projectX(p.x+bounds.w*.6)-center)):0),width/2+5,c.canvas.width-width/2-5);
      const bottom=limit(head-gap-(fixed?0:Math.sin(age/span*Math.PI)*6),126+height,c.canvas.height-44);
      c.save();
      if(!fixed)c.globalAlpha*=limit((span-age)/9,0,1);
      c.drawImage(image,Math.round(x-width/2),Math.round(bottom-height),width,height);
      c.restore();
      result.push({slot:p.slot,mark,x,bottom,height});
    }
    return result;
  }
  root.CQC_SIGNALS=Object.freeze({cue,draw});
})(globalThis);
