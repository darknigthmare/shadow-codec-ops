/* Command feedback for the nine fixed emitters. Coordinates refer to the
 * original projected nodes and indicator lights, in percent of the art.
 * The display reads the attack clock and never schedules a second event. */
(function(root){
  'use strict';
  const projectors={
    patriot_jd_authored_vr:'jd',patriot_gw_authored_vr:'gw',patriot_tj_authored_vr:'tj',
    patriot_tr_authored_vr:'tr',patriot_al_authored_vr:'al'
  };
  // Lens centre, lens radius, colour and travel of the collar into its seat.
  const pods={
    reptile_pod_pw2010:[26.5,19.5,5,'#ff5531',3.4],
    avian_pod_pw2010:[28,62,5.6,'#ff7053',2],
    arthropod_pod_pw2010:[28.5,19,6,'#ff3427',4.5],
    mammal_pod_pw2010:[71,55,14,'#ffad66',0]
  };
  // First path, paths in use, direction and pressure. Draw the contact
  // even when a projectile or a mark lasts exactly one simulation tick.
  const patterns={
    light:[1,1,1,.48],heavy:[0,3,1,.88],low:[2,2,1,.68],throw:[3,2,-1,.80],
    special:[4,3,1,.72],specialDown:[2,4,-1,.62],specialForward:[1,2,1,.94],
    specialBack:[0,4,-1,.76],super:[0,5,1,1],utility:[4,5,-1,.38]
  };
  function prepare(id,p){
    if(!p.animationActive||!p.versusMove||!p.attackPhase||!Object.hasOwn(patterns,p.moveSlot)||
      p.hit||p.ko||p.defeated||p.flags?.part0Destroyed||p.channels?.collapse>0)return p;
    const shape=projectors[id],pod=pods[id];
    if(!shape&&!pod)return p;
    const [first,count,direction,pressure]=patterns[p.moveSlot];
    const t=Math.max(0,Math.min(1,p.phaseProgress||0)),ramp=t*t*(3-2*t);
    const start=p.attackPhase==='startup',end=p.attackPhase==='recovery';
    const load=start?ramp:end?1-ramp:1;
    const phase=start?.62*ramp:end?.76+.24*ramp:.62+.14*ramp;
    const progress=direction===1?phase:1-phase;
    const signal={first,count,pressure,load,progress,shape,pod,face:p.face};
    if(shape||!pod[4])return {...p,signal};
    // The top ring can retract into the cylinder. Never lift it into open
    // air or shear the continuous shell of the fourth, spherical pod.
    const joints={top_cap:{y:-pod[4]*pressure*load}};
    return {...p,signal,support:{id,joints},channels:{...p.channels,podCapLift:0}};
  }
  const nodes={
    jd:[[50,12],[89,42],[75,85],[26,85],[11,42]],
    tj:[[50,13],[89,31],[89,69],[50,86],[11,69],[11,31]],
    al:[[50,9],[85,23],[90,45],[10,45],[15,23]]
  };
  const tau=Math.PI*2;
  function paint(c,def,state,parts){
    const s=state.signal,id=def.id;
    if(!s?.load)return;
    const p=parts.pose(def,state).get(s.pod?'casing':'network_projection');
    if(!p?.visible||p.opacity<=0)return;
    const color=s.pod?s.pod[3]:'#b7ff99';
    c.save();
    try{
      c.transform(...p.matrix);
      if(s.pod)c.translate(0,def.parts.find(part=>part.id==='casing').offset[1]-122.5);
      c.scale(p.rect[2]*p.imageScale/100,s.pod?2.45:p.rect[3]*p.imageScale/100);
      c.translate(-50,-50);
      c.globalAlpha*=p.opacity*s.load;
      c.lineCap='round';c.lineJoin='round';
      function arc(x,y,r,width=1,angle=0,length=tau){
        c.beginPath();c.arc(x,y,r,angle,angle+length);c.lineWidth=width;c.stroke();
      }
      function dot(x,y,r){
        const glow=c.createRadialGradient(x,y,0,x,y,r);
        glow.addColorStop(0,'#fffae9');glow.addColorStop(.24,color);
        glow.addColorStop(1,color+'00');
        c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
      }
      function route(a,b,t){
        const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
        c.beginPath();c.moveTo(...a);c.lineTo(x,y);c.lineWidth=.85;c.stroke();
        dot(x,y,2.4+s.pressure*2.7);
      }
      c.strokeStyle=color;
      const {load,pressure,shape,progress,first,count}=s;
      if(s.pod){
        const [u,v,r]=s.pod;
        dot(u,v,r*(1.15+.68*pressure));
        for(let i=0;i<count;i++){
          const angle=(first+i)*tau/5+progress*.9;
          arc(u,v,r*(.75+.29*progress),.7+pressure*.54,angle,tau*.135);
        }
        if(id==='reptile_pod_pw2010'){
          for(const y of [8,74])for(let i=-1;i<=1;i++)route([50,y+2*i],[50+13*pressure,y+2*i],progress);
        }else if(id==='avian_pod_pw2010'){
          for(let i=0;i<5;i++)dot(66-i,12+i*7,1.3+2*(1-Math.abs(i-progress*4)/4));
        }else if(id==='arthropod_pod_pw2010'){
          for(const y of [8,76])for(const x of [28,60,82])dot(x,y,2+pressure*4*load);
        }else{
          for(let i=0;i<5;i++)route([6+10*i,56+i],[6+10*i,56+i-6*pressure],Math.abs(Math.sin(progress*3+i)));
        }
        return;
      }
      for(let i=0;i<count;i++){
        const k=(i+first)%5;
        if(shape==='gw'){
          const y=26+k*12,w=39-6*progress;
          const path=[[50,y-10],[50+w,y],[50,y+10],[50-w,y],[50,y-10]];
          const side=Math.floor(progress*3.999);
          route(path[side],path[side+1],progress*4-side);
        }else if(shape==='tr'){
          arc(50,50,21+15*progress,1+pressure*1.6,k*tau/5+.45*progress,tau*.12);
        }else{
          const points=nodes[shape],j=s.face===-1?(points.length-k)%points.length:k;
          const b=points[j];
          if(shape==='al'){
            const joint=[50,b[1]+18];
            route([50,83],joint,Math.min(1,progress*2));route(joint,b,Math.max(0,progress*2-1));
          }else if(shape==='tj'){
            route(points[(j+2)%points.length],b,progress);
          }else route([50,54],b,progress);
          arc(b[0],b[1],3+load*pressure*4,.85);
        }
      }
      if(shape!=='al')arc(50,shape==='jd'?54:50,5+pressure*load*13,.72+pressure);
    }finally{c.restore();}
  }
  root.CQC_MACHINES_SIGNAUX=Object.freeze({prepare,paint});
})(globalThis);
