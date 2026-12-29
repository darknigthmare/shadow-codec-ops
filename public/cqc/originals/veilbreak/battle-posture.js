/* VEILBREAK · performance of the ten combat commands. Read only the actor,
 * the admitted outfit and the current simulation tick. No animation clock. */
(function(root){
  'use strict';
  const unit=t=>Math.max(0,Math.min(1,t));
  const ease=t=>unit(t)**2*(3-2*unit(t));
  const mix=(a,b,t)=>a+(b-a)*ease(t);
  const rad=Math.PI/180;

  // Six exposures: ready, wind, reach, contact, check, recovery. The light
  // attack and low sheets have their own measured keys and take priority.
  // I = original stance, P/A/R = preparation/extension/return, G = guard,
  // L = lowered preparation, K = raised knee, W = backward step.
  const columns=['heavy','throw','special','specialDown','specialForward','specialBack','utility','super'];
  const tracks={
    vb_latch:         ['GPPARG','PRAAGR','RPIIII','IPLLRP','PRPARG','PWWWRG','RPGPRI','GPRARG'],
    vb_breakwater:    ['GPPAIP','RGAAPR','PGGGGR','PGGGRP','PGGAGR','GWWWRP','IPIPRI','GPIAIP'],
    vb_switchback:    ['PGKKKR','GRRARP','PGIIII','IIIIII','PGKKRG','RWWWPG','GPPGRI','GPIIII'],
    vb_pale_current:  ['RPPARI','PGRAPR','RGGGGR','RPLLRP','GPRARI','PWWWRG','RIPPRI','GPRARI'],
    vb_blind_ledger:  ['IGPAGR','RPPAGR','GPIIII','RIGGGI','GPIIII','GWWWRI','IRPPGI','RPIIII'],
    vb_redline:       ['IPPARI','PGRAIR','RPPAIP','PGGGGR','GPPARI','RWWWRP','PGIPRI','GPIARI'],
    vb_stillwell:     ['IGPARG','RPRAIG','RPIIII','PRGGPR','PGPARG','GWWWRI','IGPPRI','GPAAGR'],
    vb_rookglass:     ['RPPARP','PRRAIP','RPLLRP','RLLPRI','PPRARI','RWWWPG','IPGGGR','GPLLRP'],
    vb_lockstep:      ['GPPARG','GPRAGR','PGGGGR','GPPGGR','PGKKRG','GWWWRG','RPPGRI','GRAKRG'],
    vb_morrow_6:      ['RPIAIR','IGRAPR','RGGGGI','IPLAIR','RPIARI','PWWWRI','IRPPRI','GPIAIR']
  };
  // The service and pixel-art stances keep the actual tools in hand.
  // Empty-handed outfits use the drawings above. Never import an implement
  // (or a limb) from an outfit the player did not select.
  const implementsByActor={
    vb_breakwater:['heavy','super'],
    vb_pale_current:['heavy','special','specialForward','super'],
    vb_blind_ledger:['heavy','specialDown'],
    vb_redline:['heavy','special','specialForward','super'],
    vb_stillwell:['heavy','specialForward'],
    vb_morrow_6:['heavy','specialDown','specialForward','super']
  };
  function equipped(p,art){
    return implementsByActor[p.f.id]?.includes(p.attack?.name)&&
      (art?.path===p.f.sprite||art?.path?.endsWith('_retro.png'));
  }
  function launch(p){
    return p.projectiles?.some(q=>q.age===1&&!q.reflections);
  }
  function section(a){
    const {startup,active,recovery}=a.def;
    if(a.t<startup){
      const u=a.t/startup;
      return u<.26?0:u<.76?1:2;
    }
    const age=a.t-startup;
    if(age<active)return 3;
    return age-active<recovery*.42?4:5;
  }
  function frame(p,art,packs,reduced){
    const a=p.attack,row=tracks[p.f.id];
    if(!row||!a||a.t<1||p.life<=0||p.hit||p.blockstun||p.crouch||!p.onGround)return null;
    if(equipped(p,art)||launch(p))return null;
    const track=row[columns.indexOf(a.name)];
    if(!track||a.t>=a.def.startup+a.def.active+a.def.recovery)return null;
    const part=section(a);
    // Keep only the three gameplay cues in reduced motion. In particular
    // there is no walk cycle during a retreat and no recoil between shots.
    const key=track[reduced?(part<3?1:part>3?4:3):part];
    if(key==='I')return null;
    const read=group=>{
      const pack=packs[group]?.get(art.path);
      if(!pack||pack.id!==p.f.id)return null;
      return group==='low'?pack.low?.cells:pack.cells;
    };
    if(key==='W'){
      if(!reduced&&part===3){
        const cells=read('walk');
        // One planted sequence, in reverse, bounded by the travel interval.
        if(cells?.length===8)return cells[7-Math.floor(8*(a.t-a.def.startup)/a.def.active)];
      }
      return read('defense')?.[0];
    }
    if(key==='K'){
      // Reuse the one-legged push-off at its physical support. Its airborne
      // tuck belongs to the jump routine and must never lift a grounded boot.
      const rise=read('jump')?.[0];
      if(rise)return {...rise,tuck:0};
      return read('poses')?.[0];
    }
    if(key==='L')return read('low')?.[0];
    if(key==='G')return read('defense')?.[0];
    return read('poses')?.['PAR'.indexOf(key)];
  }

  // Coordinates in percent of each right-facing, alpha-trimmed stance.
  // The cut follows the belt and drops past the coat, the carried tool or
  // the off hand. The short line at the second bearing isolates a forearm
  // (or a weapon held by two hands). No second copy of the tip stays behind.
  // [hip X,Y, rear and front hem, elbow X,Y, response, inner arm contour]
  const stances={
    vb_latch:                  [47,41,46,45,68,31,1, [78,12,70,23,65,28,66,34,72,37]],
    vb_breakwater:             [49,47,49,50],
    vb_switchback:             [46,41,45,42,76,31,1.1,[85,14,79,22,72,28,73,34,80,38]],
    vb_pale_current:           [52,41,61,49,70,37,1,  [70,23,65,32,64,37,70,44,74,47]],
    vb_blind_ledger:           [52,42,38,53,82,33,.52,[79,12,79,29,77,35,86,42]],
    vb_redline:                [48,42,62,45,67,34,1,  [73,15,66,26,63,32,65,39,74,40]],
    vb_stillwell:              [49,46,48,42,72,31,.85,[73,17,68,30,71,36,80,37]],
    vb_rookglass:              [49,42,55,54,67,38,.96,[74,28,62,34,60,38,72,46,85,52]],
    vb_lockstep:               [50,42,45,44,78,32,.9, [80,12,76,23,72,30,76,38,88,42]],
    vb_morrow_6:               [51,42,52,43,72,35,1.2,[73,20,66,31,69,38,79,41]],

    vb_enemy_quay_patrol:       [49,43,48,51,70,39,.63,[83,29,76,34,65,38,66,43,82,48]],
    vb_enemy_lockshield:        [48,44,55,55,71,31,.78,[78,12,71,21,69,32,68,43,78,52]],
    vb_enemy_precision_collector:[44,45,47,62,62,39,.66,[69,28,59,34,58,40,67,46,88,58]],
    vb_enemy_cordon_grenadier: [49,51,55,54,68,46,.58,[81,40,71,42,62,43,62,49,75,53]],
    vb_enemy_cable_rigger:     [42,44,69,51,71,41,1.2,[72,30,69,38,66,42,74,47,87,49]],
    vb_enemy_chaff_technician: [47,44,49,60,75,41,.99,[75,31,67,38,66,42,72,49,81,57,84,59]],
    vb_enemy_shock_breacher:   [49,53,56,60,73,49,.46,[83,37,73,38,68,43,68,52,76,59]],
    vb_enemy_sprung_runner:    [45,45,56,55,73,42,1.4,[79,31,72,36,68,41,76,48,86,54]],
    vb_enemy_cold_cutter:      [48,46,50,53,72,38,1.25,[74,30,69,32,67,39,79,45,84,53]],
    vb_enemy_audit_spotter:    [49,48,52,60,69,44,.64,[85,37,72,40,63,44,65,50,76,58]],
    vb_enemy_prosthetic_heavy: [48,44,60,55,72,35,.95,[70,19,66,26,67,36,77,47,90,54]],
    vb_enemy_field_reclaimer:  [47,43,51,48,68,39,.85,[74,31,68,34,65,38,67,43,76,47]],

    vb_boss_gatekeeper_vey:    [49,42,38,55,75,31,.74,[84,9,73,21,69,29,74,37,80,53]],
    vb_boss_deadweight_oren:   [50,48,92,62,82,43,.9, [81,26,75,39,71,44,77,50,84,55,89,61]],
    vb_boss_choir_marshal:     [48,45,68,45,73,33,1.12,[90,20,73,28,68,35,75,40,86,41]],
    vb_boss_dr_suture:         [48,40,37,46,69,34,1.05,[94,17,76,27,66,32,68,39,79,43]],
    vb_boss_kiln_saint:        [49,43,52,44,69,33,1.1,[74,16,67,26,64,33,71,39,81,41]],
    vb_boss_notary:            [55,41,38,58,76,43,.64,[83,21,74,38,72,44,78,51,88,56]],
    vb_boss_phase_clerk:       [48,49,66,54,72,42,1.3,[89,10,77,33,69,37,68,44,75,50]],
    vb_boss_ash_receiver:      [48,43,38,50,74,39,1.2,[78,29,73,35,71,42,83,48]],
    vb_boss_switch_queen:      [49,40,60,40,69,38,1.36,[72,25,67,32,63,38,69,42,74,45,74,50,82,53]]
  };

  // Hand-drawn changes of stance use their own waistline. The extended palm
  // has an unobstructed forearm. Keep the high guard and folded limbs locked
  // together. The rear boot (and the heel of a low kick) stays on its mark.
  const shapes={
    anticipation:[49,43,47,45],
    active:[43,42,45,43,64,21,1,[68,9,64,16,63,23,66,30]],
    recovery:[49,42,45,45],
    guard:[50,43,44,44],
    rise:[52,36,49,36],
    stagger:[49,42,58,51,69,36,.58,[75,28,66,33,68,39,81,48]],
    crouch:[47,50,59,57],
    'low-guard':[46,49,53,52],
    'low-anticipation':[46,45,55,47,74,36,.8,[82,22,76,29,71,37,75,43,86,46]],
    'low-recovery':[47,44,54,49,74,38,.68,[84,26,75,31,70,37,74,44,87,48]],
    'specialDown-anticipation':[49,44,52,47],
    'specialDown-active':[45,49,48,57],
    'specialDown-recovery':[46,44,52,44]
  };
  const kicks={
    vb_latch:[28,51,56,56],vb_breakwater:[30,47,55,50],
    vb_switchback:[28,54,56,55],vb_pale_current:[32,48,57,51],
    vb_blind_ledger:[42,48,55,50],vb_redline:[36,50,53,52],
    vb_stillwell:[33,49,55,53],vb_rookglass:[34,52,58,54],
    vb_lockstep:[40,48,54,50],vb_morrow_6:[32,49,53,52]
  };

  // Waist, forearm and time of the deepest preload. A positive waist angle
  // transfers weight forward in the right-facing art. Mirror once in battle.
  const style={
    vb_latch:[.89,1,.49],vb_breakwater:[.69,.75,.66],
    vb_switchback:[1.1,1.08,.44],vb_pale_current:[.83,1.12,.52],
    vb_blind_ledger:[.67,.74,.62],vb_redline:[1.03,1.18,.68],
    vb_stillwell:[.82,.94,.54],vb_rookglass:[1.06,1.04,.46],
    vb_lockstep:[.76,.85,.58],vb_morrow_6:[.92,1.22,.61]
  };
  const swing={
    // wind, contact, check, last counter-motion, in degrees (hip / wrist).
    light:    [-5, 6, 8,-6, 3,  4,-1, 1],
    heavy:    [-9,13,14,-9, 8, 12,-3,-5],
    low:      [-4, 8,10, 7, 5, -6,-2, 4],
    throw:    [-3, 9,13,-8,-6, 13, 3,-4],
    lunge:    [-6, 8,15,-9, 6,  9,-2,-4],
    blade:    [-9,-7,11,12, 4,-10,-3, 6],
    shock:    [-7,11,12,-7, 4,  9,-2,-4],
    super:    [-9,12,15,-9, 8, 12,-4,-7],
    guard:    [-4, 6, 7,-9, 5, -3,-2, 3],
    duck:     [ 3, 8,11,12, 3, -6,-2, 4],
    retreat:  [ 5,-5,-9, 7, 5, -5,-1, 2],
    reload:   [ 6, 9,-3,-9, 4,  8,-2,-4],
    service:  [ 7,-8,-5, 7, 2, -7,-2, 3],
    observe:  [-3, 4, 8,-7, 4, -5,-1, 2],
    shot:     [-5, 8, 0, 0,-5, -8, 1, 3]
  };
  function gesture(a){
    const d=a.def;
    switch(d.kind){
      case 'projectile':return 'shot';
      case 'mobility':return d.lowProfile?'duck':'retreat';
      case 'trap':case 'recallTrap':return 'duck';
      case 'parry':case 'buff':return 'guard';
      case 'reload':return 'reload';
      case 'recover':case 'heal':return 'service';
      case 'observe':return 'observe';
    }
    if(a.name==='low'||a.name==='light'||a.name==='throw')return a.name;
    if(d.tag==='blade')return 'blade';
    if(a.name==='super')return 'super';
    if(d.tag==='electric'||d.tag==='pressure')return 'shock';
    return a.name==='specialForward'?'lunge':'heavy';
  }
  function discharge(a){
    const d=a.def;
    if(d.kind!=='projectile'||a.t<d.startup)return null;
    const age=a.t-d.startup,interval=d.interval||0;
    const fired=interval?Math.min((d.count||1)-1,Math.floor(age/interval)):0;
    const elapsed=age-fired*interval;
    const length=fired<(d.count||1)-1?interval:d.active+d.recovery-fired*interval;
    return {elapsed,length};
  }
  function joints(p,art,frame){
    const a=p.attack;
    if(launch(p)||(!a&&!p.hit&&!p.blockstun))return null;
    const stance=stances[p.f.id];
    const [weight,reach,wind]=style[p.f.id]||[.92,.98,.44+stance[6]*.16];
    if(p.hit||p.blockstun){
      const left=p.hit||p.blockstun,age=frame-p.lastHit;
      if(age===0)return null;
      // Throw tech can stun both sides without a damage event.
      const t=age>=0&&age<44?age/(age+left):unit(1-left/10);
      const shock=t<.21?mix(.55,1,t/.21):t<.74?mix(1,-.16,(t-.21)/.53):mix(-.16,0,(t-.74)/.26);
      return [shock*weight*(p.hit?-10:-5),shock*reach*(p.hit?10:4)];
    }
    if(!a.def||!a.t)return null;
    const g=gesture(a),k=swing[g],d=a.def,shot=discharge(a);
    if(shot){
      // Every muzzle frame, including a delayed burst, uses the complete
      // native drawing at its original transform. All recoil is in between.
      if(shot.elapsed===0)return null;
      const t=shot.elapsed/shot.length,peak=Math.min(.36,3/shot.length);
      const kick=t<peak?ease(t/peak):t<.72?mix(1,-.18,(t-peak)/(.72-peak)):mix(-.18,0,(t-.72)/.28);
      const recoil=d.tag==='wire'?.66:d.tag==='tranq'?.56:d.tag==='explosive'?1.25:1;
      return [-6*weight*recoil*kick,-11*reach*recoil*kick];
    }
    const age=a.t-d.startup;
    const start=a.t/d.startup,contact=age/d.active,back=(age-d.active)/d.recovery;
    const drawn=p.f.playable;
    if(age===0&&drawn&&(a.name==='light'||a.name==='low'||d.lowProfile))return null;
    const over=g==='guard'?.06:g==='blade'||g==='super'?.23:.12;
    function travel(i){
      if(age<0){
        const peak=wind+(i?.09:0);
        if(start<peak)return mix(0,k[i],start/peak);
        return mix(k[i],k[2+i],(start-peak)/(1-peak));
      }
      const top=k[2+i],check=k[4+i];
      const past=top+(check-top)*over;
      if(back<0)return mix(top,past,contact);
      const catchAt=g==='throw'?.38:g==='service'||g==='reload'?.28:.24;
      if(back<catchAt)return mix(past,check,back/catchAt);
      const brake=i?.76:.68;
      if(back<brake)return mix(check,k[6+i],(back-catchAt)/(brake-catchAt));
      return mix(k[6+i],0,(back-brake)/(1-brake));
    }
    if(equipped(p,art)){
      const brace=travel(0)*weight,hand=travel(1)*reach;
      // Breakwater grips the lever with both hands. The two wrists and
      // the shaft therefore turn as a single unit on the belt bearing.
      if(p.f.id==='vb_breakwater')return [brace*1.52,0];
      if(p.f.id==='vb_morrow_6'){
        const swing=age<0?mix(0,14,start/.56)-mix(0,114,(start-.56)/.44):
          back<0?mix(-100,-111,contact):back<.55?mix(-111,7,back/.55):mix(7,0,(back-.55)/.45);
        return [brace*.78,swing];
      }
      return [brace,hand*(p.f.id==='vb_blind_ledger'?.65:1.55)];
    }
    // Commissioned key drawings already carry the full reach of the torso.
    const nativeKey=drawn&&(a.name==='light'||a.name==='low'||d.lowProfile);
    return [travel(0)*weight*(nativeKey?.45:drawn?.73:1),travel(1)*reach*(nativeKey?.56:1)];
  }

  function turn(c,x,y,angle){
    c.translate(x,y);c.rotate(angle*rad);c.translate(-x,-y);
  }
  // Only the two drawings carrying a curved blade share this rear shoulder.
  const blade=[51,42,47,43,33,24,1,
    [38,23,38,25,37.5,26,36.5,27,36,28,34,30,28,34,25,36,22,39,20,44,
      26,46,31.5,47,31.4,49,30,50,27,51],true];
  // Separate the dangling wrist loop and the chain from the thigh. Follow
  // the clear strip between them right up to the belt, even on a deep lunge.
  const rearSeams={
    vb_boss_switch_queen:[12,60,21,54,22,44,31,37],
    vb_boss_choir_marshal:[20,68,29,61.5,29.8,56,30,51,31,46],
    vb_boss_deadweight_oren:[19,92,21,80,20,68,23,58,29,54,30,47]
  };
  // These trailing hands, cuffs and coat tips extend below the default
  // belt curve while the supporting legs remain on the stationary layer.
  const hems={
    vb_lockstep:{rise:57},
    vb_rookglass:{'low-active':66},
    vb_pale_current:{'low-anticipation':63},
    vb_morrow_6:{'low-active':62,'low-anticipation':60},
    vb_switchback:{rise:55}
  };
  const openGlove=[82,22,76,29,71,37,75,43,78,46,87,49];
  const fringe=[68,9,64,16,63,23,66,31,68,36,72,37];
  const neutral=[50,43,44,45];

  function draw(c,p,art,cell,w,h,pivot,frame,still){
    const base=stances[p.f.id];
    if(still||!base||p.life<=0||cell?.action||cell?.mobility)return false;
    const armed=equipped(p,art);
    // A changed coat, backpack or empty hand can cross the service elbow.
    const clothes=p.f.playable&&art.path!==p.f.sprite&&!art.path?.endsWith('_retro.png');
    const stance=armed&&p.f.id==='vb_morrow_6'?blade:clothes?neutral:base;
    const cut=!cell?stance:cell.phase==='low-active'?kicks[p.f.id]:shapes[cell.phase];
    if(!cut)return false;
    const angles=joints(p,art,frame);
    if(!angles)return false;
    const scale=cell?h*cell.ratio/cell.h:1;
    const x=cell?pivot*w+h*cell.offset-cell.sole*scale:0,y=cell?h-cell.h*scale:0;
    const u=(cell?cell.w*scale:w)/100,v=(cell?cell.h*scale:h)/100;
    const [cx,cy,hem,front,ex,ey,gain,sleeveCut,left]=cut;
    const coat=(cell?.phase==='recovery'||cell?.phase==='active')&&art.path.endsWith('vb_rookglass_derive.png');
    const glove=cell?.phase==='low-active'&&art.path.endsWith('vb_rookglass_revenant.png');
    const hand=cell?.phase==='low-anticipation'&&(art.path.endsWith('vb_rookglass_derive.png')||
      art.path.endsWith('vb_rookglass_gala.png'));
    const cuff=cell?.phase==='active'&&art.path.endsWith('vb_breakwater_revenant.png');
    const arm=hand?openGlove:cuff?fringe:sleeveCut;
    const rear=coat?80:glove?72:hems[p.f.id]?.[cell?.phase]||hem;
    const hip=x+cx*u,waist=y+cy*v;
    const seam=!cell&&rearSeams[p.f.id],ballast=!cell&&p.f.id==='vb_boss_deadweight_oren';
    const tail=coat||glove?12:!cell&&p.f.id==='vb_redline'?23:17;
    const show=()=>{
      if(cell)root.VeilbreakPoses.draw(c,cell,w,h,pivot);
      else{
        const b=art.bounds;
        c.drawImage(art.image,b.x,b.y,b.w,b.h,0,0,w,h);
      }
    };
    // Two shallow overlaps live inside the belt and sleeve. All cuts use
    // destination coordinates. No resampling buffer, limb scaling or blend.
    function belt(bottom){
      const pad=(bottom?-1:1)*v*(1.55+.09*Math.abs(angles[0])),edge=y+(bottom?102:-2)*v;
      c.beginPath();c.moveTo(x-u,edge);
      c.lineTo(x-u,y+rear*v+pad);
      if(seam){
        for(let i=0;i<seam.length;i+=2)c.lineTo(x+seam[i]*u,y+seam[i+1]*v);
      }else c.lineTo(x+tail*u,y+rear*v+pad);
      c.lineTo(hip-9*u,waist+pad);c.lineTo(hip+8*u,waist+pad);
      if(ballast){
        c.lineTo(x+69*u,y+45*v);c.lineTo(x+78*u,y+50*v);c.lineTo(x+89*u,y+front*v);
      }else c.lineTo(x+78*u,y+front*v+pad);
      c.lineTo(x+101*u,y+front*v+pad);
      c.lineTo(x+101*u,edge);c.closePath();c.clip();
    }
    function cable(outside){
      c.beginPath();
      if(outside)c.rect(x-4*u,y-4*v,108*u,108*v);
      c.rect(x-u,y+(outside?55.8:54.6)*v,21*u,36*v);c.clip('evenodd');
    }
    function sleeve(outside){
      const pad=left?0:outside?1:-1;
      c.beginPath();
      if(outside)c.rect(x-4*u,y-4*v,108*u,108*v);
      const start=arm[1]+(left&&outside?1.5:0);
      c.moveTo(x+(left?-2:102)*u,y+start*v);
      c.lineTo(x+(arm[0]+pad)*u,y+start*v);
      for(let j=2;j<arm.length;j+=2)c.lineTo(x+(arm[j]+pad)*u,y+arm[j+1]*v);
      c.lineTo(x+(left?-2:102)*u,y+arm[arm.length-1]*v);c.closePath();c.clip('evenodd');
    }
    const kicking=cell?.phase==='rise'&&p.f.id==='vb_switchback'&&p.attack?.name==='heavy';
    function boot(rest){
      c.beginPath();
      if(rest)c.rect(x-4*u,y-4*v,108*u,108*v);
      const top=rest?44:42;
      c.moveTo(x+88*u,y+top*v);c.lineTo(x+104*u,y+top*v);
      c.lineTo(x+104*u,y+80*v);c.lineTo(x+49*u,y+80*v);
      if(art.path.endsWith('vb_switchback_derive.png')){
        c.lineTo(x+53*u,y+60*v);c.lineTo(x+57*u,y+58*v);
      }else c.lineTo(x+51*u,y+59*v);
      c.lineTo(x+61*u,y+55*v);
      c.lineTo(x+66*u,y+51*v);c.lineTo(x+79*u,y+47*v);
      c.closePath();c.clip('evenodd');
    }
    c.save();belt(true);
    if(left||hand||!cell&&p.f.id==='vb_boss_switch_queen')sleeve(true);
    if(kicking)boot(true);
    show();c.restore();
    if(kicking){
      const a=p.attack,d=a.def,age=a.t-d.startup;
      const angle=age<0?mix(0,-107,1+age/3):age<d.active?mix(-107,-102,age/d.active):
        mix(-102,0,(age-d.active)/Math.min(7,d.recovery*.38));
      c.save();turn(c,x+89*u,y+45*v,angle);boot(false);show();c.restore();
    }
    c.save();
    turn(c,hip,waist,angles[0]);
    c.save();belt(false);
    if(arm)sleeve(true);
    if(ballast)cable(true);
    show();c.restore();
    if(ballast){
      // A hanging weight lags the shoulder and swings past the wrist.
      c.save();turn(c,x+17.5*u,y+55*v,angles[1]*1.75-angles[0]*1.7);
      cable(false);show();c.restore();
    }
    if(arm){
      turn(c,x+ex*u,y+ey*v,angles[1]*gain);
      sleeve(false);show();
    }
    c.restore();
    return true;
  }

  // Time to take up slack, strength at the stop, time to reset the linkage.
  // Keep the existing IK, support, mounts and wear calculations in each rig.
  const drives={
    vb_enemy_tripod_tug:        [.47,.33,.32],
    vb_enemy_ceiling_crawler:   [.39,.24,.21],
    vb_enemy_hover_lens:        [.42,.38,.27],
    vb_enemy_tracked_shield:    [.65,.21,.38],
    vb_enemy_countermine_beetle:[.58,.36,.25],
    vb_enemy_harpoon_drone:     [.71,.47,.29],
    vb_enemy_fixed_sentry:      [.64,.49,.22],
    vb_enemy_courier_scanner:   [.50,.25,.35],
    vb_boss_stilt_04:           [.66,.14,.42],
    vb_boss_drydock_goliath:    [.54,.31,.48],
    vb_boss_custodian_k8:       [.62,.37,.31],
    vb_boss_aerie_09:           [.41,.33,.29],
    vb_boss_bellwether_vt6:     [.47,.26,.40],
    vb_boss_rail_warden:        [.60,.48,.29],
    vb_boss_rime_cask:          [.64,.40,.34],
    vb_boss_umbra_r1:           [.50,.34,.29],
    vb_boss_cinder_pump:        [.55,.43,.33],
    vb_boss_counterweight:      [.68,.28,.44],
    vb_boss_spanbreaker:        [.61,.36,.36]
  };
  function machine(p,phase,still){
    const a=p.attack,d=a?.def,model=drives[p.f.id];
    if(!model||!d||!a.t||launch(p)||!d.startup||!d.active||!d.recovery||still||p.life<=0)return null;
    const [slack,strength,reset]=model,age=a.t-d.startup;
    const back=unit((age-d.active+1)/d.recovery),g=gesture(a);
    const shot=discharge(a);
    if(shot){
      if(!shot.elapsed)return null;
      // The starting load on a delayed shot is the native recovery position.
      const t=shot.elapsed/shot.length,peak=Math.min(.38,4/shot.length);
      const pulse=t<peak?ease(t/peak):1-ease((t-peak)/(1-peak));
      const kick=pulse*strength;
      return {
        load:unit(1-ease(back)-kick),impulse:1-ease(back)-kick,
        guide:unit(1-back-kick),effort:unit(.6*(1-back)-kick),
        slide:-pulse
      };
    }
    const force=g==='light'?.64:g==='guard'?.8:g==='retreat'?.51:
      g==='reload'||g==='service'?.58:g==='low'?.85:1;
    const ready=slack+.03*(phase||0),start=unit(a.t/d.startup);
    const pressure=ease(start/ready),thrust=ease((start-ready)/(1-ready));
    const hold=unit(age/d.active);
    const rebound=back<reset?mix(1,.66,back/reset):mix(.66,0,(back-reset)/(1-reset));
    const deflection=1-strength*.55*ease(hold);
    const catchUp=back<reset?ease(back/reset):1-ease((back-reset)/(1-reset));
    const prepare=force*pressure*(1-thrust);
    const drive=unit(force*thrust*deflection*rebound);
    const pump=g==='service'||g==='reload'?.48:.11;
    const load=unit(prepare*(.34+pump)+drive+.13*catchUp);
    const impulse=drive-.31*prepare-.14*catchUp;
    return {load,impulse,guide:load,effort:g==='shot'?load*.6:load,
      prepare,drive,slide:(g==='shot'?0:drive)-.66*prepare-.22*catchUp};
  }

  root.VeilbreakPosture=Object.freeze({frame,draw,machine});
})(globalThis);
