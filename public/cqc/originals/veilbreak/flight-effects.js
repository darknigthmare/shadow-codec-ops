/* Veilbreak · Illustrated flight profiles and procedural contact effects.
 * All timing comes from combat ticks. The existing PNGs depict the wake.
 * These drawings are not additional PNG frames in the art registry. */
(function(root){
  'use strict';
  const tracks=Object.freeze({
    vb_vfx_muzzle_small:4,vb_vfx_metal_impact:8,vb_vfx_pressure_puff:10,
    vb_vfx_electric_contact:6,vb_vfx_salt_spray:12,vb_vfx_reflector_flash:5,
    vb_vfx_heat_vent:10,vb_vfx_coolant_mist:12,vb_vfx_relay_cut:8,vb_vfx_signal_pulse:9
  });
  const widths=Object.freeze({vb_proj_pdw_round:17,vb_proj_drone_round:23,vb_proj_piledriver_round:40});
  const shores=new Set(['vb_stage_customs_causeway','vb_stage_ferry_terminal','vb_stage_relay_bridge']);
  const tau=Math.PI*2,ink='#101b1f',ice='#a5eaff',brass='#ffb55b',ivory='#fff4d7';
  const muted=v=>v.noFlash||v.reducedMotion;
  const scale=v=>1/Math.max(.5,v.zoom||1);
  function stroke(c,color,w,...points){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.stroke();
  }
  function shape(c,color,...points){
    c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function oval(c,color,x,y,w,h){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
  }
  // Shared local design coordinates. The centre of the hull remains on q.x/y.
  function profile(c,id){
    if(id==='vb_proj_pdw_round'){
      shape(c,ink,-8.5,-2,4,-2,8.5,-.7,8.5,.7,4,2,-8.5,2);
      shape(c,'#939ea0',-8,-1.45,3.8,-1.45,8,0,3.8,1.3,-8,1.3);
      shape(c,'#e1e9e9',-7,-1.3,4,-1.3,7,-.3,-7,-.25);
      stroke(c,'#495658',.6,-5.7,-1.45,-5.7,1.4);
      stroke(c,'#ffe5ab',.8,-7.4,-1.4,-7.4,1.4);
    }else if(id==='vb_proj_drone_round'){
      shape(c,ink,-11.5,-3.3,4,-3.3,10,-1.5,11.5,0,10,1.5,4,3.3,-11.5,3.3);
      shape(c,'#526976',-10.7,-2.5,4,-2.5,10.8,0,4,2.4,-10.7,2.4);
      shape(c,'#a9c5cb',-10.5,-2.45,3.7,-2.45,10.8,0,-10.5,.6);
      shape(c,'#edf5e6',-10.5,-2.4,3.9,-2.4,9,-.6,-10.5,-1.15);
      shape(c,'#de9155',3.9,-2.48,10,-1,10.8,0,3.9,2.4,5.2,0);
      stroke(c,'#ffe1a3',.64,4.4,-2.1,10,-.6);
      for(const x of [-9,-7])stroke(c,'#2a454d',.73,x,-2.5,x,2.5);
    }else{
      for(const face of [-1,1]){
        c.save();c.scale(1,face);
        shape(c,ink,-20,4,-10,4,-14,9.5,-20,9.5);
        shape(c,'#99a172',-19,4,-11.5,4,-14.5,8.4,-19,8.4);
        stroke(c,'#50573a',1,-18,8,-14,5);c.restore();
      }
      shape(c,ink,-20,-5,-12,-6.8,12,-6.8,19,-4.4,20,-2,20,2,19,4.4,12,6.8,-12,6.8,-20,5);
      shape(c,'#444931',-19,-4,-12,-5.9,12,-5.9,18,-3.8,19,0,18,3.8,12,5.9,-12,5.9,-19,4);
      shape(c,'#818855',-19,-3.6,-11,-5.7,11,-5.7,17,-3,17,1,11,3,-11,3,-19,2);
      shape(c,'#b6b781',-18,-3,-11,-5,11,-5,16,-3.3,9,-2,-11,-2);
      shape(c,'#3b4341',11,-5.9,18,-3.7,19,0,18,3.7,11,5.9,12,2,12,-2);
      shape(c,'#87928e',12,-5.1,18,-3.3,18.6,0,12.4,0);
      stroke(c,'#d7e1c2',1,12,-4.8,17,-3.1);
      stroke(c,ink,1.6,-13,-5.7,-13,5.7);
      stroke(c,'#eaba63',2.1,7.5,-5.8,7.5,5.8);
      stroke(c,'#80633e',2.1,7.5,2.4,7.5,5.8);
      for(let x=-8;x<-3;x+=2)stroke(c,'#e0dbb7',.84,x,-.6,x,1.3);
    }
  }
  function orient(c,q,factor){
    const face=Math.sign(q.vx)||q.face||1;
    c.translate(q.x,q.y);
    c.rotate(Math.atan2((q.vy||0)*face,Math.abs(q.vx)));
    c.scale(face*factor,factor);
  }
  const live=q=>!q.dead&&q.age>0&&!(q.delay>0);
  function body(c,q,art,view={}){
    const id=q.def.asset_id,w=widths[id];
    if(!w||!live(q))return false;
    c.save();orient(c,q,scale(view));
    if(art&&!muted(view)){
      // Never extend a wake backwards past the actual launch point.
      const b=art.bounds,length=Math.min(w*1.35,q.age*Math.hypot(q.vx,q.vy)/scale(view)-w*.25);
      if(length>2){
        const h=length*b.h/b.w;
        c.save();c.translate(-w*.25-length/2,0);c.scale(art.baseFacing||1,1);
        c.globalAlpha*=.72;
        c.drawImage(art.image,b.x,b.y,b.w,b.h,-length/2,-h/2,length,h);c.restore();
      }
    }
    profile(c,id);c.restore();return true;
  }
  function mount(container,item){
    const copy=container.querySelector('.dossier-copy'),width=widths[item.id];
    if(!width||!copy)return;
    const figure=document.createElement('figure'),canvas=document.createElement('canvas');
    const label=document.createElement('figcaption');
    label.className='eyebrow';label.textContent='Profil en vol';
    figure.style.cssText='margin:12px 0';
    canvas.width=680;canvas.height=244;canvas.dataset.flightBody=item.id;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',item.name+' · Profil en vol');
    canvas.style.cssText='display:block;width:100%;height:auto;max-height:24vh;object-fit:contain;background:#101b1f';
    const c=canvas.getContext('2d');
    for(let x=0;x<canvas.width;x+=34)stroke(c,'#86998726',1,x,0,x,244);
    for(let y=20;y<244;y+=34)stroke(c,'#86998726',1,0,y,680,y);
    c.translate(340,122);c.scale(411/width,411/width);
    profile(c,item.id);figure.append(label,canvas);
    const actions=copy.querySelector('.dossier-actions');
    copy.insertBefore(figure,actions?.parentNode===copy?actions:null);
  }

  // Localised effects. No additive full-screen passes or clock outside the match.
  function paint(c,id,age,x=0,y=0,view={},face=1,span=1){
    const count=tracks[id];
    if(!count||muted(view)||!(age>=0&&age<count))return false;
    const n=Math.floor(age),t=(n+.5)/count;
    c.save();c.translate(x,y);c.scale(face*span,span);
    c.globalAlpha*=1-t*.83;c.lineCap='round';c.lineJoin='round';
    switch(id){
      case 'vb_vfx_muzzle_small': {
        const d=[16,24,17,8][n];
        oval(c,'#ffb25140',4,0,d*.8,7);
        shape(c,'#faca80cc',0,0,-1,-7,d*.45,-2,d,-.6,d*.46,2,0,6);
        shape(c,ivory,-3,0,3,-2,d*.74,0,3,2);
        stroke(c,brass,1,5+d*.2,-4,d*.78,-7-n);
        break;
      }
      case 'vb_vfx_metal_impact':
        oval(c,'#acb8b041',7*t,-2-t*8,6+10*t,4+7*t);
        for(let i=0;i<8;i++){
          const a=i*2.39+.31,d=(9+i%3*8)*(t+.35);
          const px=Math.cos(a)*d,py=Math.sin(a)*d-14*t+18*t*t;
          const length=(1-t)*6+1;
          shape(c,i%2?ivory:brass,px,py,px-Math.cos(a)*length,py-Math.sin(a)*length,px-1.6,py+1.3);
        }
        break;
      case 'vb_vfx_pressure_puff':
        for(let i=0;i<5;i++){
          const u=(i+t)/5;
          oval(c,'#dae5e339',-46*t*u,Math.sin(i*4+t)*u*9-6*t,5+8*u,3+9*u*t);
        }
        stroke(c,'#eef5f38a',1.3,-8*t,-1,-27*t,-4,-41*t,-4-t*5);
        break;
      case 'vb_vfx_electric_contact': {
        const path=[-22,0];
        for(let i=1;i<8;i++)path.push(i*5.5-22,(i%2?1:-1)*(2+Math.sin(n*2+i*4)*2+2*t));
        path.push(22,0);
        stroke(c,'#45bde380',4,...path);stroke(c,'#d8fbff',1.3,...path);
        for(const tip of [-22,22])oval(c,ice,tip,0,2.3,2.3);
        break;
      }
      case 'vb_vfx_salt_spray':
        for(let i=0;i<16;i++){
          const px=(i-8)*7+t*(15+i),v=(18+(i*19)%32);
          const py=-(i%3)*1.6-4*v*t*(1-t);
          stroke(c,'#d0edf6aa',.85+i%3*.34,px,py,px-1.9,py+3.4*(1-2*t));
        }
        break;
      case 'vb_vfx_reflector_flash': {
        const d=[9,20,26,17,7][n];
        shape(c,'#ecf6cfc9',-d,1,-2,-1,-3,-d*.52,2,-2,d,-1,1,1,3,d*.52,-1,1);
        oval(c,ivory,0,0,3,2);break;
      }
      case 'vb_vfx_heat_vent':
        for(let i=0;i<3;i++){
          const dx=-6-i*7-t*18,dy=-t*(18+5*i);
          oval(c,'#e6d6be30',dx,dy,5+5*t,6+10*t);
          const bend=Math.sin(i*3+t*6)*4;
          stroke(c,'#ffeccc68',1.7,dx,dy+8,dx+bend,dy,dx-2,dy-10);
        }
        break;
      case 'vb_vfx_coolant_mist':
        for(let i=0;i<6;i++){
          const px=-(i+1)*(4+t*6),py=Math.sin(i+t*2)*5+13*t*t;
          oval(c,'#81dffe39',px,py,7+7*t,4+i*1.5);
          oval(c,'#d1f6fc9c',px-2,py+5+i,.9,1.3);
        }
        break;
      case 'vb_vfx_relay_cut':
        oval(c,ink,0,0,3.3,3.3);
        for(let i=0;i<4;i++){
          const a=.56+i*1.4,d=4+t*(10+i*2),px=Math.cos(a)*d,py=Math.sin(a)*d+13*t*t;
          stroke(c,i%2?brass:ivory,1.6,px,py,px-Math.cos(a)*(5-t*4),py-Math.sin(a)*(5-t*4));
        }
        break;
      case 'vb_vfx_signal_pulse':
        for(const r of [12,16]){
          c.beginPath();c.arc(0,0,r+17*t,0,tau);c.lineWidth=r===16?1.8:1;
          c.strokeStyle=r===16?'#8fe6ca':'#d7ffec80';c.stroke();
        }
        break;
    }
    c.restore();return true;
  }
  // Use the live preparation beat. A boss can change its profile
  // while a previous command is still running.
  const metal=p=>p.f.visual?.kind==='machine'||p.f.visual?.outfit==='cyborg';
  const mint='#87dfc6',steel='#8eabaf';
  function arc(c,color,x,y,r,start,end,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,end);c.stroke();
  }
  function prepare(c,p,box,z){
    const a=p.attack,m=a.def;
    if(a.activated||p.hit||a.t>=m.startup)return;
    const drive=m.kind==='melee'&&m.tag==='strike'&&m.slot==='specialForward'&&
      (metal(p)&&p.f.category==='boss'||m.travel&&m.startup>=25);
    if(!drive&&(m.kind!=='projectile'||m.startup<24&&m.tag!=='precision'))return;
    const lead=drive?Math.max(9,Math.round(m.startup*.32)):Math.min(10,Math.round(m.startup/4));
    const remaining=m.startup-a.t;
    if(remaining>lead)return;
    // Do not guess the body of a shooter when the adapter is unavailable.
    const tip=drive?{x:p.x+p.face*box.w*.46,y:box.y+box.h*.53}:
      root.CQC_PASS19_VERSUS_SPATIAL?.projectilePoint?.(p,m,box);
    if(!tip)return;
    const u=1-(remaining-.5)/lead,close=(1-u)**2;
    c.save();c.translate(tip.x,tip.y);c.scale(p.face*z,z);
    if(!drive&&m.vy)c.rotate(Math.atan2(m.vy,m.speed||15));
    c.lineJoin='round';c.lineCap='round';c.globalAlpha*=.48+.38*u;
    if(drive){
      // A load closes against the front of the chassis. No advance line.
      for(let i=0;i<2;i++){
        const d=9+i*(7+11*close);
        stroke(c,ink,5,-d-7,-11,-d,0,-d-7,11);
        stroke(c,i?steel:brass,2.4,-d-7,-11,-d,0,-d-7,11);
      }
      stroke(c,brass,2.1,-3,-9,-3,9);
    }else if(m.tag==='recon'){
      for(const sign of [-1,1]){
        const dy=sign*(6+9*close);
        stroke(c,ink,4,-10,dy,-5,dy,0,dy*.57,6,dy*.57);
        stroke(c,mint,1.8,-10,dy,-5,dy,0,dy*.57,6,dy*.57);
      }
      oval(c,brass,1,0,1.8,1.8);
    }else if(m.tag==='wire'||m.tag==='impact'||m.tag==='tranq'){
      const d=4+7*close;
      const tint=m.asset_id==='vb_proj_coolant_canister'?ice:m.tag==='wire'?steel:brass;
      for(const sign of [-1,1]){
        const y=sign*d;
        stroke(c,ink,4,-16,y*.45,-3,y,4,y*.6);
        stroke(c,tint,1.8,-16,y*.45,-3,y,4,y*.6);
      }
      stroke(c,tint,2,-14+11*u,-d*.6,-14+11*u,d*.6);
    }else{
      const d=5+9*close,wide=m.tag==='precision';
      for(const sign of [-1,1]){
        const y=sign*d;
        stroke(c,ink,4,-12,y,2,y,6,y*.5);
        stroke(c,wide?ice:brass,1.75,-12,y,2,y,6,y*.5);
      }
      stroke(c,wide?ice:brass,1.5,-11,0,-5+6*u,0);
    }
    c.restore();
  }

  // Each boss on the field has one temporary drawing. Only the match
  // clock advances it, and the next phase replaces it immediately.
  const phases=new WeakMap();
  function phaseCue(s,p,index){
    if(s.phase!=='fight'||s.finished||s.paused||p.life<=0||p.f.category!=='boss'||
       (index!==1&&index!==2)||(p!==s.a&&p!==s.b&&p!==s.teams?.[p.slot]?.assist?.actor))return;
    const prior=phases.get(p);
    if(prior?.round===s.round&&prior.frame===s.frame&&prior.fighter===p.f)return;
    phases.set(p,{round:s.round,frame:s.frame,fighter:p.f,index});
  }
  function actor(c,s,p,box,view={}){
    if(muted(view)||s.phase!=='fight'||s.finished||p.life<=0)return;
    const change=phases.get(p);
    if(!p.attack&&!change)return;
    const zoom=view.zoom||1;
    // Keep the bracket readable on a full-size rig even when a twelve-metre
    // opponent forces the camera back. Its anchor remains in world units.
    const machine=metal(p);
    const z=machine?Math.min(1.48,1+Math.max(0,box.h*zoom-165)/445)/zoom:scale(view);
    if(p.attack)prepare(c,p,box,z);
    if(!change)return;
    if(change.round!==s.round||change.fighter!==p.f){phases.delete(p);return;}
    const release=change.index===2;
    const age=s.frame-change.frame,duration=machine?(release?24:19):(release?19:16);
    if(age<0||age>=duration){phases.delete(p);return;}
    const t=(age+.5)/duration,k=1-(1-t)**3;
    const span=box.w*.45/z,shoulder=box.y+box.h*(machine?.36:.28);
    c.save();c.translate(p.x,shoulder);c.scale(p.face*z,z);
    c.globalAlpha*=.85*Math.min(1,.32+4*t,3*(1-t));
    c.lineJoin='round';c.lineCap='round';
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(span,0);
      if(machine&&!release){
        // Two ratchets close on the sides of the hull.
        const x=6+14*(1-k);
        stroke(c,ink,8,x+2,-17,x+9,-10,x+9,10,x+2,17);
        stroke(c,ice,3,x+2,-17,x+9,-10,x+9,10,x+2,17);
        for(let i=-1;i<=1;i++){
          const y=i*7;
          shape(c,ink,x-2,y-3.5,x+7,y-3.5,x+7,y+3.5,x-2,y+3.5,x-6,y);
          shape(c,i?steel:brass,x-2,y-2.1,x+6,y-2.1,x+6,y+2.1,x-2,y+2.1,x-4,y);
        }
      }else if(machine){
        // Two vents open and their plumes rise independently.
        stroke(c,ink,8,-5,5,4,0,9,-12*k);
        stroke(c,ice,3,-5,5,4,0,9,-12*k);
        for(let i=0;i<3;i++){
          const dx=8+(16+i*7)*k,dy=-3-i*4-(25+7*i)*t*t;
          oval(c,'#a8dae556',dx,dy,4+7*t,3+6*t);
          stroke(c,'#14334099',4,dx-8,dy+4,dx-4,dy,dx-1,dy-1-t*6);
          stroke(c,'#bde3e8d0',1.9,dx-8,dy+4,dx-4,dy,dx-1,dy-1-t*6);
        }
      }else if(!release){
        // A shoulder brace locks in, without covering the face.
        const d=7+16*(1-k);
        stroke(c,ink,5,d-9,-11,d,-11,d+5,-6,d+5,9);
        stroke(c,mint,2.4,d-9,-11,d,-11,d+5,-6,d+5,9);
        stroke(c,brass,2,d-7,7,d+1,0,d-7,-7);
      }else{
        // The same brace parts at the seam and drops away.
        const x=7+16*k,y=24*t*t;
        stroke(c,ink,5,x-8,y-10,x,y-10,x+5,y-6);
        stroke(c,brass,2.3,x-8,y-10,x,y-10,x+5,y-6);
        stroke(c,steel,3,x+4,y+4+8*k,x+1,y+13+8*k,x-6,y+15+8*k);
        shape(c,brass,x+7*k,y,x+12*k,y-3,x+10*k,y+4);
      }
      c.restore();
    }
    c.restore();
  }

  // Visual lengths are bounded by distance already travelled. The six
  // conventional loads keep their art and one flash at the original muzzle.
  function tracer(c,q,id,d){
    if(d<=9)return;
    const pulse=.5+.5*Math.sin(q.age*.62);
    const limit=Math.min(d,(id==='vb_proj_precision_round'?92:56)-5*pulse);
    if(id==='vb_proj_pdw_round'){
      stroke(c,'#f1ae6999',1.45,-Math.min(d,22+pulse*5),0,-8,0);
    }else if(id==='vb_proj_drone_round'){
      const x=-Math.min(d,32);
      stroke(c,'#a8def1b8',1.3,x,-3-pulse,-10,-1);
      stroke(c,'#669fbbad',1.1,x,3+pulse,-10,1);
    }else if(id==='vb_proj_service_round'){
      const x=-Math.min(d,38+pulse*3);
      shape(c,'#c18656a8',x,0,-10,-2.3,-10,2.3);
      stroke(c,'#ffdea6d9',1.4,x*.86,0,-8,0);
    }else if(id==='vb_proj_sentry_round'){
      shape(c,'#ffbc706d',-limit,0,-10,-2.8,-10,2.8);
      stroke(c,'#f3d9b7d0',1.4,-limit*.85,-1.7,-8,-.4);
      stroke(c,'#cd8957de',1.4,-limit*.65,1.7,-8,.5);
    }else if(id==='vb_proj_carbine_round'){
      stroke(c,'#e1ba7faa',1.45,-limit,-1.2,-limit*.64,0);
      stroke(c,'#f9d79cdd',1.8,-limit*.54,0,-7,0);
    }else{
      shape(c,'#b3d4e450',-limit,0,-12,-1.75,-12,1.75);
      stroke(c,'#def1f7cc',1,-limit,0,-7,0);
      if(limit>36)stroke(c,'#98cee4ab',1,-limit+6,-3,-limit+13,0,-limit+6,3);
    }
  }

  // The timer is upright on an arc and uses the same camera correction as
  // the hull. Even at long range the charge cannot conceal its own fuse.
  function timer(c,q,id,view){
    const z=scale(view),remaining=Math.max(0,1-q.age/q.def.fuse);
    const rocket=id==='vb_proj_piledriver_round';
    const coupling=id==='vb_proj_coupling_charge',mine=id==='vb_proj_demining_charge';
    const hue=mine?'#dac992':coupling?'#ffa36e':rocket?brass:'#ed9052';
    c.save();c.translate(q.x,q.y);c.scale(z,z);
    arc(c,ink,0,0,24,0,tau,4);
    arc(c,hue,0,0,24,-tau*.25,tau*(remaining-.25),2);
    if(!muted(view)){
      if(rocket){
        const face=Math.sign(q.vx)||q.face||1;
        c.rotate(Math.atan2((q.vy||0)*face,Math.abs(q.vx)));
        c.scale(face,1);
        const travel=q.age*Math.hypot(q.vx,q.vy)/z;
        const end=Math.min(travel,44+5*Math.sin(q.age*.63));
        if(end>25){
          const x=-end;
          oval(c,'#c4ccd236',x+3,0,3,4+remaining*2);
          shape(c,'#e7995b9c',-25,-3,x,0,-25,3);
          stroke(c,'#f5cb92cf',1.5,-25,0,(x-25)/2,0);
        }
      }else if(coupling){
        // Opposed lifting lugs and a locking pin.
        for(const y of [-1,1])stroke(c,hue,1.6,-7,y*26,-4,y*29,4,y*29,7,y*26);
        stroke(c,steel,1.5,-3,-26,3,-26);
      }else if(mine){
        // Twin retaining bands.
        for(const x of [-1,1])for(const y of [-1,1])
          stroke(c,hue,1.5,23*x,10*y,25*x,12*y,22*x,17*y);
      }else{
        // The orange collar keeps one index at the end of the countdown.
        shape(c,hue,-3,-30,3,-30,0,-26);
      }
    }
    c.restore();
  }

  function cable(c,q,id,z){
    if(q.reflections)return;
    if(id==='vb_proj_grapnel'){
      // A folded barb opens as the ferrule clears the launcher.
      const open=1-Math.max(0,1-(q.age-1)/7)**2;
      const d=Math.min(26+5*open,q.age*Math.abs(q.vx)/z),h=1+3.4*open;
      if(d>21)stroke(c,'#c0d0d5c9',1.5,-d,-h,-20,0,-d,h);
    }else if(id==='vb_proj_ballast_head'){
      const t=q.age-q.def.returnAt;
      if(q.returned&&t>=0&&t<10){
        // This tether has no gravity, homing or bounces. Leave the loop at
        // the actual turnaround even after several ticks in a single paint.
        const x=-t*Math.abs(q.vx)/z,r=10+t*1.25;
        c.save();c.globalAlpha*=1-t/10;
        arc(c,'#efba77',x,0,r,1.33,4.95,2.1);
        stroke(c,brass,2,x+4,-r-3,x+9,-r,x+4,-r+4);
        c.restore();
      }
      stroke(c,'#cab389ce',1.5,-7,-8,1,-9,8,-8);
      stroke(c,'#cab389ce',1.5,-7,8,1,9,8,8);
    }
  }

  function trail(c,q,view={}){
    if(!live(q))return true;
    const {tag,asset_id:id}=q.def,age=q.age-1;
    const cold=id==='vb_proj_coolant_canister',pressure=id==='vb_proj_pressure_capsule';
    const gun=tag==='ballistic'||tag==='precision',wire=tag==='wire';
    if(q.def.fuse&&(tag==='explosive'||id==='vb_proj_piledriver_round')){
      timer(c,q,id,view);
      return true;
    }
    if(!gun&&!cold&&!pressure&&!wire&&tag!=='tranq'&&tag!=='recon')
      return view.noFlash===true&&tag==='electric';
    if(muted(view))return !wire;
    const z=scale(view),travel=q.age*Math.hypot(q.vx,q.vy)/z;
    c.save();orient(c,q,z);
    if(gun){
      tracer(c,q,id,travel);
      if(!q.reflections)paint(c,'vb_vfx_muzzle_small',age,-travel);
    }else if(wire){
      cable(c,q,id,z);
    }else if(tag==='tranq'){
      // Vented amber dart, broken trail and a narrow stabiliser.
      const d=Math.min(travel,39),h=2+Math.min(1,age/6);
      if(d>12)stroke(c,'#85d5bbcf',1.3,-d,-h,-10,0,-d,h);
      if(d>26){
        const x=-16-(d-22)*(age%9)/9;
        stroke(c,'#dfb372b8',1.6,x-5,0,x,0);
      }
    }else if(tag==='recon'){
      const t=(age%12)/12;
      if(id==='vb_proj_signal_puck'){
        c.globalAlpha*=1-.76*t;
        for(const r of [12,16])arc(c,r===12?mint:'#80c7b9b8',0,0,Math.min(travel,r+7*t),2.1,4.18,1.55);
      }else{
        const d=Math.min(travel,16+11*t);
        for(const y of [-1,1])stroke(c,'#f3c477c7',1.4,-d,y*7,6-d,y*7,10-d,y*3);
      }
    }else{
      paint(c,cold?'vb_vfx_coolant_mist':'vb_vfx_pressure_puff',age,-9,0);
    }
    c.restore();
    // VeilbreakFX owns the line from the actual launcher to these heads.
    return !wire;
  }
  function behind(c,s,stage,view={}){
    if(muted(view)||s.phase!=='fight')return;
    if(shores.has(stage)){
      // Fixed scenery, including when a large opponent zooms the actors out.
      const z=1/(view.zoom||1);
      for(let i=0;i<3;i++){
        const age=Math.floor(((s.frame+i*47)%137)/2);
        if(age<12)paint(c,'vb_vfx_salt_spray',age,(158+453*i)*z,568-(68+18*i)*z,view,i===2?-1:1,z);
      }
    }
    for(const p of [s.a,s.b]){
      const a=p.attack;
      if(a?.def.kind!=='recover'||p.f.combat.resource.kind!=='heat')continue;
      const age=Math.floor((a.t-a.def.startup)/2);
      if(age<0||age>=10)continue;
      const box=root.CQCCombat048Pass8.box(p);
      paint(c,'vb_vfx_heat_vent',age,p.x-p.face*.35*box.w,box.y+box.h*.35,view,p.face,scale(view));
    }
  }
  function device(c,t,w,h,age,tail,view={}){
    if(muted(view)||(!tail&&(t.dead||t.age<t.arm)))return;
    const id=t.def.asset_id;
    if(id==='vb_prop_signal_relay'){
      if(tail)paint(c,'vb_vfx_relay_cut',age,t.x+.26*w,t.y-.27*h,view);
      else paint(c,'vb_vfx_signal_pulse',age%60,t.x,t.y-.6*h,view);
    }else if(!tail&&id==='vb_prop_ground_probe'){
      paint(c,'vb_vfx_electric_contact',age,t.x,t.y-.29*h,view,1,w*.88/44);
    }else if(!tail&&id==='vb_prop_reflector_lure'){
      paint(c,'vb_vfx_reflector_flash',age,t.x+.27*w,t.y-.8*h,view);
    }
  }
  // An unlabelled counter ring is the actual intercepted round in Pass8.
  // Leave the labelled parry and throw escape to their illustrated cels.
  function intercept(c,f,age,z){
    const t=(age+.5)/8,d=4+22*(1-(1-t)**2);
    c.save();c.translate(f.x,f.y);c.scale(z,z);c.globalAlpha*=.82*(1-t*t);
    for(const side of [-1,1]){
      c.save();c.scale(side,side);c.translate(d,-d*.4);c.rotate(-.8*t);
      shape(c,ink,-4,-4,4,-4,8,-1,4,4,-4,4,-1,0);
      shape(c,steel,-2,-3,4,-3,6,0,3,2,-2,2,1,-1);
      stroke(c,brass,1.65,-4,-3,-1,0,-4,3);
      c.restore();
    }
    c.restore();
  }

  // Use Pass8's swept contact before removal. The attacker may have
  // switched commands or left the field by the next paint.
  function residue(c,hit,tag,age,z){
    const t=(age+.5)/8;
    c.save();c.translate(hit.x,hit.y);c.scale(-hit.face*z,z);
    c.globalAlpha*=.85*(1-t*t);c.lineCap='round';
    if(tag==='recon'){
      for(const sign of [-1,1]){
        const y=sign*(6+12*t);
        stroke(c,mint,1.8,1,y*.55,5,y,13,y);
        oval(c,brass,16,y,1.5,1.5);
      }
    }else if(tag==='wire'){
      const d=7+11*t;
      stroke(c,steel,2.4,d,-10,d+4,-4,d+4,4,d,10);
      stroke(c,brass,1.6,d-9,-6,d-4,0,d-9,6);
    }else if(tag==='impact'||tag==='tranq'){
      // Brief vapour escaping a seal, or a finer dart hiss.
      const dart=tag==='tranq',length=dart?16:27;
      for(let i=0;i<(dart?3:5);i++){
        const d=length*(.25+t)*(.6+i*.11),y=(i-1.6)*d*.32-8*t;
        oval(c,dart?'#8bdfb988':'#c6e5ec73',d,y,dart?2:3+t*4,dart?1:2+t*3);
      }
      stroke(c,dart?mint:ice,1.4,length*t,1,length*(t+.25),-1-3*t);
    }else{
      const rifle=tag==='precision';
      for(let i=0;i<4;i++){
        const d=(rifle?31:21)*(.22+t)*(.64+.25*(i%2));
        const y=d*(i-1.5)*.51+10*t*t;
        stroke(c,i%2?steel:rifle?ice:brass,1.55,d,y,d-6*(1-t),y-(i-1.5)*2);
      }
    }
    c.restore();
  }
  // Lock to the struck plate once. Recoil cannot drag sparks with the target.
  const contacts=new WeakMap();
  function impacts(c,s,view={}){
    if(muted(view))return;
    let budget=6;
    for(let i=s.fx.length-1;i>=Math.max(0,s.fx.length-16)&&budget;i--){
      const f=s.fx[i],age=f.max-f.t;
      if(age<0||age>=8)continue;
      if(f.kind==='ring'&&f.tag==='counter'&&!f.text){
        intercept(c,f,age,scale(view));budget--;continue;
      }
      if(f.kind!=='hit'&&f.kind!=='guard')continue;
      const hit=root.CQC_IMPACTS?.point(f);
      if(hit?.projectile&&f.kind==='hit'&&!hit.metal&&hit.kind!=='armour'&&hit.kind!=='reactive'&&
         ['ballistic','precision','impact','tranq','wire','recon'].includes(f.tag)){
        residue(c,hit,f.tag,age,scale(view));budget--;continue;
      }
      const electric=f.tag==='electric';
      if(!electric&&!(hit?.projectile&&hit.metal)&&!['ballistic','precision','rail','rocket','blade','impact'].includes(f.tag))continue;
      let point=hit?{x:hit.x,face:-hit.face}:contacts.get(f);
      if(!point){
        let x=f.x,face=1;
        const p=Math.abs(s.a.x-x)<.01?s.a:Math.abs(s.b.x-x)<.01?s.b:null;
        if(p){
          face=Math.sign((p===s.a?s.b:s.a).x-p.x)||p.face;
          if(p.f.visual?.kind==='machine')x+=face*(root.VeilbreakSpace?.shape(p)?.radius||0);
        }
        point={x,face};contacts.set(f,point);
      }
      if(paint(c,electric?'vb_vfx_electric_contact':'vb_vfx_metal_impact',age,point.x,hit?.y??f.y,view,point.face,scale(view)))budget--;
    }
  }
  root.VeilbreakFlight=Object.freeze({tracks,widths,paint,body,trail,mount,behind,device,impacts,phaseCue,actor});
})(globalThis);
