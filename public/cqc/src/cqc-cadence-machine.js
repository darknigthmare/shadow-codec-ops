/* Archive combat cells. All measurements use the source facing right at
 * height 200. Only the original atlas is sampled. Walking, simulation and
 * the timing of weapon sockets belong to their existing renderers. */
(function(root){
  'use strict';
  const shelves=new Map();
  const deg=Math.PI/180;
  const limit=(v,m)=>Math.max(-m,Math.min(m,v));
  function register(sheets,append=false){
    if(!append){
      for(const entry of sheets)shelves.set(entry[0],entry);
      return;
    }
    // A supplement may only extend known sheets. Validate the entire
    // batch before exposing any new hinge or changing a loaded array.
    const pending=new Map();
    for(const [sha,kind,...rows] of sheets){
      const current=shelves.get(sha);
      if(!current||kind!==current[1]||pending.has(sha)||!rows.length)return false;
      const next=current.slice();
      for(const row of rows){
        for(let i=2;i<next.length;i++){
          const [x,y,w,h]=next[i];
          if(x===row[0]&&y===row[1]&&w===row[2]&&h===row[3])return false;
        }
        next.push(row);
      }
      pending.set(sha,next);
    }
    for(const [sha,entry] of pending)shelves.set(sha,entry);
    return true;
  }
  function lookup(frame,kind){
    const sheet=shelves.get(frame.sha256);
    if(!sheet||kind!==sheet[1])return;
    const [x,y,w,h]=frame.rect;
    for(let i=2;i<sheet.length;i++){
      const row=sheet[i];
      if(row[0]===x&&row[1]===y&&row[2]===w&&row[3]===h)return row;
    }
  }
  function pivot(c,x,y,angle,down=0){
    c.translate(x,y+down);c.rotate(angle);c.translate(-x,-y);
  }

  // The cut follows negative space between supports and crosses the dark
  // collars. Only the material under a bearing needs an overlap. The pose
  // on the ground side of this line never inherits the chassis transform.
  function divide(c,line,lower,x,y,r,angle,down){
    const edge=lower?204:-4,si=Math.sin(angle),co=Math.cos(angle)-1;
    c.beginPath();c.moveTo(line[0]-3,edge);
    function edgePoint(u,v){
      // Project every end of the contact span. A long straight seam
      // can run from a support far into the air below a barrel.
      const k=Math.max(0,Math.min(1,(r+10-Math.abs(u-x))*.125));
      const dx=lower?k*((u-x)*co-(v-y)*si):0;
      const dy=lower?k*((u-x)*si+(v-y)*co+down-1.5):k*.42;
      c.lineTo(u+dx,v+dy);
    }
    const ends=[x-r-10,x-r-2,x+r+2,x+r+10];
    edgePoint(line[0]-3,line[1]);
    for(let i=0;i<line.length;i+=2){
      const u=line[i],v=line[i+1];
      if(i){
        const prev=line[i-2],height=line[i-1];
        for(const t of ends){
          if(prev<t&&t<u)edgePoint(t,height+(v-height)*(t-prev)/(u-prev));
        }
      }
      edgePoint(u,v);
    }
    edgePoint(line.at(-2)+3,line.at(-1));
    c.lineTo(line.at(-2)+3,edge);c.closePath();c.clip();
  }
  // Directions describe full branches outside the mount. The end of a
  // branch is always a free edge, so a tool moves with its housing.
  function cut(c,p,left,right,lap){
    const [side,x,y,a,b]=p;
    if(side===3){
      // A sloping mount passes above a tail boom or behind a collar.
      // Both tips stay complete. Overlap occurs only inside the joint.
      const edge=p[7];
      c.moveTo(a,-2);
      for(let j=0;j<edge.length;j+=2){
        c.lineTo(edge[j],edge[j+1]+(Math.abs(edge[j]-x)<p[5]+6?lap:0));
      }
      c.lineTo(b,-2);c.closePath();
      return;
    }
    // Only the collar may reach back into the parent. Extending an
    // entire rectangle would pick up a second fingertip or barrel.
    const top=side===2,centre=top?x:y;
    const lo=Math.max(a,centre-p[5]-1),hi=Math.min(b,centre+p[5]+1);
    if(top){
      c.moveTo(a,-2);c.lineTo(a,y);
      c.lineTo(lo,y);c.lineTo(lo,y+lap);c.lineTo(hi,y+lap);c.lineTo(hi,y);
      c.lineTo(b,y);c.lineTo(b,-2);
    }else{
      const edge=side>0?right:left,inner=x-side*lap;
      c.moveTo(edge,a);c.lineTo(x,a);
      c.lineTo(x,lo);c.lineTo(inner,lo);c.lineTo(inner,hi);c.lineTo(x,hi);
      c.lineTo(x,b);c.lineTo(edge,b);
    }
    c.closePath();
  }
  function belongs(p,lens){
    const [side,x,y,a,b]=p,[u,v]=lens;
    if(side>=2)return v<=y&&u>=a&&u<=b;
    return (u-x)*side>=0&&v>=a&&v<=b;
  }
  function layer(c,draw){
    c.save();
    try{draw();}finally{c.restore();}
  }
  // Turn the actual glass inside its dark bezel, without a glow overlay.
  function sight(c,lens,drive,sample){
    const [x,y,r]=lens;
    layer(c,()=>{
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
      pivot(c,x,y,limit(drive*deg*3.4,.62));
      sample();
    });
  }

  // On these three drawings the optic or front limb reaches its own
  // stop as the hull bottoms out. Do not retime a working accessory.
  const stops=new Map([
    ['607036135a44691b11c4b5b74bb36e020b471a2a689b486ba6a601ca630d2d7d',[558,54,414,405,'heavy','startup']],
    ['f09832d1c0f06194eae519e5874dee27b6feb622530efdc3aeebf0f8661ba015',[39,948,291,268,'heavy','recovery']],
    ['922614d9c5b5748a82ef82714a4e8d0add5775df6d870654f96b1b7859ab962a',[564,162,411,259,'throw','recovery']]
  ]);
  function paint(c,{frame,model,velocity,sample,uid,pose,spread}={}){
    if(frame?.rect?.length!==4||!model||!velocity||typeof sample!=='function')return false;
    const row=lookup(frame,model.kind);
    if(!row)return false;
    const {tilt=0,arm=0,nod=0,drop=0}=velocity;
    if(!tilt&&!arm&&!nod&&!drop)return false;
    const {kind,width}=model,free=row[7][0]===null;
    const x=row[4],y=row[5],r=row[6],line=row[7],lens=row[8];
    const left=98-width/2,right=102+width/2;
    const seated=kind==='wheel',animal=kind==='fauna';
    const load=free ? .47 : seated ? .73 : animal ? .9 : .67;
    const cap=(free?1.26:seated?2.36:3.26)/Math.max(14,r);
    const stop=pose?.versusMove?.kind==='melee'&&!pose.cadenceCore&&stops.get(frame.sha256);
    const fitted=stop&&stop[4]===pose.moveSlot&&stop[5]===pose.attackPhase&&
      stop[0]===row[0]&&stop[1]===row[1]&&stop[2]===row[2]&&stop[3]===row[3];
    const fixed=fitted||!lens.length&&row.length===9&&(free||seated||animal||kind==='metal');
    const raw=deg*(tilt+(free ? .15*arm : 0))*load;
    // A single saddle on a walker or talon has no lens or tool to
    // show the launch. Give it headroom on either side of peak pitch.
    const launched=pose?.impact?.key==='lift'&&!lens.length&&row.length===9&&
      (kind==='talon'||kind==='walker');
    const impulse=(kind==='eye'||launched)&&pose?.hit&&pose.impact;
    const pitch=(fixed||impulse)&&spread?spread(raw,cap,deg*load,free?'air':null,uid,pose):limit(raw,cap);
    const compression=free?0:drop*(seated ? .28 : animal ? .64 : .52);
    if(!free)layer(c,()=>{
      divide(c,line,true,x,y,r,pitch,compression);
      sample(false,true);
    });
    layer(c,()=>{
      if(free){
        // A one-piece silhouette rolls onto the low point of its own rim.
        // Keep that point on the source baseline, even on a broad chassis.
        const si=Math.sin(pitch),co=Math.cos(pitch);
        let bottom=-Infinity;
        for(let i=1;i<line.length;i+=2){
          bottom=Math.max(bottom,(line[i]-x)*si+(line[i+1]-y)*co);
        }
        pivot(c,x,y,pitch,-bottom);
      }else pivot(c,x,y,pitch,compression);
      layer(c,()=>{
        let eye=!!lens.length;
        if(!free)divide(c,line,false,x,y,r,pitch,compression);
        if(row.length>9){
          c.beginPath();c.rect(left,-4,right-left,210);
          for(let j=9;j<row.length;j++){
            const part=row[j];
            cut(c,part,left,right,-1.08);
            if(eye&&belongs(part,lens))eye=false;
          }
          c.clip('evenodd');
        }
        sample(false,false,false,'T');
        if(eye)sight(c,lens,arm-nod,sample);
      });

      for(let j=9;j<row.length;j++){
        const part=row[j],[side,u,v,,,radius,reach]=part;
        const mast=side===3&&kind==='rotor';
        const travel=mast ? .43*nod-.1*tilt :
          side>=2 ? nod-.23*tilt : side*(arm*.67-.29*tilt)+nod*.15;
        const turn=limit(deg*travel,Math.min(.168,2.4/radius,(mast?5:12)/reach));
        layer(c,()=>{
          const tube=part.length===8&&side===1;
          if(tube){
            // Recoil is a slide along the measured barrel axis. Never turn
            // the muzzle away from the tube, even when the body pitches.
            const slide=-Math.min(4.2,reach*.1,.3*Math.max(0,-arm)+.1*Math.max(0,-tilt));
            c.translate(slide,slide*part[7]/100);
          }else pivot(c,u,v,turn);
          c.beginPath();cut(c,part,left,right,tube ? .36 : .52+Math.abs(turn)*radius);
          c.clip();sample(false,false,false,String(j-9));
          if(lens.length&&belongs(part,lens))sight(c,lens,arm-nod,sample);
        });
      }
    });
    return true;
  }
  root.CQC_CADENCE_MACHINE=Object.freeze({register,paint});
})(globalThis);
