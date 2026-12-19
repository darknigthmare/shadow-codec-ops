// Fast read-only checks for the two Chromium reports and their current assets.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const cqc=resolve(import.meta.dirname,'../../../../..',process.env.CQC_TEST_DIST==='1'?'dist':'public','cqc');
const game=resolve(cqc,'originals/veilbreak');
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const outfits=read(resolve(cqc,'data/veilbreak-content.json')).fighters.flatMap(f=>f.costumes);
const ids=outfits.map(c=>c.id).sort();
const html=readFileSync(resolve(game,'index.html'),'utf8');
const digest=name=>createHash('sha256').update(readFileSync(resolve(game,name))).digest('hex');
const sizes=['1366x768','1024x710','962x660','844x342','844x390','568x272','720x900','390x844','360x650','320x480','320x520'];
test('Salon · les deux commandes et les scripts sont reliés',()=>{
 assert.equal(ids.length,80);
 assert.equal(new Set(ids).size,80);
 assert.ok(html.includes('src="battle-elevation.js"'));
 assert.ok(html.indexOf('src="battle-elevation.js"')<html.indexOf('src="veilbreak.js"'));
 const modes=[...html.matchAll(/data-motion="(\w+)"/g)].map(m=>m[1]);
 assert.deepEqual(modes,['walk','sprint','jump','specialDown','light','low','defense','cadence']);
});
for(const fallback of [false,true]){
 const filename=fallback?'fallback.json':'checks.json';
 test('Salon · '+filename+' · écran, tenues et dessins',()=>{
  const report=read(resolve(import.meta.dirname,filename));
  for(const name of ['motion-room.js','motion-room.css'])assert.equal(report.sha256[name],digest(name),name);
  assert.equal(report.fallback,fallback);
  assert.deepEqual(report.errors,[]);
  const modes=fallback?['walk','jump','cadence']:['walk','jump','sprint','cadence'];
  assert.equal(report.layouts.length,modes.length*sizes.length);
  for(const mode of modes){
   const rendered=report.layouts.filter(r=>r[2]===mode).map(r=>r[0]+'x'+r[1]);
   assert.deepEqual(rendered,sizes);
  }
  assert.deepEqual(Object.keys(report.actors).sort(),ids);
  let count=0;
  for(const id of ids){
   const {jump,sprint}=report.actors[id];
   assert.equal(jump.length,fallback?3:5,id);
   if(fallback)assert.equal(sprint,undefined,id);else assert.equal(sprint.length,3,id);
   const pixels=jump.concat(sprint||[]);
   assert.ok(pixels.every(n=>Number.isInteger(n)&&n>500&&n<=156*192),id);
   count+=pixels.length;
  }
  assert.equal(count,report.poses);
  assert.equal(count,fallback?240:640);
 });
 test('Salon · '+filename+' · retour au même point après 40 instants',()=>{
  const {ticks,hz,feet,maxDeviation}=read(resolve(import.meta.dirname,filename)).cycle;
  assert.equal(ticks,40);
  assert.equal(hz,60);
  assert.ok(Number.isFinite(maxDeviation)&&maxDeviation>=0&&maxDeviation<.01);
  assert.equal(feet.length,ticks+1);
  assert.equal(feet[0],feet[ticks]);
  assert.ok(feet.every(y=>Number.isFinite(y)&&y>0&&y<=1300*.95+.01));
  const at=t=>feet[(t+(fallback?33:0))%40];
  assert.ok(at(17)<at(9)&&at(17)<at(26));
  assert.ok(at(34)-at(17)>300);
  for(const t of [34,35,36,37])assert.ok(Math.abs(at(t)-1300*.95)<.01);
 });
}
