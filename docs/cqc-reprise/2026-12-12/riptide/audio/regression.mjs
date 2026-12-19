/* Run the original Chromium probes unchanged in a temporary directory.
   Compare measurements before copying their new receipts to this release. */
import assert from 'node:assert/strict';
import { readFile,mkdir,mkdtemp,copyFile,symlink,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root=new URL('../../../../../',import.meta.url);
const history=new URL('../../surge/audio/',import.meta.url);
const tmp=await mkdtemp(join(tmpdir(),'riptide-check-'));
const scratch=join(tmp,'docs/cqc-reprise/2026-12-12');
const sample=join(scratch,'surge/audio');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
try{
  await mkdir(sample,{recursive:true});
  await symlink(new URL('public/',root),join(tmp,'public'),'dir');
  for(const name of ['scale','breakwater','tide'])
    await symlink(new URL('../../'+name+'/',import.meta.url),join(scratch,name),'dir');
  const hash=sha(await readFile(new URL('public/cqc/originals/veilbreak/battle-audio.js',root)));
  for(const file of ['test.mjs','regression.mjs']){
    const script=join(sample,file);
    await copyFile(new URL(file,history),script);
    execFileSync(process.execPath,[script,'--write'],{stdio:'inherit'});
  }
  for(const [folder,relative,field] of [
    ['debris','audit.json','rows'],['plates','plates/audit.json','rows'],['steps','steps/audit.json','measures']
  ]){
    const original=new URL(relative,history),copy=join(sample,relative);
    const rendered=await read(copy),reference=await read(original);
    assert.deepEqual(rendered[field],reference[field],folder);
    assert.equal(rendered.sourceSHA256,hash);
    assert.deepEqual(rendered.errors,[]);
    if(folder==='steps')assert.equal(rendered.distinct,400);
    else assert.equal(rendered.live.lowCues,0);
    if(process.argv.includes('--write')){
      const target=new URL(folder+'/',import.meta.url);
      await mkdir(target,{recursive:true});
      await copyFile(copy,new URL('audit.json',target));
    }
  }
}finally{await rm(tmp,{recursive:true,force:true})}
