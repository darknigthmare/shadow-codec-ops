import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const endpoint='http://127.0.0.1:9331',cases=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function openPage(url,width,height) {
 const created=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();const ws=new WebSocket(created.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const pending=new Map(),errors=[],failed=[],responses=[];
 ws.onmessage=({data})=>{const x=JSON.parse(data);if(x.id){const p=pending.get(x.id);if(p){clearTimeout(p.timer);pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result)}}if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails);if(x.method==='Network.loadingFailed')failed.push(x.params);if(x.method==='Network.responseReceived')responses.push({url:x.params.response.url,status:x.params.response.status})};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),45000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
 const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async expression=>{const expires=Date.now()+45000;while(Date.now()<expires){if(await ev(expression))return;await pause(150)}throw Error('Timed out '+expression);};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});await call('Page.navigate',{url});await call('Page.bringToFront');
 return{call,ev,until,errors,failed,responses,close:async()=>{ws.close();await fetch(endpoint+'/json/close/'+created.id)}};
}
for(const [path,width,height] of [['/?module=cqc',1440,1000],['/cqc/',1440,1000],['/cqc/',390,844]]) {
 const page=await openPage('http://127.0.0.1:8340'+path,width,height);
 try {
  await page.ev(`window.cqcDoc=()=>${path.startsWith('/?')?"Array.from(document.querySelectorAll('iframe')).find(frame=>frame.contentWindow.location.pathname.startsWith('/cqc/'))?.contentDocument":"document"}`);
  await page.until("typeof window.cqcDoc()?.querySelector('[data-mode=versus]')?.onclick==='function'");
  await page.ev("cqcDoc().querySelector('[data-mode=versus]').click()");
  await page.until("typeof cqcDoc().getElementById('launchFront').onclick==='function'");
  await page.ev("cqcDoc().querySelector('#launchFront').click()");
  await page.until("cqcDoc().getElementById('moduleFrame')?.contentWindow?.CQC_LOT4_STATIC_COSTUMES_20261203?.accepted===128");
  await page.ev("window.duelDoc=()=>cqcDoc().getElementById('moduleFrame').contentDocument;window.duelWindow=()=>cqcDoc().getElementById('moduleFrame').contentWindow");
  await page.until("typeof duelWindow().__CQC053Versus?.select==='function'");
  await page.ev("duelWindow().__CQC053Versus.select('core__snake','core__meryl_mgs4')");
  await page.until("duelDoc().getElementById('costume-p1-pass17')?.options.length>=2");
  const names=await page.ev("Array.from(duelDoc().getElementById('costume-p1-pass17').options,option=>({id:option.value,name:option.textContent}))");
  await page.ev("const originalSelect=duelDoc().getElementById('costume-p1-pass17');originalSelect.value='original';originalSelect.dispatchEvent(new Event('change',{bubbles:true}))");
  await page.ev("duelWindow().CQC_COMBAT_SPRITES.whenReady('core__snake',{costume:'original'})");
  await pause(250);
  const before=await page.ev("duelDoc().getElementById('p1Portrait').toDataURL()");
  const controlID = width < 600 ? 'mobile-costume-p1-pass17' : 'costume-p1-pass17';
  const controlBounds = await page.ev(`(()=>{const s=duelDoc().getElementById(${JSON.stringify(controlID)});const b=s.getBoundingClientRect();return{width:b.width,height:b.height};})()`);
  assert.ok(controlBounds.width > 0 && controlBounds.height > 0);
  await page.ev(`const select=duelDoc().getElementById(${JSON.stringify(controlID)});select.value='mgs3-camo-snow';select.dispatchEvent(new Event('change',{bubbles:true}))`);
  await page.ev("duelWindow().CQC_COMBAT_SPRITES.whenReady('core__snake',{costume:'mgs3-camo-snow'})");
  await page.until("duelWindow().CQC_COSTUMES_PASS17.chosen(0,'core__snake')==='mgs3-camo-snow'&&duelWindow().CQC_COMBAT_SPRITES.status('core__snake',{costume:'mgs3-camo-snow'}).ready");
  await pause(250);
  assert.notEqual(await page.ev("duelDoc().getElementById('p1Portrait').toDataURL()"),before);
  const dimensions=await page.ev("({topOverflow:document.documentElement.scrollWidth>innerWidth,cqcOverflow:cqcDoc().documentElement.scrollWidth>cqcDoc().defaultView.innerWidth,duelOverflow:duelDoc().documentElement.scrollWidth>duelWindow().innerWidth,duelWidth:duelWindow().innerWidth})");
  assert.equal(dimensions.topOverflow,false);assert.equal(dimensions.cqcOverflow,false);assert.equal(dimensions.duelOverflow,false);
  const shot=await page.call('Page.captureScreenshot',{format:'png'});const screenshot='/tmp/cqc-lot4-20261203/integration/built-'+(path.startsWith('/?')?'shadow':'cqc')+'-'+width+'.png';await writeFile(screenshot,Buffer.from(shot.data,'base64'));
  assert.deepEqual(page.errors,[]);assert.deepEqual(page.failed.filter(item=>!item.canceled),[]);assert.deepEqual(page.responses.filter(item=>item.status>=400&&!item.url.endsWith('/favicon.ico')),[]);
  cases.push({path,width,height,route:await page.ev('duelDoc().location.href'),options:names,actualCostume:'mgs3-camo-snow',visibleControl:controlID,controlBounds,portraitChanged:true,dimensions,screenshot,errors:page.errors,failed:page.failed});
  console.log(JSON.stringify({path,width,status:'PASS'}));
 } catch(error) {cases.push({path,width,height,status:'FAIL',error:String(error),errors:page.errors,failed:page.failed});throw error;} finally {await page.close();await writeFile('/tmp/cqc-lot4-20261203/integration/built-entries.json',JSON.stringify({cases},null,2));}
}
