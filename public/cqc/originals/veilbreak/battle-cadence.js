/* VEILBREAK · the arena clock alone drives entrances, reactions and gestures.
 * Keep visual displacement separate from the two fighters' simulation bodies. */
(function(root){
  'use strict';
  const phases=['taunt','victory','defeat'];
  const clamp=t=>Math.max(0,Math.min(t,1));
  const lead=(s,i)=>i===0?s.a:i===1?s.b:null;
  async function load(outfits,loadImage){
    const packs=new Map();
    await Promise.all([...new Set(outfits)].map(async sprite=>{
      const row=root.VeilbreakSigns?.[sprite];
      if(!Array.isArray(row))return;
      const [id,path,width,height,rects]=row;
      let sheet;
      try{sheet=await loadImage(path);}catch{return;}
      const image=sheet?.image;
      if(image?.naturalWidth!==width||image?.naturalHeight!==height)return;
      const cells=rects.map(([x,y,w,h,sole,ratio],i)=>({
        phase:phases[i],image,x,y,w,h,sole,ratio,offset:0,sign:true
      }));
      packs.set(sprite,{id,path,cells});
    }));
    return packs;
  }

  // Distinct pacing, wind-up, and response. Durations are simulation ticks.
  // P = hand preparation, G = guard, R = recovery, L = crouch, T = challenge.
  const calls={
    vb_latch:       [['G',7],['P',5],['T',22],['P',6],['T',17],['R',7]],
    vb_breakwater:  [['L',5],['G',9],['T',40],['G',11]],
    vb_switchback:  [['P',4],['T',13],['G',4],['T',21],['R',5]],
    vb_pale_current:[['G',11],['R',5],['T',36],['G',9]],
    vb_blind_ledger:[['G',9],['T',32],['P',6],['R',7]],
    vb_redline:     [['L',4],['P',6],['T',22],['G',4],['T',14],['R',6]],
    vb_stillwell:   [['R',9],['G',6],['T',35],['R',8]],
    vb_rookglass:   [['P',6],['T',18],['R',6],['T',16],['G',7]],
    vb_lockstep:    [['G',8],['T',38],['G',8]],
    vb_morrow_6:    [['L',7],['P',6],['T',30],['R',6],['G',6]]
  };
  const tracks=new Map(Object.entries(calls).map(([id,parts])=>[id,parts.flatMap(([symbol,ticks])=>Array(ticks).fill(symbol))]));
  function free(p,i){
    return p.life>0&&p.onGround&&!p.cool&&!p.attack&&!p.hit&&!p.blockstun&&!p.crouch&&!p.block&&
      Math.abs(p.vx)<1&&!p.buffs?.cloak&&!(i.left||i.right||i.down||i.guard||i.jump||i.dash||i.slot||i.teamAction||i.tech);
  }
  function verdict(s){
    if(s.phase==='intro')return {kind:'intro',winner:-1,progress:1-s.phaseT/(s.round===1?100:90),final:false};
    if(s.phase!=='roundEnd')return null;
    const final=!!s.matchDecided;
    const outro=final&&s.phaseT<=35;
    // A tied round may end a match on the accumulated score.
    const winner=outro&&s.roundWinner===-1&&s.a.wins!==s.b.wins?(s.a.wins>s.b.wins?0:1):s.roundWinner;
    const kind=winner<0?'draw':outro?'outro':'win';
    const progress=kind==='outro'?1-s.phaseT/35:(90-s.phaseT)/(kind==='win'&&final?55:90);
    return {kind,winner,progress:clamp(progress),final};
  }
  function create(sound){
    let last='',gestures=[null,null],cooldown=[0,0],sentIntro=false;
    function reset(){
      last='';gestures=[null,null];cooldown=[0,0];sentIntro=false;
    }
    function advance(s,inputs){
      if(s.finished)return;
      const e=verdict(s);
      if(e){
        gestures=[null,null];cooldown=[0,0];
        const stamp=s.round+'-'+e.kind;
        if(stamp!==last){
          sentIntro=false;
          if(e.kind!=='intro')sound.cue?.(e.kind,lead(s,e.winner));
          last=stamp;
        }
        if(e.kind==='intro'&&!sentIntro&&s.phaseT>40)sentIntro=sound.cue?.('intro',s.a);
        return;
      }
      last='';
      for(const side of [0,1]){
        const p=lead(s,side),track=tracks.get(p.f.id),input=inputs[side],team=s.teams?.[side];
        if(!track||!free(p,input)||team?.pending||team?.assist||gestures[side]&&gestures[side].p!==p){
          gestures[side]=null;
          continue;
        }
        if(input.taunt&&!gestures[side]&&s.frame>=cooldown[side]){
          gestures[side]={p,track,since:s.frame};
          cooldown[side]=s.frame+track.length+24;
          sound.cue?.('taunt',p);
        }
        const g=gestures[side];
        if(g&&s.frame-g.since>=track.length)gestures[side]=null;
      }
    }
    function event(s){
      let e=verdict(s);
      if(!e){
        const g=gestures.filter(Boolean).sort((a,b)=>b.since-a.since)[0];
        if(!g)return null;
        e={kind:'taunt',progress:(s.frame-g.since)/g.track.length,winner:g.p.slot,final:false};
      }
      return {...e,round:s.round,name:lead(s,e.winner)?.f.name||''};
    }
    function pose(s,p,art,packs,reduced){
      if(!p.f.playable||lead(s,p.slot)!==p)return null;
      const g=gestures[p.slot],e=verdict(s);
      if(!e&&(!g||g.p!==p))return null;
      const read=key=>{
        const pack=packs[key]?.get(art?.path);
        return pack?.id===p.f.id?pack.cells:[];
      };
      const d=read('defense'),l=read('poses'),c=read('signs'),walk=read('walk');
      const bank={P:l[0],R:l[2],G:d[0],L:d[1],S:d[3],T:c[0]||d[0],V:c[1]||l[2],D:c[2]||d[1]};
      let key='',dx=0,settle=0,action;
      if(!e){
        action='taunt';
        key=reduced?'T':g.track[s.frame-g.since];
      }else if(e.kind==='intro'){
        action='intro';
        const age=(s.round===1?100:90)-s.phaseT;
        if(reduced)key='G';
        else if(age<32&&walk.length){
          // One stride finishes on the exact spawn coordinate before ENGAGEZ.
          dx=-p.face*(1-age/32)*Math.min(116,p.x-8);
          key='walk';bank.walk=walk[Math.floor(age/4)];
        }else key=age<39?'P':age<49?'G':age<64?'R':'G';
      }else{
        const age=90-s.phaseT;
        // A final blow can leave either fighter airborne while simulation is held.
        settle=reduced?1:clamp(age/16)**2;
        if(e.winner<0){
          action='draw';
          key=p.life<=0?(reduced||age>14?'D':'S'):reduced?'G':age<8?'S':age<22?'L':age<44?'G':'R';
        }else if(e.winner===p.slot){
          action=e.kind==='outro'?'outro':'victory';
          key=reduced?'V':age<6?'R':age<13?'G':age<20?'P':'V';
          if(!reduced&&e.kind==='outro'&&e.progress>.68)key=e.progress<.85?'R':'G';
        }else{
          action='defeat';
          key=reduced||age>=18?'D':age<8?'S':'L';
        }
      }
      const cell=bank[key]||d[0];
      return cell?{...cell,action,dx,settle}:null;
    }
    function snapshot(s){
      return {event:event(s),taunts:gestures.map(g=>g?s.frame-g.since:null),round:s.round,
        wins:[s.a.wins,s.b.wins],drawStreak:s.drawStreak||0,remaining:s.phaseT,roundWinner:s.roundWinner};
    }
    return Object.freeze({advance,event,pose,reset,snapshot});
  }
  root.VeilbreakCadence=Object.freeze({load,create});
})(globalThis);
