import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createContext, Script} from 'node:vm';

const cqc = new URL('../public/cqc/', import.meta.url);
const script = name => {
  const file = 'src/cqc-' + name + '.js';
  return new Script(readFileSync(new URL(file, cqc), 'utf8'), {filename: file});
};
const install = ['sprite-renderer', 'pass17-costumes', 'pass19-costumes', 'pass17-core-costumes',
  'zombie-archive', 'pass19-native-wardrobe-library', 'pass19-native-wardrobe-ui'].map(script);
const costume = 'zombie-archive', uid = 'core__operator';
const pose = {uid, file: 'assets/zombie-archive/p01.png', x: 2, y: 1, w: 81, h: 116, pivot: [.5, 1], previewDatumX: 48};
const plain = x => JSON.parse(JSON.stringify(x));

function runtime({rows = [pose], storage = new Map(), existing, failure = false, client, extras} = {}) {
  const requests = [];
  class Image {
    set src(url) {
      this.url = url;
      if (!url) return;
      requests.push(url);
      this.naturalWidth = this.naturalHeight = 4096;
      queueMicrotask(() => this.onload?.());
    }
    decode() { return failure ? Promise.reject(Error('offline')) : Promise.resolve(); }
  }
  const entries = existing ? {[uid]: {default: 'original', options: [{id: 'original'}, existing]}} : {};
  const root = createContext({
    URL, AbortController, Image, setTimeout, clearTimeout, queueMicrotask,
    localStorage: {getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v)},
    CQC_COMBAT_SPRITE_CATALOG: {schema: 'cqc.combat-sprites/1', entries: {}},
    CQC_COMBAT_COSTUME_CATALOG: {schema: 'cqc.combat-costumes/1', entries},
    CQC_PASS19_COSTUME_REQUEST_DATA: {entries: {}},
    CQC_ZOMBIE_PAGES: rows,
    CQC_ZOMBIE_CORE_PAGES: extras?.CQC_ZOMBIE_CORE_PAGES,
    CQC_ZOMBIE_CORE_IDLES: extras?.CQC_ZOMBIE_CORE_IDLES,
    location: {pathname:'/cqc/modules/' + client + '.html'}
  });
  for (const program of install) program.runInContext(root);
  const source = root.CQC_NATIVE_WARDROBE_UI.createSource({root});
  return {root, requests, source, wardrobe: root.CQC_PASS19_COSTUMES, choices: root.CQC_COSTUMES_PASS17,
    renderer: root.CQC_COMBAT_SPRITES, core: root.CQC_PASS17_CORE_COSTUMES};
}

function context() {
  const draws = [], transforms = [];
  return {draws, transforms, save() {}, restore() {}, translate() {}, scale(...xy) { transforms.push(xy); },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {},
    drawImage(image, ...args) { draws.push([image.url, ...args]); }};
}

test('Both clients load one archive before the wardrobe UI and after the existing native costumes', () => {
  for (const route of ['core-v032', 'unified-versus-v055']) {
    const html = readFileSync(new URL('modules/' + route + '.html', cqc), 'utf8');
    let after = -1;
    for (const name of ['zombie-core-idles','zombie-core-pages']) {
      const tag = '<script src="../src/cqc-' + name + '.js"></script>';
      assert.equal(html.split(tag).length, route === 'core-v032' ? 2 : 1);
      if (route === 'core-v032') assert.ok(html.indexOf(tag) < html.indexOf('cqc-zombie-archive.js'));
    }
    for (const name of ['cyborg20-costumes-20261210','zombie-pages','zombie-archive','pass19-native-wardrobe-ui']) {
      const tag = '<script src="../src/cqc-' + name + '.js"></script>';
      assert.equal(html.split(tag).length, 2);
      assert.ok(html.indexOf(tag) > after);
      after = html.indexOf(tag);
    }
  }
});

test('Original, earlier zombie choices and their approval state are preserved', () => {
  const old = {id: 'decay', family: 'zombie', label: 'Dépouille'};
  const {root, choices, wardrobe} = runtime({existing: old});
  assert.equal(wardrobe.optionFor(uid,'decay'), old);
  assert.equal(wardrobe.optionFor(uid,costume), null);
  assert.equal(choices.select(0,uid,costume), false);
  assert.deepEqual(plain(root.CQC_ZOMBIE_ARCHIVE.uids), []);
  const rejected = runtime({rows: [
    {...pose, file:'assets/zombie-archive/../other.png'},
    {...pose, file:'https://example.org/a.png'}, {...pose, x:-1}, {...pose, pivot:[0,2]}
  ]});
  assert.equal(rejected.renderer.has(uid,{costume}), false);
  assert.equal(rejected.wardrobe.selectable(uid,costume), false);
});

