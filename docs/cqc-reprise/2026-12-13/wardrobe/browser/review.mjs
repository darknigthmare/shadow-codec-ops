// No mode checks the 2,039 originals. --complement checks the 26 additions.
// --restauration checks 10 recovered poses alongside 6 prior adaptations.
// Append --write to retain separate receipts for the three batches.
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { chromium, server } from '../../../2026-12-12/scale/archive/local-browser.mjs';

const digest = data => createHash('sha256').update(data).digest('hex');
const local = file => new URL(file, import.meta.url);
const smoke = process.argv.includes('--smoke'); // Previous Dité release as a small control.
const complement = process.argv.includes('--complement');
const restoration = process.argv.includes('--restauration');
assert.ok([smoke,complement,restoration].filter(Boolean).length <= 1,'Select one review batch');
const xof = 'archive__xof_hospital_1984';
const sources = [
  'modules/unified-versus-v055.html', 'modules/core-v032.html',
  'src/cqc-zombie-archive.js', smoke ? 'src/cqc-dite-pages.js' : 'src/cqc-wardrobe-pages.js',
  'src/cqc-pass17-costumes.js', 'src/cqc-pass17-core-costumes.js',
  'src/cqc-complement-pages.js', 'src/cqc-xof-1984.js', 'src/cqc-restauration-pages.js',
  'src/cqc-pass18-machine-bridge.js', 'src/cqc-pass40-fenrir-native-v1.js',
  'src/cqc-pass19-native-wardrobe-ui.js', 'src/cqc-sprite-renderer.js',
];
async function trace() {
  const results = {};
  for (const source of sources) results[source] = digest(await readFile(local('../../../../../public/cqc/' + source)));
  return results;
}

