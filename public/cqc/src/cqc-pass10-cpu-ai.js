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
   return plan?decide(engine,state,actor,opponent,plan,input,ready):input;
  };
  attached.set(engine,originalCpu);
  return engine;
 }
 const api={attachEngine,attached:engine=>attached.has(engine),
  hasStyle:f=>!!planFor(f),machineUIDs:Object.freeze(Object.keys(machines)),
  scope:'Versus CPU timer and P38 machine movement and pacing. Only ordinary combat inputs.'};
 root.CQC_PASS10_CPU_AI=api;
 attachEngine(root.CQCCombat048Pass8||root.CQCCombat046||root.CQCCombat045);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
