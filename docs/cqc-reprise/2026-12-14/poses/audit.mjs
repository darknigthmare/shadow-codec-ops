// Run from the repository with TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/poses/audit.mjs
// Each session reads the actual menus, then checks the first frame in both directions.
// --write updates audit.json. A reusable CQC_REGISTRE_CACHE can hold the verified remote bytes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const root=resolve(import.meta.dirname,'../../../..');
const report=join(import.meta.dirname,'audit.json');
const assets=join(root,'public/cqc');
const sha256=data=>createHash('sha256').update(data).digest('hex');
const remote='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const map=JSON.parse(await readFile(new URL('../../2026-12-12/field/archive/sources.json',import.meta.url)));
const urls=new Map(map.filter(([m])=>m==='versus').map(([,,,k,hash])=>[remote+k,hash]));
const step=54;
function run(command,...args){
  const child=spawnSync(command,args,{stdio:'inherit'});
  if(child.error)throw child.error;
  assert.equal(child.status,0,command+' '+(child.signal||''));
}

async function capture(cache,mode,offset,limit){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try{
   browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disk-cache-size=1000000']});
   const page=await browser.newPage();
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',e=>{if(e.text().startsWith('idle-qa'))console.log(mode,offset,e.text())});
   await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)});
   await page.route('https://**/*',async r=>{
    const url=r.request().url(),sha=urls.get(url);
    if(!sha)return r.abort();
    await r.fulfill({path:join(cache,sha),headers:{'Access-Control-Allow-Origin':'*'},contentType:url.endsWith('.png')?'image/png':'application/json'});
   });
   await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:180000});
   await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:180000});
   const data=await page.evaluate(async({mode,offset,limit})=>{
    const V=window.__CQC055Versus,S=CQC_COMBAT_SPRITES,M=CQC_PASS18_MACHINES;
    const ui=CQC_NATIVE_WARDROBE_UI.createSource(),lib=CQC_NATIVE_WARDROBE;
    const options=[];
    for(const f of V.fighters){
     const uid=f.uid,menu=CQC_COSTUMES_PASS17.optionsFor(uid),dialog=ui.availableFor(uid);
     const merged=new Map([...menu,...dialog].map(opt=>[opt.id,opt]));
     if(!merged.has('original'))throw Error('Missing original '+uid);
     for(const [id,o] of merged){
      const type=lib.known(uid,id)?'differe':CQC_ZOMBIE_ARCHIVE.optionFor(uid,id)?'archives':'direct';
      if(type!==mode)continue;
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(f,0,id);
      if(actor.uid!==uid||(actor.costume||'original')!==id)throw Error('Wrong actor '+uid+'/'+id);
      options.push({f:actor,id,label:o.label,menu:menu.some(t=>t.id===id),dialog:dialog.some(t=>t.id===id)});
     }
    }
    const canv=document.createElement('canvas'),ctx=canv.getContext('2d',{willReadFrequently:true});
    const native=ctx.drawImage.bind(ctx);
    let draws=0;
    ctx.drawImage=function(image,...rest){
     if(image?.naturalWidth||image?.width)draws++;
     return native(image,...rest);
    }
    const sample=async(f,id,e,rig,face)=>{
     const uid=f.uid;
     const opts={costume:id,action:'idle',face};
     if(e&&!(await S.whenReady(uid,opts)))throw Error('Source unavailable '+face);
     if(rig&&(!(await M.whenReadyComposite(uid,{face}))||!(await M.whenReadyComposite(f,{face}))))throw Error('Parts unavailable '+face);
     const entry=e&&(e.oppositeActions&&face!==e.facing?{...e,actions:e.oppositeActions}:e);
     const selected=entry&&S.selectFrame(entry,{time:0});
     if(entry&&(!selected?.frame||selected.action!=='idle'||!entry.actions.idle.frames.includes(selected.frame)))throw Error('Invalid idle '+face);
     const frame=selected?.frame;
     const source=frame?[frame.file,frame.sha256,frame.rect]:null;
     const records=entry?.actions.idle.frames.map(r=>[r.file,r.sha256,r.rect])||[];
     for(const large of [false,true]){
      // The test surface grows to fit large actors without changing their scale.
      const w=large?2688:800,h=large?1632:500,x=w/2,y=large?1320:420;
      if(canv.width!==w||canv.height!==h){canv.width=w;canv.height=h}
      ctx.resetTransform();ctx.clearRect(0,0,w,h);draws=0;
      const pose={frame:0,time:0,actionTime:0};
      const ok=rig?M.drawPlayable(ctx,f,x,y,face,1,pose):S.draw(ctx,f,x,y,face,1,pose);
      if(!ok||!draws)throw Error('No image painted '+face+' '+ok+' '+draws);
      const rgba=ctx.getImageData(0,0,w,h).data;
      let left=w,right=-1,top=h,bottom=-1,total=0;
      for(let i=3;i<rgba.length;i+=4)if(rgba[i]>=64){
       const dx=(i>>2)%w,dy=Math.floor((i>>2)/w);
       if(dx<left)left=dx;if(dx>right)right=dx;if(dy<top)top=dy;if(dy>bottom)bottom=dy;
       total++;
      }
      if(!total||left<=0||right>=w-1||top<=0||bottom>=h-1){
       if(!large)continue;
       throw Error(['Invisible or truncated',face,left,right,top,bottom,total].join(' '));
      }
      const cropped=ctx.getImageData(left,top,right-left+1,bottom-top+1).data;
      const digest=await crypto.subtle.digest('SHA-256',cropped);
      const hash=Array.from(new Uint8Array(digest),c=>c.toString(16).padStart(2,'0')).join('');
      return {face,source,records,native:draws,rect:[left-x,right-x,top-y,bottom-y],area:total,hash};
     }
    };
    const subset=options.slice(offset,limit?offset+limit:undefined);
    if(mode==='archives')subset.sort((a,b)=>S.getEntry(a.f.uid,a.f).actions.idle.frames[0].file.localeCompare(S.getEntry(b.f.uid,b.f).actions.idle.frames[0].file));
    const rows=[];
    for(const {f,id,...info} of subset){
     const {uid,name,ep}=f,row={uid,id,name,ep,...info};rows.push(row);
     try{
      if(mode==='differe')await lib.ensure(uid,id,{publish:true});
      const e=S.getPlayableEntry(uid,{costume:id}),rig=M.hasComposite(f);
      if(e?e.uid!==uid:!rig)throw Error('Missing or inconsistent record');
      row.parts=!!rig;row.sprite=!!e;
      S.retainFighters([f]);
      if(rig&&e)await S.whenReady(uid,f);
      row.faces=[];
      for(const dir of [1,-1])row.faces.push(await sample(f,id,e,rig,dir));
     }catch(error){row.error=error.message;console.log('idle-qa',uid,id,error.message)}
     if(rows.length%(mode==='differe'?18:100)===0)console.log('idle-qa',rows.length,'/',subset.length);
    }
    return {mode,offset,total:options.length,roster:V.fighters.length,rows};
   },{mode,offset,limit});
   const failed=data.rows.filter(r=>r.error);
   await writeFile(join(cache,mode+'-'+offset+'.json'),JSON.stringify({...data,errors}));
   console.log(mode,offset,data.total,'choices,',data.rows.length,'checked,',failed.length,'errors',errors.slice(0,4));
   if(failed.length||errors.length)process.exitCode=1;
  }finally{await browser?.close();server.close()}
}

