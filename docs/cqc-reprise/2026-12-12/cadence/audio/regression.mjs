/* Exercise previous layouts and recordings in an isolated tree. Compare
   rendered samples, never replace a source from any previous release. */
import assert from 'node:assert/strict';
import { readFile,mkdir,mkdtemp,copyFile,symlink,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root=new URL('../../../../../',import.meta.url);
const history=new URL('../../riptide/audio/',import.meta.url);
const tmp=await mkdtemp(join(tmpdir(),'cadence-check-'));
const scratch=join(tmp,'docs/cqc-reprise/2026-12-12');
const sample=join(scratch,'riptide/audio');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
try{
  await mkdir(sample,{recursive:true});
  await symlink(new URL('public/',root),join(tmp,'public'),'dir');
  for(const name of ['scale','breakwater','tide','surge'])
    await symlink(new URL('../../'+name+'/',import.meta.url),join(scratch,name),'dir');
  const hash=sha(await readFile(new URL('public/cqc/originals/veilbreak/battle-audio.js',root)));
  for(const file of ['test.mjs','routing.mjs','regression.mjs']){
    const script=join(sample,file);
    await copyFile(new URL(file,history),script);
    execFileSync(process.execPath,file==='routing.mjs'?['--test',script]:[script,'--write'],{stdio:'inherit'});
  }
  for(const folder of ['low','debris','plates','steps']){
    const relative=folder==='low'?'audit.json':folder+'/audit.json';
    const original=new URL(relative,history),copy=join(sample,relative);
    const rendered=await read(copy),reference=await read(original);
    if(folder==='low'){
      const timbre=({id,slot,sha256,durationMs,peakDBFS,windowRmsDBFS,rate})=>
        ({id,slot,sha256,durationMs,peakDBFS,windowRmsDBFS,rate});
      assert.deepEqual(rendered.rows.map(timbre),reference.rows.map(timbre));
    }else{
      const field=folder==='steps'?'measures':'rows';
      assert.deepEqual(rendered[field],reference[field],folder);
    }
    assert.equal(rendered.sourceSHA256,hash);
    assert.deepEqual(rendered.errors,[]);
    if(process.argv.includes('--write')){
      const target=new URL(folder+'/',import.meta.url);
      await mkdir(target,{recursive:true});
      await copyFile(copy,new URL('audit.json',target));
    }
  }
}finally{await rm(tmp,{recursive:true,force:true})}
