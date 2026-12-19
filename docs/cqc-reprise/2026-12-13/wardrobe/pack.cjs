/* Copy the supplied CQC poses without editing, interpolation or resampling.
 * Capture an independent pixel digest before packing, compare the whole page
 * after PNG decoding, then check the stored data against that receipt. */
const fs = require('node:fs'), cp = require('node:child_process'), path = require('node:path');
const assert = require('node:assert/strict'), {createHash} = require('node:crypto');
const sharp = require('sharp');
sharp.cache(false); sharp.concurrency(1);
const digest = data => createHash('sha256').update(data).digest('hex');
const input = file => JSON.parse(fs.readFileSync(path.join(__dirname,file+'.json')));
const cqc = 'public/cqc/', group=process.argv[2], write=process.argv.includes('--write');
assert.ok(['oc','of','atelier','gala','complement','restauration','portraits','collection'].includes(group));
const folderForGroup = {complement:'../complements', restauration:'../restitution', portraits:'../portraits', collection:'../collection'}[group];
const records=input(folderForGroup ? folderForGroup+'/sources' : group);
const target=path.join(__dirname, folderForGroup || '.',group+'-proof.json');
const git = (args, opts={})=>cp.execFileSync('git',['--no-lazy-fetch',...args],{maxBuffer:24e6,...opts});
const sources = [...new Set(records.filter(o=>!o.wholePage).map(o=>o.blob))];
assert.ok(sources.every(o=>/^[a-f0-9]{40}$/.test(o)));
const missing = git(['cat-file','--batch-check'], {input:sources.join('\n')+'\n'}).toString().trim().split('\n')
  .filter(line=>line.endsWith(' missing')).map(line=>line.split(' ')[0]);
