/* Rebuild the browser index and verify every decoded RGBA rectangle. */
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const sharp=require('sharp');
sharp.cache(false);
const read=file=>JSON.parse(fs.readFileSync(__dirname+'/'+file+'.json'));
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const extra=process.argv.includes('--collection')?'collection':process.argv.includes('--portraits')?'portraits':process.argv.includes('--restauration')?'restauration':process.argv.includes('--complement')?'complement':null;
const location={complement:'../complements/',restauration:'../restitution/',portraits:'../portraits/',collection:'../collection/'}[extra] || '';
const base='public/cqc/', file=base+'src/cqc-'+(extra || 'wardrobe')+'-pages.js';
const groups=extra?[extra]:['of','oc','gala','atelier'];
const table=[], keys=new Set(), frames=new Set();
const full=process.argv.includes('--verify');
async function run(){
  for(const group of groups){
    const source=read(extra?location+'sources':group),proof=read(location+group+'-proof');
    const key=r=>r.uid+':'+r.id;
    assert.deepEqual(source.map(key).sort(),proof.poses.map(key).sort());
    for(const page of proof.pages){
      const bytes=fs.readFileSync(base+page.file);
      assert.equal(digest(bytes),page.sha256);
      const pixels=full && await sharp(bytes).ensureAlpha().raw().toBuffer();
      const cells=proof.poses.filter(o=>o.file===page.file);
      for(const {uid,id,sha256,x,y,w,h,rgba,pivot,previewStatureBounds:box} of cells){
        assert.ok(!keys.has(uid+':'+id));keys.add(uid+':'+id);
        if(page.wholePage){
          assert.equal(cells.length,1);
          assert.deepEqual([x,y,w,h],[0,0,page.width,page.height]);
        }else assert.ok(x>=4&&y>=4&&x+w+4<=page.width&&y+h+4<=page.height);
        assert.equal(sha256,page.sha256);
        assert.ok(pivot.every(v=>v>=0&&v<=1));
        assert.ok(box.top>=0&&box.bottom<=h&&box.left>=0&&box.right<=w);
        if(full){
          const data=Buffer.alloc(w*h*4);
          for(let j=0;j<h;j++)pixels.copy(data,j*w*4,((j+y)*page.width+x)*4,((j+y)*page.width+x+w)*4);
          assert.equal(digest(data),rgba);
        }
        frames.add(rgba);
      }
    }
    for(const {rgba,...row} of proof.poses)table.push(row);
  }
  assert.equal(keys.size,table.length);
  const js='/* CQC · archival single poses and original costumes · lazy image loading */\nwindow.CQC_'+(extra || 'wardrobe').toUpperCase()+'_PAGES = [\n'+table.map(row=>JSON.stringify(row)).join(',\n')+'\n];\n';
  if(process.argv.includes('--write'))fs.writeFileSync(file,js);
  else assert.equal(fs.readFileSync(file,'utf8'),js);
  global.window=globalThis;
  require(process.cwd()+'/'+file);
  require(process.cwd()+'/'+base+'src/cqc-zombie-archive.js');
  console.log('costumes',keys.size,'unique artwork',frames.size,'incarnations',new Set(table.map(o=>o.uid)).size);
  for(const row of table){
    const entry=global.CQC_ZOMBIE_ARCHIVE.optionFor(row.uid,row.id);
    assert.ok(entry,keyOf(row));
    assert.equal(entry.sprite.uid,row.uid);
    assert.equal(entry.sprite.actions.idle.frames[0].file,row.file);
    assert.equal(entry.provenance.originalDesign,row.origin==='invented');
  }
}
function keyOf(r){return r.uid+':'+r.id;}
run().catch(e=>{console.error(e);process.exitCode=1;});
