/* Enumerate the live controls without opening or publishing dormant options.
   Every local metadata file and source PNG is read once per path. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,server } from '../../scale/archive/local-browser.mjs';
const root=new URL('../../../../../public/cqc/',import.meta.url);
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const hashes=new Map(),table=[],failures=[],remote=[];
const sha=b=>createHash('sha256').update(b).digest('hex');
async function local(pin){
  if(!pin.url.startsWith(base))return null;
  assert.match(pin.sha256,/^[a-f0-9]{64}$/);
  const path=pin.url.slice(base.length);
  assert.match(path,/^(?:assets|data|metadata)\/[a-zA-Z0-9._/-]+\.(?:json|png)$/);
  const target=new URL(path,root);
  assert.ok(target.href.startsWith(root.href));
  if(!hashes.has(path)){
    const bytes=await readFile(target);
    const png=path.endsWith('.png');
    const info={sha256:sha(bytes),bytes:bytes.length,png};
    if(png){info.width=bytes.readUInt32BE(16);info.height=bytes.readUInt32BE(20);}
    else info.metadata=JSON.parse(bytes);
    hashes.set(path,info);
  }
  const info=hashes.get(path);
  for(const key of ['sha256','bytes','width','height'])if(pin[key]!==undefined&&pin[key]!==info[key])throw Error(path+' '+key+' mismatch');
  return info;
}
function validate(entry,row,pins){
  assert.equal(entry.uid,row.uid);
  assert.equal(entry.id,row.id);
  const o=entry.option;
  assert.equal(o.family,row.family);assert.equal(o.provenance.sourceUID,row.uid);
  assert.equal(o.sprite.uid,row.uid);assert.notEqual(o.sprite.mirror,true);
  const views=[o.sprite.actions.idle.frames[0],o.sprite.oppositeActions.idle.frames[0]];
  for(const f of views){
    const pin=pins.find(a=>a.file===f.file);
    assert.equal(pin.sha256,f.sha256);
    const [x,y,w,h]=f.rect;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=pin.width&&y+h<=pin.height);
  }
  assert.notDeepEqual(views[0],views[1]);
}
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for(const [mode,path] of [['versus','unified-versus-v055.html?original=parallaxe'],['core','core-v032.html']]){
    const page=await browser.newPage();
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    page.on('pageerror',err=>failures.push(err.message));
    await page.goto(base+'modules/'+path,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const list=await page.evaluate(base=>{
      const ui=CQC_NATIVE_WARDROBE_UI.createSource();
      const roster=window.__CQC055Versus?.fighters.map(f=>f.uid)||Object.keys(window.CQC.roster).map(k=>'core__'+k);
      const ix=CQC_NATIVE_WARDROBE_INDEX,rows=[];
      for(const uid of roster){
        const menu=new Set(CQC_COSTUMES_PASS17.optionsFor(uid).map(o=>o.id));
        const dialog=new Set(ui.availableFor(uid).map(o=>o.id));
        const entries=ix.entries.filter(o=>o.uid===uid);
        const catalog=CQC_COMBAT_COSTUME_CATALOG.entries[uid]?.options||[];
        for(const id of new Set([...menu,...dialog,...entries.map(o=>o.id),...catalog.map(o=>o.id)])){
          if(id==='original')continue;
          const local=catalog.find(o=>o.id===id),desc=entries.find(o=>o.id===id);
          const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor({uid},0,id);
          if(actor.uid!==uid||actor.costume!==id||(!menu.has(id)&&!dialog.has(id)))throw Error('Missing binding '+uid+':'+id);
          const record={uid,id,family:desc?.family||local?.family||id,menu:menu.has(id),dialog:dialog.has(id),pins:[]};
          if(desc){
            const src=desc.assetBaseURL||ix.assetBaseURL||base;
            record.meta={...desc.metadata,url:new URL(desc.metadata.url||desc.metadata.path,ix.metadataBaseURL||src).href};
            record.pins=desc.assets.map(a=>({...a,url:new URL(a.url||a.file,src).href}));
          }else if(local?.machineParts)record.machine=true;
          else{
            if(local?.sprite?.uid!==uid||!CQC_PASS19_COSTUMES.selectable(uid,id))throw Error(uid+':'+id);
            const sprites=local.sprite;
            const parts=Object.values(sprites.costumeParts?.sources||{});
            const frames=[...Object.values(sprites.actions),...Object.values(sprites.oppositeActions||{})].flatMap(a=>a.frames||[]);
            const files=new Map();
            for(const f of [...parts,...frames])if(f.file)files.set(f.file,{url:new URL(f.file,base).href,file:f.file,sha256:f.sha256});
            record.pins=[...files.values()];
          }
          rows.push(record);
        }
      }
      return rows;
    },base);
    await page.close();
    for(const {meta,pins,machine,...row} of list){
      const entry={mode,...row,source:machine?'machine':meta?'index':'direct',metadataSHA256:meta?.sha256||null,localPNGs:0,distantPNGs:0};
      table.push(entry);
      for(const pin of [meta,...pins])if(pin&&!pin.url.startsWith(base)){
        const prefix='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
        assert.ok(pin.url.startsWith(prefix),pin.url);
        remote.push([mode,row.uid,row.id,pin.url.slice(prefix.length),pin.sha256,pin.bytes]);
      }
      try{
        const data=meta?await local(meta):null;
        if(data)validate(data.metadata,row,pins);
        for(const pin of pins){
          if(await local(pin))entry.localPNGs++;
          else entry.distantPNGs++;
        }
        if(!machine&&!pins.length)throw Error('empty sprite list');
      }catch(error){failures.push({mode,uid:row.uid,id:row.id,message:error.message});}
    }
  }
}finally{
  await browser?.close();
  server.close();
}
const rows=table.sort((a,b)=>(a.mode+a.uid+':'+a.id).localeCompare(b.mode+b.uid+':'+b.id,'en'));
const report={localPNGFiles:[...hashes.values()].filter(f=>f.png).length,localMetadataFiles:[...hashes.values()].filter(f=>!f.png).length,
  checkedBytes:[...hashes.values()].reduce((s,f)=>s+f.bytes,0),failures,
  keys:rows.map(r=>[r.mode,r.uid,r.id,r.family,+r.menu,+r.dialog,r.source,r.localPNGs,r.distantPNGs,r.metadataSHA256])};
console.log({...report,keys:rows.length,failures:failures.slice(0,6),countFailures:failures.length});
await writeFile(new URL('catalogue.json',import.meta.url),JSON.stringify(report)+'\n');
await writeFile(new URL('sources.json',import.meta.url),JSON.stringify(remote)+'\n');
assert.equal(failures.length,0);