const cache=process.env.CQC_BLOB_CACHE;
if(missing.length){
  if(!cache) throw Error('CQC_BLOB_CACHE must point to a fresh temporary directory');
  fs.mkdirSync(cache,{recursive:true});assert.equal(fs.readdirSync(cache).length,0);
  git(['init','--bare','-q',cache]);
  git(['--git-dir='+cache,'-c','gc.auto=0','fetch','--no-write-fetch-head','--no-tags','--quiet',git(['remote','get-url','origin']).toString().trim(),...missing]);
}
function inside(points,x,y){
  if(!points)return true;
  let on=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i], [c,d]=points[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)on=!on;
  }
  return on;
}
function measure(o,data,info){
  const {uid,id,family,origin,label,name,era,rect,pivot,clipPolygon,scale}=o;
  const [x,y,w,h]=rect, sample=Buffer.alloc(w*h*4);
  assert.ok(x>=0&&y>=0&&x+w<=info.width&&y+h<=info.height,uid+':'+id);
  const lines=[];let left=w,right=0,top=h,bottom=0;
  for(let j=0;j<h;j++){
    const start=((j+y)*info.width+x)*4;
    data.copy(sample,j*w*4,start,start+w*4);
    const line=[];
    for(let i=0;i<w;i++){
      if(sample[(j*w+i)*4+3]<16||!inside(clipPolygon,(i+.5)/w,(j+.5)/h))continue;
      left=Math.min(i,left);right=Math.max(i+1,right);top=Math.min(j,top);bottom=j+1;
      line.push(i+.5);
    }
    if(line.length>2)lines.push([j,line[line.length>>1]]);
  }
  const mid=lines.filter(([j])=>j>=top+.47*(bottom-top)&&j<top+.65*(bottom-top)).map(line=>line[1]).sort((a,b)=>a-b);
  assert.ok(mid.length>3 && right-left>24 && bottom-top>45,uid+':'+id);
  const row={uid,id,family,origin,label,name,incarnation:era,w,h,pivot,clipPolygon,scale,
    previewDatumX:mid[mid.length>>1],previewStatureBounds:{left,top,right,bottom}};
  return {row,sample,rgba:digest(sample)};
}
async function main(){
  const all=[], sprites=new Map(), pages=[];
  for(const blob of sources){
    const items=records.filter(o=>o.blob===blob);
    const bytes=git([...(missing.includes(blob)?['--git-dir='+cache]:[]),'cat-file','blob',blob]);
    const hash=digest(bytes);
    const {info,data}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.channels,4);
    for(const o of items){
      assert.equal(o.sha256,hash);
      const item=measure(o,data,info);
      if(sprites.has(item.rgba))item.alias=sprites.get(item.rgba);
      else sprites.set(item.rgba,item);
      all.push(item);
    }
  }
  // A newly drawn single PNG can also be its own lossless page. Its
  // hash is checked before indexing and it never enters the shelf packer.
  const standalone=[];
  for (const o of records.filter(o=>o.wholePage)) {
    assert.equal(o.path,cqc+'assets/wardrobe-archive/'+group+'-000.png');
    assert.equal(standalone.length,0);
    const bytes=fs.readFileSync(o.path);
    const sha256=digest(bytes);
    assert.equal(sha256,o.sha256);
    const {info,data}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.deepEqual(o.rect,[0,0,info.width,info.height]);
    const item=measure(o,data,info),file=o.path.slice(cqc.length);
    assert.ok(!sprites.has(item.rgba));
    Object.assign(item.row,{file,x:0,y:0,sha256});
    all.push(item);
    standalone.push({file,sha256,width:info.width,height:info.height,bytes:bytes.length,count:1,wholePage:true});
  }
  const key=a=>a.row.uid+':'+a.row.id;
  assert.equal(new Set(all.map(key)).size,records.length);
  const stable=(a,b)=>key(a)<key(b)?-1:1;
  const rows=[...sprites.values()].sort((a,b)=>b.row.h-a.row.h||b.row.w-a.row.w||stable(a,b));
  const size=['portraits','collection'].includes(group)?2048:1600,gap=4;
  for(const item of rows){
    const {w,h}=item.row;
    let page=pages.at(-1),s=page?.shelves.find(r=>h<=r.h&&r.x+w+gap<=size);
    if(!s){
      if(!page||page.h+h+gap>size){page={w:0,h:gap,contents:[],shelves:[]};pages.push(page);}
      s={x:gap,y:page.h,h};page.shelves.push(s);page.h+=h+gap;
    }
    assert.ok(s.x+w+gap<=size&&page.h<=size);
    Object.assign(item.row,{x:s.x,y:s.y});s.x+=w+gap;page.w=Math.max(s.x,page.w);page.contents.push(item);
  }
  const folder='assets/wardrobe-archive';
  if(write)fs.mkdirSync(cqc+folder,{recursive:true});
  async function render(page,index){
    const data=Buffer.alloc(page.w*page.h*4);
    for(const {row:{x,y,w,h},sample} of page.contents){
      for(let j=0;j<h;j++)sample.copy(data,((j+y)*page.w+x)*4,j*w*4,(j+1)*w*4);
    }
    const file=folder+'/'+group+'-'+String(index+1).padStart(3,'0')+'.png';
    const bytes=write?await sharp(data,{raw:{width:page.w,height:page.h,channels:4}}).png({compressionLevel:8,adaptiveFiltering:true}).toBuffer():fs.readFileSync(cqc+file);
    const unpacked=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(unpacked.info.width,page.w);assert.equal(unpacked.info.height,page.h);
    assert.ok(unpacked.data.equals(data),file);
    if(write)fs.writeFileSync(cqc+file,bytes);
    const sha256=digest(bytes);
    for(const {row} of page.contents)Object.assign(row,{file,sha256});
    return {file,sha256,width:page.w,height:page.h,bytes:bytes.length,count:page.contents.length};
  }
  const manifest=standalone.slice();
  for(let i=0;i<pages.length;i+=3)manifest.push(...await Promise.all(pages.slice(i,i+3).map((page,n)=>render(page,i+n))));
  for(const item of all)if(item.alias){
    const {x,y,file,sha256}=item.alias.row;
    Object.assign(item.row,{x,y,file,sha256});
  }
  const proof=JSON.stringify({unique:sprites.size+standalone.length,count:all.length,pages:manifest,poses:all.sort(stable).map(({row,rgba})=>({...row,rgba}))})+'\n';
  if(write || process.argv.includes('--refresh-proof'))fs.writeFileSync(target,proof);else assert.equal(fs.readFileSync(target,'utf8'),proof);
  console.log(group,all.length,sprites.size+standalone.length,manifest.length,manifest.reduce((sum,p)=>sum+p.bytes,0));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
