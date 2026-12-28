import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const cap=process.env.CQC_CAPTURE;
const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const rows=[];
try{
  for(const [mode,config] of Object.entries({
    acid:{path:'acid-machines-v031',api:'CQC_ACID_MACHINES_V031',bosses:['kodoque','chaioth']},
    mgr:{path:'revengeance-machines-v032',api:'CQC_MGR_MACHINES_V032',bosses:['ray','grad','excelsus']}
  })){
    const errors=[];
    const p=await b.newPage({viewport:{width:1366,height:768}});
    p.on('pageerror',err=>errors.push(err.message));
    await p.route(/^https:/,route=>route.abort());
    await p.addInitScript(()=>{
      // Own only the battle clock. Allow image loading, focus and UI RAFs to proceed.
      const defer=requestAnimationFrame.bind(window),clear=cancelAnimationFrame.bind(window);
      let token=0,time,loop;
      window.requestAnimationFrame=fn=>{
        if(fn.name!=='loop')return defer(fn);
        loop=fn;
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
        time=(time??performance.now())+1000/60;
        fn(time);
      };
      window.readyFight=()=>!!loop;
      window.startClock=()=>{time=undefined;};
    });
    await p.goto('http://127.0.0.1:'+server.address().port+'/modules/'+config.path+'.html',{waitUntil:'domcontentloaded'});
    for(const id of config.bosses){
      await p.evaluate(({api,id})=>{startClock();window[api].startBoss(id);},{api:config.api,id});
      await p.waitForFunction(({api,id})=>readyFight()&&window[api].getState()?.boss===id,{id,api:config.api},{timeout:20000}).catch(async e=>{
        console.error(id,errors,await p.evaluate(()=>[window.CQC_PASS18_MACHINES?.status()?.initializationError,window.CQC_PASS16_ACID_ART?.status().error,document.body.innerText.slice(-480)]));
        throw e;
      });
      const row=await p.evaluate(({api,id,mode})=>{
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
        for(let i=0;i<420;i++){
          if(i%100===0)input('ArrowRight',true);
          if(i%100===50){input('ArrowRight',false);input('ArrowLeft',true);}
          if(i%100===99)input('ArrowLeft',false);
          if(i%120===70)input('ArrowUp',true);
          if(i%120===71)input('ArrowUp',false);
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
        input('ArrowRight',false);input('ArrowLeft',false);
        return {id,mode,errors:[...new Set(errors)],ticks:420,positions:positions.size,poses:poses.size,
          attacks:[...attacks],stages:[...stages],probes,releases,warnings,maxProjectiles};
      },{api:config.api,id,mode});
      rows.push(row);
      console.log(JSON.stringify(row));
      assert.deepEqual(errors,[]);
    }
    await p.close();
  }
  if(cap)await writeFile(join(cap,'duels-machines.json'),JSON.stringify(rows,null,2)+'\n');
  for(const row of rows){
    assert.deepEqual(row.errors,[],row.id);
    assert.ok(row.positions>10&&row.poses>=2&&row.attacks.length,row.id);
  }
}finally{await b.close();server.close();}
