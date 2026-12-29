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
  function trail(c,q,view={}){
    if(!live(q))return true;
    const {tag,asset_id:id}=q.def,age=q.age-1;
    const cold=id==='vb_proj_coolant_canister',pressure=id==='vb_proj_pressure_capsule';
    const gun=tag==='ballistic'||tag==='precision';
    if(id==='vb_proj_piledriver_round'&&muted(view)){
      // Preserve the flight timer without the spark of the legacy rocket trail.
      if(q.def.fuse){
        c.save();c.translate(q.x,q.y);
        const start=-Math.PI/2,end=start+tau*Math.max(0,1-q.age/q.def.fuse);
        c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.arc(0,0,22,0,tau);c.stroke();
        c.strokeStyle=brass;c.lineWidth=2;c.beginPath();c.arc(0,0,22,start,end);c.stroke();
        c.restore();
      }
      return true;
    }
    if(!gun&&!cold&&!pressure)return view.noFlash===true&&tag==='electric';
    if(muted(view))return true;
    const z=scale(view);
    c.save();orient(c,q,z);
    if(gun){
      const travelled=q.age*Math.hypot(q.vx,q.vy)/z;
      if(!widths[id]){
        const end=Math.min(travelled,tag==='precision'?92:56);
        stroke(c,tag==='precision'?'#dcefffad':'#ffd89cbb',1.75,-end,0,-4,0);
      }
      if(!q.reflections)paint(c,'vb_vfx_muzzle_small',age,-travelled);
    }else{
      paint(c,cold?'vb_vfx_coolant_mist':'vb_vfx_pressure_puff',age,-9,0);
    }
    c.restore();return true;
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
  // Lock to the struck plate once. Recoil cannot drag sparks with the target.
  const contacts=new WeakMap();
  function impacts(c,s,view={}){
    if(muted(view))return;
    let budget=6;
    for(let i=s.fx.length-1;i>=Math.max(0,s.fx.length-16)&&budget;i--){
      const f=s.fx[i],age=f.max-f.t;
      if(age<0||age>=8||(f.kind!=='hit'&&f.kind!=='guard'))continue;
      const electric=f.tag==='electric';
      if(!electric&&!['ballistic','precision','rail','rocket','blade','impact'].includes(f.tag))continue;
      const hit=root.CQC_IMPACTS?.point(f);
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
  root.VeilbreakFlight=Object.freeze({tracks,widths,paint,body,trail,mount,behind,device,impacts});
})(globalThis);
