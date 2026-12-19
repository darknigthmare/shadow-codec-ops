/* Index whole source PNGs. All dimensions and anchor coordinates refer to
 * original pixels. No crops, scales or reflected copies are baked in. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sharp = require('sharp');
const sources = require('./sources.json');
const hash = (data,algo='sha256') => createHash(algo).update(data).digest('hex');
const write = process.argv.includes('--write');
function emit(file, data) {
  if (write) {
    fs.writeFileSync(file+'.tmp',data);
    fs.renameSync(file+'.tmp',file);
  } else assert.equal(fs.readFileSync(file,'utf8'),data,file);
}
function anchors(data,w,h) {
  let top=h, bottom=0, left=w, right=0;
  const midlines=[];
  for(let y=0;y<h;y++) {
    const line=[];
    for(let x=0;x<w;x++) {
      if(data[(y*w+x)*4+3]<16)continue;
      top=Math.min(top,y);bottom=y+1;
      left=Math.min(left,x);right=Math.max(right,x+1);
      line.push(x+0.5);
    }
    if(line.length>3)midlines.push([y,line[line.length>>1]]);
  }
  const band=(a,b)=>midlines.filter(([y])=>y>=top+(bottom-top)*a && y<top+(bottom-top)*b)
    .map(pair=>pair[1]).sort((a,b)=>a-b);
  assert.ok(bottom-top>450 && right-left>100);
  const torso=band(.42,.58);
  assert.ok(torso.length>45);
  const center=torso[torso.length>>1];
  return {pivot:[center/w,bottom/h],previewDatumX:center,previewStatureBounds:{left,top,right,bottom}};
}
async function run(){
  const poses=[],pages=[];
  for(const r of sources){
    const {uid,id,name,era,origin,label,family,sha256,facing,scale}=r;
    const file=r.path.replace(/^public\/cqc\//,'');
    assert.match(file,/^assets\/p(60|61|64|67|69)\/[a-z0-9-]+\.png$/);
    assert.ok(facing===1||facing===-1);
    const bytes=fs.readFileSync(r.path);
    assert.equal(hash(bytes),sha256);
    assert.equal(hash(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1'),r.blob);
    const {data,info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
    const {width:w,height:h,channels}=info;
    assert.equal(channels,4);
    const geometry=anchors(data,w,h);
    pages.push({file,sha256,width:w,height:h,bytes:bytes.length,count:1});
    poses.push({uid,id,family,origin,label,name,incarnation:era,w,h,facing,scale,...geometry,
      x:0,y:0,file,sha256,rgba:hash(data)});
  }
  const count=poses.length,unique=new Set(poses.map(o=>o.rgba)).size;
  assert.equal(unique,count);
  assert.equal(new Set(poses.map(o=>o.uid+':'+o.id)).size,count);
  emit(path.join(__dirname,'dossiers-proof.json'),JSON.stringify({unique,count,pages,poses})+'\n');
  const rows=poses.map(({rgba,...row})=>JSON.stringify(row));
  emit('public/cqc/src/cqc-dossiers-pages.js','/* CQC · poses documentées, PNG natifs */\nwindow.CQC_DOSSIERS_PAGES = [\n'+rows.join(',\n')+'\n];\n');
  console.log(count,'poses,',unique,'distinct PNGs');
}
run().catch(err=>{console.error(err);process.exitCode=1});
