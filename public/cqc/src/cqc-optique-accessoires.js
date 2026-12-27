/* Secondary motion on the painted actor, before material, shadow and reflection
 * passes. Every attachment is scoped to one incarnation, costume and stance. */
(function(root) {
  'use strict';
  const bindings=new Map();
  // Coordinates use the occupied silhouette, facing right, in hundredths.
  // A knot fixes the inner end of a horizontal ribbon. A drop fixes the
  // upper end of a hanging piece and feathers the edge next to the arm/leg.
  function bind(uid,costume,kind,part){
    const key=uid+':'+costume;
    if(!bindings.has(key))bindings.set(key,[]);
    bindings.get(key).push(Object.freeze({kind,...part}));
  }
  function ribbon(uid,costume,anchor,walk=0,limit=20){
    bind(uid,costume,'ribbon',{anchor,walk,limit});
  }
  function drop(uid,costume,kind,top,bottom,inside,outside=-6){
    bind(uid,costume,kind,{top,bottom,inside,outside});
  }
  for(const [uid,idle,walk] of [
    ['core__snake',46,47],['core__solid',38,37],['core__old_snake',32,44],
    ['core__snake_mpo',35,39],['core__snake_pw',29,30],['core__snake_mgs2',38,39],
    ['core__snake_gb',44,40],['core__snake_acid',31,38],['core__snake_acid2',37,44],
    ['archive__snake_mobile',34,44],['archive__snake_acid_mobile',37,43],
    ['archive__snake_vr',39,39],['archive__naked_delta',30,37],
    ['core__snake_mg2',38,45],['archive__snake_tts',30,42]
  ])ribbon(uid,'original',idle,walk);
  ribbon('core__snake_pw','official--miller-uniform',34);
  for(const uid of ['archive__old_snake_touch','archive__snake_mobile','archive__snake_acid_mobile',
    'archive__snake_tts','archive__snake_vr','core__snake_acid2',
    'npc53__old_snake_mpo_plus'])ribbon(uid,'oc-survive-archive',31);

  for(const [uid,top,bottom,inside] of [
    ['archive__raging_beauty',12,42,18],['roster50__ellen_mg1',14,47,19],
    ['completion__sophie_ndram',11,44,27],['archive__jennifer_sr',9,27,19],
    ['roster50__alice_acid',18,60,15]
  ])drop(uid,'original','hair',top,bottom,inside);
  for(const [uid,id,top,bottom,inside] of [
    ['roster51__liquid_tts','original',55,79,21],
    ['roster50__kaz_mgsv','original',50,80,19],
    ['roster50__codetalker_mgsv','original',51,83,17],
    ['core__liquid','official--manteau-ouvert',51,79,20],
    ['core__snake_mgs2','official--poncho-intro',39,79,25],
    ['core__solidus','official--cape-avant-blessure',38,84,24],
    ['core__vamp_mgs4','official--long-coat',56,95,21],
    ['roster51__boss_delta','official--poncho',38,77,22],
    ['completion__big_boss_epilogue','oc-survive-archive',52,80,19],
    ['core__liquid_ocelot','oc-survive-archive',50,78,19]
  ])drop(uid,id,'hem',top,bottom,inside);
  // Selected fur costumes have a hanging brush behind the rear leg. They
  // are intentionally separate from variants with a weapon in this region.
  for(const uid of ['archive__old_snake_touch','archive__raiden_rising_proto','archive__raiden_vr',
    'archive__snake_acid_mobile','archive__snake_mobile','archive__snake_nes','archive__snake_tts',
    'archive__snake_vr','completion44__werewolf_pmc_44','completion__big_boss_epilogue',
    'completion__eva_mpo','core__bigboss_mg1','core__bigboss_mg2','core__liquid_ocelot',
    'core__ocelot','core__raiden_mgs2','core__snake_acid2','core__snake_gb','core__snake_gz',
    'core__snake_mg1','core__snake_mg2','core__snake_mpo','core__snake_pw','core__snake_sr',
    'npc53__old_snake_mpo_plus','roster50__miller_mg2','roster50__otacon_mgs1',
    'roster50__otacon_mgs4','roster50__otacon_mobile','roster51__eva_delta',
    'roster51__meryl_tts','roster51__miller_mgs1','roster51__ocelot_delta',
    'roster51__otacon_tts','roster51__wolf_tts',
    'core__amanda_pw','core__campbell_mpo','core__ed_mgs4','core__firetrooper',
    'core__fox_mg2','core__hawk','core__john_sr','core__jonathan_mpo',
    'core__jungle_evil','core__kaz_pw','core__monsoon','core__nick_sr','core__null_mpo',
    'core__olga_ninja','core__python_mpo','core__raikov_mgs3','core__redblaster_mg2',
    'core__runner_mg2','core__teliko','core__venus'])
    drop(uid,'oc-furry-archive','tail',51,87,23);

  // Veilbreak uses the selected sprite path, including the service outfit.
  const vb=(id,suit,kind,top,bottom,inside,outside)=>drop('oc__vb_'+id,'vb_'+id+'_'+suit,kind,top,bottom,inside,outside);
  for(const suit of ['service','extraction','after_contract','gala','retro','chassis','derive','revenant']){
    if(suit!=='after_contract')vb('blind_ledger',suit,'hem',54,77,21);
    if(suit!=='revenant')vb('morrow_6',suit,'sash',49,79,60,43);
  }
  for(const suit of ['service','gala','extraction','after_contract','retro'])
    vb('switchback',suit,'hair',4,15,42,13);
  for(const suit of ['derive','chassis'])ribbon('oc__vb_switchback','vb_switchback_'+suit,34,0,29);
  vb('switchback','revenant','hair',17,39,22);
  vb('stillwell','derive','hem',48,78,20);
  vb('latch','derive','hem',48,67,16);
  vb('breakwater','derive','sash',55,83,55,33);
  vb('pale_current','derive','sash',48,76,68,46);
  vb('redline','derive','sash',43,67,103,79);

  const catalogue=Object.freeze(Array.from(bindings,([key,parts])=>Object.freeze({key,parts:Object.freeze(parts)})));
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  // Characteristic period in frames, maximum deflection in body heights
  // and propagation delay from attachment to tip.
  const cloth={ribbon:[41,.031,7],hair:[58,.014,5],hem:[93,.018,10],sash:[54,.021,8],tail:[76,.021,9]};
  const wind={storm:-1,rain:-.64,spray:-.7,dust:.66,sand:.81,snow:.43,petals:.4,ash:.3,embers:.22};
  function sway(part,t,info,weather,h){
    const {state,actor:p,face}=info;
    const [period,range,lag]=cloth[part.kind],frame=state.frame-t*lag;
    const gust=wind[weather]||0;
    const phase=frame*2*Math.PI/period+(p.slot||0)*1.6;
    const localAir=clamp(gust*(.78+.22*Math.sin(frame*.047))-(p.vx||0)*.086,-1.5,1.5);
    const age=frame-p.lastHit;
    const kick=age>=0&&age<54?Math.sin(age*.31)*Math.exp(-age/19)*smooth((54-age)/8):0;
    const gravity=clamp((p.vy||0)*.045,-.55,.55);
    const flutter=(.36+.5*Math.abs(localAir))*(Math.sin(phase)+.22*Math.sin(phase*1.87));
    const drive=part.kind==='ribbon'?flutter+kick-gravity+localAir*face*.35:
      (flutter+kick-gravity*.22)*face+localAir*.78;
    return h*range*clamp(drive,-1.5,1.5)*t*t*(1.5-.5*t);
  }
  function partsFor(info){
    if(!info?.actor||info.machine||info.view?.reducedMotion||!Number.isFinite(info.state?.frame))return;
    const {fighter:f,actor:p,nativePose:pose}=info;
    if(!f?.uid||p.life<=0||p.buffs?.cloak||info.height<45)return;
    let costume=f.costume||'original';
    if(f.uid.startsWith('oc__vb_')){
      // The service PNG has no suffix. A non-null cell is another drawing.
      if(pose||!info.costume||p.attack||p.hit||p.crouch)return;
      costume=info.costume.split('/').pop().replace(/\.[^.]+$/,'');
      if(costume===f.id)costume+='_service';
    }else{
      // Versus passes nativePose only for the regular combat renderer.
      if(!pose||pose.ko||pose.hit||pose.jump||pose.guard||pose.crouch||pose.getup||
        pose.animationActive||pose.attack||pose.moveSlot)return;
    }
    return bindings.get(f.uid+':'+costume);
  }

  // One-dimensional inverse resampling per fibre, using premultiplied alpha.
  // The pivot, centre of the body and feet stay byte-identical. No second
  // unwarped copy is left behind, including on fractional displacements.
  let scratch=new Uint8ClampedArray(0);
  function paint(ctx,info,scene,settings){
    if(!settings?.accessories)return 0;
    const parts=partsFor(info);
    if(!parts)return 0;
    const walk=!!info.nativePose?.walk;
    if(walk&&!parts.some(p=>p.walk))return 0;
    const {x,y,height,face}=info;
    if(!Number.isFinite(x+y+height)||Math.abs(face)!==1)return 0;
    const span=Math.max(height*.84,(info.width||0)*.81);
    const l=Math.max(0,Math.floor(x-span)),r=Math.min(ctx.canvas.width,Math.ceil(x+span));
    const u=Math.max(0,Math.floor(y-1.28*height)),v=Math.min(ctx.canvas.height,Math.ceil(y+height*.18));
    const w=r-l,h=v-u;
    if(w<12||h<32)return 0;
    let image;
    try{image=ctx.getImageData(l,u,w,h);}catch{return 0;}
    const data=image.data;
    let left=w,right=-1,top=h,bottom=-1;
    for(let row=0;row<h;row++){
      let a=0,b=w-1;
      while(a<w&&data[(row*w+a)*4+3]<38)a++;
      if(a===w)continue;
      while(b>a&&data[(row*w+b)*4+3]<38)b--;
      top=Math.min(top,row);bottom=row;left=Math.min(left,a);right=Math.max(right,b);
    }
    // A clipped silhouette would put the attachment at the wrong place.
    const W=right-left+1,H=bottom-top+1;
    if(left<2||right>=w-2||top<2||bottom>=h-2||W<14||H<40)return 0;
    const X=n=>Math.round((face===1?left:right)+n*.01*W*face);
    const Y=n=>Math.round(top+n*.01*H);
    let changed=0;
    for(const part of parts){
      const ribbon=part.kind==='ribbon';
      const anchor=ribbon?X(walk?part.walk:part.anchor):Y(part.top);
      let tip=ribbon?X(0):Y(part.bottom);
      const edgeA=ribbon?top-Math.ceil(.055*H):X(part.outside);
      const edgeB=ribbon?Y(part.limit):X(part.inside);
      const low=Math.max(1,Math.min(edgeA,edgeB));
      const end=Math.min((ribbon?h:w)-2,Math.max(edgeA,edgeB));
      if(ribbon){
        // Fingers, packs and shoulders can be wider than the knot, especially
        // on a walk. Start flexion at the actual free end, not the canvas edge.
        search:while(tip!==anchor){
          for(let row=top;row<end;row++)if(data[(row*w+tip)*4+3]>58)break search;
          tip+=face;
        }
      }
      if(end-low<4||Math.abs(tip-anchor)<4)continue;
      if(scratch.length<(end-low+1)*4)scratch=new Uint8ClampedArray((end-low+1)*4);
      const sign=Math.sign(tip-anchor);
      for(let d=anchor+sign;d!==tip+sign;d+=sign){
        let high=end;
        // Stop at the transparent gap separating a streamer from the shoulder.
        if(ribbon)while(high>low&&data[(high*w+d)*4+3]>8)high--;
        const size=high-low+1;
        if(size<5)continue;
        const t=(d-anchor)/(tip-anchor);
        const limit=Math.min(size*.15,Math.abs(tip-anchor)*.18);
        const delta=clamp(sway(part,t,info,scene.weather,H),-limit,limit);
        if(Math.abs(delta)<.07)continue;
        const start=ribbon?(low*w+d)*4:(d*w+low)*4,step=ribbon?4*w:4;
        for(let i=0;i<size;i++){
          const j=start+i*step;
          scratch[i*4]=data[j];scratch[i*4+1]=data[j+1];
          scratch[i*4+2]=data[j+2];scratch[i*4+3]=data[j+3];
        }
        // Where a coat joins a leg or a ribbon meets the shoulder the
        // fabric is restrained. Free ends surrounded by air can travel.
        const inner=ribbon||face===1?size-1:0;
        const both=part.outside>0||ribbon;
        const fade=ribbon?1:smooth((1-t)*5);
        for(let i=1;i<size-1;i++){
          const margin=Math.abs(i-inner);
          const lock=smooth(margin/(size*.46))*(both?smooth((size-1-margin)/(size*.26)):1);
          const source=clamp(i-delta*lock*fade,0,size-1.001);
          if(Math.abs(source-i)<.045)continue;
          const a=Math.floor(source),b=(a+1)*4,k=source-a,j=start+i*step;
          const wa=scratch[4*a+3]*(1-k),wb=scratch[b+3]*k,alpha=wa+wb;
          if(!alpha&&!data[j+3])continue;
          for(let c=0;c<3;c++)data[j+c]=alpha?(scratch[4*a+c]*wa+scratch[b+c]*wb)/alpha:0;
          data[j+3]=alpha;
          changed++;
        }
      }
    }
    if(changed)ctx.putImageData(image,l,u);
    return changed;
  }
  root.CQC_OPTIQUE_ACCESSOIRES=Object.freeze({paint,catalogue});
})(globalThis);
