/** Lecture du vestiaire, vérifiée dans Chromium par les commandes visibles. */
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port+'/modules/costume-ages.html?';
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(48000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,route=>route.abort());
  await page.addInitScript(()=>{
    window.reads=[];
    const decode=HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode=function(...args){
      window.reads.push(this.src);
      return decode.apply(this,args);
    };
  });
  const duo=async (uid,id,other,key,ordre='')=>{
    const params=new URLSearchParams({uid:'core__'+uid,tenue:'oc-'+id,geste:key,duo:'oc-'+other,ordre});
    await page.goto(root+params,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.getElementById('pair-art')?.dataset.second);
  };
  const cycles=async (uid,id,other,key)=>{
    await duo(uid,id,other,key);
    const expected=key==='shoot'?['idle','guard',key,key+'0',key+'2',key+'5',key+'8','guard']:
      ['idle','windup',key,key+'0',key+'2',key+'5',key+'8','follow','guard'];
    const frames=await page.evaluate(async total=>{
      const $=n=>document.getElementById(n),g=$('pair-art'),seen=[];
      const m=new MutationObserver(()=>seen.push([g.dataset.pose+g.dataset.phase,window.reads.length]));
      m.observe(g,{attributes:true,attributeFilter:['data-phase']});
      const start=performance.now();
      $('pair-play').click();
      while(seen.length<total){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        if(performance.now()-start>42000||!$('pair-retry').hidden)throw Error('Lecture interrompue '+JSON.stringify(seen));
      }
      $('pair-play').click();
      m.disconnect();
      return seen;
    },expected.length*3);
    const n=expected.length;
    for(let i=0;i<3;i++)assert.deepEqual(frames.slice(i*n,(i+1)*n).map(v=>v[0]),expected);
    assert.ok(frames[n-1][1]<=14);
    assert.equal(frames[3*n-1][1],frames[n-1][1],'Une planche est redécodée à chaque tour');
    console.log(uid,n,'poses × 3,',frames[n-1][1],'décodages au premier passage');
  };
  await cycles('venus','child','elder','arcade0');
  await cycles('viper','young','elder','arcade2');
  await cycles('meryl_mgs1','child','elder','shoot');

  // Le lien dépend de la technique et de sa carte, y compris au retour en solo.
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await duo('clown','elder','child','shoot','dojo.acPlay.tranq');
  const ready=([selector,code,pose,phase])=>{
    const v=document.getElementById(selector)?.dataset;
    return v?.order===code&&v.pose===pose&&v.phase===phase;
  };
  await page.waitForFunction(ready,['pair-art','dojo.acPlay.tranq','idle','']);
  for(let i=0;i<4;i++)await page.click('#pair-next');
  await page.waitForFunction(ready,['pair-art','dojo.acPlay.tranq','shoot','2']);
  await page.selectOption('#pair-order','vs.super');
  await page.waitForFunction(ready,['pair-art','vs.super','shoot','2']);
  assert.equal(new URL(page.url()).searchParams.get('ordre'),'vs.super');
  await page.click('#leave-pair');
  await page.waitForFunction(ready,['art','vs.super','shoot','2']);
  await page.selectOption('#order','dojo.acPlay.tranq');
  await page.waitForFunction(ready,['art','dojo.acPlay.tranq','shoot','2']);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(ready,['art','dojo.acPlay.tranq','shoot','2']);
  assert.equal(await page.getAttribute('#play','aria-pressed'),'false');
  await page.selectOption('#motion','walk');
  assert.equal(await page.getAttribute('#play','aria-pressed'),'false');
  assert.equal(new URL(page.url()).searchParams.has('ordre'),false);

  // Un échec pendant la préparation conserve le dessin et la reprise.
  await page.setViewportSize({width:1366,height:768});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await duo('venus','child','elder','arcade0','inconnue');
  assert.notEqual(new URL(page.url()).searchParams.get('ordre'),'inconnue');
  await page.route('**/retour-*.webp',route=>route.abort(),{times:1});
  await page.click('#pair-play');
  await page.waitForSelector('#pair-retry:visible');
  assert.equal(await page.getAttribute('#pair-play','aria-pressed'),'false');
  assert.equal(await page.getAttribute('#pair-art','data-pose'),'idle');
  assert.equal(await page.evaluate(()=>{
    const c=document.getElementById('pair-art');
    return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((x,i)=>i%4===3&&x>128);
  }),true);
  await page.click('#pair-retry');
  await page.waitForFunction(()=>document.getElementById('pair-art').dataset.phase==='5');
  assert.equal(await page.getAttribute('#pair-play','aria-pressed'),'true');
  await page.click('#leave-pair');
  await page.waitForFunction(()=>!location.href.includes('duo='));
  assert.equal(await page.getAttribute('#play','aria-pressed'),'false');
  assert.deepEqual(errors,[]);
  console.log('Commandes, mobile, réduction des mouvements et reprise vérifiés');
}finally{
  await browser.close();server.closeAllConnections();server.close();
}
