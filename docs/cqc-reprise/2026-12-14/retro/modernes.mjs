// Export the two sprites recorded for each modern variant, in both wardrobe styles.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');

const [, , cache,dest]=process.argv;
assert(cache&&dest,'Usage: node modernes.mjs CQC_REGISTRE_CACHE fichier.html');
const load=async path=>JSON.parse(await readFile(path,'utf8'));
const root=new URL('../../../../public/cqc/',import.meta.url);
const meta=await load(join(cache,'pieces.json'));
const variants=new Map(meta.families.filter(([,id,family])=>id!=='original'&&
  (family==='nextgen'||(!family&&id==='nextgen'))));
assert.equal(variants.size,23);
const files=new Map((await load(new URL('runtime-manifest.json',root))).files.map(f=>[f.path,f.sha256]));
const poses=['idle','walk','guard','crouch','attack','hit','ko'];
const pairs=new Map();
for(const group of ['direct','archives','differe']){
  const {rows,frames,errors}=await load(join(cache,group+'.json'));
  assert.deepEqual(errors,[]);
  for(const {uid,id,name,ep,label,dirs,mirror,source} of rows){
    if(!variants.has(uid)||(id!=='original'&&id!==variants.get(uid)))continue;
    const pair=pairs.get(uid)||{uid,name,ep,style:meta.presentations[uid]};
    const key=id==='original'?'base':'alt';
    assert(!pair[key]&&dirs[0],uid);
    const images=[];
    for(const action of poses){
      const [file,stamp,[left,top,width,height],mask]=frames[dirs[0].actions[action][0]];
      const sha=stamp||files.get(file);
      assert.match(sha,/^[a-f0-9]{64}$/);
      const data=await readFile(files.get(file)===sha?new URL(file,root):join(cache,sha));
      assert.equal(createHash('sha256').update(data).digest('hex'),sha);
      let cut=sharp(data).extract({left,top,width,height}).ensureAlpha();
      if(mask?.length){
        const points=mask.map(([x,y])=>[x*width,y*height].join(',')).join(' ');
        cut=cut.composite([{input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><polygon points="'+points+'" fill="white"/></svg>'),blend:'dest-in'}]);
      }
      const {data:raw,info}=await cut.raw().toBuffer({resolveWithObject:true});
      let x0=width,y0=height,x1=0,y1=0;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        if(raw[4*(y*width+x)+3]<20)continue;
        x0=Math.min(x,x0);x1=Math.max(x+1,x1);y0=Math.min(y,y0);y1=Math.max(y+1,y1);
      }
      assert(x1>x0&&y1>y0,uid);
      const picture=sharp(raw,{raw:info}).extract({left:x0,top:y0,width:x1-x0,height:y1-y0});
      if(mirror&&source===-1)picture.flop();
      const webp=await picture.resize(196,240,{fit:'inside',kernel:'nearest',withoutEnlargement:true})
        .webp({lossless:true,effort:3}).toBuffer();
      images.push(webp.toString('base64'));
    }
    pair[key]={id,label,images};
    pairs.set(uid,pair);
  }
}
const data=[...pairs.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr'));
assert.equal(data.length,23);
assert.equal(data.filter(p=>p.style==='retro').length,11);
assert(data.every(p=>p.base&&p.alt&&p.alt.images.length===7&&p.base.images.length===7));
const html=await readFile(new URL('modernes.html.in',import.meta.url),'utf8');
await writeFile(dest,html.replace('/*MODERNES*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
console.log('Comparatif',data.length,'profils',data.length*poses.length*2,'vues');
