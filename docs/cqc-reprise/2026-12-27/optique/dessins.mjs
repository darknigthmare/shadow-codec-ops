// Count source cells actually selected on the combat clock, before the rig,
// shaders, VFX and camera. Each definition of a cell includes its clip.
// An assembly of independently mounted parts is never counted as one sprite.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pinned} from './sources.mjs';
const arg=name=>process.argv.find(v=>v.startsWith('--'+name+'='))?.split('=')[1];
const jobs=JSON.parse('['+gunzipSync(await readFile(new URL('Maree-commandes.jsonl.gz',import.meta.url)))
  .toString().trim().split('\n').join(',')+']').map(r=>[r.uid,r.id]);
const file=arg('selection'),dest=arg('sortie'),dir=process.env.CQC_CAPTURE;
const ids=file?new Set(JSON.parse(await readFile(file,'utf8'))):null;
const source=ids?jobs.filter(row=>ids.has(row.join(':'))):jobs;
assert.equal(source.length,ids?ids.size:3441);assert.ok(source.length);
const seen=new Set(),cells=new Map(),rows=[];
const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
const errors=[];
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
try{
  async function lab(){
    const p=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference'});
    p.setDefaultTimeout(155000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(/^https:/,pinned);
    await p.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    await p.click('#tenue-open');
    await p.evaluate(()=>{
      const r=document.getElementById('fightFrame').contentWindow;
      const engine=r.CQC_COMBAT_SPRITES,actors=new Map(r.__CQC055Versus.fighters.map(f=>[f.uid,f]));
      if(!engine.strideEnabled())throw Error('Mouvement désactivé');
      window.inventory=async ([batch,order])=>{
        const out=[];
        for(const [uid,costume]of batch){
          const actor={...actors.get(uid),costume},commands=actor.combat.moves;
          const mobile=r.CQC_NATIVE_WARDROBE.known(uid,costume);
          const assembled=costume==='original'?r.CQC_PASS18_MACHINES.hasComposite(uid):r.CQC_PASS21_MACHINE_COSTUME_RUNTIME?.has(actor);
          const times=order.map(name=>{
            const m=commands[name];return [m.startup,m.active,m.recovery];
          });
          const item={uid,id:costume,times,kind:'pieces'};
          out.push(item);
          if(assembled)continue;
          if(mobile)await r.CQC_NATIVE_WARDROBE.ensure(uid,costume,{retry:true});
          const e=engine.getPlayableEntry(uid,actor);
          if(!e)throw Error('Feuille absente '+uid+' '+costume);
          item.kind=engine.hasStride(actor,e.actions.walk?.frames[0])?'rig':mobile?'native':'drawn';
          const cache=new WeakMap(),ids=new Map(),pages=[];
          function id(frame){
            if(cache.has(frame))return cache.get(frame);
            const ref=[frame.sha256,frame.rect,frame.clipPolygon];
            if(!/^[a-f0-9]{64}$/.test(ref[0])||!ref[1]?.length)throw Error('Référence absente '+uid);
            const key=JSON.stringify(ref);
            if(!ids.has(key)){
              ids.set(key,ids.size);
              pages.push([ref[0],...ref[1]]);
            }
            const n=ids.get(key);
            cache.set(frame,n);
            return n;
          }
          item.seq=[1,-1].map(face=>{
            const opposite=face!==e.facing&&e.oppositeActions;
            const source=opposite?{...e,actions:e.oppositeActions}:e;
            return order.map(slot=>{
              const m=commands[slot],a=m.startup,b=a+m.active,d=b+m.recovery;
              const sequence=[];
              let prior=-1;
              for(let t=0;t<d;t++){
                const k=t<a?0:t<b?1:2,i=t-[0,a,b][k],duration=[a,m.active,m.recovery][k];
                const pose={face,time:t/60,attackTime:t/60,actionTime:i/60,attack:k===1,
                  animationActive:true,attackPhase:['startup','active','recovery'][k],
                  phaseProgress:i/Math.max(1,duration),versusMove:m,moveSlot:slot,moveKind:m.kind,moveTag:m.tag};
                const boxes=r.CQC_PASS35_PW_BOX_ARTICULATION;
                if(boxes.tankUIDs.includes(uid)){
                  const attack={name:slot,t,def:m};
                  pose.versusAttack=attack;pose.boxFireAge=boxes.fireAge({f:actor,attack,life:1,hit:0});
                }
                let selected=engine.selectFrame(source,pose);
                if(m.kind==='projectile'&&m.count>1)
                  selected=r.CQC_CADENCE.sustain(source,pose,selected,engine.selectFrame);
                if(!selected?.frame)throw Error([uid,costume,slot,face,t].join('/'));
                const n=id(selected.frame);
                if(prior!==n)sequence.push(t,n);
                prior=n;
              }
              return sequence;
            });
          });
          item.cells=pages;
        }
        return out;
      };
    });
    return p;
  }
  let p=await lab();
  const native=await p.evaluate(input=>input.map(([uid,id])=>
    document.getElementById('fightFrame').contentWindow.CQC_NATIVE_WARDROBE.known(uid,id)),source);
  const batches=[source.filter((_,i)=>!native[i]),source.filter((_,i)=>native[i])];
  for(const [side,list]of batches.entries()){
    const chunk=side?32:800;
    for(let i=0;i<list.length;i+=chunk){
      if(!p)p=await lab();
      for(let j=i;j<Math.min(i+chunk,list.length);j+=16){
        const part=await p.evaluate(x=>window.inventory(x),[list.slice(j,Math.min(j+16,i+chunk)),slots]);
        for(const row of part){
          const key=row.uid+':'+row.id;
          assert.ok(!seen.has(key),key);seen.add(key);
          assert.equal(row.times.length,10);
          if(row.kind!=='pieces'){
            assert.equal(row.seq.length,2);
            for(const data of row.cells)cells.set(data.join(','),true);
            for(const hand of row.seq){
              assert.equal(hand.length,10);
              for(const [n,seq] of hand.entries()){
                assert.ok(seq.length>=2&&seq.length%2===0&&seq[0]===0);
                for(let z=0;z<seq.length;z+=2){
                  assert.ok((!z||seq[z]>seq[z-2]&&seq[z+1]!==seq[z-1])&&row.cells[seq[z+1]]);
                  assert.ok(seq[z]<row.times[n].reduce((a,b)=>a+b));
                }
              }
            }
          }
          rows.push(row);
        }
        assert.deepEqual(errors,[]);
        if((j-i)%160===0)console.log(rows.length,source.length,cells.size);
      }
      await p.close();p=null;
      if(dir)await writeFile(join(dir,'dessins-'+side+'-'+i+'.jsonl.gz'),gzipSync(rows.slice(-Math.min(chunk,list.length-i)).map(r=>JSON.stringify(r)+'\n').join('')));
    }
  }
  assert.equal(seen.size,source.length);
  const byId=new Map(rows.map(r=>[r.uid+':'+r.id,r]));
  const ordered=source.map(a=>byId.get(a.join(':')));
  const steps=rows.reduce((n,r)=>n+2*r.times.flat().reduce((a,b)=>a+b),0);
  const pieces=rows.filter(r=>r.kind==='pieces').length;
  if(!file){
    assert.equal(pieces,27);
    assert.equal(steps,3470742);
  }
  if(dest)await writeFile(dest,gzipSync(ordered.map(r=>JSON.stringify(r)+'\n').join(''),{level:9}));
  console.log({looks:rows.length,pieces,rectangles:cells.size,ticks:steps});
}finally{await browser.close();server.close()}
