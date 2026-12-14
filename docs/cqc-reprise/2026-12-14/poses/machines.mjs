// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/poses/machines.mjs poses.zip contact.jpg [768] [webp|png]
// Requires Chromium, Playwright, sharp and Python 3 (standard library).
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const sharp=createRequire(import.meta.url)('sharp');
const [output,contact,edge='768',format='webp']=process.argv.slice(2);
const size=Number(edge);
assert.ok(output?.endsWith('.zip') && (!contact||contact.endsWith('.jpg')),'machines.mjs poses.zip [contact.jpg] [768] [webp|png]');
assert.ok(['webp','png'].includes(format)&&Number.isInteger(size)&&size>=128&&size<=4096);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const game='../../../../public/cqc/';
const proof=read('../rituels/p38.json');
const fenrir=read('../../2026-12-12/kinetics/archive/fenrir-runtime.json');
// Cunningham already has his own whole-body sprite in addition to the platform.
const targets=proof.appearances.filter(r=>r.composite&&!r.body);
assert.equal(targets.length,26);
assert.equal(targets.filter(r=>r.id==='original').length,24);
const files=new Map();
for(const row of targets){
  const rig=proof.rigFiles[row.rigs[1]];
  const outfit=row.currentMetadata&&read(game+row.currentMetadata).option.machineParts.cameras.find(c=>c.face===1);
  const primary=outfit?outfit.sources.map(s=>s.file):rig||fenrir.views.find(v=>v.face===1).sources.map(s=>s.file);
  if(!rig)assert.equal(row.uid,fenrir.uid);
  if(outfit)assert.equal(row.id,'retro-msx');
  assert.ok(primary.length&&primary.every(file=>row.pngs.includes(file)));
  // Retro textures can legitimately retain individual parts from the original rig.
  for(const file of new Set([...primary,...(rig||[])])){
    const sha=hash(readFileSync(new URL(game+file,import.meta.url)));
    assert.equal(proof.files[file].sha256,sha,file);
    files.set(sha,file);
  }
  row.primary=primary.map(file=>proof.files[file].sha256);
  row.retained=outfit?rig.map(file=>proof.files[file].sha256):[];
}

const sprites=[],errors=[];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const ids=new WeakMap(),decode=window.createImageBitmap.bind(window);
    window.textureHash=bitmap=>ids.get(bitmap);
    window.createImageBitmap=async (input,...args)=>{
      const bitmap=await decode(input,...args);
      if(input instanceof Blob){
        const id=await crypto.subtle.digest('SHA-256',await input.arrayBuffer());
        ids.set(bitmap,Array.from(new Uint8Array(id),v=>v.toString(16).padStart(2,'0')).join(''));
      }
      return bitmap;
    };
  });
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_RITUELS_MATCH&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const current=await page.evaluate(()=>__CQC055Versus.fighters.filter(f=>
    CQC_PASS18_MACHINES.hasComposite(f)&&!CQC_COMBAT_SPRITES.getPlayableEntry(f.uid,f)).map(f=>f.uid));
  assert.deepEqual(current.sort(),targets.filter(t=>t.id==='original').map(t=>t.uid).sort());
  for(const {uid,id,primary,retained} of targets){
    if(process.env.CQC_VERBOSE)console.log(uid,id);
    const sample=await page.evaluate(async({uid,id,side})=>{
      const actor={...__CQC055Versus.fighters.find(f=>f.uid===uid),costume:id};
      const machines=CQC_PASS18_MACHINES,face=1;
      if(!actor.name||!machines.hasComposite(actor)||!await machines.whenReadyComposite(actor,{face}))
        throw Error('Assemblage inaccessible '+uid);
      const canvas=document.createElement('canvas'),margin=Math.ceil(side/5);
      canvas.width=canvas.height=side+2*margin;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const draw=ctx.drawImage.bind(ctx),textures=new Set();
      ctx.drawImage=function(image,...rect){
        textures.add(window.textureHash(image));
        return draw(image,...rect);
      };
      const box={x:margin,y:margin,width:side,height:side,padding:0};
      const pose={action:'idle',frame:0,time:0};
      if(!CQC_RITUELS_MATCH.drawMachineFitted(ctx,actor,box,face,pose))throw Error('Rendu incomplet '+uid);
      const {width:w,height:h}=canvas,pixels=ctx.getImageData(0,0,w,h).data;
      let l=w,r=0,t=h,b=0;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
        const x=(i>>2)%w,y=Math.floor((i>>2)/w);
        l=Math.min(x,l);r=Math.max(r,x);t=Math.min(y,t);b=Math.max(y,b);
      }
      if(!(l>1&&t>1&&r<w-2&&b<h-2&&r>l&&b>t))throw Error('Cadrage invalide '+uid);
      const cut=document.createElement('canvas');
      cut.width=r-l+1;cut.height=b-t+1;
      cut.getContext('2d').drawImage(canvas,-l,-t);
      machines.dispose();
      return {name:actor.name,episode:actor.ep,textures:Array.from(textures),png:cut.toDataURL().split(',')[1]};
    },{uid,id,side:Math.ceil(size*1.25)});
    assert.ok(sample.textures.some(id=>primary.includes(id)),uid+' '+id);
    assert.ok(sample.textures.every(id=>primary.includes(id)||retained.includes(id)),uid+' texture');
    const pad=Math.ceil(size/32),extent=size-2*pad;
    const image=sharp(Buffer.from(sample.png,'base64')).resize(extent,extent,{fit:'contain',background:'#00000000',
      position:'bottom',kernel:sharp.kernel.lanczos3}).extend({top:pad,bottom:pad,right:pad,left:pad,background:'#00000000'});
    const bytes=await (format==='png'?image.png():image.webp({quality:92,alphaQuality:100,effort:5})).toBuffer();
    const {info,data}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
    assert.equal(info.channels,4);
    assert.equal(info.width,size);
    assert.equal(info.height,size);
    let alpha=0,left=size,top=size,right=0,bottom=0;
    for(let i=3;i<data.length;i+=4)if(data[i]){
      const x=(i>>2)%info.width,y=Math.floor((i>>2)/info.width);
      left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
      if(data[i]>=64)alpha++;
    }
    assert.ok(alpha>size*size*.01,uid);
    assert.ok(left>=pad&&top>=pad&&right<size-pad&&bottom<size-pad,uid);
    const bounds=[left,top,right-left+1,bottom-top+1];
    sprites.push({uid,id,name:sample.name,episode:sample.episode,file:uid+'--'+id+'.'+format,
      width:size,height:size,bounds,sha256:hash(bytes),sources:sample.textures.map(sha256=>({file:files.get(sha256),sha256})),bytes});
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}

