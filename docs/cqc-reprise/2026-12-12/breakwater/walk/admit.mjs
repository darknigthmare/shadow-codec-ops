// From project root, run node docs/cqc-reprise/2026-12-12/breakwater/walk/admit.mjs
// with --scan <incoming> then --install <incoming> <reviewed stem> ...
// Without arguments the script remeasures and checks the installed PNGs.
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
if(mode==='--install'&&!approved.length)throw Error('Give the approved sheet stems.');
const incoming=folder&&resolve(folder),cacheFile=incoming&&join(dirname(incoming),'walk-measures.json');
const reportPath=new URL('report.json',import.meta.url);
const runtime=cd('originals/veilbreak/battle-walk.js');
const {fighters}=JSON.parse(await readFile(cd('data/veilbreak-content.json')));
const roster=fighters.flatMap(f=>f.costumes.flatMap((c,i)=>(i?[c.id]:[f.id,f.id+'_between']).map(stem=>({
  id:c.id,fighter:f.id,sprite:c.sprite,stem,between:stem.endsWith('_between')
}))));
const revision=hash(await readFile(new URL('measure.mjs',import.meta.url)));
const cache=incoming?JSON.parse(await optional(cacheFile)||'{}'):{};
const previous=JSON.parse(await optional(reportPath)||'{}');
const rows={},data=[],pending=[],fresh=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
try{
  const page=await browser.newPage();
  for(const entry of roster){
    const {stem,sprite}=entry,path='originals/veilbreak/assets/walk/'+stem+'.png';
    const current=await optional(cd(path));
    const input=incoming&&await optional(join(incoming,stem+'.json'));
    let source;
    if(input){
      const item=JSON.parse(input);
      assert.equal(item.sprite,sprite);
      source=await realpath(item.source);
      assert.equal(dirname(source),'/workspace/generated_images');
      assert.match(basename(source),/^[\w-]+\.png$/);
    }
    const body=source?await readFile(source):current;
    if(!body){pending.push(stem);continue;}
    const sha256=hash(body),originalSha=hash(await readFile(cd(sprite)));
    const prior=cache.revision===revision&&cache.rows?.[stem];
    let row;
    if(prior&&prior.sha256===sha256&&prior.originalSha===originalSha)row=prior;
    else{
      assert.equal(body.toString('hex',0,8),'89504e470d0a1a0a');
      const sheet=await page.evaluate(measure,'data:image/png;base64,'+body.toString('base64'));
      row={...entry,path,bytes:body.length,sha256,originalSha,sheet};
      fresh.push(stem);
    }
    rows[stem]=row;
    try{row.cells=cells(row);}catch(error){
      if(!incoming||current)throw Error(stem+' · '+error.message);
      row.reason=error.message;
      pending.push(stem);
      continue;
    }
    if(current)assert.equal(hash(current),sha256,stem+' · PNG déjà installé');
    if(current||approved.includes(stem))data.push(row);
    else pending.push(stem);
  }
  if(incoming)await writeFile(cacheFile,JSON.stringify({revision,rows},null,2)+'\n');
  if(mode==='--scan'){
    console.log({fresh,measured:Object.keys(rows).length,pending:roster.length-Object.keys(rows).length,
      review:Object.values(rows).filter(r=>!!r.reason).map(r=>[r.stem,r.reason])});
  }else{
    for(const id of approved)assert.ok(data.some(r=>r.stem===id),id+' · planche non admissible');
    assert.equal(new Set(data.map(r=>r.sha256)).size,data.length,'Duplicate artwork');
    const lines=[],stride={};
    for(const f of fighters){
      const service=data.find(d=>d.stem===f.id);
      if(!service)throw Error(f.id+' missing service sheet');
      const span=(service.sheet.parts[0].legSpan+service.sheet.parts[2].legSpan)/2;
      // The leading heel and trailing toe land inside the outer boot tips.
      stride[f.id]=Math.round(Math.max(166,Math.min(218,(span-.30)*460)));
    }
    for(const row of data.filter(r=>!r.between)){
      const keys=data.filter(r=>r.sprite===row.sprite);
      const record=[row.fighter,...keys.map(k=>[k.path,k.sheet.W,k.sheet.H,k.cells])];
      lines.push('    '+JSON.stringify(row.sprite)+':'+JSON.stringify(record));
    }
    const template=await readFile(runtime,'utf8');
    const module=template.replace(/  const stride=\{[\s\S]*?\n  \};/,
      '  const stride={\n    '+Object.entries(stride).map(([k,v])=>k+':'+v).join(',')+'\n  };')
      .replace(/  const atlas=\{[\s\S]*?\n  \};/,'  const atlas={\n'+lines.join(',\n')+'\n  };');
    if(mode==='--install'){
      for(const row of data){
        if(!approved.includes(row.stem)||await optional(cd(row.path)))continue;
        const {source}=JSON.parse(await readFile(join(incoming,row.stem+'.json')));
        assert.equal(hash(await readFile(source)),row.sha256);
        await link(source,cd(row.path));
      }
      await writeFile(runtime,module);
      const report={outfits:lines.length,poses:4*data.length,files:data.length,stride,pending,data};
      await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
    }else{
      assert.equal(await readFile(runtime,'utf8'),module);
      assert.deepEqual(previous,{outfits:lines.length,poses:4*data.length,files:data.length,stride,pending,data});
    }
    console.log({outfits:lines.length,poses:4*data.length,stride,pending:pending.length});
  }
}finally{await browser.close();}
