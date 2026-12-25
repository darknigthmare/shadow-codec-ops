// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/prisme/stature.mjs
// --costumes adds every locally installed outfit. CQC_STATURE_JSON saves the measurements.
// --vestiaire adds the separate on-demand pass using CQC_REGISTRE_CACHE.
import assert from 'node:assert/strict';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {chromium, server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const wardrobe=process.argv.includes('--vestiaire');
const viewport={width:1440,height:900};
const samples=[
  'completion__dalton_acid2','core__solid','core__meryl_mgs1','core__meryl_mgs4','core__snake_gz','roster51__boss_delta',
  'archive__decoy','roster50__sunny_mgs4','roster50__sunny_mgr','core__blade_wolf','pass19__slider_mgr',
  'pass19__crawler_survive','pass19__big_mouth_survive','pass19__frostbite_survive',
  'pass19__dwarf_gekko_humanoid_mgr','completion__mk2_mgs4','core__armstrong','core__crying_wolf',
  'roster50__madnar_mg1','npc53__bb_acid2','pass19__bomb_box_pw'
];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CQC_BROWSER_PATH||process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  if(wardrobe){
    // Use the same immutable bytes as the animation register. The game still
    // verifies its own download before publishing an outfit to the renderer.
    const cache=process.env.CQC_REGISTRE_CACHE;
    assert.ok(cache,'CQC_REGISTRE_CACHE is required for --vestiaire');
    const pins=JSON.parse(readFileSync(new URL('../../2026-12-12/field/archive/sources.json',import.meta.url)));
    const files=new Map(pins.filter(([engine])=>engine==='versus').map(([,,,url,sha])=>
      ['https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+url,sha]));
    await page.route('https://**/*',route=>{
      const url=route.request().url(),digest=files.get(url);
      if(!digest||!/^[a-f0-9]{64}$/.test(digest))return route.abort();
      return route.fulfill({path:join(cache,digest),headers:{'Access-Control-Allow-Origin':'*'},
        contentType:url.endsWith('.png')?'image/png':'application/json'});
    });
  }
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});

  const plan=await page.evaluate(({samples,all,wardrobe})=>{
    const roster=window.__CQC055Versus.fighters;
    if(wardrobe){
      const ui=CQC_NATIVE_WARDROBE_UI.createSource();
      return roster.flatMap(({uid},i)=>ui.availableFor(uid)
        .filter(o=>CQC_NATIVE_WARDROBE.known(uid,o.id)).map(o=>[i,o.id,true]));
    }
    const outfits=roster.flatMap(({uid},i)=>{
      if(!all&&!samples.includes(uid))return [];
      return CQC_COSTUMES_PASS17.optionsFor(uid).filter(o=>o.id!=='original').map(o=>[i,o.id]);
    });
    return [...roster.map((_,i)=>[i,'original']),...outfits];
  },{samples,wardrobe,all:process.argv.includes('--costumes')});

  // Measure the active Versus panels after native decoding. Each face is drawn
  // independently. Only the full-canvas decorative gradient is excluded.
  const rows=[];
  for(let start=0;start<plan.length;start+=8){
    if(wardrobe?start%40===0:process.argv.includes('--costumes')&&start%320===0)console.log(start,plan.length);
    const measured=await page.evaluate(async batch=>{
      const game=window.__CQC055Versus,sprites=CQC_COMBAT_SPRITES,machines=CQC_PASS18_MACHINES;
      for(const [i,id,deferred] of batch){
        if(deferred)await CQC_NATIVE_WARDROBE.ensure(game.fighters[i].uid,id,{publish:true});
      }
      const jobs=batch.flatMap(([i,costume])=>[1,-1].map(face=>{
        const f=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(game.fighters[i],face>0?0:1,costume);
        if((f.costume||'original')!==costume)throw Error('Costume '+f.uid+' '+costume);
        return {f,face,costume,machine:machines.hasComposite(f)};
      }));
      const ready=({f,face,machine,costume})=>machine?machines.whenReadyComposite(f,{face}):
        sprites.whenReady(f.uid,{costume,action:'idle',face});
      await Promise.all(jobs.map(ready));
      const data=[];
      for(const job of jobs){
        const {f,face,costume,machine}=job,uid=f.uid;
        const canvas=document.getElementById(face>0?'p1Portrait':'p2Portrait');
        const ctx=canvas.getContext('2d'),fill=ctx.fillRect;
        const draw=()=>{
          ctx.fillRect=function(x,y,w,h){
            if(x===0&&y===0&&w===canvas.width&&h===canvas.height&&this.fillStyle instanceof CanvasGradient)return;
            return fill.call(this,x,y,w,h);
          };
          try{game.drawPortrait(canvas,f)}finally{delete ctx.fillRect}
        };
        draw();
        if(canvas.dataset.artState!=='ready'){await ready(job);draw()}
        if(canvas.dataset.artState!=='ready')throw Error('Portrait '+uid+' '+costume+' '+face);
        const {width,height}=canvas,rgba=ctx.getImageData(0,0,width,height).data;
        let left=width,top=height,right=-1,bottom=-1,pixels=0;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          if(rgba[4*(y*width+x)+3]<64)continue;
          left=Math.min(left,x);right=Math.max(right,x);
          top=Math.min(top,y);bottom=Math.max(bottom,y);pixels++;
        }
        const box={x:0,y:0,width,height,padding:Math.min(width,height)*.055,selection:true};
        const geometry=machine?null:sprites.previewGeometry(f,box,face);
        data.push({uid,face,costume,machine,kind:f.visual?.kind,width,height,left,top,right,bottom,pixels,
          h:bottom-top+1,w:right-left+1,world:CQC_PASS19_WORLD_SCALE.height(f).pixels,
          standing:geometry?.standingHeight,target:geometry?.targetHeight});
      }
      return data;
    },plan.slice(start,start+8));
    rows.push(...measured);
  }

  // Equal physical stature on the two views is distinct from equal ink
  // height. Coats, hair or a carried part may extend beyond the body.
  const asymmetric=[];
  for(let i=0;i<rows.length;i+=2){
    const a=rows[i],b=rows[i+1];
    assert.equal(a.uid,b.uid);
    assert.equal(a.costume,b.costume);
    assert.equal(a.face,-b.face);
    if(Math.abs(a.standing-b.standing)>1)asymmetric.push([a.uid,a.costume,a.standing,b.standing]);
  }
  assert.deepEqual(asymmetric,[]);
  const bad=rows.filter(r=>!r.pixels||r.top<=0||r.bottom>=r.height-1||r.left<=0||r.right>=r.width-1);
  const offFloor=rows.filter(r=>Math.abs(r.bottom+1-r.height*.944)>8);
  const summary=wardrobe?{appearances:plan.length,portraits:rows.length}:checkRoster(rows);
  summary.clipped=bad.length;
  summary.offFloor=offFloor.length;
  console.log(JSON.stringify(summary));
  if(process.env.CQC_STATURE_JSON)writeFileSync(process.env.CQC_STATURE_JSON,JSON.stringify({summary,rows}));
  if(wardrobe)assert.equal(new Set(rows.map(r=>[r.uid,r.costume,r.face].join('/'))).size,322*2);
  assert.deepEqual(errors,[]);
  assert.deepEqual(bad.slice(0,8),[]);
  assert.deepEqual(offFloor.slice(0,8),[]);
}finally{
  await browser?.close();
  server.close();
}