assert.equal(new Set(sprites.map(s=>s.sha256)).size,26);
const index={action:'idle',frame:0,face:1,sprites:sprites.map(({bytes,...entry})=>entry)};
const zip=execFileSync('python3',['-c',`
import base64, hashlib, io, json, sys, zipfile
payload=json.load(sys.stdin)
buf=io.BytesIO()
with zipfile.ZipFile(buf,'w') as archive:
    for s,encoded in zip(payload['index']['sprites'],payload['images']):
        archive.writestr(zipfile.ZipInfo(s['file']),base64.b64decode(encoded))
    archive.writestr(zipfile.ZipInfo('index.json'),json.dumps(payload['index'],ensure_ascii=False,indent=2).encode())
with zipfile.ZipFile(buf) as archive:
    assert archive.testzip() is None and len(archive.namelist())==27
    for s in json.loads(archive.read('index.json'))['sprites']:
        assert hashlib.sha256(archive.read(s['file'])).hexdigest()==s['sha256']
sys.stdout.buffer.write(buf.getvalue())
`],{input:JSON.stringify({index,images:sprites.map(s=>s.bytes.toString('base64'))}),maxBuffer:512*1024*1024});
await writeFile(output,zip);
console.log(sprites.length,'sprites',size,format,zip.length,'octets',hash(zip));
if(contact){
  const cell=272,columns=7,rows=Math.ceil(sprites.length/columns);
  const layers=[];
  for(const [i,sprite] of sprites.entries()){
    const row=Math.floor(i/columns),count=Math.min(columns,sprites.length-row*columns);
    const left=(i%columns+(columns-count)/2)*cell,top=row*cell;
    const input=await sharp(sprite.bytes).resize(cell-44).png().toBuffer();
    const name=sprite.name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const label=name+(sprite.id==='original'?'':' · RÉTRO');
    const svg='<svg width="272" height="32"><text x="136" y="21" font-family="sans-serif" font-size="'+
      Math.min(13,Math.floor(375/label.length))+'" fill="#d2ece8" text-anchor="middle">'+label+'</text></svg>';
    layers.push({input,top:top+4,left:left+22},{input:Buffer.from(svg),top:top+232,left});
  }
  await sharp({create:{width:columns*cell,height:rows*cell,channels:3,background:'#142828'}})
    .composite(layers).jpeg({quality:91}).toFile(contact);
}
