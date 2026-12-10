import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const endpoint='http://127.0.0.1:9342',origin='http://127.0.0.1:9343';
const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map(),exceptions=[],failed=[];
ws.onmessage=({data})=>{const x=JSON.parse(data);if(x.id){const p=pending.get(x.id);if(p){clearTimeout(p.timer);pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result)}}if(x.method==='Runtime.exceptionThrown')exceptions.push(x.params);if(x.method==='Network.loadingFailed')failed.push(x.params)};
const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),30000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
try{
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:origin+'/'});
 for(let n=0;n<60;n++){if(await ev('document.readyState==="complete"'))break;await new Promise(r=>setTimeout(r,150))}
 await ev(`(async()=>{document.body.innerHTML='<canvas id="planes" width="1280" height="720"></canvas>';document.body.style='margin:0;overflow:hidden';window.CQC_STAGE_LAYER_DATA={stages:[]};for(const file of ['cqc-stage-layers.js','cqc-lot4-blast-furnace-20261203.js','cqc-lot4-cargo-elevator-20261203.js','cqc-lot4-wolf-cave-20261203.js','cqc-lot4-jeep-escape-20261203.js'])await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='${origin}/cqc/src/'+file;s.onload=resolve;s.onerror=reject;document.head.append(s)});})()`);
 const records=[];
 for(const stage of ['mgs1_blast_furnace','mgs1_cargo_elevator','mgs1_wolf_cave','mgs1_jeep_escape']){
  assert.equal(await ev(`CQC_STAGE_LAYERS.preload('${stage}')`),true);
  for(const camera of [0,-220,220]) for(const zoom of [.9,1,1.15]){
   const result=await ev(`(()=>{const c=document.getElementById('planes').getContext('2d');const opts={camera:${camera},time:3,zoom:${zoom}};const bg=CQC_STAGE_LAYERS.drawBackground(c,'${stage}',opts);c.fillStyle='#ffae44';c.fillRect(400,408,40,160);c.fillRect(840,408,40,160);const fg=CQC_STAGE_LAYERS.drawForeground(c,'${stage}',opts);return{bg,fg,status:CQC_STAGE_LAYERS.status('${stage}')}})()`);assert.equal(result.bg,true);assert.equal(result.fg,true);assert.equal(result.status.state,'ready');records.push({stage,camera,zoom,...result});
   const snap=await call('Page.captureScreenshot',{format:'png'});await writeFile(`/tmp/cqc-lot4-20261203/stages/${stage}-${camera}-z${zoom}.png`,Buffer.from(snap.data,'base64'));
  }
 }
 assert.deepEqual(exceptions,[]);assert.deepEqual(failed,[]);await writeFile('/tmp/cqc-lot4-20261203/stages/planes-browser.json',JSON.stringify({status:'PASS',qualification:'Real Chromium isolated native plane composition, source scripts; parent normal game routes still require their own checks.',records,exceptions,failed},null,2)+'\n');console.log('PASS',records.length,'native compositions');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id)}