function checkRoster(rows){
  const original=rows.filter(r=>r.costume==='original'),p1=original.filter(r=>r.face===1);
  const byFace=new Map(original.map(r=>[r.uid+'/'+r.face,r]));
  assert.equal(p1.length,382);
  assert.equal(byFace.size,764);
  const sides=p1.map(a=>({uid:a.uid,delta:Math.abs(a.h-byFace.get(a.uid+'/-1').h)}));
  const human=p1.filter(r=>!r.machine&&r.kind==='human');
  const sample=uid=>byFace.get(uid+'/1');
  const snake=sample('core__solid'),unit=snake.h/snake.world;
  const atScale=human.filter(r=>Math.abs(r.h/r.world/unit-1)<=.10);
  const summary={roster:p1.length,portraits:original.length,outfitViews:rows.length-original.length,
    frame:[snake.width,snake.height],
    sameScaleAsSnakeWithin10Percent:[atScale.length,human.length],
    maxFacingGap:Math.max(...sides.map(o=>o.delta)),
    examples:Object.fromEntries(['core__solid','roster51__boss_delta','archive__chico_pw','roster50__sunny_mgs4',
      'roster50__sunny_mgr','completion__mk2_mgs4','completion__gekko_mgs4'].map(uid=>
      [uid,[sample(uid).h,byFace.get(uid+'/-1').h]]))};
  assert.deepEqual(sides.filter(o=>o.delta>8).slice(0,8),[]);
  assert.ok(atScale.length>=human.length*.95);
  assert.ok(sample('completion__mk2_mgs4').h<snake.h&&snake.h<sample('completion__gekko_mgs4').h);
  assert.ok(sample('roster50__sunny_mgs4').h<sample('roster50__sunny_mgr').h&&sample('roster50__sunny_mgr').h<snake.h);
  assert.ok(Math.abs(sample('roster51__boss_delta').h-snake.h)<5);
  assert.ok(rows.some(r=>r.costume==='official--poncho'&&r.uid==='roster51__boss_delta'&&Math.abs(r.h-snake.h)<5));
  // This two-part rig shares its stature with its hand-drawn archive outfits.
  // The coat deliberately extends past the measured chassis.
  const dwarf='pass19__dwarf_gekko_humanoid_mgr';
  for(const face of [1,-1]){
    const rig=byFace.get(dwarf+'/'+face);
    const retro=rows.find(r=>r.uid===dwarf&&r.face===face&&r.costume==='oc-retro-archive');
    assert.ok(retro&&Math.abs(rig.h-retro.h)<5&&Math.abs(rig.bottom-retro.bottom)<5);
  }
  return summary;
}
