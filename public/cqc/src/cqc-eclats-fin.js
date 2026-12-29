/* Visual accents for the existing four-beat victory scenes. The native
 * finishers paint their own effects. No action, hit, shot or sound starts here. */
(function(root){
  'use strict';
  const {min,max,sin,cos,PI}=Math;
  const clamp=(v,l,h)=>min(h,max(l,v));
  const white='#fffbe7',edge='#0c192a';
  function ease(t){return t*t*(3-2*t);}
  function ribbon(c,x,y,u,v,a,b,w,ink){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);
    c.quadraticCurveTo(u+w*(b-y),v-w*(a-x),x,y);c.fillStyle=ink;c.fill();
  }
  function line(c,x,y,u,v,w,ink){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
  }
  function ring(c,x,y,w,h,from,to,ink,l){
    c.beginPath();c.ellipse(x,y,w,h,0,from,to);c.strokeStyle=ink;c.lineWidth=l;c.stroke();
  }
  function marker(c,r,ink,tip){
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      ring(c,0,0,r,r,a+.22,a+1.11,edge,4);
      ring(c,0,0,r,r,a+.22,a+1.11,ink,2);
      line(c,cos(a)*(r-5),sin(a)*(r-5),cos(a)*(r+5),sin(a)*(r+5),2,tip);
    }
  }
  // An open reticle on the near side of the silhouette. No long line
  // goes through the head or pretends to be attached to a muzzle.
  function sight(c,t,ink,tip,scan){
    const r=20+17*(1-t)*(1-t);
    marker(c,r,ink,tip);
    if(scan){
      const y=r*(1.55*t-.775),x=Math.sqrt(r*r-y*y);
      line(c,-x,y,x,y,1.6,ink);
    }
  }
  function clampGrip(c,t,ink,tip,opening=false){
    const u=opening?t:1-t,r=14+28*u*u;
    for(const s of [-1,1]){
      const x=s*r,y=-s*13;
      ribbon(c,x-14,y-19,x+s*18,y,x,y+34,s*.25,edge);
      ribbon(c,x-14,y-19,x+s*18,y,x,y+34,s*.17,ink);
      ribbon(c,x,y+34,x-s*7,y+24,x-s*12,y+16,s*.13,tip);
    }
  }
  // Ground accents open on each side of the feet, never below them.
  function landing(c,t,ink,tip,heavy,detail){
    const r=(heavy?153:98)*(.25+.75*(1-(1-t)**3));
    for(const s of [-1,1]){
      const x=s*r;
      ribbon(c,x*.13,-3,x*.55,-9,x,-2,-.057*s,ink);
      ribbon(c,x*.29,-3,x*.61,-5,x,-2,-.027*s,tip);
      if(heavy&&detail){
        const y=-56*t*(1-t)-3;
        ribbon(c,x*.32,-3,x*.43,y*1.65,x*.78,y,-.089*s,ink);
      }
    }
  }
  function pressure(c,t,ink,tip,amount=1){
    const r=18+46*t;
    for(let i=0;i<amount;i++){
      const x=r-i*14;
      ribbon(c,x,-38+i*6,x+35,0,x,38-i*6,.156,ink);
      ribbon(c,x,-38+i*6,x+36,0,x,38-i*6,.053,tip);
    }
  }
  // An oblique rise and a split edge follow the local contact. Fire and
  // ice use the same footing with different fracture and lift patterns.
  function vent(c,t,ink,tip,count,ice){
    for(let i=0;i<count;i++){
      const s=i%2?1:-1,k=(i+1)>>1;
      const x=s*k*(11+12*t),y=-(59+36*(1-(1-t)**2)-k*16);
      if(ice){
        c.beginPath();c.moveTo(x*.39,-5);c.lineTo(x-6,y*.43);
        c.lineTo(x*1.37,y);c.lineTo(x+7,y*.37);c.closePath();c.fillStyle=ink;c.fill();
        line(c,x*.39,-5,x*1.37,y,1.7,tip);
      }else{
        const bend=9*sin(2.4*t+i*.83);
        ribbon(c,x*.51,-4,x-23,y*.49,x+bend,y,-.35,ink);
        ribbon(c,x*.49,-3,x-16,y*.37,x+bend,y*.69,-.19,tip);
      }
    }
  }
  function arc(c,t,ink,tip){
    for(let i=0;i<2;i++){
      const sign=i?1:-1,a=13+29*t;
      c.beginPath();c.moveTo(-a*1.7,-8*sign);
      c.lineTo(-a*.65,(-23+7*t)*sign);c.lineTo(-a*.9,2*sign);
      c.lineTo(1,-5*sign);c.lineTo(-4,12*sign);c.lineTo(a*.4,4*sign);
      c.lineTo(a*.19,27*sign);c.lineTo(a*1.1,(18+17*t)*sign);
      c.strokeStyle=ink;c.lineWidth=4;c.stroke();
      c.strokeStyle=tip;c.lineWidth=1.6;c.stroke();
    }
  }
  function cards(c,t,ink,tip,count,release){
    const r=28+38*(release?t:1-t);
    for(let i=0;i<count;i++){
      const a=i*2*PI/count+t*1.6;
      c.save();c.translate(r*cos(a),r*.63*sin(a));c.rotate(a-.49);
      c.fillStyle=edge;c.fillRect(-8,-11,16,22);
      c.lineWidth=2;c.strokeStyle=ink;c.strokeRect(-8,-11,16,22);
      line(c,-4,-1,4,0,1.8,tip);line(c,-4,4,2,4,1.4,ink);c.restore();
    }
  }
  function seal(c,t,ink,tip){
    const r=31-16*ease(t),y=r*.68;
    c.fillStyle=edge;c.fillRect(-8,-11,16,22);
    c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(-8,-11,16,22);
    for(const s of [-1,1]){
      const x=r*s;
      line(c,x,-y,x,y,3,ink);
      line(c,x,-y,x-7*s,-y,2,tip);
      line(c,x,y,x-7*s,y,2,tip);
    }
    line(c,-4,-1,4,0,1.8,tip);line(c,-4,4,2,4,1.4,ink);
  }
  function sweep(c,t,ink,tip,detail){
    // Travel along the floor first. The next beat rises on that patch.
    const x=-47+121*ease(t);
    const tail=x-70;
    ribbon(c,tail,-4,x-26,-25,x,-7,.16,ink);
    ribbon(c,tail-13,-6,x-23,-13,x,-7,.052,tip);
    if(detail){
      ribbon(c,x-25,-8,x-22,-34,x+17,-37,-.32,ink);
      ribbon(c,x-35,-9,x-39,-19,x-14,-41,-.29,tip);
    }
  }
  function residue(c,t,ink,tip,smoke,detail){
    for(const side of [-1,1]){
      const x=side*(21+33*t),y=-(5+t*29);
      if(smoke){
        ribbon(c,x*.21,-5,x*1.1,y*.44,x*.7,y,side*.18,ink);
        ribbon(c,x*.7,y,x*.55,y*1.65,x*1.25,y*1.27,side*.15,tip);
      }else{
        ribbon(c,x*.57,y+4,x*.5,y,x*.57+4*side,y-11,side*.31,ink);
        if(detail)ribbon(c,x*.91,y*.81,x*.97,y*.9,x,y-5,side*.17,tip);
      }
    }
  }
  function rush(c,t,ink,tip,back){
    const s=back?1:-1,r=s*(19+84*(1-(1-t)**2));
    ribbon(c,8*s,-2,r*.46,-21,r,-10,.13*s,ink);
    ribbon(c,9*s,-3,r*.48,-17,r*.89,-10,.05*s,tip);
    ribbon(c,-9*s,-3,-r*.19,-9,-r*.35,-5,-.076*s,ink);
  }
  function loop(c,t,ink,tip,large){
    const r=large?71:46;
    for(const s of [-1,1]){
      const a=.3+t*2.7+(s>0?0:PI);
      ring(c,0,0,r,r*.49,a,a+1.94,ink,3.8);
      ring(c,0,0,r-7,r*.49-5,a-.6,a+.8,tip,1.8);
    }
  }
  function cross(c,t,ink,tip){
    const r=11+4*t;
    line(c,-r,0,r,0,5,ink);line(c,0,-r,0,r,5,ink);
    marker(c,37-12*t,ink,tip);
  }
  function contact(c,t,ink,tip,kind,part,view){
    if(!root.CQC_IMPACTS?.draw){pressure(c,t,ink,tip);return;}
    root.CQC_IMPACTS.draw(c,{kind,part,colour:ink},t,view);
  }
  function body(f,side,multiplier){
    const bounds=root.CQC_PASS19_WORLD_SCALE?.worldBounds?.(f,undefined,side);
    const height=Number.isFinite(bounds?.height)&&bounds.height>0?bounds.height:
      root.CQC_COMBAT_SPRITES?.getEntry?.(f.uid,f)?.displayHeight||200;
    const width=Number.isFinite(bounds?.width)&&bounds.width>0?bounds.width:height*.45;
    return {h:height*multiplier,w:width*multiplier,upright:f.visual?.kind==='human'};
  }

  // Capture and extraction close on a prone opponent. The KO strips keep
  // the scale of their own file. Read only a timed cell from that costume.
  function restingHeight(f,side,pose,height){
    if(!pose?.ko||!Number.isFinite(pose.actionTime))return height;
    const sprites=root.CQC_COMBAT_SPRITES;
    const entry=sprites?.getPlayableEntry?.(f.uid,f);
    if(!entry||!sprites.selectFrame)return height;
    const opposite=side!==entry.facing&&entry.oppositeActions;
    const track=opposite?{...entry,actions:opposite}:entry;
    if(!track.actions?.ko)return height;
    const {frame,action}=sprites.selectFrame(track,pose);
    const ref=entry.sourceFrameHeights?.[frame?.file]||entry.baseFrameHeight;
    if(action!=='ko'||!frame?.rect||!frame.pivot||!(ref>0))return height;
    const fraction=frame.rect[3]*frame.pivot[1]/ref;
    return fraction>0&&fraction<1?fraction*height:height;
  }
  function floating(f){
    const drive=root.CQC_APPUIS?.get?.(f.uid+':'+(f.costume??'original'))?.rig?.[6]?.propulse;
    if(drive?.eye||drive?.wings||drive?.rotor)return true;
    if(f.visual?.species==='bird'||f.visual?.outfit==='hologram')return true;
    if(f.costume&&f.costume!=='original')return false;
    return f.uid==='pass19__slider_mgr'||f.uid==='pass19__hammerhead_mgr'||f.uid==='core__cunningham';
  }

  // The host paints at 1.23 and 1.17 on the same stage transform. Project
  // onto the two bodies from their feet. A lifted target carries the orbit
  // with it. Very small and very tall rigs still leave the title legible.
  function draw(c,scene){
    const {fin,phase,t,ax,vx,vy,dir,winner,loser,zoom,col:ink,reducedMotion,noFlash,spray}=scene;
    if(!fin?.phases?.length||!winner||!loser||!c||!(zoom>0)||Math.abs(dir)!==1||
       ![t,ax,vx,vy,zoom].every(Number.isFinite))return false;
    const n=fin.phases.length,index=clamp(Math.floor(t*n),0,n-1);
    if(phase!==fin.phases[index]||phase==='pose'||phase==='fade')return false;
    const family=fin.family,repair=fin.phases.includes('repair');
    const a=body(winner,dir,1.23),d=body(loser,-dir,1.17);
    const u=reducedMotion?.36:clamp(t*n-index,0,1);
    const tip=noFlash||reducedMotion?ink:white;
    const detail=!reducedMotion&&spray!==false;
    const unit=clamp(min(a.h,d.h)*zoom/246,.56,1.34)/zoom;
    const gap=(vx-ax)*dir/unit,base=(vy-568)/unit;
    const rest=phase==='extract'||phase==='secure';
    const standing=rest?restingHeight(loser,-dir,scene.targetPose,d.h):d.h;
    const chest=max(-388/zoom,vy-568-standing*(rest?.5:d.upright?.605:.5))/unit;
    const wrist=-min(382/zoom,a.h*(a.upright?.59:.5))/unit;
    const x=rest?gap:gap-min(d.w*.09/unit,gap*.16),hand=min(a.w*.28/unit,gap*.35);
    const floor=base-3;
    c.save();
    try{
      c.beginPath();c.rect(640-620/zoom,568-436/zoom,1240/zoom,436/zoom);c.clip();
      c.translate(ax,568);c.scale(dir*unit,unit);
      c.lineCap=c.lineJoin='round';
      c.globalAlpha*=(reducedMotion?.66:noFlash?.77:.92)*(1-ease(clamp((u-.66)/.34,0,1)));
      const target=()=>c.translate(repair?hand:x,repair?wrist:chest);
      const impact=(kind,part)=>contact(c,u,ink,tip,kind,part,scene);
      switch(phase){
        case 'aim':case 'mark':case 'steady':case 'lock':case 'scan':case 'bait':case 'stalk':
          target();
          if(phase==='bait')clampGrip(c,u,ink,tip,true);
          else if(phase==='stalk')loop(c,1-u,ink,tip,false);
          else{
            sight(c,u,ink,tip,phase==='scan');
            if(phase==='mark'||phase==='steady'){
              const d=phase==='mark'?9+20*(1-u):4;
              for(const s of [-1,1])line(c,s*d,0,s*(d+8),0,1.8,tip);
            }
            if(phase==='lock')line(c,0,-6,0,6,2,tip);
          }
          break;
        case 'approach':case 'dash':case 'advance':case 'flank':case 'retreat':case 'lure':
          if(floating(winner)){
            c.translate(-hand,wrist);pressure(c,u,ink,tip);
          }else if(phase==='dash'||phase==='flank'||phase==='retreat'||phase==='lure'){
            rush(c,u,ink,tip,phase==='retreat'||phase==='lure');
          }else landing(c,u,ink,tip,false,detail);
          break;
        case 'grapple':case 'restrain':case 'disarm':case 'secure':case 'extract':
          target();clampGrip(c,u,ink,tip,phase==='disarm'||phase==='extract');break;
        case 'counter':
          target();impact('parry');break;
        case 'throw':
          target();impact('throw');break;
        case 'shot':case 'volley':case 'barrage':
          target();
          if(family==='cqc'||family==='beast'){
            if(family==='beast')impact('strike','claw');else pressure(c,u,ink,tip,2);
          }else if(family==='mechanical'){
            pressure(c,u,ink,tip,3);impact('metal');
          }else{
            // The victory scene carries no live ammunition. Keep the
            // converging glints local to the sight.
            const sniper=family==='sniper',span=sniper?84:48;
            const r=span*(1-u*.77);
            for(let i=sniper?0:-1;i<=(sniper?0:1);i++){
              const y=i*13;
              ribbon(c,-r,y*1.7,-r*.51,y,3,y*.22,-.125,ink);
              ribbon(c,-r*.83,y*1.38,-r*.48,y*.81,3,y*.22,-.055,tip);
            }
            if(sniper)marker(c,13+25*u,ink,tip);
          }
          break;
        case 'impact':case 'confirm':case 'crush':case 'takedown':case 'core':
          target();
          if(family==='psychic')loop(c,u,ink,tip,false);
          if(phase==='takedown')c.rotate(PI*.48);
          impact(family==='mechanical'?'metal':family==='ballistic'?'shot':'heavy',
            family==='beast'?'claw':undefined);
          break;
        case 'charge':case 'focus':case 'ignite':
          c.translate(hand,wrist);
          if(phase==='ignite')vent(c,u,ink,tip,3,false);
          else if(phase==='charge')arc(c,1-u,ink,tip);
          else loop(c,1-u,ink,tip,false);
          break;
        case 'lift':case 'orbit':case 'distort':case 'release':case 'howl':
          if(phase==='howl')c.translate(hand,wrist);
          else c.translate(gap,chest);
          loop(c,u,ink,tip,phase==='orbit'||phase==='release');break;
        case 'arc':case 'overload':case 'jam':case 'disable':case 'stun':
          target();arc(c,u,ink,tip);
          if(phase==='overload')marker(c,22+26*u,ink,tip);
          if(phase==='disable'||phase==='jam'){
            const l=phase==='jam'?32:52;
            line(c,-l,l*.8,l,-l*.8,4,edge);
            line(c,-l,l*.8,l,-l*.8,1.8,tip);
          }
          break;
        case 'deal':case 'chain':case 'costlock':case 'discard':
          if(phase==='deal')c.translate(hand,wrist);else target();
          if(phase==='costlock')seal(c,u,ink,tip);
          else cards(c,u,ink,tip,detail?4:2,phase==='discard'||phase==='deal');
          break;
        case 'crosscut':case 'pounce':case 'fracture':
          target();
          if(phase==='fracture')impact('cold');
          else impact('blade',phase==='pounce'?'claw':undefined);
          break;
        case 'freeze':
          target();
          if(family==='cold')vent(c,u,ink,tip,3,true);else clampGrip(c,u,ink,tip);
          break;
        case 'sheath':{
          c.translate(hand,wrist);
          const slide=1-ease(u),h=10-4*slide;
          ribbon(c,-30,20,3,-4,40,-23,-.074,ink);
          c.translate(-30+70*slide,20-43*slide);
          ribbon(c,-5,-h,-3,1,5,h,.32,tip);
          ribbon(c,-h,5,-1,-3,h,-5,.21,tip);break;
        }
        case 'arm':case 'plant':case 'place':case 'trigger':
          c.translate(x,floor-11);
          if(phase==='trigger')impact('strike');
          else{
            ring(c,0,0,39-u*16,9,0,PI*2,ink,2.4);
            if(phase==='arm')ring(c,0,0,23+33*u,6+10*u,PI,PI*2,tip,1.8);
            if(phase==='plant')line(c,0,-24*(1-u),0,2,2,tip);
          }
          break;
        case 'sweep':
          c.translate(x,floor);sweep(c,u,ink,tip,detail);break;
        case 'blast':case 'inferno':case 'shatter':
          c.translate(x,floor);
          if(phase==='blast')landing(c,u,ink,tip,true,detail);
          vent(c,u,ink,tip,detail?7:3,phase==='shatter');
          break;
        case 'embers':case 'mist':
          c.translate(gap,floor);residue(c,u,ink,tip,phase==='mist',detail);break;
        case 'fall':case 'drop':case 'shutdown':case 'clear':
          c.translate(gap,floor);
          landing(c,u,ink,tip,phase!=='clear',detail);
          if(phase==='drop')ring(c,0,0,27+68*u,7+14*u,PI,PI*2,tip,2);
          if(phase==='shutdown')line(c,0,-2,0,-31*(1-u),2,tip);
          break;
        case 'repair':
          c.translate(hand,wrist);cross(c,u,ink,tip);break;
        default:return false;
      }
      return true;
    }finally{c.restore();}
  }

  // Static cinema framing. The title occupies y=0…120. No full-screen
  // luminance pulse is needed, including on authored finishers.
  const bands=new WeakMap();
  function matte(c){
    let paint=bands.get(c);
    if(!paint){
      paint=c.createLinearGradient(0,120,0,720);
      paint.addColorStop(0,'#03091569');paint.addColorStop(.14,'#03091500');
      paint.addColorStop(.8,'#03091500');paint.addColorStop(1,'#0309158f');
      bands.set(c,paint);
    }
    c.save();c.fillStyle=paint;c.fillRect(0,120,1280,84);c.fillRect(0,600,1280,120);c.restore();
  }
  root.CQC_ECLATS_FIN=Object.freeze({draw,matte});
})(globalThis);