test('Both slots can select a static archive on a procedural base and recover the same choices after reload', async () => {
  const storage = new Map();
  const {root, choices, source, requests, renderer, wardrobe} = runtime({storage, rows: [pose,pose]});
  assert.equal(renderer.has(uid),false);
  assert.deepEqual(plain(choices.optionsFor(uid).map(o=>o.id)), ['original', costume]);
  assert.deepEqual(plain(source.availableFor(uid).map(o=>o.id)), [costume]);
  assert.equal(source.availableFor('other__operator').length,0);
  assert.equal(requests.length,0);
  assert.equal(renderer.validateCostumeEntry(uid, wardrobe.optionFor(uid,costume).sprite),false);
  assert.equal(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid],undefined);
  assert.equal(wardrobe.report().readyNativeVariants,0);
  assert.equal((await source.select(0,uid,costume)).committed,true);
  assert.equal(choices.chosen(1,uid),'original');
  assert.equal((await source.select(1,uid,costume)).committed,true);
  assert.equal(choices.select(0,uid,'original'),true);
  const restored = runtime({storage});
  assert.equal(restored.choices.chosen(0,uid),'original');
  assert.equal(restored.choices.chosen(1,uid),costume);
  assert.equal(requests.length,1);
  assert.ok(requests[0].endsWith('/'+pose.file));
});

test('Failed decoding never commits, and a retry loads the same archived page', async () => {
  const {choices, source, requests, renderer} = runtime({failure:true});
  for (const retry of [false,true]) {
    const result = await source.select(0,uid,costume,{retry});
    assert.equal(result.committed,false);
    assert.equal(choices.chosen(0,uid),'original');
    assert.equal(renderer.status(uid,{costume}).ready,false);
    assert.equal(renderer.draw(context(),{uid,costume},0,0),false);
  }
  assert.equal(requests.length,2);
});

test('Selection, core and versus retain the same source on attacks, left-facing turns and reconfiguration', async () => {
  const {root, renderer, source, core} = runtime();
  const fighters = [{uid,costume},{uid,costume}];
  const result = await root.CQC_NATIVE_WARDROBE.prepareSlots(fighters);
  assert.equal(result.ready,true);
  assert.equal(renderer.retainFighters(fighters),1);
  renderer.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG);
  const state = {fighters:[{id:'operator',facing:1},{id:'operator',facing:-1}],options:{costumes:[costume,costume]}};
  core.applyActors(state);
  for (const [slot, face] of [1,-1].entries()) {
    const fighter = fighters[slot], actor = state.fighters[slot];
    assert.equal(actor.costume,costume);
    assert.equal(renderer.status(uid,{costume,action:'walk',face}).ready,true);
    const c = context();
    assert.equal(source.drawPreview(c, fighter, {x:0,y:0,width:150,height:200},face),true);
    assert.equal(core.drawActor(c, actor, 0),true);
    assert.equal(renderer.draw(c,fighter,0,0,face,1,{attack:true}),true);
    assert.equal(renderer.draw(c,fighter,0,0,face,1,{ko:true}),true);
    assert.equal(c.draws.length,4);
    for (const [url,x,y,w,h] of c.draws) {
      assert.ok(url.endsWith('/' + pose.file));
      assert.deepEqual([x,y,w,h],[pose.x,pose.y,pose.w,pose.h]);
    }
    assert.ok(c.transforms.every(([sx,sy])=>Math.sign(sx)===face && sy>0));
  }
});

