/* Historical duel engine, with opt-in P74 tag/assist teams. No teams option preserves the duel path. */
/* CQC Versus 0.48 — repertoire combat, finishers, remapping and deterministic local replays. */
(function(root){'use strict';
const FLOOR=568,LEFT=65,RIGHT=1215,SLOTS=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const copy=x=>JSON.parse(JSON.stringify(x));
const spatial=()=>root.CQC_PASS19_VERSUS_SPATIAL,bodyY=(p,h)=>spatial()?.bodyY(p,h)??p.y-h,bodyPoint=(p,x,y)=>spatial()?.bodyPoint(p,x,y)||{x:p.x+p.face*x,y:p.y-y};
const actorX=(s,p,x)=>spatial()?.clampActor(s,p,x)??clamp(x,LEFT,RIGHT),arena=(s)=>spatial()?.arena(s)||{left:LEFT,right:RIGHT};
const teams=()=>root.CQC_P74_TEAMS;
const teamHooks=()=>({floor:FLOOR,empty,start,costAllowed,clampActor:actorX});
const onField=s=>teams()?.actors(s)||[s.a,s.b];
const targets=(s,p)=>s.teams?(teams()?.targets(s,p)||[other(s,p)]):[other(s,p)];
const owner=(s,e)=>teams()?.owner(s,e)||actors(s)[e.owner];
const actorKey=p=>teams()?.key(p)||String(p.slot);
const boundedDraws=s=>s.options.veilbreakDraws===true&&!s.options.training;
const empty=()=>({left:false,right:false,down:false,guard:false,jump:false,dash:false,tech:false,slot:null});
const slotName={special:'I',specialDown:'↓ + I',specialForward:'AVANT + I',specialBack:'ARRIÈRE + I',super:'O',utility:'L',light:'J',heavy:'K',low:'↓ + J',throw:'U'};
function rand(s){let x=s.seed>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0;return(s.seed>>>0)/4294967296;}
function event(s,type,actor,extra={}){const e={frame:s.frame,type,actor:actor?.slot??-1,...extra};s.events.push(e);if(s.events.length>180)s.events.shift();s.metrics[type]=(s.metrics[type]||0)+1;return e;}
function fx(s,x,y,kind,tag='tactical',text=''){s.fx.push({x,y,kind,tag,text,t:kind==='blast'?26:40,max:kind==='blast'?26:40});if(s.fx.length>100)s.fx.shift();}
function makeActor(f,slot){if(!f?.combat?.moves)throw Error('Missing authored combat profile: '+f?.uid);const c=f.combat,r=c.resource;return{
 f,slot,x:slot?900:380,y:FLOOR,vx:0,vy:0,face:slot?-1:1,life:10000,max:10000,gray:0,regenUsed:0,meter:0,guard:100,
 r:['heat','cost'].includes(r.kind)?0:r.max,resourceDelay:0,hit:0,blockstun:0,block:false,crouch:false,onGround:true,
 attack:null,state:'idle',stateT:0,cool:0,flash:0,projectiles:[],wins:0,ai:false,buffs:{},statuses:{},cooldowns:{},
 lastHit:-999,lastOffense:-999,still:0,steady:false,lastTech:-999,throwProtect:0,shockImmune:0,sleepImmune:0,drowsy:0,
 comboHits:0,comboStun:0,comboQuiet:0,sequence:0,lastStarted:null,lastActivation:null,chainDepth:0,chainQuiet:0,feedback:'',feedbackT:0,
 stats:{attempts:0,starts:0,activations:0,hits:0,damage:0,parries:0,blocked:0,healed:0,denied:0},cpuWait:0,cpuGuard:0
 };}
function create(a,b,options={}){const s={version:'0.45',a:makeActor(a,0),b:makeActor(b,1),frame:0,seed:(options.seed??987654321)>>>0,
 timerStart:options.training?0:(options.seconds??99)*60,timer:options.training?0:(options.seconds??99)*60,
 rounds:options.rounds??2,round:1,phase:options.training||options.skipIntro?'fight':'intro',phaseT:options.training||options.skipIntro?0:100,
 finished:false,roundWinner:null,winner:null,projectiles:[],traps:[],fx:[],events:[],metrics:{},nextId:1,
 options:{training:false,dummy:'idle',autoheal:false,freeMeter:false,freeResource:false,...options},idleTraining:0};
 if(boundedDraws(s)){s.drawStreak=0;s.matchDecided=false;}
 s.b.ai=options.mode==='cpu';teams()?.create(s,makeActor);spatial()?.placeRound(s);return s;}
function actors(s){return[s.a,s.b];}
function other(s,p){return p.slot===0?s.b:s.a;}
function reset(s,{keepWins=true}={}){const oldA=s.a,oldB=s.b;if(!teams()?.reset(s,makeActor,keepWins)){s.a=makeActor(oldA.f,0);s.b=makeActor(oldB.f,1);s.a.ai=oldA.ai;s.b.ai=oldB.ai;
 if(keepWins){s.a.wins=oldA.wins;s.b.wins=oldB.wins;}}s.timer=s.timerStart;s.phase=s.options.training?'fight':'intro';s.phaseT=s.options.training?0:90;
 if(boundedDraws(s)){s.matchDecided=false;if(!keepWins)s.drawStreak=0;}
 s.projectiles=[];s.traps=[];s.fx=[];s.roundWinner=null;s.idleTraining=0;spatial()?.placeRound(s);event(s,'roundReset',null);return s;}
function baseBox(p){const reviewed=root.CQC_PASS8_COMBAT_FIDELITY?.hurtbox(p);if(reviewed)return reviewed;
 const authored=p.f.combat.simulationBody;if(authored&&[authored.width,authored.height].every(n=>Number.isFinite(n)&&n>0)){const low=p.crouch||p.attack?.def.lowProfile,h=low?(Number.isFinite(authored.crouchHeight)&&authored.crouchHeight>0?authored.crouchHeight:authored.height*.53):authored.height;return{x:p.x-authored.width/2,y:p.y-h,w:authored.width,h};}
 const k=p.f.visual?.kind,species=p.f.visual?.species,small=p.f.combat.key==='small_drone'||species==='monkey';
 const low=k==='quadruped'||p.f.combat.key==='wolf_robot'||p.f.combat.key==='crying';
 const w=small?60:low?140:k==='machine'?125:78;let h=small?90:low?134:k==='machine'?210:230;
 if(species==='horse')h=185;if(p.crouch||p.attack?.def.lowProfile)h*=.53;return{x:p.x-w/2,y:p.y-h,w,h};}
function box(p){const b=baseBox(p),world=spatial()?.transformBox(p,b)||b;return spatial()?.contactBox(p,world)||world;}
function overlap(a,b){return a&&b&&a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function inActive(a){return a&&a.t>=a.def.startup&&a.t<a.def.startup+a.def.active;}
function hitbox(p){const a=p.attack;if(!inActive(a)||a.def.kind!=='melee')return null;const d=a.def,r=d.reach*clamp(p.f.reach||1,.85,1.25),lo=d.level==='low',h=lo?62:Math.min(155,d.height?d.height:155),top=d.height|| (lo?62:190);const b={x:p.face>0?p.x:p.x-r,y:p.y-top,w:r,h},world=spatial()?.transformBox(p,b)||b;return spatial()?.contactAttack(p,world)||world;}
function isGun(m){return m.kind==='projectile'&&['ballistic','precision','tranq','rail','rocket'].includes(m.tag);}
function costAllowed(p,d){const r=p.f.combat.resource,c=d.cost||0;return ['heat','cost'].includes(r.kind)?p.r+c<=r.max+.001:p.r>=c;}
function denied(s,p,why){p.stats.denied++;p.feedback=why;p.feedbackT=48;event(s,'denied',p,{why});return false;}
// Remaining legal input frames at the next simulation step. A short
// recovery can end the current action before the usual cancel deadline.
function linkFramesLeft(p,slot){
 const a=p.attack;
 if(!a||!a.confirmed||p.chainDepth>=2||a.t<a.def.startup||
    !p.f.combat.links?.some(l=>l[0]===a.name&&l[1]===slot))return 0;
 return Math.max(0,a.def.startup+a.def.active+Math.min(a.def.recovery,12)-a.t);
}
function start(s,p,slot){const d=p.f.combat.moves[slot];p.stats.attempts++;if(!d)return denied(s,p,'Technique inconnue');
 const previous=p.attack;
 if(previous&&!linkFramesLeft(p,slot))return false;
 if(p.hit>0||p.blockstun>0||p.cool>0||p.life<=0)return false;
 if(d.requiresStagger&&!(other(s,p).hit>0&&s.frame-other(s,p).lastHit<40))return denied(s,p,'Créer une ouverture par un impact de lame');
 if(d.level==='throw'&&!p.onGround)return denied(s,p,'Saisie au sol uniquement');
 if((d.launchSelf||d.blink||['reload','recover','heal','trap','stationaryMine','recallTrap','observe'].includes(d.kind))&&!p.onGround)return denied(s,p,'Action au sol uniquement');
 if(p.statuses.disarm?.t>0&&isGun(d))return denied(s,p,'Arme désarmée temporairement');
 if(p.cooldowns[slot]>0)return denied(s,p,'Technique en récupération');
 if((d.meter||0)>p.meter)return denied(s,p,'Jauge tactique insuffisante');
 if(!costAllowed(p,d))return denied(s,p,p.f.combat.resource.kind==='ammo'?'Recharger avec L / H':'Ressource indisponible');
 // Only consume a confirmed attack after the follow-up has passed all gates.
 if(previous){p.chainDepth++;p.chainQuiet=0;event(s,'confirmCancel',p,{from:previous.name,slot});}
 const old=p.r;p.r=clamp(p.r+(['heat','cost'].includes(p.f.combat.resource.kind)?1:-1)*(d.cost||0),0,p.f.combat.resource.max);p.meter-=d.meter||0;p.resourceDelay=80;
 p.cooldowns[slot]=d.cooldown||0;p.attack={name:slot,def:d,t:0,id:++p.sequence,hit:false,activated:false,confirmed:false,steady:p.steady,face:p.face};p.state='attack';p.block=false;p.vx=0;p.lastStarted=slot;p.stats.starts++;
 if(previous?.signatureTarget!=null&&p.f.combat.signature?.to===slot)p.attack.followTarget=previous.signatureTarget;
 if(!['heal','recover','reload'].includes(d.kind)){p.lastOffense=s.frame;if(d.kind!=='buff'||d.buff!=='cloak')delete p.buffs.cloak;}
 if(d.kind==='projectile'||d.damage>0){p.steady=false;p.still=0;}event(s,'start',p,{slot,name:d.name,cost:d.cost,resourceBefore:old,resourceAfter:p.r});return true;}
function canParry(p,m,projectile){const a=p.attack;if(!inActive(a)||a.def.kind!=='parry'||m.level==='throw')return false;
 if(projectile)return a.def.parryMode==='projectile'&&!['explosive','fire','rocket'].includes(m.tag)&&!m.fuse;
 return a.def.parryMode==='melee';}
function heal(s,p,n,budget){const cap=budget??(p.f.combat.passive.regenBudget||900);const amount=Math.max(0,Math.min(n,p.gray,10000-p.life,cap-p.regenUsed));if(!amount)return 0;p.life+=amount;p.gray-=amount;p.regenUsed+=amount;p.stats.healed+=amount;event(s,'heal',p,{amount});return amount;}
function buffHit(p,name){const b=p.buffs[name];if(!b||b.t<=0)return false;b.hits--;if(b.hits<=0)delete p.buffs[name];return true;}
function applyStatus(s,a,d,m){const machine=d.f.combat.passive.machine||d.f.visual?.kind==='machine',status=m.status;
 if(m.disarm){d.statuses.disarm={t:m.disarm};fx(s,d.x,bodyY(d,245),'text','counter','DÉSARMÉ');event(s,'disarm',a,{target:d.slot,frames:m.disarm});}
 if(!status)return;
 if(status==='drowsy'){if(machine||d.sleepImmune>0)return;d.drowsy=clamp(d.drowsy+(m.potency||25),0,100);d.statuses.drowsy={t:120};event(s,'drowsy',a,{target:d.slot,gauge:d.drowsy});if(d.drowsy>=100){d.hit=Math.max(d.hit,14);d.drowsy=0;d.sleepImmune=180;fx(s,d.x,bodyY(d,245),'text','tranq','ÉTOURDISSEMENT BREF');}return;}
 if(status==='poison'||status==='burn'){if(machine&&status==='poison')return;if(!d.statuses[status])d.statuses[status]={t:Math.min(210,m.duration||120),budget:status==='poison'?240:180};event(s,status,a,{target:d.slot});return;}
 if(status==='shock'){if(d.shockImmune>0)return;d.shockImmune=120;d.hit=clamp(d.hit+6,0,36);d.statuses.shock={t:36};if(machine){d.r=['heat','cost'].includes(d.f.combat.resource.kind)?Math.min(d.f.combat.resource.max,d.r+40):Math.max(0,d.r-40);d.buffs={};event(s,'emp',a,{target:d.slot});fx(s,d.x,bodyY(d,130),'ring','electric','EMP');}else event(s,'shock',a,{target:d.slot});return;}
 if(status==='marked'){d.statuses.marked={t:m.duration||120};delete d.buffs.cloak;return;}
 if(status==='slow'){if(!d.statuses.slow)d.statuses.slow={t:clamp(m.duration||100,30,140)};event(s,'slow',a,{target:d.slot});}
}
function damage(s,a,d,m,{projectile=null,forced=false,scale=1}={}){if(root.CQC_PASS19_SMOKE?.isMove(m))return{hit:false,nonDamaging:true};if(d.life<=0)return {hit:false};const throwing=m.level==='throw';
 if(throwing&&(d.hit>0||d.blockstun>0||!d.onGround||d.throwProtect>0||!a.onGround))return{hit:false};
 // Optional drawing snapshot. No visual record enters the event log or the replay.
 const stamp=root.CQC_IMPACTS?.capture?.(a,d,m,projectile,box(d),m.kind==='melee'?hitbox(a):null);
 if(throwing&&s.frame-d.lastTech<=7){d.throwProtect=a.throwProtect=65;a.hit=d.hit=10;a.attack=d.attack=null;a.vx=-a.face*4;d.vx=a.face*4;event(s,'throwTech',d);fx(s,(a.x+d.x)/2,(bodyY(a,160)+bodyY(d,160))/2,'ring','counter','DÉCHOPE');stamp?.(s.fx.at(-1),'escape');return{hit:true,teched:true};}
 const frontal=(a.x-d.x)*d.face>=-8;
 if(!forced&&frontal&&canParry(d,m,!!projectile)){
  const par=d.attack.def;d.stats.parries++;d.meter=clamp(d.meter+10+(d.f.combat.passive.parryMeter||0),0,100);
  if(par.restoreOnParry) {d.r=clamp(d.r+par.restoreOnParry,0,d.f.combat.resource.max);}
  if(projectile&&projectile.reflections<1){projectile.owner=d.slot;projectile.ownerActorId=d.actorId;projectile.vx=-projectile.vx;projectile.face=d.face;projectile.reflections++;projectile.hitTargets={};projectile.damageScale*=.85;projectile.x=bodyPoint(d,62,0).x;event(s,'reflect',d,{projectile:projectile.id});}
  else{if(projectile)projectile.dead=true;a.hit=32;a.attack=null;a.vx=d.face*7;damage(s,d,a,{...par,kind:'melee',level:'mid',tag:'counter'}, {forced:true});event(s,'parry',d,{target:a.slot});}
  fx(s,d.x,bodyY(d,140),'ring','counter','PARADE');stamp?.(s.fx.at(-1),projectile?.owner===d.slot?'reflect':'parry');d.attack=null;d.cool=16;return{hit:true,parried:true};
 }
 if(!forced&&projectile&&frontal&&d.buffs.barrier&& !['fire','explosive','rocket'].includes(m.tag)&&!m.fuse){buffHit(d,'barrier');projectile.dead=true;event(s,'barrier',d);fx(s,d.x,bodyY(d,130),'ring','shield','DÉVIÉ');stamp?.(s.fx.at(-1),'barrier');return{hit:true,blocked:true};}
 const blocking=!forced&&d.block&&frontal&&!throwing&&(m.level!=='low'||d.crouch);
 const armor=!forced&&!throwing&&!['electric','emp','rail'].includes(m.tag)&&!!d.buffs.armor;
 const reactive=!forced&&!throwing&&!['electric','emp','rail'].includes(m.tag)&&!!d.buffs.reactive;
 let escaped=false;
 const base=Math.max(0,m.damage||0)*clamp(a.f.power||1,.85,1.18)*scale*(projectile?.damageScale||1);
 const precision=(m.tag==='precision'||m.tag==='rail')&&(projectile?.steady||a.attack?.steady)?1.15:1;
 const marked=!!d.statuses.marked&&(!!projectile||(a.f.combat.passive.markMelee||d.statuses.marked.contactUntil>s.frame)&&m.kind==='melee');
 const comboScale=clamp(1-.13*Math.max(0,d.comboHits),.35,1);let amount=Math.round(base*precision*(marked?1.12:1)*(a.buffs.power?1.24:1)*(a.buffs.taunt?1.16:1)*(d.buffs.taunt?1.2:1)*(d.buffs.power?1.08:1)*comboScale);
 // Optional arena rules act before damage is capped, so life, combos,
 // statistics and round results all account for the same single impact.
 if(!blocking&&!throwing){
  const scale=spatial()?.contactScale?.(d,m);
  if(scale!=null&&scale!==1){
   // Integer percentages must round half damage up (390 × 115% = 448.5).
   const percent=Math.round(scale*100);
   amount=Math.round(percent/100===scale?amount*percent/100:amount*scale);
  }
 }
 if(blocking){amount=Math.max(1,Math.round(amount*.12));d.guard=Math.max(0,d.guard-(m.damage||0)/36);d.blockstun=Math.min(20,6+Math.round((m.damage||0)/170));d.stats.blocked++;event(s,'block',d,{damage:amount,level:m.level,slot:m.slot});if(d.guard<=0){d.hit=28;d.blockstun=0;d.guard=35;d.block=false;event(s,'guardBreak',a);}}
 if(armor){amount=Math.round(amount*.35);buffHit(d,'armor');event(s,'armor',d);}
 if(reactive){amount=Math.round(amount*.42);buffHit(d,'reactive');event(s,'reactive',d);if(Math.abs(a.x-d.x)<150){const rd=Math.min(300,a.life-1);a.life-=rd;a.hit=20;a.attack=null;}}
 if(blocking)amount=Math.min(amount,Math.max(0,d.life-1));else amount=Math.min(amount,d.life);
 if(amount)spatial()?.recordDamage?.(s,d,m,amount);
 d.life-=amount;d.gray=clamp(d.gray+Math.round(amount*.35),0,10000-d.life);d.lastHit=s.frame;d.steady=false;d.still=0;d.flash=7;
 delete d.buffs.cloak;delete d.buffs.focus;if(marked)delete d.statuses.marked;
 if(!blocking&&!armor&&!reactive){
  d.comboHits++;d.comboQuiet=0;const stun=Math.min(35,throwing?32:14+Math.round(amount/100));d.hit=Math.max(d.hit,stun);d.comboStun+=stun;d.block=false;d.attack=null;d.cool=0;
  d.vx=(projectile?Math.sign(projectile.vx):a.face)*(throwing?8:5);if(m.launch&&d.comboHits<4){d.vy=m.launch;d.onGround=false;}
  if(throwing){d.throwProtect=110;a.throwProtect=Math.max(a.throwProtect,30);d.x=actorX(s,d,d.x+a.face*48);}
  if(d.comboStun>=105){d.hit=12;d.vx=a.face*14;d.throwProtect=150;d.comboStun=0;event(s,'comboEscape',d);escaped=true;}
  applyStatus(s,a,d,m);
  a.meter=clamp(a.meter+6,0,100);d.meter=clamp(d.meter+4,0,100);
  if(a.f.combat.passive.bladeEnergy&&['blade','knife','tentacle'].includes(m.tag))a.r=clamp(a.r+a.f.combat.passive.bladeEnergy,0,a.f.combat.resource.max);
  if(m.restoreEnergy&&(d.f.combat.passive.machine||d.f.combat.passive.bladeEnergy||d.f.visual?.outfit==='cyborg')){a.r=clamp(a.r+m.restoreEnergy,0,a.f.combat.resource.max);const restored=heal(s,a,m.heal||0,600);event(s,'zandatsu',a,{restored});fx(s,a.x,bodyY(a,220),'ring','electric','ZANDATSU');}
  if(a.attack){
   a.attack.confirmed=true;
   if(a.f.combat.signature&&m.kind==='melee'&&a.attack.def===m&&!forced&&!projectile)
    root.CQC_STYLES?.contact(s,a,d,a.attack,{event,fx,bodyY,heal,actorKey,actorX});
  }
 }
 a.stats.hits++;a.stats.damage+=amount;s.idleTraining=0;fx(s,d.x,bodyY(d,100),blocking?'guard':'hit',m.tag);event(s,'damage',a,{target:d.slot,amount,blocked:blocking,slot:m.slot,tag:m.tag});
 stamp?.(s.fx.at(-1),blocking?(d.blockstun?'guard':'break'):reactive?'reactive':armor?'armour':escaped?'escape':'hit',amount);
 return{hit:true,blocked:blocking,amount};
}
function explode(s,q){if(root.CQC_PASS19_SMOKE?.explode(s,q,{event}))return;if(q.dead)return;q.dead=true;const a=owner(s,q),radius=q.def.radius||90;
 fx(s,q.x,q.y,'blast',q.def.tag,'');event(s,'explosion',a,{id:q.id});
 const hb={x:q.x-radius,y:q.y-radius,w:radius*2,h:radius*2};for(const d of targets(s,a))if(overlap(hb,box(d)))damage(s,a,d,{...q.def,level:'mid'},{scale:q.damageScale||1});
 for(const tr of s.traps)if(tr.owner!==q.owner&&overlap(hb,{x:tr.x-20,y:tr.y-35,w:40,h:35}))tr.dead=true;
}
function spawn(s,p,m,atk,i){const heavy=['rocket','rail','explosive','fire'].includes(m.tag),origin=m.projectileOrigin?.[p.face],nativeOrigin=origin&&Number.isFinite(origin.forward)&&origin.forward>=0&&origin.forward<=220&&Number.isFinite(origin.height)&&origin.height>0&&origin.height<=330;const bodyAim=root.CQC_PASS19_NATIVE_AIM?.prepare(p,m,box(other(s,p)),{frame:s.frame});const point=spatial()?.projectilePoint(p,m,baseBox(p),{frame:s.frame})||{x:p.x+p.face*(nativeOrigin?origin.forward:52),y:p.y-(nativeOrigin?origin.height:m.height||Math.min(145,baseBox(p).h*.75))};const q={id:s.nextId++,owner:p.slot,ownerActorId:p.actorId,
 x:point.x,y:point.y,vx:p.face*(m.speed||15),vy:m.vy||0,
 def:m,damageScale:1,life:m.life||80,delay:i*(m.interval||0),age:0,kind:m.fuse?'grenade':m.tag==='psychic'?'orb':m.tag,
 face:p.face,reflections:0,bounces:m.bounces||0,returned:false,dead:false,hitTargets:{},steady:atk.steady,
 burstId:atk.id,hitMax:m.returnAt?2:1};
 if(root.CQC_PASS35_PW_BOX_ARTICULATION?.ownsProjectile?.(p,m))q.pass35BoxEmissionOwner={uid:p.f.uid,costume:p.f.costume||'original',attackId:atk.id};
 root.CQC_PASS40_VS_DELAYED_BURSTS?.register?.(s,p,m,atk,q);
 if(bodyAim?.valid){q.vx=bodyAim.velocity.vx;q.vy=bodyAim.velocity.vy;}s.projectiles.push(q);event(s,'projectile',p,{id:q.id,slot:m.slot,index:i});if(s.projectiles.length>60)s.projectiles.shift();return q;}
function activate(s,p,a){if(a.activated)return;a.activated=true;p.stats.activations++;p.lastActivation=a.name;const d=a.def,o=other(s,p);event(s,'activate',p,{slot:a.name,kind:d.kind,name:d.name});
 if(d.kind==='projectile'){for(let i=0;i<(d.count||1);i++)spawn(s,p,d,a,i);}
 if(d.kind==='trap'||d.kind==='stationaryMine'){if(d.kind==='stationaryMine'&&((o.still||0)<(d.requiresStillFrames||60)||!o.onGround||o.buffs.cloak)){p.feedback='AUCUN ARRÊT VISIBLE ASSEZ LONG';p.feedbackT=70;event(s,'mineMiss',p);return;}
  const owned=s.traps.filter(t=>t.owner===p.slot&&!t.dead);while(owned.length>=(d.maxTraps||2)){owned.shift().dead=true;}
  s.traps.push({id:s.nextId++,owner:p.slot,ownerActorId:p.actorId,x:clamp(d.kind==='stationaryMine'?o.x:p.x+p.face*(Math.min(d.reach||70,150)),arena(s).left,arena(s).right),y:FLOOR,age:0,life:d.duration||360,arm:d.arm||40,hp:d.hp||160,def:d,dead:false});
  event(s,'trapPlaced',p,{slot:a.name,targetPosition:d.kind==='stationaryMine'?o.x:null,arm:d.arm||40});
 }
 if(d.kind==='recallTrap'){let recalled=0;for(const tr of s.traps)if(tr.owner===p.slot&&!tr.dead&&Math.abs(tr.x-p.x)<=(d.reach||240)){tr.dead=true;recalled++;}p.feedback=recalled?'LEURRE RAPPELÉ':'AUCUN LEURRE À PORTÉE';p.feedbackT=65;event(s,'trapRecall',p,{recalled,reach:d.reach||240});}
 if(d.kind==='observe'){const trace=p.visibleTrace;if(trace&&s.frame-trace.frame<=2&&Math.abs(trace.x-p.x)<=(d.reach||380)&&!o.buffs.cloak){p.observedTrace={...trace};p.buffs.optic={t:d.duration||120,hits:1};o.statuses.marked={t:d.duration||120};p.feedback='TRACE VISIBLE MÉMORISÉE';p.feedbackT=75;fx(s,o.x,bodyY(o,245),'text','recon','TRACE OBSERVÉE');event(s,'observe',p,{target:o.slot,sample:{...trace}});}else{p.feedback='AUCUNE TRACE VISIBLE À PORTÉE';p.feedbackT=75;event(s,'observeMiss',p);}}
 if(d.kind==='detonate'){for(const tr of s.traps)if(tr.owner===p.slot&&!tr.dead&&tr.age>=tr.arm){explode(s,{...tr,def:{...tr.def,radius:tr.def.reach||90}});tr.dead=true;}event(s,'detonator',p);}
 if(d.kind==='buff'){const target=d.target==='enemy'?o:p;if(d.target!=='enemy'||Math.abs(o.x-p.x)<(d.reach||600)){target.buffs[d.buff]={t:d.duration||120,hits:d.hits||1};fx(s,target.x,bodyY(target,120),'ring',d.tag,d.buff==='cloak'?'CAMOUFLAGE':d.buff==='power'?'MODE RIPPER':d.buff==='taunt'?'PROVOQUÉ':d.name);event(s,'buff:'+d.buff,p,{target:target.slot});}}
 if(d.kind==='heal'){const amount=heal(s,p,d.heal||250);fx(s,p.x,bodyY(p,245),'text','recovery',amount?'+'+amount+' RÉCUPÉRABLE':'AUCUNE BLESSURE RÉCUPÉRABLE');}
 if(d.kind==='mark'){if(Math.abs(o.x-p.x)<(d.reach||600)){o.statuses.marked={t:d.duration||180};delete o.buffs.cloak;fx(s,o.x,bodyY(o,250),'text','recon','MARQUÉ');event(s,'mark',p,{target:o.slot});}}
 if(d.kind==='reload'){p.r=p.f.combat.resource.max;fx(s,p.x,bodyY(p,245),'text','reload','RECHARGÉ');event(s,'reload',p);}
 if(d.kind==='recover'){const r=p.f.combat.resource;p.r=clamp(p.r+(['heat','cost'].includes(r.kind)?-1:1)*(d.restore||28),0,r.max);event(s,'recover',p);}
 if(d.kind==='mobility'){
  if(d.blink){p.x=actorX(s,p,p.x+p.face*d.blink);event(s,'reposition',p);fx(s,p.x,bodyY(p,70),'ring','psychic');}
 }
 if(d.launchSelf&&p.onGround){p.vy=d.launchSelf;p.onGround=false;}
 if(d.selfDamage){p.life=Math.max(1,p.life-d.selfDamage);p.gray=Math.min(p.gray,10000-p.life);event(s,'selfDamage',p,{amount:d.selfDamage});}
}
function prepare(s,p,input){if(p.life<=0){p.state='ko';p.vx=0;return;}const o=other(s,p);if(!p.attack)p.face=o.x>=p.x?1:-1;
 p.crouch=!!input.down&&p.onGround&&!p.attack;p.block=!!input.guard&&!p.attack&&!p.hit&&!p.blockstun;
 if(input.tech||input.slot==='throw')p.lastTech=s.frame;
 if(p.hit||p.blockstun){p.state=p.hit?'hit':'guard';return;}
 if(input.slot)start(s,p,input.slot);
 if(p.attack){p.state='attack';p.block=false;return;}
 if(input.jump&&p.onGround){p.vy=-12.6;p.onGround=false;p.crouch=false;p.block=false;event(s,'jump',p);}
 // Apply terrain or mobility penalties only to commanded ground motion.
 // Knockback, airborne drift, scripted actions and pending dashes keep their velocity.
 const pace=p.onGround?(spatial()?.movementScale?.(p)??1):1;
 const dir=(input.right?1:0)-(input.left?1:0);const slowed=p.statuses.slow||p.statuses.drowsy;
 if(p.onGround&&input.dash&&!p.cool){p.vx=p.face*10*clamp(p.f.speed||1,.8,1.15)*pace;p.cool=14;event(s,'dash',p);}
 else if(!p.cool)p.vx=(p.block?dir*1.2:dir*4.4*clamp(p.f.speed||1,.78,1.2)*(slowed?.68:1)*(p.crouch?.4:1))*pace;
 p.state=!p.onGround?'jump':p.block?'guard':p.crouch?'crouch':Math.abs(p.vx)>1?'walk':'idle';
}
function upkeep(s,p){for(const k of ['hit','blockstun','cool','flash','throwProtect','shockImmune','sleepImmune','resourceDelay','feedbackT'])p[k]=Math.max(0,(p[k]||0)-1);
 for(const k of Object.keys(p.cooldowns))p.cooldowns[k]=Math.max(0,p.cooldowns[k]-1);
 for(const [k,b] of Object.entries(p.buffs)){if(--b.t<=0)delete p.buffs[k];}
 for(const [k,v] of Object.entries(p.statuses)){
  if((k==='poison'||k==='burn')&&s.frame%6===0&&v.budget>0){const n=Math.min(k==='poison'?7:9,v.budget,p.life-1);if(n>0){p.life-=n;v.budget-=n;event(s,'dot',p,{amount:n,status:k});}}
  if(--v.t<=0)delete p.statuses[k];
 }
 if(!p.statuses.drowsy)p.drowsy=Math.max(0,p.drowsy-.24);
 const r=p.f.combat.resource,pa=p.f.combat.passive;
 if(p.resourceDelay<=0&&!p.attack){const sign=['heat','cost'].includes(r.kind)?-1:1;if(r.kind!=='ammo')p.r=clamp(p.r+sign*r.regen,0,r.max);}
 if(!p.hit&&!p.blockstun&&!p.attack&&!p.block&&s.frame-p.lastHit>90)p.guard=clamp(p.guard+(pa.guardRegen||.12),0,100);
 if(Math.abs(p.vx)<.2&&p.onGround&&!p.hit&&!p.attack){p.still++;if(pa.steady&&p.still>=36)p.steady=true;}else if(Math.abs(p.vx)>=.2||!p.onGround){p.still=0;p.steady=false;delete p.buffs.focus;}
 if(pa.regenGray&&s.frame-p.lastHit>180&&s.frame-p.lastOffense>180&&!p.attack&&!p.hit&&(!pa.stationaryRegen||p.still>180))heal(s,p,pa.regenGray,pa.regenBudget);
 if(!p.attack){p.chainQuiet++;if(p.chainQuiet>20)p.chainDepth=0;}else p.chainQuiet=0;
 if(!p.hit&&!p.blockstun){p.comboQuiet++;if(p.comboQuiet>40){p.comboHits=0;p.comboStun=0;}}
 if(s.options.training){if(s.options.freeMeter)p.meter=100;if(s.options.freeResource)p.r=['heat','cost'].includes(r.kind)?0:r.max;}
}
function action(s,p){const a=p.attack;if(!a)return;const d=a.def;a.t++;
 if(a.t===d.startup)activate(s,p,a);
 if(inActive(a)){
  if(d.travel&&!p.hit)p.x=actorX(s,p,p.x+p.face*d.travel);
  if(d.kind==='mobility')p.state='walk';
 }
 if(a.t>=d.startup+d.active+d.recovery){p.attack=null;p.state='idle';}
}
function projectileStep(s){for(const q of s.projectiles){if(q.dead)continue;if(q.delay>0){q.delay--;continue;}
 // Delayed Box Tank rounds retain cadence, scalar launch speed and gravity. At their
 // actual first simulation tick only, use the still-owning original box's visible
 // native tube. Interrupted/KO/costume-changed owners retain historical behavior.
 if(q.age===0&&q.pass35BoxEmissionOwner){
  const nativeOwner=owner(s,q),binding=q.pass35BoxEmissionOwner;
  if(nativeOwner?.f?.uid===binding.uid&&(nativeOwner.f.costume||'original')===binding.costume&&nativeOwner.face===q.face&&nativeOwner.attack?.id===binding.attackId&&nativeOwner.attack.def===q.def&&root.CQC_PASS35_PW_BOX_ARTICULATION?.ownsProjectile?.(nativeOwner,q.def)){
   const point=spatial()?.projectilePoint(nativeOwner,q.def,baseBox(nativeOwner),{frame:s.frame});
   if(point?.origin?.reviewKind==='source-native-pw-cardboard-tube-shared-render-emission'&&Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.origin.angle)){
    const scalarLaunchSpeed=Math.hypot(q.vx,q.vy);
    q.x=point.x;q.y=point.y;q.vx=Math.cos(point.origin.angle)*scalarLaunchSpeed;q.vy=Math.sin(point.origin.angle)*scalarLaunchSpeed;
    q.pass35BoxEmission={frame:s.frame,sourceAngle:point.origin.angle,scalarLaunchSpeed,launchVelocity:[q.vx,q.vy],sourceFile:point.origin.sourceFile,sourceSHA256:point.origin.sourceSHA256,sourceRect:point.origin.sourceRect,sourceTranslation:point.origin.sourceTranslation,recoil:point.origin.recoil,coordinateSpace:point.origin.coordinateSpace,sourceScaleAppliedOnce:point.origin.sourceScaleAppliedOnce,emissionQualification:point.origin.emissionQualification};
   }
  }
 }
 const nativeBurstPoint=root.CQC_PASS40_VS_DELAYED_BURSTS?.emission?.(s,q);if(nativeBurstPoint){q.x=nativeBurstPoint.x;q.y=nativeBurstPoint.y;}
 q.age++;q.life--;
 const m=q.def,a=owner(s,q),d=other(s,a);q.x+=q.vx;q.y+=q.vy;
 if(m.gravity)q.vy+=m.gravity;
 if(m.homing&&!d.buffs.cloak){const targetY=d.y-Math.min(baseBox(d).h*.55,140)*(spatial()?.ratio(d)||1),max=m.homing;q.vy=clamp(q.vy+clamp((targetY-q.y)*.001,-max,max),-3.6,3.6);}
 if(m.returnAt&&q.age>=m.returnAt&&!q.returned){q.vx=-q.vx;q.returned=true;event(s,'return',a,{id:q.id});}
 if(m.gravity&&q.y>=FLOOR-10){q.y=FLOOR-10;q.vy=-Math.abs(q.vy)*.46;q.vx*=.7;}
 if(m.fuse){if(q.age>=m.fuse){explode(s,q);continue;}}
 else{
  // Swept segment prevents a fast bullet skipping a narrow drone.
  const r={x:Math.min(q.x,q.x-q.vx)-8,y:Math.min(q.y,q.y-q.vy)-7,w:Math.abs(q.vx)+16,h:Math.abs(q.vy)+14};
  // Assisting reserves are hittable, using stable member identity across tags.
  const defenders=targets(s,a).sort((u,v)=>(q.vx>=0?u.x-v.x:v.x-u.x));
  for(const defender of defenders){const targetKey=actorKey(defender);
   if(overlap(r,box(defender))&&!q.hitTargets[targetKey]){
    const ret=damage(s,a,defender,m,{projectile:q});
    if(!ret.parried){q.hitTargets[targetKey]=q.returned?'return':'out';if(!m.returnAt||q.returned)q.dead=true;}
    if(q.dead||ret.parried)break;
   }else if(m.returnAt&&q.returned&&q.hitTargets[targetKey]==='out'&&Math.abs(q.x-defender.x)>90){delete q.hitTargets[targetKey];}
  }
 }
 if(q.x<arena(s).left-35||q.x>arena(s).right+35){if(q.bounces>0){q.vx=-q.vx;q.bounces--;q.x=clamp(q.x,arena(s).left-35,arena(s).right+35);event(s,'ricochet',a,{id:q.id});}else if(!m.returnAt||q.returned)q.dead=true;}
 if(q.life<=0){if(m.fuse)explode(s,q);else q.dead=true;}if(q.y>FLOOR+100||q.y<(spatial()?.worldCeiling(s)??-140))q.dead=true;
 }
 s.projectiles=s.projectiles.filter(q=>!q.dead);
}
function objectsStep(s){for(const tr of s.traps){if(tr.dead)continue;tr.age++;tr.life--;const a=owner(s,tr),d=other(s,a);
 if(tr.life<=0){tr.dead=true;continue;}if(tr.age<tr.arm)continue;
 if(root.CQC_PASS19_SMOKE?.trap(s,tr,a,d,{event}))continue;
 for(const defender of targets(s,a)){if(!tr.dead&&!tr.def.remoteOnly&&(tr.def.tag==='wire'?overlap({x:tr.x-(tr.def.reach||150),y:FLOOR-155,w:2*(tr.def.reach||150),h:5},box(defender)):Math.abs(tr.x-defender.x)<(tr.def.reach||90)&&defender.y>FLOOR-95)){const result=damage(s,a,defender,{...tr.def,level:tr.def.tag==='wire'?'high':tr.def.tag==='snare'?'low':'mid'});if(result.hit){tr.dead=true;fx(s,tr.x,FLOOR-30,'blast',tr.def.tag);event(s,'trapTrigger',a);}}}
 }s.traps=s.traps.filter(t=>!t.dead);}
function destroyObjects(s,p,hb,m){for(const tr of s.traps)if(tr.owner!==p.slot&&!tr.dead&&overlap(hb,{x:tr.x-22,y:tr.y-60,w:44,h:60})){tr.hp-=Math.max(140,m.damage);if(tr.hp<=0){tr.dead=true;event(s,'trapDestroyed',p);fx(s,tr.x,tr.y-30,'hit',tr.def.tag);}}
 for(const q of s.projectiles)if(q.owner!==p.slot&&!q.dead&&q.delay<=0&&overlap(hb,{x:q.x-16,y:q.y-12,w:32,h:24})&& !['rail','laser'].includes(q.def.tag)){q.dead=true;event(s,'projectileDestroyed',p);fx(s,q.x,q.y,'ring','counter');}
}
function roundEnd(s,winner){
 s.phase='roundEnd';s.phaseT=90;s.roundWinner=winner;
 if(s.teams)teams().roundEnd(s,winner);
 else if(winner>=0)actors(s)[winner].wins++;
 if(boundedDraws(s)){
  // A tie awards neither side a point. Close a tied deciding round, or
  // resolve two consecutive ties on points, even when both scores are zero.
  s.drawStreak=winner<0?s.drawStreak+1:0;
  if(winner<0)s.metrics.drawnRounds=(s.metrics.drawnRounds||0)+1;
  const bothOnMatchPoint=s.a.wins===s.rounds-1&&s.b.wins===s.rounds-1;
  s.matchDecided=s.a.wins>=s.rounds||s.b.wins>=s.rounds||
    (winner<0&&(bothOnMatchPoint||s.drawStreak>=2));
 }
 s.projectiles=[];s.traps=[];
 event(s,'roundEnd',winner<0?null:actors(s)[winner],{winner});
}
function step(s,inputs=[empty(),empty()]){if(s.finished)return s;
 s.frame++;s.fx.forEach(x=>x.t--);s.fx=s.fx.filter(x=>x.t>0);
 if(s.phase==='intro'){if(--s.phaseT<=0)s.phase='fight';return s;}
 if(s.phase==='roundEnd'){
  if(--s.phaseT<=0){
   const bounded=boundedDraws(s);
   if(bounded?s.matchDecided:s.a.wins>=s.rounds||s.b.wins>=s.rounds){
    s.finished=true;
    s.winner=bounded&&s.a.wins===s.b.wins?-1:s.a.wins>s.b.wins?0:1;
    event(s,'matchEnd',s.winner<0?null:actors(s)[s.winner]);
   }else{s.round++;reset(s);}
  }
  return s;
 }
 if(s.phase!=='fight')return s;
 if(!s.options.training&&s.timerStart>0)s.timer=Math.max(0,s.timer-1);
 inputs=teams()?.before(s,inputs,teamHooks())||inputs;
 const ps=onField(s),contactOrigins=new Map(ps.map(p=>[p,p.x]));ps.forEach(p=>upkeep(s,p));for(const p of ps)if(p.f.combat.passive.observeMovement){const o=other(s,p),old=p.visibleTrace;if(!o.buffs.cloak&&Math.abs(o.x-p.x)<=380)p.visibleTrace={frame:s.frame-1,x:o.x,y:o.y,dx:old?o.x-old.x:0,dy:old?o.y-old.y:0};else p.visibleTrace=null;}actors(s).forEach((p,i)=>prepare(s,p,inputs[i]||empty()));ps.forEach(p=>action(s,p));
 for(const p of ps){if(p.hit||p.blockstun||p.cool)p.vx*=.82;p.x=actorX(s,p,p.x+p.vx);if(!p.onGround)p.vy+=.72;p.y+=p.vy;if(p.y>=FLOOR){p.y=FLOOR;p.vy=0;p.onGround=true;}else p.onGround=false;}
 if(spatial()?.pushActors)spatial().pushActors(s,box,contactOrigins);else{const minGap=(box(s.a).w+box(s.b).w)*.30,gap=Math.abs(s.a.x-s.b.x);if(gap<minGap&&Math.abs(s.a.y-s.b.y)<110){const dir=s.a.x<=s.b.x?-1:1,shift=(minGap-gap)/2;s.a.x=clamp(s.a.x+dir*shift,LEFT,RIGHT);s.b.x=clamp(s.b.x-dir*shift,LEFT,RIGHT);}}
 // Collect before applying damage, allowing genuinely simultaneous active frames.
 const pending=[];for(const p of ps){const hb=hitbox(p),a=p.attack;if(!hb||!a||a.hit)continue;destroyObjects(s,p,hb,a.def);for(const o of targets(s,p))if(overlap(hb,box(o))){pending.push({p,o,a});}}
 for(const {p,o,a} of pending){const hit=damage(s,p,o,a.def);if(hit.hit){a.hit=true;a.confirmed=!hit.blocked&&!hit.parried;}}
 projectileStep(s);objectsStep(s);root.CQC_PASS19_SMOKE?.step(s,{event,box});for(const p of ps)p.projectiles=s.projectiles.filter(q=>q.owner===p.slot&&(!q.ownerActorId||q.ownerActorId===p.actorId)&&!q.dead);
 teams()?.after(s,teamHooks());
 if(s.options.training){s.idleTraining++;for(const p of ps)p.life=Math.max(1,p.life);if(s.options.autoheal&&s.idleTraining>=150){for(const p of ps){p.life=10000;p.gray=0;p.guard=100;p.statuses={};}s.idleTraining=0;}}
 else if(s.teams){const aliveA=teams().alive(s,0),aliveB=teams().alive(s,1);if(!aliveA||!aliveB)roundEnd(s,aliveA===aliveB?-1:aliveA?0:1);else if(s.timerStart>0&&s.timer<=0){
  const a=teams().vitality(s,0),b=teams().vitality(s,1);
  // Identical team totals can differ by one ulp after normalising reserves.
  const tied=a===b||boundedDraws(s)&&Math.abs(a-b)<=Number.EPSILON;
  roundEnd(s,tied?-1:a>b?0:1);
 }}
 else if(s.a.life<=0||s.b.life<=0){
  const doubleKO=boundedDraws(s)&&s.a.life<=0&&s.b.life<=0;
  roundEnd(s,doubleKO||s.a.life===s.b.life?-1:s.a.life>s.b.life?0:1);
 }
 else if(s.timerStart>0&&s.timer<=0)roundEnd(s,s.a.life===s.b.life?-1:s.a.life>s.b.life?0:1);
 return s;
}
function cpu(s,p,o){const i=empty(),d=spatial()?.bodyDistance?.(p,o)??Math.abs(o.x-p.x)/(spatial()?.ratio(p)||1),dir=o.x>p.x?1:-1;if(p.hit||p.blockstun)return i;
 if(p.cpuGuard>0){p.cpuGuard--;i.guard=true;i.down=!!p.cpuLow;return i;}
 if(p.attack){
  const sig=p.f.combat.signature;
  if(sig&&p.attack.confirmed&&p.attack.signatureTarget===actorKey(o)&&p.attack.name===sig.from&&p.chainDepth<2)i.slot=sig.to;
  return i;
 }
 // Only reacts to visible committed startup, never future player inputs.
 if(o.attack&&o.attack.t>5&&d<270&&rand(s)<.075){p.cpuGuard=16+Math.floor(rand(s)*18);p.cpuLow=o.attack.def.level==='low';i.guard=true;i.down=p.cpuLow;return i;}
 if(p.cpuWait>0){p.cpuWait--;if(d>230){i.left=dir<0;i.right=dir>0;}return i;}
 p.cpuWait=8+Math.floor(rand(s)*17);
 const r=p.f.combat.resource;if((r.kind==='ammo'&&p.r<2)||(['heat','cost'].includes(r.kind)&&p.r>75)||(!['heat','cost','ammo'].includes(r.kind)&&p.r<15)){if(d>170&&['reload','recover'].includes(p.f.combat.moves.utility.kind)){i.slot='utility';return i;}}
 const candidates=Object.values(p.f.combat.moves).filter(m=>m.slot!=='utility'&&costAllowed(p,m)&&p.meter>=m.meter&&!p.cooldowns[m.slot]).filter(m=>{
  if(m.level==='throw')return d<85&&o.onGround&&!o.hit&&!o.throwProtect;
  if(m.kind==='melee')return d<(m.reach||100)+(m.travel?100:15);
  if(m.kind==='parry')return d<190||s.projectiles.some(q=>q.owner!==p.slot&&Math.abs(q.x-p.x)<260);
  if(m.kind==='heal')return p.gray>150&&d>240;
  if(m.kind==='projectile')return d>150;
  if(m.kind==='observe')return d<=380&&!o.buffs.cloak;if(m.kind==='recallTrap')return s.traps.some(t=>t.owner===p.slot&&!t.dead&&Math.abs(t.x-p.x)<=m.reach);if(m.kind==='stationaryMine')return o.still>=(m.requiresStillFrames||60)&&o.onGround&&!o.buffs.cloak;if(m.kind==='detonate')return s.traps.some(t=>t.owner===p.slot&&t.age>=t.arm&&Math.abs(t.x-o.x)<130);
  if(m.kind==='buff')return !p.buffs[m.buff]&&d>210;
  return true;
 });
 if(candidates.length&&rand(s)<.83)i.slot=candidates[Math.floor(rand(s)*candidates.length)].slot;
 if(!i.slot&&d>100){i.left=dir<0;i.right=dir>0;}if(rand(s)<.06)i.jump=true;return teams()?.cpu(s,p,o,i)||i;
}
function directionSlot(held,face){if(held.down)return'specialDown';const dir=(held.right?1:0)-(held.left?1:0);return dir===face?'specialForward':dir===-face?'specialBack':'special';}
const api={smokeContract:'pass19-non-damaging-smoke-v1',spatialContract:'pass19-feet-spatial-v1',version:'0.48',FPS:60,FLOOR,SLOTS,slotName,create,step,start,linkFramesLeft,reset,box,hitbox,overlap,empty,cpu,directionSlot,costAllowed,damage,heal,explode,onField,owner,actorKey,teamRules:teams()?.RULES};
root.CQCCombat048Pass8=api;spatial()?.registerEngine(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
