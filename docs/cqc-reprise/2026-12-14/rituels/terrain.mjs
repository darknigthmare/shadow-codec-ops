// TMPDIR=/dev/shm CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-14/rituels/terrain.mjs
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const requests=[],errors=[];
let browser;
try {
  browser=await chromium.launch({headless:true,executablePath:process.env.CQC_BROWSER_PATH||undefined,
    args:['--disable-component-update','--disk-cache-size=1000000']});
  const page=await browser.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',r=>{if(/wardrobe-archive\/terrain/.test(r.url()))requests.push(r.url().split('/').pop());});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  const report=await page.evaluate(async capture=>{
    const renderer=CQC_COMBAT_SPRITES, archive=CQC_ZOMBIE_ARCHIVE;
    const source=CQC_NATIVE_WARDROBE_UI.createSource(), hashes=new Set(), sizes=[];
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=576;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const draw=ctx.drawImage;
    let stamp,bindings=0;
    ctx.drawImage=function(image,...args){
      stamp={file:new URL(image.src).pathname.slice(1),rect:args.slice(0,4),face:Math.sign(this.getTransform().a)};
      return draw.call(this,image,...args);
    };
    const x=canvas.width/2, floor=500;
    const actions=['idle','walk','guard','crouch','attack','hit','ko'];
    // Optional contact sheet of the frames actually drawn by the renderer.
    const sheet=document.createElement('canvas'),board=sheet.getContext('2d');
    if(capture){
      sheet.width=1956;sheet.height=956;
      board.fillStyle='#0d191c';board.fillRect(0,0,sheet.width,sheet.height);
      board.fillStyle='#a1e3c7';board.font='bold 25px monospace';
      board.fillText('CQC    /    TENUES DE TERRAIN',32,43);
      board.textAlign='right';board.fillStyle='#e0cba0';board.font='bold 18px monospace';
      board.fillText('VERSUS     •     14 DÉC. 2026',sheet.width-32,42);
      board.fillStyle='#66867c';board.fillRect(32,61,1892,1);
      board.textAlign='center';board.fillStyle='#dbe6da';
      ['REPOS','MARCHE','GARDE','ACCROUPI','ACTION','IMPACT','K.-O.'].forEach((label,i)=>board.fillText(label,162+272*i,96));
    }
    function measure(pixels){
      let l=canvas.width,r=-1,t=canvas.height,b=-1,area=0;
      for(let i=3;i<pixels.length;i+=4){
        if(pixels[i]<64)continue;
        const j=i>>2,px=j%canvas.width,py=Math.floor(j/canvas.width);
        l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);area++;
      }
      return {l,t,r,b,height:b-t+1,area};
    }
    for(const {uid,id} of CQC_TERRAIN_PAGES){
      const fighter=__CQC055Versus.fighters.find(f=>f.uid===uid);
      const entry=renderer.getEntry(uid,{costume:id});
      const check=(pass,message)=>{if(!pass)throw Error(id+' / '+message);};
      check(entry?.archiveActionFrame,'missing action sheet');
      check(source.availableFor(uid).some(o=>o.id===id),'not selectable');
      check(await renderer.whenReady(uid,{costume:id,action:'idle'}),'missing portrait');
      check(!renderer.status(uid,{costume:id}).ready,'portrait eagerly fetched all poses');
      const moves=Object.entries(fighter.combat.moves).map(([moveSlot,m])=>({
        moveSlot,animationActive:true,attack:true,attackPhase:'active',moveKind:m.kind,moveTag:m.tag
      }));
      const poses=actions.map(name=>({[name]:true})), sides=[];
      for(const slot of [0,1]){
        const choice=await source.select(slot,uid,id,{getFighter:()=>fighter});
        check(choice.committed,'selection J'+(slot+1));
        const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,slot);
        const face=slot?-1:1,bounds={};
        for(const pose of [...poses,...moves]){
          const key=pose.moveSlot||Object.keys(pose)[0];
          const frame=archive.frameForAction(uid,id,key,face);
          ctx.clearRect(0,0,canvas.width,canvas.height);
          stamp=null;
          check(renderer.draw(ctx,actor,x,floor,face,1,pose),'draw '+key);
          check(stamp?.file===frame.file && stamp.rect.join()===frame.rect.join() && stamp.face===face,'source '+key);
          if(pose.moveSlot){bindings++;continue;}
          const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          const v=measure(pixels);
          check(v.area>100&&v.l>0&&v.t>0&&v.r<canvas.width-1&&v.b<canvas.height-1,'empty or clipped '+key);
          check(Math.abs(v.b-(floor-1))<=2,'ground '+key);
          bounds[key]=v;
          if(slot===0){
            const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).join();
            check(!hashes.has(hash),'repeated image '+key);
            hashes.add(hash);
            if(capture){
              const i=actions.indexOf(key),col=32+i*272,top=156+sizes.length*270;
              if(i===0){
                board.textAlign='left';board.fillStyle='#a1e3c7';board.font='bold 19px monospace';
                board.fillText(['01   PAZ     /   SAUVETAGE EN MER','02   PAZ     /   PILOTE D’ESSAI',
                  '03   RAIDEN  /   ÉVASION VIRTUELLE'][sizes.length],32,top-13);
              }
              const light=board.createLinearGradient(0,top,0,top+220);
              light.addColorStop(0,'#2e4448');light.addColorStop(1,'#678079');
              board.fillStyle=light;board.fillRect(col,top,260,220);
              board.fillStyle='#95c5b5';board.fillRect(col,top+213,260,1);
              board.drawImage(canvas,v.l,v.t,v.r-v.l+1,v.height,col+130+v.l-x,top+213+v.t-floor,v.r-v.l+1,v.height);
            }
          }
        }
        for(const key of ['walk','guard'])check(Math.abs(bounds[key].height-bounds.idle.height)<=4,'standing size '+key);
        for(const key of ['crouch','ko'])check(bounds[key].height<bounds.idle.height,'stretched '+key);
        sides.push(bounds);
        check(CQC_COSTUMES_PASS17.select(slot,uid,'original'),'restore J'+(slot+1));
      }
      for(const key of actions){
        const a=sides[0][key],b=sides[1][key];
        check(Math.abs(a.l+b.r-(canvas.width-1))<=2&&Math.abs(a.r+b.l-(canvas.width-1))<=2&&
          Math.abs(a.t-b.t)<=2&&Math.abs(a.b-b.b)<=2,'reflection '+key);
      }
      sizes.push({uid,id,heights:Object.fromEntries(actions.map(key=>[key,sides[0][key].height])),
        bottoms:sides.map(side=>[...new Set(actions.map(k=>side[k].b))])});
    }
    return {sizes,distinct:hashes.size,bindings,image:capture?sheet.toDataURL('image/png'):null};
  },!!process.env.CQC_TERRAIN_SHEET);
  assert.equal(report.distinct,21);
  assert.equal(report.bindings,60);
  assert.deepEqual(requests.sort(),['001','002','003'].flatMap(i=>['terrain-'+i+'.png','terrain-actions-'+i+'.png']).sort());
  assert.deepEqual(errors,[]);
  if(report.image)await writeFile(process.env.CQC_TERRAIN_SHEET,Buffer.from(report.image.split(',')[1],'base64'));
  delete report.image;
  console.log(JSON.stringify({browser:browser.version(),...report,requests,errors}));
}finally{
  await browser?.close();
  server.close();
}
