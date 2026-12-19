// Without arguments, remeasure the native PNGs and compare the resulting
// atlas and receipts. For production, use --scan <dir> then
// --install <dir> <costume id> ... after the separate visual review.
import assert from 'node:assert/strict';
import {readFile,writeFile,link,realpath} from 'node:fs/promises';
import {join,dirname,basename,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from '../../scale/archive/local-browser.mjs';
import {measure,cells} from './measure.mjs';
const root=new URL('../../../../../public/cqc/',import.meta.url),cd=f=>new URL(f,root);
const optional=file=>readFile(file).catch(e=>{if(e.code!=='ENOENT')throw e;});
const hash=body=>createHash('sha256').update(body).digest('hex');
const [mode,folder,...approved]=process.argv.slice(2);
if(mode&&!(['--scan','--install'].includes(mode)&&folder))throw Error('Use --scan or --install and a path to the incoming JSON folder.');
if(mode==='--install'&&!approved.length)throw Error('Give the approved costume ids.');
const incoming=folder&&resolve(folder),cacheFile=incoming&&join(dirname(incoming),'measurements.json');
const reportPath=new URL('report.json',import.meta.url);
const runtime=cd('originals/veilbreak/battle-defense.js');
const {fighters}=JSON.parse(await readFile(cd('data/veilbreak-content.json')));
const roster=fighters.flatMap(f=>f.costumes.map(c=>({id:c.id,fighter:f.id,sprite:c.sprite})));
const revision=hash(String(measure)+String(cells));
const cache=incoming?JSON.parse(await optional(cacheFile)||'{}'):{};
const rows={},data=[],pending=[],fresh=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
try{
  const page=await browser.newPage();
  for(const entry of roster){
    const {id,sprite}=entry,path='originals/veilbreak/assets/defense/'+id+'.png';
    const current=await optional(cd(path));
    const input=incoming&&await optional(join(incoming,id+'.json'));
    let source;
    if(input){
      const item=JSON.parse(input);
      assert.equal(item.id,id);
      assert.equal(item.sprite,sprite);
      source=await realpath(item.source);
      assert.equal(dirname(source),'/workspace/generated_images');
      assert.match(basename(source),/^[\w-]+\.png$/);
    }
    const body=source?await readFile(source):current;
    if(!body){pending.push(id);continue;}
    const sha256=hash(body),originalSha=hash(await readFile(cd(sprite)));
    const prior=cache.revision===revision&&cache.rows?.[id];
    let row;
    if(prior&&prior.sha256===sha256&&prior.originalSha===originalSha)row=prior;
    else{
      assert.equal(body.toString('hex',0,8),'89504e470d0a1a0a');
      const sheet=await page.evaluate(measure,'data:image/png;base64,'+body.toString('base64'));
      row={...entry,path,bytes:body.length,sha256,originalSha,sheet};
      fresh.push(id);
    }
    rows[id]=row;
    try{row.cells=cells(row);}catch(error){
      if(!incoming||current)throw Error(id+' · '+error.message);
      row.reason=error.message;
      pending.push(id);
      continue;
    }
    if(current)assert.equal(hash(current),sha256,id+' · PNG déjà installé');
    if(current||approved.includes(id))data.push(row);
    else pending.push(id);
  }
  if(incoming)await writeFile(cacheFile,JSON.stringify({revision,rows},null,2)+'\n');
  if(mode==='--scan'){
    console.log({fresh,measured:Object.keys(rows).length,pending:roster.length-Object.keys(rows).length,
      review:Object.values(rows).filter(r=>!!r.reason).map(r=>[r.id,r.reason])});
  }else{
    for(const id of approved)assert.ok(data.some(r=>r.id===id),id+' · planche non admissible');
    assert.equal(new Set(data.map(r=>r.sha256)).size,data.length,'Duplicate artwork');
    const lines=data.map(r=>{
      const record=[r.fighter,r.path,r.sheet.W,r.sheet.H,r.cells];
      return '    '+JSON.stringify(r.sprite)+':'+JSON.stringify(record);
    });
    const template=await readFile(runtime,'utf8');
    const module=template.replace(/  const atlas=\{[\s\S]*?\n  \};/,'  const atlas={\n'+lines.join(',\n')+'\n  };');
    assert.ok(lines.length===0||module.includes(lines[0]));
    const report={outfits:data.length,poses:4*data.length,files:data.length,pending,data};
    if(mode==='--install'){
      for(const row of data){
        if(!approved.includes(row.id)||await optional(cd(row.path)))continue;
        const {source}=JSON.parse(await readFile(join(incoming,row.id+'.json')));
        assert.equal(hash(await readFile(source)),row.sha256);
        await link(source,cd(row.path));
      }
      await writeFile(runtime,module);
      await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
    }else{
      assert.equal(await readFile(runtime,'utf8'),module);
      assert.deepEqual(JSON.parse(await readFile(reportPath)),report);
    }
    console.log({outfits:data.length,poses:4*data.length,pending:pending.length});
  }
}finally{await browser.close();}