// Hashes are compared within a single run, never across browser releases.
// A shared PNG is not a shared pose unless the crop is also the same.
export async function summarize(cache,batches){
  const data=[],modes={},uids=new Set(),ids=new Set(),pngs=new Map();
  const byCell=new Map(),byImage=new Map();
  const additions=[];
  const keep=(map,key,id)=>{
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(id);
  };
  const manifest=await readFile(join(assets,'src/cqc-adaptations-pages.js'),'utf8');
  const pages=JSON.parse(manifest.slice(manifest.indexOf(' = ')+3,manifest.lastIndexOf(';')));
  assert.equal(pages.length,3);
  assert.equal(new Set(pages.map(row=>row.sha256)).size,3);
  for(const {mode,offset} of batches){
    const sample=JSON.parse(await readFile(join(cache,mode+'-'+offset+'.json'),'utf8'));
    assert.equal(sample.mode,mode);
    assert.equal(sample.offset,offset);
    assert.deepEqual(sample.errors,[]);
    assert.equal(sample.roster,382);
    assert.equal(modes[mode]||0,offset);
    modes[mode]=offset+sample.rows.length;
    assert.equal(sample.rows.length,mode==='differe'?Math.min(step,sample.total-offset):sample.total);
    for(const row of sample.rows){
      const id=row.uid+'/'+row.id;
      assert(!ids.has(id),id);
      assert(!row.error,id+' '+row.error);
      assert(row.menu||row.dialog,id);
      assert(row.sprite||row.parts,id);
      assert.deepEqual(row.faces.map(p=>p.face),[1,-1],id);
      ids.add(id);
      uids.add(row.uid);
      const page=pages.find(p=>p.uid===row.uid&&p.id===row.id);
      const cells=[],images=[];
      for(const face of row.faces){
        const {rect:[l,r,t,b],area,native,source,records,hash}=face;
        assert(native>0&&area>0&&r>=l&&b>=t,id);
        assert.match(hash,/^[0-9a-f]{64}$/);
        images.push([hash,r-l+1,b-t+1]);
        if(!row.sprite){
          assert.equal(source,null);
          continue;
        }
        assert(records.length>0&&source,id);
        if(page){
          assert.equal(native,1,id);
          assert.deepEqual(records,[[page.file,page.sha256,[0,0,page.w,page.h]]],id);
          assert.deepEqual(source,records[0],id);
        }
        for(const [file,pin,[x,y,w,h]] of records){
          const local=resolve(assets,file);
          assert(local.startsWith(assets+sep)&&local.endsWith('.png'),id);
          const path=mode==='differe'&&urlsBySHA.has(pin)?join(cache,pin):local;
          if(!pngs.has(path)){
            const bytes=await readFile(path);
            assert.equal(bytes.readUInt32BE(),0x89504e47,path);
            pngs.set(path,{sha:sha256(bytes),width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
          }
          const {sha,width,height}=pngs.get(path);
          assert(!pin||pin===sha,id+' '+file);
          assert([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,id);
          if(file===source[0]&&source[2].join()===[x,y,w,h].join())cells[face.face===1?0:1]=[sha,x,y,w,h];
        }
      }
      if(row.sprite){
        assert(cells[0]&&cells[1],id);
        keep(byCell,JSON.stringify(cells),id);
      }
      keep(byImage,JSON.stringify(images),id);
      if(page)additions.push({id,file:page.file,sha256:page.sha256,boxes:row.faces.map(f=>f.rect)});
      data.push(row);
    }
  }
  assert.equal(uids.size,382);
  assert.equal(additions.length,3);
  const shared=map=>[...map.values()].filter(g=>g.length>1).map(g=>g.sort()).sort((a,b)=>a[0]<b[0]?-1:1);
  for(const group of [...shared(byImage),...shared(byCell)]){
    // Known cross-profile aliases remain separate. A second label for an
    // identical rest on the same actor is a regression.
    assert.equal(new Set(group.map(name=>name.split('/')[0])).size,group.length,group.join(' '));
    assert(!additions.some(a=>group.includes(a.id)),group.join(' '));
  }
  const summary={profiles:uids.size,choices:data.length,modes,
    sprites:data.filter(r=>r.sprite).length,partsOnly:data.filter(r=>!r.sprite).length,
    visibleSides:data.length*2,distinctFirstCellPairs:byCell.size,distinctDrawnPairs:byImage.size,
    additions,sharedFirstCells:shared(byCell),sharedDrawnPoses:shared(byImage)};
  return summary;
}
const urlsBySHA=new Set(urls.values());
async function main(){
  const scratch=await mkdtemp(join(process.env.TMPDIR||'/dev/shm','cqc-idle-'));
  const cache=process.env.CQC_REGISTRE_CACHE?resolve(process.env.CQC_REGISTRE_CACHE):scratch;
  try{
    run('python3','-B',join(import.meta.dirname,'../registre/sources.py'),cache);
    const batches=[];
    for(const mode of ['direct','archives','differe']){
      let offset=0;
      do{
        const limit=mode==='differe'?step:0;
        run(process.execPath,import.meta.filename,'--batch',cache,mode,String(offset),String(limit));
        batches.push({mode,offset});
        const {total,rows}=JSON.parse(await readFile(join(cache,mode+'-'+offset+'.json'),'utf8'));
        assert(rows.length>0&&offset+rows.length<=total);
        offset+=rows.length;
        if(offset===total)break;
      }while(mode==='differe');
    }
    const result=await summarize(cache,batches);
    if(process.argv.includes('--write'))await writeFile(report,JSON.stringify(result,null,2)+'\n');
    else assert.deepEqual(result,JSON.parse(await readFile(report,'utf8')));
    console.log(result.choices,'tenues,',result.visibleSides,'vues au repos,',result.distinctDrawnPairs,'paires de rendus distinctes.');
  }finally{await rm(scratch,{recursive:true,force:true})}
}
if(process.argv[2]==='--batch'){
  const [cache,mode,offset,limit]=process.argv.slice(3);
  assert(['direct','archives','differe'].includes(mode));
  assert([offset,limit].every(v=>/^\d+$/.test(v)));
  await capture(cache,mode,Number(offset),Number(limit));
}else if(resolve(process.argv[1]||'.')===import.meta.filename)await main();
