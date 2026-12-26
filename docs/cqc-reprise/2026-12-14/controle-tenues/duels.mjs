// Inspect the actual Versus canvas at each phase boundary. Keep the expected
// poses separate from actionMap and versusBeats so a changed mapping fails.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

export async function auditDuels({catalog,rhythm,timings,expected,circuit,columns=6,mirror=false,leftFacing=[],originalRigs={},range}){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
      args:['--disable-gpu','--disk-cache-size=1000000']});
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    const query=catalog==='CQC_PHARE_ACTIONS'?'?original=parallaxe':'';
    await page.goto(base+'modules/unified-versus-v055.html'+query,{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
    const rooms=circuit?await circuit(page,base):null;
    const report=await page.evaluate(async({catalog,rhythm,timings,rooms,columns,mirror,leftFacing,originalRigs,range})=>{
      const game=window.__CQC055Versus,engine=game.engine,rows=window[catalog];
      const actions={a:'attack',g:'guard',c:'crouch',w:'walk'};
      const screen=document.getElementById('game').getContext('2d'),draw=screen.drawImage.bind(screen);
      const marks=[];
      screen.drawImage=(img,...args)=>{
        if(args.length===8&&img.src?.includes('/assets/wardrobe-archive/releve-actions-'))
          marks.push({file:new URL(img.src).pathname.slice(1),rect:args.slice(0,4).join(),face:Math.sign(screen.getTransform().a)});
        return draw(img,...args);
      };
      const stats={matches:0,commands:0,checks:0,active:0};
      // Pair the same column across rows, including sets with an odd row count.
      if(rows.length%columns)throw Error('Ligne incomplète');
      const offset=columns*Math.floor(rows.length/(2*columns));
      const [start,stop]=range??[0,rows.length];
      if(start<0||stop>rows.length||start>=stop)throw Error('Plage de duels');
      for(let i=start;i<stop;i++){
        const pair=[rows[i],rows[(i+offset)%rows.length]];
        if(mirror){
          if(pair[0].uid!==pair[1].uid||pair[0].id===pair[1].id||pair[0].sheet.file===pair[1].sheet.file)
            throw Error('Duel miroir '+i);
        }else if(pair[0].uid===pair[1].uid)throw Error('Pair '+i);
        if(catalog==='CQC_RESSAC_ACTIONS'&&pair[0].id!==pair[1].id)throw Error('Family '+i);
        for(const [side,{uid,id}] of pair.entries()){
          if(!CQC_COSTUMES_PASS17.select(side,uid,id))throw Error('Selection '+uid+' '+id);
        }
        const room=rooms?.[pair[1].uid+'/'+pair[1].id]??rooms?.[pair[1].uid];
        if(!await game.start(pair[0].uid,pair[1].uid,room?.stage??0,'local'))throw Error('Start '+i);
        const state=game.getState();
        if(rooms&&(!room||state.stage.id!==room.stageId))throw Error('Arena '+pair[1].uid);
        stats.matches++;
        for(const [side,{uid,id,sheet}] of pair.entries())for(const slot of engine.SLOTS){
          const key=[uid,id,side,slot].join('/');
          engine.reset(state);
          state.phase='fight';
          state.phaseT=0;
          const p=side?state.b:state.a;
          if(p.f.costume!==id||p.f.uid!==uid)throw Error(key+' costume');
          const resource=p.f.combat.resource;
          p.r=['heat','cost'].includes(resource.kind)?0:resource.max;
          p.meter=100;
          if(!engine.start(state,p,slot))throw Error(key+' '+p.feedback);
          stats.commands++;
          const {startup,active,recovery}=p.attack.def,end=startup+active,done=end+recovery;
          if(timings&&timings[uid]?.[slot]?.join()!==[startup,active,recovery].join())
            throw Error(key+' durée '+[startup,active,recovery].join('/'));
          const times=new Set([1,startup-1,startup,end-1,end,done-1,done]);
          for(let t=1;t<=done;t++){
            engine.step(state);
            if(!times.has(t))continue;
            marks.length=0;
            game.draw();
            const phase=t<startup?0:t<end?1:2;
            const cell=sheet.cells[actions[rhythm[uid][slot][phase]]];
            // The opponent can still be reacting as the attacker returns to idle.
            const ours=marks.filter(m=>m.file!==pair[1-side].sheet.file);
            if(ours.length!==Number(t<done)||t<done&&(
              ours[0].file!==sheet.file||ours[0].rect!==[cell.x,cell.y,cell.w,cell.h].join()||
              ours[0].face!==(side?-1:1)*(leftFacing.includes(id)?-1:1))){
              throw Error(key+' tick '+t+' '+JSON.stringify({marks,phase,tick:p.attack?.t}));
            }
            stats.checks++;
            if(phase===1)stats.active++;
          }
        }
        // At the end of each group check both versions of the original
        // after switching away from one of the new archive sheets.
        if((i+1)%columns===0)await restoreOriginals(state);
      }
      async function restoreOriginals({a,b}){
        const wardrobe=CQC_NATIVE_WARDROBE_UI.createSource(),sprites=CQC_COMBAT_SPRITES;
        for(const [side,{f:fighter}] of [a,b].entries()){
          const uid=fighter.uid;
          if(['CQC_HORDE_ACTIONS','CQC_INSIGNE_ACTIONS','CQC_ARMATURE_ACTIONS','CQC_SOIREE_ACTIONS','CQC_FURRY_ACTIONS','CQC_RETRO_ACTIONS','CQC_DITE_ACTIONS'].includes(catalog)){
            // Restore the original and switch back to the same equipped look
            // via the menu so stale sheets cannot leak between the two costumes.
            const look=rows.find(row=>row.uid===uid&&row.id===fighter.costume);
            // Exercise the alternate look on both sides when this batch
            // supplies two sheets, including Blade Wolf's two Dité outfits.
            const other=['CQC_SOIREE_ACTIONS','CQC_DITE_ACTIONS'].includes(catalog)&&
              rows.find(row=>row.uid===uid&&row.id!==look.id);
            for(const choice of other?[null,other,look]:[null,look]){
              const id=choice?.id||'original';
              const pick=id==='original'?{committed:CQC_COSTUMES_PASS17.select(side,uid,id)}:
                await wardrobe.select(side,uid,id,{getFighter:()=>fighter});
              if(!pick.committed)throw Error(uid+' '+id+' '+pick.reason);
              const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,side);
              if((actor.costume||'original')!==id)throw Error('Retour '+uid+' '+id);
              if(id==='original'&&CQC_PASS18_MACHINES.hasComposite(actor))continue;
              if(!await sprites.whenReady(uid,actor))throw Error('Chargement '+uid+' '+id);
              const entry=sprites.getPlayableEntry(uid,actor);
              // The hospital soldier already has a separate original sheet in Sommet.
              const original=uid==='archive__xof_hospital_1984'?'assets/wardrobe-archive/releve-actions-030.png':undefined;
              if(!entry||entry.uid!==uid||entry.archiveActionFrame?.file!==(choice?.sheet.file??original))
                throw Error('Planche '+uid+' '+id);
            }
            continue;
          }
          const tripod=uid==='pass19__dwarf_gekko_humanoid_mgr';
          const looks=rows.filter(row=>row.uid===uid);
          const look=looks.find(r=>['oc-tuxedo-archive','tuxedo'].includes(r.id))||
            looks.find(r=>['oc-retro-archive','retro'].includes(r.id));
          const {id}=look;
          const armor=looks.find(r=>['oc-metalgear-archive','metalgear'].includes(r.id));
          const metalLabel={
            pass40__raiden_r00:'Sentinelle du corps standard',
            oc__parallaxe:'Châssis blindé',core__skull_armor:'Unité blindée — Skulls Armure',
            core__crying_wolf:'Unité blindée Wolf',core__laughing_octopus:'Unité blindée Octopus',
            core__raven:'Châssis d’artillerie — Corbeau'
          }[uid]||'Metal Gear';
          const suitLabel={
            core__skull_armor:'Tenue de gala — Skulls Armure',
            core__crying_wolf:'Gala · Wolf',core__laughing_octopus:'Gala · Octopus'
          }[uid]||(id.includes('retro')?'Rétro':'Tenue de soirée');
          const options=wardrobe.availableFor(uid);
          const label=id=>CQC_COSTUMES_PASS17.displayLabel(options.find(o=>o.id===id));
          if(label(armor.id)!==metalLabel||label(id)!==suitLabel)throw Error('Libellé de tenue '+uid);
          const opposite=()=>CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,1-side).costume||'original';
          const retained=mirror&&opposite();
          const cycle=tripod?['original',id,'trenchcoat','original']:['original',id,'original'];
          for(const costume of cycle){
            if(costume==='original'||costume==='trenchcoat'){
              if(!CQC_COSTUMES_PASS17.select(side,uid,costume))throw Error('Retour '+uid);
            }else{
              const pick=await wardrobe.select(side,uid,costume,{getFighter:()=>fighter});
              if(!pick.committed)throw Error(uid+' '+costume+' '+pick.reason);
            }
            const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,side);
            if(mirror&&opposite()!==retained)throw Error('Tenue adverse modifiée '+side+' '+costume);
            if((actor.costume||'original')!==costume)throw Error('Retour '+uid+' '+costume);
            const machines=CQC_PASS18_MACHINES;
            const rig=tripod?[uid+'_right',uid]:originalRigs[uid];
            if(rig&&costume==='original'){
              const face=side?-1:1,ctx=document.createElement('canvas').getContext('2d');
              if(!machines.hasComposite(actor)||!await machines.whenReadyComposite(actor,{face})||
                  machines.physical(actor,face)!==rig[side]||
                  !machines.drawPlayable(ctx,actor,150,145,face,.6,{action:'idle'}))
                throw Error('Modèle articulé '+uid+' '+side);
              continue;
            }
            if(machines.hasComposite(actor))throw Error('Modèle inattendu '+uid+' '+costume);
            if(!await sprites.whenReady(uid,actor))throw Error('Chargement '+uid+' '+costume);
            const entry=sprites.getPlayableEntry(uid,actor);
            const page=costume===id?look.sheet.file:undefined;
            if(entry?.coverage!=='action-frames'||entry.archiveActionFrame?.file!==page)
              throw Error(uid+' '+costume);
            if(costume==='original'&&(entry.mirror||entry.actions.idle.frames[0].file===entry.oppositeActions.idle.frames[0].file))
              throw Error('Orientation d’origine '+uid);
          }
        }
      }
      return stats;
    },{catalog,rhythm,timings,rooms,columns,mirror,leftFacing,originalRigs,range});
    assert.deepEqual(errors,[]);
    assert.deepEqual(report,expected);
    console.log({browser:browser.version(),...report});
  }finally{
    await browser?.close();
    server.close();
  }
}
