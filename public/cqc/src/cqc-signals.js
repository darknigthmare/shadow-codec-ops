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
  // Dojo only. Predict from the first simulated position, after a delayed
  // salvo round has left its actual socket. Never advance the real projectile.
  // Keep the discrete order of projectileStep, including the final fuse tick.
  function trajectory(s,q,floor){
    const m=q?.def;
    if(!m?.fuse||m.homing||m.returnAt||q.dead||q.delay>0||q.age<1)return null;
    let {x,y,vx,vy,bounces=0}=q;
    const ticks=Math.min(q.life,m.fuse-q.age);
    if(![x,y,vx,vy,floor,ticks].every(Number.isFinite)||ticks<1||ticks>360)return null;
    const spatial=root.CQC_PASS19_VERSUS_SPATIAL;
    const area=spatial?.arena(s)||s.spatialArena||{left:65,right:1215};
    const left=area.left-35,right=area.right+35;
    const points=[],stride=Math.max(2,Math.ceil(ticks/12));
    for(let i=1;i<=ticks;i++){
      x+=vx;y+=vy;
      if(m.gravity)vy+=m.gravity;
      const bounce=m.gravity&&y>=floor-10;
      if(bounce){y=floor-10;vy=-Math.abs(vy)*.46;vx*=.7;}
      if(q.age+i>=m.fuse)break;
      const wall=x<left||x>right;
      if(wall){
        if(bounces<=0)return null;
        vx=-vx;bounces--;x=limit(x,left,right);
      }
      if(i===ticks)break;
      if(y>floor+100||y<-140&&y<(spatial?.worldCeiling?.(s)??-140))return null;
      if(bounce||wall||i%stride===0)points.push({x,y,bounce:!!(bounce||wall)});
    }
    const smoke=!!root.CQC_PASS19_SMOKE?.isMove(m);
    const radius=smoke?root.CQC_PASS19_SMOKE.radiusFor(m):m.radius||90;
    return {x,y,points,ticks,smoke,radius,verticalRadius:smoke?radius*1.15:radius,owner:q.owner,tag:m.tag};
  }
  function drawTrajectories(c,s,{toX,toY,zoom},floor){
    const tracks=s.projectiles.map(q=>trajectory(s,q,floor)).filter(Boolean);
    if(!tracks.length)return tracks;
    tracks.sort((a,b)=>a.ticks-b.ticks);
    const labels=[];
    c.save();
    c.textAlign='center';c.textBaseline='middle';c.font='bold 14px ui-monospace,monospace';
    for(const t of tracks){
      const color=t.smoke?'#dcecff':t.tag==='tranq'?'#86ffd9':'#ffce87';
      c.fillStyle=color;c.lineWidth=1.5;c.strokeStyle='#071812';
      for(const p of t.points){
        c.beginPath();c.arc(toX(p.x),toY(p.y),p.bounce?4.5:2.6,0,Math.PI*2);
        c.fill();c.stroke();
      }
      const x=toX(t.x),y=toY(t.y),w=t.radius*zoom,h=t.verticalRadius*zoom;
      // Draw the real coverage shape. Stack the paths of a burst without
      // piling identical text on the same detonation point.
      if(labels.some(o=>o.owner===t.owner&&o.tag===t.tag&&Math.hypot(o.x-x,o.y-y)<14))continue;
      c.strokeStyle=color;c.fillStyle=color+'12';
      c.setLineDash([6,5]);c.beginPath();
      if(t.smoke)c.ellipse(x,y,w,h,0,0,Math.PI*2);
      else c.rect(x-w,y-h,w*2,h*2);
      c.fill();c.stroke();c.setLineDash([]);
      c.beginPath();c.moveTo(x-9,y);c.lineTo(x+9,y);c.moveTo(x,y-9);c.lineTo(x,y+9);c.stroke();
      const tx=limit(x,62,c.canvas.width-62);
      let ty=limit(y-h-17,128,c.canvas.height-18);
      while(ty>=128&&labels.some(o=>Math.abs(o.tx-tx)<120&&Math.abs(o.ty-ty)<25))ty-=26;
      if(ty<128)continue;
      labels.push({owner:t.owner,tag:t.tag,x,y,tx,ty});
      const seconds=(t.ticks/60).toFixed(2).replace('.',',');
      c.fillStyle='#06150ef0';c.fillRect(tx-58,ty-11,116,22);
      c.fillStyle=color;c.fillText('J'+(t.owner+1)+' · '+seconds+' s',tx,ty+1);
    }
    c.restore();
    return tracks;
  }
  root.CQC_SIGNALS=Object.freeze({cue,draw,trajectory,drawTrajectories});
})(globalThis);
