import {writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const repo=process.env.CQC_REPO_ROOT||process.cwd();
const cdp=process.env.CQC_CDP_ORIGIN||'http://127.0.0.1:9334';
export const work='/tmp/p74-child';
export const publish=repo+'/docs/cqc-reprise/2026-12-10/world/p74-runtime';
export const origin=process.env.CQC_ORIGIN||'http://127.0.0.1:8339';
export const pause=ms=>new Promise(r=>setTimeout(r,ms));
await mkdir(publish,{recursive:true});
export async function open(path,width=1440,height=1000){
 const created=await(await fetch(cdp+'/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(created.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 let id=0;const pending=new Map(),errors=[],network=[],responses=[];
 ws.onmessage=({data})=>{const x=JSON.parse(data);if(x.id){const p=pending.get(x.id);if(p){clearTimeout(p.timer);pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result)}}if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails);if(x.method==='Network.loadingFailed')network.push(x.params);if(x.method==='Network.responseReceived')responses.push({url:x.params.response.url,status:x.params.response.status})};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),45000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
 const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async(expression,timeout=60000)=>{const stop=Date.now()+timeout;while(Date.now()<stop){if(await ev(expression))return;await pause(150)}throw Error('Timed out '+expression);};
 const screenshot=async name=>{const r=await call('Page.captureScreenshot',{format:'png'});const b=Buffer.from(r.data,'base64'),file=publish+'/'+name+'.png';await writeFile(file,b);return{file:file.slice(repo.length+1),sha256:createHash('sha256').update(b).digest('hex')};};
 const assertClean=()=>{assert.deepEqual(errors,[],'Runtime exceptions');assert.deepEqual(network.filter(x=>!x.canceled),[],'Uncanceled network failures');assert.deepEqual(responses.filter(x=>x.status>=400&&!x.url.endsWith('/favicon.ico')),[],'HTTP errors');};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});await call('Page.navigate',{url:origin+path});await call('Page.bringToFront');
 return{call,ev,until,screenshot,assertClean,errors,network,responses,close:async()=>{ws.close();await fetch(cdp+'/json/close/'+created.id)}};
}
export async function save(name,value){await writeFile(publish+'/'+name+'.json',JSON.stringify(value,null,2)+'\n');}
