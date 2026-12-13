/* Repack the project's existing single poses, 1:1, without scaling or painting.
   Run from the repository root with Node 22+, sharp, and Git. The repository
   is a partial clone. Missing sources can be read from a temporary bare cache.
   Untrusted paths in archived metadata are never executed or fetched. */
const fs = require('node:fs'), cp = require('node:child_process'), path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sharp = require('sharp');
sharp.cache(false);
const digest = data => createHash('sha256').update(data).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const cqc = 'public/cqc/';
const p50 = read(cqc+'data/costume-archives-p50-20261210.json');
const snapshot = read(path.resolve(__dirname, '../../field/archive/catalogue.json'));
const dite=process.argv.includes('--dite');
const batch=path.resolve(__dirname,'../../../2026-12-13/dite');
const ids=dite?read(path.join(batch,'sources.json')):{};
const previous = new Set(snapshot.keys.filter(row=>row[3]==='zombie').map(row=>row[1]));
const core = process.argv.includes('--core');
const extra = new Set(['core__meryl_mgs1','core__snake_mgs2','core__ocelot_mgs2','core__venom','core__armstrong','core__vamp']);
assert.ok([...extra].every(uid=>previous.has(uid)&&!snapshot.keys.some(r=>r[0]==='core'&&r[1]===uid&&r[3]==='zombie')));
assert.ok(!dite||!core);
const z = dite?p50.entries.filter(o=>o.family==='survive'&&Object.hasOwn(ids,o.uid)):p50.entries.filter(o=>o.family==='zombie'&&(core?extra.has(o.uid):!previous.has(o.uid)));
const output = process.env.ZOMBIE_OUT || cqc;
const write = process.argv.includes('--write');
const git = (args, opts={})=>cp.execFileSync('git',['--no-lazy-fetch',...args],{maxBuffer:24e6,...opts});
assert.equal(previous.size,40);
assert.equal(z.length,dite?32:core?6:333);
assert.equal(new Set(z.map(r=>r.uid)).size,z.length);
// Seven legacy sheets have no object id in the P50 export. Pin to its source tree.
const legacy={
  core__fatman:'6730b1ae4a88ee72878a00a30cedfbbde1560f42',
  core__venom:'f3041eb187fef204d93f4226ceea41856c6c7c4a',
  core__vamp:'4d8a514ff27f2c2b5e8b10bb1266fbc456a20902',
  core__armstrong:'47d2db5ded606ce0c783f6ab571987b9af8df127',
  core__meryl_mgs1:'d34d13532155bc7f8f14fdb385f8b9231ef93106',
  core__snake_mgs2:'4b84caba7150f8b95e7add8aa40b23dd4164b635',
  core__ocelot_mgs2:'a8cc38e8eb23016053dd5abf85ebc561a0f8770b'
};
for(const o of z){
  o.source.gitBlobOID??=dite?ids[o.uid]:legacy[o.uid];
  if(dite)assert.equal(o.source.gitBlobOID,ids[o.uid]);
}
const sources = [...new Set(z.map(o=>o.source.gitBlobOID))];
assert.equal(sources.length,dite?32:core?6:330);
assert.ok(sources.every(o=>/^[a-f0-9]{40}$/.test(o)));
const missing = git(['cat-file','--batch-check'], {input:sources.join('\n')+'\n'}).toString().trim().split('\n')
  .filter(line=>line.endsWith(' missing')).map(line=>line.split(' ')[0]);
