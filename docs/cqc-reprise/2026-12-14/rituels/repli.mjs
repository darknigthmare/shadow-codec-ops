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
// D-Dog belongs to the separate Pass 18 archive. These paired hashes
// cover the two files verified against the supplied Pass 38 index.
const dogSheets=[
  {face:1,file:'assets/combat-sprites-pass18/archive__ddog/right-v1.png',
    sha256:'d15d8f4ac096c83e4d5643e52dd3bf89d385a3818d607c59d3acd118e277de47',rect:[329,66,311,246]},
  {face:-1,file:'assets/combat-sprites-pass18/archive__ddog/left-v1.png',
    sha256:'a490b433f1fef0894f38d4e7f6c952eff9de7debfa629be221fe558494d2d104',rect:[405,575,290,243]}
];
for(const {file,sha256} of dogSheets)
  assert.equal(createHash('sha256').update(readFileSync(new URL(file,root))).digest('hex'),sha256,file);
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
  const report=await page.evaluate(async({uids,sources,catalogue,dogSheets})=>{
    const S=window.CQC_COMBAT_SPRITES,V=window.__CQC055Versus,R=window.CQC_RITUELS_MATCH;
    const events=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
    const cv=document.createElement('canvas');cv.width=600;cv.height=480;
    const c=cv.getContext('2d',{willReadFrequently:true}),native=c.drawImage.bind(c);
    const rejected=[],results=[],pictures=new Map(),visuals=new Map();
    let expected=null,seen=0,frames=0,masks=0,lastMask=0,articulated=false;
    const clip=c.clip.bind(c);
    c.clip=(...args)=>{masks++;clip(...args);};
    window.CQC_RITUELS_MATCH={...R,articulate(...args){
      const painted=R.articulate(...args);
      if(painted)articulated=true;
      return painted;
    }};
    // Capture the rendered atlas URL and source rectangle, not only the declared action.
    c.drawImage=(image,...args)=>{
      if(image.src){
        const file=new URL(image.src).pathname.slice(1);
        const cell=file+'#'+args.slice(0,4);
        if(expected!==cell)throw Error('Autre costume ou case '+cell+' au lieu de '+expected);
        if(seen && lastMask===masks)throw Error('Prélèvement répété sans masque '+cell);
        lastMask=masks;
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
      const raw=S.getEntry(uid,f),entry=catalogue?raw:S.getPlayableEntry(uid,f);
      if(!raw||raw.uid!==uid||raw===S.getEntry(uid)||raw.mirror||!raw.oppositeActions)throw Error('Catalogue '+uid);
      if([raw.actions,raw.oppositeActions].some(a=>a.hit||a.ko))throw Error('Catalogue P17 modifié '+uid);
      if(!catalogue&&(!entry||entry.uid!==uid||entry===raw||entry.mirror||!entry.oppositeActions))
        throw Error('Complément P17 absent '+uid);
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
        // The two unused cells are in row four, columns two and three.
        // Verify the original pixels, not merely the assigned action names.
        for(const [key,column] of [['hit',1],['ko',2]]){
          const {frame,action}=sample({[key]:true});
          const [x,y,w,h]=frame.rect,atlas=pictures.get(file);
          const centerX=(x+w/2)/atlas.naturalWidth,centerY=(y+h/2)/atlas.naturalHeight;
          if(action!==key||Math.floor(4*centerX)!==column||Math.floor(4*centerY)!==3||
             x<0||y<0||x+w>atlas.naturalWidth||y+h>atlas.naturalHeight||
             (key==='ko'?w<2*h:w>h)||frame.pivot?.length!==2||!frame.pivot.every(value=>value>=0&&value<=1)||
             Math.abs(frame.pivot[1]-(h-5)/h)>1e-6)throw Error('Cellule P17 '+name+' '+key);
          expected=file+'#'+frame.rect;seen=0;
          if(!S.draw(c,f,300,420,face,1,{[key]:true})||seen!==1)throw Error('Dessin P17 '+name+' '+key);
          const hash=await fingerprint(frame);
          if(names.has(hash))throw Error('Pose empruntée '+name+' '+key);
          names.set(hash,key);
        }
        if(!row.eligible){rejected.push(name+' non relié');continue}
        for(const event of events){
          const changes=[],normal=new Set(),still=new Set();
          for(const reduced of [false,true])for(let age=0;age<R.durations[event];age++){
            const pose=R.pose(f,face,event,age,reduced);
            if(!pose)throw Error([name,event,age,'pose absente']);
            const {frame,action}=sample(pose);
            expected=file+'#'+frame.rect;seen=0;
            c.clearRect(0,0,600,480);
            articulated=false;
            if(!R.drawActor(c,{f,face,slot:0},300,420,1,event,age,reduced))
              throw Error([name,event,age,action,'dessin absent']);
            // One whole drawing, or distinct masks from this exact cell.
            if(articulated?(reduced||seen<2||seen>16):seen!==1)
              throw Error([name,event,age,action,'prélèvements',seen]);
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
            const first=changes[0],last=changes.at(-1);
            if(first.action!=='hit'||last.action!=='ko'||end.action!=='ko'||
               !still.has(last.tile)||await fingerprint(end.frame)!==last.tile)
              rejected.push({name,event,issue:'Impact puis chute, maintenue au résultat et en mouvement réduit',ko:row.ko});
          }
        }
      }
    }
    let guards=0;
    if(!catalogue){
      const uid='archive__ddog',f=V.fighters.find(x=>x.uid===uid);
      const raw=S.getEntry(uid,f),entry=S.getPlayableEntry(uid,f);
      if(!f||raw===entry||entry.uid!==uid||!await S.whenReady(uid,f))throw Error('Catalogue D-Dog');
      const original=raw.oppositeActions;
      if(String(original.idle.frames[0].rect)!==String(original.guard.frames[0].rect))
        throw Error('Garde P18 historique modifiée');
      const beat=R.beats(f,'nul').find(b=>b.code==='g');
      if(!beat)throw Error('Garde absente du score D-Dog');
      for(const {face,file,rect,sha256} of dogSheets){
        const directional=face===entry.facing?entry:{...entry,actions:entry.oppositeActions};
        const {action,frame}=S.selectFrame(directional,R.pose(f,face,'nul',beat.start));
        if(action!=='guard'||frame.file!==file||frame.sha256!==sha256||String(frame.rect)!==String(rect)||
           (face===-1&&(frame.pivot[0]!==0.5||Math.abs(frame.pivot[1]-238/243)>1e-6)))
          throw Error('Patte de D-Dog '+face);
        expected=file+'#'+rect;seen=0;
        if(!R.drawActor(c,{f,face,slot:face===1?0:1},300,420,1,'nul',beat.start)||seen!==1)
          throw Error('Dessin de D-Dog '+face);
        await fingerprint(frame);guards++;
      }
    }
    window.CQC_RITUELS_MATCH=R;
    return {results,rejected,frames,guards,drawnSources:pictures.size};
  },{uids,sources,catalogue,dogSheets});
  for(const row of report.results)console.log(row.uid,row.dir,'eligible',row.eligible,
    'cells',Object.entries(row.counts).map(([k,n])=>k+'='+n).join(' '),'KO',row.ko.join(', '),'duplicates',JSON.stringify(row.duplicates));
  console.log(JSON.stringify({frames:report.frames,guards:report.guards,drawnSources:report.drawnSources,errors,failures:report.rejected}));
  assert.equal(report.guards,catalogue?0:2);
  assert.equal(report.drawnSources,catalogue?12:14);assert.deepEqual(errors,[]);assert.deepEqual(report.rejected,[]);
}finally{await browser?.close();server.close()}