// Keep one isolated page per mode. Sort by atlas to stay within the renderer’s image cache.
function instrument({smoke,complement,restoration,expected,retained}) {
  const game = window.__CQC055Versus;
  const key = r => r.uid + '/' + r.id;
  const rows = smoke ? CQC_OC_PAGES.map(r => ({...r,id:'dite-archive',family:'survive',origin:'invented'})) :
    restoration ? [...CQC_RESTAURATION_PAGES,...CQC_COMPLEMENT_PAGES.filter(r => retained.includes(key(r)))] :
    complement ? CQC_COMPLEMENT_PAGES : CQC_WARDROBE_PAGES;
  const pool = game?.fighters || Object.keys(CQC.roster).map(k => ({uid:'core__' + k}));
  const roster = new Map(pool.map(f => [f.uid, f]));
  const byKey = new Map();
  const files = new Set();
  if (complement || restoration) {
    const archived = new Set(CQC_WARDROBE_PAGES.map(key));
    for (const r of [...CQC_COMPLEMENT_PAGES,...CQC_RESTAURATION_PAGES]) {
      if (archived.has(key(r))) throw Error('Archive collision '+key(r));
      archived.add(key(r));
    }
  }
  for (const r of rows) {
    if (!game && !r.uid.startsWith('core__')) continue;
    if (!roster.has(r.uid)) throw Error('Absent from roster ' + key(r));
    if (byKey.has(key(r))) throw Error('Duplicate costume ' + key(r));
    byKey.set(key(r), r);
    files.add(r.file);
    if (r.left) files.add(r.left.file);
  }
  const order = [...byKey.values()].sort((a,b) => a.file.localeCompare(b.file) || key(a).localeCompare(key(b))).map(key);
  const ui = CQC_NATIVE_WARDROBE_UI.createSource(), choices = CQC_COSTUMES_PASS17, sprites = CQC_COMBAT_SPRITES;
  const field = document.getElementById('game');
  const seen = new WeakMap();
  const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
  proto.drawImage = function(image, ...args) {
    const result = draw.call(this, image, ...args);
    // Core presents an intermediate scene. Never carry older previews across frames.
    if (image instanceof HTMLCanvasElement && this.canvas === field && args.length === 4) {
      seen.set(field, seen.get(image) || []);
      seen.delete(image);
    }
    if (args.length !== 8 || !image?.src) return result;
    const url = image.currentSrc || image.src;
    const file = url.slice(url.indexOf('/assets/') + 1);
    if (!files.has(file)) return result;
    const t = this.getTransform();
    const [x,y,w,h,dx,dy,dw,dh] = args;
    const p = t.transformPoint({x:dx,y:dy}), q = t.transformPoint({x:dx+dw,y:dy+dh});
    const bounds = [Math.min(p.x,q.x),Math.min(p.y,q.y),Math.max(p.x,q.x),Math.max(p.y,q.y)].map(Math.round);
    const history = seen.get(this.canvas) || [];
    history.push({file,rect:[x,y,w,h].join(),face:Math.sign(t.a),bounds});
    if (history.length > 12) history.shift();
    seen.set(this.canvas, history);
    return result;
  };
  function stamp(canvas,r,slot) {
    const cell = slot && r.left || r;
    const face = slot && !r.left ? -1 : 1;
    return seen.get(canvas)?.find(v => v.file === cell.file && v.face === face && v.rect === [cell.x,cell.y,cell.w,cell.h].join());
  }
  if (!smoke) {
    for (const r of expected) {
      if (!game && !r.uid.startsWith('core__')) continue;
      const k = key(r), page = byKey.get(k);
      if (!page || ['uid','id','label','family','origin'].some(field => page[field]!==r[field])) throw Error('Manifest mismatch '+k);
      const linked = CQC_ZOMBIE_ARCHIVE.optionFor(r.uid,r.id);
      if (!linked || linked.label!==r.label || linked.family!==r.family) throw Error('Registration '+k);
      if (restoration) {
        const exact = option => option.id===r.id && option.label===r.label;
        for (const options of [choices.optionsFor(r.uid),ui.availableFor(r.uid),CQC_ZOMBIE_ARCHIVE.optionsFor(r.uid)]) {
          if (options.filter(exact).length!==1 || options.filter(o=>o.label===r.label).length!==1)
            throw Error('Missing or duplicate option '+k);
        }
        if (retained.includes(k) && linked.provenance.canonicalAppearanceAttested!==false)
          throw Error('Adaptation has changed provenance '+k);
        if (r.scale!==undefined) {
          const {bottom,top}=page.previewStatureBounds;
          const ratio=(bottom-top)/linked.sprite.baseFrameHeight;
          if (Math.abs(ratio-r.scale)>1e-6 || linked.sprite.archivePosture!==r.scale)
            throw Error('Incorrect posture scale '+k);
        }
      }
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 320;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const box = {x:0,y:0,width:canvas.width,height:canvas.height,padding:12};
  function measure() {
    const alpha = ctx.getImageData(0,0,box.width,box.height).data;
    let l=box.width, t=box.height, r=-1, b=-1, area=0;
    for (let i=3; i<alpha.length; i+=4) {
      if (alpha[i]<64) continue;
      const x=(i>>2)%box.width, y=Math.floor((i>>2)/box.width);
      l=Math.min(l,x); t=Math.min(t,y); r=Math.max(r,x); b=Math.max(b,y); area++;
    }
    return [l,t,r,b,area];
  }
  async function preview(k) {
    const check = (v,reason) => {if (!v) throw Error(k + ' ' + reason);};
    const row = byKey.get(k), {uid,id} = row;
    const source = roster.get(uid), before = source.costume;
    const option = ui.availableFor(uid).find(r => r.id === id);
    check(option && option.family === row.family, 'missing from wardrobe');
    check(option.provenance.sourceUID === uid && option.provenance.originalDesign === (row.origin !== 'official'), 'provenance');
    check(choices.optionsFor(uid).filter(r => r.id === id).length === 1, 'slot options');
    const entry = sprites.getEntry(uid,{costume:id});
    check(entry.uid===uid && entry.facing===1 && entry.mirror===!row.left, 'binding');
    const views = [], digests = [];
    // The Core adapter normalizes actor IDs separately from the wardrobe.
    // Test its idle draw on both sides; a real menu launch follows below.
    const coreState = !game && CQC_PASS17_CORE_COSTUMES.applyActors({
      options:{costumes:[id,id]},
      fighters:[0,1].map(slot=>({id:uid.slice(6),slot,facing:slot?-1:1,animKey:'idle'}))
    });
    check([0,1].every(s => choices.chosen(s,uid) === 'original'), 'default');
    for (const slot of [0,1]) {
      const face = slot ? -1 : 1;
      const selection = await ui.select(slot,uid,id,{getFighter:()=>source});
      check(selection.committed && choices.chosen(slot,uid) === id, 'equip J'+(slot+1)+' '+JSON.stringify(selection));
      if (!slot) check(choices.chosen(1,uid) === 'original', 'J2 followed J1');
      const actor = CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(source,slot);
      check(actor.uid===uid && actor.costume===id && source.costume===before, 'fighter copy');
      seen.delete(canvas);
      ctx.clearRect(0,0,box.width,box.height);
      check(ui.drawPreview(ctx,actor,box,face,{time:0,actionTime:0}), 'preview draw');
      check(stamp(canvas,row,slot), 'preview source J'+(slot+1));
      const view = measure();
      check(view[4]>50 && view[2]>view[0] && view[3]>view[1], 'empty preview');
      views.push(view);
      if (restoration) {
        const pixels = ctx.getImageData(0,0,box.width,box.height).data;
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',pixels));
        digests.push(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join(''));
      }
      if (game) {
        const portrait = document.getElementById(slot ? 'p2Portrait' : 'p1Portrait');
        seen.delete(portrait);
        game.drawPortrait(portrait,actor);
        check(stamp(portrait,row,slot), 'selection portrait J'+(slot+1));
      } else {
        seen.delete(canvas);
        const fighter = coreState.fighters[slot];
        check(fighter.costume===id, 'Core actor binding');
        ctx.save();
        ctx.translate(box.width/2,box.height);
        check(CQC_PASS17_CORE_COSTUMES.drawActor(ctx,fighter,0,coreState), 'Core draw');
        ctx.restore();
        check(stamp(canvas,row,slot), 'Core actor source J'+(slot+1));
      }
    }
    const [a,b] = views;
    if (!row.left) check(Math.abs(a[1]-b[1])<=2 && Math.abs(a[3]-b[3])<=2, 'mirrored stature');
    check(choices.select(0,uid,'original') && choices.chosen(0,uid)==='original' && choices.chosen(1,uid)===id, 'restore J1');
    check(choices.select(1,uid,'original') && choices.chosen(1,uid)==='original', 'restore J2');
    return [k,...views,...digests];
  }
  async function match(k1,k2) {
    const pair = [k1,k2].map(k => byKey.get(k));
    for (const [slot,r] of pair.entries()) {
      if (!choices.select(slot,r.uid,r.id)) throw Error('Selection ' + key(r));
    }
    let timer;
    const fail = new Promise((_,reject) => {
      const end = performance.now()+20000;
      timer = setInterval(() => {
        if (game.getLoadingState()?.status === 'failed' || performance.now()>end) {
          reject(Error('Loader ' + k1 + ' ' + k2 + ' ' + document.getElementById('matchLoadingTextPass10')?.textContent));
        }
      },150);
    });
    try {
      if (!await Promise.race([game.start(pair[0].uid,pair[1].uid,0,'local'),fail])) throw Error('Start '+k1+' '+k2);
    } finally { clearInterval(timer); }
    const state = game.getState();
    seen.delete(field);
    game.draw();
    const bounds = [];
    for (const [slot,player] of [state.a,state.b].entries()) {
      const row = pair[slot];
      if (player.f.uid!==row.uid || player.f.costume!==row.id || player.face!==(slot?-1:1)) throw Error('Actor ' + key(row));
      const shot = stamp(field,row,slot);
      if (!shot) throw Error('Match source ' + key(row) + ' J' + (slot+1) + ' ' + JSON.stringify(seen.get(field)));
      const [x,y,x1,y1] = shot.bounds;
      if (!(x1>x && y1>y && x1>0 && y1>0 && x<field.width && y<field.height)) throw Error('Invisible ' + key(row));
      bounds.push(shot.bounds);
    }
    return [k1,k2,...bounds];
  }
  window.wardrobeCheck = {
    preview,match,
    pairReady: keys => keys.every((k,slot) => stamp(field,byKey.get(k),slot)),
    clear: () => seen.delete(field)
  };
  return {order, size:[field.width,field.height], labels:order.map(k => byKey.get(k).origin)};
}

// Exercise the player-facing controls as well as the renderer and loader APIs.
async function launch(page, mode, order, labels) {
  const first = Math.max(0,labels.indexOf('official'));
  const uid = i => order[i].split('/')[0];
  const other = complement && mode==='versus' ? order.indexOf(xof+'/oc-zombie-atelier') :
    order.findIndex((_,i) => uid(i)!==uid(first) && labels[i]!==labels[first]);
  const second = other<0 ? order.findIndex((_,i) => uid(i)!==uid(first)) : other;
  assert.ok(second>=0);
  const keys = [order[first],order[second]];
  const pair = keys.map(k=>k.split('/'));
  await page.evaluate(([a,b]) => {
    if (window.__CQC055Versus) __CQC055Versus.select(a[0],b[0]);
    else {
      document.querySelector('[data-player="'+a[0].slice(6)+'"]').click();
      const opponent = document.getElementById('opponent');
      opponent.value = b[0].slice(6);
      opponent.dispatchEvent(new Event('change'));
    }
  },pair);
  for (const [slot,[,id]] of pair.entries()) {
    await page.locator('#mobile-costume-p'+(slot+1)+'-pass17').evaluate((el,id) => {
      el.value=id;
      el.dispatchEvent(new Event('change',{bubbles:true}));
    },id);
  }
  await page.waitForFunction(pair => pair.every(([uid,id],slot) => CQC_COSTUMES_PASS17.chosen(slot,uid)===id &&
    document.getElementById('mobile-costume-p'+(slot+1)+'-pass17').value===id),pair);
  await page.evaluate(()=>wardrobeCheck.clear());
  if (mode==='versus') {
    await page.locator('#launch').click();
    await page.locator('#stageConfirmPass17').click();
    await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight');
  } else {
    await page.evaluate(()=>{ CQC.start(); });
    await page.waitForFunction(()=>CQC.match?.phase==='fight');
  }
  await page.waitForFunction(keys => wardrobeCheck.pairReady(keys),keys);
  const active = await page.evaluate(()=>{
    const game = window.__CQC055Versus, state = game ? game.getState() : CQC.match;
    return game ? [state.a,state.b].map(p=>[p.f.uid,p.f.costume,p.face]) :
      state.fighters.map(p=>['core__'+p.id,p.costume,p.facing]);
  });
  assert.deepEqual(active,pair.map((p,i)=>[...p,i?-1:1]));
  return active;
}

const expected = [], retained = [];
if (!smoke) {
  const manifests = restoration ? ['../restitution/sources'] :
    complement ? ['../complements/sources'] : ['oc','of','atelier','gala'];
  for (const name of manifests) {
    const data = await readFile(local('../'+name+'.json'),'utf8');
    for (const {uid,id,label,family,origin,p50Id,scale} of JSON.parse(data))
      expected.push({uid,id,label,family,origin,...(restoration ? {p50Id,scale} : {})});
  }
  if (restoration) {
    const prior = JSON.parse(await readFile(local('../../complements/sources.json'),'utf8'));
    assert.equal(prior.length,26);
    assert.equal(expected.length,10);
    assert.equal(expected.find(r=>r.uid==='npc53__malak_tpp' && r.id==='official--captive')?.scale,0.68);
    for (const row of expected.slice()) {
      const original = row.id.replace(/-archives$/,'');
      assert.equal(original,row.p50Id);
      assert.equal(row.origin,'official');
      const matches = prior.filter(r=>r.uid===row.uid && r.id===original);
      assert.equal(matches.length,original===row.id ? 0 : 1,row.uid+'/'+original);
      if (!matches.length) continue;
      const {uid,id,label,family,origin} = matches[0];
      assert.notEqual(label,row.label);
      assert.equal(origin,'official');
      retained.push(uid+'/'+id);
      expected.push({uid,id,label,family,origin});
    }
    assert.equal(retained.length,6);
    assert.equal(new Set(expected.map(r=>r.uid+'/'+r.id)).size,16);
  } else if (complement) {
    const outfits = expected.filter(r=>r.uid===xof && r.origin==='invented');
    assert.equal(outfits.length,7);
    assert.deepEqual(outfits.map(r=>r.family).sort(),['cyborg','furry','metalgear','retro','survive','tuxedo','zombie']);
    assert.equal(outfits.find(r=>r.family==='zombie').id,'oc-zombie-atelier');
  } else assert.equal(expected.length,2039);
}
const hashes = await trace();
const errors = [], failed = [], summary = {};
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',headless:true,
    args:['--disable-component-update','--disk-cache-size=1000000']});
  for (const mode of ['versus','core']) {
    const route = mode==='versus' ? 'unified-versus-v055.html?original=parallaxe' : 'core-v032.html';
    const preview = [], matches = [], clipped = [];
    const page = await browser.newPage({viewport:{width:1440,height:1000}});
    page.setDefaultTimeout(90000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    page.on('response',r=>{if(!r.ok() && r.url().includes('/assets/')) failed.push([r.url(),r.status()]);});
    await page.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
    await page.goto(base+'modules/'+route,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const {order,size,labels} = await page.evaluate(instrument,{smoke,complement,restoration,expected,retained});
    if (!smoke) {
      const keys = expected.filter(r=>mode==='versus' || r.uid.startsWith('core__')).map(r=>r.uid+'/'+r.id);
      assert.deepEqual([...order].sort(),keys.sort());
    }
    assert.ok(order.length>1);
    console.log(mode,order.length,'choices');
    for (let i=0; i<order.length; i+=16) {
      preview.push(...await page.evaluate(async keys=>{
        const rows=[];
        for (const k of keys) rows.push(await wardrobeCheck.preview(k));
        return rows;
      },order.slice(i,i+16)));
      if (preview.length%128===0 || preview.length===order.length) console.log(mode,preview.length,'preview pairs');
    }
    assert.deepEqual(preview.map(p=>p[0]),order);
    // Launch the menu match using only newly delivered options.
    const selectable = (_,i)=>!retained.includes(order[i]);
    const active = await launch(page,mode,order.filter(selectable),labels.filter(selectable));
    console.log(mode,'launch',JSON.stringify(active));
    if (mode==='versus') {
      // A ring covering every UID + costume key once on each side.
      for (let i=0; i<order.length; i+=16) {
        const pairs = order.slice(i,i+16).map((k,n) => [k,order[(i+n+1)%order.length]]);
        const frames = await page.evaluate(async pairs=>{
          const rows=[];
          for (const p of pairs) rows.push(await wardrobeCheck.match(...p));
          return rows;
        },pairs);
        matches.push(...frames);
        for (const frame of frames) for (const slot of [0,1]) {
          const [x,y,x1,y1] = frame[slot+2];
          if (x<0 || y<0 || x1>size[0] || y1>size[1]) clipped.push([frame[slot],slot,frame[slot+2]]);
        }
        if (matches.length%128===0 || matches.length===order.length) console.log(mode,matches.length,'matches',clipped.length,'off-canvas bounds');
      }
      for (const slot of [0,1]) assert.deepEqual(matches.map(p=>p[slot]).sort(),[...order].sort());
    }
    if (restoration) {
      const visible = new Map(preview.map(([key,,,right,left])=>[key,[right,left]]));
      assert.equal(new Set(preview.map(row=>row[3])).size,preview.length,'Repeated right artwork');
      assert.equal(new Set(preview.map(row=>row[4])).size,preview.length,'Repeated left artwork');
      const previous = retained.filter(k=>visible.has(k));
      const coexistence = [];
      for (const k of previous) {
        const added = k+'-archives';
        assert.ok(visible.has(added),added);
        // Mirror matches are the direct test that two choices for the same UID
        // stay independent when equipped simultaneously by opposite players.
        if (mode==='versus') {
          for (const pair of [[k,added],[added,k]]) {
            const frame = await page.evaluate(pair=>wardrobeCheck.match(...pair),pair);
            assert.deepEqual(frame.slice(0,2),pair);
            for (const [x,y,x1,y1] of frame.slice(2)) assert.ok(x>=0 && y>=0 && x1<=size[0] && y1<=size[1]);
            coexistence.push(pair);
          }
        }
      }
      if (mode==='versus') assert.equal(coexistence.length,12);
      summary[mode]={newChoices:order.length-previous.length,retainedChoices:previous.length,
        poseSHA256:Object.fromEntries(visible),sameFighterDuels:coexistence};
    }
    assert.deepEqual(clipped,[]);
    await page.close();
    summary[mode]={...summary[mode],choices:order.length,wardrobePreviews:preview.length*2,selectionPortraits:mode==='versus'?preview.length*2:0,
      coreActorDraws:mode==='core'?preview.length*2:0,firstFrames:matches.length,launch:active,clipped,previewSHA256:digest(JSON.stringify(preview)),matchSHA256:digest(JSON.stringify(matches))};
  }
  assert.deepEqual(hashes,await trace());
  assert.deepEqual(errors,[]);
  assert.deepEqual(failed,[]);
  const report = {browser:browser.version(), hashes, summary, errors, failed};
  if (!smoke && process.argv.includes('--write')) {
    const name = restoration ? 'restauration-report.json' : complement ? 'complement-report.json' : 'report.json';
    const temp = local(name+'.'+process.pid+'.tmp');
    await writeFile(temp,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    await rename(temp,local(name));
  }
  console.log(JSON.stringify(summary));
} finally {
  await browser?.close();
  server.close();
}
