/* Compare the recorded trials with the immediately preceding release.
 * This is a replay audit. It does not open a browser or modify the results. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const json=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)));
const digest=path=>createHash('sha256').update(readFileSync(new URL('../../../../../'+path,import.meta.url))).digest('hex');
const checks=json('checks'),matrix=json('matrix'),bouts=json('bouts');
const tracking=json('../tracking/readback'),studio=json('../studio/check');
const releases=json('../../cadence/qa/checks'),version=json('../../../../../public/cqc/runtime-manifest');
const archive=json('../archive/audit');
for(const source of [matrix.hashes,bouts.hashes,tracking.sources,archive.files]){
  for(const [path,sha] of Object.entries(source))assert.equal(digest(path),sha,path);
}
assert.equal(checks.runtime.previous,releases.runtime.current);
assert.equal(checks.runtime.retained,checks.runtime.previous);
assert.equal(checks.runtime.current,checks.runtime.previous+tracking.sheetsAdded+1);
assert.deepEqual(checks.runtime.lost,[]);
assert.equal(checks.runtime.current,version.files.length);
assert.equal(digest('public/cqc/runtime-manifest.json'),checks.runtime.manifestSHA256);
assert.equal(checks.runtime.externalUnchanged,version.externalReferences.entries.length);
assert.equal(checks.catalogueSHA256,tracking.catalogSHA256);
assert.equal(digest('docs/cqc-reprise/2026-12-12/elevation/tracking/'+tracking.file),tracking.sha256);
assert.equal(bouts.completed,40);
assert.deepEqual(bouts.bouts,json('../../cadence/qa/bouts').bouts);
assert.equal(matrix.games,1200);
assert.deepEqual(matrix.agents,json('../../cadence/qa/matrix').agents);
assert.equal(matrix.rounds,matrix.agents.flatMap(a=>a.opponents).reduce((n,r)=>n+r.rounds,0));
assert.equal(matrix.timeouts+matrix.noDamage,0);
assert.equal(checks.tests.passed,checks.tests.suites.reduce((n,r)=>n+r.passed,checks.tests.vitest));
assert.equal(checks.tests.failed,0);
assert.deepEqual(studio,checks.portable);
assert.equal(studio.poses,tracking.outfits*6);
assert.equal(studio.poses,tracking.jumpPoses+tracking.impulsePoses);
assert.equal(studio.files,tracking.sheetsAdded+2);
assert.equal(archive.requests,tracking.remainingRequests);
assert.equal(archive.closed,0);
const frames=json('frames'),versus=json('versus-touch');
assert.equal(frames.status,'passed');
assert.equal(frames.source,'dist');
assert.equal(versus.source,'dist');
assert.deepEqual(frames.errors,[]);
assert.equal(new Set(frames.matches.map(r=>r.foe)).size,40);
assert.equal(new Set(frames.matches.map(r=>r.stage)).size,20);
assert.equal(new Set(frames.matches.map(r=>r.portrait)).size,40);
assert.equal(versus.matches.length,2);
assert.ok(versus.matches.every(m=>m.pauseResume&&m.errors.length===0&&m.layouts.length===4));
console.log('Élévation ·',checks.tests.passed,'tests ·',studio.poses,'dessins ·',matrix.games,'combats');
