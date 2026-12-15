// Rebuild the offline viewer from the same verified PNGs and pose rectangles as Versus.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {groups as flux} from '../flux/choix.mjs';
import {groups as eclat} from './choix.mjs';

if(!process.argv[2])throw Error('Indiquer un nouveau dossier de sortie.');
const out=resolve(process.argv[2]);
const runtime=new URL('../../../../public/cqc/',import.meta.url);
const ctx={window:{}};
runInNewContext(await readFile(new URL('src/cqc-releve-actions.js',runtime),'utf8'),ctx);
const pages=[];
const names={walk:'Pas',guard:'Garde',crouch:'Flexion',attack:'Attaque',hit:'Impact',ko:'K.-O.',
  light:'Frappe légère',heavy:'Frappe lourde',special:'Spéciale',specialDown:'Spéciale basse',
  super:'Super',specialBack:'Déviation'};
for(const [series,groups,rows] of [['Flux',flux,ctx.window.CQC_FLUX_ACTIONS],['Éclat',eclat,ctx.window.CQC_ECLAT_ACTIONS]]){
  let index=0;
  for(const [actor,,,,,looks] of groups)for(const [costume] of looks){
    const {uid,id,sheet}=rows[index++];
    const filename=basename(sheet.file);
    assert.equal(sheet.file,'assets/wardrobe-archive/'+filename);
    const bytes=await readFile(new URL(sheet.file,runtime));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sheet.sha256);
    assert.equal(Object.keys(sheet.cells).length,6);
    pages.push({series,actor,costume,uid,id,...sheet,file:'planches/'+filename,bytes});
  }
  assert.equal(index,rows.length);
}
assert.equal(new Set(pages.map(p=>p.sha256)).size,32);
await mkdir(out);
await mkdir(resolve(out,'planches'));
for(const page of pages){
  await writeFile(resolve(out,page.file),page.bytes);
  delete page.bytes;
}
const template=await readFile(new URL('galerie.html',import.meta.url),'utf8');
const data=JSON.stringify({names,pages}).replaceAll('<','\\u003c');
await writeFile(resolve(out,'planches.json'),data+'\n');
await writeFile(resolve(out,'Galerie.html'),template.replace('/* GALLERY */null',()=>data));
