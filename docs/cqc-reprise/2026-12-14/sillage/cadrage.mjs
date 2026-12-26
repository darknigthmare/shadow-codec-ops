// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/sillage/cadrage.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium, server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const bastion=process.argv.includes('--bastion');
const relais=process.argv.includes('--relais');
const binome=process.argv.includes('--binome');
const escale=process.argv.includes('--escale');
const essaim=process.argv.includes('--essaim');
const batch=bastion||relais||binome||escale||essaim;
const sizes=[
  [1440,900],[1280,720],[1024,768],[1366,768],[1600,900],[1920,1080],
  [2560,1440],[1280,1024],[960,540],[1920,600],[2560,800]
];
if(batch)sizes.push([390,844],[430,932],[844,390]);
const tripod='pass19__dwarf_gekko_humanoid_mgr';
const originals=[
  'core__solid','roster51__boss_delta','core__laughing_octopus',tripod,
  'core__raging_raven','core__screaming_mantis','core__fury','core__solidus',
  'core__raven','core__bigboss_sr','archive__harab'
];
// Fraction of the native silhouette above the helmet, hairline or chassis,
// reviewed independently for both drawings. Compare against visible pixels.
const landmarks=[
  ['core__laughing_octopus','mgs4-nextgen',[125/1491,70/1467]],
  ['core__solidus','retro-msx',[32/261,26/295]],
  [tripod,'trenchcoat',[36/299,47/313]]
];
const cases=[
  ...originals.map(uid=>[uid,'original']), ...landmarks,
  ['core__raven','metalgear'],['archive__golab','retro-msx'],['core__screaming_mantis','tuxedo']
];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  const base='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({
    executablePath:process.env.CQC_BROWSER_PATH||process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  page.setDefaultTimeout(120000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(()=>window.__CQC055Versus.select('core__solid','roster51__boss_delta'));
  const portraits=essaim?await page.evaluate(()=>CQC_ESSAIM_ACTIONS.map(({uid,id})=>[uid,id])):
    escale?await page.evaluate(()=>CQC_ESCALE_ACTIONS.map(({uid,id})=>[uid,id])):
    binome?await page.evaluate(()=>CQC_BINOME_ACTIONS.map(({uid,id})=>[uid,id])):
    relais?await page.evaluate(()=>CQC_RELAIS_ACTIONS.map(({uid,id})=>[uid,id])):bastion?await page.evaluate(()=>CQC_BASTION_ACTIONS.map(({uid,id})=>[uid,id])):cases;
  if(essaim){
    assert.equal(new Set(portraits.map(([uid,id])=>uid+'/'+id)).size,126);
    assert.equal(new Set(portraits.map(([uid])=>uid)).size,21);
  }
  if(escale){
    assert.equal(new Set(portraits.map(([uid,id])=>uid+'/'+id)).size,48);
    assert.equal(new Set(portraits.map(([uid])=>uid)).size,8);
  }
  if(binome){
    assert.equal(new Set(portraits.map(([uid,id])=>uid+'/'+id)).size,18);
    assert.equal(new Set(portraits.map(([uid])=>uid)).size,2);
  }
  if(relais){
    assert.equal(new Set(portraits.map(([uid,id])=>uid+'/'+id)).size,32);
    assert.equal(new Set(portraits.map(([uid])=>uid)).size,4);
  }
  if(bastion){
    assert.equal(new Set(portraits.map(([uid,id])=>uid+'/'+id)).size,27);
    assert.ok(portraits.every(([uid])=>uid==='archive__captain'));
  }
  const summary=[],differences=[];
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const pairs=await page.evaluate(async cases=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const game=window.__CQC055Versus,sprites=CQC_COMBAT_SPRITES,machines=CQC_PASS18_MACHINES;
      async function measure(uid,costume,face){
        const canvas=document.getElementById(face===1?'p1Portrait':'p2Portrait');
        if(!canvas.offsetWidth||!canvas.offsetHeight)throw Error('Hidden portrait '+canvas.id);
        const fighter=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(game.fighters.find(f=>f.uid===uid),face===1?0:1,costume);
        if((fighter.costume||'original')!==costume)throw Error('Unavailable costume '+uid+' '+costume);
        const machine=machines.hasComposite(fighter);
        const ready=machine?await machines.whenReadyComposite(fighter,{face}):
          await sprites.whenReady(uid,{costume,face,action:'idle'});
        if(!ready)throw Error('Missing sprite '+uid+' '+costume+' '+face);
        // Suppress only the full-panel gradient so the contour is measurable.
        const ctx=canvas.getContext('2d'),fill=ctx.fillRect;
        ctx.fillRect=function(x,y,w,h){
          if(!x&&!y&&w===canvas.width&&h===canvas.height&&this.fillStyle instanceof CanvasGradient)return;
          return fill.call(this,x,y,w,h);
        };
        try{game.drawPortrait(canvas,fighter)}finally{delete ctx.fillRect}
        if(canvas.dataset.artState!=='ready')throw Error('Missing portrait '+uid+' '+costume+' '+face);
        const {width:w,height:h}=canvas,rgba=ctx.getImageData(0,0,w,h).data;
        let top=h,bottom=-1,left=w,right=-1;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          if(rgba[(y*w+x)*4+3]<64)continue;
          top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);
        }
        const box={x:0,y:0,width:w,height:h,selection:true,padding:Math.min(w,h)*.055};
        const ink=bottom-top+1;
        const standing=machine?ink:sprites.previewGeometry(fighter,box,face).standingHeight;
        return {w,h,ink,standing,bottom,margin:Math.min(left,top,w-1-right,h-1-bottom)};
      }
      const pairs=[];
      for(const [uid,costume] of cases)pairs.push([await measure(uid,costume,1),await measure(uid,costume,-1)]);
      return pairs;
    },portraits);
    let maxBody=0,maxInk=0;
    const screen=width+'x'+height;
    for(const [i,[a,b]] of pairs.entries()){
      const [uid,costume,tips]=portraits[i],label=[screen,uid,costume].join(' ');
      assert.deepEqual([a.w,a.h],[b.w,b.h],label);
      for(const [side,row] of [a,b].entries()){
        assert.ok(row.ink>0&&row.margin>0,label+' contour');
        assert.ok(Math.abs(row.bottom+1-row.h*.944)<4,label+' floor');
        if(tips)assert.ok(Math.abs(row.ink*(1-tips[side])-row.standing)<4,label+' landmark');
      }
      if(batch||costume==='original')maxInk=Math.max(maxInk,Math.abs(a.ink-b.ink));
      if(uid===tripod&&costume==='original')continue; // The composite rig is measured through alpha only.
      const delta=Math.abs(a.standing-b.standing);
      maxBody=Math.max(maxBody,delta);
      if(!Number.isFinite(delta)||delta>.01)differences.push([label,a.standing,b.standing]);
    }
    if(batch){
      // A transparent margin on the wolf's native idle frame can extend
      // past the panel. Measure the painted contour on both sides.
      const minMargin=Math.min(...pairs.flat().map(row=>row.margin));
      assert.ok(maxInk<=2,screen+' reflected stature');
      summary.push({screen,frame:[pairs[0][0].w,pairs[0][0].h],maxBody,maxInk,minMargin});
      continue;
    }
    const original=uid=>pairs[originals.indexOf(uid)];
    // Wider gestures must not be obtained by shrinking the reference body.
    const reference={'1280x720':267,'1440x900':370}[screen];
    for(const side of [0,1]){
      if(reference)assert.ok(Math.abs(original('core__solid')[side].ink-reference)<=3,screen+' stature');
      assert.ok(Math.abs(original('core__solid')[side].ink-original('roster51__boss_delta')[side].ink)<5,screen);
      const coat=pairs[cases.findIndex(([,costume])=>costume==='trenchcoat')][side];
      assert.ok(Math.abs(original(tripod)[side].ink-coat.standing)<5,screen+' chassis');
    }
    assert.ok(maxInk<=4,screen+' original');
    summary.push({screen,frame:[pairs[0][0].w,pairs[0][0].h],maxBody,maxInk});
  }
  console.log(JSON.stringify({views:portraits.length*sizes.length*2,summary}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(differences,[]);
}finally{
  await browser?.close();
  server.close();
}
