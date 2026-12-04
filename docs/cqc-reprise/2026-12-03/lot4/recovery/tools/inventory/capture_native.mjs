import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:9331';
const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
let id=0;const pending=new Map();
ws.onmessage=({data})=>{const message=JSON.parse(data);if(message.id){const request=pending.get(message.id);if(request){pending.delete(message.id);clearTimeout(request.timer);message.error?request.reject(Error(message.error.message)):request.resolve(message.result);}}};
const call=(method,params={})=>new Promise((resolve,reject)=>{const number=++id;const timer=setTimeout(()=>reject(Error(method+' timeout')),30000);pending.set(number,{resolve,reject,timer});ws.send(JSON.stringify({id:number,method,params}));});
const evaluate=async expression=>{const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value;};
try {
 await call('Runtime.enable');await call('Page.enable');await call('Page.navigate',{url:'http://127.0.0.1:8339/cqc/modules/unified-versus-v055.html?original=parallaxe'});
 for(let trial=0;trial<100;trial++){if(await evaluate('!!window.__CQC053Versus&&!!window.CQC_NATIVE_WARDROBE&&!!window.CQC_PASS19_COSTUMES'))break;await new Promise(resolve=>setTimeout(resolve,150));}
 await new Promise(resolve=>setTimeout(resolve,3000));
 const world=await evaluate(`({keys:Object.keys(window).filter(key=>key.startsWith('CQC_')&&/MACHINE|STAGE|BOSS|RIG/.test(key)),machineParts:window.CQC_MACHINE_PARTS_CATALOG||null,pass18Machines:window.CQC_PASS18_MACHINE_DATA||null,stageLayers:window.CQC_STAGE_LAYER_DATA||null})`);
 await writeFile('/tmp/cqc-lot4-20261203/inventory/runtime-world-data.json',JSON.stringify(world,null,2)+'\n');
 const catalog=await evaluate('CQC_COMBAT_COSTUME_CATALOG');
 await writeFile('/tmp/cqc-lot4-20261203/inventory/optin-runtime-costume-catalog.json',JSON.stringify(catalog,null,2)+'\n');
 const requestData=await evaluate('CQC_PASS19_COSTUME_REQUEST_DATA');
 await writeFile('/tmp/cqc-lot4-20261203/inventory/optin-runtime-requests.json',JSON.stringify(requestData,null,2)+'\n');
 const rows=await evaluate(`__CQC053Versus.fighters.map(f=>({uid:f.uid,name:f.name,ep:f.ep,options:CQC_COSTUMES_PASS17.optionsFor(f.uid),available:CQC_NATIVE_WARDROBE.availableFor(f.uid).map(row=>({id:row.id,label:row.label,family:row.family})),baseDisplayHeight:CQC_COMBAT_SPRITES.getEntry(f.uid)?.displayHeight}))`);
 const nativeBodies=await evaluate(`__CQC053Versus.fighters.map(f=>{const e=CQC_COMBAT_SPRITES.getEntry(f.uid);return{uid:f.uid,renderStyle:e?.renderStyle??null,pixelArt:e?.pixelArt??null,coverage:e?.coverage??null,displayHeight:e?.displayHeight??null,baseFrameHeight:e?.baseFrameHeight??null,sourceFrameHeights:e?.sourceFrameHeights??null,basePresentation:e?.basePresentation??null,review:e?.review??null,firstIdleFrame:e?.actions?.idle?.frames?.[0]??null,sourceKind:e?.sourceKind??null}})`);
 await writeFile('/tmp/cqc-lot4-20261203/inventory/runtime-native-bodies.json',JSON.stringify(nativeBodies,null,2)+'\n');
 const unique=new Map();
 for(const row of rows){for(const option of row.options.filter(option=>option.id!=='original'))unique.set(row.uid+':'+option.id,{uid:row.uid,id:option.id,label:option.label,source:'loaded-option'});for(const option of row.available){const key=row.uid+':'+option.id;unique.set(key,{...option,uid:row.uid,source:unique.has(key)?'loaded-and-lazy':'lazy-descriptor'});}}
 const variants=[...unique.values()];
 const result={scope:'Read-only live roster and costume descriptors, after LOT3, before LOT4 registration on December 3. Descriptor presence does not certify image loading or fidelity.',fighters:rows.length,costumePairs:variants.length,countsBySource:Object.fromEntries(['loaded-option','loaded-and-lazy','lazy-descriptor'].map(source=>[source,variants.filter(row=>row.source===source).length])),rows,variants};
 await writeFile('/tmp/cqc-lot4-20261203/inventory/baseline-optin-parallaxe.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({fighters:result.fighters,costumePairs:result.costumePairs,countsBySource:result.countsBySource}));
} finally {ws.close();await fetch(endpoint+'/json/close/'+target.id);}
