// Run from anywhere. Only the requested, standalone HTML is written.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {extname} from 'node:path';
import assert from 'node:assert/strict';
const output=process.argv[2];
if(!output||extname(output).toLowerCase()!=='.html')throw Error('Indiquez le chemin de sortie du fichier HTML.');
const base=new URL('../../../../../public/cqc/',import.meta.url);
const read=file=>readFile(new URL(file,base));
const source=async name=>(await read('originals/veilbreak/battle-'+name)).toString();
const {fighters,bosses}=JSON.parse(await read('data/veilbreak-content.json'));
const paths=new Set();
function actor({id,name,realName,portrait,accent,visual,neutralisations,story}){
  paths.add(portrait);
  const actions=neutralisations?.map(({id,name,imageAsset})=>{
    paths.add(imageAsset);
    return {id,name,imageAsset};
  });
  return {id,name,realName,portrait,accent,visual:{kind:visual.kind},neutralisations:actions,rival:story?.rival?.fighter_id};
}
const agents=fighters.map(actor),machine=actor(bosses.find(m=>m.id==='vb_boss_stilt_04'));
assert.equal(agents.length,10);
for(const a of agents){
  assert.equal(a.neutralisations.length,3,a.id);
  assert.ok(agents.some(b=>b!==a&&a.rival===b.id),a.id);
}
assert.equal(machine.visual.kind,'machine');
assert.equal(paths.size,41);
const art={};
for(const name of paths){
  const image=await read(name);
  assert.equal(image.toString('ascii',8,12),'WEBP',name);
  art[name]='data:image/webp;base64,'+image.toString('base64');
}
const template=await readFile(new URL('player.html',import.meta.url),'utf8');
const parts={
  style:await source('finale.css'),audio:await source('audio.js'),finale:await source('finale.js'),
  archive:JSON.stringify({agents,machine,art}).replaceAll('<','\\u003c')
};
const html=template.replace(/\[\[(style|audio|finale|archive)\]\]/g,(_,name)=>parts[name]);
await writeFile(output,html);
console.log(output,Buffer.byteLength(html),'octets',createHash('sha256').update(html).digest('hex'));
