import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {auditSheets} from '../controle-tenues/planches.mjs';
import {plan} from './commandes.mjs';

// The same bundled PNG can supply several idle cutouts. Verify its
// contents once and keep checking the digest of each assigned cutout.
const digests=new Map(),cells=new Set();
for(const {main,opposite} of plan){
  for(const {file,sha,rect} of opposite?[main,opposite]:[main]){
    cells.add(file+'/'+rect.join());
    if(!digests.has(file)){
      const data=readFileSync(new URL('../../../../public/cqc/'+file,import.meta.url));
      digests.set(file,createHash('sha256').update(data).digest('hex'));
    }
    assert.equal(digests.get(file),sha,file);
  }
}
assert.equal(digests.size,101);
assert.equal(cells.size,379);
auditSheets('CQC_DITE_ACTIONS',plan.length);
