/* Each service drawing is composed from the registered object, with pivots in
 * percentages of its opaque bounds. No replacement atlas or combat collision. */
(function(root){
  'use strict';
  const tracks=new WeakMap();
  const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
  const copper='#cd854b',ice='#89d7dd',mint='#87e6b3',amber='#ffba57',ink='#121b1e';
  const box=(x,y,w,h)=>[x,y,x+w,y,x+w,y+h,x,y+h];

  function paint(c,art,id,state,rect,options={}){
    const b=art.bounds,ratio=b.w/b.h;
    const age=options.age??22,still=options.reducedMotion;
    const open=still?1:1-(1-limit(age/15,0,1))**3;
    const cycle=still?0:Math.sin(age*.12),phase=state;
    const source=()=>c.drawImage(art.image,b.x,b.y,b.w,b.h,0,0,100,100);
    function path(points){
      c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();
    }
    function fill(points,color){
      c.fillStyle=color;c.beginPath();path(points);c.fill();
    }
    function line(points,color,width=1.5){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.stroke();
    }
    function led(x,y,r,color){
      c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,2*Math.PI);
      c.fillStyle=color;c.fill();
    }
    function light(x,y,color,r=2){
      led(x,y,r+1,ink);led(x,y,r,color);
      if(!options.noFlash&&!still){
        c.save();c.globalAlpha=.16;led(x,y,r*(2.5+.2*cycle),color);c.restore();
      }
    }
    function crack(x,y,k=1){
      for(const sign of [-1,1]){
        const p=[x,y,x+8*k*sign,y-5*k,x+11*k*sign,y-2*k,x+18*k*sign,y-11*k];
        line(p,'#c7c0ad',2);line(p,ink,1);
      }
      led(x,y,3*k,'#181412');
    }
    function lock(x,y,k=1){
      line([x-3*k,y,x-3*k,y-5*k*ratio,x+3*k,y-5*k*ratio,x+3*k,y],'#b8b2a1',2*k);
      fill(box(x-5*k,y,10*k,7*k*ratio),'#b77641');
      led(x,y+3*k*ratio,1.4*k,ink);
    }
    // Move the real cut piece around a socket, preserving its aspect ratio.
    function parts(...items){
      c.save();c.beginPath();c.rect(0,0,100,100);
      for(const item of items)path(item[0]);
      c.clip('evenodd');source();c.restore();
      for(const [shape,x,y,angle=0,dx=0,dy=0,sx=1,sy=1] of items){
        c.save();c.translate(x+dx,y+dy);
        c.scale(1,ratio);c.rotate(angle);c.scale(sx,sy/ratio);c.translate(-x,-y);
        c.beginPath();path(shape);c.clip();source();c.restore();
      }
    }
    c.save();
    try{
      c.translate(rect.x,rect.y);c.scale(rect.w/100,rect.h/100);
      c.lineCap=c.lineJoin='round';
      switch(id){
        case 'vb_prop_floor_clamp': {
          const jaw=[28,50,33,26,52,15,62,7,90,3,100,26,95,40,60,37,48,53,35,57];
          if(phase===1)source(); // the published armed pose
          else parts([jaw,40,38,phase===3?-.46:(phase===0 ? .34 : .27)*open,phase===3?8*open:0,phase===3?-6*open:0]);
          if(phase===2){
            line([61,43,86,42],ink,6);line([61,42,86,41],copper,2);
            light(11,51,amber);
          }else if(phase===3)crack(39,44,.8);
          break;
        }
        case 'vb_prop_ground_probe': {
          source();led(40,33,2.4,ink);
          if(phase===1||phase===2){
            light(40,33,phase===1?amber:ice);
            for(const [x,y] of [[6,72],[37,96],[94,70]]){
              line([x,y-7,x,y+1],copper,2.8);
              if(phase===2)line([x,y,x+3,y-9,x-2,y-14,x+3,y-22+cycle],ice,1.6);
            }
          }else if(phase===3){
            crack(55,30);line([40,40,32,55,26,53,22,57],ink,3);
          }
          break;
        }
        case 'vb_prop_reflector_lure': {
          const left=[0,0,42,0,54,38,17,39,0,28],right=[58,9,100,8,100,40,77,39,62,25];
          if(phase===0||phase===3){
            const fold=phase===0 ? .28 : 1-.88*open;
            parts([left,53,36,0,0,0,fold],[right,69,34,0,0,0,fold]);
            if(phase===3){
              line([20,62,36,62,31,57],ice,2);line([95,62,79,62,84,57],ice,2);
              line([57,54,57,38,61,44],ice,2);
            }
          }else{
            source();
            if(phase===2){crack(30,26,.76);crack(78,26,.45);}
          }
          break;
        }
        case 'vb_prop_signal_relay': {
          const aerial=[29,41,98,43,100,50,34,48];
          if(phase===0)source();
          else parts([aerial,31,45,(phase===3 ? .24 : -.85)*open,phase===3?7:0]);
          if(phase===1||phase===2)light(76,73,phase===1?amber:mint);
          if(phase===2)for(let i=0;i<3;i++){
            const offset=i*6+cycle;
            line([6-offset,5,5-offset,11,6-offset,17],mint,1.2);
            line([12+offset,5,13+offset,11,12+offset,17],mint,1.2);
          }
          if(phase===3)crack(50,67);
          break;
        }
        case 'vb_prop_maintenance_terminal': {
          source();
          fill([36,19,42,5,73,6,66,21],ink);
          if(phase===0)light(45,28,amber);
          if(phase===1){
            line([40,15,46,15,50,12,53,17,58,8,61,14,66,14],mint,1.4);
            for(let i=0;i<3;i++)light(32+13*i,29,i===1?amber:mint,1.5);
          }
          if(phase===2){
            line([45,13,51,17,62,9],mint,3);
            fill(box(20,46,39,42),ink);
            for(let i=0;i<5;i++)line([23,51+i*7,45,51+i*7],i%2?copper:'#68747b',3);
            fill([19,45,20,89,-1,96,-1,54],'#45453c');
          }
          if(phase===3)line([79,39,95,52,98,78,87,86,79,79],ink,4);
          break;
        }
        case 'vb_prop_field_battery': {
          if(phase===2){
            parts([box(0,26,13,74),13,65,0,-12*open]);
            for(let i=0;i<4;i++)line([7,47+i*9,13,47+i*9],copper,3);
          }else source();
          fill(box(37,54,30,18),ink);
          for(let i=0;i<5;i++){
            const active=phase===0||phase===1&&i===0;
            fill(box(39+5.5*i,57,4,12),active?(phase===1?amber:mint):'#384247');
          }
          break;
        }
        case 'vb_prop_proof_case':
        case 'vb_prop_sealed_carrier': {
          const medical=id==='vb_prop_sealed_carrier',cut=medical?36:50;
          if(phase===1){
            const travel=22*open;
            fill(box(4,cut-travel,92,travel+2),ink);
            for(let i=0;i<(medical?3:6);i++){
              const x=10+i*(medical?28:14);
              fill(box(x,cut-travel*.78,medical?22:9,travel*.75),medical?'#aab6ab':'#657779');
              fill(box(x+1,cut-travel*.5,medical?20:7,travel*.19),medical?'#47736a':copper);
            }
            parts([box(0,0,100,cut),50,cut,0,0,-travel]);
          }else source();
          if(phase===2){
            for(const x of [25,75]){
              line([x,cut-17,x,88],medical?'#779d93':copper,5);
              line([x,cut-15,x,86],ink,1);
            }
            lock(50,cut,.92);
          }
          break;
        }
        case 'vb_prop_relay_cutoff': {
          if(!phase)source();
          else parts([box(53,34,47,14),54,42,1.16*open]);
          light(40,18,phase===0?mint:amber);
          if(phase===2){
            line([54,72,81,72],ink,7);line([55,70,80,70],copper,3);
            lock(67,74,1.25);
          }
          break;
        }
        case 'vb_prop_brace_cassette': {
          if(!phase){source();lock(34,36,.75);}
          else{
            for(let i=0;i<4;i++)line([4,28+i*11,20,28+i*11],copper,3);
            parts([box(0,0,16,100),16,50,0,-13*open],[box(16,0,84,100),16,50,0,10*open]);
          }
          break;
        }
        case 'vb_prop_cable_coupling': {
          if(phase===0){source();break;}
          const gap=phase===1?14:7;
          for(let i=0;i<4;i++){
            const y=30+12*i;
            line([35,y,phase===1?49:46,y+(phase===2?i*6:0)],copper,2.4);
            if(phase===2)line([56,y,47,y-i*5],'#99937e',2.4);
          }
          parts([box(0,0,48,100),48,53,0,-gap*open],[box(48,0,52,100),48,53,phase===2 ? .14 : 0,gap*open]);
          if(phase===2)crack(53,40,.45);
          break;
        }
        case 'vb_prop_arm_service_cradle': {
          if(!phase)source();
          else{
            const dy=(phase===1?-14:13)*open;
            line([11,12,11,45],'#605d56',5);
            parts([box(0,0,48,36),12,35,0,0,dy]);
            if(phase===2)line([32,46,50,46],'#bc8b52',2.6);
          }
          break;
        }
        case 'vb_prop_folding_shield': {
          if(phase===1||phase===2)source();
          else{
            const closed=phase===0;
            if(closed)for(const x of [32,67])line([x,35,x,96],ink,5);
            parts([box(0,0,32,100),32,77,closed?0:-.32*open,closed?0:-6,0,closed ? .22 : 1],
              [box(67,0,33,100),67,77,closed?0:.32*open,closed?0:6,0,closed ? .24 : 1]);
          }
          if(phase===2)crack(61,56,1.3);
          if(phase===3){crack(48,48);crack(53,73,.8);}
          break;
        }
        case 'vb_prop_ballast_chain_link': {
          // Two edge-on neighbours explain how the single authored link meshes.
          for(const x of [2,98]){
            c.save();c.translate(x,50);c.rotate(.06*cycle);c.scale(.37,.35);
            c.translate(-50,-50);source();c.restore();
          }
          source();break;
        }
        case 'vb_prop_copper_busbar': {
          if(!phase)source();
          else{
            fill(box(20,31,76,25),ink);
            for(let i=0;i<4;i++)led(32+15*i,44,2,copper);
            parts([box(21,31,74,21),55,42,0,0,-48*open]);
          }
          break;
        }
        case 'vb_prop_rotor_hub': {
          if(!phase){source();break;}
          const angle=phase===1?(still?-.87:age*.137):.54*open;
          parts([box(21,0,79,100),17,49,angle,phase===2?7:0]);
          if(phase===2){crack(21,46,.55);line([18,51,24,76],copper,2);}
          break;
        }
        case 'vb_prop_hydraulic_piston': {
          const reach=phase===0?-10:14*open;
          // Extend the polished rod between the fixed cylinder and the eye.
          const steel=c.createLinearGradient(0,59,0,80);
          for(const [t,color] of [[0,'#1c1c19'],[.2,'#626565'],[.43,'#c7c9c4'],[.57,'#777c7d'],[1,'#151616']]){
            steel.addColorStop(t,color);
          }
          c.fillStyle=steel;c.fillRect(66,59,21+reach,21);
          parts([box(69,0,31,100),69,69,0,reach]);
          if(phase===2){
            line([66,72,69,89,65,98],'#37291b',3);
            led(66,102+cycle*4,2,copper);led(61,100,1.2,copper);
          }
          break;
        }
        case 'vb_prop_ceramic_plate': {
          if(phase===2){
            parts([[0,0,46,0,42,35,52,52,0,75],40,55,-.08,-7*open,-3],
              [[46,0,100,0,100,100,64,100,52,52,42,35],52,50,.09,7*open],
              [[0,75,52,52,64,100,0,100],50,64,-.12,-4,9*open]);
          }else source();
          if(phase===1){crack(48,54,1.6);line([48,54,50,62,36,70,31,81],ink,1.4);}
          break;
        }
        case 'vb_prop_evacuation_beacon': {
          source();
          const lens=phase===0?'#344649':phase===1?amber:mint;
          const glass=c.createLinearGradient(54,0,85,0);
          glass.addColorStop(0,'#262b28');glass.addColorStop(.48,lens);glass.addColorStop(1,'#31322f');
          c.fillStyle=glass;c.fillRect(54,12,31,35);
          for(const y of [20,39])line([51,y,87,y],ink,2);
          if(phase)light(69,29,lens,3);
          break;
        }
        case 'vb_prop_manual_service_key': {
          if(phase===0){
            fill(box(-4,7,111,85),'#212a29');line([4,15,101,15],'#757970',3);
            source();fill(box(51,19,6,63),'#54483a');
          }else{
            c.save();c.translate(-12+14*open,0);source();c.restore();
            fill(box(77,-5,30,110),'#444b4c');fill(box(77,32,8,35),ink);
            for(const y of [9,91])led(100,y,2,'#acb3a5');
            light(91,51,mint);
          }
          break;
        }
        default:source();
      }
    }finally{c.restore();}
  }

  // The engine removes a trap as soon as it triggers, breaks or is recalled.
  // Keep a short visual tail only, with no reference added to the match.
  function advance(s){
    let track=tracks.get(s);
    if(!track||track.frame>s.frame||track.round!==s.round){
      track={round:s.round,live:[],tails:[]};tracks.set(s,track);
    }
    if(track.frame===s.frame)return;
    track.frame=s.frame;
    if(track.tails.length)track.tails=track.tails.filter(t=>s.frame-t.frame<21);
    for(const t of track.live){
      if(s.traps.includes(t))continue;
      const id=t.def.asset_id;
      const contact=s.fx.find(f=>f.t===f.max&&f.tag===t.def.tag&&Math.abs(f.x-t.x)<1&&
        (f.kind==='blast'||f.kind==='hit'));
      const lure=id==='vb_prop_reflector_lure',relay=id==='vb_prop_signal_relay';
      const phase=lure?(contact?2:3):relay||contact?.kind!=='blast'?3:2;
      if(contact||lure||relay)track.tails.push({x:t.x,y:t.y,def:t.def,phase,frame:s.frame});
    }
    if(track.tails.length>8)track.tails.splice(0,track.tails.length-8);
    if(s.traps.length||track.live.length)track.live=s.traps.slice();
  }
  function drawTraps(c,s,images,view){
    const tails=tracks.get(s)?.tails;
    if(!s.traps.length&&!tails?.length)return;
    function draw(t,phase,age,tail){
      const id=t.def.asset_id,art=images.get(id);
      c.save();
      if(tail)c.globalAlpha=view.reducedMotion ? .7 : limit((21-age)/8,0,1);
      else if(t.age<t.arm)c.globalAlpha=.72;
      if(art){
        const w=limit((t.def.reach||60)*.85,28,80),h=w*art.bounds.h/art.bounds.w;
        paint(c,art,id,phase,{x:t.x-w/2,y:t.y-h,w,h},{...view,age});
        root.VeilbreakFlight?.device(c,t,w,h,age,tail,view);
      }else{
        c.fillStyle=t.age<t.arm?'#cf986b':'#c6d9a8';c.strokeStyle=ink;c.lineWidth=3;
        c.beginPath();c.moveTo(t.x-13,t.y);c.lineTo(t.x,t.y-17);c.lineTo(t.x+13,t.y);
        c.closePath();c.fill();c.stroke();
      }
      if(!tail&&t.age>=t.arm){
        c.strokeStyle='#d6c69588';c.setLineDash([5,6]);
        c.beginPath();c.ellipse(t.x,t.y+2,t.def.reach||60,9,0,0,Math.PI*2);c.stroke();
      }
      c.restore();
    }
    for(const t of tails||[])draw(t,t.phase,s.frame-t.frame,true);
    for(const t of s.traps){
      const relay=t.def.asset_id==='vb_prop_signal_relay';
      const phase=t.age>=t.arm?(relay?2:1):relay&&t.age>=t.arm*.5?1:0;
      draw(t,phase,t.age>=t.arm?t.age-t.arm:t.age,false);
    }
  }
  // Read alpha once per opened dossier. Keep the existing image as a
  // fallback until the canvas has painted a complete first frame.
  function bounds(image){
    const w=image.naturalWidth,h=image.naturalHeight;
    const sample=document.createElement('canvas');
    sample.width=w;sample.height=h;
    const c=sample.getContext('2d',{willReadFrequently:true});
    c.drawImage(image,0,0);
    const data=c.getImageData(0,0,w,h).data;
    let l=w,r=-1,t=h,b=-1;
    for(let i=0;i<w*h;i++)if(data[i*4+3]>24){
      const x=i%w,y=Math.floor(i/w);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    sample.width=sample.height=1;
    return r<0?null:{x:l,y:t,w:r-l+1,h:b-t+1};
  }
  async function mount(container,item,reduced){
    const image=container.querySelector('img.dossier-art'),dialog=container.closest('dialog');
    if(!image||!item.states?.length)return;
    let art;
    try{
      await image.decode();
      if(!image.isConnected||!dialog.open)return;
      art={image,bounds:bounds(image)};
    }catch{return;}
    if(!art.bounds)return;
    const panel=document.createElement('div'),cvs=document.createElement('canvas');
    const controls=document.createElement('div');
    panel.style.minWidth='0';
    controls.className='dossier-actions';controls.setAttribute('role','group');
    controls.setAttribute('aria-label','État de l’équipement');
    controls.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
    cvs.width=840;cvs.height=680;cvs.className='dossier-art';cvs.setAttribute('role','img');
    cvs.style.cssText='display:block;position:static;width:100%;height:auto;max-height:46vh;object-fit:contain';
    const rotor=item.id==='vb_prop_rotor_hub';
    const c=cvs.getContext('2d'),scale=Math.min((rotor?350:585)/art.bounds.w,468/art.bounds.h);
    const w=art.bounds.w*scale,h=art.bounds.h*scale;
    const rect={x:420-w*(rotor ? .17 : .5),y:(680-h)/2,w,h};
    let raf=0;
    const buttons=item.states.map((state,i)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=state.name;button.dataset.propState=state.id;
      button.addEventListener('click',()=>select(i));
      controls.appendChild(button);return button;
    });
    function select(i){
      cancelAnimationFrame(raf);
      buttons.forEach((b,n)=>{
        b.className=n===i?'primary':'outline';
        b.setAttribute('aria-pressed',String(n===i));
      });
      cvs.dataset.pose=item.states[i].id;
      cvs.setAttribute('aria-label',item.name+' · '+item.states[i].name);
      const start=performance.now(),still=reduced();
      function frame(now){
        const age=Math.min(72,(now-start)*.06);
        c.clearRect(0,0,840,680);
        paint(c,art,item.id,i,rect,{age,reducedMotion:still});
        if(!still&&age<72&&dialog.open)raf=requestAnimationFrame(frame);
      }
      frame(start);
    }
    dialog.addEventListener('close',()=>cancelAnimationFrame(raf),{once:true});
    panel.append(cvs,controls);select(0);image.replaceWith(panel);
  }
  root.VeilbreakProps=Object.freeze({paint,advance,drawTraps,mount});
})(globalThis);
