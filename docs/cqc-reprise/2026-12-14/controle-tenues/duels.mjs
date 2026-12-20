// Inspect the actual Versus canvas at each phase boundary. Keep the expected
// poses separate from actionMap and versusBeats so a changed mapping fails.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

export async function auditDuels({catalog,rhythm,expected,circuit}){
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
    await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
    const rooms=circuit?await circuit(page,base):null;
    const report=await page.evaluate(async({catalog,rhythm,rooms})=>{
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
      for(let i=0;i<rows.length;i++){
        // Match corresponding columns, then switch sides. Balise uses
        // both Dité identifiers and replaces one dinner suit with a retro look.
        const pair=[rows[i],rows[(i+rows.length/2)%rows.length]];
        if(pair[0].uid===pair[1].uid)throw Error('Pair '+i);
        if(catalog==='CQC_RESSAC_ACTIONS'&&pair[0].id!==pair[1].id)throw Error('Family '+i);
        for(const [side,{uid,id}] of pair.entries()){
          if(!CQC_COSTUMES_PASS17.select(side,uid,id))throw Error('Selection '+uid+' '+id);
        }
        const room=rooms?.[pair[1].uid];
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
              ours[0].face!==(side?-1:1))){
              throw Error(key+' tick '+t+' '+JSON.stringify({marks,phase,tick:p.attack?.t}));
            }
            stats.checks++;
            if(phase===1)stats.active++;
          }
        }
        // At the end of each group check both versions of the original
        // after switching away from one of the new archive sheets.
        if(i%6===5)await restoreOriginals(state);
      }
      async function restoreOriginals({a,b}){
        const wardrobe=CQC_NATIVE_WARDROBE_UI.createSource(),sprites=CQC_COMBAT_SPRITES;
        for(const [side,{f:fighter}] of [a,b].entries()){
          const uid=fighter.uid;
          const id=catalog==='CQC_RESSAC_ACTIONS'||uid==='core__firetrooper'?'oc-retro-archive':'oc-tuxedo-archive';
          const look=rows.find(row=>row.uid===uid&&row.id===id);
          const options=wardrobe.availableFor(uid);
          const label=id=>CQC_COSTUMES_PASS17.displayLabel(options.find(o=>o.id===id));
          if(label('oc-metalgear-archive')!=='Metal Gear'||label(id)!==(id==='oc-retro-archive'?'Rétro':'Tenue de soirée'))
            throw Error('Libellé de tenue '+uid);
          for(const costume of ['original',id,'original']){
            if(costume==='original'){
              if(!CQC_COSTUMES_PASS17.select(side,uid,costume))throw Error('Retour '+uid);
            }else{
              const pick=await wardrobe.select(side,uid,costume,{getFighter:()=>fighter});
              if(!pick.committed)throw Error(uid+' '+costume+' '+pick.reason);
            }
            const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,side);
            if(!await sprites.whenReady(uid,actor))throw Error('Chargement '+uid+' '+costume);
            const entry=sprites.getPlayableEntry(uid,actor);
            const page=costume===id?look.sheet.file:undefined;
            if((actor.costume||'original')!==costume||entry?.coverage!=='action-frames'||
                entry.archiveActionFrame?.file!==page)throw Error(uid+' '+costume);
            if(costume==='original'&&(entry.mirror||entry.actions.idle.frames[0].file===entry.oppositeActions.idle.frames[0].file))
              throw Error('Orientation d’origine '+uid);
          }
        }
      }
      return stats;
    },{catalog,rhythm,rooms});
    assert.deepEqual(errors,[]);
    assert.deepEqual(report,expected);
    console.log({browser:browser.version(),...report});
  }finally{
    await browser?.close();
    server.close();
  }
}
