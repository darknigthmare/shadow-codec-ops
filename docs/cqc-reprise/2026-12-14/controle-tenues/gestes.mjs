// Check both slots of live matches, then the exact drawings at each cue.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

export async function auditGestures({catalog,expected,crouchOnUtility,leftFacing=[],stages,opponentOffset=Math.floor(expected/2)}){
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
    const report=await page.evaluate(async({catalog,crouchOnUtility,leftFacing,stages,opponentOffset})=>{
      const game=__CQC055Versus,ritual=CQC_RITUELS_MATCH,rows=window[catalog];
      const kinds=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
      const report={matches:0,firstFrames:0,gestures:0,reduced:0,draws:0};
      const canvas=document.createElement('canvas');
      canvas.width=720;canvas.height=400;
      const context=canvas.getContext('2d'),screen=document.getElementById('game').getContext('2d');
      const marks=[];
      for(const ctx of [context,screen]){
        const draw=ctx.drawImage.bind(ctx);
        ctx.drawImage=(image,...args)=>{
          if(args.length===8&&image.src?.includes('/assets/')){
            marks.push({file:new URL(image.src).pathname.slice(1),rect:args.slice(0,4).join(),direction:Math.sign(ctx.getTransform().a)});
          }
          return draw(image,...args);
        };
      }
      const key={i:'idle',c:'crouch',g:'guard',w:'walk',a:'attack',u:'guard',h:'hit',k:'ko'};
      function expect(row,face,letter,kind){
        const action=letter==='u'&&crouchOnUtility.includes(row.uid)?'crouch':key[letter];
        const cell=row.sheet.cells[action];
        const left=letter==='i'&&face<0&&row.oppositeSource;
        const rect=left?row.oppositeSourceRect:letter==='i'?row.sourceRect:[cell.x,cell.y,cell.w,cell.h];
        const file=left|| (letter==='i'?row.source:row.sheet.file);
        const direction=left?1:face*(leftFacing.includes(row.id)?-1:1);
        const match=marks.filter(p=>p.file===file&&p.direction===direction&&p.rect===rect.join());
        if(match.length!==1)throw Error([row.uid,row.id,face,kind,letter,JSON.stringify(marks)].join(' '));
        return file+":"+rect.join();
      }
      for(let i=0;i<rows.length;i++){
        // Pair distinct outfits. Every outfit gets one match on each side.
        const pair=[rows[i],rows[(i+opponentOffset)%rows.length]];
        if(pair[0].uid===pair[1].uid&&pair[0].id===pair[1].id)throw Error('Doublon '+i);
        for(const [slot,{uid,id}] of pair.entries()){
          if(!CQC_COSTUMES_PASS17.select(slot,uid,id))throw Error('Selection '+uid+' '+id);
        }
        const stage=stages&&game.stages.find(s=>s.id===stages[i]);
        if(stages&&!stage)throw Error('Décor manquant '+i);
        let timeout;
        try{
          const started=await Promise.race([game.start(pair[0].uid,pair[1].uid,stage?.name??0,'local'),
            new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Loading '+i)),60000);})]);
          if(!started)throw Error('Start '+i);
        }finally{clearTimeout(timeout);}
        const state=game.getState(),players=[state.a,state.b];
        if(stage&&state.stage.id!==stage.id)throw Error('Décor '+i);
        if(state.phase!=='intro'||state.frame!==0)throw Error('Late start '+i);
        report.matches++;
        marks.length=0;
        game.draw();
        for(const [slot,p] of players.entries()){
          const row=pair[slot];
          if(p.f.uid!==row.uid||p.f.costume!==row.id||p.face!==(slot?-1:1))throw Error('Actor '+row.uid);
          expect(row,p.face,ritual.beats(p.f,'intro')[0].code,'first frame');
          report.firstFrames++;
        }
        for(const [slot,p] of players.entries())for(const kind of kinds){
          const track=ritual.beats(p.f,kind);
          for(const reduced of [false,true]){
            const visible=new Set();
            for(const beat of track){
              marks.length=0;
              context.clearRect(0,0,canvas.width,canvas.height);
              if(!ritual.drawActor(context,p,360,340,1,kind,beat.start,reduced))throw Error('Cue '+kind);
              visible.add(expect(pair[slot],p.face,(reduced?track.at(-1):beat).code,kind));
              report.draws++;
            }
            if(reduced?visible.size!==1:visible.size<2)throw Error('Silhouette fixe '+p.f.uid+' '+kind);
            if(reduced)report.reduced++;else report.gestures++;
          }
        }
      }
      return report;
    },{catalog,crouchOnUtility,leftFacing,stages,opponentOffset});
    assert.deepEqual(errors,[]);
    assert.equal(report.matches,expected);
    assert.equal(report.firstFrames,2*expected);
    assert.equal(report.gestures,20*expected);
    assert.equal(report.reduced,20*expected);
    console.log(JSON.stringify({browser:browser.version(),...report}));
  }finally{
    await browser?.close();
    server.close();
  }
}
