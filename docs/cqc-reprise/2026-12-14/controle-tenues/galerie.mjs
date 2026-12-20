// Rebuild the offline viewer from the same verified PNGs and pose rectangles as Versus.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';

export async function buildGallery(out,collections,expected,initial=0){
  if(!out)throw Error('Indiquer un nouveau dossier de sortie.');
  const runtime=new URL('../../../../public/cqc/',import.meta.url);
  const ctx={window:{}};
  runInNewContext(await readFile(new URL('src/cqc-releve-actions.js',runtime),'utf8'),ctx);
  const pages=[];
  const names={walk:'Pas',guard:'Garde',crouch:'Flexion',attack:'Attaque',hit:'Impact',ko:'K.-O.',
    light:'Frappe légère',heavy:'Frappe lourde',special:'Spéciale',specialDown:'Spéciale basse',
    super:'Super',specialBack:'Déviation'};
  for(const {series,groups,catalog,first=0} of collections){
    const count=groups.reduce((sum,g)=>sum+g[5].length,0);
    const rows=ctx.window[catalog].slice(first,first+count);
    let index=0;
    for(const [name,episode,,,,looks,family] of groups)for(const [costume,,,number] of looks){
      const actor=family?name+' · '+family:groups.filter(g=>g[0]===name).length>1?name+' · '+episode:name;
      const {uid,id,sheet}=rows[number??index];
      index++;
      const filename=basename(sheet.file);
      assert.equal(sheet.file,'assets/wardrobe-archive/'+filename);
      const bytes=await readFile(new URL(sheet.file,runtime));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),sheet.sha256);
      assert.equal(Object.keys(sheet.cells).length,6);
      pages.push({series,actor,costume,family,uid,id,...sheet,file:'planches/'+filename,bytes});
    }
    assert.equal(index,rows.length);
  }
  assert.equal(new Set(pages.map(p=>p.sha256)).size,expected);
  await mkdir(resolve(out));
  await mkdir(resolve(out,'planches'));
  for(const page of pages){
    await writeFile(resolve(out,page.file),page.bytes);
    delete page.bytes;
  }
  const template=await readFile(new URL('galerie.html',import.meta.url),'utf8');
  const data=JSON.stringify({names,pages,initial}).replaceAll('<','\\u003c');
  await writeFile(resolve(out,'planches.json'),data+'\n');
  await writeFile(resolve(out,'Galerie.html'),template.replace('/* GALLERY */null',()=>data));
}
