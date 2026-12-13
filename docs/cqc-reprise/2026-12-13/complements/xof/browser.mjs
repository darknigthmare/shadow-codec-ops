import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const read=file=>readFileSync(new URL('../../../../../public/cqc/'+file,import.meta.url));
const sha=(type,bytes)=>createHash(type).update(bytes).digest('hex');
const current='archive__xof_hospital_1984', earlier='completion44__xof_trooper_44';
const file='assets/combat-sprites-xof-1984/right.png';
const bytes=read(file);
const rows=JSON.parse(read('data/costume-archives-p50-20261210.json')).entries;
const source=rows.find(o=>o.uid===current && o.costumeId==='original');
assert.equal(source.relatedHistoricalID,earlier+'__alt__hospital_raid');
assert.equal(sha('sha256',bytes),source.source.sha256);
assert.equal(sha('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])),source.source.gitBlobOID);
const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
let x0=info.width,y0=info.height,x1=0,y1=0;
for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
  if(data[(y*info.width+x)*4+3]<16)continue;
  x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);
}
assert.deepEqual([x0,y0,x1-x0,y1-y0],source.frame.rect);
process.env.CQC_PLAYWRIGHT_MODULE ||= require.resolve('playwright').replace(/index\.js$/,'index.mjs');
const {chromium,server}=await import('../../../2026-12-12/scale/archive/local-browser.mjs');
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.addInitScript(file=>{
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
    window.observed=[];
    proto.drawImage=function(image,...args){
      const result=draw.call(this,image,...args);
      if(args.length===8 && image?.src?.endsWith('/'+file)){
        if(this.canvas.id==='game')observed.push([Math.sign(this.getTransform().a),...args.slice(0,4)]);
        if(this.canvas.closest?.('#roster'))this.canvas.dataset.xof='1984';
      }
      return result;
    };
  },file);
  const options={waitUntil:'domcontentloaded',timeout:120000};
  const matches=[];
  for(const pair of [[current,earlier],[earlier,current]]){
    await page.goto(base+'modules/unified-versus-v055.html',options);
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const result=await page.evaluate(async({pair,current,earlier})=>{
      const game=window.__CQC055Versus, roster=game.fighters;
      const count=roster.length;
      if(CQC_XOF_1984.install(roster) || count!==roster.length)throw Error('Duplicate XOF');
      for(const uid of [current,earlier]){
        if(roster.filter(f=>f.uid===uid).length!==1)throw Error('Invalid identification '+uid);
      }
      const group=uid=>CQC_SELECTION_DOSSIERS.idFor(roster.find(f=>f.uid===uid));
      const sprite=CQC_COMBAT_SPRITES.getEntry(current);
      const profile=roster.find(f=>f.uid===current);
      const finishers=CQC_FINISHERS_053.profiles[current].finishers;
      if(finishers.length!==4 || !finishers.every(m=>m.id.startsWith(current+'::')))throw Error('Finishers');
      const effects=CQC_PASS18_VFX_CATALOG.versusMoveEffects;
      for(const move of Object.values(profile.combat.moves)){
        if(move.id!==current+'::'+move.slot)throw Error('Move identity');
        if(move.kind==='projectile' &&
          (effects[move.id]?.uid!==current || effects[move.id]?.moveName!==move.name))throw Error('Effect identity');
      }
      const {file,rect,pivot}=sprite.actions.idle.frames[0];
      if(!await game.start(pair[0],pair[1],0,'local'))throw Error('Match');
      observed.length=0;
      game.draw();
      const state=game.getState();
      return {fighters:roster.length,groups:[group(current),group(earlier)],rect,pivot,file,
        pair:[state.a.f.uid,state.b.f.uid],observed:observed.slice()};
    },{pair,current,earlier});
    assert.deepEqual(result.groups,['dossier-phantom-pain','dossier-camp-omega']);
    assert.deepEqual(result.pair,pair);
    assert.equal(result.file,file);
    assert.deepEqual(result.rect,source.frame.rect);
    assert.deepEqual(result.pivot,source.frame.pivot);
    assert.ok(result.observed.length>0);
    for(const stamp of result.observed)assert.deepEqual(stamp,[pair[0]===current?1:-1,...source.frame.rect]);
    matches.push(result.pair);
    if(pair[0]===current && process.argv.includes('--capture')){
      await page.waitForFunction(()=>window.__CQC055Versus.getState().phase==='fight');
      await page.locator('#game').screenshot({path:new URL('duel.jpg',import.meta.url).pathname,quality:91});
    }
  }
  await page.goto(base+'modules/roster-command-v053.html',options);
  const card=await page.evaluate(({current,earlier})=>{
    const roster=window.__CQC053Roster;
    const titles=uid=>roster.audit.titles.filter(t=>t.roster.includes(uid)).map(t=>t.id);
    roster.showTitle('tpp');
    return {members:roster.fighters.length,groups:[titles(current),titles(earlier)]};
  },{current,earlier});
  assert.deepEqual(card.groups[0],['tpp']);
  assert.ok(card.groups[1].includes('gz') && !card.groups[1].includes('tpp'));
  const tile=page.locator('#roster canvas[data-xof="1984"]');
  await tile.click({timeout:30000});
  assert.deepEqual(await page.evaluate(()=>window.__CQC053Roster.getPicks()),[current]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({sha256:source.source.sha256,card,matches,errors}));
}finally{await browser?.close();server.close();}
