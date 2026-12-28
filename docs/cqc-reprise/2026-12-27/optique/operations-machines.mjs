import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
// Drive the public pages through the real keyboard handlers. Only RAF time
// and Date.now (the source of machine RNG seeds) are controlled.
const cap=process.env.CQC_CAPTURE;
const contacts=process.argv.includes('--contacts');
const archive=process.argv.includes('--archive');
assert.ok(!(contacts&&archive));
const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const rows=[];
try{
  for(const [mode,config] of Object.entries({
    acid:{path:'acid-machines-v031',api:'CQC_ACID_MACHINES_V031',bosses:contacts?['kodoque']:['kodoque','chaioth']},
    mgr:{path:'revengeance-machines-v032',api:'CQC_MGR_MACHINES_V032',bosses:contacts?['excelsus']:['ray','grad','excelsus']}
  })){
    if(archive&&mode==='acid')continue;
    const errors=[];
    const p=await b.newPage({viewport:{width:1366,height:768}});
    p.on('pageerror',err=>errors.push(err.message));
    await p.route(/^https:/,route=>route.abort());
    await p.addInitScript(()=>{
      Date.now=()=>Date.UTC(2026,11,28,15);
      // Own only the battle clock. Allow image loading, focus and UI RAFs to proceed.
      const defer=requestAnimationFrame.bind(window),clear=cancelAnimationFrame.bind(window);
      const wall=performance.now.bind(performance);
      let token=0,time,loop,observed;
      // Remember the game's launch instant. Waiting for the browser to answer
      // a readiness probe must not insert half a frame into the first step.
      performance.now=()=>observed=wall();
      window.requestAnimationFrame=fn=>{
        if(fn.name!=='loop')return defer(fn);
        time??=observed;loop=fn;
        return --token;
      };
      window.cancelAnimationFrame=id=>{
        if(id===token)loop=null;
        if(id>=0)clear(id);
      };
      window.stepFight=()=>{
        if(!loop)throw Error('Missing battle RAF');
        const fn=loop;
        loop=null;
        time+=1000/60;
        fn(time);
      };
      window.readyFight=()=>!!loop;
      window.startClock=()=>{time=undefined;};
    });
    await p.goto('http://127.0.0.1:'+server.address().port+'/modules/'+config.path+'.html',{waitUntil:'domcontentloaded'});
    const rounds=!contacts?1:mode==='acid'?2:12;
    for(const id of config.bosses)for(let seed=0;seed<rounds;seed++){
      if(archive){
        await p.evaluate(()=>startClock());
        if(id==='ray'){
          await p.click('[data-mgr32-mode="chronicle"]');
          await p.click('#mgr32-start');
        }else await p.click('#mgr32-continue');
      }else await p.evaluate(({api,id,seed})=>{
        Date.now=()=>Date.UTC(2026,11,28,15)+seed;
        startClock();window[api].startBoss(id);
      },{api:config.api,id,seed});
      await p.waitForFunction(({api,id})=>readyFight()&&window[api].getState()?.boss===id,{id,api:config.api},{timeout:45000}).catch(async e=>{
        console.error(id,errors,await p.evaluate(()=>[window.CQC_PASS18_MACHINES?.status()?.initializationError,window.CQC_PASS16_ACID_ART?.status().error,document.body.innerText.slice(-480)]));
        throw e;
      });
      const row=await p.evaluate(({api,id,mode,seed,contacts})=>{
        const R=CQC_PASS18_MACHINES,A=window.CQC_PASS16_ACID_ART,game=window[api];
        const positions=new Set(),poses=new Set(),attacks=new Set(),stages=new Set();
        const errors=[];
        const check=(v,label)=>{if(!v)errors.push(label);};
        const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
        const acid=mode==='acid';
        const signature=s=>{
          if(acid){
            const g=A.geometry(s,id);
            check(A.ready(id)&&g?.targets?.every(point),'target');
            return g.parts.filter(p=>p.visible&&p.opacity>0).map(p=>p.matrix);
          }
          const m=R.mgrPresentation(s,id),target=R.mgrTargetPoint(s,s.target||0);
          check(point(target),'target '+s.target);
          const parts=CQC_MACHINE_PARTS.pose(definitions.get(m.id),m.pose);
          return [m.basis,...Array.from(parts.values()).filter(p=>p.visible&&p.opacity>0).map(p=>p.matrix)];
        };
        const definitions=acid?null:CQC_MACHINE_PARTS.normalizeCatalog(CQC_MACHINE_PARTS_CATALOG);
        const input=(key,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:key,bubbles:true,cancelable:true}));
        let releases=0,warnings=0,probes=0,maxProjectiles=0,last=0;
        const held=new Set();
        function hold(key,yes=true){
          if(held.has(key)===yes)return;
          if(yes)held.add(key);else held.delete(key);
          input(key,yes);
        }
        const tap=key=>{hold(key);hold(key,false);};
        const special=()=>tap('KeyK'),attack=()=>tap('KeyI');
        function cards(s){
          const p=s.player;
          hold('ArrowLeft',p.x>102);
          hold('ArrowDown',false);hold('KeyI',false);hold('ArrowUp',false);
          if(p.x>150||p.action>0)return;
          if(!p.ammo){
            hold('ArrowDown');hold('KeyI');return;
          }
          if(s.hazards.some(h=>h.t>0&&h.t<.22&&h.rail)&&p.sub){tap('KeyJ');return;}
          if(p.hp<=6400&&p.rations){tap('KeyL');return;}
          if(s.phase===1){
            const backlog=s.parts.map((hp,i)=>hp-s.projectiles.filter(q=>q.side==='player'&&q.targetIndex===i).reduce((sum,q)=>sum+q.damage,0));
            const target=backlog.findIndex(hp=>hp>0);
            if(target===-1)return;
            if(target!==s.target)special();
          }
          if(p.cost<=84)attack();
        }
        function blade(s){
          const p=s.player;
          hold('ShiftLeft');hold('ArrowRight',p.x<746);
          hold('ArrowDown',false);hold('ArrowUp',false);
          if(p.bladeModeT>0){if(!p.bladeCutCd)attack();return;}
          if(s.transitionT>0)return;
          const danger=s.hazards.find(h=>h.parryable&&!h.hit&&h.warn<.31);
          if(danger){if(danger.warn<.2&&!p.parryT&&!p.parryCd)tap('KeyJ');return;}
          if(p.x<610||p.attackT>0||p.healT>0)return;
          if(p.hp<4400&&p.nano&&!s.bladeOpenT){tap('KeyL');return;}
          let target=0;
          if(id==='ray'){
            if(s.headOpen>0&&s.target===2){special();return;}
            target=s.legDone[0]?1:0;
          }
          if(id==='grad'){
            if(!s.batteryOpen&&p.emp>0){special();return;}
            if(s.batteryOpen&&s.battery<=s.batteryMax*.4+1&&s.target===1){special();return;}
            target=1;
          }
          if(id==='excelsus'){
            if(s.phase===1)target=s.legs.findIndex(hp=>hp>0);
            if(s.phase===2){
              if(!s.bladeOpenT||s.bladeOpen<0||!s.blades[s.bladeOpen])return;
              target=s.bladeOpen;
              if(target===s.target&&s.blades[target]<=s.bladesMax[target]*.58){special();return;}
            }
            if(s.phase===3&&s.core<=s.coreMax*.5){special();return;}
          }
          if(target!==s.target){hold('ArrowDown');attack();hold('ArrowDown',false);return;}
          if(!p.attackCd)attack();
        }
        let ticks=0,previous=null,cuts=0,miss=0;
        const changes=[0,0], phases=new Set();
        let zone,parryPrompts=0,landed=0;
        const scenery=game.getImage().scene, pilot=()=>acid?
          CQC_PASS27_ARSENAL_NATIVE_PLAYER.status().metrics:game.getPilotStatus().metrics;
        const initial=pilot();
        while(readyFight()&&ticks<(contacts&&acid?190:7200)){
          const before=game.getState();
          if(contacts&&acid){
           hold('ArrowRight',before.player.x<298);hold('ArrowUp',seed>0&&before.hazards.some(h=>h.t>0&&h.t<.15));
           if(before.hazards.length&&before.hazards[0].t>0)zone={hazard:before.hazards[0],player:{x:before.player.x,y:before.player.y}};
          }else if(acid)cards(before);else blade(before);
          if(!acid&&before.player.bladeModeT>0){
            const after=game.getState();
            if(after.stats.cuts>before.stats.cuts){
              const {x,y,a}=after.slashes.at(-1),socket=R.mgrTargetPoint(before,before.target);
              const error=Math.abs((x-socket.x)*Math.sin(a)-(y-socket.y)*Math.cos(a));
              check(error<1e-5&&Math.hypot(x-socket.x,y-socket.y)<=12,'cut off target');
              miss=Math.max(miss,error);cuts++;
            }
          }
          if(!readyFight())break;
          const i=ticks++;
          stepFight();
          const s=game.getState(),n=s.projectiles?.length||0;
          check(s.boss===id&&s.t<s.startedAt&&point(s.player),'player');
          if(n>last)releases+=n-last;
          last=n;maxProjectiles=Math.max(n,maxProjectiles);
          if(s.attackKind)attacks.add(s.attackKind);
          for(const h of s.hazards||[]){warnings++;attacks.add(h.type||h.id);}
          for(const e of s.machineEvents||[])attacks.add(e.kind);
          for(const q of s.projectiles||[])check(point(q),'projectile');
          positions.add(Math.round(s.player.x));
          stages.add(s.phase);
          if(id==='excelsus'){
            if(s.transitionT>0){
              const label=document.querySelector('.intel').textContent;
              check(label.includes(s.transitionLabel)&&label.includes('Phase '+s.nextPhase),'stale phase');
              if(before.transitionT>0){
                check(before.t===s.t,'timer in transition');
                check(s.machineClock>before.machineClock,'machine frozen in transition');
              }
              phases.add(s.nextPhase);
              changes[s.nextPhase-2]++;
              if(s.nextPhase===2){
                const age=s.machineClock-s.eventLog.at(-1).tick;
                if(age>=54){
                  const pose=R.mgrPresentation(s).pose;
                  check(pose.channels.pass32ExcelsusSeat===222,'hull not grounded');
                  landed++;
                }
              }
            }
            if(document.querySelector('[data-action="KeyJ"]').classList.contains('priority')){
              check(s.hazards.some(h=>h.parryable&&!h.hit&&h.warn>0&&h.warn<.28),'false parry cue');
              parryPrompts++;
            }
          }
          if(id==='excelsus'&&s.phase===2){
            for(const h of s.hazards)if(h.id==='blade-sweep'&&!s.blades[h.side])check(false,'severed blade '+h.side);
            if(previous)for(let k=0;k<2;k++)if(!previous.blades[k]&&s.blades[k]>0)check(false,'repaired blade '+k);
          }
          previous=s;
          if(i%12===0){
            probes++;
            const v=signature(s),sig=JSON.stringify(v);
            check(v.length>0&&v.every(m=>m.length===6&&m.every(Number.isFinite)),'matrix');
            poses.add(sig);
            // At a fixed instant moving the pilot alone cannot move the rig.
            const copy=structuredClone(s);
            copy.player.x=copy.player.x>300?95:1080;
            check(JSON.stringify(signature(copy))===sig,'body drift '+i);
          }
        }
        for(const key of held)hold(key,false);
        const s=game.getState();
        const win=acid?s.body===0:id==='ray'?s.head===0:id==='grad'?s.battery===0:s.core===0;
        const {scene,wreckage}=game.getImage(),final=pilot();
        const layers=scene.backgrounds-scenery.backgrounds;
        const art=acid?CQC_PASS27_ARSENAL_NATIVE_PLAYER.resolve({id,ep:id==='kodoque'?'AC!D':'AC!D 2',hero:'SNAKE'}):final.last?.costume;
        check(scene.loading===scenery.loading&&layers===ticks&&scene.foregrounds-scenery.foregrounds===layers,'scene');
        check(final.pendingDraws===initial.pendingDraws&&final.drawn-initial.drawn===ticks,'operator');
        check(wreckage.every(point),'wreckage');
        if(!acid)check(cuts===s.stats.cuts,'uncounted cut');
        if(id==='excelsus'){
          check(phases.size===2&&changes.every(n=>n>=131)&&landed>65,'incomplete transition');
          const parts=s.eventLog.filter(e=>e.event==='destroy').map(e=>e.part);
          check(parts.length===6&&new Set(parts).size===6&&Math.min(...parts)===0&&Math.max(...parts)===5,'break history');
          check(parryPrompts>0,'missing parry cue');
        }
        return {id,mode,seed,zone,art,stageID:scene.last.stageID,miss,layers,actors:final.drawn-initial.drawn,
          change:id==='excelsus'?{changes,landed,parryPrompts}:undefined,
          destroyed:wreckage.length,errors:[...new Set(errors)],ticks,win,hp:s.player.hp,secs:s.startedAt-s.t,shots:s.shots??s.stats.shots,hits:s.hits??s.stats.hits,parries:s.stats?.parries,cuts:s.stats?.cuts,body:s.body,head:s.head,blades:s.blades,battery:s.battery,core:s.core,positions:positions.size,poses:poses.size,
          attacks:[...attacks],stages:[...stages],probes,releases,warnings,maxProjectiles};
      },{api:config.api,id,mode,seed,contacts});
      rows.push(row);
      console.log(JSON.stringify(row));
      assert.deepEqual(errors,[]);
    }
    if(archive){
      await p.waitForSelector('#mgr32-result:not([hidden])');
      assert.equal(await p.textContent('#mgr32-result-title'),'ARCHIVE MACHINES CLASSÉE');
      await p.reload();
      const profile=await p.evaluate(()=>window.CQC_MGR_MACHINES_V032.getProfile());
      assert.equal(profile.archiveWins,1);
      assert.ok(Math.abs(profile.archiveBest-rows.reduce((s,r)=>s+r.secs,0))<1e-5);
      assert.deepEqual(profile.lastRuns.map(r=>r.boss),['excelsus','grad','ray']);
    }
    await p.close();
  }
  if(cap)await writeFile(join(cap,archive?'archive-defis.json':contacts?'contacts-defis.json':'duels-entiers.json'),JSON.stringify(rows,null,2)+'\n');
  for(const row of rows){
    assert.deepEqual(row.errors,[],row.id);
    assert.ok(row.art&&row.stageID&&row.probes&&row.poses&&row.attacks.length,row.id);
    if(contacts&&row.mode==='acid'){
      assert.equal(row.hp,row.seed?10000:9380);
      assert.ok(row.zone.hazard.y<590);
    }else{
      assert.ok(row.win&&row.poses>=2,row.id);
      assert.deepEqual(row.stages,row.mode==='acid'?[1,2]:row.id==='excelsus'?[1,2,3]:[1]);
      if(row.mode==='acid')assert.equal(row.destroyed,3);
      if(row.id==='excelsus')assert.equal(row.destroyed,7);
    }
  }
}finally{await b.close();server.close();}
