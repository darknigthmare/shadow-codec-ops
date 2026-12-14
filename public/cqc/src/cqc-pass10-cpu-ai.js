/* Versus CPU adapter. Inputs only: no position, timing, damage or replay edits. */
(function(root){'use strict';
 const attached=new WeakMap();
 // Recovery in frames, optional step back, preferred close moves, opening moves
 // at a distance. A blank beat means advance. Advance beats do not expire until
 // the actor gets close, so a ranged style cannot spend a whole duel retreating.
 function style(rest,back,close,open=[]){return {rest,back,close,open};}
 const machines={
  // Heavy bodies stop between commitments. The platform yields space more readily.
  core__khamsin:style(22,0,['special','heavy','specialForward','low'],['specialBack',null,'specialDown',null]),
  core__cunningham:style(12,14,['heavy','specialForward','light','low'],['specialDown',null,'specialBack','special',null]),
  archive__walker_gear:style(16,5,['specialForward','heavy','low'],['specialBack','special',null,'specialDown',null]),
  archive__dwalker:style(11,10,['light','specialForward','low'],['special',null,'specialDown','specialBack',null]),
  completion__gekko_mgs4:style(17,4,['specialDown','heavy','specialForward','low'],[null,'specialBack','special']),
  pass19__gekko_mgr:style(10,0,['special','low','specialBack','heavy'],[null,'specialForward',null]),
  pass19__gekko_missile_mgs4:style(15,16,['heavy','specialDown','light','specialForward'],['special',null,'special',null,null]),
  pass19__gekko_suicide_mgs4:style(19,0,['special','heavy','specialForward','low']),
  pass19__hammerhead_mgr:style(21,17,['specialForward','heavy','specialBack'],['specialDown','special',null,null]),
  // Short strides, feints and quick changes of support. A dash is an ordinary
  // engine input, only used with enough clear ground for the full movement.
  completion__dwarf_gekko_mgs4:style(7,9,['low','specialBack','light','special'],['specialForward',null,'specialDown']),
  pass19__dwarf_gekko_humanoid_mgr:style(8,3,['light','specialDown','special','heavy'],['dash',null]),
  pass19__dwarf_gekko_trenchcoat_mgs4:style(10,7,['low','special','specialForward','light'],['specialBack','dash',null]),
  completion__mk2_mgs4:style(9,11,['light','special','specialBack','low'],['specialForward','dash',null]),
  completion__mk3_mgs4:style(7,5,['low','light','special','heavy'],['dash','specialDown',null]),
  archive__virgil_at9:style(12,12,['special','specialBack','heavy','light'],['specialDown',null,'specialForward','dash']),
  // The nine cores share a move family. Their own signatures, pauses and
  // repositioning choices distinguish otherwise very similar encounters.
  npc53__arthropod_pod_pw:style(19,0,['low','heavy','throw'],['specialDown',null,null]),
  npc53__avian_pod_pw:style(8,13,['heavy','light','low'],['specialForward',null,'special']),
  npc53__reptile_pod_pw:style(10,4,['light','low','heavy'],[null,'specialForward','specialDown']),
  npc53__mammal_pod_pw:style(15,9,['heavy','low','light'],['special',null,'specialDown',null]),
  npc53__gw_ai_mgs4:style(13,7,['heavy','low','throw'],['specialDown',null,'specialForward']),
  npc53__jd_ai_mgs4:style(17,2,['light','throw','heavy'],['special',null,null,'specialForward']),
  npc53__tj_ai_mgs4:style(8,10,['low','light','throw'],['specialForward','special',null]),
  npc53__tr_ai_mgs4:style(16,0,['heavy','throw','light'],[null,'specialDown',null,'special']),
  npc53__al_ai_mgs4:style(11,15,['light','low','heavy'],['special','specialForward',null])
 };
 function planFor(f){
  if(!Object.hasOwn(machines,f?.uid))return null;
  if(f.costume && f.costume!=='original' && !(f.costume==='retro-msx' &&
     (f.uid==='completion__mk2_mgs4'||f.uid==='completion__dwarf_gekko_mgs4')))return null;
  return machines[f.uid];
 }
 function available(engine,s,p,o,slot){
  const move=p.f.combat.moves[slot];
  if(!move||p.cooldowns[slot]>0||p.meter<(move.meter||0)||!engine.costAllowed(p,move))return false;
  const rules=s.options.mutators49||[];
  if((slot==='throw'&&rules.includes('no_throws'))||(slot==='super'&&rules.includes('no_super'))||
     (move.kind==='projectile'&&(rules.includes('no_projectiles')||p.statuses.disarm?.t>0)))return false;
  if(move.level==='throw'&&(!o.onGround||o.hit||o.throwProtect))return false;
  if(move.kind==='buff'&&p.buffs[move.buff])return false;
  if(move.kind==='mark'&&(o.buffs.cloak||o.statuses.marked||Math.abs(o.x-p.x)>move.reach))return false;
  return !move.requiresStagger || (o.hit>0 && s.frame-o.lastHit<40);
 }
 function decide(engine,s,p,o,plan,input,ready){
  if(input.teamAction||p.attack||p.hit||p.blockstun||!p.onGround||p.life<=0||o.life<=0)return input;
  const idle=engine.empty();
  if(p.cool)return idle;
  const kit=p.f.combat,prev=kit.moves[p.lastStarted],spatial=root.CQC_PASS19_VERSUS_SPATIAL;
  // lastOffense is recorded at commitment. A confirmed chain refreshes it;
  // interruptions, fresh rounds and recovery actions do not inherit a pause.
  const since=prev && p.lastOffense>p.lastHit && p.lastStarted!=='utility'
   ?s.frame-p.lastOffense-(prev.startup+prev.active+prev.recovery-1):Infinity;
  const pace=({recruit:1.35,normal:1,veteran:.85,extreme:.7,boss:.6})[s.options.aiLevel49]||1;
  const rest=Math.round(plan.rest*pace);
  if(since>=0&&since<rest)return idle;
  if(input.guard)return input;
  const dir=o.x>p.x?1:-1,body=engine.box(p),target=engine.box(o);
  const gap=Math.max(0,dir>0?target.x-body.x-body.w:body.x-target.x-target.w);
  const scale=spatial?.ratio(p)||1;
  const stride=4.4*Math.max(.78,Math.min(1.2,p.f.speed||1))*(spatial?.movementScale?.(p)??1);
  const walk=d=>({...idle,left:d<0,right:d>0});
  if(plan.back&&since>=rest&&since<rest+plan.back&&gap<Math.max(65,110*scale)){
   const bounds=spatial?.actorLimits(s,p)||{left:65,right:1215};
   if((dir>0?p.x-bounds.left:bounds.right-p.x)>stride)return walk(-dir);
  }
  if(!ready)return gap>stride*2?walk(dir):idle;

  // Test the actual engine rectangles, including asymmetric bodies and small
  // opponents. This hypothetical active frame never enters the match state.
  function fits(slot){
   if(!available(engine,s,p,o,slot))return false;
   const move=kit.moves[slot];
   if(move.kind==='mobility')return gap<75;
   if(move.kind!=='melee')return false;
   const box=engine.hitbox({...p,face:dir,attack:{def:move,t:move.startup}});
   if(!box)return false;
   const advance=Math.max(0,move.travel||0)*move.active;
   if(dir<0)box.x-=advance;
   box.w+=advance;
   return engine.overlap(box,target);
  }
  const beat=p.stats.starts+Math.floor(p.stats.starts/plan.close.length)+s.round-1;
  const choose=slot=>({...idle,slot});
  if(fits('super'))return choose('super');
  const preferred=plan.close[beat%plan.close.length];
  if(fits(preferred))return choose(preferred);
  // Step into a short opening instead of always repeating the longest move.
  // At the stage edge the rig can reach its own limit before the opponent.
  const bounds=spatial?.actorLimits(s,p)||{left:65,right:1215};
  const room=dir>0?bounds.right-p.x:p.x-bounds.left;
  if(room>stride&&gap>stride*2&&gap<Math.max(100*scale,body.w*.25)&&
     kit.moves[preferred]?.kind==='melee')return walk(dir);
  for(const slot of [kit.signature?.from,...plan.close,'low','heavy','light']){
   if(slot!==p.lastStarted&&fits(slot))return choose(slot);
  }
  if(fits(p.lastStarted))return choose(p.lastStarted);

  const resource=kit.resource,charge=p.r/resource.max;
  if(gap>Math.max(110,body.h*.34)&&(resource.kind==='heat'?charge>.76:charge<.2)&&
     available(engine,s,p,o,'utility'))return choose('utility');
  const opening=plan.open.length?plan.open[beat%plan.open.length]:null;
  if(opening==='dash'&&gap>stride*25)return {...walk(dir),dash:true};
  if(opening && available(engine,s,p,o,opening)){
   const move=kit.moves[opening];
   if(move.kind==='projectile'&&kit.moves.super.kind==='projectile'&&available(engine,s,p,o,'super'))return choose('super');
   if(!move.blink||gap>move.blink*.7)return choose(opening);
  }
  if(room<=stride){
   for(const slot of ['special','specialBack','specialDown']){
    if(kit.moves[slot]?.kind==='projectile'&&available(engine,s,p,o,slot))return choose(slot);
   }
   return idle;
  }
  return walk(dir);
 }
 // Individual duel scores. Breath and exit are ticks after recovery; the
 // distance and contact phrases advance on accepted moves, including links.
 // "link" is the incarnation's own starter. Only Pass 8 may confirm its second hit.
 function duel(breath,exit,far,near){
  return {breath,exit,far:far.split(' '),near:near.split(' ')};
 }
 const fighters={
  // Shadow Moses. Meryl hesitates, Fox vanishes before closing, Wolf settles.
  core__solid:duel(9,5,'step special step specialDown','link specialForward link low throw'),
  core__meryl_mgs1:duel(18,9,'special step specialDown step','link heavy specialBack link specialForward'),
  core__ocelot_mgs1:duel(14,16,'special specialDown step specialForward step','specialForward link low special link'),
  core__fox:duel(7,0,'specialForward dash step','link specialDown special link heavy'),
  core__liquid:duel(6,0,'dash step step','link specialForward specialDown link special'),
  core__mantis:duel(17,12,'specialDown specialForward step special step','specialForward link low specialDown link'),
  core__raven:duel(19,2,'specialBack specialForward step special step','specialDown link throw heavy link'),
  core__wolf:duel(20,19,'specialForward special step special step','specialBack link specialDown link throw'),
  // Big Shell and the Tanker. Different entries, even with a shared base kit.
  core__snake_mgs2:duel(10,8,'step special step specialDown step','link specialForward specialBack low link'),
  core__raiden_mgs2:duel(13,4,'special dash step specialDown step','specialForward link throw low link'),
  core__olga_mgs2:duel(16,3,'specialDown step special step','link specialForward heavy link specialBack'),
  core__olga_ninja:duel(8,13,'step specialForward dash step','specialDown link specialForward special link'),
  core__ocelot_mgs2:duel(15,6,'specialDown specialForward step special step','link low specialForward heavy link'),
  core__vamp:duel(9,11,'specialDown dash step','specialForward link specialDown low link'),
  core__fatman:duel(13,18,'specialBack special step','specialDown link specialBack throw link'),
  core__solidus:duel(12,0,'specialForward step dash step','specialDown link special heavy link'),
  // The Boss draws the opponent in. Her pupil uses cover; EVA breaks contact.
  core__boss:duel(11,2,'step step specialDown','link special specialForward link throw'),
  core__snake:duel(12,7,'specialBack step special step','link specialForward low link specialDown'),
  core__ocelot:duel(8,0,'specialForward special step dash','link specialDown heavy specialForward link'),
  core__eva_mgs3:duel(9,14,'specialDown step dash special step','specialForward link specialBack low link'),
  core__volgin:duel(15,1,'specialDown specialForward step special step','special link throw heavy link'),
  // Outer Heaven, Zanzibar, San Hieronymo, Lobito and Gindra.
  core__snake_mg1:duel(14,7,'step special step','link heavy specialForward low link'),
  core__snake_mg2:duel(11,10,'specialDown step step','link specialBack specialForward link low'),
  core__snake_mpo:duel(10,3,'step dash special step','specialDown link specialForward heavy link'),
  core__snake_acid:duel(16,11,'specialForward special step specialDown step','link specialBack low link throw'),
  core__viper:duel(10,15,'specialDown step specialForward step','special link specialBack specialForward link'),
  // Diamond Dogs and the final crossing. Keep the two generations distinct.
  core__venom:duel(12,0,'special step dash step','specialBack link specialForward specialDown link'),
  core__quiet:duel(10,17,'specialForward specialDown step special step','link specialBack low link heavy'),
  core__ocelot_mgsv:duel(12,10,'step specialDown step special','link specialForward throw link low'),
  core__old_snake:duel(19,9,'specialBack step special step','specialForward link low specialBack link'),
  core__meryl_mgs4:duel(9,3,'special step dash specialDown step','specialForward link throw link low'),
  core__raiden_mgs4:duel(10,2,'step specialForward step','link specialDown special link throw'),
  core__vamp_mgs4:duel(12,6,'special dash specialDown step','link specialForward low special link'),
  core__liquid_ocelot:duel(8,4,'step dash step','specialDown link specialForward link special'),
  // Revengeance. Posture and spacing distinguish the sword users; the others
  // can call support, shift position, reinforce or recover when appropriate.
  core__raiden:duel(6,0,'dash step dash','specialForward link specialDown special link'),
  core__sam:duel(13,8,'specialForward step step','special link specialDown heavy link'),
  core__mistral:duel(8,7,'step specialForward step','specialDown link special specialForward link'),
  core__monsoon:duel(9,12,'specialForward specialDown step','link specialForward special low link'),
  core__sundowner:duel(14,0,'specialDown step specialBack step','specialForward link special specialDown link'),
  core__armstrong:duel(17,0,'step specialDown step','special link throw specialDown link'),
  // Field operators. Lost timing, disguise and control of the opponent's pace.
  core__johnny_mgs4:duel(21,5,'step specialDown special step','specialForward link specialBack heavy link'),
  core__laughing_octopus:duel(12,15,'specialBack specialDown step','special link specialForward specialBack link'),
  core__screaming_mantis:duel(16,13,'step special step specialForward','special link specialBack throw link'),
  // The three parasite variants close, resist or disengage on different beats.
  core__skull_mist:duel(7,4,'special dash step','link specialForward specialBack low link'),
  core__skull_armor:duel(14,0,'specialDown step dash','special link heavy specialForward link'),
  core__skull_sniper:duel(13,20,'specialDown special step step','specialBack link specialForward low link'),
  // AC!D. Alternate COST management, barriers and decoys.
  core__teliko:duel(9,7,'special step specialDown dash','specialForward link low specialBack link'),
  core__leone:duel(16,4,'specialBack step specialForward special step','link heavy throw specialBack link'),
  core__clown:duel(12,14,'specialBack step specialForward step','specialDown link specialBack low link'),
  core__venus:duel(10,9,'specialDown specialForward step special step','link specialBack heavy link throw'),
  // Two incarnations of Fox and Fortune's barrier.
  core__fox_mg2:duel(8,0,'step dash dash','specialForward link specialDown special link'),
  core__null_mpo:duel(6,3,'step dash step','specialForward link special specialDown link'),
  core__fortune:duel(15,17,'specialDown specialForward special step','link specialBack throw link low'),
  // Cobra Unit. Swarm, concealment, long pauses in sunlight and rising passes.
  core__pain:duel(11,8,'specialDown specialForward step special step','link specialBack heavy link special'),
  core__fear:duel(7,17,'specialBack dash step special','specialDown link specialForward specialBack link'),
  core__end:duel(23,18,'specialDown special step specialForward step','link specialForward low throw link'),
  core__fury:duel(15,5,'specialBack step special step','specialForward link specialDown special link'),
  // MSF and Camp Omega. Contact relays, supply breaks and short extractions.
  core__snake_pw:duel(7,1,'dash step special step','specialForward link specialDown throw link'),
  core__kaz_pw:duel(14,13,'special step specialDown step step','link specialBack specialForward heavy link'),
  core__snake_gz:duel(11,16,'step specialBack special step','specialForward link specialBack low link'),
  // The optional original mode remains opt-in at roster level.
  oc__parallaxe:duel(12,13,'step utility specialForward step','special link specialBack utility link')
 };
 function fighterPlan(f){
  return Object.hasOwn(fighters,f?.uid)&&f.visual?.kind!=='machine'?fighters[f.uid]:null;
 }
 function automaticDuel(s,p){
  const profiles=s.options?.aiProfile49;
  const profile=typeof profiles==='string'?profiles:profiles?.[p.slot];
  return (!profile||profile==='balanced')&&!s.teams&&!s.options?.teams&&!s.options?.training;
 }
 function playDuel(engine,s,p,o,plan,input,ready){
  const kit=p.f.combat,sig=kit?.signature;
  if(!sig||!kit.moves||input.guard||input.teamAction||p.attack||p.hit||p.blockstun||
     !p.onGround||p.life<=0||o.life<=0)return input;
  const idle=engine.empty();
  if(p.cool)return idle;
  const moves=kit.moves,previous=moves[p.lastStarted],spatial=root.CQC_PASS19_VERSUS_SPATIAL;
  const pace=({recruit:1.35,normal:1,veteran:.85,extreme:.7,boss:.6})[s.options.aiLevel49]||1;
  const beat=p.stats.starts+s.round-1,dir=o.x>=p.x?1:-1,distance=Math.abs(o.x-p.x);
  const walk=direction=>({...idle,left:direction<0,right:direction>0});
  const choose=slot=>({...idle,slot});
  // Echo the opening pose in the short silence between phrases. Crouch and
  // guard are normal player inputs; a dropped guard leaves a real opening.
  const opening=root.CQC_GESTES?.[p.f.uid]?.[3]?.split(' ')[2]||'i';
  const elapsed=previous&&p.lastOffense>p.lastHit&&p.lastStarted!=='utility'
   ?s.frame-p.lastOffense-(previous.startup+previous.active+previous.recovery-1):Infinity;
  const pause=Math.round(plan.breath*pace);
  if(elapsed>=0&&elapsed<pause){
   const pose=opening[beat%opening.length].toLowerCase();
   if(elapsed>=pause/2 && (pose==='c'||pose==='g'))return {...idle,down:pose==='c',guard:pose==='g'};
   return idle;
  }
  const me=engine.box(p),them=engine.box(o);
  const gap=Math.max(0,dir>0?them.x-me.x-me.w:me.x-them.x-them.w);
  const bounds=spatial?.actorLimits(s,p)||{left:65,right:1215};
  const room=dir>0?bounds.right-p.x:p.x-bounds.left;
  const behind=dir>0?p.x-bounds.left:bounds.right-p.x;
  const approach=plan.far[beat%plan.far.length];
  const resource=kit.resource;
  const ratio=p.r/resource.max,low=['heat','cost'].includes(resource.kind)?ratio>.74:ratio<.21;
  const lowGuard=p.guard<20;
  if(plan.exit&&elapsed>=pause&&elapsed<pause+plan.exit&&gap<135&&behind>5&&
     !p.buffs.cloak&&!p.buffs.power&&!p.buffs.armor)return walk(-dir);
  // The steady passive is earned in the engine by remaining still. Waiting
  // here is conditional on a real ranged opportunity, never an endless pose.
  const settle=kit.passive.steady&&moves[approach]?.kind==='projectile'&&
   ['precision','rail'].includes(moves[approach].tag)&&
   approach!==p.lastStarted&&gap>145&&distance<=moves[approach].reach&&!low&&
   !(o.crouch&&moves[approach].level==='high')&&
   available(engine,s,p,o,approach);
  if(settle&&(!ready||(!p.steady&&p.still<36)))return {...idle,down:opening[0].toLowerCase()==='c'};
  if(!ready)return gap>7&&room>1?walk(dir):idle;

  const can=slot=>available(engine,s,p,o,slot)&&
   !(moves[slot].level==='throw'&&s.options.mutators49?.includes('no_throws'));
  function contact(slot,margin=0){
   const move=moves[slot];
   if(move?.kind!=='melee'||!can(slot))return false;
   const box=engine.hitbox({...p,face:dir,attack:{def:move,t:move.startup}});
   if(!box)return false;
   const advance=Math.max(0,move.travel||0)*move.active;
   if(dir<0)box.x-=advance;
   box.w+=advance;
   return engine.overlap(box,margin?{...them,x:them.x+dir*margin}:them);
  }
  function works(slot){
   const m=moves[slot];
   if(!m||!can(slot))return false;
   switch(m.kind){
    case 'melee':return contact(slot);
    case 'projectile':return gap>45&&distance<=m.reach&&!(o.crouch&&m.level==='high');
    case 'mobility':return (m.blink||m.travel)<0?behind>65&&gap<125:gap>65&&room>70;
    case 'buff':return m.target==='enemy'?!o.buffs[m.buff]&&distance<(m.reach||600):gap>75;
    case 'mark':return distance<m.reach&&gap>80;
    case 'recover':return gap>130&&ratio>.33&&resource.kind==='cost';
    case 'stationaryMine':return o.onGround&&!o.buffs.cloak&&o.still>=(m.requiresStillFrames||60);
    case 'trap':return gap<180&&!s.traps.some(t=>!t.dead&&t.owner===p.slot);
    case 'observe':return p.visibleTrace&&s.frame-p.visibleTrace.frame<=2&&!o.buffs.cloak&&distance<=m.reach;
    default:return false;
   }
  }
  // Decisions below use visible, already committed actions and current state.
  // Native defense and confirmed links have already taken priority above.
  if(o.attack?.t>5&&o.attack.t<o.attack.def.startup&&gap<90&&
     moves.specialBack.kind==='parry'&&can('specialBack')&&beat%3!==1)return choose('specialBack');
  if(moves.specialForward.kind==='detonate'&&can('specialForward')&&s.traps.some(t=>
     !t.dead&&t.owner===p.slot&&t.age>=t.arm&&Math.abs(t.x-o.x)<t.def.reach))return choose('specialForward');
  if(gap>140){
   const heal=moves.specialBack.kind==='heal'?'specialBack':'specialForward';
   if(moves[heal].kind==='heal'&&p.gray>=140&&p.regenUsed<(kit.passive.regenBudget||900)&&can(heal))return choose(heal);
   if(low&&['reload','recover'].includes(moves.utility.kind)&&can('utility'))return choose('utility');
  }
  if(works('super'))return choose('super');
  if(o.block&&gap<40){
   for(const slot of ['specialForward','special','throw'])if(moves[slot].level==='throw'&&contact(slot))return choose(slot);
   if(!o.crouch&&contact('low'))return choose('low');
  }
  if(!o.onGround&&moves.specialDown.launch&&contact('specialDown'))return choose('specialDown');
  const close=plan.near[beat%plan.near.length];
  if(close!=='link'&&works(close)&&gap<155&&close!==p.lastStarted)return choose(close);
  // A long opener followed by a short contact needs room for knockback.
  // Don't spend the second hit before the native engine confirms the first.
  const linking=!p.cooldowns.signature&&contact(sig.from);
  if(linking&&(gap<=8||contact(sig.to,24)))return choose(sig.from);
  if(gap>8&&room>5&&(linking||(gap<90&&close==='link')))return walk(dir);
  if(approach==='dash'&&gap>165&&room>110&&!lowGuard)return {...walk(dir),dash:true};
  if(approach!==p.lastStarted&&works(approach))return choose(approach);
  if(gap<95||room<5){
   for(const slot of [close,'low','heavy','light','special','specialDown'])if(works(slot))return choose(slot);
  }
  return room>1?walk(dir):idle;
 }
 function attachEngine(engine){
  if(!engine||typeof engine.cpu!=='function')return engine;
  if(attached.has(engine))return engine;
  const originalCpu=engine.cpu;
  engine.cpu=function(state,actor,opponent){
   const ready=!(actor.cpuWait>0);
   // Keep the engine's seeded draws, defense, tag requests and confirmed links.
   const input=originalCpu.call(this,state,actor,opponent);
   // cpu49 treats zero as a missing timer and restores its reaction delay.
   if(actor.cpuWait===0)actor.cpuWait=-1;
   if(actor.ai!==true||state.phase!=='fight'||state.finished||state.options?.replay)return input;
   const plan=planFor(actor.f);
   if(plan)return decide(engine,state,actor,opponent,plan,input,ready);
   const fighter=fighterPlan(actor.f);
   return fighter&&automaticDuel(state,actor)?playDuel(engine,state,actor,opponent,fighter,input,ready):input;
  };
  attached.set(engine,originalCpu);
  return engine;
 }
 const api={attachEngine,attached:engine=>attached.has(engine),
  hasStyle:f=>!!(planFor(f)||fighterPlan(f)),fighterUIDs:Object.freeze(Object.keys(fighters)),
  machineUIDs:Object.freeze(Object.keys(machines)),
  scope:'Versus CPU timer, automatic duels and P38 machine movement and pacing. Only ordinary combat inputs.'};
 root.CQC_PASS10_CPU_AI=api;
 attachEngine(root.CQCCombat048Pass8||root.CQCCombat046||root.CQCCombat045);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
