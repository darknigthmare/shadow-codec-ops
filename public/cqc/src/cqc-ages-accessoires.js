/* Autres vies · accessoires au sol et en vol. Read-only decoration on the engine's actual
 * position. The original owner keeps the toy after a parry or a tag. */
(function(root){
  'use strict';
  const blue='#102236',white='#f6ffff',gold='#ffd257';
  const orbit=new Set(['ball','marble','snowball','card','triangle','star','leaf','bag','heart','prism','cube','sun']);
  const air=new Set(['glider','prop','biplane','seaplane']);
  const plush=new Set(['bear','fox','cat','owl','frog']);

  function versusItem(q,owner,state){
    const m=q?.def;
    if(!m||m.kind!=='projectile')return;
    if(q.reflections===1){
      // ownerActorId changes on parry. Find the very same move object
      // on the other team, including a member who has since tagged out.
      const side=1-q.owner;
      owner=state?.teams?.[side]?.members?.find(a=>a.f?.combat?.moves?.[m.slot]===m)
        || (side?state?.b:state?.a);
    }
    const f=owner?.f;
    if(f?.costume!=='oc-child'||m.id!==f.uid+'::'+m.slot||f.combat?.moves?.[m.slot]!==m)return;
    const item=root.CQC_AGE_TOYS?.[f.uid]?.versus?.[m.slot];
    if(item&&item[0]===m.tag)return item;
  }
  function arcadeItem(p,f){
    if(f?.costume!=='oc-child'||!p?.move||p.hit||p.exploding)return;
    const item=root.CQC_AGE_TOYS?.['core__'+f.id]?.arcade?.[p.move+':'+(p.m?.acidCard??'')];
    if(item&&item[0]===p.kind)return item;
  }

  // Local coordinates run from the left wing to the nose. Keep strong
  // silhouettes and a narrow rim so they remain legible on snow and at night.
  function miniature(c,item,t){
    const [,shape,a,b]=item;
    const trace=p=>{
      c.beginPath();c.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    };
    function line(color,width,...p){
      trace(p);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    function ink(color,w){
      c.fillStyle=color;c.fill();
      if(w){c.lineWidth=w;c.strokeStyle=blue;c.stroke();}
    }
    function poly(color,...p){trace(p);c.closePath();ink(color,1.35);}
    function face(color,...p){trace(p);c.closePath();ink(color,0);}
    function oval(color,x,y,w,h=w,angle=0,width=1.4){
      c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);ink(color,width);
    }
    function dab(color,x,y,r){oval(color,x,y,r,r,0,0);}
    function radial(n,r,inner,theta=-Math.PI/2){
      const p=[];
      for(let i=0;i<2*n;i++){
        const d=i%2?inner:r,k=theta+i*Math.PI/n;
        p.push(Math.cos(k)*d,Math.sin(k)*d);
      }
      return p;
    }
    function gloss(){
      oval(white,-4,-5,3.8,1.65,-.58,0);dab(white,1,-7,1);
    }
    function orb(){
      oval(b,0,0,11);oval(a,-1.25,-1.6,9,8.4,0,0);
    }
    function wings(){
      const flap=Math.sin(t*.53)*3;
      for(const d of [-1,1]){
        c.save();c.scale(d,1);
        poly(white,4,-3,19,-10-flap,16,-3,12,2,7,3);line(b,1.4,8,0,15,-5);
        c.restore();
      }
    }
    if(air.has(shape)){
      if(shape==='seaplane'){
        line(blue,2,-5,0,-6,9,9,9,12,7);line(white,1,-9,9,9,9);
      }
      poly(b,-6,-2,-12,-12,0,-10,8,-2);
      poly(a,-18,2,-19,-7,-13,-6,-9,-2,7,-4,15,-3,19,0,12,3,-12,4);
      face(b,-16,1,16,0,12,2,-13,3);
      poly('#a3e3ed',4,-4,7,-6,10,-6,14,-3);
      poly(a,-2,1,8,1,-2,11,-12,12);
      line(b,2,-7,9,-1,8);
      if(shape==='biplane'){
        line(blue,1.3,-9,-9,-8,0,-9,8);line(blue,1.3,-2,-8,1,0,-2,8);
        poly(a,-3,0,-12,-9,-5,-9,6,0,-6,8,-13,8);dab(b,-3,0,2.4);
      }
      if(shape==='prop'||shape==='biplane'){
        oval(b,17,0,1.4,3.6+Math.abs(Math.cos(t*.95))*5,0,.8);dab(gold,18,0,1.9);
      }
      return;
    }
    if(plush.has(shape)){
      if(shape==='fox'||shape==='cat')wings();
      if(shape==='bear'||shape==='frog'){
        for(const x of [-7,7]){
          oval(a,x,-7,4.6);dab(shape==='frog'?white:b,x,-7,2.8);
        }
      }else{
        poly(a,-10,-3,-9,-12,-2,-6,3,-6,10,-12,9,-2);
      }
      oval(a,0,0,10.4,9.3);
      oval(b,0,4,6.6,4.6,0,0);
      for(const d of [-1,1]){
        if(shape==='owl')oval(white,4.1*d,-1,4,4,0,.7);
        const x=(shape==='frog'?7:4)*d,y=shape==='frog'?-7:-1;
        dab(blue,x,y,shape==='owl'?2.35:1.55);dab(white,x+.55,y-.6,.55);
      }
      if(shape==='frog')line(blue,1.4,-5,2,0,4,5,2);
      else poly(shape==='owl'?gold:blue,-1.8,2,1.8,2,0,4.3);
      if(shape==='cat')for(const d of [1,-1])line(blue,1,d*6,2,d*12,4);
      return;
    }
    switch(shape){
    case 'plane':case 'luna':
      poly(a,-17,-8,19,-1,-10,10,-9,3);
      poly(b,-9,3,19,-1,-3,4,-10,10);
      face(a,-3,4,19,-1,-4,8);
      line(white,1.2,-14,-7,11,-2);
      if(shape==='luna'){dab(white,-5,-3,3);dab(a,-3.5,-4,2.65);}
      break;
    case 'ship':
      poly(b,-19,-9,5,-4,19,-1,-1,7,-18,9,-10,1);
      poly(a,-13,-4,19,-1,-12,6,-6,0);face(white,-6,-3,16,-1,-4,0);
      break;
    case 'ball':case 'snowball':case 'marble':
      orb();
      if(shape==='snowball')for(const [x,y] of [[4,-4],[-1,4],[5,4],[-7,1]])dab(white,x,y,1.7);
      if(shape==='marble')line(b,3,-7,4,-2,3,2,-3,7,-4);
      gloss();break;
    case 'bubble':
      oval('#97dfff55',0,0,11,11,0,1);
      c.strokeStyle=a;c.lineWidth=1.6;c.stroke();
      line(b,1.5,9,3,6,7,0,9);line('#ffe0ed',1.5,-9,0,-7,-5,-3,-8);gloss();
      break;
    case 'football':
      oval(a,0,0,15,8.2);
      for(const i of [-1,1])line(b,2,i*9,-5,i*10,0,i*9,5);
      line(white,1,-5,-2,5,-2);
      for(const x of [-3,0,3])line(white,1,x,-3.5,x,-.5);
      break;
    case 'frost':case 'disc':case 'marker':
      oval(b,0,2,14,6.6);oval(a,0,-1,14,6);
      if(shape==='marker')oval(b,0,-4,5,3);
      if(shape==='frost')for(let i=0;i<3;i++){c.save();c.scale(1,.5);c.rotate(i*Math.PI/3);line(b,2,-8,-2,8,-2);c.restore();}
      line(white,1.35,-10,-2,-4,-4,2,-4);
      break;
    case 'heart':
      poly(b,0,-6,-5,-10,-10,-9,-13,-4,-10,3,0,12,10,3,13,-4,10,-9,5,-10);
      face(a,0,-4,-6,-9,-11,-5,-9,1,1,10,7,2,10,-6,6,-9);gloss();break;
    case 'cube':case 'parcel':
      poly(b,-11,-7,0,-11,11,-7,11,7,0,11,-11,7);
      poly(a,-11,-7,0,-3,0,11,-11,7);poly(a,-11,-7,0,-11,11,-7,0,-3);
      if(shape==='parcel'){
        line(white,1.7,-6,8,-6,-5,5,-9);line(white,1.7,-6,-9,6,-5,6,8);
      }else line(white,1.5,-9,-4,-9,5,-5,6);
      break;
    case 'bag':
      poly(a,-11,-6,-8,-10,8,-8,11,-6,10,7,6,10,-10,9,-12,6);
      face(b,-11,-4,-8,5,7,7,9,-3,10,7,7,9,-10,8);
      line(white,1,-8,-7,5,-6);
      for(let x=-7;x<9;x+=4)line(blue,.95,x,-8,x-1,-5);
      break;
    case 'card':
      poly(a,-8,-12,8,-12,8,12,-8,12);
      line(white,1,-6,-10,6,-10,6,10,-6,10,-6,-10);
      face(b,-5,1,0,-6,5,1,0,6);dab(white,0,0,1.6);break;
    case 'star':case 'sun':case 'prism':
      poly(a,...radial(shape==='sun'?9:shape==='star'?4:6,13,shape==='sun'?8:5,
        shape==='star'?Math.PI/4:-Math.PI/2));
      if(shape==='sun'){oval(b,0,0,7);gloss();}
      else{face(b,...radial(4,8,3,Math.PI/4));dab(white,0,0,2);}
      break;
    case 'moon':
      poly(a,9,-10,0,-6,-2,-2,-1,4,4,7,11,7,6,11,-1,12,-8,9,-12,2,-10,-6,-4,-11,3,-13);
      line(b,2,-9,4,-4,8,2,9);break;
    case 'leaf':
      poly(a,-11,5,-13,-1,-8,-7,12,-10,9,4,3,9,-6,10);
      line(b,2,-13,11,9,-7);line(b,1,-4,-4,-5,4,4,4);break;
    case 'triangle':
      poly(a,-13,8,0,-12,13,8);poly(b,-5,5,0,-3,5,5);line(white,1,-10,6,-1,-8);break;
    case 'saturn':
      orb();gloss();oval(b,0,1,17,2.5,-.35,.9);break;
    case 'ring':
      c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.lineWidth=7;c.strokeStyle=blue;c.stroke();
      c.lineWidth=5;c.strokeStyle=a;c.stroke();c.beginPath();c.arc(0,0,10,-2,-.4);
      c.strokeStyle=b;c.stroke();break;
    case 'boomerang':
      poly(b,-15,-9,-11,-12,11,-4,13,1,-13,12,-16,9,0,0);
      face(a,-13,-9,10,-3,10,0,-12,10,2,0);line(white,2,-10,-7,-8,-10);break;
    case 'top':
      poly(b,-11,0,0,13,11,0);oval(a,0,0,12,5);oval(b,0,-2,8,2.6);
      line(blue,3,0,-2,0,-10);dab(a,0,-9,2.1);
      break;
    case 'bird':case 'hawk':case 'crow':
      {
        const y=-13+Math.sin(.49*t)*5;
        poly(b,-12,-1,-17,y,-6,y+2,4,0);
        poly(a,-17,-3,-5,-2,7,-5,13,-4,18,0,9,1,1,5,-11,5);
        face(gold,12,-3,19,0,12,1);
        poly(b,-5,1,-14,5-y,-3,3-y,6,1);
        if(shape==='hawk')line(white,1.3,-10,2-y,-6,3,1,3);
        if(shape==='crow')face(blue,-16,-2,-7,4,-18,6);
        dab(blue,10,-2,1.3);
      }
      break;
    case 'kite':
      line(b,1.4,-5,5,-12,4,-12,9,-18,8);
      poly(a,-8,6,-5,-9,12,-9,6,6);
      face(b,-8,6,12,-9,6,6);line(white,1,-5,-9,6,6);break;
    case 'bee':
      oval(b,-1,1,11,6);oval(a,6,0,6);oval(a,-4,1,3,5.5);
      oval('#d1f6ff',-3,-7,6,3.8,.7+Math.sin(t)*.5);
      dab(blue,8,-1,1.3);break;
    case 'butterfly':
      for(const d of [-1,1]){
        const v=1.6*Math.sin(t*.6);
        oval(a,d*(8+v),-5,6.6,8,d*.5);
        oval(b,d*6,5,5.5,6,d*.2);
        dab(white,d*(10+v),-6,1.9);dab(a,d*6,6,2.1);
      }
      oval(blue,0,0,2,7);line(blue,1.2,-4,-10,0,-6,4,-10);break;
    case 'mantis':
      poly(a,-15,4,-8,-2,8,-4,3,2,-6,5);poly(b,3,-7,13,-6,7,0);
      line(blue,1.6,4,2,10,7,15,-1,10,2);line(blue,1,-3,4,-7,-5,-14,5);
      dab(white,10,-5,1.3);break;
    case 'heli':
      line(blue,2.2,-14,9,11,9,14,7);line(blue,2,-3,2,-7,9,7,9,7,2);
      poly(a,-18,0,-20,-7,-13,-5,0,-5,5,3,-13,1);oval(a,6,0,9,6);
      oval(b,9,-1,4.7,3.6,.2,.9);
      line(blue,2,1,-4,1,-9);
      {
        const r=6+9*Math.abs(Math.cos(t*.56));
        line(blue,2.4,-r,-9,r,-9);line(white,.7,-r,-9,r,-9);
      }
      break;
    case 'chute':
      line(blue,1.3,-13,-3,0,9,13,-3,0,-5,0,10);
      poly(a,-14,-2,-10,-10,-4,-13,3,-13,10,-10,14,-2,7,-5,1,-2,-7,-5);
      face(b,-6,-5,-3,-13,2,-13,6,-5,1,-3);oval(b,0,8,5,4);break;
    case 'whale':
      poly(a,-11,3,-16,3,-20,-6,-13,-2,-10,-6,-8,2);
      oval(a,2,0,12,8);oval(b,4,4,9,3.3,0,0);dab(blue,8,-1,1.7);
      line('#c4ecff',1.8,0,-8,-3,-12,-6,-12);break;
    case 'squid':
      for(const i of [-2,-1,0,1,2])line(b,2.5,i*3,1,i*3,7,i*4+Math.sin(t*.57+i)*2,12);
      poly(a,-10,-1,0,-14,10,-1,8,4,-8,4);
      for(const i of [-1,1]){oval(white,i*3,-1,3.1,3.6,0,.8);dab(blue,i*3+.4,0,1.5);}
      break;
    case 'boat':
      poly(a,-17,1,16,1,10,8,-10,8);poly(b,0,1,0,-12,11,1);poly(white,-12,1,-3,-7,-3,1);
      line(b,1.5,-11,5,11,5);break;
    case 'burger':
      oval(a,0,6,12,4.3);oval('#563026',0,2,13,4);
      face('#94ca5a',-13,-1,13,-1,10,3,4,1,-4,4);
      poly(a,-12,-1,-9,-8,-3,-10,4,-10,9,-7,12,-1);
      for(const x of [-6,-1,5])dab(white,x,-5,1);break;
    case 'hand':
      poly(a,-15,-6,-3,-7,0,-10,10,-10,14,-6,14,6,7,9,-15,6);
      poly(b,-7,-7,0,-7,-1,6,-8,6);
      for(let y=-6;y<=6;y+=4)line(blue,1.3,6,y,13,y);
      line(white,1.3,-12,-4,-9,-4);break;
    case 'robot':
      for(const x of [-1,0,1]){
        const h=10+Math.sin(t*.61+x)*2;
        line(blue,3.2,x*6,2,x*10,5,x*12,h);line(a,1.3,x*10,5,x*12,h);
      }
      oval(a,0,-2,11,8);oval(b,3,-3,4.8);dab(white,4,-4,1.9);
      break;
    case 'lantern':
      oval(blue,0,-7,4,5);poly(a,-8,-6,8,-6,8,7,11,11,-11,11,-8,7);
      poly(b,-6,-4,6,-4,6,6,-6,6);line(blue,1.3,-4,-4,-4,6);
      dab(white,1,2,2);break;
    default:return false;
    }
  }

  function paint(c,prop,vx,vy,tick,radius,opts){
    const type=prop[1],t=opts.reducedMotion?0:Math.max(0,tick||0);
    const speed=Math.hypot(vx,vy),flip=vx<0?-1:1;
    const r=Math.max(.82,Math.min(1.48,(radius||12)/15));
    c.scale(flip,1);
    c.lineJoin=c.lineCap='round';
    if(speed>0)c.rotate(Math.atan2(vy,Math.abs(vx)));
    if(t&&speed>3&&opts.quality!==2&&opts.spray!==false){
      // Never extend a trail through the hand on the first flight tick.
      const distance=Math.min(speed*Math.min(t,3),48);
      if(distance>12){
        c.save();c.globalAlpha*=opts.noFlash?.28:.47;
        c.strokeStyle=prop[2];c.lineWidth=2;
        c.beginPath();c.moveTo(-distance,2);c.lineTo(-8,0);c.stroke();
        c.fillStyle=prop[3];
        for(let i=0;i<3;i++){
          const phase=(t*.11+i/3)%1;
          c.beginPath();c.arc(-9-(distance-9)*phase,(i%2?7:-6)*(1-phase),1.8-phase,0,Math.PI*2);c.fill();
        }
        c.restore();
      }
    }
    c.scale(r,r);
    if(orbit.has(type))c.rotate(t*(type==='star'?.37:.16));
    else if(type==='top'||type==='disc')c.rotate(.21*Math.sin(t*.36));
    return miniature(c,prop,t)!==false;
  }
  function versus(c,q,owner,zoom,opts={},state){
    if(q?.dead||q?.age<1||q?.delay>0||q?.life<=0||!(zoom>0&&zoom<=6))return false;
    const item=versusItem(q,owner,state);
    if(!item||!Number.isFinite(q.age+q.vx+q.vy))return false;
    c.save();
    try{
      c.scale(zoom,zoom);
      return paint(c,item,q.vx,q.vy,q.age,q.def.size,opts);
    }finally{c.restore();}
  }

  // Phase de pose. Les repères et chronomètres restent à leur vraie place.
  // Une fois l'appui obtenu, le déplacement de l'acteur n'intervient plus.
  function deposit(c,p,owner,opts){
    if(opts.reducedMotion||opts.motion===false||p.age<1||p.age>8||p.triggered||p.armed||
       owner.attack?.name!==p.move||owner.slot!==p.owner||p.reflections||
       !Number.isFinite(owner.x+owner.y+p.age+p.x)||![-1,1].includes(owner.facing))return;
    if(p.kind==='wire'||p.kind==='flamePatch'){
      if(!(p.arming>0))return;
    }else if(!(p.fuse>0))return;
    const uid='core__'+owner.id,costume=owner.costume;
    const entry=root.CQC_COMBAT_SPRITES?.getPlayableEntry?.(uid,{uid,costume});
    const cmd=entry?.coreLaunch?.commands.find(v=>v.move===p.move&&v.kind===p.kind&&v.card==null);
    const frame=cmd&&entry.actions[cmd.action]?.frames?.[0];
    if(!frame?.muzzleLocal||!frame.muzzle||entry.coreLaunch.id!==costume)return;
    const height=root.CQC_PASS19_WORLD_SCALE?.displayHeightFor?.(uid,costume,'core',entry)||
      entry.coreDisplayHeight||entry.displayHeight;
    const unit=height/entry.sourceFrameHeights?.[frame.file];
    if(!Number.isFinite(unit)||unit<=0)return;
    const [x,y,w,h]=frame.rect,[px,py]=frame.pivot;
    const facing=owner.facing===entry.facing?1:-1;
    const dx=Math.round(owner.x)+facing*(frame.muzzle[0]-x-w*px)*unit-p.x;
    const reach=Math.abs(dx);
    if(!(reach<=235))return;
    const slide=p.kind==='coldField'||p.kind==='wire';
    const duration=Math.min(8,Math.max(3,Math.ceil(reach/18)));
    const t=(p.age-1)/duration;
    if(t>=1)return;
    const lift=Math.max(0,Math.round(owner.y)+(h*py+y-frame.muzzle[1])*unit-10);
    // The disk skims along the ground. A thrown toy follows a short arc.
    const z=slide?lift*Math.max(0,1-t*t*4):lift*(1-t*t)+Math.min(20,.14*reach)*4*t*(1-t);
    c.translate(dx*(1-t)*(1-t*.46),-z);
  }
  // Three deployable props for six outfits. The loader owns the texture.
  // Never replace an active field, a detonating case or an arming indicator.
  const devices=Object.freeze({
    core__fatman:['plantCharge','charge',0,42,46],
    core__viper:['gbWire','wire',1,34,36],
    core__python_mpo:['poColdField','coldField',2,43,47]
  });
  const page=Object.freeze({file:'assets/ages/appuis-01.webp',width:1536,height:1024,
    sha256:'97c62ef23a400186e799321e01217a1f97944512d3d26157a3623a8e4c34b718',
    cells:[[100,143,356,263],[626,190,285,220],[1076,225,366,151],
           [62,604,428,320],[590,608,356,323],[1036,676,446,210]]});
  let lookup;
  function devicePage(uid,id){
    return Object.hasOwn(devices,uid)&&(id==='oc-young'||id==='oc-elder')?page:undefined;
  }
  function prepare(uid,id,load){
    if(!devicePage(uid,id))return;
    lookup=load;
    return lookup(page);
  }
  function device(uid,id,move,kind){
    if(!devicePage(uid,id))return;
    const [order,tag,i,older,younger]=devices[uid];
    if(order!==move||kind!==tag)return;
    const young=id==='oc-young';
    return {page,kind,rect:page.cells[i+(young?3:0)],width:young?younger:older};
  }
  function lay(c,gear,image,opts={},tick=0){
    if(image?.naturalWidth!==page.width||image.naturalHeight!==page.height)return false;
    const {rect:[x,y,w,h],width,kind}=gear,k=width/w;
    c.save();
    try{
      c.lineCap=c.lineJoin='round';
      const inset=(h-2)*k;
      if(kind==='wire'){
        // A short loose end remains on the reel. The trip line itself
        // belongs to the Ghost Babel HUD, including both of its posts.
        const rest=opts.reducedMotion?0:Math.sin(.19*tick)*Math.max(0,8-tick);
        for(const [color,line] of [['#241524',3],['#e33920',1.45]]){
          c.strokeStyle=color;c.lineWidth=line;c.beginPath();c.moveTo(0,-inset+4);
          c.bezierCurveTo(width*.74,-inset-8,width*.53,-3+rest,width*.86,-3);
          c.stroke();
        }
      }
      c.drawImage(image,x,y,w,h,-width/2,-inset,width,h*k);
      if(kind==='coldField'){
        const t=opts.reducedMotion?0:tick*.18;
        c.strokeStyle='#c7f7ff';c.lineWidth=.85;
        c.beginPath();c.ellipse(0,-inset*.66,width*.32,inset*.21,0,t,t+1.7);c.stroke();
      }
    }finally{c.restore();}
    return true;
  }
  function place(c,p,owner,opts){
    if(!lookup||!p||!owner||p.dead||p.hit||p.exploding||p.hot||p.coldActive||p.delay>0||
      p.reflections||p.m?.acidCard!=null||!(p.age>=1)||!Number.isFinite(p.x+p.age)||
      p.owner!==owner.slot||(p.resourceOwner??p.owner)!==owner.slot)return false;
    const gear=device('core__'+owner.id,owner.costume,p.move,p.kind);
    if(!gear)return false;
    const record=lookup(page);
    if(record?.state!=='ready'||record.image?.naturalWidth!==page.width||
      record.image.naturalHeight!==page.height)return false;
    c.save();
    try{deposit(c,p,owner,opts);c.translate(p.x,0);return lay(c,gear,record.image,opts,p.age);}
    finally{c.restore();}
  }

  // Sole of each deposited object in the miniature's local coordinates.
  // Leave the physical centre and all the original arming labels intact.
  const feet={marker:9.3,frost:9.3,parcel:11.7,lantern:11.7,owl:10,top:13.7};
  const sole=item=>feet[item?.[1]]??14;
  function core(c,p,owner,opts={}){
    if(owner?.costume!=='oc-child')return place(c,p,owner,opts);
    const item=arcadeItem(p,owner);
    if(!item||!Number.isFinite(p.x+p.y+p.vx+p.vy)||p.coldActive||p.hot)return false;
    const shot=root.CQC_PROJECTILE_FLIGHT?.coreShot?.(p,owner)||p;
    const anchored=['wire','zgMine','ohPlastic','charge','coldField','flamePatch'].includes(p.kind);
    c.save();
    try{
      // Keep every arming indicator, timer and affected zone in the HUD.
      if(anchored)deposit(c,p,owner,opts);
      c.translate(p.x,anchored?-sole(item)*14/15:-p.y);
      if(p.kind==='puppet'){c.scale(2.4,2.4);}
      if(p.kind==='ohBuckshot'||p.kind==='fissure'||p.kind==='nitrogen'||p.kind==='hornet'){
        c.save();c.globalAlpha*=.48;c.strokeStyle=item[2];c.lineWidth=1.8;
        c.beginPath();c.arc(0,0,p.size||18,0,Math.PI*2);c.stroke();c.restore();
      }
      return paint(c,item,anchored?0:shot.vx,anchored?0:-shot.vy,anchored&&item[1]!=='top'?0:p.age,
        anchored?14:p.size,opts);
    }finally{c.restore();}
  }
  // Galerie uniquement. Les coordonnées sont déjà relatives à la main.
  function preview(c,item,tick,angle,zoom,opts={}){
    if(!item||!Number.isFinite(tick+angle)||!(zoom>0&&zoom<=8))return false;
    c.save();
    try{
      c.scale(zoom,zoom);
      return paint(c,item,6*Math.cos(angle),6*Math.sin(angle),tick,15,opts);
    }finally{c.restore();}
  }
  root.CQC_AGE_PROPS=Object.freeze({versusItem,arcadeItem,versus,core,preview,sole,devicePage,device,prepare,lay});
})(globalThis);
