/* Rerun the unmodified Chromium probes in a separate temporary tree.
   No file from an earlier release is ever an output of these commands. */
import assert from 'node:assert/strict';
import { readFile,writeFile,mkdir,mkdtemp,copyFile,symlink,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root=new URL('../../../../../',import.meta.url);
const history=new URL('../../breakwater/steps/',import.meta.url);
const tmp=await mkdtemp(join(tmpdir(),'surge-check-'));
const scratch=join(tmp,'docs/cqc-reprise/2026-12-12');
const sample=join(scratch,'breakwater/steps');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
try{
  await mkdir(join(sample,'audio'),{recursive:true});
  await mkdir(join(scratch,'tide/audio'),{recursive:true});
  await symlink(new URL('public/',root),join(tmp,'public'),'dir');
  await symlink(new URL('../../scale/',import.meta.url),join(scratch,'scale'),'dir');
  await copyFile(new URL('../../tide/audio/audit.json',import.meta.url),join(scratch,'tide/audio/audit.json'));
  const hash=sha(await readFile(new URL('public/cqc/originals/veilbreak/battle-audio.js',root)));
  for(const [folder,script,evidence,field] of [
    ['plates','audio/test.mjs','audio/audit.json','rows'],['steps','browser.mjs','audit.json','measures']
  ]){
    const original=new URL(evidence,history),before=sha(await readFile(original));
    const file=join(sample,script);
    await copyFile(new URL(script,history),file);
    execFileSync(process.execPath,[file,'--write'],{stdio:'inherit'});
    assert.equal(before,sha(await readFile(original)));
    const rendered=await read(join(sample,evidence)),reference=await read(original);
    assert.deepEqual(rendered[field],reference[field],folder);
    assert.equal(rendered.sourceSHA256,hash);
    assert.deepEqual(rendered.errors,[]);
    if(folder==='steps'){
      assert.equal(rendered.distinct,400);
      assert.ok(rendered.desktop.steps.length&&rendered.touch.steps.length);
    }else{
      assert.equal(rendered.live.panelCues,12);
      assert.equal(rendered.live.debrisCues,0);
    }
    if(process.argv.includes('--write')){
      const destination=new URL(folder+'/',import.meta.url);
      await mkdir(destination,{recursive:true});
      await writeFile(new URL('audit.json',destination),JSON.stringify(rendered,null,2)+'\n');
    }
  }
}finally{await rm(tmp,{recursive:true,force:true})}
