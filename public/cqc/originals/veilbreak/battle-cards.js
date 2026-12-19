/* VEILBREAK · 1280 × 720, after the foreground and outside the camera.
 * The strip below the fighting plane is clear even in a giant encounter.
 * Timing comes entirely from the client. No timers, audio or DOM work here. */
(function(root){
  'use strict';
  const cream='#fff4d8',gold='#ffd083',ink='#0a171d';
  const teams=['#abe3c6','#ffab94'];
  const clamp=v=>Math.min(1,Math.max(0,v));
  const ease=t=>t*t*(3-2*t);
  const known=new Set(['intro','win','draw','outro','taunt']);

  // Avoid changing a caller's current path. Every edge follows the same rake.
  function slab(x,y,w,h,lean){
    const p=new Path2D();
    p.moveTo(x+lean,y);p.lineTo(x+w,y);p.lineTo(x+w-lean,y+h);
    p.lineTo(x,y+h);p.closePath();
    return p;
  }
  function fill(c,path,color){
    c.fillStyle=color;c.fill(path);
  }
  function bar(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function type(c,s,size,spacing,x,width,color){
    c.font='italic 900 '+size+'px Arial, "DejaVu Sans", sans-serif';
    if('letterSpacing' in c)c.letterSpacing=spacing+'px';
    const metrics=c.measureText(s);
    const top=metrics.actualBoundingBoxAscent||.73*size;
    const bottom=metrics.actualBoundingBoxDescent||0;
    c.fillStyle=color;
    c.fillText(s,x,(top-bottom)*.5,width);
  }

  // A pair of broken chevrons, folded around a central glint.
  function crest(c,x,accent){
    c.save();c.translate(x,0);
    for(const direction of [1,-1]){
      c.save();c.scale(direction,1);
      const half=new Path2D();
      half.moveTo(2,19);half.lineTo(24,-14);half.lineTo(13,-14);
      half.lineTo(2,3);half.closePath();fill(c,half,accent);
      c.restore();
    }
    c.rotate(Math.PI/4);bar(c,-4,-4,8,8,cream);
    c.restore();
  }

  function cue(ctx,x,engage,drawn,round){
    if(engage){
      for(const d of [-18,1]){
        const arrow=new Path2D();
        arrow.moveTo(x+d-4,-16);arrow.lineTo(x+d+6,-16);
        arrow.lineTo(x+d+20,0);arrow.lineTo(x+d+6,16);arrow.lineTo(x+d-4,16);
        arrow.lineTo(x+d+10,0);arrow.closePath();fill(ctx,arrow,ink);
      }
    }else if(drawn){
      bar(ctx,x-19,-12,38,8,ink);bar(ctx,x-19,4,38,8,ink);
    }else type(ctx,String(round).padStart(2,'0'),46,0,x,77,ink);
  }

  function draw(ctx,event){
    if(!event||!known.has(event.kind))return false;
    const {kind,reduced,final}=event;
    const round=Number.isSafeInteger(event.round)&&event.round>0?event.round:1;
    const t=Number.isFinite(event.progress)?clamp(event.progress):.5;
    const intro=kind==='intro',drawn=kind==='draw',taunt=kind==='taunt';
    const engage=intro&&t>=(round===1 ? .55 : .50);
    const side=intro||drawn?-1:event.winner===0||event.winner===1?event.winner:-1;
    const right=side===1,dir=right?-1:1;
    const accent=teams[side]||gold;
    const name=intro||drawn||typeof event.name!=='string'?'':event.name.trim().replace(/\s+/g,' ').toUpperCase();
    const label=intro?(engage?'ENGAGEZ':'MANCHE'):drawn?'ÉGALITÉ':
      taunt?'PROVOCATION':final||kind==='outro'?'VICTOIRE':'MANCHE GAGNÉE';
    // Keep the reduced version still between the two HUD prompts.
    const alpha=reduced?1:ease(clamp(t/.09))*ease(clamp((1-t)/.10));
    if(alpha<=0)return true;
    const enter=reduced?1:1-Math.pow(1-clamp(t/.17),3);
    const lit=engage||(final&&!taunt&&!drawn&&!intro);
    const titleWidth=taunt?212:intro||drawn?310:label==='VICTOIRE'?247:356;
    const nameWidth=name?Math.min(taunt?298:488,Math.max(taunt?115:156,name.length*(taunt?18:26)+32)):0;
    const badge=taunt?0:88;
    const cueWidth=(intro||drawn)?99:0;
    const width=badge+titleWidth+nameWidth+cueWidth+(taunt?58:64);
    const h=taunt?46:72,k=taunt?10:17;
    const l=-width/2,r=-l,top=-h/2;
    ctx.save();
    try{
      ctx.translate(640,taunt?615:621);
      ctx.globalAlpha*=alpha;
      ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.direction='ltr';
      // Paired fine rails unfold from the casing. Stay well below y=568.
      if(!taunt){
        const length=Math.min(157,603-r)*enter;
        for(const d of [1,-1]){
          ctx.save();ctx.scale(d,1);
          const edge=r+13;
          const rail=ctx.createLinearGradient(edge,0,edge+Math.max(1,length),0);
          rail.addColorStop(0,accent);rail.addColorStop(1,accent+'00');
          bar(ctx,edge,-1,length,2,rail);
          for(let i=0;i<3;i++){
            const x=edge+6+i*11+(1-enter)*12;
            const height=26-i*6;
            fill(ctx,slab(x,-height/2,11,height,6),accent+['ee','a5','58'][i]);
          }
          ctx.restore();
        }
      }
      const plate=slab(l,top,width,h,k);
      fill(ctx,slab(l,top+4,width,h,k),'#0308099c');
      ctx.clip(plate);
      const field=ctx.createLinearGradient(0,top,0,-top);
      field.addColorStop(0,lit?'#3b3426f5':'#253a40f5');
      field.addColorStop(.53,'#0c191ef7');field.addColorStop(1,'#081217f7');
      bar(ctx,l,top,width,h,field);
      bar(ctx,l,top,width,1,cream+'7a');
      bar(ctx,l,-top-2,width,2,accent+'a0');
      if(!reduced&&!taunt){
        const x=dir*(t-.5)*(width+280);
        const sheen=ctx.createLinearGradient(x-105,0,x+105,40);
        sheen.addColorStop(0,cream+'00');sheen.addColorStop(.45,cream+'19');
        sheen.addColorStop(.55,cream+'22');sheen.addColorStop(1,cream+'00');
        bar(ctx,l,top,width,h,sheen);
      }
      if(taunt){
        const x=right?r-20:l+4;
        fill(ctx,slab(x,top,16,h,k),accent);
        type(ctx,label,24,1,dir*(nameWidth*.5),titleWidth-6,name?cream:accent);
        if(name)type(ctx,name,25,0,-dir*(titleWidth*.5),nameWidth-12,accent);
      }else{
        const chip=side<0?'':('J'+(side+1));
        const start=l+badge;
        if(chip){
          const x=right?r-badge:l;
          fill(ctx,slab(x-10,top,badge+20,h,k),accent);
          type(ctx,chip,38,0,x+badge*.5,62,ink);
        }else crest(ctx,l+badge*.6,accent);
        if(cueWidth){
          const x=r-cueWidth;
          fill(ctx,slab(x-9,top,cueWidth+18,h,k),accent);
          cue(ctx,x+cueWidth*.5-5,engage,drawn,round);
        }
        // Keep the text upright for either side. The winner's mark, name
        // and accent move to their corner without mirroring the glyphs.
        if(name){
          const center=start+22+nameWidth*.5;
          type(ctx,name,38,1,dir*center,nameWidth-14,accent);
          fill(ctx,slab(dir*(start+nameWidth+32)-5,-18,10,36,8),cream+'70');
        }
        const titleX=dir*(start+nameWidth+32+titleWidth*.5);
        const titleSize=intro||drawn?47:name?36:39;
        type(ctx,label,titleSize,intro||drawn?2:1,titleX,titleWidth-4,lit?gold:cream);
      }
    }finally{ctx.restore()}
    return true;
  }
  root.VeilbreakCards=Object.freeze({draw});
})(globalThis);
