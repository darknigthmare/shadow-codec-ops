// Build a portable contact sheet from the actual Versus renderer.
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {groups} from './choix.mjs';

const target=process.argv[2];
if(!target)throw Error('Indiquer un fichier HTML de sortie.');
const template=await readFile(new URL('atelier.html',import.meta.url),'utf8');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  const data=await page.evaluate(async groups=>{
    const sprites=CQC_COMBAT_SPRITES,ritual=CQC_RITUELS_MATCH,stages=CQC_STAGE_LAYERS;
    const kinds=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    const actors=[],durations=kinds.map(k=>ritual.durations[k]);
    for(const [name,episode,place,stage,,costumes] of groups){
      canvas.width=1280;canvas.height=384;
      await stages.preload(stage);
      ctx.save();
      ctx.translate(0,345-stages.coordinates.ground);
      if(!stages.drawBackground(ctx,stage,{camera:0,time:3,zoom:1,motion:true,preview:false}))throw Error(stage);
      ctx.restore();
      const scene=canvas.toDataURL('image/webp',.81),looks=[];
      canvas.width=640;
      for(const [label] of costumes){
        const row=CQC_DELTA_ACTIONS[actors.length*5+looks.length];
        const actor={...__CQC055Versus.fighters.find(f=>f.uid===row.uid),costume:row.id};
        sprites.retainFighters([actor]);
        if(!await sprites.whenReady(actor.uid,actor))throw Error(row.id);
        const pictures={};
        for(const key of ['idle','walk','guard','crouch','attack','hit','ko',...(row.oppositeSource?['leftIdle']:[])]){
          ctx.clearRect(0,0,640,384);
          if(!sprites.draw(ctx,actor,320,345,key==='leftIdle'?-1:1,1.27,{[key==='leftIdle'?'idle':key]:true,inMatch:true}))throw Error(row.id+' '+key);
          const pixels=ctx.getImageData(0,0,640,384).data;
          let count=0;
          for(let i=3;i<pixels.length;i+=4){
            if(pixels[i]<64)continue;
            const p=i>>2;
            if(p<640||p>=640*383||p%640===0||p%640===639)throw Error('Cadrage '+row.id+' '+key);
            count++;
          }
          if(count<900)throw Error('Silhouette '+row.id);
          pictures[key]=canvas.toDataURL('image/webp',.87);
        }
        const entry=sprites.getPlayableEntry(actor.uid,actor);
        const tracks=kinds.map(kind=>ritual.beats(actor,kind).map(({start,end})=>{
          const pose=ritual.pose(actor,1,kind,start);
          const action=sprites.selectFrame(entry,pose).action;
          if(!pictures[action])throw Error('Pose '+action);
          return {start,end,action};
        }));
        // Use the fighter's actual command durations and the same frame resolver as Versus.
        // The two tracks may end on different ticks. Do not stretch the faster command.
        const techniques=['special','specialDown','specialForward','specialBack','super'];
        const commands=techniques.map(moveSlot=>{
          const def=actor.combat.moves[moveSlot];
          let start=0;
          const parts=['startup','active','recovery'].map(attackPhase=>{
            const end=start+def[attackPhase];
            if(!Number.isInteger(end)||end<=start)throw Error('Durée '+row.uid+' '+moveSlot);
            const pose={moveSlot,moveKind:def.kind,moveTag:def.tag,attackPhase,phaseProgress:0,
              attack:attackPhase==='active',animationActive:true,
              guard:def.kind==='parry',walk:def.kind==='mobility',crouch:!!def.lowProfile};
            const action=sprites.selectFrame(entry,pose).action;
            if(!pictures[action])throw Error('Dessin manquant '+moveSlot);
            const part={start,end,action,attackPhase};
            start=end;
            return part;
          });
          if(new Set(parts.map(part=>part.action)).size!==3)throw Error('Phases '+row.uid+' '+moveSlot);
          tracks.push(parts);
          return def.name;
        });
        looks.push({label,pictures,tracks,commands});
      }
      actors.push({uid:CQC_DELTA_ACTIONS[actors.length*5].uid,name,episode,place,scene,looks});
    }
    return {durations,actors};
  },groups);
  if(errors.length)throw Error(errors.join(' '));
  const value=JSON.stringify(data).replaceAll('<','\\u003c');
  const html=template.replace('/* CQC_DELTA */null',()=>value);
  if(html===template)throw Error('Modèle incomplet');
  await writeFile(target,html);
  console.log(data.actors.length,'profils',Buffer.byteLength(html),'octets');
}finally{
  await browser?.close();
  server.close();
}
