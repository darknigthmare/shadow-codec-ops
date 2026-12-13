// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/menu/check.mjs [--capture]
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import vm from 'node:vm';
import { chromium,server } from '../../2026-12-12/scale/archive/local-browser.mjs';

const root=resolve(import.meta.dirname,'../../../../public/cqc');
const source=await readFile(join(root,'index.html'),'utf8');
const routes=vm.runInNewContext('('+source.match(/const modules=(\{.*?\});/s)[1]+')');
const choices=vm.runInNewContext('('+source.match(/const variants=(\{.*?\});const Profile=/s)[1]+')');
const legacy=[...source.matchAll(/class="extra" data-extra="([^"]+)"/g)].map(x=>x[1]);
const special=new Set(['settings','classic','fullscreen']);
const links=Object.values(choices).slice(1).flat().concat(legacy).filter(key=>!special.has(key));
const targets=new Set(links.map(key=>routes[key]));
assert.equal(links.length-targets.size,1,'only the atlas cross-link should repeat');
assert(links.every(key=>Object.hasOwn(routes,key)));
for(const target of targets)assert((await stat(join(root,target.split('?')[0]))).isFile(),target);
console.log(targets.size,'destinations distinctes présentes sur disque.');

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({
  executablePath:process.env.CQC_CHROMIUM||'/usr/bin/chromium',
  args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']
});
try{
  const page=await browser.newPage({reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const dashboard=key=>page.locator('.item[data-mode="'+key+'"]');
  const action=key=>page.locator('.hero [data-extra="'+key+'"]');
  const pick=key=>dashboard(key).click();
  const close=()=>page.locator('#returnCommand').click();
  const loaded=key=>page.waitForFunction(expected=>{
    const frame=document.querySelector('#moduleFrame');
    return frame.contentDocument?.URL===expected&&document.querySelector('#loading').classList.contains('hidden');
  },base+routes[key]);
  await page.goto(base+'index.html');
  assert.equal(await dashboard('continue').locator('span').textContent(),'COMMENCER');
  for(const [width,height,mode] of [[1440,900,'story'],[1280,720,'boss'],[1024,600,'training'],[390,844,'extras'],[320,568,'options']]){
    await page.setViewportSize({width,height});
    await pick(mode);
    await page.waitForSelector('#heroArt[data-mode="'+mode+'"] img.visible');
    const defects=await page.evaluate(()=>{
      const command=document.querySelector('#command');
      const elements=[command,...command.querySelectorAll('.item,.hero,.hero h1,.choice,#launchFront')];
      return elements.filter(x=>x.scrollWidth>x.clientWidth+1||
        (x===command&&innerWidth>=1024&&x.scrollHeight>x.clientHeight+1)||
        (x.matches('button')&&x.clientHeight<38)).map(x=>[x.className,x.id,x.scrollWidth,x.clientWidth,x.scrollHeight,x.clientHeight]);
    });
    assert.deepEqual(defects,[],mode);
    if(process.argv.includes('--capture')&&['story','boss','extras'].includes(mode)){
      await page.screenshot({path:join(import.meta.dirname,mode+'-'+width+'.jpg'),quality:86});
    }
  }
  await action('settings').click();
  await page.locator('button[data-setting=highContrast]').click();
  assert.equal(await page.locator('button[data-setting=highContrast]').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');
  assert(await page.locator('#options').isHidden());
  await page.setViewportSize({width:1280,height:720});
  await page.locator('[data-extra=fullscreen]').click();
  await page.waitForFunction(()=>!!document.fullscreenElement);
  await page.locator('[data-extra=fullscreen]').click();
  await page.waitForFunction(()=>!document.fullscreenElement);

  // Isolate menu routing. The game documents are replaced only for these navigation checks.
  const embedded=/\/(modules|originals)\/.*\.html/;
  await page.route(embedded,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Destination</title>'}));
  await pick('story');
  await dashboard('boss').hover();
  assert.equal(await dashboard('story').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.extra),'relay48');
  await page.keyboard.press('Enter');
  await loaded('relay48');
  await close();
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.extra),'relay48');
  await page.reload();
  assert.equal(await dashboard('continue').locator('span').textContent(),'CONTINUER');
  assert.equal(await page.locator('#launchFront').getAttribute('data-extra'),'relay48');

  const log=await page.evaluate(async({choices,legacy})=>{
    const click=selector=>document.querySelector(selector).click();
    const checked=[];
    function check(route,scope){
      const target=document.querySelector(scope+' [data-extra="'+route+'"]');
      if(!target?.getClientRects().length||target.disabled)throw Error(route+' hidden');
      const hint=target.id==='launchFront'?document.querySelector('#heroText'):target.querySelector('small');
      if(!hint?.textContent?.trim())throw Error(route+' description');
      target.click();
      checked.push([route,document.querySelector('#moduleFrame').getAttribute('src')]);
      click('#returnCommand');
    }
    for(const [mode,routes] of Object.entries(choices).slice(1)){
      click('.item[data-mode="'+mode+'"]');
      for(const route of routes){
        if(route==='classic'){
          for(const name of legacy){
            click('.hero [data-extra=classic]');
            check(name,'#extras');
          }
        }else if(!['settings','fullscreen'].includes(route))check(route,'.hero');
      }
    }
    return checked;
  },{choices,legacy});
  assert.equal(log.length,links.length);
  for(const [key,path] of log)assert.equal(path,base+routes[key]);
  console.log(log.length,'raccourcis, textes et URL vérifiés dans le menu.');

  // Standard Gamepad input simulation, with the real requestAnimationFrame event loop.
  await page.evaluate(()=>{
    window.buttons=Array.from({length:16},()=>({pressed:false}));
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{buttons:window.buttons,axes:[0,0],mapping:'standard'}]});
  });
  const press=i=>page.evaluate(async index=>{
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    window.buttons[index].pressed=true;
    await tick();await tick();
    window.buttons[index].pressed=false;
    await tick();await tick();
  },i);
  await press(12);
  assert.equal(await dashboard('extras').getAttribute('aria-pressed'),'true');
  await press(14);
  await press(0);
  assert(await page.locator('#extras').isVisible());
  await press(1);
  assert(await page.locator('#extras').isHidden());

  // Verify navigation into the actual historical story screen, which lacks native ?shot support.
  await page.unroute(embedded);
  await action('classic').click();
  await page.locator('#extras [data-extra=story]').click();
  await loaded('story');
  await page.frameLocator('#moduleFrame').locator('#chronicles:not(.off)').waitFor();
  await close();
  await pick('options');
  await action('controls48').click();
  await loaded('controls48');
  await page.frameLocator('#moduleFrame').locator('#controls').waitFor();
  await close();
  await pick('extras');
  await action('veilbreak').click();
  await loaded('veilbreak');
  await close();
  assert.deepEqual(errors,[]);
  console.log('Navigation, options, plein écran, clavier, manette simulée et trois modules réels validés.');
}finally{
  await browser.close();
  server.close();
}
