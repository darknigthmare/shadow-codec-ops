/* Autres vies · release is a presentation event. A launch illustration stays
 * intact throughout preparation. Only this pose's hand opens on release.
 * Projectile physics, visibility and hit tests belong to the two engines. */
(function(root){
  'use strict';
  const ages=new Set(['oc-child','oc-young','oc-adult','oc-elder']);
  const anchored=new Set(['wire','zgMine','ohPlastic','charge','coldField','flamePatch']);
  function signal(uid,costume,tick,item,dx,dy,opts){
    if(!item||!Number.isFinite(tick)||tick<0)return;
    const still=!!opts.reducedMotion||opts.motion===false;
    return {uid,costume,tick:still?3:tick,item,still,
      line:!still&&!opts.noFlash&&opts.spray!==false&&opts.quality!==2&&tick<4&&
        Number.isFinite(dx)&&Number.isFinite(dy)?[dx,dy]:null};
  }
  function core(f,s,m,opts={}){
    const a=f?.attack;
    if(!ages.has(f?.costume)||!a||!m?.projectile||s.grapple||f.boss||opts.preview)return;
    const uid='core__'+f.id,card=m.acidCard??'',kind=m.projectile.kind;
    const item=f.costume==='oc-child'?root.CQC_AGE_TOYS?.[uid]?.arcade?.[a.name+':'+card]:[kind,'release','#c4d2cc'];
    let tick=a.t-m.startup;
    if(!item||item[0]!==kind||!(tick>=0))return;
    let dx,dy;
    for(const p of s.projectiles||[]){
      if((p.resourceOwner??p.owner)!==f.slot||p.owner!==f.slot||p.move!==a.name||
         p.kind!==kind||(p.m?.acidCard??'')!==card||p.hit||p.exploding||p.hot||p.coldActive||
         p.returning||p.age<1||!(p.age-1<=tick))continue;
      tick=p.age-1;
      dx=p.x-Math.round(f.x);
      dy=Math.round(f.y)-(anchored.has(kind)?14:p.y);
    }
    return signal(uid,f.costume,tick,item,dx,dy,opts);
  }
  function versus(s,p,zoom,opts={}){
    const f=p?.f,a=p?.attack,m=a?.def,slot=m?.slot;
    if(!ages.has(f?.costume)||m?.kind!=='projectile'||m.id!==f.uid+'::'+slot||
       m!==f.combat?.moves?.[slot]||!(zoom>0&&zoom<=6))return;
    const item=f.costume==='oc-child'?root.CQC_AGE_TOYS?.[f.uid]?.versus?.[slot]:[m.tag,'release','#c4d2cc'];
    let tick=a.t-m.startup;
    if(!item||item[0]!==m.tag||!(tick>=0))return;
    let dx,dy;
    for(const q of s.projectiles||[]){
      if(q.burstId!==a.id||q.def!==m||q.owner!==p.slot||q.reflections||q.dead||
         q.delay>0||q.age<1||!(q.age-1<=tick)||q.ownerActorId&&q.ownerActorId!==p.actorId)continue;
      tick=q.age-1;
      dx=(q.x-p.x)*zoom;
      dy=(q.y-p.y)*zoom;
    }
    return signal(f.uid,f.costume,tick,item,dx,dy,opts);
  }

  // Ink, shadow, local colour, light and specular. Letters describe the
  // actual material under the cuff, including fingerless gloves and alloys.
  const palettes={
    f:['#45202a','#ad5238','#f39e68','#ffce94','#fff2c6'],
    t:['#46232a','#924027','#d37b43','#f0a768','#ffdb95'],
    b:['#25121d','#5f2d22','#8e4933','#c37850','#ecae74'],
    k:['#080b1b','#171c29','#292e37','#494952','#817e80'],
    l:['#081023','#17243e','#263757','#425884','#839ab4'],
    v:['#160d29','#38163f','#592656','#803b86','#d076bb'],
    g:['#431a0a','#a05211','#da810d','#ffbf30','#fff5a5'],
    d:['#280f20','#591023','#8c0c1f','#c32933','#ff8271'],
    r:['#2e0616','#71060d','#b10c18','#f33033','#ffd0af'],
    s:['#17192a','#373b49','#747989','#c0bdbf','#fffbeb'],
    w:['#1b202e','#716b80','#b8b2bc','#e6e5e3','#fffdf2'],
    o:['#141b13','#262619','#40422a','#626045','#aea16e'],
    c:['#23161c','#39241e','#503830','#835747','#cca17e'],
    y:['#362219','#6d503d','#ab8459','#dcc193','#ffe1b7'],
    u:['#21172a','#361d40','#674679','#875097','#dfa6da'],
    j:['#211934','#362342','#4b365f','#6f568b','#bda2ca'],
    a:['#362020','#915135','#cc8055','#e7ad7d','#ffddb4'],
    h:['#271213','#492822','#6e432c','#98643e','#c69b6b']
  };
  function hand(c,guide,style,tick,back,still,adult){
    const [x,y,a,width,material]=guide;
    const glove=material==='i'||material==='u',metal=material==='s'||material==='r',mitten=material==='h';
    const [ink,shade,base,light,hi]=palettes[material==='i'?'k':adult&&material==='f'?'a':material];
    const pinch=style==='pinch',down=style==='drop'||style==='cord'||style==='skate'||style==='spool'||style==='sole',lift=style==='lift'||style==='lob',snap=style==='snap';
    const t=still?1:Math.min(1,tick/7),ease=t*(2-t);
    const open=still?1:Math.min(1,(tick+.55)/2.75);
    const angle=(a+(down?-26:lift?20:snap?34:pinch?17:style==='push'?21:11)*ease+(back?10:0))*Math.PI/180;
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale((adult?1.13:1)*width/20,(down?-1:1)*(lift?.81:1)*width/20);
    c.lineJoin=c.lineCap='round';
    const line=(colour,w)=>{c.strokeStyle=colour;c.lineWidth=w;c.stroke();};
    const fill=(colour,edge=ink,w=1.65)=>{c.fillStyle=colour;c.fill();if(edge)line(edge,w);};
    const glint=(x,y,w,h,colour)=>{
      c.beginPath();c.ellipse(x,y,w,h,-.16,0,Math.PI*2);fill(colour,null);
    };
    const ramp=c.createLinearGradient(0,-11,0,12);
    ramp.addColorStop(0,light);ramp.addColorStop(.38,base);
    ramp.addColorStop(.86,shade);ramp.addColorStop(1,ink);
    function finger(n){
      const size=[23.5,26,22.5,16.3][n]*(metal?.92:adult?1.04:1);
      const spread=style==='toss'?1.12:lift?.18:snap?.66:pinch?.53:style==='push'?.52:down?1.27:.89;
      const bend=(1-open)*(.37+.16*n)+(snap&&n>1?.31:0);
      const theta=(n-1.3)*spread*(.12+.09*open)+bend+(down?.04:lift?-.27:snap?-.3:-.06);
      c.save();c.translate(16-1.1*Math.abs(n-1),-6.1+4.3*n);
      if(n>=(pinch?1:2)&&(snap||pinch)){
        // The small ball is flicked with the index. Two fingers steer a card.
        c.rotate(-.07*n);
        c.beginPath();c.moveTo(-2,-3);c.quadraticCurveTo(8,-5,9,-2);
        c.bezierCurveTo(12,1,7,5,3,4);c.lineTo(-2,3.8);fill(base,ink,1.3);
        glint(6,-1,2.1,1.3,light);c.restore();
        return;
      }
      c.rotate(theta);
      c.beginPath();c.moveTo(-2,-3.3);
      c.quadraticCurveTo(3,-4.25,9,-3.55);
      c.lineTo(size-2.6,-2.8);
      c.bezierCurveTo(size+.92,-2.78,size+1.25,1.88,size-2.3,2.52);
      c.lineTo(9,3.55);c.lineTo(-2,3.25);
      fill(glove?palettes.f[3]:n>1?base:light,ink,1.52);
      c.beginPath();c.moveTo(-.5,2.3);c.lineTo(9,2.4);c.lineTo(size-2,1.5);
      line(glove?palettes.f[2]:shade,1.38);
      if(metal||glove||adult){
        c.beginPath();c.moveTo(6,3);c.lineTo(6.7,-3.2);
        if(glove){c.lineTo(-3,-3);c.lineTo(-4,3);fill(base,ink,1.1);}
        else line(shade,metal?1.84:.9);
        if(metal){c.beginPath();c.moveTo(14,2);c.lineTo(14.5,-2.5);line(shade,1.4);}
      }
      if(adult){c.beginPath();c.moveTo(13,-2.1);c.lineTo(12.4,1);line(glove?palettes.a[2]:shade,.77);}
      glint(size-4,-1.23,1.66,.77,glove?palettes.f[4]:hi);
      c.restore();
    }
    if(!mitten)for(let n=3;n>=0;n--)finger(n);
    c.beginPath();
    c.moveTo(-6,-8.6);
    c.bezierCurveTo(.8,-9.6,4.2,-11.2,11,-11.1);
    if(mitten){
      c.bezierCurveTo(27,-13,36,-8,36,0);
      c.bezierCurveTo(36,8,27,13,16,12);
    }else{
      c.lineTo(17,-10);
      c.bezierCurveTo(20,-6,19,3.7,16.5,10);
    }
    c.quadraticCurveTo(8.7,13.3,-6,9.1);
    c.closePath();fill(ramp,null);
    c.beginPath();c.moveTo(-5,-8.6);c.quadraticCurveTo(9,-12,16,-10);
    if(mitten)c.bezierCurveTo(43,-11,43,13,16,12);
    else c.moveTo(16.4,10.5);
    c.quadraticCurveTo(9,13.9,-5,9.2);line(ink,1.64);
    if(adult&&!metal){
      c.beginPath();c.moveTo(-1,-6);c.lineTo(9,-3);c.lineTo(17,-4.5);line(shade,1.05);
      c.beginPath();c.moveTo(4,6);c.lineTo(13,1.4);c.lineTo(17,.2);line(light,1.3);
    }
    if(metal){
      c.beginPath();c.moveTo(-3,-8);c.lineTo(1,-5);c.lineTo(0,6);c.lineTo(-3,9);
      line(shade,2.3);
      c.beginPath();c.moveTo(4,-5);c.lineTo(11,-7);c.lineTo(15,-3);
      c.lineTo(13,5);c.lineTo(3,5);c.closePath();fill(base,ink,1.2);
      glint(7,-4,3,.97,hi);
    }else{
      c.beginPath();c.moveTo(4.5,5);c.quadraticCurveTo(9,5,12,1);line(shade,1.3);
      glint(3,-4.1,3.45,1.46,light);
      glint(12,-6,1.32,.82,hi);
    }
    if(adult&&(material==='k'||material==='g'||material==='u')){
      const cx=material==='g'?12:10;
      c.beginPath();c.moveTo(0,-5);c.lineTo(cx,-8);c.lineTo(15,-3);c.lineTo(14,5);c.lineTo(3,5);c.closePath();fill(base,ink,1.2);
      glint(7,-4,3,.97,hi);glint(12,2,1.47,.74,light);
    }
    c.save();
    c.translate(5,-5);c.rotate(pinch?-.01:lift?-.32:down?-.51:-.43-.38*open);
    c.beginPath();c.moveTo(-3,.5);c.bezierCurveTo(0,-7,7,-6,11,-5.7);
    c.lineTo(17,-6);c.bezierCurveTo(21,-5.9,22,-1.2,18,.48);
    c.quadraticCurveTo(13,2.8,11,2.4);c.lineTo(6,4.8);
    fill(light,ink,1.64);
    c.beginPath();c.moveTo(6,3.15);c.lineTo(11,1.31);c.lineTo(16,.1);
    line(base,2.25);glint(16,-4,2.13,1.04,hi);
    c.restore();
    c.restore();
    // Return the fingertip in cell space for the first few frames of the trail.
    const tip=width*(mitten?1.7:adult?2.36:1.98);
    return [x+tip*Math.cos(angle),y+tip*Math.sin(angle)];
  }
  // Geometry previously hidden by the lowered item. Keep the outline of
  // the boot, sleeve or glove in the frame that owns the corresponding cut.
  function uncovered(c,style,x,y,tick,still){
    const t=still?0:Math.min(7,tick)/7;
    c.save();c.translate(x,y);
    c.lineJoin=c.lineCap='round';
    const ink=(shade,w=1.6)=>{c.strokeStyle=shade;c.lineWidth=w;c.stroke();};
    const band=(shade,w,...points)=>{
      c.beginPath();c.moveTo(points[0],points[1]);
      if(points.length===6)c.quadraticCurveTo(...points.slice(2));
      else c.lineTo(...points.slice(2));
      ink(shade,w);
    };
    function close(fill,stroke){
      c.closePath();c.fillStyle=fill;c.fill();if(stroke)ink(stroke);
    }
    if(style==='spool'){
      c.beginPath();c.moveTo(58,33);c.quadraticCurveTo(64,58,85,60);
      c.bezierCurveTo(102,61,108,67,108,79);c.quadraticCurveTo(106,89,71,86);
      c.lineTo(59,64);close('#3d283d');
      band('#1c1627',7,69,84,108,90,105,73);
      band('#241b2a',2,57,20,60,50,89,63);
      band('#eed8bd',6,76,61,102,60,103,72);
      band('#fce9c7',2,81,61,93,61,96,63);
      band('#997362',1.8,53,47,63,49,71,43);
      band('#160e24',2,53,57,66,58,74,51);
      // The line stays in the raised hand even after the reel touches down.
      const end=174+10*t;
      for(const [color,w] of [['#391728',7],['#bc2625',5],['#fa8a64',1.6]])
        band(color,w,165,-7,165,18,end,31+24*t);
      band('#211526',6,end,31+24*t,end+2,37+24*t);
    }else if(style==='skate'){
      c.beginPath();c.moveTo(58,35);c.quadraticCurveTo(67,51,91,49);
      c.lineTo(91,60);c.lineTo(58,61);close('#1c1c26');
      band('#080c12',5,60,61,86,65,92,59);
      band('#64597a',1.7,60,48,80,51,91,47);
    }else if(style==='sole'){
      c.beginPath();c.moveTo(25,41);c.bezierCurveTo(45,34,73,71,106,67);
      c.quadraticCurveTo(99,80,22,72);close('#372039');
      band('#100d1c',3,25,68,67,75,106,70);
      band('#955e5d',1.8,31,54,49,54,61,68);
      band('#693945',1.7,25,53,36,54,38,47);
    }else if(style==='falcon'){
      c.beginPath();c.moveTo(48,142);c.quadraticCurveTo(83,116,100,131);
      c.lineTo(124,130);c.lineTo(121,141);c.lineTo(90,141);close('#754126');
      band('#2c1d1b',2,49,141,74,124,96,130);
      band('#c57b43',2,64,136,79,128,91,133);
      for(const i of [87,101,116]){
        band('#1d0f14',5,i,130,i+4,141);band('#9b6c35',2,i,130,i+4,141);
      }
    }else if(style==='lines'){
      for(const i of [108,122,142,159]){
        const end=25+(i%7)*4;
        band('#31211e',1.5,i,-10,i+2+6*t,7,i+7+13*t,end);
        band('#cf9751',1,i,-10,i+1+6*t,7,i+7+13*t,end);
      }
    }
    c.restore();
  }


  // A short line of motion joins the fingers to the actual position of
  // a travelling prop. No extrapolation on hits, parries or a wall bounce.
  function trail(c,from,to,item,tick){
    const [x,y]=from,[u,v]=to;
    const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
    if(!(dx>8&&len>24&&len<450))return;
    c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
    c.globalAlpha*=.61-.14*tick;c.lineCap='round';
    const end=len-12,bow=Math.min(19,len*.14);
    c.beginPath();c.moveTo(2,1);
    c.quadraticCurveTo(end*.39,-bow,end,0);
    c.strokeStyle=item[2];c.lineWidth=4;c.stroke();
    c.beginPath();c.moveTo(3,-1.7);
    c.quadraticCurveTo(end*.4,-bow-2,end,-.8);
    c.strokeStyle='#fff9dc';c.lineWidth=1.75;c.stroke();
    c.restore();
  }

  // Optional follow-through pages never gate match readiness. Reject the
  // whole pair if its source was replaced or a cut is out of the texture.
  const hash=/^[a-f0-9]{64}$/;
  function validPhase(p){
    return !!p && /^assets\/ages\/retour-[a-z0-9-]+\.webp$/.test(p.file) && hash.test(p.sha256) &&
      [p.width,p.height,p.w,p.h,p.standingHeight].every(v=>Number.isSafeInteger(v)&&v>0) &&
      p.standingHeight<=p.height && [p.x,p.y].every(v=>Number.isSafeInteger(v)&&v>=0) &&
      p.x+p.w<=p.width && p.y+p.h<=p.height && p.pivot?.length===2 &&
      Array.isArray(p.pivot)&&p.pivot.every(v=>Number.isFinite(v)&&v>=0&&v<=1) &&
      (!p.clipPolygon||Array.isArray(p.clipPolygon)&&p.clipPolygon.length>=3&&p.clipPolygon.length<=12 &&
        p.clipPolygon.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
  }
  function follow(frame){
    if(!frame?.muzzleLocal||!Array.isArray(frame.rect)||!frame.sha256)return;
    const link=root.CQC_AGE_FOLLOW?.[frame.file+'#'+frame.rect.join()];
    if(!link||link.source!==frame.sha256||!Number.isSafeInteger(link.base)||link.base<=0||
        !Array.isArray(link.poses)||link.poses.length!==2||!link.poses.every(validPhase))return;
    return link;
  }
  function after(frame,cue){
    if(!cue||cue.still||!(cue.tick>=2))return;
    const link=follow(frame);
    return link&&link.uid===cue.uid&&link.id===cue.costume?link.poses[cue.tick<5?0:1]:undefined;
  }
  function settle(c,frame,cue,factor,resolve){
    if(!resolve)return false;
    const phase=after(frame,cue);
    if(!phase)return false;
    const loaded=resolve(phase),image=loaded?.image;
    if(loaded?.state!=='ready'||image?.naturalWidth!==phase.width||image.naturalHeight!==phase.height)return false;
    const {x,y,w,h,pivot,clipPolygon}=phase;
    const size=factor*follow(frame).base/phase.standingHeight;
    c.save();
    try{
      c.scale(size,size);
      c.translate(-pivot[0]*w,-pivot[1]*h);
      if(clipPolygon){
        c.beginPath();
        clipPolygon.forEach(([a,b],i)=>i?c.lineTo(a*w,b*h):c.moveTo(a*w,b*h));
        c.closePath();c.clip();
      }
      c.drawImage(image,x,y,w,h,0,0,w,h);
    }finally{c.restore();}
    return true;
  }

  function paint(c,image,frame,factor,cue,scale=1,resolve){
    if(!cue||!frame?.muzzleLocal||!Array.isArray(frame.rect)||!(factor>0&&Math.abs(scale)>0))return false;
    if(!ages.has(cue.costume)||!Number.isFinite(cue.tick)||cue.tick<0)return false;
    if(settle(c,frame,cue,factor,resolve))return true;
    const table=cue.costume==='oc-child'?root.CQC_AGE_GRIPS:root.CQC_AGE_HELD;
    const record=table?.[frame.file+'#'+frame.rect.join()];
    if(!record||record[0]!==cue.uid||(record[4]||'oc-child')!==cue.costume||!record[1].length)return false;
    const [,poly,hands,style]=record,[sx,sy,w,h]=frame.rect;
    const px=frame.pivot[0]*w,py=frame.pivot[1]*h;
    c.save();
    try{
      c.scale(factor,factor);c.translate(-px,-py);
      c.save();
      if(frame.clipPolygon){
        c.beginPath();
        frame.clipPolygon.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));
        c.closePath();c.clip();
      }
      c.beginPath();c.rect(-1,-1,w+2,h+2);
      c.moveTo(poly[0],poly[1]);
      for(let i=2;i<poly.length;i+=2)c.lineTo(poly[i],poly[i+1]);
      c.closePath();c.clip('evenodd');
      c.drawImage(image,sx,sy,w,h,0,0,w,h);
      c.restore();
      let from=[frame.muzzle[0]-sx,frame.muzzle[1]-sy];
      if(style==='spool'||style==='skate'||style==='sole'||style==='falcon'||style==='lines')
        uncovered(c,style,from[0]-140,from[1]-60,cue.tick,cue.still);
      for(let i=0;i<hands.length;i++){
        from=hand(c,hands[i],style,cue.tick,i<hands.length-1,cue.still,cue.costume!=='oc-child');
      }
      if(style==='tube'){
        c.save();c.translate(from[0]-140,from[1]-60);
        c.beginPath();c.ellipse(52,61,6,14,0,0,Math.PI*2);
        c.fillStyle='#0c1012';c.fill();c.strokeStyle='#716c52';c.lineWidth=3.5;c.stroke();c.restore();
      }
      if(style==='paw'){
        // Rounded seam of the red mitten concealed by the glider.
        c.save();c.translate(from[0]-140,from[1]-60);
        c.beginPath();c.moveTo(104,73);c.bezierCurveTo(122,57,143,74,143,92);
        c.strokeStyle='#3c1020';c.lineWidth=1.9;c.stroke();
        c.lineTo(129,76);c.lineTo(115,69);c.lineTo(104,74);
        c.fillStyle='#871521';c.fill();c.restore();
      }
      if(style==='cord'){
        // Let the free end of the string drop back after the top is released.
        const y=cue.still?38:29+1.6*Math.min(9,cue.tick);
        c.save();c.translate(frame.muzzle[0]-sx-140,frame.muzzle[1]-sy-60);
        c.beginPath();c.moveTo(74,16.3);c.quadraticCurveTo(95,25,103,y);
        c.strokeStyle='#60172a';c.lineWidth=4.2;c.stroke();
        c.strokeStyle='#ea6041';c.lineWidth=2.2;c.stroke();
        c.beginPath();c.arc(103,y,2.7,0,Math.PI*2);c.fillStyle='#ffbc63';c.fill();
        c.restore();
      }else if(cue.line&&style!=='drop'&&style!=='spool'&&style!=='skate'&&style!=='sole'){
        const [u,v]=cue.line;
        trail(c,from,[px+u/(factor*scale),py+v/(factor*Math.abs(scale))],cue.item,cue.tick);
      }
    }finally{c.restore();}
    return true;
  }
  root.CQC_AGE_RELEASE=Object.freeze({core,versus,paint,follow,after});
})(globalThis);
