/* Depuis la racine du dépôt
   node docs/cqc-reprise/2026-12-14/dite/galerie.mjs /tmp/Dite.html [cache du registre]
   L’export ne dépend ensuite ni du jeu ni du réseau. */
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm} from 'node:fs/promises';
import {join, resolve, dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const run=promisify(execFile), home=import.meta.dirname;
const repo=resolve(process.env.CQC_REPO||process.cwd());
const archive=join(repo,'docs/cqc-reprise/2026-12-12/field/archive');
const root=join(repo,'public/cqc');
const require=createRequire(join(repo,'package.json')), sharp=require('sharp');
const digest=b=>createHash('sha256').update(b).digest('hex');
const read=async f=>JSON.parse(await readFile(f,'utf8'));
const dest=resolve(process.argv[2]||'Dite.html');

const cache=process.argv[3]&&resolve(process.argv[3]);
const meta=(await run('python3',['-B',join(home,'registre-dite.py'),join(repo,'docs/cqc-reprise/2026-12-14/registre/CQC-Animations-20261214.xlsx')],{maxBuffer:8*1024*1024})).stdout;
const excel=JSON.parse(meta);
const pinned=new Map((await read(join(archive,'sources.json'))).filter(([mode])=>mode==='versus')
 .map(([,,,path,sha,size])=>['https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+path,{sha,size}]));
const installed=new Map((await read(join(root,'runtime-manifest.json'))).files.map(i=>[i.path,i.sha256]));
const files=new Map(),fetches=new Map();
const scratch=await mkdtemp(join(dirname(dest),'.dite-'));
async function ensure(url){
 const pin=pinned.get(url);
 assert(pin&&/^[a-f0-9]{64}$/.test(pin.sha)&&pin.size>0&&pin.size<16000000,'Source non référencée');
 const {sha,size}=pin;
 if(fetches.has(sha))return fetches.get(sha);
 const res=(async()=>{
   let b,src;
   if(cache){src=join(cache,sha);b=await readFile(src)}
   if(!b){
     src=join(scratch,sha);
     b=(await run('curl',['--silent','--fail','--compressed','--max-time','60','--max-filesize',String(size),url],
       {encoding:'buffer',maxBuffer:16000000})).stdout;
     assert.equal(b.length,size);
     assert.equal(digest(b),sha);
     await writeFile(src,b);
   }
   assert.equal(b.length,size);assert.equal(digest(b),sha);
   files.set(sha,src);
   return src;
 })();
 fetches.set(sha,res);return res;
}

// L’activation des tenues à la demande reste confiée au moteur et à ses contrôles.
async function capture(){
 const {chromium,server}=await import(pathToFileURL(join(archive,'../../scale/archive/local-browser.mjs')).href);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const base='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try {
   browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
     args:['--disable-gpu','--disk-cache-size=1000000']});
   const page=await browser.newPage();page.setDefaultTimeout(180000);
   const failures=[];
   await page.route('https://**/*',async r=>{
     const url=r.request().url();
     if(!pinned.has(url))return r.abort();
     try{
       const path=await ensure(url);
       return r.fulfill({path,headers:{'Access-Control-Allow-Origin':'*'},contentType:url.endsWith('.png')?'image/png':'application/json'});
     }catch(e){failures.push(e.message);console.error(e.message);return r.abort()}
   });
   await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
   const result=await page.evaluate(async ({counts,rows})=>{
     const ui=CQC_NATIVE_WARDROBE_UI.createSource(), S=CQC_COMBAT_SPRITES, library=CQC_NATIVE_WARDROBE;
     const actors=new Map(__CQC055Versus.fighters.map(f=>[f.uid,f]));
     const variants=new Map();
     for(const uid of actors.keys()){
       const items=new Map([...CQC_COSTUMES_PASS17.optionsFor(uid),...ui.availableFor(uid)].map(o=>[o.id,o]));
       const ids=new Map();
       for(const [id,o] of items){
         if(id==='original')continue;
         const descriptor=CQC_ZOMBIE_ARCHIVE.optionFor(uid,id) ||
           CQC_NATIVE_WARDROBE_INDEX.entries.find(item=>item.uid===uid&&item.id===id) ||
           globalThis.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options?.find(item=>item.id===id)||o;
         if(['survive','cyborg'].includes(descriptor.family))ids.set(id,descriptor.family);
       }
       for(const family of ['survive','cyborg']){
         const total=counts[uid]?.[family]||0,n=[...ids.values()].filter(tag=>tag===family).length;
         if(n!==total)throw Error('Écart par profil '+uid+' '+family+' '+n+'/'+total);
       }
       if(ids.size)variants.set(uid,ids);
     }
     const key=(uid,id)=>JSON.stringify([uid,id]);
     const latest=new Map(CQC_DITE_ACTIONS.map(item=>[key(item.uid,item.id),item]));
     if(latest.size!==370)throw Error('Catalogue Dité et châssis incomplet');
     const list=[];
     for(const row of rows){
       const {uid,id}=row,f=actors.get(uid);
       const family=variants.get(uid)?.get(id);
       if(!family)continue;
       row.family=family;
       variants.get(uid).delete(id);
       const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(f,0,id);
       if(actor.uid!==uid||actor.costume!==id)throw Error('Désaccord du sélecteur '+uid+' '+id);
       if(library.known(uid,id))await library.ensure(uid,id,{publish:true});
       const e=S.getPlayableEntry(uid,{costume:id});
       if(!e||e.uid!==uid)throw Error('Sprite manquant '+uid+' '+id);
       const drawings=[], seen=new Map();
       const number=t=>{
         const identity=JSON.stringify([t.file,t.rect,t.clipPolygon]);
         if(!seen.has(identity)){
           seen.set(identity,drawings.length);
           drawings.push({file:t.file,hash:t.sha256,rect:t.rect,pivot:t.pivot,mask:t.clipPolygon,
              height:e.sourceFrameHeights?.[t.file]||e.baseFrameHeight||t.rect[3]});
         }
         return seen.get(identity);
       };
       if(row.new){
         const data=latest.get(key(uid,id));
         if(data?.id!==id||data.sourceFacing!==1)throw Error('Correspondance de tenue '+uid);
         for(const [name,cell] of Object.entries(data.sheet.cells)){
           const t=e.actions[name].frames[0];
           if(t.file!==data.sheet.file||[cell.x,cell.y,cell.w,cell.h].join()!==t.rect.join())
             throw Error('Case de planche '+uid+' '+name);
         }
       }
       row.planche=row.new?Number(latest.get(key(uid,id)).sheet.file.match(/(\d+)\.png$/)[1]):null;
       const moves=Object.entries(actor.combat.moves);
       const sides=[1,-1].map(face=>{
         const other=face!==e.facing&&e.oppositeActions;
         if(face!==e.facing&&!other&&!e.mirror)throw Error('Direction absente '+uid+' '+id);
         const entry=other?{...e,actions:other}:e;
         const tile=t=>{
           const i=number(t)+1;
           return face!==e.facing&&(!other||t.reflected===true)?-i:i;
         };
         const poses=Object.fromEntries(Object.entries(entry.actions).map(([k,a])=>[k,a.frames.map(tile)]));
         const tracks=moves.map(([slot,m])=>{
           const spans=[];
           for(let t=1;t<m.startup+m.active+m.recovery;t++){
             const active=t>=m.startup&&t<m.startup+m.active,wind=t<m.startup;
             const pose={animationActive:true,moveSlot:slot,moveKind:m.kind,moveTag:m.tag,attackTime:t/60,
               attack:active||(wind&&t>m.startup*.6),walk:m.kind==='mobility',crouch:!!m.lowProfile,
               guard:m.kind==='parry',attackPhase:wind?'startup':active?'active':'recovery',
               phaseProgress:wind?t/m.startup:active?(t-m.startup)/m.active:(t-m.startup-m.active)/m.recovery};
             const {frame}=S.selectFrame(entry,pose);
             if(row.new){
               const [order,ticks]=row.score[slot];
               if(ticks[0]!==m.startup-1||ticks[1]!==m.active||ticks[2]!==m.recovery)
                 throw Error('Durée de commande '+uid+' '+slot);
               const action=order[wind?0:active?1:2];
               if(tile(frame)!==tile(entry.actions[action].frames[0]))
                 throw Error('Pose de commande '+uid+' '+slot+' '+t+' '+action);
             }
             const i=tile(frame);
             if(spans.at(-1)?.[0]===i)spans.at(-1)[1]++;else spans.push([i,1]);
           }
           return spans;
         });
         return {poses,tracks};
       });
       const commands=moves.map(([slot,m])=>[slot,m.name,Math.max(0,m.startup-1),m.active,m.recovery]);
       list.push({...row,drawings,commands,sides});
     }
     for(const [uid,ids] of variants)if(ids.size)throw Error('Tenue absente du classeur '+uid+' '+[...ids].join(', '));
     return list;
   },excel);
   assert.deepEqual(failures,[]);
   return result;
 } finally {await browser?.close();server.close()}
}

function checkCollection(rows){
 assert.equal(rows.length,714);
 assert.equal(new Set(rows.map(r=>r.uid)).size,381);
 assert.equal(new Set(rows.map(r=>JSON.stringify([r.uid,r.id]))).size,714);
 const additions=rows.filter(r=>r.new);
 assert.equal(additions.length,370);
 assert.equal(new Set(additions.map(r=>r.uid)).size,188);
 assert.equal(additions.filter(r=>r.directions==='Deux repos, actions en reflet').length,11);
 const tracks=new Map(), families=new Map();
 for(const [family,total,profiles,images,start,count] of [['survive',369,362,2965,2339,188],['cyborg',345,343,3200,2527,182]]){
   const pool=rows.filter(r=>r.family===family);
   assert.equal(pool.length,total);
   assert.equal(new Set(pool.map(r=>r.uid)).size,profiles);
   assert.equal(pool.reduce((n,r)=>n+r.images,0),images);
   assert.deepEqual(pool.filter(r=>r.new).map(r=>r.planche).sort((a,b)=>a-b),Array.from({length:count},(_,i)=>start+i));
 }
 for(const row of rows){
   const key=row.uid+' / '+row.id;
   if(!families.has(row.uid))families.set(row.uid,new Set());
   families.get(row.uid).add(row.family);
   if(!tracks.has(row.uid))tracks.set(row.uid,row.commands);
   assert.deepEqual(tracks.get(row.uid),row.commands,key+' · cadence ou ordre des commandes');
   delete row.score;
   assert.equal(row.moves,10,key);
   assert.equal(row.states,6,key);
   if(!row.new)continue;
   const sources=row.origins, double=Object.keys(sources).length===2;
   assert.ok(sources.D,key);
   assert.equal(row.directions,double?'Deux repos, actions en reflet':'Droite + reflet',key);
   assert.equal(row.images,double?8:7,key);
   assert.equal(row.extras,6,key);
   for(const [i,{poses,tracks}] of row.sides.entries()){
     const direction=i?'G':'D';
     const idle=poses.idle[0],native=sources[direction];
     assert.equal(idle>0,!!native,key+' · sens du repos');
     const d=row.drawings[Math.abs(idle)-1];
     assert.deepEqual([d.file,d.hash||installed.get(d.file),d.rect],native||sources.D||sources.G,key+' · source du repos');
     const direct=i===0;
     const actions=Object.entries(poses).filter(([k])=>k!=='idle').flatMap(([,a])=>a);
     assert(actions.every(id=>(id>0)===direct),key+' · sens des poses');
     for(const track of tracks)assert(track.every(([id])=>id===idle||(id>0)===direct),key+' · sens de la commande');
   }
   delete row.origins;
 }
 assert.equal([...families.values()].filter(v=>v.size===2).length,324);
}

async function render(rows){
 checkCollection(rows);
 sharp.cache({memory:64,files:16,items:24});sharp.concurrency(1);
 const sources=new Map();
 for(const row of rows){
   assert.equal(row.drawings.length,row.images,row.uid+' · les dessins divergent du registre');
   assert.equal(row.commands.length,10);
   assert.equal(row.sides.length,2);
   for(const side of row.sides){
     const n=['walk','guard','crouch','attack','hit','ko'].filter(k=>side.poses[k]?.length).length;
     assert.equal(n,row.states,row.uid+' · états');
     const idle=new Set(side.poses.idle.map(Math.abs));
     const moving=side.tracks.filter(runs=>runs.some(([d])=>!idle.has(Math.abs(d)))).length;
     assert.equal(moving,row.moves,row.uid+' · commandes');
     side.tracks.forEach((v,i)=>assert.equal(v.reduce((n,[,t])=>n+t,0),row.commands[i].slice(2).reduce((a,b)=>a+b),row.uid));
   }
   for(const drawing of row.drawings){
     drawing.hash??=installed.get(drawing.file);
     const {hash,file}=drawing;
     assert(/^[a-f0-9]{64}$/.test(hash));
     assert(files.has(hash)||installed.get(file)===hash,file+' absent du manifeste actif');
     if(!sources.has(hash))sources.set(hash,[]);
     sources.get(hash).push(drawing);
   }
 }
 const tasks=[...sources.values()];
 async function worker(){
   while(tasks.length){
     const group=tasks.pop(), {file,hash}=group[0];
     const raw=await readFile(files.get(hash)||join(root,file));
     assert.equal(digest(raw),hash,file);
     const {data,info}=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});
     for(const frame of group){
       const {rect:[left,top,width,height],mask,pivot}=frame;
       const input=sharp(data,{raw:info}).extract({left,top,width,height});
       const side=Number(process.env.CQC_DITE_SIZE||112);
       assert(Number.isSafeInteger(side)&&side>=96&&side<=640);
       const ratio=Math.min(1,side/Math.max(width,height));
       const w=Math.round(width*ratio),h=Math.round(height*ratio);
       input.resize(w,h,{fit:'fill',kernel:'lanczos3'});
       if(mask?.length){
         const points=mask.map(([x,y])=>[x*w,y*h].join(',')).join(' ');
         const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><polygon points="'+points+'" fill="white"/></svg>';
         input.composite([{input:Buffer.from(svg),blend:'dest-in'}]);
       }
       const buffer=await input.webp({quality:87,alphaQuality:96,effort:3}).toBuffer();
       // Mesurer le contour visible après application du masque. Les cases
       // du jeu peuvent contenir des marges très différentes selon la tenue.
       const alpha=await sharp(buffer).ensureAlpha().extractChannel(3).raw().toBuffer();
       let x0=w,x1=0,y0=h,y1=0;
       for(let y=0;y<h;y++)for(let x=0;x<w;x++){
         if(alpha[y*w+x]<20)continue;
         x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);
       }
       assert(x0<x1&&y0<y1,'Dessin transparent '+file);
       frame.bounds=[Math.max(0,x0-2)/w,Math.max(0,y0-2)/h,Math.min(w,x1+2)/w,Math.min(h,y1+2)/h];
       frame.webp=buffer.toString('base64');
     }
   }
 }
 await Promise.all(Array.from({length:3},worker));
 const round=n=>+n.toFixed(5);
 for(const row of rows){
   row.drawings=row.drawings.map(({rect:[,,w,h],height,pivot,webp,bounds})=>[round(w/height),round(h/height),...pivot.map(round),webp,...bounds.map(round)]);
 }
 const data=JSON.stringify(rows).replaceAll('<','\\u003c');
 const html=(await readFile(join(home,'dite.html.in'),'utf8')).replace('/*DITE*/',()=>data);
 assert(html.includes(data));
 await writeFile(dest,html);
 console.log('Galerie autonome',rows.length,'dont nouvelles animations',rows.filter(r=>r.new).length,
    '·',rows.reduce((n,r)=>n+r.images,0),'dessins ·',Math.ceil(Buffer.byteLength(html)/1048576),'Mio');
}
try{await render(await capture())}finally{await rm(scratch,{recursive:true,force:true})}
