/* Read only the real Versus roster. No game hooks or catalogue replacements. */
import assert from 'node:assert/strict';
import {arsenal} from './arsenal.mjs';
import { open, readFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { chromium, server } from '../../2026-12-12/scale/archive/local-browser.mjs';

const [cache,mode,first='0',length='0']=process.argv.slice(2);
assert.ok(['direct','differe','archives','pieces'].includes(mode));
const offset=Number(first),limit=Number(length);
assert.ok([offset,limit].every(x=>Number.isSafeInteger(x)&&x>=0));
assert.ok((offset===0 && limit===0) || (mode==='differe' && limit>0));
const composites=[];
if(mode==='pieces'){
  // Include options that switch their rendering path after deferred loading.
  for(const group of ['direct','differe','archives']){
    const data=await readFile(path.join(cache,group+'.json'));
    const stop=data.indexOf(',"frames":[');
    assert.ok(stop>0);
    const {rows}=JSON.parse(data.toString('utf8',0,stop)+'}');
    for(const row of rows)if(row.composite)composites.push([row.uid,row.id]);
  }
  assert.ok(composites.length);
}
const remote='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const pins=JSON.parse(await readFile(new URL('../../2026-12-12/field/archive/sources.json',import.meta.url)));
const files=new Map(pins.filter(([engine])=>engine==='versus').map(([,,,url,sha])=>[remote+url,sha]));
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    headless:true,args:['--disable-gpu','--disk-cache-size=1000000']});
  if(mode==='pieces')await arsenal(browser,base);
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',e=>{if(e.text().startsWith('audit '))console.log(e.text())});
  // All immutable external bytes still pass through the wardrobe's normal SHA-256 checks.
  await page.route('https://**/*',async route=>{
    const url=route.request().url(),digest=files.get(url);
    if(!digest||!/^[a-f0-9]{64}$/.test(digest))return route.abort();
    await route.fulfill({path:path.join(cache,digest),
      headers:{'Access-Control-Allow-Origin':'*'},
      contentType:url.endsWith('.png')?'image/png':'application/json'});
  });
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:240000});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:240000});
  const result=await page.evaluateHandle(async ({mode,composites,offset,limit})=>{
    const fighters=window.__CQC055Versus.fighters,choices=CQC_COSTUMES_PASS17;
    const ui=CQC_NATIVE_WARDROBE_UI.createSource(),lib=CQC_NATIVE_WARDROBE,S=CQC_COMBAT_SPRITES;
    const machine=CQC_PASS18_MACHINES,ritual=CQC_RITUELS_MATCH;
    const rows=[],all=[],errors=[],frames=[],ids=new Map(),memo=new WeakMap();
    const cues=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
    const durations=Object.fromEntries([...cues,'repos','auSol'].map(k=>[k,ritual.durations[k]]));
    if(Object.values(durations).some(n=>!Number.isInteger(n)||n<1))throw Error('Durées absentes');
    function samples(fighter,face){
      const counts={};
      for(const [event,duration] of Object.entries(durations)){
        let ticks=0;
        for(let age=0;age<duration;age++){
          const instruction=ritual.machinePose(fighter,face,event,age,false);
          if(instruction===null)continue;
          if(!instruction || typeof instruction!=='object' || !Object.keys(instruction).length)
            throw Error('Instruction machine illisible '+fighter.uid+' '+event+' '+age);
          ticks++;
        }
        counts[event]=ticks;
      }
      return counts;
    }
    const scores=Object.fromEntries(fighters.map(f=>[f.uid,{
      sheet:globalThis.CQC_GESTES[f.uid],
      steps:cues.map(k=>ritual.beats(f,k).map(({start,end,code})=>[start,end,code]))
    }]));
    const frameID=f=>{
      if(memo.has(f))return memo.get(f);
      const key=JSON.stringify([f.file,f.rect,f.clipPolygon]);
      if(!ids.has(key)){
        ids.set(key,frames.length);
        frames.push([f.file,f.sha256||null,f.rect,f.clipPolygon||null]);
      }
      const id=ids.get(key);
      memo.set(f,id);
      return id;
    };
    function sample(entry,f,face,trackPhases){
      const opposite=face!==entry.facing&&entry.oppositeActions;
      if(!opposite&&face!==entry.facing&&!entry.mirror)return null;
      const e=opposite?{...entry,actions:opposite}:entry;
      const unique=list=>[...new Set(list)];
      const actions=Object.fromEntries(Object.entries(e.actions).map(([key,clip])=>[key,unique(clip.frames.map(frameID))]));
      const groups={},moves={},cues={},sampled={},utilityTracks=new Set();
      if(e.techniqueFrames&&Object.values(e.techniqueFrames).some(frame=>!!frame.reflected!==!!entry.oppositeActions))
        throw Error('Reflet de technique incohérent');
      const techniques=e.techniqueFrames&&Object.fromEntries(Object.entries(e.techniqueFrames).map(([slot,frame])=>
        [slot,frameID(frame)]));
      const phases=trackPhases?{}:undefined;
      let utilitySource;
      const choose=pose=>{
        if(entry.fallbackMissingActions===true&&!e.actions[S.actionName(pose,entry)])return -1;
        const selected=S.selectFrame(e,pose);
        if(techniques){
          const slot=pose.moveSlot,active=pose.attackPhase==='active'&&Object.hasOwn(techniques,slot);
          if(active){
            const expected=slot==='specialBack'?'guard':'attack';
            if(selected.technique!==slot||selected.action!==expected||frameID(selected.frame)!==techniques[slot])
              throw Error('Dessin actif incorrect '+slot);
          }else if(selected.technique||Object.values(techniques).includes(frameID(selected.frame))){
            throw Error('Dessin dédié hors phase active '+slot);
          }
        }
        if(pose.moveSlot==='utility'){
          utilityTracks.add(selected.action);
          const {file,sha256,rect,physicalPoseIndex}=selected.frame;
          utilitySource??=[file,sha256,rect,physicalPoseIndex??null];
        }
        return frameID(selected.frame);
      };
      for(const [name,def] of Object.entries(f.combat.moves)){
        const tiles=new Set();
        if(trackPhases)phases[name]={startup:[],active:[],recovery:[]};
        // A stationary, uninterrupted attack. t=0 and the terminal tick never render.
        for(let t=1;t<def.startup+def.active+def.recovery;t++){
          const active=t>=def.startup&&t<def.startup+def.active,windup=t<def.startup;
          const pose={animationActive:true,moveSlot:name,moveKind:def.kind,moveTag:def.tag,attackTime:t/60,
            attack:active||(windup&&t>def.startup*.6),walk:def.kind==='mobility',crouch:!!def.lowProfile,
            guard:def.kind==='parry',attackPhase:windup?'startup':active?'active':'recovery',
            phaseProgress:windup?t/def.startup:active?(t-def.startup)/def.active:(t-def.startup-def.active)/def.recovery};
          const tile=choose(pose);
          tiles.add(tile);
          if(trackPhases){
            const runs=phases[name][pose.attackPhase];
            if(runs.at(-1)?.[0]===tile)runs.at(-1)[1]++;
            else runs.push([tile,1]);
          }
        }
        if(trackPhases){
          const startup=Math.max(0,def.startup-1);
          const contact=Math.max(0,def.startup+def.active-1);
          const expected=[startup,contact-startup,def.recovery];
          Object.values(phases[name]).forEach((runs,i)=>{
            const duration=runs.reduce((n,[,ticks])=>n+ticks,0);
            if(duration!==expected[i])throw Error('Durée de commande incohérente '+name);
          });
        }
        moves[name]=[...tiles];
      }
      const eligible=ritual.eligible(f,face);
      if(eligible){
        for(const [type,duration] of Object.entries(durations)){
          const tiles=new Set(),names=[];
          sampled[type]=0;
          for(let age=0;age<duration;age++){
            const pose=ritual.pose(f,face,type,age);
            if(!pose)continue;
            if(entry.fallbackMissingActions===true&&!e.actions[S.actionName(pose,entry)])continue;
            const {action,frame}=S.selectFrame(e,pose);
            if(!frame||!action)throw Error('Pose illisible '+type+' '+age);
            if(action!==names.at(-1))names.push(action);
            tiles.add(frameID(frame));
            sampled[type]++;
          }
          groups[type]=names;
          cues[type]=[...tiles];
        }
      }
      return {actions,techniques,moves,cues,groups,eligible,sampled,phases,utilityTracks:[...utilityTracks],utilitySource,
        nominalMap:trackPhases?e.actionMap:undefined,nominalUtility:e.actionMap?.utility||null};
    }
    // Freeze the list before lazy publication changes the private controls.
    const pending=[],families=[];
    for(const f of fighters){
      const uid=f.uid;
      const menu=choices.optionsFor(uid),dialog=ui.availableFor(uid);
      const items=new Map([...menu,...dialog].map(o=>[o.id,o]));
      if(!items.has('original'))throw Error('Original absent '+uid);
      for(const [id,o] of items){
        const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(f,0,id);
        if((actor.costume||'original')!==id||actor.uid!==uid)throw Error('Contrôle incohérent '+uid+' '+id);
        const type=lib.known(uid,id)?'differe':CQC_ZOMBIE_ARCHIVE.optionFor(uid,id)?'archives':'direct';
        all.push([uid,id,type]);
        // Read the two controls before activating any deferred option. The
        // compact selector only returns an ID and a label for most costumes.
        if(mode==='pieces'){
          const descriptor=CQC_ZOMBIE_ARCHIVE.optionFor(uid,id) ||
            CQC_NATIVE_WARDROBE_INDEX.entries.find(item=>item.uid===uid && item.id===id) ||
            globalThis.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options?.find(item=>item.id===id) || o;
          const source=descriptor.provenance||{};
          families.push([uid,id,descriptor.family||null,source.kind||null,source.originalDesign??null,
            menu.some(item=>item.id===id),dialog.some(item=>item.id===id)]);
        }
        if(mode===type || (mode==='pieces' && composites.some(([u,i])=>u===uid && i===id)))
          pending.push({actor,o,type});
      }
    }
    const batch=limit?pending.slice(offset,offset+limit):pending;
    const sheets=mode==='direct'||mode==='archives'
      ?{cimes:globalThis.CQC_CIMES_ACTIONS,ascension:globalThis.CQC_ASCENSION_ACTIONS,
        crete:globalThis.CQC_CRETE_ACTIONS,front:globalThis.CQC_FRONT_ACTIONS,
        elan:[...globalThis.CQC_VESTIAIRE_ACTIONS,...globalThis.CQC_ELAN_ACTIONS],cap:globalThis.CQC_CAP_ACTIONS,
        rive:globalThis.CQC_RIVE_ACTIONS,
        arc:globalThis.CQC_ARC_ACTIONS,delta:globalThis.CQC_DELTA_ACTIONS,
        onde:globalThis.CQC_ONDE_ACTIONS,flux:globalThis.CQC_FLUX_ACTIONS,eclat:globalThis.CQC_ECLAT_ACTIONS,
        prisme:globalThis.CQC_PRISME_ACTIONS,sillage:globalThis.CQC_SILLAGE_ACTIONS,ressac:globalThis.CQC_RESSAC_ACTIONS,
        balise:globalThis.CQC_BALISE_ACTIONS,vigie:globalThis.CQC_VIGIE_ACTIONS,
        phare:globalThis.CQC_PHARE_ACTIONS,essor:globalThis.CQC_ESSOR_ACTIONS,
        envol:globalThis.CQC_ENVOL_ACTIONS,bastion:globalThis.CQC_BASTION_ACTIONS,relais:globalThis.CQC_RELAIS_ACTIONS,
        binome:globalThis.CQC_BINOME_ACTIONS,
        escale:globalThis.CQC_ESCALE_ACTIONS,
        essaim:globalThis.CQC_ESSAIM_ACTIONS,horde:globalThis.CQC_HORDE_ACTIONS,insigne:globalThis.CQC_INSIGNE_ACTIONS,armature:globalThis.CQC_ARMATURE_ACTIONS,soiree:globalThis.CQC_SOIREE_ACTIONS,furry:globalThis.CQC_FURRY_ACTIONS,retro:globalThis.CQC_RETRO_ACTIONS,dite:globalThis.CQC_DITE_ACTIONS}:{};
    for(const [name,entries] of Object.entries(sheets)){
      if(!Array.isArray(entries))throw Error('Catalogue absent du Versus '+name);
    }
    const nativeSheets=Object.values(sheets).flat();
    for(const {actor:f,o,type} of batch){
      const {uid,ep,name}=f,{id,label}=o;
      const record={uid,id,name,ep,label,type};
      try{
        if(type==='differe')await lib.ensure(uid,id,{publish:true});
        const entry=S.getPlayableEntry?.(uid,{costume:id})||S.getEntry(uid,{costume:id});
        record.composite=machine.hasComposite(f);
        if(mode==='pieces'){
          if(!record.composite || !await machine.whenReadyComposite(uid))
            throw Error('Assemblage indisponible');
          record.signals=[1,-1].map(face=>samples(f,face));
          rows.push(record);
          continue;
        }
        if(entry){
          if(entry.uid!==uid)throw Error('Incorrect UID');
          record.archive=entry.review?.status==='archive';
          record.source=entry.facing;
          record.mirror=entry.mirror===true&&!entry.oppositeActions;
          const separate=type==='archives'&&nativeSheets.some(row=>row.uid===uid&&row.id===id);
          if((type==='direct'||separate)&&entry.archiveActionFrame){
            const native=S.getEntry(uid,{costume:id});
            const idle=e=>[e.actions,e.oppositeActions].map(a=>a?.idle?.frames.map(frame=>
              [frame.file,frame.sha256,frame.rect,frame.clipPolygon]));
            const independent=globalThis.CQC_VESTIAIRE_ACTIONS.some(row=>row.uid===uid&&row.id===id);
            if(!native||native.uid!==uid||native.facing!==entry.facing||native.coverage!=='static-pose')
              throw Error('Source de repos introuvable');
            const expected=idle(native);
            const mirroredRest=independent&&!native.oppositeActions;
            if(mirroredRest)expected[1]=expected[0];
            if(JSON.stringify(expected)!==JSON.stringify(idle(entry)))
              throw Error('Le repos jouable diffère du repos natif');
            record.nativeIdle=true;
            if(independent&&!entry.oppositeActions)throw Error('Planche gauche absente');
            if(entry.oppositeActions){
              const tracks=Object.entries(entry.oppositeActions).filter(([name])=>name!=='idle');
              const actionsMatch=tracks.every(([,track])=>track.frames.every(frame=>!!frame.reflected===!independent));
              const restMatches=entry.oppositeActions.idle.frames.every(frame=>!!frame.reflected===mirroredRest);
              if(!actionsMatch||!restMatches)
                throw Error('Les reflets des gestes et les repos sont incohérents');
              if(independent)record.independentActions=true;
              else record.mirroredActions=true;
            }
          }
          record.parts=!!entry.costumeParts;
          record.aux=Object.values(entry.costumeParts?.sources||{}).map(({file,sha256})=>[file,sha256]);
          const trackPhases=[sheets.elan,sheets.cap,sheets.rive,sheets.arc,sheets.delta,sheets.onde,sheets.flux,sheets.prisme,sheets.sillage,sheets.ressac,sheets.balise,sheets.vigie,sheets.phare,sheets.essor,sheets.envol,sheets.bastion,sheets.relais,sheets.binome,sheets.escale,sheets.essaim,sheets.horde,sheets.insigne,sheets.armature,sheets.soiree,sheets.furry,sheets.retro,sheets.dite].some(list=>list?.some(row=>row.uid===uid&&row.id===id));
          record.dirs=[1,-1].map(face=>sample(entry,f,face,trackPhases));
        }else if(record.composite){
          record.rig=await machine.whenReadyComposite(uid);
          if(!record.rig)throw Error('Machine indisponible');
        }else throw Error('Sans entrée de rendu');
      }catch(e){errors.push({uid,id,message:e.message});}
      rows.push(record);
      if(mode==='differe'&&rows.length%20===0)console.log('audit '+(offset+rows.length)+'/'+pending.length+' erreurs '+errors.length);
    }
    // Read the presentation after source-aware corrections have run.
    // The historical queue alone predates the current wardrobe.
    const extra=mode==='pieces'?{families,presentations:Object.fromEntries(
      fighters.map(({uid})=>[uid,CQC_PASS19_COSTUME_REQUEST_DATA.entries[uid].basePresentation])
    )}:sheets;
    return {all,rows,scores,durations,...extra,frames,errors};
  },{mode,composites,offset,limit});
  // A single transfer of all polygon points can exhaust the browser or the
  // debugging protocol. Keep the same file format, streaming bounded slices.
  const data=await result.evaluate(({frames,errors,...meta})=>({
    header:JSON.stringify(meta).slice(0,-1),rows:meta.rows.length,frames:frames.length,errors
  }));
  const target=path.join(cache,mode+(limit?'.'+offset:'')+'.json');
  const out=await open(target+'.tmp','w');
  try{
    await out.writeFile(data.header+',"frames":[');
    for(let start=0;start<data.frames;start+=128){
      const block=await result.evaluate(({frames},first)=>
        JSON.stringify(frames.slice(first,first+128)).slice(1,-1),start);
      await out.writeFile((start?',':'')+block);
    }
    await out.writeFile('],"errors":'+JSON.stringify(data.errors)+'}');
  }finally{
    await out.close();
    await result.dispose();
  }
  assert.deepEqual(errors,[]);
  await rename(target+'.tmp',target);
  console.log(mode,data.rows,'options',data.frames,'cellules',data.errors.slice(0,8));
  assert.equal(data.errors.length,0);
  if(mode==='pieces')assert.equal(data.rows,composites.length);
}finally{
  await browser?.close();
  server.close();
}
