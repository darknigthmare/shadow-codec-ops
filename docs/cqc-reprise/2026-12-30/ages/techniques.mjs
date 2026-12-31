/** Compare le vestiaire, au tick près, au sélecteur du moteur Versus. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,server } from '../../2026-12-12/scale/archive/local-browser.mjs';

const read=file=>readFile(new URL(file,import.meta.url));
const sha=async file=>createHash('sha256').update(await read(file)).digest('hex');
const sources=async files=>Object.fromEntries(await Promise.all(files.map(async file=>
  [file,await sha('../../../../public/cqc/'+file)])));
const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port+'/modules/';
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(128000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,route=>route.abort());
  const files=['modules/unified-versus-v055.html','modules/costume-ages.html',
    ...['ages-pages','ages-generations','cadence','ages-etude','ages-appuis','ages-coups','ages-tirs',
        'sprite-renderer','ages','zombie-archive'].map(part=>'src/cqc-'+part+'.js')];
  const before=await sources(files);
  await page.goto(root+'unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  for(const part of ['coups','etude'])await page.addScriptTag({url:new URL('../src/cqc-ages-'+part+'.js',root).href});

  const receipt={};
  const list={};
  const compare=function compare({start,stop,reducedMotion}){
    const pool=window.__CQC055Versus.fighters;
    const render=CQC_COMBAT_SPRITES;
    const rows=[...CQC_AGES.rows,...CQC_GENERATIONS.rows];
    const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
    const repertoire={},examples={},counts={events:0,aliases:0,cells:0,shown:0,ticks:0,contacts:0,sources:0,walk:0,steps:0};
    const problems={};
    function warn(tag,text){
      problems[tag]=(problems[tag]||0)+1;
      if(!examples[tag])examples[tag]=text;
    }
    for(const [index,row] of rows.slice(start,stop).entries()){
      const {uid,id}=row,source=pool.find(f=>f.uid===uid);
      if(!source)throw Error('Combattant absent '+uid);
      const moves=source.combat.moves,entry=render.getPlayableEntry(uid,{...source,costume:id});
      if(!entry)throw Error('Costume absent '+uid+id);
      const choices=CQC_AGE_STUDY.choices(uid);
      counts.sources++;
      for(const slot of slots){
        const m=moves[slot],choice=choices.find(it=>it.code==='vs.'+slot);
        const key=[uid,id,slot].join('/');
        if(m.kind==='projectile'){
          if(choice||!CQC_AGE_SHOTS[uid].some(s=>s.id===id&&s.slots[slot]===m.tag))warn('tirs',key);
          counts.aliases++;
          continue;
        }
        counts.events++;
        if(!choice||choice.title!==m.name||['kind','tag','startup','active','recovery'].some(k=>m[k]!==choice.move[k])||
          !!choice.move.lowProfile!==!!m.lowProfile)throw Error('Commande différente '+key);
        const track=CQC_AGE_STUDY.command(uid,choice.code,reducedMotion).slice(1,-1);
        let holds=0;
        const actions=track.flatMap(([label,ms,,,samples],k)=>{
          counts.cells++;
          counts.shown+=samples.length;holds+=samples.length;
          return Array.from({length:Math.round(ms*60/1000)},(_,n)=>[label,samples.findLast(x=>x.at<=n*1000/60+.001)?.pose,k,n]);
        });
        if(actions.length!==m.startup+m.active+m.recovery)throw Error('Durée incorrecte '+key);
        let tick=0;
        for(const phase of ['startup','active','recovery']){
          for(let t=0;t<m[phase];t++,tick++){
            const [name,sample,k,n]=actions[tick];
            const pose={animationActive:true,attack:true,moveSlot:slot,moveKind:m.kind,moveTag:m.tag,
              versusMove:m,attackPhase:phase,phaseProgress:t/m[phase],attackTime:tick/60,reducedMotion,
              nativeSpriteMotion:{worldX:400,velocityX:0,nativeWorldScale:1,source:'engine-versus-owner'}};
            const actual=render.selectFrame(entry,pose);
            const cad=CQC_CADENCE.timing(pose);
            if(reducedMotion?!!sample:!sample||sample.attackPhase!==phase||cad.i!==CQC_CADENCE.timing(sample)?.i)
              warn('chronologie',[key,t,phase,sample?.attackPhase]);
            counts.ticks++;
            if(phase==='active'&&t===0)counts.contacts++;
            const cell=name==='idle'?row:(row.revisions?.[name]||row.sheet.cells[name]);
            const shot=actual.frame;
            if(!reducedMotion&&phase==='active'&&t===0){
              const r=(repertoire[uid]??={});
              const detail=[m.name,m.kind,m.tag,m.startup,m.active,m.recovery,k+2,name,holds];
              if(r[slot]&&JSON.stringify(r[slot])!==JSON.stringify(detail))throw Error('Commande selon la tenue '+key);
              r[slot]=detail;
            }
            if(actual.action==='walk'){counts.walk++;if(actual.index)counts.steps++}
            if(name!==actual.action)warn(name+'-'+actual.action,[key,phase,t,m.kind,m.tag]);
            else if(!cell||(cell.file||row.sheet.file)!==shot.file||(cell.sha256||row.sheet.sha256)!==shot.sha256||shot.rect.join()!==[cell.x,cell.y,cell.w,cell.h].join())
              warn('cellule-'+name+'-'+actual.index,[key,phase,t,actual.action,actual.index,shot.file]);
            if(!CQC_CADENCE.lookup(shot))warn('ancrage-'+actual.action,[key,t,shot.file]);
          }
        }
      }
    }
    return {counts,problems,examples,repertoire};
  };
  for(const reducedMotion of [false,true]){
    const totals={};
    for(let start=0;start<790;start+=79){
      const checked=await page.evaluate(compare,{start,stop:Math.min(790,start+79),reducedMotion});
      for(const [key,n] of Object.entries(checked.counts))totals[key]=(totals[key]||0)+n;
      assert.deepEqual(checked.problems,{},JSON.stringify(checked.examples));
      for(const [uid,details] of Object.entries(checked.repertoire)){
        if(list[uid])assert.deepEqual(list[uid],details);
        list[uid]=details;
      }
    }
    assert.equal(totals.sources,790);
    assert.equal(totals.aliases,1421);
    assert.equal(totals.events,6479);
    assert.equal(totals.contacts,totals.events);
    assert.equal(totals.ticks,310596);
    assert.equal(totals.steps,0);
    assert.equal(totals.shown,reducedMotion?0:91980);
    receipt[reducedMotion?'reduit':'normal']=totals;
    console.log(reducedMotion?'Réduction':'Normal',totals);
  }
  assert.equal(Object.keys(list).length,321);
  assert.equal(Object.values(list).reduce((s,r)=>s+Object.keys(r).length,0),2631);
  assert.deepEqual(errors,[]);
  assert.deepEqual(await sources(files),before);
  if(process.argv.includes('--write')){
    const lines=['{','  "normal": '+JSON.stringify(receipt.normal)+',',
      '  "reduit": '+JSON.stringify(receipt.reduit)+',','  "sources": '+JSON.stringify(before)+',',
      '  "champs": ["nom","type","action","avant","actif","apres","pose","dessin","instants"],','  "techniques": {'];
    const rows=Object.keys(list).sort().map(uid=>'    '+JSON.stringify(uid)+':'+JSON.stringify(list[uid]));
    const body=[...lines,rows.join(',\n'),'  }','}',''].join('\n');
    assert.deepEqual(JSON.parse(body).techniques,list);
    await writeFile(new URL('techniques.json',import.meta.url),body);
  }
}finally{
  await browser.close();server.closeAllConnections();server.close();
}
