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
    ['core__snake',46,47],['core__solid',38,37],['core__old_snake',32,62],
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

  // Additional painted fur outfits, grouped by the measured reach of
  // the brush. A raised tip, long train and a row of feathers end in different
  // bands. Short stumps, hard equipment and drawings over a weapon are omitted.
  const fur=(kind,top,bottom,inside,uids)=>{
    for(const uid of uids)drop(uid,'oc-furry-archive',kind,top,bottom,inside);
  };
  drop('archive__gustava_heffner','oc-furry-archive','plume',40,78,25);
  fur('plume',49,84,21,[
    'archive__koppelthorn','archive__screaming_beauty','npc53__morpho_gz','npc53__rodzinski_acid2',
    'npc53__skull_face_gz','npc53__sokolov_mpo','npc53__zero_cipher_tpp','roster50__cecile_pw',
    'roster50__ellen_mg1','roster50__houseman_mgs1','roster50__johnson_mgs2','roster50__madnar_mg1',
    'roster50__mcbride_gb','roster50__mccoy_acid','roster50__mei_mgs1','roster50__sokolov_mgs3',
    'roster51__end_delta','roster51__raven_tts','roster51__sorrow_delta','roster51__sorrow_mgs3'
  ]);
  fur('tail',43,77,24,[
    'archive__arcade_operator','archive__drebin','archive__eli','archive__golab',
    'archive__haven_trooper','archive__johnny_mgs1','archive__man_on_fire','archive__naked_delta',
    'archive__pmc_mgo2','archive__venus_acid2_mobile','completion44__diamond_dogs_scout_44',
    'completion44__msf_soldier_44','completion44__ocelot_unit_soldier_44',
    'completion44__raven_sword_pmc_44','completion44__tengu_soldier_44',
    'completion44__zanzibar_mercenary_44','completion__augustine_eguabon','completion__raikov_mpo',
    'completion__ronald_lensen','core__viper','npc53__bb_acid2','npc53__boss_horse_mgs3',
    'npc53__chico_gz','npc53__chloe_dubois_survive','npc53__consuela_acid2',
    'npc53__dead_cell_mystic_mgs2','npc53__delgado_acid2','npc53__dr_clark_mgs1',
    'npc53__lena_arrow_acid','npc53__lucinda_acid2','npc53__mosquito_tpp','npc53__palitz_gz',
    'npc53__paramedic_mpo','npc53__teliko_mpo','roster50__ames_mgs2','roster50__campbell_gb',
    'roster50__campbell_mg2','roster50__colonel_ai_mgs2','roster50__commander_mobile',
    'roster50__doktor_mgr','roster50__kevin_mgr','roster50__madnar_mg2','roster50__nmani_mgr',
    'roster50__sigint_mgs3','roster50__steve_mg1','roster51__dolzaev_mgr','roster51__fear_delta',
    'roster51__ghost_mpo','roster51__granin_delta','roster51__ocelot_tts','roster51__pain_delta',
    'roster51__paramedic_delta','roster51__pliskin_mgs2','roster51__raikov_delta',
    'roster51__zero_delta'
  ]);
  fur('tail',49,93,26,[
    'archive__big_mama','archive__chico_pw','archive__dhorse','archive__elisa',
    'archive__laughing_beauty','archive__lucy_acid2','archive__miranda_survive',
    'archive__raging_beauty','archive__tretij','archive__weasel_gb',
    'completion44__black_chamber_soldier_44','completion44__navy_seal_44','completion__gary_murray',
    'completion__ocelot_mpo','npc53__adam_prototype_mgs4','npc53__escobar_acid2',
    'npc53__roddy_louiz_acid2','npc53__schmeiser_acid','npc53__tatyana_mgs3',
    'pass19__tracker_survive','roster50__alice_acid','roster50__george_mgr','roster50__meiling_gb',
    'roster50__meiling_mgs4','roster50__naomi_mgs1','roster50__naomi_mgs4','roster50__nastasha_mgs1',
    'roster50__takiyama_acid2','roster51__sigint_delta','roster51__sokolov_delta'
  ]);
  fur('tail',49,86,22,[
    'archive__crying_beauty','archive__dan_survive','archive__dd_mgo3','archive__fox_plus',
    'archive__genome_mgo1','archive__goodluck','archive__gray_fox_mg1','archive__ishmael',
    'archive__jennifer_sr','archive__seth','archive__social_agent',
    'completion44__fox_trooper_mpo_44','completion44__genome_soldier_44',
    'completion44__gurlukovich_merc_44','completion44__xof_trooper_44','completion__dalton_acid2',
    'completion__sophie_ndram','npc53__adam_mgs3','npc53__enrique_survive','npc53__glaz_gz',
    'npc53__hans_davis_acid','npc53__jeff_jones_acid','npc53__joseph_gruen_survive','npc53__kaz_gz',
    'npc53__minette_acid','npc53__paz_gz','npc53__raiden_mpo_plus','npc53__shabani_tpp',
    'npc53__victoria_reed_mobile','npc53__viggo_hach_acid','npc53__zero_mpo',
    'pass19__wanderer_survive','roster50__campbell_mgs1',
    'roster50__campbell_mgs4','roster50__courtney_mgr','roster50__emma_mgs2','roster50__harks_gb',
    'roster50__huey_mgsv','roster50__kasler_mg2','roster50__marv_mg2','roster50__paramedic_mgs3',
    'roster50__rose_mgs2','roster50__rose_mgs4','roster50__schneider_mg1','roster51__general_gb',
    'roster51__grayfox_tts','roster51__guy_savage_delta','roster51__johnny_tts',
    'roster51__liquid_tts','roster51__mantis_tts'
  ]);

  // Long hair and coat hems. The same actor can wear a pack on one sheet
  // and a short jacket or a loose ponytail on another.
  drop('archive__elisa','official--elisa-playable-trousers','hair',8,24,24);
  drop('archive__crying_beauty','oc-tuxedo-archive','hair',11,26,34);
  drop('archive__elisa','oc-tuxedo-archive','hair',9,24,29);
  drop('archive__jennifer_sr','oc-survive-archive','hair',7,23,37,12);
  drop('archive__jennifer_sr','oc-tuxedo-archive','hair',9,29,25);
  drop('archive__raging_beauty','oc-survive-archive','hair',8,39,23);
  drop('archive__raging_beauty','oc-tuxedo-archive','hair',7,40,28);
  drop('completion__eva_mpo','oc-tuxedo-archive','hair',8,20,34,10);
  drop('completion__sophie_ndram','oc-survive-archive','hair',9,34,22);
  drop('completion__sophie_ndram','oc-tuxedo-archive','hair',10,39,26);
  drop('npc53__chloe_dubois_survive','oc-tuxedo-archive','hair',4,19,32,8);
  drop('roster50__alice_acid','oc-survive-archive','hair',19,43,14);
  drop('roster50__alice_acid','oc-tuxedo-archive','hair',17,53,24);
  drop('roster50__ellen_mg1','oc-tuxedo-archive','hair',15,43,18);
  drop('roster50__naomi_mgs1','oc-survive-archive','hair',6,23,27);
  drop('roster51__eva_delta','oc-tuxedo-archive','hair',7,19,28,8);
  drop('archive__big_mama','oc-survive-archive','hem',55,72,29,6);
  drop('archive__raiden_rising_proto','oc-tuxedo-archive','hem',53,79,31,16);
  drop('npc53__escobar_acid2','oc-survive-archive','hem',57,76,21);
  drop('roster50__strangelove_pw','oc-survive-archive','hem',52,81,22);
  drop('roster50__sunny_mgs4','oc-survive-archive','hem',56,74,26,4);
  drop('roster50__takiyama_acid2','oc-survive-archive','hem',50,82,27);
  drop('roster51__wolf_tts','oc-survive-archive','hem',49,69,26);
  drop('roster51__wolf_tts','oc-tuxedo-archive','hem',53,77,18);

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

  // The head moves relative to the stride box. Limits are measured separately
  // for upright guard, low guard and the lifted pose, on both source facings.
  const stances=new Map();
  function stance(key,clip,part){
    if(!stances.has(key))stances.set(key,Object.create(null));
    stances.get(key)[clip]=Object.freeze([Object.freeze(part)]);
  }
  for(const [id,guard,crouch,jump] of [
    ['core__snake',47,49],['core__solid',41,48],
    ['core__old_snake',46,50,48],['core__snake_mpo',44,49,42],
    ['core__snake_pw',38,43,43],['core__snake_mgs2',44,44],
    ['core__snake_gb',47,49],['core__snake_acid',42,51,43],
    ['core__snake_acid2',45,47,45],['archive__snake_mobile',42,49,39],
    ['archive__snake_acid_mobile',42,45,43],['archive__snake_vr',43,51,42],
    ['archive__naked_delta',42,48,38],['core__snake_mg2',39,41,38],
    ['archive__snake_tts',43,48,38]
  ]){
    const key=id+':original',part=bindings.get(key)[0];
    for(const [clip,anchor] of Object.entries({walk:part.walk,guard,crouch,jump})){
      if(anchor)stance(key,clip,{kind:'ribbon',anchor,limit:clip==='crouch'||clip==='jump'?29:20});
    }
  }

  // The service walk has eight drawings. Other sheets reuse odd phases.
  // Keep the pivot of each cel, including when a leg passes in front.
  function stride(id,suit,kind,coords){
    const key='oc__vb_'+id+':vb_'+id+'_'+suit;
    coords.forEach((v,i)=>{
      if(!v)return;
      const clip='walk-'+(i*(coords.length===8?1:2)+1);
      if(kind==='ribbon')stance(key,clip,{kind,anchor:v[0],limit:v[1]});
      else stance(key,clip,{kind,top:v[0],bottom:v[1],inside:v[2],outside:v[3]??-6});
    });
  }
  stride('switchback','service','hair',[
    [4,17,49,27],[4,17,54,30],[4,17,56,22],[4,17,52,16],
    [4,17,49,26],[4,17,54,24],[4,17,54,6],[4,17,48,19]
  ]);
  for(const suit of ['extraction','after_contract','gala','retro']){
    stride('switchback',suit,'hair',[[4,17,48,24],[4,17,54,16],[4,17,48,25],[4,17,49,9]]);
  }
  stride('switchback','chassis','ribbon',[[37,27],[43,28],[35,28],[44,30]]);
  stride('switchback','derive','ribbon',[[38,29],[44,30],[36,29],[41,31]]);
  stride('switchback','revenant','hair',[[17,40,32,12],[16,39,26,1],[16,39,31,9],[17,39,27,3]]);
  stride('blind_ledger','service','hem',[
    [57,74,21],[59,77,32,7],[56,76,45,2],[58,74,33],
    [53,73,28],[57,74,33,1],[58,76,40,5],[58,74,34]
  ]);
  for(const suit of ['extraction','gala','chassis','retro','derive','revenant']){
    stride('blind_ledger',suit,'hem',[[56,71,26,1],[57,75,39,4],[55,71,25,2],[56,74,26]]);
  }
  stride('morrow_6','service','sash',[
    [50,70,44,23],[50,68,46,22],[52,69,46,19],[50,69,39,11],
    [49,69,43,24],[50,69,41,18],[53,69,40,14],[51,68,41,16]
  ]);
  for(const suit of ['extraction','after_contract','gala']){
    stride('morrow_6',suit,'sash',[[53,74,67,48],[55,74,88,68],[53,76,67,47],[54,74,87,68]]);
  }
  stride('redline','derive','sash',[[55,72,29,3],[57,70,29,5],[54,72,28,1],[55,69,33,5]]);
  stride('stillwell','derive','hem',[[57,76,23],[59,74,33,6],[55,74,24],[56,75,25]]);
  const catalogue=Object.freeze(Array.from(bindings,([key,parts])=>Object.freeze({
    key,parts:Object.freeze(parts),poses:Object.freeze(Object.keys(stances.get(key)||{}))
  })));
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  // Characteristic period in frames, maximum deflection in body heights
  // and propagation delay from attachment to tip.
  const cloth={ribbon:[41,.031,7],hair:[58,.014,5],hem:[93,.018,10],sash:[54,.021,8],tail:[76,.021,9],plume:[65,.015,8]};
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
    let costume=f.costume||'original',clip;
    if(f.uid.startsWith('oc__vb_')){
      // Service PNGs have no suffix. Admit only identified walking cels.
      if(!info.costume||p.attack||p.hit||p.crouch)return;
      if(pose){
        if(!/^walk-[1-8]$/.test(pose.phase)||pose.action||pose.defense||pose.mobility)return;
        clip=pose.phase;
      }
      costume=info.costume.split('/').pop().replace(/\.[^.]+$/,'');
      if(costume===f.id)costume+='_service';
    }else{
      // Versus passes nativePose only for the regular combat renderer.
      if(!pose||pose.ko||pose.hit||pose.getup||
        pose.animationActive||pose.attack||pose.moveSlot)return;
      clip=pose.jump?'jump':pose.crouch?'crouch':pose.walk?'walk':pose.guard?'guard':null;
    }
    const key=f.uid+':'+costume;
    return clip?stances.get(key)?.[clip]:bindings.get(key);
  }

  // One-dimensional inverse resampling per fibre, using premultiplied alpha.
  // The pivot, centre of the body and feet stay byte-identical. No second
  // unwarped copy is left behind, including on fractional displacements.
  let scratch=new Uint8ClampedArray(0);
  // Locate the near side of a solid limb or pack across an air gap. Keep
  // one transparent texel between surfaces, even during a large impulse.
  // When the two share an outline there is no invented seam to separate.
  function barrier(size,reverse){
    const first=reverse?size*4-1:3,step=reverse?-4:4;
    let i=0;
    while(i<size&&scratch[first+i*step]<=8)i++;
    if(i>size*.14)return null;
    const start=i;
    while(i<size&&scratch[first+i*step]>8)i++;
    const edge=i;
    if(edge-start<2||edge>size*.65)return null;
    while(i<size&&scratch[first+i*step]<=8)i++;
    return i<size?{edge,gap:i-edge-1}:null;
  }
  function paint(ctx,info,scene,settings){
    if(!settings?.accessories)return 0;
    const parts=partsFor(info);
    if(!parts)return 0;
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
      let anchor=ribbon?X(part.anchor):Y(part.top);
      let tip=ribbon?X(0):Y(part.bottom);
      const edgeA=ribbon?top-Math.ceil(.055*H):X(part.outside);
      const edgeB=ribbon?Y(part.limit):X(part.inside);
      const low=Math.max(1,Math.min(edgeA,edgeB));
      const end=Math.min((ribbon?h:w)-2,Math.max(edgeA,edgeB));
      if(ribbon){
        // On wide strides the knot travels past the middle of the silhouette.
        // Stop at the first deep column connected to the crown of the head.
        const crown=Y(4),neck=Y(15);
        for(let col=tip;col!==anchor;col+=face){
          if(data[(crown*w+col)*4+3]<120)continue;
          let row=crown;
          while(row<neck&&data[(row*w+col)*4+3]>72)row++;
          if(row===neck){anchor=col;break;}
        }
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
        let delta=clamp(sway(part,t,info,scene.weather,H),-limit,limit);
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
        const leftStop=inner===0||both?barrier(size,false):null;
        const rightStop=inner!==0||both?barrier(size,true):null;
        const from=leftStop?.edge||0,to=size-1-(rightStop?.edge||0);
        if(leftStop)delta=Math.max(delta,-leftStop.gap);
        if(rightStop)delta=Math.min(delta,rightStop.gap);
        if(Math.abs(delta)<.07||to-from<3)continue;
        for(let i=from+1;i<to;i++){
          const margin=Math.abs(i-inner);
          const lock=smooth(margin/(size*.46))*(both?smooth((size-1-margin)/(size*.26)):1);
          const source=clamp(i-delta*lock*fade,from,to-.001);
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
