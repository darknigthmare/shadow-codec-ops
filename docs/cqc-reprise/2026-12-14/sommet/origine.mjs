// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/sommet/origine.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  page.setDefaultTimeout(120000);
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_RITUELS_MATCH&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const report=await page.evaluate(review);
  assert.equal(report.events,80);
  assert.equal(report.reduced,80);
  assert.equal(report.matchDraws,80);
  assert.deepEqual(report.raiden,{draws:70,p31:10,p40:22});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),...report},null,2));
} finally {
  await browser?.close();
  server.close();
}

async function review(){
  const R=CQC_RITUELS_MATCH,S=CQC_COMBAT_SPRITES,M=CQC_PASS18_MACHINES;
  const fighters=window.__CQC055Versus.fighters;
  const cues=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
  const ids=['pass40__raiden_r00','pass19__raptor_mgr','pass19__fenrir_mgr','archive__xof_hospital_1984'];
  const report={events:0,reduced:0,matchDraws:0,ticks:0,bodyDraws:0,raiden:{draws:0,p31:0,p40:0},profiles:{}};
  const canvas=document.createElement('canvas');
  canvas.width=416;canvas.height=320;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  const box={x:14,y:16,width:388,height:288,padding:12};
  const check=(ok,...args)=>{if(!ok)throw Error(args.join(' '))};

  // Count the actual pixels without the decorative accent or an animated backdrop.
  // The same still must also survive a second request at the other end of the cue.
  function fingerprint(label){
    check(c.getTransform().isIdentity,'Transformation résiduelle',label);
    const bytes=c.getImageData(0,0,canvas.width,canvas.height).data;
    const rgba=new Uint32Array(bytes.buffer);
    let visible=0,hash=2166136261;
    for(let i=0;i<rgba.length;i++){
      if(bytes[4*i+3]>32)visible++;
      hash=Math.imul(hash^rgba[i],16777619);
    }
    check(visible>200,'Rendu vide',label,visible);
    return hash;
  }

  // R-00 uses five cells per direction from the P31 sheets and eleven from
  // the P40 additions. Verify the rectangles actually sent to the canvas.
  function checkRaiden(actor,entry,face){
    const poses=[{},...['walk','guard','attack','getup','hit','ko','jump','crouch'].map(k=>({[k]:true})),
      ...Object.keys(entry.actionMap).map(moveSlot=>({attack:true,moveSlot}))];
    const actions=face===entry.facing?entry.actions:entry.oppositeActions;
    const indices=new Set(),draw=c.drawImage;
    let cells;
    c.drawImage=function(image,...args){
      cells.push(args.slice(0,4).join(','));
      return draw.call(this,image,...args);
    };
    try{
      for(const pose of poses){
        const clip=actions[S.actionName(pose,entry)];
        check(clip,'Action R-00 absente',face,JSON.stringify(pose));
        for(const [index,frame] of clip.frames.entries()){
          const n=frame.nativePoseIndex,old=[1,4,6,11,14].includes(n);
          check(frame.file.startsWith('assets/combat-sprites-pass'+(old?'31':'40')+'/raiden-r00/'),
            'Mauvaise source R-00',face,n);
          cells=[];
          const actionTime=(index+.25)/(clip.fps||1);
          check(S.draw(c,actor,208,264,face,.65,{...pose,actionTime})&&cells.includes(frame.rect.join(',')),
            'Rectangle R-00 absent',face,n);
          report.raiden.draws++;
          if(!indices.has(n))report.raiden[old?'p31':'p40']++;
          indices.add(n);
        }
      }
      check(indices.size===16,'Cellules R-00 incomplètes',face);
    }finally{
      c.drawImage=draw;
    }
  }

  for(const uid of ids){
    const source=fighters.find(f=>f.uid===uid);
    check(source,'Profil absent',uid);
    const actor={...source,costume:'original'},machine=uid==='pass19__fenrir_mgr';
    const entry=S.getPlayableEntry?.(uid,actor)||S.getEntry(uid,actor);
    const detail=report.profiles[uid]={};
    for(const face of [1,-1]){
      const label=uid+' '+face;
      const player={f:actor,face,slot:face===1?0:1,x:face===1?240:1040,y:0,vx:0};
      const poseAt=machine?R.machinePose:R.pose;
      if(machine){
        check(M.hasComposite(actor)&&await M.whenReadyComposite(actor,{face})&&M.ready(actor,{face}),
          'Assemblage indisponible',label);
      }else{
        check(entry?.uid===uid&&await S.whenReady(uid,actor),'Planches indisponibles',label);
        if(uid==='pass40__raiden_r00')checkRaiden(actor,entry,face);
        check(R.eligible(actor,face),'Profil sans gestes',label);
      }
      const directional=!machine&&face!==entry.facing&&entry.oppositeActions?
        {...entry,actions:entry.oppositeActions}:entry;
      const side=detail[face]={};
      const render=(pose,where)=>{
        c.clearRect(0,0,canvas.width,canvas.height);
        const ok=machine?R.drawMachineFitted(c,actor,box,face,pose):
          S.draw(c,actor,208,264,face,.65,pose);
        check(ok,'Échec au rendu',where);
        report.bodyDraws++;
        return fingerprint(where);
      };
      for(const cue of cues){
        const where=label+' '+cue,span=R.durations[cue],beats=R.beats(actor,cue);
        check(beats?.[0].start===0&&beats.at(-1).end===span,'Partition incomplète',where);
        const samples=new Set(beats.flatMap(b=>[b.start,Math.floor((b.start+b.end)/2),b.end-1]));
        const seen=new Set(),pixels=new Set();
        let held;
        for(let age=0;age<span;age++){
          const pose=poseAt(actor,face,cue,age),still=poseAt(actor,face,cue,age,true);
          check(pose&&still,'Geste absent',where,age);
          if(!age)held=JSON.stringify(still);
          check(held===JSON.stringify(still),'Mode réduit instable',where,age);
          if(!machine){
            const {frame,action,requested}=S.selectFrame(directional,pose);
            check(action===requested&&directional.actions[action].frames.includes(frame),'Substitution',where,age);
            const key=frame.file+'#'+frame.rect;
            if(!seen.has(key))samples.add(age);
            seen.add(key);
          }
          if(samples.has(age))pixels.add(render(pose,where+' '+age));
          report.ticks++;
        }
        check(machine||seen.size>=2,'Une seule cellule',where);
        check(pixels.size>=2,'Corps immobile',where,pixels.size);
        side[cue]=pixels.size;
        report.events++;
        const still=age=>render(poseAt(actor,face,cue,age,true),where+' réduit '+age);
        check(still(0)===still(span-1),'Pixels instables en mode réduit',where);
        report.reduced++;

        // Check game integration separately so the accent cannot make a stationary
        // body pass the movement assertion above.
        c.clearRect(0,0,canvas.width,canvas.height);
        check(R.drawActor(c,player,208,264,.65,cue,Math.floor(span/2),false),'Rendu du match absent',where);
        fingerprint(where);
        report.matchDraws++;
      }
      check(!poseAt(actor,face,'provocation',R.durations.provocation),'Provocation non bornée',label);
    }
  }
  return report;
}
