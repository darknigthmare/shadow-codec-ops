/* Air displaced by a visible glove, tool or chassis. Contact sparks,
 * damage and collision remain the responsibility of the combat engine.
 * Coordinates are captured before restoring the drawing part's matrix. */
(function(root){
  'use strict';
  const traces=new WeakMap(),actors=new Map();
  const finite=Number.isFinite;
  function register(recipes,pages){
    for(const [uid,costume,hash,...cells] of pages){
      let actor=actors.get(uid);
      if(!actor)actors.set(uid,actor={pages:new Map(),looks:new Map()});
      let sheet=actor.pages.get(hash),look=actor.looks.get(costume);
      if(!sheet)actor.pages.set(hash,sheet=new Map());
      if(!look)actor.looks.set(costume,look=new Map());
      for(const [x,y,w,h,sign,part,group,degrees,u,v,recipe] of cells){
        const moves=recipes[recipe];
        const cell={w,h,sign,part,group,angle:degrees*Math.PI/180,u:u/w,v:v/h,pixel:Object.freeze([u,v]),moves};
        sheet.set([x,y,w,h].join(','),cell);
        for(const [slot,tag,face,start] of moves){
          const key=slot+face;
          const previous=look.get(key);
          if(!previous||start<previous.start)look.set(key,{start,tag,group});
        }
      }
    }
  }
  // Core does not always carry the tag of the Versus technique. Sound
  // is attached to the first drawing, including a change of support.
  function material(f,slot,tag,face){
    if(!f||!slot||(face!==1&&face!==-1))return;
    const uid=f.uid||(f.id&&'core__'+f.id);
    const part=actors.get(uid)?.looks.get(f.costume||'original')?.get(slot+face);
    if(part&&(tag==null||part.tag===tag))return part.group;
  }
  function reader(frame,pose,uid){
    const token=pose?.nativeSpriteMotion,move=pose?.versusMove;
    if(!token||typeof token!=='object'||pose.attackPhase!=='active'||move?.kind!=='melee'||
       pose.hit||pose.ko||pose.getup||pose.defeated||!finite(pose.phaseProgress)||
       pose.phaseProgress<0||pose.phaseProgress>1)return;
    const cell=actors.get(uid)?.pages.get(frame?.sha256)?.get(frame.rect.join(','));
    if(!cell||!cell.moves.some(([name,tag])=>name===pose.moveSlot&&tag===move.tag))return;
    const progress=pose.phaseProgress,slot=pose.moveSlot,tag=move.tag;
    const {part,group,sign,angle}=cell;
    // Keep a grounded support inside the fighter's side of the floor.
    const low=slot==='low'&&finite(frame.pivot?.[1])&&frame.pivot[1]-cell.v<=.08;
    let done=false;
    // A divided leg can be rendered as one piece with reduced motion.
    // The full uncut sprite uses * and an undivided lower body uses L.
    function sample(c,layer,left,top,width,height){
      // A joint is already placed under the resolved rig matrix.
      const joint=layer==='joint';
      if(done||!c.getTransform||!joint&&layer!=='*'&&layer!==part&&
         !(layer==='L'&&'BFRSUD'.includes(part)))return;
      const m=c.getTransform(),u=joint?left:left+width*cell.u,v=joint?top:top+height*cell.v;
      const x=m.a*u+m.c*v+m.e,y=m.b*u+m.d*v+m.f;
      const ax=sign*Math.cos(angle)*width/cell.w,ay=Math.sin(angle)*height/cell.h;
      const dx=m.a*ax+m.c*ay,dy=m.b*ax+m.d*ay,len=Math.hypot(dx,dy);
      const side=m.a*m.d-m.b*m.c<0?-sign:sign;
      const scale=Math.hypot(m.c,m.d)*Math.abs(height)/200;
      if(!finite(x+y+len+scale)||!(scale>0&&scale<60&&len>0))return;
      traces.set(token,{x,y,dx:dx/len,dy:dy/len,side,scale,group,progress,slot,tag,ground:low&&!joint});
      done=true;
    }
    // Machines may use a custom mask instead of the torso/leg split.
    // Report coordinates in the actual source frame for such masks.
    sample.pixel=cell.pixel;
    return sample;
  }
  // Length, half-width, lift and light reflected in the wake. Each unit
  // is relative to the drawn cell, so a change of zoom has no effect on
  // the choreography. Positive x follows the actual limb.
  const shapes={
    hand:[29,5.2,2.4,'#ffe7c0'],boot:[39,7.8,11,'#ebefff'],
    claw:[31,5.4,6.2,'#ffd7aa'],gear:[33,8.5,1.8,'#c7e9f1'],
    stock:[24,4.2,1.5,'#d7e2d5'],tentacle:[40,4.6,12,'#baeff4'],
    box:[26,8.2,3.8,'#f7d4a0']
  };
  function draw(c,token,options={}){
    const stroke=traces.get(token);
    if(!stroke||!c?.setTransform)return false;
    const {x,y,dx,dy,side,group,scale,progress,slot,tag,ground}=stroke;
    const shape=shapes[group];
    if(!shape)return false;
    const quiet=!!options.reducedMotion||!!options.noFlash||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false;
    const t=quiet ? .46:progress,pulse=Math.sin(Math.PI*t);
    const power=slot==='super'?1.25:slot==='heavy'||slot==='specialForward'?1.12:slot==='light' ? .85:1;
    const length=shape[0]*power*(quiet ? .51:.54+.34*pulse+.26*t);
    const span=shape[1]*(quiet ? .69:.85+.21*pulse);
    const lift=shape[2]*(slot==='low'||tag==='hoof'?-1:1);
    const alpha=quiet ? .31:.38+.62*pulse;
    const color=tag==='electric'?'#86eafb':tag==='explosive'||tag==='volatile'?'#ffbf86':shape[3];
    // Clip only the decoration. In a tight Codex frame an outstretched
    // arm can already be within four pixels of the boundary.
    const m=Math.min(3,scale*.66);
    c.save();
    try{
      c.setTransform(1,0,0,1,0,0);
      if(c.canvas?.width>8&&c.canvas?.height>8){
        const inset=Math.ceil(m);
        if(Math.min(x,y,c.canvas.width-x,c.canvas.height-y)<scale*(length+span+6)+inset){
          c.beginPath();c.rect(inset,inset,c.canvas.width-2*inset,c.canvas.height-2*inset);c.clip();
        }
      }
      if(ground)c.setTransform(side*scale,0,0,scale,x,y);
      else c.setTransform(dx*scale,dy*scale,-dy*side*scale,dx*side*scale,x,y);
      const opacity=finite(c.globalAlpha)?c.globalAlpha:1;
      // Thin wakes disappear between samples on small flying rigs.
      // Keep the tip readable at the four-to-one Codex reduction.
      // Neither the origin nor the reach of the wake depends on this.
      const nib=group==='gear'?Math.min(5.35,(quiet?1.72:1.55)/scale):0;
      const weight=Math.max(.56,nib,Math.min(1.65,1.04/scale+.32));
      c.lineJoin='round';c.lineCap='round';
      function line(strength,width,tint=color){
        c.globalAlpha=opacity*alpha*strength;
        c.strokeStyle=tint;c.lineWidth=weight*width;c.stroke();
      }
      function wake(a,b,z,curve,energy,thick){
        const start=-length*a,tail=-length*b;
        c.beginPath();c.moveTo(start,z);
        c.quadraticCurveTo(start+(tail-start)*.42,z+curve*.13,tail,z+curve);
        line(energy,thick);
      }
      const q=quiet?0:t;
      if(ground){
        // A palm or a planted toe pushes air along the floor. All
        // controls stay at or above the observed contact, even mirrored.
        const width=group==='gear'||group==='boot'?1.26:1;
        const arc=span*(.61+.84*t),z=length*(group==='claw'?1.04:.88);
        c.beginPath();c.moveTo(0,-weight*width*.5);
        c.quadraticCurveTo(-z*.68,-weight*width*.5,-z,-arc);
        line(.75,width);
        if(!quiet){
          const n=group==='claw'?3:2;
          for(let i=0;i<n;i++){
            const start=(i+1)*.07+t*.23;
            c.beginPath();c.moveTo(-z*start,-weight-i);
            c.quadraticCurveTo(-z*(start+.22),-weight-i,-z*(start+.37),-arc*(.49+i*.65));
            line(.58,.8-i*.11);
          }
        }
      }else if(group==='claw'){
        // Three narrow, staggered tracks at the palm. No blade fan.
        for(let i=-1;i<=1;i++)
          wake(i===0?0:.08,.89+.1*i,span*i*.72,lift+i*1.6,.68,i===0?1.12:.74);
      }else if(group==='tentacle'){
        c.beginPath();c.moveTo(0,0);
        const bend=lift*(.28+Math.sin(5.2*t)*.66);
        c.bezierCurveTo(-length*.28,-span,-length*.52,bend,-length,lift*.62);
        if(!quiet)line(.23,3.7);
        line(.85,1.12);
        if(!quiet)wake(.12,.76,-span*.6,bend*.58,.56,.67);
      }else if(group==='gear'||group==='box'){
        // A blunt edge pushes a short bow wave. Detached strokes
        // travel back along the casing, never toward the target.
        c.beginPath();
        if(group==='box'){
          c.moveTo(-span*.52,-span);c.lineTo(0,-span*.74);c.lineTo(0,span*.74);c.lineTo(-span*.63,span);
        }else{
          c.moveTo(-span*.87,-span);c.quadraticCurveTo(span*.82,0,-span*.87,span);
        }
        // Bow wave on a very small object. Backlight the lip of
        // the fairing without growing the sweep or adding a flash.
        if(group==='gear'&&scale<.64){
          line(.54*Math.min(1,(.64-scale)*4),2);
        }
        line(.66,1.04);
        for(const lane of [-1,1]){
          wake(.18,.83,lane*span*.78,lane*lift,.44,.92);
          if(!quiet){
            const u=(q+.31*lane+1)%1;
            wake(.15+.58*u,.24+.63*u,lane*span*(.76+u*.44),lane*lift*.22,.68,.89);
          }
        }
      }else{
        // Fine tapered sliver framing a fist, a stock or the toe.
        // Leave the actual drawing visible between the two streams.
        for(const lane of [-1,1]){
          const y0=lane*span,y1=lift*lane*.32+lift*(group==='boot'?1:.45);
          const z=length*(lane<0?1:.73);
          c.beginPath();c.moveTo(0,0);
          c.quadraticCurveTo(-span*.58,y0,-z,y0+y1);
          if(!quiet){
            c.quadraticCurveTo(-z*.28,y0+lane*.86,0,0);
            c.globalAlpha=opacity*alpha*.18;c.fillStyle=color;c.fill();
          }
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-span*.58,y0,-z,y0+y1);
          line(lane<0 ? .74:.49,lane<0?1.03:.78);
          if(!quiet){
            const s=.16+.38*((t+(lane>0 ? .47:0))%1);
            wake(s,s+.31,y0*1.28+y1*s,y1*.55,.53,.6);
          }
        }
      }
      if(!quiet&&tag==='electric'){
        // Local discharge runs along the electrode, independent of
        // contact. A miss does not put a spark on the other fighter.
        c.beginPath();c.moveTo(0,ground?-1.8*weight:0);
        for(let i=1;i<=7;i++){
          const v=i/7;
          const y=Math.sin(i*2.7+t*16)*span*.37-span*.76+v*lift*.43;
          c.lineTo(-length*v*.78,ground?Math.min(-2,y):y);
        }
        line(.22,3.6);line(.89,.8,'#e1ffff');
      }
    }finally{c.restore();}
    return true;
  }
  root.CQC_FRAPPE=Object.freeze({register,reader,material,draw});
})(globalThis);
