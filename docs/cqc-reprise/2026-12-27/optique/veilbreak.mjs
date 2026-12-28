import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const {fighters,stages}=JSON.parse(await readFile(new URL('../../../../public/cqc/data/veilbreak-content.json',import.meta.url)));
const gpu=!process.argv.includes('--canvas'),all=process.argv.includes('--all');
const backend=gpu?'webgl2':'canvas2d';
const args=gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl','--disable-gpu'];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
const wet=new Set(['customs_causeway','ferry_terminal','marshalling_yard','relay_bridge','evac_runway']);
const captures=process.env.CQC_CAPTURE;
try{
  const page=await browser.newPage({viewport:gpu?{width:1280,height:800}:{width:844,height:390},hasTouch:!gpu});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  await page.goto(base+'index.html');
  await page.locator('#optiqueVeilbreak').click();
  await page.locator('[data-optique-preset=next]').click();
  await page.locator('#optiqueDialog [type=submit]').click();
  // Launch via the public same-origin protocol. Reuse the battle document
  // so a terrain switch also exercises cached surfaces and the GPU context.
  await page.evaluate(()=>{
    document.getElementById('battleOverlay').hidden=false;
    const frame=document.getElementById('battleFrame');
    addEventListener('message',e=>{
      if(e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='vb-painted')return;
      document.getElementById('battleLoading').hidden=true;
      frame.contentDocument.getElementById('pauseButton').click();
    });
    frame.src='battle.html?embedded=1';
  });
  const battle=await (await page.locator('#battleFrame').elementHandle()).contentFrame();
  await battle.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.ready);
  const climates={};
  let runs=0,rigs=0,reflective=0,redraws=0;
  for(const kind of ['boss','enemy']){
    for(const i of all?stages.keys():[0,14]){
      const stage=stages[i],id=stage[kind+'_id'];
      const config={fighterId:fighters[i%fighters.length].id,opponentId:id,stageId:stage.id,mode:'training'};
      await page.evaluate(config=>{
        document.getElementById('battleFrame').contentWindow.postMessage({type:'vb-start',config,token:config.opponentId},location.origin);
      },config);
      await battle.waitForFunction(id=>{
        const state=VeilbreakBattle.snapshot();
        return state.paused&&!state.loading&&state.config?.opponentId===id;
      },id);
      if(!runs){
        await battle.locator('#optiqueBattle').click();
        await battle.locator('[data-optique-preset=classic]').click();
        await page.keyboard.press('Escape');
        await battle.locator('#optiqueDialog').waitFor({state:'hidden'});
        assert.ok(await battle.evaluate(()=>VeilbreakBattle.snapshot().paused&&CQC_OPTIQUE_OPTIONS.profile()==='next'));
      }
      const result=await battle.evaluate(record=>{
        const arena=document.getElementById('arena'),hud=document.getElementById('fighterHUD');
        const options=CQC_OPTIQUE_OPTIONS;
        const copy=document.createElement('canvas');
        copy.width=1280;copy.height=720;
        const reader=copy.getContext('2d',{willReadFrequently:true});
        const pixels=()=>{
          reader.drawImage(arena,0,0);
          return new Uint32Array(reader.getImageData(0,0,1280,720).data.buffer);
        };
        const before=()=>JSON.stringify([VeilbreakBattle.snapshot(),hud.innerHTML]);
        const original=before(),state=VeilbreakBattle.snapshot();
        if(!state.paused||options.profile()!=='next')throw Error('Settings not inherited');
        const out={id:state.actors[1].id,rig:state.actors[1].rig,errors:state.errors,zoom:state.camera.zoom};
        // Two consecutive Classic draws may differ on the same tick in
        // SwiftShader. Record that difference separately, then compare the
        // second Classic sample on each side of the profile change.
        function sampleClassic(){
          options.preset('classic');
          const first=pixels();
          window.dispatchEvent(new Event('cqc-optique-change'));
          const settled=pixels();
          const delta=first.reduce((n,x,i)=>n+(x!==settled[i]),0);
          if(delta)out.redraw=Math.max(delta,out.redraw||0);
          return settled;
        }
        const classic=sampleClassic();
        if(record)out.classic=arena.toDataURL('image/webp',.9);
        options.preset('next');
        const next=pixels();
        if(record)out.next=arena.toDataURL('image/webp',.9);
        out.diff=classic.reduce((n,value,i)=>n+(value!==next[i]),0);
        out.optics=CQC_OPTIQUE.status();
        const reverted=sampleClassic();
        out.restored=classic.every((v,i)=>v===reverted[i]);
        options.preset('next');
        out.stable=before()===original;
        out.identity=arena.getContext('2d').getTransform().isIdentity;
        return out;
      },Boolean(captures)&&kind==='boss'&&[0,14].includes(i));
      if(result.classic)for(const mode of ['classic','next']){
        await writeFile(join(captures,'vb-'+backend+'-'+i+'-'+mode+'.webp'),Buffer.from(result[mode].split(',')[1],'base64'));
        delete result[mode];
      }
      console.log(stage.id,id,result.diff,result.zoom,result.redraw||0);
      climates[stage.id]=result.optics.weather;
      assert.ok(result.optics.cache.bytes<=result.optics.cache.maxBytes);
      assert.equal(result.id,id);
      assert.deepEqual(result.errors,[]);
      assert.equal(result.optics.backend,backend);
      assert.equal(result.optics.wet,wet.has(stage.id.slice(9)),stage.id);
      assert.ok(result.stable&&result.identity&&result.restored&&result.diff>1000,JSON.stringify(result));
      assert.deepEqual(errors,[]);
      redraws+=Number(!!result.redraw);runs++;rigs+=Number(result.rig);reflective+=Number(result.optics.wet);
    }
  }
  await battle.locator('#resumeButton').click();
  await battle.waitForFunction(()=>!VeilbreakBattle.snapshot().paused);
  assert.deepEqual(errors,[]);
  if(all){
    assert.equal(runs,2*stages.length);
    assert.equal(rigs,19);
    assert.equal(reflective,2*wet.size);
  }
  console.log('Weather',JSON.stringify(climates));
  console.log('OK',backend,{runs,rigs,reflective,redraws});
}finally{
  await browser.close();
  server.close();
}
