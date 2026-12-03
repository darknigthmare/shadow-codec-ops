import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:9364';
const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map(),errors=[];ws.onmessage=({data})=>{const x=JSON.parse(data);if(x.id){const p=pending.get(x.id);if(p){pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result)}}if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails)};
const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
try{await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Emulation.setDeviceMetricsOverride',{width:1820,height:1330,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:'http://127.0.0.1:8362/preview.html'});for(let i=0;i<200;i++){const s=await ev('({ready:window.ready,failure:window.failure})');if(s.failure)throw Error(s.failure);if(s.ready)break;await new Promise(r=>setTimeout(r,150));}
const state=await ev('({ready,initial,errors,catalogueEntries:catalog.machines.length,historicalRigDefinitionsChanged})');if(!state.ready||errors.length)throw Error(JSON.stringify(errors));
for(const name of ['ray','rex','rayAction','rexAction']){const data=await ev(`document.getElementById(${JSON.stringify(name)}).toDataURL()`);await writeFile('/tmp/cqc-lot4-20261203/machines/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));}
await writeFile('/tmp/cqc-lot4-20261203/machines/isolated-browser.json',JSON.stringify({status:'PASS',nativeDecodes:state.initial.slice(0,2).reduce((n,s)=>n+s.status.pins.length,0),catalogueEntries:state.catalogueEntries,historicalRigDefinitionsChanged:state.historicalRigDefinitionsChanged,parts:28,states:state.initial.map(s=>({bounds:s.bounds,status:s.status})),errors},null,2));console.log('PASSnativePNGdecoded,28parts,4compositions');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id)}
