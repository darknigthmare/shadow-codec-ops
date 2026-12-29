import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';

const read = path => readFileSync(new URL('../public/cqc/' + path, import.meta.url), 'utf8');
const adapter = read('src/cqc-pass16-acid-native.js');
const required = ['kodoque_acid_psp2004','chaioth_acid2_psp2005'];
function registry(page) {
  const ui = {addEventListener(){}, body:{classList:{contains:()=>false}}};
  ui.documentElement = ui.body;
  const h = createContext({document:ui, URL, structuredClone, fetch:()=>{ throw Error('Unexpected image request'); }});
  h.window = h;
  // Keep each page's actual registration order. No portrait or atlas decoding.
  const source = read('modules/' + page + '.html');
  for (const [,file] of source.matchAll(/<script src="\.\.\/src\/(cqc-[^"]+\.js)"/g)) {
    if (file === 'cqc-pass16-acid-native.js') break;
    if (!/^cqc-(?:machine-parts-(?:renderer|catalog)|lot4-machine-prototypes|pass(?:16-machine-|18-machine-|19-(?:gekko-|machine-source-points)|27-machine-|28-|29-|30-|31-|34-))/.test(file)) continue;
    runInContext(read('src/' + file), h, {filename:file});
  }
  runInContext(adapter, h);
  return h;
}

test('Both AC!D rigs remain available in the original 64 and the extended Core registry', () => {
  for (const [page,expected] of [['acid-machines-v031',64],['core-v032',66]]) {
    const h = registry(page), status = h.CQC_PASS16_ACID_ART.status();
    assert.equal(status.error,null,page);
    assert.equal(status.catalogCount,expected,page);
    assert.deepEqual(Array.from(status.machines,m => m.id),required);
    const all = h.CQC_MACHINE_PARTS_CATALOG;
    for (const id of required) {
      // Preserve the count with a valid but unrelated ID. It cannot replace the missing rig.
      h.CQC_MACHINE_PARTS_CATALOG = {...all,machines:all.machines.map(m => m.id===id?{...m,id:'unused_machine'}:m)};
      runInContext(adapter,h);
      const rejected = h.CQC_PASS16_ACID_ART.status();
      assert.equal(rejected.catalogCount,expected);
      assert.ok(rejected.error?.includes(id),String(rejected.error));
    }
    h.CQC_MACHINE_PARTS_CATALOG = {...all,machines:[...all.machines,all.machines[0]]};
    runInContext(adapter,h);
    assert.ok(h.CQC_PASS16_ACID_ART.status().error,'the complete registry must still be validated');
  }
});
