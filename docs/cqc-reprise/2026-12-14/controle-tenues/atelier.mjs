// Build a portable contact sheet from the actual Versus renderer.
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

export async function buildWorkshop({groups,series,initial,expected,expanded=false},target=process.argv[2]){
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
    const data=await page.evaluate(async({groups,series,initial,expected,expanded})=>{
      const rows=window['CQC_'+series+'_ACTIONS'];
      if(rows.length!==expected)throw Error('Catalogue '+series);
      let cursor=0;
      const sprites=CQC_COMBAT_SPRITES,ritual=CQC_RITUELS_MATCH,stages=CQC_STAGE_LAYERS;
      const kinds=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
      const techniques=['special','specialDown','specialForward','specialBack','super'];
      if(expanded)techniques.unshift('light','heavy');
      if(['PRISME','ESSOR','ENVOL','BASTION','RELAIS','BINOME','ESCALE','ESSAIM'].includes(series))techniques.unshift('light','heavy','low','throw','utility');
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
      const actors=[],scenes=[],sceneByStage=new Map(),durations=kinds.map(k=>ritual.durations[k]);
      const poses=['idle','walk','guard','crouch','attack','hit','ko'];
      // Fit all outfits of one fighter together. Sampling the actual renderer
      // includes weapons, asymmetric rests and masked padding, at world scale.
      async function fitGroup(outfits,size=1){
        const surface=document.createElement('canvas');
        const width=960*size,height=576*size;
        surface.width=width;surface.height=height;
        const c=surface.getContext('2d',{willReadFrequently:true});
        const x=width/2,floor=500*size;
        let reach=0,rise=0;
        sprites.retainFighters(outfits);
        for(const actor of outfits){
          if(!await sprites.whenReady(actor.uid,actor))throw Error('Zoom '+actor.costume);
          const entry=sprites.getPlayableEntry(actor.uid,actor);
          const frames=entry.oppositeActions?.idle?[...poses,'leftIdle']:poses;
          for(const key of frames){
            c.clearRect(0,0,width,height);
            const left=key==='leftIdle',pose={[left?'idle':key]:true,inMatch:true};
            if(!sprites.draw(c,actor,x,floor,left?-1:1,1,pose))throw Error('Zoom '+key);
            const data=c.getImageData(0,0,width,height).data;
            for(let i=3;i<data.length;i+=4)if(data[i]>=64){
              const index=i>>2;
              reach=Math.max(reach,Math.abs(index%width+.5-x));
              rise=Math.max(rise,floor-Math.floor(index/width));
            }
            // A Gekko can stand 508 px tall. Measure every outfit again on
            // a larger surface if this pose touches the original boundary.
            if(size===1&&(reach>=x-1||rise>=floor))return fitGroup(outfits,2);
          }
        }
        if(!rise||!reach||reach>=x-1||rise>=floor)throw Error('Mesure '+outfits[0].uid);
        // Keep a small margin around the 640 × 384 export, anchored at (320,345).
        return Math.floor(100*Math.min(1.45,311/reach,335/rise))/100;
      }
      const fitOutfits=['ENVOL','RELAIS','BINOME','ESCALE','ESSAIM'].includes(series);
      for(const [name,episode,place,stage,,costumes,family] of groups){
        const selected=costumes.map(([,,,n],i)=>rows[n??cursor+i]);
        const uid=selected[0].uid;
        // Freeze the zoom across all seven poses and every costume. Big Mouth's
        // attack reaches 535 px from its pivot. Frostbite's claws need 345 px.
        const fighter=__CQC055Versus.fighters.find(f=>f.uid===uid);
        if(!fighter)throw Error('Combattant '+uid);
        const actorFor=row=>({...fighter,costume:row.id});
        const outfits=selected.map(actorFor);
        // A single fighter may span several thematic rows. Fit all of them
        // together so a costume change never changes the scale on screen.
        const existing=actors.find(a=>a.uid===uid);
        const zoom=existing?existing.zoom:
          family?await fitGroup(rows.filter(row=>row.uid===uid).map(actorFor)):
          fitOutfits?await fitGroup(outfits):series!=='ESSOR'?1.27:
          uid==='pass19__big_mouth_survive' ? .58 : uid==='pass19__frostbite_survive' ? .89 : 1.2;
        if(!sceneByStage.has(stage)){
          canvas.width=1280;canvas.height=384;
          await stages.preload(stage);
          ctx.save();
          ctx.translate(0,345-stages.coordinates.ground);
          if(!stages.drawBackground(ctx,stage,{camera:0,time:3,zoom:1,motion:true,preview:false}))throw Error(stage);
          ctx.restore();
          sceneByStage.set(stage,scenes.length);
          scenes.push(canvas.toDataURL('image/webp',.81));
        }
        const scene=sceneByStage.get(stage),looks=[];
        canvas.width=640;
        for(const [index,[label]] of costumes.entries()){
          const row=selected[index];
          cursor++;
          if(row.uid!==uid)throw Error('Profil '+uid+' dans '+name);
          const actor=outfits[index];
          if(!fitOutfits&&!family)sprites.retainFighters([actor]);
          if(!await sprites.whenReady(actor.uid,actor))throw Error(row.id);
          const entry=sprites.getPlayableEntry(actor.uid,actor);
          const pictures={};
          function capture(key,pose,face=1){
            ctx.clearRect(0,0,640,384);
            if(!sprites.draw(ctx,actor,320,345,face,zoom,{...pose,inMatch:true}))throw Error(row.id+' '+key);
            const pixels=ctx.getImageData(0,0,640,384).data;
            let count=0;
            for(let i=3;i<pixels.length;i+=4){
              if(pixels[i]<64)continue;
              const p=i>>2;
              if(p<640||p>=640*383||p%640===0||p%640===639)throw Error('Cadrage '+uid+' '+row.id+' '+key);
              count++;
            }
            if(count<900)throw Error('Silhouette '+uid+' '+row.id+' '+key);
            pictures[key]=canvas.toDataURL('image/webp',.87);
          }
          for(const key of poses)capture(key,{[key]:true});
          if(entry.oppositeActions?.idle)capture('leftIdle',{idle:true},-1);
          const tracks=kinds.map(kind=>ritual.beats(actor,kind).map(({start,end})=>{
            const pose=ritual.pose(actor,1,kind,start);
            const action=sprites.selectFrame(entry,pose).action;
            if(!pictures[action])throw Error('Pose '+action);
            return {start,end,action};
          }));
          // Use the fighter's actual command durations and the same frame resolver as Versus.
          // The two tracks may end on different ticks. Do not stretch the faster command.
          const commands=techniques.map(moveSlot=>{
            const def=actor.combat.moves[moveSlot];
            let start=0;
            const parts=['startup','active','recovery'].map(attackPhase=>{
              // The first simulated tick is 1. Startup already includes that first contact tick.
              const end=start+def[attackPhase]-(attackPhase==='startup'?1:0);
              if(!Number.isInteger(end)||end<=start)throw Error('Durée '+row.uid+' '+moveSlot);
              const pose={moveSlot,moveKind:def.kind,moveTag:def.tag,attackPhase,phaseProgress:0,
                attack:attackPhase==='active',animationActive:true,
                guard:def.kind==='parry',walk:def.kind==='mobility',crouch:!!def.lowProfile};
              const {action,technique}=sprites.selectFrame(entry,pose);
              // A dedicated drawing shares its parent action and only replaces it on active ticks.
              const dedicated=attackPhase==='active'&&!!entry.techniqueFrames?.[moveSlot];
              if((dedicated?moveSlot:undefined)!==technique)throw Error('Technique '+row.uid+' '+moveSlot+' '+attackPhase);
              if(technique)capture(technique,pose);
              if(!pictures[action])throw Error('Dessin manquant '+moveSlot);
              const part={start,end,action,attackPhase,technique};
              start=end;
              return part;
            });
            if(new Set(parts.map(part=>part.action)).size!==3)throw Error('Phases '+row.uid+' '+moveSlot);
            tracks.push(parts);
            return def.name;
          });
          looks.push({label,family,pictures,tracks,commands,place,scene});
        }
        if(existing)existing.looks.push(...looks);
        else actors.push({uid,name,episode,looks,zoom});
      }
      if(cursor!==expected)throw Error('Tenues manquantes');
      for(const a of actors){
        a.displayName=a.name;
        if(actors.some(b=>a!==b&&a.name===b.name)){
          const short={'Portable Ops':'MPO','Metal Gear 2':'MG2','Solid 4':'MGS4'};
          a.displayName+=' · '+(a.name==='CAMPBELL'?short[a.episode]:a.episode);
        }
      }
      return {durations,actors,scenes,initial,techniques};
    },{groups,series,initial,expected,expanded});
    if(errors.length)throw Error(errors.join(' '));
    const value=JSON.stringify(data).replaceAll('<','\\u003c');
    const html=template.replace('{{series}}',series==='ECLAT'?'ÉCLAT':series).replace('/* CQC_WORKSHOP */null',()=>value);
    if(!html.includes(value))throw Error('Modèle incomplet');
    await writeFile(target,html);
    console.log(data.actors.length,data.actors.length===1?'profil':'profils',Buffer.byteLength(html),'octets');
  }finally{
    await browser?.close();
    server.close();
  }
}
