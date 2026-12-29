/* Observe the contact on the owning simulation step, never while painting.
 * A late draw, an extra camera or a pause cannot change the impulse. */
(function(root){
  'use strict';
  const watches=new WeakMap();
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const direction=(value)=>value<0?-1:1;
  function contact(s,p,core){
    const events=s.events||[];
    for(let i=events.length-1;i>=0;i--){
      const e=events[i];
      if(!core&&e.frame!==s.frame)break;
      if(core){
        if(e.target===p.slot&&e.type==='hit')return e;
        if(e.slot===p.slot&&e.type==='guardbreak')return e;
      }else if(e.type==='damage'&&e.target===p.slot)return e;
    }
  }
  function impulse(s,p,core,e){
    const mode=core?p.stunKind:null;
    const slot=core?e?.move:e?.slot;
    const author=!core&&(s.a.slot===e?.actor?s.a:s.b.slot===e?.actor?s.b:null);
    const move=author?.f?.combat?.moves?.[slot];
    const throwHit=slot==='throw'||move?.level==='throw';
    const low=mode==='low'||move?.level==='low'||slot==='low'||p.animKey==='hurtLow';
    const air=core?mode==='launch'||p.y>0:!p.onGround;
    const tag=e?.tag||move?.tag;
    const key=mode==='guardbreak'||e?.blocked?'break':
      throwHit?'throw':air?'lift':low?'low':
      tag==='electric'||tag==='emp'?'shock':
      slot==='super'||slot==='heavy'||e?.counter||tag==='explosive'||tag==='rocket'?'power':
      move?.kind==='projectile'||tag==='ballistic'||tag==='precision'?'round':
      tag==='blade'||tag==='knife'||tag==='spear'?'blade':'high';
    const amount=(core?e?.damage:e?.amount)||500;
    const force=clamp(.69+amount/2570+(e?.counter ? .13 : 0),.74,1.31);
    // Compare the push to the victim's facing, not to the current side
    // of the attacker. A mine or reflected round can arrive from behind.
    const facing=direction(core?p.facing:p.face);
    const travel=Math.sign(p.vx||0)||-facing;
    return {key,force,travel};
  }
  function observe(s,p,core,advance){
    let v=watches.get(p);
    const rem=core?p.hitstun:p.hit;
    if(s.phase!=='fight'||!(rem>0)||s.finished||
       (core?p.health<=0||p.stunKind==='recovery'||s.grapple:p.life<=0)){
      if(v)watches.delete(p);
      return;
    }
    if(v&&(v.owner!==s||v.round!==s.round||v.frame!==s.frame-1)){
      if(v.owner===s&&v.round===s.round&&v.frame===s.frame)return;
      v=null;
    }
    if(v&&!advance){v.frame=s.frame;return;}
    const e=core||p.lastHit===s.frame?contact(s,p,core):null;
    const fresh=!v||e||rem>v.rem;
    if(fresh){
      v={owner:s,round:s.round,age:0,...impulse(s,p,core,e)};
      watches.set(p,v);
    }else if(advance)v.age++;
    v.frame=s.frame;
    v.rem=rem;
  }
  function versusStep(s,engine){
    for(const p of engine.onField(s)){
      observe(s,p,false,true);
      root.CQC_RETOMBEES?.observe(s,p);
    }
  }
  function coreStep(s,advance=true){
    for(const f of s.fighters)observe(s,f,true,advance);
  }
  function attach(s,p,pose,core,reduced){
    if(!pose.hit||pose.ko||pose.getup||pose.ritual||pose.reducedMotion||pose.motion===false||
        reduced||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false)return;
    // The fallback renderer copies the current actor to change its visual
    // health. Match the slot AND the live animation before borrowing time.
    const real=core?s.fighters?.[p.slot]:p;
    const owner=real!==p&&real?.id===p.id&&real?.animKey===p.animKey&&
      real?.animFrame===p.animFrame&&real?.hitstun===p.hitstun?real:p;
    const v=watches.get(owner);
    if(!v||v.owner!==s||v.frame!==s.frame||v.round!==s.round)return;
    const face=direction(core?p.facing:p.face);
    pose.impact={face,side:face*v.travel,key:v.key,age:v.age,span:v.age+v.rem,force:v.force};
    return true;
  }
  function versus(s,p,pose,reduced=false){
    root.CQC_RETOMBEES?.attach(s,p,pose,reduced);
    return attach(s,p,pose,false,reduced);
  }
  function core(s,f,pose){return attach(s,f,pose,true,false);}
  // Timed poses in actor space, expressed in degrees and units of the
  // 200-unit source cell. The first held drawing belongs to the contact.
  // The collar leads a high strike. On a low one the pelvis folds first.
  // Oscillation through zero dissipates before control returns.
  const paths={
    high: [[2.3,1.5, 3.4,.4],[4.5,4.7,3.8,1.2],[4.8,7.6,2.1,2.3],[3.1,6.9,-1.2,2.8],[.8,3.7,-2.8,2],[-1.2,-1,-1.8,1.6],[-.7,-1.7,.6,.7],[.35,.8,.42,.3],[0,0,0,0]],
    low: [[-.7,1.2,1.7,1.6],[-2.2,-.8,2.8,2.5],[-4.3,-4.7,3.3,3.8],[-4.7,-7,1.5,4.1],[-3.4,-5.7,-.6,3.6],[-.9,-1.8,-1.8,2.1],[1.3,2.8,-2,1.2],[.6,1.4,-.9,.45],[0,0,0,0]],
    round: [[2.9,5.3,-2,.7],[4.1,8.5,-1,1.4],[2.5,6.2,1.4,1.6],[.4,1.1,2.3,1.1],[-1.5,-2.3,1.2,.53],[-.7,-2.8,-.4,.74],[.7,1.5,-.88,1.1],[.45,1.9,-.35,.7],[0,0,0,0]],
    blade: [[.9,3.2,1.2,.15],[2.6,6.3,2.2,.3],[4,9.7,3,.54],[4.6,7.2,1,1.1],[3.3,2.9,-1.7,2.4],[.9,-1.9,-2.6,2.9],[-.72,-3.3,-1.3,1.7],[-.77,-1.8,.85,.85],[0,0,0,0]],
    power: [[2.4,2.2,2.6,.6],[4.1,5.4,3.7,1.15],[5.3,7.6,2.2,2.1],[5.65,9.5,-.9,3.25],[4.7,7,-2.4,3.6],[2,1.6,-3.8,3.2],[-1.54,-3,-1.7,2.6],[-.88,-1.9,1,1.25],[0,0,0,0]],
    lift: [[-1.6,-1.8,2,1.5],[1.4,2.2,2.7,.78],[4,5.6,3.5,.51],[5.2,8.4,2,.29],[4.6,10.1,-.28,.25],[2.3,7.9,-2.5,.67],[-1.9,-1.9,-1.54,1.87],[-2.2,-4.1,2,2.94],[0,0,0,0]],
    throw: [[1.8,-4,2.1,1],[3.6,-1.9,3.2,1.74],[4.9,3.9,1.8,2.23],[4.4,8,-.7,1.43],[2.4,9.1,-2,.66],[-2,4.7,-2,.85],[-4.3,-2.4,1.5,2.65],[-1.5,-3.1,1.36,1.55],[0,0,0,0]],
    shock: [[2.8,6,2,.52],[-1.2,1.7,-1.3,1.19],[3.9,7.6,1.4,.9],[1.1,.4,-1.7,1.6],[3.15,5.1,.6,1.24],[.9,.7,-.6,1.9],[-1.2,-2.1,-.8,2.27],[-.97,-.9,-.58,1.24],[0,0,0,0]],
    break: [[1.95,4,1,.25],[3.43,7.6,.44,.74],[4.42,10.8,-.99,1.4],[3.2,10.2,-2.31,1.7],[.7,7,-2.8,2.8],[-3.35,1.1,-1.43,3.9],[-2.77,-3.1,1.2,3.4],[-1.26,-1.7,1.5,1.86],[0,0,0,0]]
  };
  // A hard stop can freeze both the pitch and compression of a heavy
  // impact. Ease the final half of the stroke only if it would pass
  // the stop. The peak pose and both endpoints stay on their old marks.
  const peaks={};
  for(const key of Object.keys(paths)){
    peaks[key]=[0,1,2,3].map(i=>Math.max(...paths[key].map(p=>Math.abs(p[i]))));
  }
  function cushion(value,peak,cap){
    const knee=cap*.5;
    if(peak<=cap||Math.abs(value)<=knee)return clamp(value,-cap,cap);
    const u=Math.min(1,(Math.abs(value)-knee)/(peak-knee));
    const ramp=u*(1+Math.min(.25,(peak-cap)/knee)*(1-u));
    return Math.sign(value)*knee*(1+ramp);
  }
  function pitchLimit(a,w,link){
    const peak=peaks[w.key];
    if(!peak)return 0;
    const angle=Math.min(7,peak[0]*w.force*a.lean);
    // Airframe pitch also follows the weapon. A planted grip couples
    // torso pitch to compression. Reserve room for that second axis.
    if(link==='air')return angle+.15*Math.min(12,peak[1]*w.force*a.hand);
    if(link==='cane')return angle+.37*Math.min(4.5,peak[3]*w.force*a.sink);
    return angle;
  }
  function score(a,w,kind,source){
    if(!(w.age>0&&w.age<w.span)||!Number.isInteger(w.span))return null;
    const path=paths[w.key];
    if(!path)return null;
    // Keep the first three impulses responsive even at 60 Hz. Beyond
    // them put a drawing on twos, then on threes in long recoveries.
    const transition=Math.min(5,w.span-1);
    const step=w.span>34?3:2;
    const at=w.age<=transition?w.age:transition+step*Math.floor((w.age-transition)/step);
    const u=w.span<=7?8*(at-1)/(w.span-1):at<=5?[0,0,1,2,2.5,3][at]:
      3+5*(at-5)/(w.span-5);
    const r=Math.min(7,Math.floor(u)),k=u-r;
    const from=path[r],to=path[r+1];
    const sample=i=>from[i]+(to[i]-from[i])*k;
    const chassis=kind==='metal'||kind==='wheel'||kind==='walker'||kind==='box';
    const low=kind==='fauna'||kind==='wings';
    const force=w.force*(chassis ? .76 : 1);
    const side=force*w.side;
    if(source==='codex'||source==='engine-versus-owner'){
      const peak=peaks[w.key],hand=a.hand*(chassis ? .78 : 1);
      // A light round gives the support a second, smaller catch as
      // the shoulders counter-rotate. Preserve the initial contact.
      const catchup=w.key==='round' ? .19*Math.max(0,1-Math.abs(5-u)) : 0;
      const eyes=a.eyes*(low?1.26:1),sink=a.sink*(low ? .72 : 1);
      return {
        tilt:cushion(sample(0)*side*a.lean,peak[0]*force*a.lean,7),
        arm:cushion(sample(1)*side*hand,peak[1]*force*hand,12),
        nod:cushion(sample(2)*side*eyes,peak[2]*force*eyes,5),
        drop:cushion((sample(3)+catchup)*force*sink,peak[3]*force*sink,4.5)
      };
    }
    return {
      tilt:clamp(sample(0)*side*a.lean,-7,7),
      arm:clamp(sample(1)*side*a.hand*(chassis ? .78 : 1),-12,12),
      nod:clamp(sample(2)*side*a.eyes*(low?1.26:1),-5,5),
      drop:clamp(sample(3)*force*a.sink*(low ? .72 : 1),0,4.5)
    };
  }
  // Codex only. A fixed ground reference makes each reaction directly
  // comparable, without moving a fighter or playing a victory sequence.
  function study(id){
    const frames=[],guard=['cover','brace','duck'].includes(id);
    if(guard){
      if(!root.CQC_GARDE)return null;
      const duck=id==='duck';
      const p={face:1,onGround:true,life:10000,vx:0,hit:0};
      const s={phase:'fight',round:0},engine={onField:()=>[p]};
      for(let t=0;t<42;t++){
        const held=t<36;
        s.frame=t;
        p.crouch=held&&id!=='cover';
        p.block=held&&!duck;
        p.blockstun=p.block&&t>=15&&t<27?27-t:0;
        root.CQC_GARDE.versusStep(s,engine);
        const pose={frame:t,actionTime:t/60,restFrame:held?undefined:t-36};
        root.CQC_GARDE.versus(s,p,pose);
        pose.study=t>=36?'Retour':t>=15&&t<27&&!duck?'Blocage':t>=7?'Maintien':duck?'Descente':'Protection';
        frames.push(pose);
      }
      return {frames,labels:[duck?'Descente':'Garde',duck?'Maintien':'Blocage','Retour'],cues:[0,15,36],
        note:duck?'Le centre de gravité descend, se stabilise et remonte.':'La garde se ferme, absorbe le contact et revient au repos.'};
    }
    if(!Object.hasOwn(paths,id))return null;
    const span=({break:28,throw:32,power:29,lift:27,round:18,low:20,high:19,shock:26,blade:21})[id];
    const force=id==='power'?1.23:id==='round' ? .86 : 1;
    for(let age=0;age<span;age++){
      frames.push({hit:true,hitTime:age/60,actionTime:age/60,
        impact:{age,span,force,key:id,side:-1,face:1},
        study:age<3?'Contact':age<Math.ceil(span*.61)?'Réaction':'Reprise'});
    }
    return {frames,labels:['Contact','Réaction','Reprise'],cues:[0,5,Math.ceil(span*.61)],
      note:id==='throw'||id==='lift'?'Observe la rotation du corps sur place. En duel, la trajectoire dépend du coup reçu.':
        'Observe le recul sur place. En duel, le coup reçu détermine sa durée et sa force.'};
  }
  // Convert the collision response into a load for the planted joint
  // solvers. Leave pitch, optic travel and suspension on different beats.
  const neutral={lean:1,hand:1,eyes:1,sink:1};
  function bearing(w){
    if(!w||!Object.hasOwn(paths,w.key))return;
    const drive=score(neutral,w,'machine');
    const {tilt,arm,nod,drop}=drive||{tilt:0,arm:0,nod:0,drop:0};
    const face=w.face,high=w.key==='low'?0:clamp((Math.abs(tilt)+drop*.25)/7.6,0,.86);
    const low=w.key==='low'?drop*.18:0;
    const pulse=clamp(Math.abs(arm)/12,0,.92);
    const reach=clamp(.19*drop+.064*Math.abs(tilt),0,1.04);
    const grip=clamp(.43*reach-.046*arm-.022*nod,-.17,.92);
    return {face,high,low,duck:0,pulse,reach,sway:tilt*.115,grip,
      sight:clamp(nod*.83-tilt*.35,-4.7,4.7),
      lens:clamp(.084*drop+.044*Math.abs(arm)-.037*nod+.016*Math.abs(tilt),0,.87)};
  }
  root.CQC_CHOC=Object.freeze({versusStep,versus,coreStep,core,score,study,bearing,cushion,pitchLimit});
})(globalThis);