test('Every shipped archive choice resolves to an in-bounds local PNG and exposes both previews', async () => {
  const pages = createContext({});
  pages.window = pages;
  script('zombie-pages').runInContext(pages);
  const rows = pages.CQC_ZOMBIE_PAGES;
  const {root, renderer, wardrobe, source} = runtime({rows});
  assert.equal(rows.length,333);
  assert.equal(root.CQC_ZOMBIE_ARCHIVE.uids.length, rows.length);
  const files = new Map();
  for (const row of rows) {
    const {uid, file, x, y, w, h} = row;
    if (!files.has(file)) {
      const bytes = readFileSync(new URL(file,cqc));
      assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      files.set(file,{w:bytes.readUInt32BE(16),h:bytes.readUInt32BE(20),sha:createHash('sha256').update(bytes).digest('hex')});
    }
    const page = files.get(file);
    assert.ok(x+w<=page.w && y+h<=page.h, uid);
    if (row.sha256) assert.equal(row.sha256,page.sha);
    const option = wardrobe.optionFor(uid,costume);
    assert.equal(option.provenance.sourceUID,uid);
    assert.equal(option.sprite,renderer.getEntry(uid,{costume}));
    assert.equal(source.availableFor(uid).filter(o=>o.id===costume).length,1);
    assert.equal(await renderer.whenReady(uid,{costume}),true);
    for (const face of [1,-1]) {
      const c = context();
      assert.equal(source.drawPreview(c,{uid,costume},{x:0,y:0,width:192,height:256},face),true,uid);
      assert.deepEqual(c.draws[0].slice(1,5),[x,y,w,h]);
      assert.equal(Math.sign(c.transforms[0][0]),face);
    }
  }
});

test('Core recovers exactly 11 same-UID costumes while Versus retains its original action sets', async () => {
  const extras = createContext({});
  extras.window = extras;
  for (const name of ['zombie-pages','zombie-core-pages','zombie-core-idles']) script(name).runInContext(extras);
  const rows = extras.CQC_ZOMBIE_PAGES;
  const vs = runtime({client:'unified-versus-v055',rows,extras});
  const {root,renderer,source,choices,core} = runtime({client:'core-v032',rows,extras});
  assert.equal(vs.root.CQC_ZOMBIE_ARCHIVE.uids.length,333);
  assert.equal(vs.root.CQC_ZOMBIE_ARCHIVE.coreOnly.length,0);
  assert.equal(root.CQC_ZOMBIE_ARCHIVE.uids.length,344);
  const keys = root.CQC_ZOMBIE_ARCHIVE.coreOnly;
  assert.equal(keys.length,11);
  const old = JSON.parse(readFileSync(new URL('../docs/cqc-reprise/2026-12-12/field/archive/catalogue.json',import.meta.url)));
  const zombies = mode => new Set(old.keys.filter(([m,u,,f])=>m===mode && u.startsWith('core__') && f==='zombie').map(row=>row[1]));
  const previous = zombies('core');
  assert.deepEqual([...keys].sort(), [...zombies('versus')].filter(k=>!previous.has(k)).sort());
  let paired = 0;
  for (const key of keys) {
    assert.equal(vs.wardrobe.optionFor(key,costume),null);
    assert.equal(source.availableFor(key).filter(item=>item.family==='zombie').length,1);
    const entry = renderer.getEntry(key,{costume});
    assert.equal(entry.uid,key);
    assert.equal(choices.select(1,key,costume),true);
    assert.equal(await renderer.whenReady(key,{costume}),true);
    assert.equal(renderer.retainFighters([{uid:key,costume}]),entry.mirror ? 1 : 2);
    if (!entry.mirror) paired++;
    for (const face of [1,-1]) {
      const which = face===-1 && !entry.mirror ? 'oppositeActions' : 'actions';
      const frame = entry[which].idle.frames[0];
      const bytes = readFileSync(new URL(frame.file,cqc));
      const [x,y,w,h] = frame.rect;
      assert.ok(x+w<=bytes.readUInt32BE(16) && y+h<=bytes.readUInt32BE(20));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),frame.sha256);
      if (!entry.mirror) {
        const path = new URL('metadata-v1.json', new URL(frame.file,cqc));
        const source = JSON.parse(readFileSync(path)).option.sprite;
        assert.equal(source.uid,key);
        const original = source[which].idle.frames[0];
        for (const field of ['file','sha256','rect','pivot','clipPolygon','previewDatumX','previewStatureBounds']) {
          assert.deepEqual(plain(frame[field]),original[field],key+' / '+field);
        }
        assert.equal(entry.sourceFrameHeights[frame.file],source.sourceFrameHeights[frame.file]);
      }
      const c=context(), actor={id:key.slice(6),facing:face,costume};
      assert.equal(core.drawActor(c,actor,0),true);
      assert.ok(c.draws[0][0].endsWith('/'+frame.file));
      assert.deepEqual(c.draws[0].slice(1,5),plain(frame.rect));
      assert.equal(Math.sign(c.transforms[0][0]),entry.mirror ? face : 1);
    }
  }
  assert.equal(paired,5);
});

