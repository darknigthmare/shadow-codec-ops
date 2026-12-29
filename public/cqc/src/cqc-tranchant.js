/* Capture local cutting edges through the matrix of the part that was
 * actually drawn. A new motion token belongs to that draw only. The Codex
 * can revisit any exposure without consulting an earlier frame. */
(function(root){
  'use strict';
  const traces=new WeakMap();
  const finite=Number.isFinite;
  // Khamsin uses a left and a right head in the local axes of their pins.
  // The right camera already turns its source 180°. Blade Wolf uses the
  // separate coordinates of the two chain housings, relative to their pivot.
  const teeth={
    axe:{
      1:[[-50.64,-44.27],[-109.37,-30.27],[-157.7,-11.29],[-175.32,20.78]],
      '-1':[[-73.48,49.14],[-109.4,49.64],[-162.28,46.64],[-175.25,31.68]]
    },
    saw:{
      1:[[86,3],[126,-16],[158,-23],[175,-29],[180,-42]],
      '-1':[[-108,19],[-146,32],[-173,40],[-186,31],[-191,23]]
    }
  };
  function measure(ctx,group,side,matrix,progress){
    const chain=teeth[group]?.[side];
    if(!chain||!matrix||!finite(progress)||progress<0||progress>1||!ctx?.getTransform)return;
    const c=ctx.getTransform(),[a,b,d,e,x,y]=matrix;
    const toCanvas=([u,v])=>{
      const h=x+a*u+d*v,k=y+b*u+e*v;
      return [c.a*h+c.c*k+c.e,c.b*h+c.d*k+c.f];
    };
    const path=chain.map(toCanvas),pin=toCanvas([0,0]);
    if(![pin,...path].every(p=>p.every(finite)))return;
    const tip=path.at(-1),arm=Math.hypot(tip[0]-pin[0],tip[1]-pin[1]);
    if(!(arm>1&&arm<6000))return;
    return {path,pin,arm,progress,group,side};
  }
  function keep(token,edge){
    if(edge&&token&&typeof token==='object')traces.set(token,edge);
  }
  function axe(ctx,pose,machine,parts,contact){
    if(!contact?.active||!finite(contact.progress)||!machine||!parts||pose.defeated||pose.hit)return;
    const head=parts.pose(machine,pose).get('chainsaw_axe_head');
    if(!head?.visible||head.opacity<=0)return;
    const side=machine.id.endsWith('left')?-1:1;
    return measure(ctx,'axe',side,head.matrix,contact.progress);
  }
  function captureAxe(ctx,pose,machine,parts){
    const token=pose?.nativeSpriteMotion;
    if(!token||pose?.versusMove?.kind!=='melee')return;
    keep(token,axe(ctx,pose,machine,parts,pose.pass28KhamsinGrip?.contact));
  }
  function saw(ctx,pose,side,matrix){
    const m=pose?.versusMove;
    if(!pose?.nativeSpriteMotion||m?.kind!=='melee'||m.tag!=='blade'||pose.attackPhase!=='active'||
       pose.hit||pose.ko||pose.getup||pose.jump)return;
    keep(pose.nativeSpriteMotion,measure(ctx,'saw',side,matrix,pose.phaseProgress));
  }
  const sheets=new Map();
  // Sound belongs to the first active drawing, even when the next
  // exposure switches hands. Read it without painting or loading an atlas.
  const surfaces=new Map();
  const surfaceKey=(uid,costume,slot,side)=>uid+':'+costume+':'+slot+':'+side;
  function movementMaterial(f,slot,tag,face,detail=false){
    if(!f||!slot||(face!==1&&face!==-1))return;
    const owner=f.uid||(f.id&&'core__'+f.id);
    const part=surfaces.get(surfaceKey(owner,f.costume||'original',slot,face));
    // Core has slot names and blade flags, but no Versus move tag.
    if(!part||(tag!=null&&part.tag!==tag))return;
    return detail?part:part.group;
  }
  function register(entries,costume='original',mirrored=false){
    for(const [owner,sha,...cells] of entries){
      const album=new Map();
      for(const row of cells){
        const [x,y,w,h,side,group,moves,carriers,...ink]=row;
        for(const [slot,tag] of moves){
          const key=surfaceKey(owner,costume,slot,side);
          const part=Object.freeze({tag,group,twin:ink.length>6});
          if(!surfaces.has(key))surfaces.set(key,part);
          if(mirrored){
            const reverse=surfaceKey(owner,costume,slot,-side);
            if(!surfaces.has(reverse))surfaces.set(reverse,part);
          }
        }
        album.set([x,y,w,h].join(','),{owner,w,h,side,group,moves,carriers,ink});
      }
      sheets.set(sha,album);
    }
  }
  // Some sheets already contain an opaque sweep. Follow the actual
  // stroke through all its mounting planes instead of drawing a second
  // sector across the face. The material of the hit does not change.
  function painted(rows){
    for(const [sha,rect,tint,carriers,...ink] of rows){
      const cell=sheets.get(sha)?.get(rect.join(','));
      if(!cell||typeof tint!=='string'||carriers.length!==17||ink.length!==34)continue;
      cell.tint=tint;cell.carriers=carriers;cell.ink=ink;
    }
  }
  // The source is clipped in several coordinate systems. E.g. a held
  // second blade passes below the hip joint, and the claws of the Raptor
  // cross the first mount. Measure each point in its own drawing pass.
  function reader(frame,pose,uid){
    const token=pose?.nativeSpriteMotion,move=pose?.versusMove;
    if(!token||typeof token!=='object'||pose.attackPhase!=='active'||move?.kind!=='melee'||
       pose.hit||pose.ko||pose.getup||!finite(pose.phaseProgress)||
       pose.phaseProgress<0||pose.phaseProgress>1)return;
    const cell=sheets.get(frame?.sha256)?.get(frame.rect.join(','));
    if(!cell||cell.owner!==uid||!cell.moves.some(([name,tag])=>name===pose.moveSlot&&tag===move.tag))
      return root.CQC_FRAPPE?.reader(frame,pose,uid);
    const {w,h,carriers,ink,side,group}=cell,points=[];
    const progress=pose.phaseProgress,slot=pose.moveSlot;
    let count=0;
    return function sample(c,part,left,top,width,height){
      if(part!=='*'&&!carriers.includes(part)||!c.getTransform||count>=carriers.length)return;
      const m=c.getTransform();
      for(let j=0;j<carriers.length;j++){
        if(points[j]||part!=='*'&&carriers[j]!==part)continue;
        const u=left+width*ink[2*j]/w,v=top+height*ink[2*j+1]/h;
        const x=m.a*u+m.c*v+m.e,y=m.b*u+m.d*v+m.f;
        if(!finite(x+y))return;
        points[j]=[x,y];count++;
      }
      if(count!==carriers.length)return;
      const all=[],stride=cell.tint?points.length:3;
      for(let j=0;j<points.length;j+=stride){
        const path=points.slice(j,j+stride),pin=path[0],tip=path.at(-1);
        const arm=Math.hypot(tip[0]-pin[0],tip[1]-pin[1]);
        if(!(arm>.1&&arm<6000))return;
        const facing=m.a*m.d-m.b*m.c<0?-side:side;
        all.push({group,path,pin,arm,progress,side:facing,slot,tint:cell.tint});
      }
      traces.set(token,all);
    };
  }
  const material={
    hf:['#72dbff',.46],red:['#ff554c',.48],steel:['#b8e3f0',.29],
    claw:['#ffc070',.22],knife:['#e4f2e3',.19],stock:['#cfd5c9',.12],
    fist:['#e3d3b3',0],kick:['#cfddf6',0],axe:['#ffaf62',.46],saw:['#71d2ff',.25]
  };
  // Fade a narrow sector from the live profile toward the wake. Each
  // edge starts at the grip. Two crossed weapons never share a fan.
  function paint(c,edge,opts={},other=false){
    if(!edge||!c?.setTransform)return false;
    const {path,pin,arm,side,group,slot}=edge;
    const quiet=!!opts.reducedMotion||!!opts.noFlash||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false;
    const t=quiet ? .42:edge.progress,chain=group==='axe'||group==='saw';
    const pulse=.44+.56*Math.sin(Math.PI*t);
    const strength=quiet ? .29:pulse;
    const length=Math.min(5.5,Math.max(1.05,arm*.024));
    const [hue,range]=material[group];
    const force=slot==='light' ? .71:slot==='super'?1.21:1;
    const sign=slot==='specialDown'||other?-side:side;
    const tip=path.at(-1),opacity=c.globalAlpha;
    function trace(points,ink,alpha,width){
      c.strokeStyle=ink;c.lineWidth=width;c.globalAlpha=opacity*alpha;
      c.beginPath();c.moveTo(...points[0]);
      for(let j=1;j<points.length;j++)c.lineTo(...points[j]);
      c.stroke();
    }
    function trailing([x,y],offset){
      const theta=-sign*offset,cs=Math.cos(theta),sn=Math.sin(theta);
      x-=pin[0];y-=pin[1];
      return [pin[0]+x*cs-y*sn,pin[1]+x*sn+y*cs];
    }
    c.save();
    try{
      c.setTransform(1,0,0,1,0,0);
      c.lineCap='round';c.lineJoin='round';
      if(edge.tint){
        // A single, continuous reflection runs inside the existing ink.
        // Limiting it to the inner samples preserves the painted endpoints.
        const u=(.09+.81*t)*(path.length-1);
        const point=n=>{
          const i=Math.floor(n),f=n-i;
          const a=path[i],b=path[i+1];
          return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
        };
        const glint=[point(u-1.22),point(u-.7),point(u),point(u+.56)];
        if(!quiet)trace(glint,edge.tint,.46*strength,length*2.35);
        trace(glint.slice(1),'#fcffff',.98*strength,Math.min(length*1.03,4));
        return true;
      }
      // Some techniques bearing a blade tag show a fist, a foot or
      // the stock of a rifle. Air streaks follow the outside of that
      // silhouette. No false blade, bullet or impact spark.
      if(group==='kick'||group==='fist'||group==='stock'){
        const dx=(tip[0]-pin[0])/arm,dy=(tip[1]-pin[1])/arm;
        const gap=Math.min(arm*.30,22),reach=Math.min(98,arm*force);
        for(const lane of [-1,1]){
          const k=lane*side;
          const u=tip[0]-dy*gap*k,v=tip[1]+dx*gap*k;
          const point=(d,n)=>[u-dx*reach*d-dy*k*gap*n,v-dy*reach*d+dx*k*gap*n];
          const n=(t+(lane===1 ? .4:0))%1;
          trace([point(.9-n*.3,.26),point(.44-n*.22,.08),point(.13-n*.12,0)],hue,.56*strength,length*.89);
          if(!quiet)trace([point(.92-n*.3,.57),point(.53-n*.32,.4)],hue,.31*strength,length*.6);
        }
        return true;
      }
      if(!quiet){
        const steps=group==='knife'?5:10;
        let span=range*force*(.4+.6*pulse);
        // Keep the tip on the moving drawing. If it is already close to
        // the frame, shorten only the wake. A rising cut must not lose
        // its fan beyond the top or side of the inspection window.
        if(c.canvas&&arm*span+18>Math.min(tip[0],tip[1],c.canvas.width-tip[0],c.canvas.height-tip[1])){
          const margin=Math.max(9,1.6*length);
          for(let j=1;j<=steps;j++){
            const [x,y]=trailing(tip,span*j/steps);
            if(Math.min(x,y,c.canvas.width-x,c.canvas.height-y)<margin){
              span*=(j-1)/steps;
              break;
            }
          }
        }
        for(let i=span?steps:0;i>0;i--){
          const from=span*(i-1)/steps,to=span*i/steps;
          const tail=path.map(p=>trailing(p,to));
          c.fillStyle=hue;c.globalAlpha=opacity*.16*pulse*(1-i/(steps+1));
          c.beginPath();c.moveTo(...tail[0]);
          for(const p of tail.slice(1))c.lineTo(...p);
          for(let j=path.length-1;j>=0;j--)c.lineTo(...trailing(path[j],from));
          c.closePath();c.fill();
        }
        const arc=Array.from({length:11},(_,i)=>trailing(tip,i*span*.1));
        if(span)trace(arc,hue,.45*pulse,length*.76);
        if(span)trace(arc.slice(0,5),'#fff4d8',.8*pulse,length*.5);
        if(span&&(group==='hf'||group==='red')){
          const coil=Array.from({length:9},(_,i)=>{
            const k=.74+.016*Math.sin(i*3.1+11*t),alpha=i*span*.108;
            return trailing([pin[0]+k*(tip[0]-pin[0]),pin[1]+k*(tip[1]-pin[1])],alpha);
          });
          trace(coil,hue,.32*pulse,length*.74);
        }
      }
      trace(path,hue,.34*strength,length*2.9);
      trace(path,hue,.87*strength,length);
      const rail=u=>{
        const position=u*(path.length-1),index=Math.min(path.length-2,Math.floor(position));
        const l=path[index],r=path[index+1],f=position-index;
        return [l[0]+(r[0]-l[0])*f,l[1]+(r[1]-l[1])*f];
      };
      // A single reflection on smooth steel. Repeated links only on
      // moving chains. Impact sparks belong to the collision system.
      const glints=chain?5:1;
      for(let j=0;j<glints;j++){
        const u=(j/glints+(chain ? .68:.87)*t)%1;
        trace([rail(u),rail(Math.min(u+(chain ? .066:.15),1))],'#fcfff5',strength,length*.62);
      }
    }finally{c.restore();}
    return true;
  }
  function draw(ctx,token,options){
    const entries=traces.get(token);
    if(!entries)return !!root.CQC_FRAPPE?.draw(ctx,token,options);
    if(!Array.isArray(entries))return paint(ctx,entries,options);
    for(let i=entries.length-1;i>=0;i--)if(!paint(ctx,entries[i],options,i>0))return false;
    return true;
  }
  function core(ctx,pose,machine,parts,options){
    return paint(ctx,axe(ctx,pose,machine,parts,pose.pass28KhamsinGrip?.contact),options);
  }
  root.CQC_TRANCHANT=Object.freeze({register,material:movementMaterial,painted,reader,captureAxe,saw,draw,core});
})(globalThis);
