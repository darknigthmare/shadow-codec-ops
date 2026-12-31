/** Les deux orientations sont rendues par Chromium sur les dessins utilisés en jeu. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,server } from '../../2026-12-12/scale/archive/local-browser.mjs';

const read=file=>readFile(new URL(file,import.meta.url));
const sha=async file=>createHash('sha256').update(await read(file)).digest('hex');
const sources=async files=>Object.fromEntries(await Promise.all(files.map(async file=>
  [file,await sha('../../../../public/cqc/'+file)])));
const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port+'/modules/';
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(128000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,route=>route.abort());
  const scripts=['gestes','cadence','cadence-marche','transfert','retombees','envol','ages-pages','ages-generations','ages-appuis'];
  const files=scripts.map(s=>'src/cqc-'+s+'.js');
  const before=await sources(files);
  await page.route('**/modules/appuis.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'+scripts.map(s=>'<script src="../src/cqc-'+s+'.js"></script>').join('')+'<body></body>'}));
  await page.goto(root+'appuis.html');
  const n=await page.evaluate(function install(){
    const actors=[...CQC_AGES.rows,...CQC_GENERATIONS.rows];
    const walk=['walk','passing','stride','passingBack'];
    const sizes=new Map();
    const sources=new Map();
    let calls=0;
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    async function ready(file){
      if(sources.has(file))return sources.get(file);
      const im=new Image();im.src='../'+file;await im.decode();
      sources.set(file,im);if(sources.size>7)sources.delete(sources.keys().next().value);
      return im;
    }
    function frameFor(a,name){
      const c=a.revisions?.[name]||(name==='idle'?a:a.sheet.cells[name]);
      const src=c.file?c:a.sheet;
      return {file:src.file,sha256:src.sha256,rect:[c.x,c.y,c.w,c.h],pivot:c.pivot,clipPolygon:c.clipPolygon};
    }
    const chain=(u,name,phase)=>({
      frame:Math.round(28*phase),nativeSpriteMotion:{worldX:400,velocityX:4,nativeWorldScale:1,source:u},
      ...(name==='idle'?{restFrame:Math.round(190*phase)}:
          walk.includes(name)?{walk:true}:
          name==='jump'?{jump:true,airVelocity:30*phase-15,airSpeed:15}:
          name==='hit'?{hit:true,hitTime:(2+8*phase)/60}:
          name==='guard'||name==='crouch'?{[name]:true}:{
            moveSlot:'heavy',animationActive:true,attack:true,
            attackPhase:{windup:'startup',attack:'active',follow:'recovery'}[name],
            phaseProgress:phase,versusMove:{kind:'melee',tag:'fist',startup:24,active:13,recovery:27}
          })
    });
    async function draw(i,name,face,phase,target=g,source='engine-versus-owner'){
      const a=actors[i],f=frameFor(a,name),img=await ready(f.file);
      const rig=CQC_CADENCE.lookup(f);
      if(!rig||f.clipPolygon&&!rig.mask)throw Error('Articulation absente '+i+' '+name);
      const {width:w}=rig;
      const W=2*Math.ceil(w/2+44),H=274;
      if(target.canvas.width!==W||target.canvas.height!==H){target.canvas.width=W;target.canvas.height=H;}
      target.save();
      try{
        target.clearRect(0,0,W,H);
        target.imageSmoothingEnabled=true;target.imageSmoothingQuality='high';
        target.translate(W/2,36);
        target.scale(face,1);
        target.translate((f.pivot[0]-.5)*w,f.pivot[1]*200);
        const ref=()=>{
          target.translate(-w*f.pivot[0],-200*f.pivot[1]);
          if(f.clipPolygon){
            target.beginPath();for(const [x,y] of f.clipPolygon)target.lineTo(x*w,y*200);
            target.closePath();target.clip();
          }
          target.drawImage(img,...f.rect,0,0,w,200);
        };
        if(phase==null){ref();return;}
        const p=chain(source,name,phase);
        const actor={uid:a.uid,facing:1};
        const index=Math.max(0,walk.indexOf(name)),selected={frame:f,index,action:walk.includes(name)?'walk':name};
        const factor=200/f.rect[3];
        let ok;
        if(p.walk){
          const clip={loop:true,fps:10,frames:walk.map((k,j)=>j===index?f:frameFor(a,k))};
          const load=CQC_CADENCE_MARCHE.sample(actor,clip,selected,p,face,(index+phase)/10);
          ok=load&&CQC_CADENCE_MARCHE.paint(target,f,img,factor,p,load,1);
        }else if(p.jump){
          const air=CQC_ENVOL.sample(a.uid,p,face);
          ok=air&&CQC_ENVOL.paint(target,f,img,factor,p,air);
        }else ok=CQC_CADENCE.draw(target,actor,selected,img,factor,p);
        if(!ok)throw Error('Aucun mouvement '+[i,name,face,phase].join(' '));
        calls++;
      }finally{target.restore();}
    }
    window.agePanel={actors,draw,frameFor,canvas,painted:()=>calls};
    return actors.length;
  });
  assert.equal(n,790);
  await page.evaluate(function monitor(){
    const {draw,canvas}=window.agePanel;
    let tags=new Uint8Array(0),queue=new Int32Array(0);
    function extent(before){
      const w=canvas.width,h=canvas.height;
      const data=canvas.getContext('2d').getImageData(0,0,w,h).data;
      const size=w*h;
      let above=h,below=0,left=w,right=0,n=0,alter=0,ink=0,feet=0;
      if(tags.length<size){tags=new Uint8Array(size);queue=new Int32Array(size);}
      const ref=before?.data;
      for(let i=0;i<size;i++){
        const a=i*4+3;
        tags[i]=data[a]>63?1:0;
        if(tags[i]){
          const y=(i/w)|0,x=i-y*w;
          above=Math.min(above,y);below=y;left=Math.min(left,x);right=Math.max(right,x);n++;
          ink+=data[a];
        }
        if(ref&&(Math.abs(ref[a]-data[a])>24||ref[a]>63&&Math.abs(ref[a-2]-data[a-2])>30)){
          alter++;
          if(i>=(before.below-3)*w)feet++;
        }
      }
      const parts=[];
      for(let i=above*w;i<(below+1)*w;i++){
        if(!tags[i])continue;
        let end=1;queue[0]=i;tags[i]=0;
        for(let j=0;j<end;j++){
          const step=queue[j];
          for(let t=step-w;t<=step+w;t+=w){
            for(let k=t-1;k<=t+1;k++)if(tags[k]&&k>=0&&k<size){tags[k]=0;queue[end++]=k;}
          }
        }
        if(end>15)parts.push(end);
      }
      parts.sort((a,b)=>b-a);
      return {data,n,ink,above,below,left,right,parts,feet,alter,w,h};
    }
    window.agePanel.check=async function(cases,mirror,phases,source){
      const checks=[];
      for(const [i,name] of cases){
        for(const face of mirror?[1,-1]:[1]){
          await draw(i,name,face,null);
          const base=extent();
          const spread=[];
          for(const t of phases){
            await draw(i,name,face,t,undefined,source);
            const x=extent(base);
            const parts=Math.max(0,...x.parts.slice(1).map((count,index)=>count-(base.parts[index+1]||0)));
            const floor=x.below-base.below;
            const clearance=Math.min(x.left,x.w-1-x.right,x.above,x.h-1-x.below);
            spread.push([x.alter,x.feet,floor,parts,Math.round(1000*x.n/base.n),clearance]);
          }
          checks.push([i,name,face,base.n,...spread]);
        }
      }
      return checks;
    };
  });
  const instants=[.33,.51,.66,.79,.93];
  const incidents=[],orientations=[1,-1],total={};
  const cells=await page.evaluate(()=>agePanel.actors.flatMap((actor,i)=>
    ['idle',...Object.keys(actor.sheet.cells).filter(k=>k!=='ko')].map(name=>[i,name])));
  assert.equal(cells.length,n*12);
  for(let i=0;i<cells.length;i+=72){
    const pairs=await page.evaluate(args=>agePanel.check(...args),
      [cells.slice(i,i+72),true,instants,'engine-versus-owner']);
    assert.equal(pairs.length,Math.min(72,cells.length-i)*orientations.length);
    for(const [index,name,face,ink,...samples] of pairs){
      assert.ok(ink>0);
      assert.equal(samples.length,instants.length);
      total[name]=(total[name]||0)+samples.length;
      for(const [j,record] of samples.entries()){
        const [change,feet,shift,extra,mass,border]=record;
        // Exact comparison at the soles in this normalized, 200-high rendering.
        // Permit thin alpha edges and isolated specks, but not a detached hand,
        // new floating parts, a large area change, a frozen or a cropped drawing.
        const danger=!change||name!=='jump'&&(feet>0||Math.abs(shift)>1)||
          extra>=46||Math.abs(mass-1000)>94||border<2;
        if(danger)incidents.push({index,name,face,t:instants[j],record});
      }
    }
    if(i%360===0)console.log(i,cells.length,incidents.length);
  }
  const drawings=await page.evaluate(()=>agePanel.painted());
  assert.equal(drawings,cells.length*instants.length*orientations.length);
  assert.deepEqual(errors,[]);
  if(incidents.length){
    for(const incident of incidents.slice(0,20))console.error(JSON.stringify(incident));
    assert.fail('Raccords à revoir '+incidents.length);
  }
  const receipt={tenues:n,poses:cells.length,instants,orientations,rendus:drawings,
    parGeste:total,anomalies:incidents.length,sources:before};
  assert.deepEqual(await sources(files),before);
  console.log(n,'tenues',drawings,'rendus');
  if(process.argv.includes('--write'))await writeFile(new URL('appuis.json',import.meta.url),JSON.stringify(receipt,null,2)+'\n');
}finally{
  await browser.close();server.closeAllConnections();server.close();
}
