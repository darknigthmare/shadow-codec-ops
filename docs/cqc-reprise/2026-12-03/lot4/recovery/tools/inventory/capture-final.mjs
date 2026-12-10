import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:9331',folder='/tmp/cqc-lot4-20261203/inventory';
const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map();ws.onmessage=({data})=>{const x=JSON.parse(data);if(x.id){const p=pending.get(x.id);if(p){clearTimeout(p.timer);pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result)}}};
const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),45000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
const pause=ms=>new Promise(r=>setTimeout(r,ms));const until=async expression=>{for(let i=0;i<200;i++){if(await ev(expression))return;await pause(150)}throw Error('Timed out '+expression)};
const save=async(name,value)=>writeFile(folder+'/'+name,JSON.stringify(value,null,2)+'\n');
async function snapshot(scope){
 const rows=await ev(`__CQC053Versus.fighters.map(f=>({uid:f.uid,name:f.name,ep:f.ep,options:CQC_COSTUMES_PASS17.optionsFor(f.uid),available:CQC_NATIVE_WARDROBE.availableFor(f.uid).map(row=>({id:row.id,label:row.label,family:row.family})),baseDisplayHeight:CQC_COMBAT_SPRITES.getEntry(f.uid,{costume:'original'})?.displayHeight}))`);
 const unique=new Map();
 for(const row of rows){for(const option of row.options.filter(option=>option.id!=='original'))unique.set(row.uid+':'+option.id,{uid:row.uid,id:option.id,label:option.label,source:'loaded-option'});for(const option of row.available){const key=row.uid+':'+option.id;unique.set(key,{...option,uid:row.uid,source:unique.has(key)?'loaded-and-lazy':'lazy-descriptor'});}}
 const variants=[...unique.values()];
 const registry=await ev(`({requested:CQC_LOT4_STATIC_COSTUMES_20261203.requested,accepted:CQC_LOT4_STATIC_COSTUMES_20261203.accepted,keys:CQC_LOT4_STATIC_COSTUMES_20261203.keys,pending:CQC_LOT4_STATIC_COSTUMES_20261203.pending})`);
 return{schema:'cqc.lot4-final-source-roster-snapshot/1',scope,qualification:'Actual source-browser metadata and admitted registry. No full decoding or visual/UHD certification is inferred.',fighters:rows.length,costumePairs:variants.length,countsBySource:Object.fromEntries(['loaded-option','loaded-and-lazy','lazy-descriptor'].map(source=>[source,variants.filter(row=>row.source===source).length])),rows,variants,lot4Registry:registry};
}
try{
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});
 await call('Page.navigate',{url:'http://127.0.0.1:8339/cqc/modules/unified-versus-v055.html'});await until("typeof window.__CQC053Versus?.select==='function'&&!!window.CQC_LOT4_STATIC_COSTUMES_20261203");
 const normal=await snapshot('standard');await save('final-default-runtime.json',normal);
 await save('final-request-data.json',await ev('CQC_PASS19_COSTUME_REQUEST_DATA'));
 await save('final-costume-catalog.json',await ev('CQC_COMBAT_COSTUME_CATALOG'));
 await save('final-world-data.json',await ev('({machineParts:CQC_MACHINE_PARTS_CATALOG,pass18Machines:CQC_PASS18_MACHINE_DATA,stageLayers:CQC_STAGE_LAYER_DATA})'));
 await save('final-native-bodies.json',await ev(`__CQC053Versus.fighters.map(f=>{const e=CQC_COMBAT_SPRITES.getEntry(f.uid,{costume:'original'});return{uid:f.uid,renderStyle:e?.renderStyle??null,pixelArt:e?.pixelArt??null,coverage:e?.coverage??null,displayHeight:e?.displayHeight??null,firstIdleFrame:e?.actions?.idle?.frames?.[0]??null}})`));
 await save('final-system-evidence.json',await ev('({finishers:__CQC053Versus.finishers,machineStatus:CQC_PASS18_MACHINES.status(),stageRegistry:{counts:CQC_STAGE_REGISTRY.counts(),titles:CQC_STAGE_REGISTRY.titles}})'));
 await call('Page.navigate',{url:'http://127.0.0.1:8339/cqc/modules/unified-versus-v055.html?original=parallaxe'});await until("typeof window.__CQC053Versus?.select==='function'&&!!window.CQC_LOT4_STATIC_COSTUMES_20261203");const optin=await snapshot('including-optional-parallaxe');await save('final-optin-runtime.json',optin);
 await call('Page.navigate',{url:'http://127.0.0.1:8339/cqc/modules/chronicles-v056.html'});await until('!!window.CQC55_DATA?.stories&&window.CQC55_DATA.counts.fighters===380&&Object.keys(window.CQC55_DATA.stories).length===380');await pause(100);const chronicles=await ev('CQC55_DATA');await save('final-chronicles-data.json',chronicles);
 console.log(JSON.stringify({defaultProfiles:normal.fighters,optInProfiles:optin.fighters,defaultCostumePairs:normal.costumePairs,optInCostumePairs:optin.costumePairs,registry:normal.lot4Registry,stories:Object.keys(chronicles.stories).length}));
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id)}
