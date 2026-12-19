// Re-scan all assets with no arguments, or measure new submissions with
// --scan <dir>. Only --install <dir> <key> ... writes approved hard links.
import assert from 'node:assert/strict';
import {readFile,writeFile,link,realpath} from 'node:fs/promises';
import {join,dirname,basename,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from '../../scale/archive/local-browser.mjs';
import {analyze,measure,supports} from './measure.mjs';
import {calibrate} from './calibrate.mjs';
const root=new URL('../../../../../public/cqc/',import.meta.url),cd=f=>new URL(f,root);
const optional=file=>readFile(file).catch(e=>{if(e.code!=='ENOENT')throw e;});
const hash=body=>createHash('sha256').update(body).digest('hex');
const [mode,folder,...approved]=process.argv.slice(2);
if(mode&&!(['--scan','--install'].includes(mode)&&folder))throw Error('Use --scan or --install and a path to the incoming JSON folder.');
if(mode==='--install'&&!approved.length)throw Error('Give the approved costume keys.');
const incoming=folder&&resolve(folder),cacheFile=incoming&&join(dirname(incoming),'measurements.json');
const reportPath=new URL('report.json',import.meta.url);
const runtime=cd('originals/veilbreak/battle-low.js');
const {fighters}=JSON.parse(await readFile(cd('data/veilbreak-content.json')));
const roster=fighters.flatMap(f=>f.costumes.flatMap(c=>(f.id==='vb_switchback'?['low','specialDown']:['low'])
  .map(slot=>({id:c.id,fighter:f.id,sprite:c.sprite,key:c.id+'_'+slot,slot}))));
const revision=hash(String(analyze)+String(measure)+String(supports));
const cache=incoming?JSON.parse(await optional(cacheFile)||'{}'):{};
const rows={},data=[],pending=[],fresh=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
const native=new Map(),approvedSources=new Map();
try{
  const page=await browser.newPage();
  for(const entry of roster){
    const {id,key,sprite,slot}=entry,path='originals/veilbreak/assets/low/'+key+'.png';
    const current=await optional(cd(path));
    const input=incoming&&await optional(join(incoming,key+'.json'));
    let source;
    if(input){
      const item=JSON.parse(input);
      assert.equal(item.id,id);
      assert.equal(item.slot,slot);
      assert.equal(item.sprite,sprite);
      source=await realpath(item.source);
      assert.equal(dirname(source),'/workspace/generated_images');
      assert.match(basename(source),/^[\w-]+\.png$/);
    }
    const body=source?await readFile(source):current;
    if(!body){pending.push(key);continue;}
    const original=await readFile(cd(sprite));
    const sha256=hash(body),originalSha=hash(original);
    const prior=cache.revision===revision&&cache.rows?.[key];
    const fighter=fighters.find(f=>f.id===entry.fighter),costume=fighter.costumes.find(c=>c.id===id);
    let row;
    if(prior&&prior.sha256===sha256&&prior.originalSha===originalSha)row=prior;
    else{
      assert.equal(body.toString('hex',0,8),'89504e470d0a1a0a');
      const sheet=await analyze(page,'data:image/png;base64,'+body.toString('base64'));
      if(!native.has(sprite)){
        const url='data:image/'+sprite.split('.').at(-1)+';base64,'+original.toString('base64');
        const [reference]=await page.evaluate(supports,{url,parts:[{bounds:costume.bounds}]});
        native.set(sprite,reference);
      }
      row={...entry,path,bytes:body.length,sha256,originalSha,reference:native.get(sprite),sheet};
      fresh.push(key);
    }
    delete row.reason;
    rows[key]=row;
    try{Object.assign(row,calibrate(row,fighter,costume));}catch(error){
      if(!incoming||current)throw Error(key+' · '+error.message);
      row.reason=error.message;
      pending.push(key);
      continue;
    }
    if(current)assert.equal(hash(current),sha256,key+' · PNG déjà installé');
    if(current||approved.includes(key)){
      data.push(row);
      approvedSources.set(key,source);
    }else pending.push(key);
  }
  if(incoming)await writeFile(cacheFile,JSON.stringify({revision,rows},null,2)+'\n');
  if(mode==='--scan'){
    console.log({fresh,measured:Object.keys(rows).length,pending:roster.length-Object.keys(rows).length,
      review:Object.values(rows).filter(r=>!!r.reason).map(r=>[r.key,r.reason])});
  }else{
    for(const key of approved)assert.ok(data.some(r=>r.key===key),key+' · planche non admissible');
    assert.equal(new Set(data.map(r=>r.sha256)).size,data.length,'Duplicate artwork');
    const entries=new Map();
    for(const r of data){
      if(!entries.has(r.sprite))entries.set(r.sprite,[r.fighter]);
      entries.get(r.sprite).push([r.slot,r.path,r.sheet.W,r.sheet.H,r.cells,r.contact]);
    }
    const lines=[...entries].map(([sprite,record])=>'    '+JSON.stringify(sprite)+':'+JSON.stringify(record));
    const template=await readFile(runtime,'utf8');
    const module=template.replace(/  const atlas=\{[\s\S]*?\n  \};/,'  const atlas={\n'+lines.join(',\n')+'\n  };');
    assert.ok(lines.length===0||module.includes(lines[0]));
    const report={outfits:entries.size,poses:3*data.length,files:data.length,pending,data};
    if(mode==='--install'){
      for(const row of data){
        if(!approved.includes(row.key)||await optional(cd(row.path)))continue;
        const source=approvedSources.get(row.key);
        assert.equal(hash(await readFile(source)),row.sha256);
        await link(source,cd(row.path));
      }
      await writeFile(runtime,module);
      await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
    }else{
      assert.equal(await readFile(runtime,'utf8'),module);
      assert.deepEqual(JSON.parse(await readFile(reportPath)),report);
    }
    console.log({outfits:entries.size,files:data.length,poses:3*data.length,pending:pending.length});
  }
}finally{await browser.close();}
