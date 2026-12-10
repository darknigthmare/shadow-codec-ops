import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:9331',folder='/tmp/cqc-lot4-20261203/inventory';
const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map();ws.onmessage=({data})=>{const x=JSON.parse(data);if(x.id){const p=pending.get(x.id);if(p){clearTimeout(p.timer);pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result)}}};
const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),45000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
const pause=ms=>new Promise(r=>setTimeout(r,ms));const until=async expression=>{for(let i=0;i<200;i++){if(await ev(expression))return;await pause(150)}throw Error('Timed out '+expression)};
try{
 await call('Page.enable');await call('Runtime.enable');
 await call('Page.navigate',{url:'http://127.0.0.1:8339/cqc/modules/unified-versus-v055.html'});await until("typeof window.__CQC053Versus?.select==='function'");
 const versus=await ev(`({finishers:__CQC053Versus.finishers,machineStatus:CQC_PASS18_MACHINES.status(),stageRegistry:{counts:CQC_STAGE_REGISTRY.counts(),titles:CQC_STAGE_REGISTRY.titles},fighterSummaries:__CQC053Versus.fighters.map(f=>({uid:f.uid,name:f.name,ep:f.ep,moves:f.combat?.moves,pass19Reference:f.pass19Reference,combatEvidence:f.combat?.evidence}))})`);
 await writeFile(folder+'/runtime-system-evidence.json',JSON.stringify(versus,null,2)+'\n');
 await call('Page.navigate',{url:'http://127.0.0.1:8339/cqc/modules/chronicles-v056.html'});await until("!!window.CQC55_DATA?.stories");await pause(1000);
 const chronicles=await ev('CQC55_DATA');await writeFile(folder+'/runtime-chronicles-data.json',JSON.stringify(chronicles,null,2)+'\n');
 console.log(JSON.stringify({finishers:typeof versus.finishers,chroniclesKeys:Object.keys(chronicles),fighters:chronicles.fighters?.length,stories:Object.keys(chronicles.stories||{}).length}));
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id)}
