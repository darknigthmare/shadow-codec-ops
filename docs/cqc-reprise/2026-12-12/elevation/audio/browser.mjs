/* Cold starts through the actual portal. No scripted game state, audio context
 * replacement or synthetic RAF. One clean browser context per scenario. */
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const root=path.resolve(import.meta.dirname,'../../../../../',process.env.CQC_TEST_DIST==='1'?'dist':'public');
const origin='http://127.0.0.1:8387';
const portal='/cqc/originals/veilbreak/';
const policy='document-user-activation-required';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
  args:['--autoplay-policy='+policy,'--disk-cache-size=1000000']});
const report={browser:browser.version(),policy,hashes:{},sessions:[]};

function observe(mode){
  if(mode==='saveData')Object.defineProperty(navigator.connection,'saveData',{value:true});
  if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
  const qa=window.audioTest={messages:[],starts:[]};
  addEventListener('message',e=>{
    if(e.source===parent&&e.origin===location.origin&&e.data?.type==='vb-start')
      qa.messages.push({intent:e.data.launchSound,activated:navigator.userActivation.hasBeenActive});
  });
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const value=start.apply(this,args);
    const s=window.VeilbreakBattle?.snapshot();
    if(s&&this.buffer)qa.starts.push({frame:s.frame,phase:s.phase,state:this.context.state,
      nonzero:this.buffer.getChannelData(0).some(x=>Math.abs(x)>.001)});
    return value;
  };
}

async function run(mode){
  const touch=mode==='touch';
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1120,height:666},hasTouch:touch});
  const errors=[],external=[];
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep)){external.push(url.origin);return r.abort();}
    await r.fulfill({path:file}).catch(()=>r.abort());
  });
  await page.addInitScript(observe,mode);
  try{
    await page.goto(origin+(mode==='extras'?'/cqc/':portal));
    let menu=page;
    if(mode==='extras'){
      await page.click('[data-mode=extras]');
      await page.click('[data-extra=veilbreak]');
      menu=await page.locator('#moduleFrame').elementHandle().then(el=>el.contentFrame());
    }
    await menu.evaluate(mode=>{
      if(mode==='muted')localStorage.setItem('cqc.veilbreak.sfx.v1','off');
      if(['masterZero','sfxZero'].includes(mode))localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{
        masterVolume:mode==='masterZero'?0:80,sfxVolume:mode==='sfxZero'?0:80
      }}));
    },mode);
    const prefs=()=>menu.evaluate(()=>['cqc.veilbreak.sfx.v1','cqc-v044-profile'].map(k=>localStorage.getItem(k)));
    const before=await prefs();
    if(mode==='story'){
      await menu.click('#campaignMode');
      await menu.locator('#storyDialog[open]').waitFor();
      for(let n=0;n<12&&await menu.locator('#storyDialog[open]').count();n++)await menu.click('#storyNext');
    }else if(mode==='bossRush'){
      await menu.click('#bossMode');
    }else{
      await menu.click('#versusMode');
      await menu.selectOption('#controlSelect','local');
      const start=menu.locator('#launchFree');
      if(mode==='synthetic')await start.evaluate(el=>el.click());
      else if(touch)await start.tap();
      else if(mode==='keyboard')await start.press('Enter');
      else await start.click();
    }
    await menu.locator('#battleOverlay:not([hidden])').waitFor();
    await menu.locator('#battleLoading').waitFor({state:'hidden'});
    const frame=await menu.locator('#battleFrame').elementHandle().then(el=>el.contentFrame());
    await frame.waitForFunction(()=>window.VeilbreakBattle?.snapshot().phase==='fight');
    const capture=()=>frame.evaluate(()=>{
      const s=VeilbreakBattle.snapshot(),a=s.audio;
      return {enabled:a.enabled,context:a.context,intros:a.cadence.intro,...window.audioTest};
    });
    const first=await capture();
    const item={mode,first};
    if(['synthetic','saveData'].includes(mode)){
      // The first valid input after ENGAGEZ must never play the lost intro.
      await frame.locator('#pauseButton').press('ShiftRight');
      await frame.waitForFunction(()=>{const s=VeilbreakBattle.snapshot();return s.audio.context==='running'&&s.frame>125;});
      item.afterGesture=await capture();
    }
    item.preferencesUnchanged=JSON.stringify(before)===JSON.stringify(await prefs());
    item.errors=errors;item.external=external;
    report.sessions.push(item);
    console.log(mode,first.messages,first.context,first.intros,first.starts.map(s=>s.phase+'@'+s.frame));
  }finally{await page.close();}
}
try{
  for(const name of ['veilbreak.js','battle-audio.js','battle.js']){
    const source=await fs.readFile(root+portal+name,'utf8');
    // The battle renderer is independent. Bind this test only to the
    // authenticated launch handler of that file, and both complete modules.
    let content=source;
    if(name==='battle.js'){
      content=source.slice(source.indexOf("addEventListener('message',e=>"),source.indexOf('const dataReady='));
      assert.ok(content.includes('launchSound')&&content.includes('sound.unlock()'));
    }
    report.hashes[name]=createHash('sha256').update(content).digest('hex');
  }
  for(const mode of ['click','keyboard','touch','story','bossRush','extras','muted','masterZero','sfxZero','synthetic','saveData'])await run(mode);
  if(process.argv.includes('--write'))await fs.writeFile(new URL('browser.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
}finally{await browser.close();}