// CQC_ZOMBIE_BROWSER=1 CQC_BROWSER_PATH=/usr/bin/chromium node --test scripts/test-cqc-zombie-routing-20261212.mjs
if (process.env.CQC_ZOMBIE_BROWSER === '1') test('Core first painted duel frame uses both archives for all 69 additions', async t=>{
  const {chromium,server}=await import('../docs/cqc-reprise/2026-12-12/scale/archive/local-browser.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disk-cache-size=256000','--disable-component-update']});
  t.after(()=>browser.close());
  const page=await browser.newPage(), origin='http://127.0.0.1:'+server.address().port;
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin ? r.continue() : r.abort());
  await page.goto(origin+'/modules/core-v032.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(()=>{
    document.querySelector('[data-mode=cpu]').click();
    for(const slot of [1,2]){
      const select=document.getElementById('mobile-costume-p'+slot+'-pass17');
      if(!select.options.length)throw Error('Missing costume control');
    }
    const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage, seen=new WeakMap();
    // Record the real draw calls on the scene that was presented to #game.
    proto.drawImage=function(source,...args){
      const value=draw.call(this,source,...args);
      if(!CQC.playing||window.firstFrame)return value;
      if(source instanceof HTMLCanvasElement&&this.canvas.id==='game'&&args.length===4) {
        window.firstFrame=seen.get(source)||[];
        seen.delete(source);
      }else if(source instanceof HTMLImageElement && args.length===8){
        if(!seen.has(this.canvas))seen.set(this.canvas,[]);
        seen.get(this.canvas).push({file:new URL(source.src).pathname.slice(1),rect:args.slice(0,4),
          face:Math.sign(this.getTransform().a)});
      }
      return value;
    };
  });
  const additions=await page.evaluate(()=>CQC_ZOMBIE_ARCHIVE.uids.filter(u=>u.startsWith('core__')&&CQC.roster[u.slice(6)]));
  assert.equal(additions.length,69);
  for (const [i,uid] of additions.entries()){
    const pair=[uid,additions[(i+1)%additions.length]];
    await page.evaluate(({pair,costume})=>{
      if(CQC.playing)CQC.menu();
      document.querySelector('[data-player="'+pair[0].slice(6)+'"]').click();
      const opponent=document.getElementById('opponent');
      opponent.value=pair[1].slice(6);
      opponent.dispatchEvent(new Event('change'));
      for(let slot=0;slot<2;slot++){
        const select=document.getElementById('mobile-costume-p'+(slot+1)+'-pass17');
        select.value=costume;
        select.dispatchEvent(new Event('change'));
        if(CQC_COSTUMES_PASS17.chosen(slot,pair[slot])!==costume)throw Error('Cannot equip '+pair[slot]);
      }
    },{pair,costume});
    if(i===0)for(const [width,height] of [[320,720],[390,844],[844,390],[980,768],[1440,1000]]){
      await page.setViewportSize({width,height});
      const controls=await page.evaluate(()=>[...document.querySelectorAll('.costume-core-pass17 .cqc-wardrobe-slot-pass19')].map(row=>{
        const s=row.querySelector('select').getBoundingClientRect(),b=row.querySelector('button').getBoundingClientRect();
        return s.width>=72&&s.left>=0&&s.right<=b.left&&b.right<=innerWidth+1&&b.width>0;
      }));
      assert.deepEqual(controls,[true,true],'Core controls '+width+'×'+height);
    }
    await page.evaluate(()=>{window.firstFrame=null;CQC.start();});
    await page.waitForFunction(()=>window.firstFrame!==null,null,{timeout:20000});
    const views=await page.evaluate(({pair,costume})=>pair.map((uid,i)=>{
      const actor=CQC.match.fighters[i], entry=CQC_COMBAT_SPRITES.getEntry(uid,{costume});
      const back=i===1&&entry.oppositeActions;
      const frame=(back||entry.actions).idle.frames[0];
      return ['core__'+actor.id,actor.costume,window.firstFrame.some(call=>
        call.file===frame.file && call.rect.join()===frame.rect.join() && call.face===(i===1&&!back?-1:1))];
    }),{pair,costume});
    assert.deepEqual(views,pair.map(key=>[key,costume,true]));
  }
  assert.deepEqual(errors,[]);
});
