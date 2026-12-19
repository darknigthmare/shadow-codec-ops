// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/techniques/duels.mjs
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const errors=[];
let browser;
try {
  browser=await chromium.launch({
    executablePath:process.env.CQC_BROWSER_PATH||process.env.CHROMIUM_PATH||
      (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');

  const result=await page.evaluate(()=>{
    const {engine,fighters}=window.__CQC055Versus;
    const {SLOTS}=engine;
    const byUID=new Map(fighters.map(f=>[f.uid,f]));
    const failures=[],guarded=[[],[]];
    const counts={fighters:byUID.size,slots:new Set(SLOTS).size,commands:[0,0],contacts:[0,0],
      signatures:[0,0],links:[0,0],delayedLinks:[0,0],blocked:0,
      guardTrials:[0,0],guardRecoveries:[0,0],guardedSignatures:[0,0]};
    const check=(ok,message)=>{if(!ok)throw Error(message)};
    const run=(uid,test,fn)=>{
      try{fn()}catch(error){failures.push({uid,test,error:error.message})}
    };

    // Only starting positions are staged. From the first neutral frame on,
    // collision, meter, stagger, hit confirmation and timing belong to Versus.
    function duel(f,side,training=false,far=false){
      const opponent=byUID.get(f.uid==='core__solid'?'core__meryl_mgs1':'core__solid');
      check(opponent?.visual.kind==='human','Missing human sparring partner');
      const pair=side?[opponent,f]:[f,opponent];
      const s=engine.create(...pair,{skipIntro:true,training,freeMeter:training,freeResource:training});
      const actor=side?s.b:s.a,other=side?s.a:s.b;
      if(!far){
        actor.x=640;
        other.x=640+actor.face*36;
      }
      const step=(slot=null,defense={})=>{
        const input=[engine.empty(),engine.empty()];
        input[side].slot=slot;
        Object.assign(input[1-side],defense);
        engine.step(s,input);
      };
      const wait=(limit,done,defense)=>{
        for(let i=0;i<limit&&!done();i++)step(null,defense);
        return done();
      };
      const events=type=>s.events.filter(e=>e.actor===side&&e.type===type);
      const press=(slot,defense)=>{
        const move=f.combat.moves[slot],frame=s.frame+1;
        check(move?.slot===slot&&move.name,'Invalid move '+slot);
        step(slot,defense);
        const started=events('start').find(e=>e.frame===frame&&e.slot===slot);
        check(started?.name===move.name,'Start failed for '+slot+' '+(events('denied').at(-1)?.why||''));
        const active=wait(move.startup+1,()=>events('activate').some(e=>
          e.frame>=frame&&e.slot===slot&&e.name===move.name),defense);
        check(active,'No activation for '+slot);
      };
      const confirm=slot=>{
        press(slot);
        check(wait(f.combat.moves[slot].active,()=>actor.attack?.name===slot&&actor.attack.confirmed),
          'No confirmed '+slot+' at distance '+Math.round(Math.abs(other.x-actor.x)));
      };
      step();
      return {s,actor,other,step,wait,events,press,confirm};
    }

    function command(f,slot,side){
      const {moves,links}=f.combat,m=moves[slot];
      const setup=['recallTrap','detonate'].includes(m.kind);
      const d=duel(f,side,true,setup);
      if(m.requiresStagger){
        const opener=links.find(([from,to])=>to===slot&&moves[from].kind==='melee');
        check(opener,'No stagger opener');
        d.confirm(opener[0]);
        check(d.other.hit>0,'Opener did not stagger the opponent');
      }else if(m.kind==='stationaryMine'){
        for(let t=0;t<m.requiresStillFrames;t++)d.step();
      }else if(setup){
        const trap=Object.values(moves).find(move=>move.kind==='trap');
        check(trap,'Missing trap command');
        d.press(trap.slot);
        check(d.wait(180,()=>!d.actor.attack&&d.s.traps.some(t=>t.age>=t.arm&&!t.dead)),'Trap not armed');
      }
      d.press(slot);
      check(!d.events('denied').length,'Command denied');
      if(m.kind==='melee'){
        const contact=()=>d.events('damage').some(e=>e.slot===slot&&e.target===1-side&&e.amount>0&&!e.blocked);
        check(d.wait(m.active,contact),'Melee attack never reached the opponent at close range');
        counts.contacts[side]++;
      }
      if(m.kind==='recover')check(d.events('recover').length===1,'No resource recovery');
      if(m.kind==='stationaryMine')check(d.events('trapPlaced').length===1,'No mine placed');
      if(m.kind==='recallTrap')check(d.events('trapRecall')[0]?.recalled===1,'No decoy recalled');
      if(m.kind==='detonate')check(d.events('explosion').length===1,'No detonation');
      counts.commands[side]++;
    }

    // A link is tested against a neutral opponent. It need not be gapless
    // against a player who starts blocking as soon as hit stun ends.
    function link(f,side,from,to,timing=0){
      const sig=f.combat.signature;
      check(sig?.name&&sig.from&&sig.to&&sig.bonus&&sig.effect&&sig.style,'Incomplete signature');
      const signature=from===sig.from&&to===sig.to;
      const d=duel(f,side);
      d.confirm(from);
      check(!d.events('signature').length,'Signature triggered by the opener');
      if(timing){
        const {def,t}=d.actor.attack;
        const last=def.startup+def.active+Math.min(12,def.recovery)-t-1;
        check(last>=2,'Missing cancel window');
        const delay=Math.floor(last*timing);
        for(let i=0;i<delay;i++)d.step();
      }
      const normal=f.combat.moves[to].recovery;
      d.confirm(to);
      if(signature&&sig.bonus==='ouverture'){
        check(d.actor.attack.def.recovery===Math.max(0,normal-6),'Missing recovery discount');
        check(f.combat.moves[sig.to].recovery===normal,'Recovery changed on the shared profile');
      }
      const hits=d.events('damage').filter(e=>e.target===1-side&&!e.blocked&&e.amount>0);
      check(hits.length===2&&hits[0].slot===from&&hits[1].slot===to,'Wrong two-hit sequence');
      check(d.events('confirmCancel').some(e=>e.from===from&&e.slot===to),'No confirmed transition');
      for(let i=0;i<f.combat.moves[to].active;i++)d.step();
      const events=d.s.events.filter(event=>event.type==='signature');
      if(!signature){
        check(events.length===0,'Unrelated link triggered the signature');
        if(timing)counts.delayedLinks[side]++;
        else counts.links[side]++;
        return;
      }
      const event=events[0];
      check(events.length===1&&event.actor===side&&event.target===1-side&&event.uid===f.uid&&
        event.frame===hits[1].frame&&event.from===sig.from&&event.to===sig.to&&
        event.bonus===sig.bonus&&event.name===sig.name,
        'Expected one signature on impact, got '+JSON.stringify(events));
      counts.signatures[side]++;
      counts.links[side]++;
    }

    function blocked(f){
      const sig=f.combat.signature;
      check(sig?.from&&sig.to,'Missing signature');
      // A blocked opening strike cannot authorize the signature's second move.
      const guard=duel(f,0);
      guard.press(sig.from,{guard:true,down:f.combat.moves[sig.from].level==='low'});
      check(guard.events('damage').some(e=>e.blocked),'Opener did not meet the guard');
      guard.step(sig.to);
      check(guard.events('start').length===1&&!guard.events('signature').length,'Guard counted as a hit');
      counts.blocked++;
    }

    // The first strike lands unguarded. On the very next frame the attacker
    // submits the follow-up and the defender begins holding the matching guard.
    function recoverGuard(f,side,from,to){
      const d=duel(f,side),move=f.combat.moves[to],sig=f.combat.signature;
      const defense={guard:true,down:move.level==='low'};
      d.confirm(from);
      const first=d.events('damage')[0];
      check(first?.slot===from&&!first.blocked&&first.frame===d.s.frame,'Invalid opening impact');
      d.press(to,defense);
      check(d.events('confirmCancel').some(e=>e.from===from&&e.slot===to&&e.frame===first.frame+1),
        'Follow-up not entered on the first available frame');
      const second=()=>d.events('damage').find(e=>e.slot===to&&e.target===1-side);
      check(d.wait(move.active,second,defense),'No contact against a guarding opponent');
      const block=d.s.events.some(e=>e.type==='block'&&e.actor===1-side&&
        e.slot===to&&e.frame===second().frame);
      check(second().blocked===block,'Block and damage events disagree');
      if(block){
        check(!d.events('signature').length,'A blocked finisher granted a signature bonus');
        guarded[side].push({uid:f.uid,from,to});
        counts.guardRecoveries[side]++;
        if(sig.from===from&&sig.to===to)counts.guardedSignatures[side]++;
      }
      counts.guardTrials[side]++;
    }

    // Compare runtime actions by input, never by display text or object insertion order.
    const names=new Set(),mechanics=new Map(),orderedSlots=[...SLOTS].sort();
    function mechanicalKey({signature,resource,moves}){
      const actions=orderedSlots.map(slot=>{
        const {active,cost,damage,kind,reach,recovery,startup,tag}=moves[slot];
        check(kind&&tag&&[active,cost,damage,reach,recovery,startup].every(Number.isFinite),
          'Incomplete mechanics for '+slot);
        return [active,cost,damage,kind,reach,recovery,startup,tag];
      });
      return JSON.stringify([signature.from,signature.to,signature.bonus,resource.kind,actions]);
    }
    for(const f of fighters){
      run(f.uid,'combat profile',()=>{
        const key=mechanicalKey(f.combat);
        check(!mechanics.has(key),'Same actions, resource and signature as '+mechanics.get(key));
        mechanics.set(key,f.uid);
        const {signature,links}=f.combat;
        check(links.some(([from,to])=>from===signature.from&&to===signature.to),'Unlisted signature link');
        check(new Set(links.map(pair=>pair.join(','))).size===links.length,'Duplicate link');
      });
      run(f.uid,'move names',()=>{
        const label=f.combat.signature.name.trim().toLocaleLowerCase('fr-FR');
        check(label&&!names.has(label),'Duplicate or blank signature');
        names.add(label);
        const moves=SLOTS.map(slot=>f.combat.moves[slot].name.trim().toLocaleLowerCase('fr-FR'));
        check(moves.every(Boolean)&&new Set(moves).size===SLOTS.length,'Duplicate or blank command');
      });
      for(const side of [0,1]){
        const player='P'+(side+1);
        for(const slot of SLOTS)run(f.uid,player+' '+slot,()=>command(f,slot,side));
        const {signature,links}=f.combat;
        for(const [from,to] of links){
          const route=player+' '+from+' → '+to;
          run(f.uid,route,()=>link(f,side,from,to));
          run(f.uid,route+' guard recovery',()=>recoverGuard(f,side,from,to));
          if(from===signature.from&&to===signature.to)continue;
          for(const timing of [0.5,1])
            run(f.uid,route+' delay '+timing,()=>link(f,side,from,to,timing));
        }
      }
      run(f.uid,'guard',()=>blocked(f));
    }
    return {counts:{...counts,mechanicalProfiles:mechanics.size},failures,guarded};
  });
  console.log(JSON.stringify({...result.counts,failures:result.failures.length,errors}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(result.failures.slice(0,30),[]);
  const expected=JSON.parse(readFileSync(new URL('./registres/garde.json',import.meta.url),'utf8'));
  const order=(a,b)=>{
    for(const key of ['uid','from','to'])if(a[key]!==b[key])return a[key]<b[key]?-1:1;
    return 0;
  };
  for(const side of result.guarded)assert.deepEqual(side.sort(order),expected);
  assert.deepEqual(result.counts,{fighters:382,slots:10,commands:[3820,3820],contacts:[2058,2058],
    signatures:[382,382],links:[795,795],delayedLinks:[826,826],blocked:382,mechanicalProfiles:382,
    guardTrials:[795,795],guardRecoveries:[44,44],guardedSignatures:[11,11]});
} finally {
  await browser?.close();
  server.close();
}
