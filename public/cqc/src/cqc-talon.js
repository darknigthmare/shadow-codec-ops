/* CQC · Talon de la tireuse. One supporting boot, two camera drawings.
 * No intervention in the move definition, strike volume or attack clock. */
(function(root){
  'use strict';
  const uid='core__quiet',file='assets/talon/quiet-heel.png';
  const sha256='778fc0ef1e41105fa1d77022d1fa6902d131e461ffc1368db34b1d5b149d2320';
  const forward='0234ed6197331d06e2edb44a8611bd43082edbdfeae20d9df45a3d5c6013f18c';
  const reverse='57c53ac844f32a704e7d757f1fa6d2d0c644f349d73f250a4d53e7dd028486fc';
  // Both cameras are drawn separately. Extents are exclusive. The last
  // two coordinates mark a material pivot on the belt in sheet pixels.
  const right=[
    [101,7,280,364,136,359,165,148],
    [394,5,595,364,502,359,484,128],
    [53,370,340,719,136,713,147,491],
    [370,370,692,719,473,714,478,490],
    [90,723,268,1080,146,1074,161,848],
    [398,728,634,1080,433,1075,492,862]
  ];
  const left=[
    [1170,7,1349,364,1275,359,1268,126],
    [854,7,1052,364,950,359,966,128],
    [757,371,1051,719,951,713,961,491],
    [1085,371,1405,719,1292,713,1310,490],
    [830,726,1012,1080,948,1074,929,848],
    [1131,727,1372,1081,1339,1075,1277,862]
  ];
  function sequence(rows,face){
    return rows.map(([l,t,r,b,sole,floor,bx,by])=>{
      const pivot=[(sole+face*75-l)/(r-l),(floor-t)/(b-t)];
      const frame={file,sha256,expectedSize:[1448,1086],rect:[l,t,r-l,b-t],pivot};
      return {frame,bx,by,face};
    });
  }
  const front=sequence(right,1),back=sequence(left,-1);
  function side(entry){
    if(entry?.uid!==uid||entry.costumeParts||entry.pixelArt||entry.costumeConcept||
       entry.archiveActionFrame||entry.review?.status==='archive')return;
    const source=entry.actions?.heavy?.frames?.[1]?.sha256;
    return source===forward?front:source===reverse?back:null;
  }
  function page(entry,options){
    if((!options?.costume||options.costume==='original')&&(!options?.action||options.action==='heavy')&&
       side(entry))return front[0].frame;
  }
  // Start, drawing, angle of the waist, angle of the extended leg.
  // After first contact the standing boot remains at its original
  // pixel. The heel rises to full extension, then the knee folds.
  const take=[
    [4,5,1.8],[6,0,-1.7],[9,1,-2.8],[12,2,-1.8],
    [14,3,-.6,2.1],[16,3,-2.4,-1.7],[18,3,-1.1,.4],
    [19,2,.8],[22,4,1.8],[25,0,.7],[28,5,2.8],[31,5,.9]
  ];
  const held=[[0,1,0],[14,3,0],[19,4,0]];
  function select(entry,pose,base,enabled){
    if(entry?.uid!==uid||pose.moveSlot!=='heavy'||!base?.frame||pose.cadenceCore||
       pose.hit||pose.ko||pose.jump||pose.getup||pose.ritual||pose.defeated||
       pose.animationActive!==true||!Number.isFinite(pose.phaseProgress)||
       pose.phaseProgress<0||pose.phaseProgress>=1)return base;
    const m=pose.versusMove;
    if(m?.kind!=='melee'||m.tag!=='strike'||m.startup!==14||m.active!==5||m.recovery!==24||
       m.level!=='mid')return base;
    const strip=side(entry);
    if(!strip)return base;
    const phase=pose.attackPhase;
    const first=phase==='startup'?0:phase==='active'?14:phase==='recovery'?19:-1;
    if(first<0)return base;
    const tick=first+Math.round(pose.phaseProgress*m[phase]);
    if(tick>=first+m[phase])return base;
    const quiet=pose.reducedMotion||pose.motion===false||!enabled();
    if(!quiet&&(tick<4||tick>=33))return base;
    const table=quiet?held:take;
    let n=table.length-1;
    while(n&&table[n][0]>tick)n--;
    const [,index,body,leg=0]=table[n],item=strip[index];
    return {action:'heavy',frame:item.frame,index,phase,heel:{item,body,leg},fallback:base};
  }
  function paint(c,entry,selected,image,factor,pose){
    if(!selected.heel)return false;
    const {item,body,leg}=selected.heel,{frame,face,bx}=item;
    const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
    const by=item.by-(selected.index===1?10:0);
    const motion=pose.nativeSpriteMotion;
    const contact=motion&&pose.attackPhase==='active'&&root.CQC_FRAPPE?.reader(frame,pose,uid);
    const radians=face*Math.PI/180;
    // Divide at the waist, below the gloves. Clear the high toes on
    // both sides of the extension drawing before turning the torso.
    const top=selected.index===3;
    const end=top?bx+face*58:bx+face*w;
    const boot=top?by-36:by;
    function slice(upper,overlap=0){
      const edge=upper?y-8:y+h+8;
      c.beginPath();
      c.moveTo(bx-face*w,edge);c.lineTo(bx-face*w,by+overlap);
      c.lineTo(end,by+overlap);
      c.lineTo(end+face*19,boot);c.lineTo(bx+face*w,boot);
      c.lineTo(bx+face*w,edge);c.closePath();c.clip();
    }
    function rotate(x,y,degree){
      c.translate(x,y);c.rotate(degree*radians);c.translate(-x,-y);
    }
    function draw(mark=false){
      if(mark&&contact)contact(c,'L',x,y,w,h);
      if(motion)root.CQC_OPTIQUE?.measure?.(c,motion,x,y,w,h);
      c.drawImage(image,x,y,w,h,x,y,w,h);
    }
    c.save();
    try{
      c.scale(factor,factor);c.translate(-x-px*w,-y-py*h);
      if(!body&&!leg){draw(true);return true;}
      const hip=face>0?490:1286,seam=face>0?517:1251;
      c.save();
      slice(false,-2);
      if(leg){
        c.beginPath();c.rect(seam+face,-1,-face*(w+6),y+h+4);c.clip();
      }
      draw();
      c.restore();
      if(leg){
        c.save();
        rotate(hip,518,leg);
        slice(false);
        c.beginPath();c.rect(seam-face*4,-1,face*w,y+h+4);c.clip();
        draw(true);
        c.restore();
      }
      c.save();rotate(bx,by,body);slice(true,1.8);draw();c.restore();
      return true;
    }finally{c.restore();}
  }

  // Register the exact heel pixel before the general sheet recipes.
  // The Core has its own move definition and never loads this supplement.
  function point(strip,x,y,face){
    const [l,t,w,h]=strip[3].frame.rect;
    return [l,t,w,h,face,'L','boot',-2,x-l,y-t,face>0?0:1];
  }
  root.CQC_FRAPPE?.register([[['heavy','strike',1,14]],[['heavy','strike',-1,14]]],
    [[uid,'original',sha256,point(front,675.5,520.5,1),point(back,1099.5,518.5,-1)]]);
  root.CQC_TALON=Object.freeze({page,select,paint});
})(typeof window!=='undefined'?window:globalThis);