const cache = process.env.ZOMBIE_GIT_CACHE;
if (missing.length && !cache) throw Error('Provide an empty ZOMBIE_GIT_CACHE directory for the missing historical blobs');
if (missing.length) {
  fs.mkdirSync(cache, {recursive:true});
  assert.equal(fs.readdirSync(cache).length,0);
  git(['init','--bare','-q',cache]);
  git(['--git-dir='+cache,'-c','gc.auto=0','fetch','--no-write-fetch-head','--no-tags','--quiet',git(['remote','get-url','origin']).toString().trim(),...missing]);
}
const median = values=>values.sort((a,b)=>a-b)[values.length>>1];
const pixels=(source,sw,[x,y,w,h])=>{
  const data = Buffer.alloc(w*h*4);
  for(let i=0;i<h;i++) source.copy(data,i*w*4,((y+i)*sw+x)*4,((y+i)*sw+x+w)*4);
  return data;
};
async function collect(o) {
  const {uid,character:name,incarnation,source,frame} = o;
  const oid=source.gitBlobOID;
  const bytes=git([...(missing.includes(oid)?['--git-dir='+cache]:[]),'cat-file','blob',oid]);
  assert.equal(digest(bytes),source.sha256,uid);
  assert.equal(o.facing,'right');
  const {info,data}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[source.width,source.height,4]);
  let [x,y,w,h]=frame.rect;
  const [ax,ay]=[x+w*frame.pivot[0],y+h*frame.pivot[1]];
  // A 512 px cell starts two pixels below the top of this head.
  if(!dite&&uid==='roster51__mantis_tts') {y-=6;h+=6;}
  assert.ok(x>=0&&y>=0&&x+w<=info.width&&y+h<=info.height,uid);
  // A small part of an adjacent costume protrudes into an empty corner.
  // Keep the entire cell untouched and restrict that corner at draw time.
  const dog=!dite&&uid==='archive__ddog';
  // Between the boots on three old sheets the top of the next row is visible.
  const notch=!dite&&({core__vamp:[68,110,279],core__venom:[80,127,272],core__snake_mgs2:[82,116,297]})[uid];
  const alpha=(i,j)=>(dog&&i<x+14&&j<y+150)||
      (notch&&i>=x+notch[0]&&i<x+notch[1]&&j>=y+notch[2])?0:data[(j*info.width+i)*4+3];
  let left=x+w,right=x,top=y+h,bottom=y;
  const lines=[];
  for(let j=y;j<y+h;j++){
    const line=[];
    for(let i=x;i<x+w;i++) if(alpha(i,j)>=16) {
      left=Math.min(i,left);right=Math.max(i+1,right);
      top=Math.min(j,top);bottom=Math.max(j+1,bottom);
      line.push(i+.5);
    }
    if(line.length>=3)lines.push([j,line[line.length>>1]]);
  }
  assert.ok(bottom-top>100 && right-left>35,uid);
  const midpoints=lines.filter(([j])=>j>=top+.47*(bottom-top)&&j<top+.65*(bottom-top)).map(p=>p[1]);
  assert.ok(midpoints.length>3,uid);
  const datum=median(midpoints);
  const x0=dog?x:Math.max(x,Math.floor(Math.min(ax,left-5)));
  const y0=dog?y:Math.max(y,top-5);
  const x1=dog?x+w:Math.min(x+w,Math.ceil(Math.max(ax,right+5)));
  const y1=dog?y+h:Math.min(y+h,Math.ceil(Math.max(ay,bottom+5)));
  const rect=[x0,y0,x1-x0,y1-y0];
  const sample=pixels(data,info.width,rect);
  const row={uid,name,incarnation,w:rect[2],h:rect[3],pivot:[(ax-x0)/rect[2],(ay-y0)/rect[3]],
    previewDatumX:datum-x0,previewStatureBounds:{left:left-x0,top:top-y0,right:right-x0,bottom:bottom-y0}};
  if(dog)row.clipPolygon=[[14,0],[w,0],[w,h],[0,h],[0,150],[14,150]].map(([i,j])=>[i/w,j/h]);
  if(notch){
    const [a,b,c]=notch;
    assert.deepEqual(rect,frame.rect);
    row.clipPolygon=[[0,0],[w,0],[w,h],[b,h],[b,c],[a,c],[a,h],[0,h]].map(([i,j])=>[i/w,j/h]);
  }
  return {row,sample,proof:{uid,source:source.sha256,rect,rgba:digest(sample)}};
}
// Short shelves keep neighbouring cells separated even with bilinear sampling.
async function main(){
  const all=[], sprites=new Map(), pages=[];
  for(const o of z) {
    const item=await collect(o);
    const key=item.proof.rgba;
    if(sprites.has(key)) {
      const pair=[o.uid,sprites.get(key).row.uid].sort();
      assert.deepEqual(pair,['completion__augustine_eguabon','roster51__general_gb']);
      item.alias=sprites.get(key);
    }else sprites.set(key,item);
    all.push(item);
  }
  assert.equal(sprites.size,dite?32:core?6:332);
  const stable=(a,b)=>a.row.uid<b.row.uid?-1:1;
  const rows=[...sprites.values()].sort((a,b)=>b.row.h-a.row.h||b.row.w-a.row.w||stable(a,b));
  const size=1536, gap=4;
  for(const item of rows){
    const {w,h}=item.row;
    let page=pages.at(-1),s=page?.shelves.find(r=>h<=r.h&&r.x+w+gap<=size);
    if(!s){
      if(!page||page.h+h+gap>size){
        page={w:0,h:gap,contents:[],shelves:[]};pages.push(page);
      }
      s={x:gap,y:page.h,h}; page.shelves.push(s);page.h+=h+gap;
    }
    assert.ok(s.x+w+gap<=size && page.h<=size);
    Object.assign(item.row,{x:s.x,y:s.y});
    s.x+=w+gap;page.w=Math.max(s.x,page.w);page.contents.push(item);
  }
  const manifest=[];
  const folder=dite?'assets/dite-archive':'assets/zombie-archive';
  if(write)fs.mkdirSync(path.join(output,folder),{recursive:true});
  for(const [index,page] of pages.entries()){
    const data=Buffer.alloc(page.w*page.h*4);
    for(const {row:{x,y,w,h},sample} of page.contents){
      for(let j=0;j<h;j++)sample.copy(data,((j+y)*page.w+x)*4,j*w*4,(j+1)*w*4);
    }
    const file=folder+'/'+(core?'core':'p')+String(index+1).padStart(2,'0')+'.png';
    const target=path.join(output,file);
    const bytes=write?await sharp(data,{raw:{width:page.w,height:page.h,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer():fs.readFileSync(target);
    const unpacked=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(unpacked.info.width,page.w);assert.equal(unpacked.info.height,page.h);
    assert.ok(unpacked.data.equals(data),file);
    if(write)fs.writeFileSync(target,bytes);
    const sha256=digest(bytes);
    for(const {row} of page.contents)Object.assign(row,{file,sha256});
    manifest.push({file,sha256,width:page.w,height:page.h,bytes:bytes.length,count:page.contents.length});
  }
  for(const item of all)if(item.alias){
    const {x,y,file,sha256}=item.alias.row;
    Object.assign(item.row,{x,y,file,sha256});
  }
  all.sort(stable);
  const table=all.map(o=>o.row);
  const js='/* CQC · P50 · '+(dite?'Dité':'Zombie')+' */\nwindow.'+(dite?'CQC_OC_PAGES':core?'CQC_ZOMBIE_CORE_PAGES':'CQC_ZOMBIE_PAGES')+' = [\n'+table.map(o=>JSON.stringify(o)).join(',\n')+'\n];\n';
  const proof=JSON.stringify({unique:sprites.size,count:all.length,pages:manifest,poses:all.map(o=>o.proof)},null,2)+'\n';
  const out=path.join(output,dite?'src/cqc-dite-pages.js':core?'src/cqc-zombie-core-pages.js':'src/cqc-zombie-pages.js');
  const receipt=path.join(dite?batch:__dirname,core?'core-proof.json':'proof.json');
  if(write){
    fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,js);fs.writeFileSync(receipt,proof);
  }else{
    assert.equal(fs.readFileSync(out,'utf8'),js);
    assert.equal(fs.readFileSync(receipt,'utf8'),proof);
  }
  console.log(all.length,sprites.size,manifest.length,manifest.reduce((sum,p)=>sum+p.bytes,0));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
