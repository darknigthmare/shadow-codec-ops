// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/rituels/repli.mjs
// An optional --catalog run checks the supplied sheets before connecting any poses.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const catalogue=process.argv.includes('--catalog');
const root=new URL('../../../../public/cqc/',import.meta.url);
const audit=JSON.parse(readFileSync(new URL('p38.json',import.meta.url),'utf8'));
const uids=['core__snake','core__viper','core__runner_mg2','core__ninja_mg2','core__redblaster_mg2','core__jungle_evil'];
const sources={};
for(const uid of uids)for(const dir of ['left','right']){
  const file='assets/combat-costumes-pass17/'+uid+'/'+dir+'-v1.png';
  assert(audit.files[file]?.verified,'P38 absent '+file);
  const sha=createHash('sha256').update(readFileSync(new URL(file,root))).digest('hex');
  assert.equal(sha,audit.files[file].sha256,file);
  sources[file]=sha;
}
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html',
    {waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_RITUELS_MATCH&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  const report=await page.evaluate(async({uids,sources,catalogue})=>{
    const S=window.CQC_COMBAT_SPRITES,V=window.__CQC055Versus,R=window.CQC_RITUELS_MATCH;
    const events=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
    const cv=document.createElement('canvas');cv.width=600;cv.height=480;
    const c=cv.getContext('2d',{willReadFrequently:true}),native=c.drawImage.bind(c);
    const rejected=[],results=[],pictures=new Map(),visuals=new Map();
    let expected=null,seen=0,frames=0;
    // Capture the rendered atlas URL and source rectangle, not only the declared action.
    c.drawImage=(image,...args)=>{
      if(image.src){
        const file=new URL(image.src).pathname.slice(1);
        const cell=file+'#'+args.slice(0,4);
        if(expected!==cell)throw Error('Autre costume ou case '+cell+' au lieu de '+expected);
        seen++;pictures.set(file,image);
      }
      native(image,...args);
    };
    async function fingerprint(tile){
      const key=tile.file+'#'+tile.rect;
      if(!visuals.has(key)){
        const [x,y,w,h]=tile.rect,src=pictures.get(tile.file);
        const scratch=document.createElement('canvas');scratch.width=w;scratch.height=h;
        const g=scratch.getContext('2d',{willReadFrequently:true});g.drawImage(src,x,y,w,h,0,0,w,h);
        const data=g.getImageData(0,0,w,h).data;
        let l=w,t=h,r=-1,b=-1;
        for(let i=3;i<data.length;i+=4)if(data[i]){
          const z=(i-3)/4,px=z%w,py=Math.floor(z/w);
          l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);
        }
        if(r<l)throw Error('Cellule vide '+key);
        const visible=g.getImageData(l,t,r-l+1,b-t+1);
        const hash=await crypto.subtle.digest('SHA-256',visible.data);
        visuals.set(key,visible.width+'x'+visible.height+':'+Array.from(new Uint8Array(hash)).join('.'));
      }
      return visuals.get(key);
    }
    for(const uid of uids){
      const base=V.fighters.find(f=>f.uid===uid),f=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(base,0,'nextgen');
      if(f?.uid!==uid||f.costume!=='nextgen')throw Error('Sélection '+uid);
      const entry=S.getEntry(uid,f);
      if(!entry||entry.uid!==uid||entry===S.getEntry(uid)||entry.mirror||!entry.oppositeActions)throw Error('Catalogue '+uid);
      if(!await S.whenReady(uid,f))throw Error('Décodage '+uid);
      for(const face of [1,-1]){
        const dir=face===1?'right':'left',name=uid+' '+dir;
        const file='assets/combat-costumes-pass17/'+uid+'/'+dir+'-v1.png';
        const directional=face===entry.facing?entry:{...entry,actions:entry.oppositeActions};
        const row={uid,dir,eligible:R.eligible(f,face),counts:{},ko:[],duplicates:[]};results.push(row);
        const names=new Map();
        const sample=pose=>{
          const {action,requested,frame}=S.selectFrame(directional,pose);
          if(action!==requested||!directional.actions[action]?.frames.includes(frame)||
             frame.file!==file||frame.sha256!==sources[file])throw Error('Source non conforme '+name+' '+action);
          return {action,frame};
        };
        for(const pose of [{},{guard:true},{walk:true},{walk:true,actionTime:.16},{crouch:true},{moveSlot:'utility',animationActive:true}]){
          const {frame,action}=sample(pose);
          expected=file+'#'+frame.rect;seen=0;
          if(!S.draw(c,f,300,420,face,1,pose)||seen!==1)throw Error('Case absente '+name+' '+action);
          const hash=await fingerprint(frame),previous=names.get(hash);
          if(previous)row.duplicates.push([previous,action,frame.rect]);
          names.set(hash,action);
        }
        if(catalogue)continue;
        if(!row.eligible){rejected.push(name+' non relié');continue}
        for(const event of events){
          const changes=[],normal=new Set(),still=new Set();
          for(const reduced of [false,true])for(let age=0;age<R.durations[event];age++){
            const pose=R.pose(f,face,event,age,reduced);
            if(!pose)throw Error([name,event,age,'pose absente']);
            const {frame,action}=sample(pose);
            expected=file+'#'+frame.rect;seen=0;
            c.clearRect(0,0,600,480);
            if(!R.drawActor(c,{f,face,slot:0},300,420,1,event,age,reduced)||seen!==1)
              throw Error([name,event,age,action,'dessin absent']);
            frames++;
            const hash=await fingerprint(frame);
            (reduced?still:normal).add(hash);
            if(!reduced&&changes.at(-1)?.tile!==hash)changes.push({age,action,rect:frame.rect,tile:hash});
          }
          row.counts[event]=normal.size;
          if(normal.size<2||still.size!==1)rejected.push({name,event,normal:normal.size,reduced:still.size,
            cases:changes.map(({age,action,rect})=>({age,action,rect})),beats:R.beats(f,event)});
          if(event==='ko'){
            row.ko=changes.map(x=>x.age+' '+x.action);
            const end=sample(R.pose(f,face,'auSol',0));
            const low=new Set();
            for(const action of ['crouch','recover'])for(const tile of directional.actions[action].frames)
              low.add(await fingerprint(tile));
            const last=changes.at(-1).tile;
            if(!low.has(last)||!still.has(last)||await fingerprint(end.frame)!==last)
              rejected.push({name,event,issue:'La dernière posture basse doit tenir au résultat et en mouvement réduit',ko:row.ko});
          }
        }
      }
    }
    return {results,rejected,frames,drawnSources:pictures.size};
  },{uids,sources,catalogue});
  for(const row of report.results)console.log(row.uid,row.dir,'eligible',row.eligible,
    'cells',Object.entries(row.counts).map(([k,n])=>k+'='+n).join(' '),'KO',row.ko.join(', '),'duplicates',JSON.stringify(row.duplicates));
  console.log(JSON.stringify({frames:report.frames,drawnSources:report.drawnSources,errors,failures:report.rejected}));
  assert.equal(report.drawnSources,12);assert.deepEqual(errors,[]);assert.deepEqual(report.rejected,[]);
}finally{await browser?.close();server.close()}
