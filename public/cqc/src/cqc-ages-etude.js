/* Autres vies · the gallery samples the same joints as the match.
 * The clock is local to the preview. It never advances combat state. */
(function(root){
  'use strict';
  const hz=1000/60,walk=['walk','passing','stride','passingBack'];
  const names={c:'crouch',g:'guard',i:'idle',a:'attack',w:'walk'};
  const accents={melee:'Contact',recover:'Reprise',observe:'Observation',mobility:'Déplacement',
    mark:'Marquage',trap:'Pose',recallTrap:'Rappel',parry:'Parade',buff:'Renfort',reload:'Recharge',
    heal:'Soin',stationaryMine:'Pose de mine',detonate:'Déclenchement',chaff:'Brouillage'};
  const orders=new Map();
  function choices(uid){
    if(orders.has(uid))return orders.get(uid);
    const list=Object.entries(root.CQC_AGE_MOVES?.[uid]||{}).map(([slot,record])=>{
      const [title,kind,tag,startup,active,recovery,beats,low]=record;
      return {code:'vs.'+slot,slot,title,beats,
        move:{slot,kind,tag,startup,active,recovery,lowProfile:!!low}};
    });
    orders.set(uid,list);
    return list;
  }
  function motion(){
    return {worldX:0,velocityX:0,nativeWorldScale:1,source:'engine-versus-owner'};
  }
  // [drawing, duration in ms, flight tick, label, joint exposures]. A
  // pause at the very first contact deliberately displays the intact ink.
  function command(uid,code,still=false){
    const order=choices(uid).find(o=>o.code===code);
    if(!order)return;
    const {slot,beats,move:m}=order;
    const strike=!still&&m.kind==='melee'&&beats[1]==='a';
    const result=[['idle',310,null,'Prêt']];
    let total=0;
    for(const [i,phase] of ['startup','active','recovery'].entries()){
      const span=m[phase];
      let part,prev=-1;
      for(let t=0;t<span;t++,total++){
        const progress=t/span;
        const late=strike&&phase==='startup'&&progress>=.55;
        const early=strike&&phase==='recovery'&&progress<.42;
        const key=late?'windup':early?'follow':names[beats[i]];
        if(!part||part[0]!==key){
          const title=late?'Armement':early?'Accompagnement':
            i===0?'Préparation':i===1?accents[m.kind]||'Action':'Retour';
          part=[key,0,null,title,[],phase];result.push(part);
          prev=-1;
        }
        const pose={animationActive:true,attack:true,attackPhase:phase,phaseProgress:progress,
          moveSlot:slot,moveKind:m.kind,moveTag:m.tag,versusMove:m,attackTime:total/60};
        const group=root.CQC_CADENCE.timing(pose)?.i;
        if(!still&&group!==prev){
          part[4].push({at:part[1],pose:{...pose,nativeSpriteMotion:motion()}});
          prev=group;
        }
        part[1]+=hz;
      }
    }
    result.push(['idle',330,null,'Fin du geste']);
    return result;
  }
  function breath(uid){
    const period=root.CQC_CADENCE.actor(uid).period;
    const labels=['Inspiration','Montée','Suspension','Expiration','Inspiration','Montée','Suspension','Expiration'];
    return labels.map((label,i)=>{
      const samples=[];
      // Sample at the four-tick exposure boundary of the actual actor.
      for(let k=0;k<period;k++){
        if(k&&(i*period+k)%4)continue;
        samples.push({at:k*hz,pose:{restFrame:i*period+k,nativeSpriteMotion:motion()}});
      }
      return ['idle',period*hz,null,label,samples];
    });
  }
  function study(uid,name,track,code,still){
    if(name==='technique')return command(uid,code,still);
    if(name==='breath')return breath(uid);
    if(still||!['walk','guard','jump','hit','attack'].includes(name))return track;
    return track.map(([key,ms])=>{
      const step=walk.indexOf(key),samples=[];
      if(step>=0){
        ms=6*hz;
        for(let i=0;i<3;i++)samples.push({at:i*2*hz,step,time:(step+i/3+.001)/10,
          pose:{walk:true,nativeSpriteMotion:{...motion(),velocityX:4}}});
      }else if(key==='guard'||key==='crouch'){
        for(let t=0;t<ms;t+=4*hz)samples.push({at:t,pose:{frame:Math.round(t/hz),[key]:true,nativeSpriteMotion:motion()}});
      }else if(key==='jump'){
        // Match the time of flight in Versus. The visual arc stays inside
        // the pane even in the smallest side-by-side comparison.
        ms=34*hz;
        let last=-1;
        for(let n=1;n<=34;n++){
          const pose={jump:true,airSpeed:12.6,airVelocity:12.6*(n/17.5-1),nativeSpriteMotion:motion()};
          const air=root.CQC_ENVOL.sample(uid,pose,1);
          const u=n/35;
          if(air?.at!==last)samples.push({at:(n-1)*hz,pose,air,rise:4*u*(1-u)});
          last=air?.at;
        }
      }else if(key==='hit'){
        ms=18*hz;
        for(let t=0;t<18;t+=2)samples.push({at:t*hz,pose:{hit:true,hitTime:t/60,nativeSpriteMotion:motion()}});
      }
      return [key,ms,null,null,samples];
    });
  }
  const sources=new WeakMap();
  function draw(ctx,uid,c,image,sample){
    if(!sample||!c.sha256)return false;
    let frame=sources.get(c);
    if(!frame){
      frame={file:c.file,sha256:c.sha256,rect:[c.x,c.y,c.w,c.h],pivot:c.pivot,clipPolygon:c.clipPolygon};
      sources.set(c,frame);
    }
    const {pose,step,time,air}=sample;
    const entry={uid,facing:1},selected={index:step??0,frame,action:step!=null?'walk':undefined};
    ctx.save();
    try{
      ctx.translate(c.pivot[0]*c.w,c.pivot[1]*c.h);
      if(step!=null){
        const clip={loop:true,fps:10,frames:Array(4).fill(frame)};
        const gait=root.CQC_CADENCE_MARCHE,load=gait.sample(entry,clip,selected,pose,1,time);
        return load&&gait.paint(ctx,frame,image,1,pose,load,1);
      }
      if(air)return root.CQC_ENVOL.paint(ctx,frame,image,1,pose,air);
      return root.CQC_CADENCE.draw(ctx,entry,selected,image,1,pose);
    }finally{ctx.restore();}
  }
  root.CQC_AGE_STUDY=Object.freeze({choices,command,study,draw});
})(globalThis);
