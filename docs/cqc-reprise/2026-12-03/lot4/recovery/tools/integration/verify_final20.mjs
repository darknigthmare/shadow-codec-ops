import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const allExpected=JSON.parse(await readFile('/tmp/cqc-lot4-20261203/integration/normalized-additions.json','utf8'));
const offset=108;const verified=new Set(JSON.parse(await readFile('/tmp/cqc-lot4-20261203/integration/qa-input-108.json','utf8')).map(row=>row.uid+':'+row.option.id));const expected=allExpected.filter(row=>!verified.has(row.uid+':'+row.option.id));
const endpoint='http://127.0.0.1:9331', origin=process.argv[2]||'http://127.0.0.1:8339';
const created=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(created.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
let id=0;const pending=new Map(),errors=[],failed=[],responses=[];
ws.onmessage=({data})=>{const message=JSON.parse(data);if(message.id){const request=pending.get(message.id);if(request){pending.delete(message.id);clearTimeout(request.timer);message.error?request.reject(Error(message.error.message)):request.resolve(message.result);}}if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails);if(message.method==='Network.loadingFailed')failed.push(message.params);if(message.method==='Network.responseReceived')responses.push({url:message.params.response.url,status:message.params.response.status});};
const call=(method,params={})=>new Promise((resolve,reject)=>{const number=++id;const timer=setTimeout(()=>reject(Error(method+' timeout')),45000);pending.set(number,{resolve,reject,timer});ws.send(JSON.stringify({id:number,method,params}));});
const evaluate=async expression=>{const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value;};
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async expression=>{for(let trial=0;trial<150;trial++){if(await evaluate(expression))return;await pause(150);}throw Error('Timed out '+expression);};
const screenshot=async name=>{const result=await call('Page.captureScreenshot',{format:'png'});await writeFile('/tmp/cqc-lot4-20261203/integration/'+name+'.png',Buffer.from(result.data,'base64'));};
const matches=[];
const result={offset,origin,costumes:[],combats:[],errors,failed,httpErrors:[]};
try {
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:origin+'/cqc/modules/unified-versus-v055.html'});await call('Page.bringToFront');
 await until(`typeof window.__CQC053Versus?.select==='function'&&window.CQC_LOT4_STATIC_COSTUMES_20261203?.accepted===${allExpected.length}`);
 assert.equal(await evaluate('CQC_LOT4_STATIC_COSTUMES_20261203.accepted'),allExpected.length);
 for(const uid of new Set(expected.map(row=>row.uid))){
  await evaluate(`__CQC053Versus.select(${JSON.stringify(uid)},${JSON.stringify(uid)})`);
  await evaluate(`for(const slot of [1,2]){const select=document.getElementById('costume-p'+slot+'-pass17');select.value='original';select.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await evaluate(`CQC_COMBAT_SPRITES.whenReady(${JSON.stringify(uid)},{costume:'original'})`);
  await pause(120);await screenshot('original-'+uid);
 }
 for(const {uid,option} of expected){
  const key=uid+':'+option.id;
  await evaluate(`__CQC053Versus.select(${JSON.stringify(uid)},${JSON.stringify(uid)})`);
  await evaluate(`for(const slot of [1,2]){const select=document.getElementById('costume-p'+slot+'-pass17');if(![...select.options].some(option=>option.value===${JSON.stringify(option.id)}))throw Error('Missing costume option');select.value=${JSON.stringify(option.id)};select.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await evaluate(`CQC_COMBAT_SPRITES.whenReady(${JSON.stringify(uid)},{costume:${JSON.stringify(option.id)}})`);
  await pause(120);
  const state=await evaluate(`({selected:[0,1].map(slot=>CQC_PASS19_COSTUMES.fighterFor({uid:${JSON.stringify(uid)}},slot).costume),art:CQC_COMBAT_SPRITES.status(${JSON.stringify(uid)},{costume:${JSON.stringify(option.id)}})})`);
  assert.deepEqual(state.selected,[option.id,option.id]);assert.equal(state.art.ready,true);assert.equal(state.art.coverage,'static-pose');
  await screenshot('select-'+uid+'--'+option.id);result.costumes.push({uid,id:option.id,state});
 }
 for(const match of matches){
  await evaluate(`__CQC053Versus.select(${JSON.stringify(match.a)},${JSON.stringify(match.b)});for(const [slot,costume]of [[1,${JSON.stringify(match.costumeA)}],[2,${JSON.stringify(match.costumeB)}]]){const select=document.getElementById('costume-p'+slot+'-pass17');select.value=costume;select.dispatchEvent(new Event('change',{bubbles:true}));}`);
  const name=await evaluate(`__CQC053Versus.stages.find(stage=>stage.id===${JSON.stringify(match.stage)})?.name`);assert(name,match.stage);
  await evaluate(`__CQC053Versus.start(${JSON.stringify(match.a)},${JSON.stringify(match.b)},${JSON.stringify(name)},'local')`);
  await until('__CQC053Versus.getState()?.frame>150');
  const state=await evaluate('(()=>{const s=__CQC053Versus.getState();return{frame:s.frame,phase:s.phase,a:s.a.f.uid,costumeA:s.a.f.costume,b:s.b.f.uid,costumeB:s.b.f.costume,stage:s.stage.id}})()');
  assert.equal(state.costumeA,match.costumeA);assert.equal(state.costumeB,match.costumeB);assert.equal(state.stage,match.stage);
  await screenshot('combat-'+match.stage);result.combats.push(state);
  await evaluate("__CQC053Versus.abort({type:'cqc-abort-match'})");
 }
 result.httpErrors=responses.filter(row=>row.status>=400&&!row.url.endsWith('/favicon.ico'));
 assert.deepEqual(errors,[]);assert.deepEqual(result.httpErrors,[]);assert.deepEqual(failed.filter(row=>!row.canceled),[]);
 result.status='PASS';
} finally {await writeFile('/tmp/cqc-lot4-20261203/integration/browser-'+offset+'.json',JSON.stringify(result,null,2)+'\n');ws.close();await fetch(endpoint+'/json/close/'+created.id);}
console.log(JSON.stringify({status:result.status,costumes:result.costumes.length,combats:result.combats.length,errors:result.errors.length,failed:result.failed.length,httpErrors:result.httpErrors.length}));
