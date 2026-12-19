// Read the actual selection menu and compare its source rectangles, without taking screenshots.
import {strict as assert} from 'node:assert';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import { chromium,server } from '../../2026-12-12/scale/archive/local-browser.mjs';
const sharp=createRequire(import.meta.url)("sharp");
async function allOptions(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',headless:true,
      args:['--disable-component-update','--disk-cache-size=1000000']});
    const page=await browser.newPage();
    page.setDefaultTimeout(90000);
    const base='http://127.0.0.1:'+server.address().port+'/';
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    return await page.evaluate(()=>{
      const ui=CQC_NATIVE_WARDROBE_UI.createSource();
      const fighters=CQC_PORTRAITS_PAGES.map(({uid})=>{
        const original=CQC_COMBAT_SPRITES.getEntry(uid,{costume:'original'});
        const idle=original?.actions?.idle?.frames[0];
        const poses=ui.availableFor(uid).map(({id,preview})=>({id,frame:preview}));
        if(idle)poses.push({id:'original',frame:idle});
        return {uid,poses};
      });
      const rigs=CQC_MACHINE_PARTS_CATALOG.machines.filter(m=>['gekko_mgs4_ps3_2008','gekko_mgs4_right'].includes(m.id))
        .map(m=>({id:m.id,frames:m.parts.map(({source,rect})=>({
          file:m.sources.find(s=>s.id===source).file,rect
        }))}));
      return {fighters,rigs};
    });
  }finally{await browser?.close();server.close();}
}
sharp.cache(false);
const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)));
const proof=load('portraits-proof'), sources=load('sources');
const archives=['../wardrobe/of-proof','../wardrobe/oc-proof','../wardrobe/gala-proof',
  '../wardrobe/atelier-proof','../complements/complement-proof','../restitution/restauration-proof','../dite/proof']
  .flatMap(name=>load(name).poses);
const prior=new Set(archives.map(row=>row.rgba));
const expected=['core__teliko','core__snake_acid','archive__seth','roster50__sunny_mgs4','completion__gekko_mgs4'];
const p50=load('../../../../public/cqc/data/costume-archives-p50-20261210').entries;
assert.deepEqual(sources.map(s=>s.uid).sort(),expected.sort());
assert.equal(new Set(proof.poses.map(row=>row.rgba)).size,expected.length);
for(const row of sources){
  const entry=p50.find(p=>p.uid===row.uid&&p.costumeId==='original');
  assert.deepEqual([row.workId,row.p50Id,row.p52Id],['original','original','original']);
  assert.deepEqual(entry.frame,{rect:row.rect,pivot:row.pivot});
  assert.equal(row.blob,entry.source.gitBlobOID);
  assert.equal(row.sha256,entry.source.sha256);
  assert.equal(row.artistFile,entry.source.historicalImmutableURL);
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const remotes=new Set(load('../../../../public/cqc/runtime-manifest').externalReferences.entries.map(r=>r.to));
const external=[];
async function decode({file,rect:[left,top,width,height]}){
  const src=new URL('../../../../public/cqc/'+file,import.meta.url);
  // A remotely hosted sprite of a different size cannot be a pixel-for-pixel copy.
  // Do not retrieve any external resources in this local check.
  if(!existsSync(src)){
    assert.ok(remotes.has(file),'Missing local asset '+file);
    assert.ok(proof.poses.every(p=>p.w!==width||p.h!==height),'Compare external pixels for '+file);
    external.push(file);
    return null;
  }
  const rgba=await sharp(readFileSync(src)).extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
  return hash(rgba);
}
const {fighters,rigs}=await allOptions();
assert.deepEqual(fighters.map(f=>f.uid).sort(),expected);
const fresh=new Set(proof.poses.map(row=>row.rgba));
for(const digest of fresh)assert.ok(!prior.has(digest),'Previously packed image '+digest);
let otherPoses=0,parts=0;
for(const {uid,poses} of fighters){
  const row=proof.poses.find(p=>p.uid===uid);
  assert.equal(poses.filter(o=>o.id===row.id).length,1);
  if(uid!=='completion__gekko_mgs4')assert.ok(poses.some(o=>o.id==='original'));
  for(const {id,frame} of poses){
    const digest=await decode(frame);
    if(id===row.id){
      assert.equal(frame.file,row.file);
      assert.deepEqual(frame.rect,[row.x,row.y,row.w,row.h]);
      assert.equal(digest,row.rgba);
    }else{
      assert.ok(!fresh.has(digest),uid+' duplicate of '+id);
      otherPoses++;
    }
  }
}
// The original GEKKO has two articulated views instead of a single idle frame.
assert.equal(rigs.length,2);
for(const {id,frames} of rigs){
  assert.ok(frames.length);
  for(const frame of frames){
    assert.ok(!fresh.has(await decode(frame)),'Duplicate GEKKO part in '+id);
    parts++;
  }
}
console.log(JSON.stringify({portraits:fresh.size,priorArchiveRows:archives.length,otherPoses,parts,external}));
