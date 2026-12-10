/* Native historical wardrobe evidence. This viewer never admits a combat option. */
(function (root) {
  'use strict';
  if (root.CQC_RECONCILED_STATIC_COSTUMES_20261210) return;
  const COMMIT = 'c7e053d23055b65456700aba4abd68070d2c6077';
  const RAW = 'https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
  const DIRECTORY = 'docs/cqc-reprise/pass50/static-poses/catalogue/';
  const SOURCE_URL = RAW + COMMIT + '/' + DIRECTORY + 'manifest.json';
  const localCatalog = root.document?.currentScript?.src ? new URL('../data/costume-archives-p50-20261210.json',root.document.currentScript.src).href : SOURCE_URL;
  const PIN = Object.freeze({url:localCatalog,sourceURL:SOURCE_URL,sha256:'125a19e22315c67a0c95dfd507cc0930bd567c726dcb213569cdfc75a0e7e753',sourceSHA256:'ea4176adb8704ea6ae8e479a7ce261311f853fad3dc808af5a2e57e09a3d4e0b',commit:COMMIT,entries:3369});
  const statuses = Object.freeze({drawn:'Dessin conservé',review:'À vérifier',missing:'Source à compléter'});
  const origins = Object.freeze({original:'Tenue d’origine',official:'Archives officielles',invented:'Création CQC'});
  const families = Object.freeze({original:'Tenue d’origine',retro:'Rétro',nextgen:'Nouvelle génération',cyborg:'Châssis cybernétique',survive:'Dité',metalgear:'Metal Gear',tuxedo:'Tenue de soirée',zombie:'Mort-vivant',furry:'Totem animal',canonical:'Tenue officielle'});
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const safeId = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,179}$/.test(value);
  const safePath = value => typeof value === 'string' && /^assets\/(source-pages|reused-sources|native-sources|composite-sources)\/[a-zA-Z0-9_./-]+\.png$/.test(value) && !value.split('/').some(part => part === '.' || part === '..');
  const text = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function referenceURL(value) {
    try {const url = new URL(value);return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;} catch {return null;}
  }
  function sourceURL(entry) {
    if (!entry?.source || entry.generationGuard || entry.generationPermitted === false) return null;
    const source = entry.source;
    if (!/^[a-f0-9]{64}$/.test(source.sha256 || '') || source.verified !== true) throw Error('Empreinte de source absente');
    if (source.immutableURL) {
      const url = new URL(source.immutableURL);
      if (url.protocol !== 'https:' || url.hostname !== 'raw.githubusercontent.com' || url.username || url.password || url.search || url.hash || !/^\/darknigthmare\/shadow-codec-ops\/[a-f0-9]{40}\/.+\.png$/.test(url.pathname) || decodeURIComponent(url.pathname).split('/').some(part => part === '.' || part === '..')) throw Error('Source historique non épinglée');
      return url.href;
    }
    if (!safePath(source.src)) throw Error('Chemin de source invalide');
    return RAW + COMMIT + '/' + DIRECTORY + source.src;
  }
  function normalizeManifest(input) {
    if (input?.schema !== 'cqc.static-pose-catalog/1' || !Array.isArray(input.entries)) throw Error('Catalogue d’archives invalide');
    const keys = new Set();
    const entries = input.entries.map(row => {
      if (!safeId(row.uid) || !safeId(row.costumeId) || !Object.hasOwn(statuses,row.status) || !Object.hasOwn(origins,row.origin)) throw Error('Fiche d’archive invalide');
      const key = row.uid + ':' + row.costumeId;
      if (keys.has(key)) throw Error('Fiche d’archive en double');keys.add(key);
      if (row.facing !== 'right') throw Error('Orientation d’archive inattendue');
      if (row.source) {
        const source = row.source,frame = row.frame;
        if (!/^[a-f0-9]{64}$/.test(source.sha256 || '') || !source.verified || !Number.isInteger(source.width) || !Number.isInteger(source.height) || source.width < 1 || source.height < 1 || !frame || !Array.isArray(frame.rect) || frame.rect.length !== 4 || !frame.rect.every(finite)) throw Error('Cadre natif absent');
        const [x,y,w,h] = frame.rect;
        if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > source.width || y + h > source.height) throw Error('Cadre hors de la source');
        if (frame.pivot && (!Array.isArray(frame.pivot) || frame.pivot.length !== 2 || !frame.pivot.every(value => finite(value) && value >= 0 && value <= 1))) throw Error('Point d’appui invalide');
        for (const polygon of [frame.clipPolygon,...(frame.clipHoles || [])].filter(Boolean)) if (!Array.isArray(polygon) || polygon.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(finite))) throw Error('Contour d’archive invalide');
        if (!row.generationGuard && row.generationPermitted !== false) sourceURL(row);
      }
      return Object.freeze({...row,key,combatSelectable:false,availableDirections:Object.freeze(['right'])});
    });
    return Object.freeze({entries:Object.freeze(entries),aliasesCoveredByOriginal:input.aliasesCoveredByOriginal || [],additionalDistinctIncarnations:input.additionalDistinctIncarnations || []});
  }
  function incarnationLabel(entry) {return entry.uid === 'core__snake_pw' ? '1974 — Peace Walker · Big Boss' : entry.era || entry.incarnation || entry.character;}
  function filter(entries,values = {}) {
    const query = text(values.query);
    return entries.filter(row => (!query || text([row.character,row.uid,row.costume,row.era,row.incarnation].join(' ')).includes(query)) && (!values.status || row.status === values.status) && (!values.origin || row.origin === values.origin) && (!values.family || row.family === values.family) && (!values.uid || row.uid === values.uid));
  }
  function placement(frame,width,height) {
    const [, ,w,h] = frame.rect,[px,py] = frame.pivot || [.5,1];
    const bodyHeight = frame.bodyBounds?.[3] || h;
    const halfWidth = Math.max(1,width / 2 - 12);
    const scale = Math.min((height - 44) / bodyHeight,px > 0 ? halfWidth / (px * w) : Infinity,px < 1 ? halfWidth / ((1 - px) * w) : Infinity);
    return {x:width / 2 - px * w * scale,y:height - 18 - py * h * scale,scale};
  }
  async function digest(bytes) {return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes)),value => value.toString(16).padStart(2,'0')).join('');}
  let loaded = null;
  async function load() {
    if (!loaded) loaded = (async () => {
      const response = await root.fetch(PIN.url,{cache:'force-cache',credentials:'omit'});
      if (!response.ok) throw Error('Le catalogue d’archives est indisponible');
      const bytes = await response.arrayBuffer();
      if (await digest(bytes) !== PIN.sha256) throw Error('L’empreinte du catalogue a changé');
      const catalog = normalizeManifest(JSON.parse(new TextDecoder().decode(bytes)));
      if (catalog.entries.length !== PIN.entries) throw Error('Catalogue d’archives incomplet');
      return catalog;
    })().catch(error => {loaded = null;throw error;});
    return loaded;
  }
  const images = new Map(),paintRequests = new WeakMap();
  function retireImage(record) {
    record.retired = true;
    if (!record.users && record.bitmap) {record.bitmap.close();record.bitmap = null;}
  }
  async function imageFor(entry) {
    const url = sourceURL(entry);if (!url) return null;
    const key = entry.source.sha256;
    let record = images.get(key);
    if (record) {images.delete(key);images.set(key,record);}
    else {
      record = {users:0,retired:false,bitmap:null,promise:null};
      record.promise = (async () => {
        const response = await root.fetch(url,{cache:'force-cache',credentials:'omit'});
        if (!response.ok) throw Error('L’image d’archive est indisponible');
        const bytes = await response.arrayBuffer();
        if (await digest(bytes) !== key) throw Error('L’empreinte de l’image a changé');
        const bitmap = await root.createImageBitmap(new Blob([bytes],{type:'image/png'}));
        if (bitmap.width !== entry.source.width || bitmap.height !== entry.source.height) {bitmap.close();throw Error('Le cadrage de cette archive doit être revu');}
        record.bitmap = bitmap;return bitmap;
      })().catch(error => {if (images.get(key) === record) images.delete(key);retireImage(record);throw error;});
      images.set(key,record);
    }
    record.users++;
    while (images.size > 12) {const oldest = images.keys().next().value;const value = images.get(oldest);images.delete(oldest);retireImage(value);}
    let released = false;
    const release = () => {if (released) return;released = true;record.users--;if (record.retired) retireImage(record);};
    try {return {bitmap:await record.promise,release};} catch (error) {release();throw error;}
  }
  async function paint(canvas,entry) {
    const request = {};paintRequests.set(canvas,request);let lease;
    try {
    lease = await imageFor(entry);if (!lease || paintRequests.get(canvas) !== request || canvas.isConnected === false) return false;
    const bitmap = lease.bitmap;
    const width = Math.max(100,canvas.clientWidth || 260),height = Math.max(100,canvas.clientHeight || 300);
    const ratio = Math.min(root.devicePixelRatio || 1,2);canvas.width = Math.round(width * ratio);canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
    const frame = entry.frame,place = placement(frame,width,height),[x,y,w,h] = frame.rect;
    ctx.save();ctx.translate(place.x,place.y);ctx.scale(place.scale,place.scale);ctx.imageSmoothingEnabled = entry.family !== 'retro';
    if (frame.clipPolygon) {
      ctx.beginPath();for (const polygon of [frame.clipPolygon,...(frame.clipHoles || [])]) {polygon.forEach(([a,b],index) => index ? ctx.lineTo(a*w,b*h) : ctx.moveTo(a*w,b*h));ctx.closePath();}ctx.clip('evenodd');
    }
    ctx.drawImage(bitmap,x,y,w,h,0,0,w,h);ctx.restore();return true;
    } catch (error) {if (paintRequests.get(canvas) !== request) return false;throw error;
    } finally {lease?.release();}
  }
  const api = Object.freeze({version:'reconciled-static-archives-20261210/1',catalogPin:PIN,statuses,origins,families,sourceURL,referenceURL,normalizeManifest,filter,placement,incarnationLabel,load,paint,get combatOptionsAdded() {return root.CQC_RECONCILED_COMBAT_COSTUMES_20261210?.accepted || 0;}});
  root.CQC_RECONCILED_STATIC_COSTUMES_20261210 = api;
  if (!root.document?.querySelector('[data-costume-archive-viewer]')) return;
  const document = root.document,$ = id => document.getElementById(id);
  const state = {entries:[],rows:[],page:0,serial:0,size:16};
  const make = (tag,className,value) => {const node = document.createElement(tag);if (className) node.className = className;if (value !== undefined) node.textContent = value;return node;};
  function details(entry) {
    $('archive-detail-name').textContent = entry.character + ' — ' + entry.costume;
    $('archive-detail-era').textContent = incarnationLabel(entry);
    $('archive-detail-status').textContent = entry.generationGuard ? 'Dossier réservé — source à compléter' : statuses[entry.status] + ' · vue droite';
    $('archive-detail-note').textContent = entry.note || 'La vue opposée et les mouvements restent à compléter avant la préparation au duel.';
    const canvas = $('archive-detail-canvas');canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    $('archive-detail').showModal();
    paint(canvas,entry).catch(error => {$('archive-detail-status').textContent = error.message;});
    const sources = $('archive-detail-sources');sources.replaceChildren();const seen = new Set();
    for (const ref of entry.references || []) {const href = referenceURL(typeof ref === 'string' ? ref : ref.url);if (!href || seen.has(href)) continue;seen.add(href);const link = make('a','',ref.scope || new URL(href).hostname);link.href = href;link.target = '_blank';link.rel = 'noopener noreferrer';sources.append(link);}
  }
  function render() {
    const serial = ++state.serial,grid = $('archive-grid');grid.replaceChildren();
    const pages = Math.max(1,Math.ceil(state.rows.length/state.size));state.page = Math.min(state.page,pages-1);
    $('archive-page').textContent = 'Page ' + (state.page+1) + ' / ' + pages;
    $('archive-previous').disabled = state.page === 0;$('archive-next').disabled = state.page + 1 >= pages;
    $('archive-summary').textContent = state.rows.length ? 'Chaque vue conserve son époque et son statut de relecture.' : 'Aucun dossier ne correspond à cette recherche.';
    for (const entry of state.rows.slice(state.page*state.size,(state.page+1)*state.size)) {
      const card = make('article','archive-card'),canvas = make('canvas','archive-portrait');canvas.setAttribute('aria-label',entry.character + ', ' + entry.costume + ', vue droite');
      const name = make('h2','',entry.character),outfit = make('p','archive-outfit',entry.costume),era = make('p','archive-era',incarnationLabel(entry)),status = make('p','archive-status',entry.generationGuard ? 'Dossier réservé' : statuses[entry.status]),direction = make('p','archive-direction','Vue droite');
      const button = make('button','archive-inspect','Examiner la tenue');button.type = 'button';button.addEventListener('click',() => details(entry));
      card.append(canvas,name,outfit,era,status,direction,button);grid.append(card);
      if (entry.source && !entry.generationGuard && entry.generationPermitted !== false) paint(canvas,entry).then(painted => {if (serial === state.serial && painted) card.dataset.nativeReady = 'true';}).catch(error => {if (serial === state.serial) status.textContent = error.message;});
      else status.textContent = entry.generationGuard ? 'Dossier réservé — pas de substitution' : 'Source à compléter';
    }
  }
  function update() {state.page = 0;state.rows = filter(state.entries,{query:$('archive-query').value,status:$('archive-status').value,origin:$('archive-origin').value,family:$('archive-family').value});render();}
  for (const [id,values] of [['archive-status',statuses],['archive-origin',origins],['archive-family',families]]) for (const [value,label] of Object.entries(values)) {const option = make('option','',label);option.value=value;$(id).append(option);}
  for (const id of ['archive-query','archive-status','archive-origin','archive-family']) $(id).addEventListener(id === 'archive-query' ? 'input' : 'change',update);
  $('archive-previous').addEventListener('click',() => {state.page--;render();});$('archive-next').addEventListener('click',() => {state.page++;render();});
  $('archive-command').addEventListener('click',event => {if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || root.parent === root || root.location.origin === 'null') return;event.preventDefault();root.parent.postMessage({type:'cqc-admin-close'},root.location.origin);});
  $('archive-detail-close').addEventListener('click',() => $('archive-detail').close());
  const params = new URLSearchParams(root.location.search);$('archive-query').value = params.get('uid') || '';
  $('archive-retry').addEventListener('click',start);
  async function start() {
    $('archive-loading').hidden=false;$('archive-retry').hidden=true;$('archive-loading').textContent='Ouverture du vestiaire d’archives…';
    try {const catalog=await load();state.entries=catalog.entries;update();$('archive-loading').hidden=true;
      const wanted=params.get('costume');if (wanted) {const entry=state.entries.find(row=>row.uid===params.get('uid')&&row.costumeId===wanted);if(entry) details(entry);}
    } catch (error) {$('archive-loading').textContent=error.message;$('archive-retry').hidden=false;}
  }
  start();
})(globalThis);

/* Two independently reviewed views per official costume; historical single views stay read-only. */
(function (root) {
  'use strict';
  if (root.CQC_RECONCILED_COMBAT_COSTUMES_20261210) return;
  const additions = [
  {
    "uid": "core__snake_pw",
    "option": {
      "id": "pw-tuxedo",
      "label": "Tuxedo — Peace Walker",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake_pw",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Tuxedo costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "costumeName": "Tuxedo",
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
            "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://models.spriters-resource.com/media/preview_icons/328/331650.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/331650.png",
            "sha256": "409ef6030ab954995c92490fea2c7f466be3412f105aca3f0226dd832ff31ed7",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
            "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          }
        ],
        "historicalCostumeId": "official--tuxedo"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__snake_pw",
        "name": "BIG BOSS — PEACE WALKER",
        "game": "Metal Gear Solid Peace Walker (PSP2010)",
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Tuxedo costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 491,
        "sourceFrameHeights": {
          "assets/reconciled-20261210/pw-official-left/pw-tuxedo-right-native.png": 491,
          "assets/reconciled-20261210/pw-official-left/official--tuxedo-left.png": 1502
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
          "reviewedAt": "2026-12-10",
          "sourceKind": "official-game-reference",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
              "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://models.spriters-resource.com/media/preview_icons/328/331650.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/331650.png",
              "sha256": "409ef6030ab954995c92490fea2c7f466be3412f105aca3f0226dd832ff31ed7",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
              "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            }
          ],
          "limits": [
            "Generated native2.5D adaptation of2010PSP clothing and Konami identity; not an original extracted game model or absolute1:1 certification.",
            "Original right PNG is byte-identical; its opaque pose bounds receive three native transparent pixels of crop margin and remeasured sole contacts.",
            "New left is independently generated, not a horizontal mirror. RIGHT eyepatch/holster/knee remain anatomically correct; fatigues retain right-handed low-ready grip.",
            "Texture references establish clothing colors/pattern family but hidden-back geometry and every UV detail are not certified.",
            "One idle pose per facing only. Animation, gameplay timings, muzzle/contact motion and native4K remain outside this pair delivery."
          ],
          "independentReviewFile": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReviewSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "independentReport": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReportSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "rightSourceSHA256": "8abba9bb8aa8429d65b6934d6f76a1043521a240719a2d09acc266350d083202",
          "leftSourceSHA256": "1ab9533ebd00a8016ddf4cd8f6ae3e2fbd76863af25ac3ca66b2aa023f300c82",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          }
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/pw-tuxedo-right-native.png",
                "sha256": "8abba9bb8aa8429d65b6934d6f76a1043521a240719a2d09acc266350d083202",
                "rect": [
                  308,
                  6,
                  179,
                  497
                ],
                "pivot": [
                  0.5307262569832403,
                  0.993963782696177
                ],
                "previewDatumX": 95.0,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 176,
                  "bottom": 494
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/official--tuxedo-left.png",
                "sha256": "1ab9533ebd00a8016ddf4cd8f6ae3e2fbd76863af25ac3ca66b2aa023f300c82",
                "rect": [
                  236,
                  17,
                  538,
                  1508
                ],
                "pivot": [
                  0.533457249070632,
                  0.9980106100795756
                ],
                "previewDatumX": 287.0,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 535,
                  "bottom": 1505
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake_pw",
          "regions": [
            {
              "face": 1,
              "file": "assets/reconciled-20261210/pw-official-left/pw-tuxedo-right-native.png",
              "sha256": "8abba9bb8aa8429d65b6934d6f76a1043521a240719a2d09acc266350d083202",
              "rect": [
                308,
                6,
                179,
                497
              ]
            },
            {
              "face": -1,
              "file": "assets/reconciled-20261210/pw-official-left/official--tuxedo-left.png",
              "sha256": "1ab9533ebd00a8016ddf4cd8f6ae3e2fbd76863af25ac3ca66b2aa023f300c82",
              "rect": [
                236,
                17,
                538,
                1508
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake_pw",
    "option": {
      "id": "pw-sneaking-suit",
      "label": "Sneaking Suit PW — Peace Walker",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake_pw",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Sneaking Suit PW costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "costumeName": "Sneaking Suit PW",
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
            "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://models.spriters-resource.com/media/preview_icons/328/331667.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/331667.png",
            "sha256": "1cba130c05ac95933d46dcb0432a3a87d225d601437b771d0efb1b68d07f2223",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
            "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          }
        ],
        "historicalCostumeId": "official--sneaking-suit"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__snake_pw",
        "name": "BIG BOSS — PEACE WALKER",
        "game": "Metal Gear Solid Peace Walker (PSP2010)",
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Sneaking Suit PW costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 496,
        "sourceFrameHeights": {
          "assets/reconciled-20261210/pw-official-left/pw-sneaking-suit-right-native.png": 496,
          "assets/reconciled-20261210/pw-official-left/official--sneaking-suit-left.png": 1497
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
          "reviewedAt": "2026-12-10",
          "sourceKind": "official-game-reference",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
              "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://models.spriters-resource.com/media/preview_icons/328/331667.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/331667.png",
              "sha256": "1cba130c05ac95933d46dcb0432a3a87d225d601437b771d0efb1b68d07f2223",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
              "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            }
          ],
          "limits": [
            "Generated native2.5D adaptation of2010PSP clothing and Konami identity; not an original extracted game model or absolute1:1 certification.",
            "Original right PNG is byte-identical; its opaque pose bounds receive three native transparent pixels of crop margin and remeasured sole contacts.",
            "New left is independently generated, not a horizontal mirror. RIGHT eyepatch/holster/knee remain anatomically correct; fatigues retain right-handed low-ready grip.",
            "Texture references establish clothing colors/pattern family but hidden-back geometry and every UV detail are not certified.",
            "One idle pose per facing only. Animation, gameplay timings, muzzle/contact motion and native4K remain outside this pair delivery."
          ],
          "independentReviewFile": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReviewSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "independentReport": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReportSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "rightSourceSHA256": "8abba9bb8aa8429d65b6934d6f76a1043521a240719a2d09acc266350d083202",
          "leftSourceSHA256": "48a00a3ffa4ed0f20004294e1156f81225348e01a3137cb40eecefb78172ae6b",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          }
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/pw-sneaking-suit-right-native.png",
                "sha256": "8abba9bb8aa8429d65b6934d6f76a1043521a240719a2d09acc266350d083202",
                "rect": [
                  1016,
                  518,
                  185,
                  502
                ],
                "pivot": [
                  0.5081081081081081,
                  0.9940239043824701
                ],
                "previewDatumX": 94.0,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 182,
                  "bottom": 499
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/official--sneaking-suit-left.png",
                "sha256": "48a00a3ffa4ed0f20004294e1156f81225348e01a3137cb40eecefb78172ae6b",
                "rect": [
                  220,
                  12,
                  563,
                  1503
                ],
                "pivot": [
                  0.5408525754884547,
                  0.998003992015968
                ],
                "previewDatumX": 304.5,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 560,
                  "bottom": 1500
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake_pw",
          "regions": [
            {
              "face": 1,
              "file": "assets/reconciled-20261210/pw-official-left/pw-sneaking-suit-right-native.png",
              "sha256": "8abba9bb8aa8429d65b6934d6f76a1043521a240719a2d09acc266350d083202",
              "rect": [
                1016,
                518,
                185,
                502
              ]
            },
            {
              "face": -1,
              "file": "assets/reconciled-20261210/pw-official-left/official--sneaking-suit-left.png",
              "sha256": "48a00a3ffa4ed0f20004294e1156f81225348e01a3137cb40eecefb78172ae6b",
              "rect": [
                220,
                12,
                563,
                1503
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake_pw",
    "option": {
      "id": "pw-jungle-fatigues-navy-blue",
      "label": "Jungle Fatigues — Navy Blue — Peace Walker",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake_pw",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Navy Blue costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "costumeName": "Jungle Fatigues — Navy Blue",
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
            "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
            "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00002-texture-00-004f10dd-64x128.png",
            "sha256": "44b6118b1693d53e307b0d211de9c07c57485103e76bf7cdf70ac9743cf7af18",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "7515ffeef151167b9b531bab19f406d1992ad2de",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00002-texture-09-00dd2991-128x64.png",
            "sha256": "f26028836ba7bfca231973b377cce41b9458a08ef8449963b8912cdcade56250",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "106939664c641a687fe63b4d05fb53af6ccf8c1e",
            "physicallyViewed": true
          }
        ],
        "historicalCostumeId": "official--jungle-fatigues-navy-blue"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__snake_pw",
        "name": "BIG BOSS — PEACE WALKER",
        "game": "Metal Gear Solid Peace Walker (PSP2010)",
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Navy Blue costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 497,
        "sourceFrameHeights": {
          "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-navy-blue-right-native.png": 497,
          "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-navy-blue-left.png": 1421
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
          "reviewedAt": "2026-12-10",
          "sourceKind": "official-game-reference",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
              "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
              "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00002-texture-00-004f10dd-64x128.png",
              "sha256": "44b6118b1693d53e307b0d211de9c07c57485103e76bf7cdf70ac9743cf7af18",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "7515ffeef151167b9b531bab19f406d1992ad2de",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00002-texture-09-00dd2991-128x64.png",
              "sha256": "f26028836ba7bfca231973b377cce41b9458a08ef8449963b8912cdcade56250",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "106939664c641a687fe63b4d05fb53af6ccf8c1e",
              "physicallyViewed": true
            }
          ],
          "limits": [
            "Generated native2.5D adaptation of2010PSP clothing and Konami identity; not an original extracted game model or absolute1:1 certification.",
            "Original right PNG is byte-identical; its opaque pose bounds receive three native transparent pixels of crop margin and remeasured sole contacts.",
            "New left is independently generated, not a horizontal mirror. RIGHT eyepatch/holster/knee remain anatomically correct; fatigues retain right-handed low-ready grip.",
            "Texture references establish clothing colors/pattern family but hidden-back geometry and every UV detail are not certified.",
            "One idle pose per facing only. Animation, gameplay timings, muzzle/contact motion and native4K remain outside this pair delivery."
          ],
          "independentReviewFile": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReviewSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "independentReport": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReportSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "rightSourceSHA256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
          "leftSourceSHA256": "43455bf0de251646b71213ba2dc712e2dabd451199ca441e02b6cba40ffa4d0f",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          }
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-navy-blue-right-native.png",
                "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
                "rect": [
                  356,
                  3,
                  263,
                  503
                ],
                "pivot": [
                  0.41064638783269963,
                  0.9940357852882704
                ],
                "previewDatumX": 108.0,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 260,
                  "bottom": 500
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-navy-blue-left.png",
                "sha256": "43455bf0de251646b71213ba2dc712e2dabd451199ca441e02b6cba40ffa4d0f",
                "rect": [
                  144,
                  6,
                  677,
                  1427
                ],
                "pivot": [
                  0.5960118168389956,
                  0.9978976874562018
                ],
                "previewDatumX": 403.5,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 674,
                  "bottom": 1424
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake_pw",
          "regions": [
            {
              "face": 1,
              "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-navy-blue-right-native.png",
              "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
              "rect": [
                356,
                3,
                263,
                503
              ]
            },
            {
              "face": -1,
              "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-navy-blue-left.png",
              "sha256": "43455bf0de251646b71213ba2dc712e2dabd451199ca441e02b6cba40ffa4d0f",
              "rect": [
                144,
                6,
                677,
                1427
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake_pw",
    "option": {
      "id": "pw-jungle-fatigues-red",
      "label": "Jungle Fatigues — Red — Peace Walker",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake_pw",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Red costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "costumeName": "Jungle Fatigues — Red",
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
            "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
            "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00004-texture-00-00b69bdc-64x128.png",
            "sha256": "7f1f95c6253ce550f1eb63491bb6bdb9b1c206407d721099661a7b704a87b9bd",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "974a291a5b408526cc7f6d4680ea59372c5c4efd",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00004-texture-09-0055d988-128x64.png",
            "sha256": "c7b6c3973921627d5cd8d6c508a5022757b764e7f1ade41f27670fb5870c53d2",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "124db15ca38c99562f46710e03fedcccc8f7bcc5",
            "physicallyViewed": true
          }
        ],
        "historicalCostumeId": "official--jungle-fatigues-red"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__snake_pw",
        "name": "BIG BOSS — PEACE WALKER",
        "game": "Metal Gear Solid Peace Walker (PSP2010)",
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Red costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 497,
        "sourceFrameHeights": {
          "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-red-right-native.png": 497,
          "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-red-left.png": 1420
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
          "reviewedAt": "2026-12-10",
          "sourceKind": "official-game-reference",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
              "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
              "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00004-texture-00-00b69bdc-64x128.png",
              "sha256": "7f1f95c6253ce550f1eb63491bb6bdb9b1c206407d721099661a7b704a87b9bd",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "974a291a5b408526cc7f6d4680ea59372c5c4efd",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00004-texture-09-0055d988-128x64.png",
              "sha256": "c7b6c3973921627d5cd8d6c508a5022757b764e7f1ade41f27670fb5870c53d2",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "124db15ca38c99562f46710e03fedcccc8f7bcc5",
              "physicallyViewed": true
            }
          ],
          "limits": [
            "Generated native2.5D adaptation of2010PSP clothing and Konami identity; not an original extracted game model or absolute1:1 certification.",
            "Original right PNG is byte-identical; its opaque pose bounds receive three native transparent pixels of crop margin and remeasured sole contacts.",
            "New left is independently generated, not a horizontal mirror. RIGHT eyepatch/holster/knee remain anatomically correct; fatigues retain right-handed low-ready grip.",
            "Texture references establish clothing colors/pattern family but hidden-back geometry and every UV detail are not certified.",
            "One idle pose per facing only. Animation, gameplay timings, muzzle/contact motion and native4K remain outside this pair delivery."
          ],
          "independentReviewFile": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReviewSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "independentReport": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReportSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "rightSourceSHA256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
          "leftSourceSHA256": "af05735684f6b51af2511e330d816b371745cd6b75263c5d00c7992f37ce432c",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          }
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-red-right-native.png",
                "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
                "rect": [
                  965,
                  3,
                  262,
                  503
                ],
                "pivot": [
                  0.41030534351145037,
                  0.9940357852882704
                ],
                "previewDatumX": 107.5,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 259,
                  "bottom": 500
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-red-left.png",
                "sha256": "af05735684f6b51af2511e330d816b371745cd6b75263c5d00c7992f37ce432c",
                "rect": [
                  144,
                  7,
                  674,
                  1426
                ],
                "pivot": [
                  0.5971810089020771,
                  0.9978962131837307
                ],
                "previewDatumX": 402.5,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 671,
                  "bottom": 1423
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake_pw",
          "regions": [
            {
              "face": 1,
              "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-red-right-native.png",
              "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
              "rect": [
                965,
                3,
                262,
                503
              ]
            },
            {
              "face": -1,
              "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-red-left.png",
              "sha256": "af05735684f6b51af2511e330d816b371745cd6b75263c5d00c7992f37ce432c",
              "rect": [
                144,
                7,
                674,
                1426
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake_pw",
    "option": {
      "id": "pw-jungle-fatigues-green",
      "label": "Jungle Fatigues — Green — Peace Walker",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake_pw",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Green costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "costumeName": "Jungle Fatigues — Green",
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
            "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
            "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00007-texture-00-000b01e5-64x128.png",
            "sha256": "89b7c3d05fb19571fb123ecbbd656cd5e7b4b077b9e0116c6a0c689db7d8804e",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "14aaec93645000f9d70a8c55ea35994c0e7da8e1",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00007-texture-09-009c3a0d-128x64.png",
            "sha256": "6db701e9630c31ca4c3682eff8e87405818577b0b698dd4c70aeec3bc01eadc3",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "94eafb3e5ac7c0273a1f3bd32ed0159d18efe443",
            "physicallyViewed": true
          }
        ],
        "historicalCostumeId": "official--jungle-fatigues-green"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__snake_pw",
        "name": "BIG BOSS — PEACE WALKER",
        "game": "Metal Gear Solid Peace Walker (PSP2010)",
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Green costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 495,
        "sourceFrameHeights": {
          "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-green-right-native.png": 495,
          "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-green-left.png": 1419
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
          "reviewedAt": "2026-12-10",
          "sourceKind": "official-game-reference",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
              "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
              "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00007-texture-00-000b01e5-64x128.png",
              "sha256": "89b7c3d05fb19571fb123ecbbd656cd5e7b4b077b9e0116c6a0c689db7d8804e",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "14aaec93645000f9d70a8c55ea35994c0e7da8e1",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00007-texture-09-009c3a0d-128x64.png",
              "sha256": "6db701e9630c31ca4c3682eff8e87405818577b0b698dd4c70aeec3bc01eadc3",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "94eafb3e5ac7c0273a1f3bd32ed0159d18efe443",
              "physicallyViewed": true
            }
          ],
          "limits": [
            "Generated native2.5D adaptation of2010PSP clothing and Konami identity; not an original extracted game model or absolute1:1 certification.",
            "Original right PNG is byte-identical; its opaque pose bounds receive three native transparent pixels of crop margin and remeasured sole contacts.",
            "New left is independently generated, not a horizontal mirror. RIGHT eyepatch/holster/knee remain anatomically correct; fatigues retain right-handed low-ready grip.",
            "Texture references establish clothing colors/pattern family but hidden-back geometry and every UV detail are not certified.",
            "One idle pose per facing only. Animation, gameplay timings, muzzle/contact motion and native4K remain outside this pair delivery."
          ],
          "independentReviewFile": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReviewSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "independentReport": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReportSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "rightSourceSHA256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
          "leftSourceSHA256": "2f4586a2b9e47e78afa3c67c63c6daa258c7cbb2d18c0eb9382de94a06f65298",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          }
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-green-right-native.png",
                "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
                "rect": [
                  356,
                  516,
                  263,
                  501
                ],
                "pivot": [
                  0.4096958174904943,
                  0.9940119760479041
                ],
                "previewDatumX": 107.75,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 260,
                  "bottom": 498
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-green-left.png",
                "sha256": "2f4586a2b9e47e78afa3c67c63c6daa258c7cbb2d18c0eb9382de94a06f65298",
                "rect": [
                  144,
                  6,
                  677,
                  1425
                ],
                "pivot": [
                  0.5967503692762186,
                  0.9978947368421053
                ],
                "previewDatumX": 404.0,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 674,
                  "bottom": 1422
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake_pw",
          "regions": [
            {
              "face": 1,
              "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-green-right-native.png",
              "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
              "rect": [
                356,
                516,
                263,
                501
              ]
            },
            {
              "face": -1,
              "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-green-left.png",
              "sha256": "2f4586a2b9e47e78afa3c67c63c6daa258c7cbb2d18c0eb9382de94a06f65298",
              "rect": [
                144,
                6,
                677,
                1425
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake_pw",
    "option": {
      "id": "pw-jungle-fatigues-water",
      "label": "Jungle Fatigues — Water — Peace Walker",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake_pw",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Water costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "costumeName": "Jungle Fatigues — Water",
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
            "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
            "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
            "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00008-texture-00-0086dfe7-64x128.png",
            "sha256": "3af2b8ada136f50a056dd890a89c788a812780db96ef44a8f9f5f0b0c1c0b6e4",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "3e62e0f7be7245b72d0090beaa6fe5319a5cf1f8",
            "physicallyViewed": true
          },
          {
            "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
            "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00008-texture-09-005a1a35-128x64.png",
            "sha256": "397872ed283caf9a7d1ae16272ce72b4c77c8dae56fc9285701ea399b747db0b",
            "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
            "sourceGitBlobOID": "2683898652a4429f1edf61948efaf7c81db68f99",
            "physicallyViewed": true
          }
        ],
        "historicalCostumeId": "official--jungle-fatigues-water"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__snake_pw",
        "name": "BIG BOSS — PEACE WALKER",
        "game": "Metal Gear Solid Peace Walker (PSP2010)",
        "incarnation": "Adult BigBoss/NakedSnake, age39,1974, originalPSP2010 PeaceWalker, Jungle Fatigues — Water costume; not youngMGS3, VenomMGSV, OldSnake or an MSF-soldier identity.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 495,
        "sourceFrameHeights": {
          "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-water-right-native.png": 495,
          "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-water-left.png": 1418
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "pw_official_opposites; raccord_qa independent native-source comparison",
          "reviewedAt": "2026-12-10",
          "sourceKind": "official-game-reference",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png",
              "sha256": "411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs_pw/jp/imgs/cate_mission/cap_mis_costume.gif",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/cap_mis_costume.gif",
              "sha256": "6d1cfec14a6622d4b8eddda7675ac90377dfee240580bc298e8c8ad7eaf8af74",
              "scope": "BigBossPW1974 identity and original costume clothing; extracted MSF models attest clothing only, not the soldier identity.",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00008-texture-00-0086dfe7-64x128.png",
              "sha256": "3af2b8ada136f50a056dd890a89c788a812780db96ef44a8f9f5f0b0c1c0b6e4",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "3e62e0f7be7245b72d0090beaa6fe5319a5cf1f8",
              "physicallyViewed": true
            },
            {
              "url": "https://archive.org/download/mgs-pw-japan-dlc/MGS%20PW%20JAPAN%20DLC.zip",
              "file": "docs/cqc-reprise/2026-12-10/pw-official/references/dlc-CMD00008-texture-09-005a1a35-128x64.png",
              "sha256": "397872ed283caf9a7d1ae16272ce72b4c77c8dae56fc9285701ea399b747db0b",
              "scope": "Exact original official PSP DLC texture decoded historically without recolor/resize; original shirt/chest index0 and trousers index9. Texture family/colors reviewed, not a metric body or hidden-back geometry certification.",
              "sourceGitBlobOID": "2683898652a4429f1edf61948efaf7c81db68f99",
              "physicallyViewed": true
            }
          ],
          "limits": [
            "Generated native2.5D adaptation of2010PSP clothing and Konami identity; not an original extracted game model or absolute1:1 certification.",
            "Original right PNG is byte-identical; its opaque pose bounds receive three native transparent pixels of crop margin and remeasured sole contacts.",
            "New left is independently generated, not a horizontal mirror. RIGHT eyepatch/holster/knee remain anatomically correct; fatigues retain right-handed low-ready grip.",
            "Texture references establish clothing colors/pattern family but hidden-back geometry and every UV detail are not certified.",
            "One idle pose per facing only. Animation, gameplay timings, muzzle/contact motion and native4K remain outside this pair delivery."
          ],
          "independentReviewFile": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReviewSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "independentReport": "docs/cqc-reprise/2026-12-10/qa/pw-art-review.json",
          "independentReportSHA256": "b5cc71b00788260c314eb1e71a416a8a0411550576111b3c9d0051b6d445f32c",
          "rightSourceSHA256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
          "leftSourceSHA256": "16310a5c27ebb06c7a59409c9e213392351f1568304e134e0179ff61b350e8fa",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          }
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-water-right-native.png",
                "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
                "rect": [
                  965,
                  516,
                  262,
                  501
                ],
                "pivot": [
                  0.41030534351145037,
                  0.9940119760479041
                ],
                "previewDatumX": 107.5,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 259,
                  "bottom": 498
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-water-left.png",
                "sha256": "16310a5c27ebb06c7a59409c9e213392351f1568304e134e0179ff61b350e8fa",
                "rect": [
                  145,
                  6,
                  672,
                  1424
                ],
                "pivot": [
                  0.5978422619047619,
                  0.9978932584269663
                ],
                "previewDatumX": 401.75,
                "previewStatureBounds": {
                  "left": 3,
                  "top": 3,
                  "right": 669,
                  "bottom": 1421
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake_pw",
          "regions": [
            {
              "face": 1,
              "file": "assets/reconciled-20261210/pw-official-left/pw-jungle-fatigues-water-right-native.png",
              "sha256": "86c096377b4375168ce910a3515d6d5ab6f5c308243e39851e131a035b287b96",
              "rect": [
                965,
                516,
                262,
                501
              ]
            },
            {
              "face": -1,
              "file": "assets/reconciled-20261210/pw-official-left/official--jungle-fatigues-water-left.png",
              "sha256": "16310a5c27ebb06c7a59409c9e213392351f1568304e134e0179ff61b350e8fa",
              "rect": [
                145,
                6,
                672,
                1424
              ]
            }
          ]
        }
      }
    }
  }
];
  const api = root.CQC_PASS19_COSTUMES;
  if (!api?.registerBatch || !root.CQC_COMBAT_SPRITES) return;
  const pending = new Map(additions.map(row => [row.uid + ':' + row.option.id,row]));
  const admitted = [],covered = [];
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  function existingAlias(uid,option) {
    const expected = normalize(option.provenance.costumeName);
    return root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options?.find(current => current.provenance?.kind === 'canonical-game-costume' && current.provenance.sourceUID === uid && (current.id === option.id || normalize(current.provenance.costumeName || current.label) === expected));
  }
  function install() {
    const available = [];
    for (const [key,row] of pending) {
      if (!root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[row.uid] && !root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]) continue;
      const existing = existingAlias(row.uid,row.option);
      if (existing) {covered.push({requested:key,existing:row.uid + ':' + existing.id});pending.delete(key);continue;}
      if (root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]?.options?.some(option => option.id === row.option.id)) continue;
      const original = root.CQC_COMBAT_SPRITES.getEntry?.(row.uid) || root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[row.uid];
      if (original?.displayHeight > 0) row.option.sprite.displayHeight = original.displayHeight;
      available.push(row);
    }
    if (available.length) {
      api.registerBatch(available);
      for (const row of available) {const key = row.uid + ':' + row.option.id;pending.delete(key);admitted.push(key);}
    }
    return {accepted:admitted.length,covered:covered.length,pending:pending.size};
  }
  root.CQC_RECONCILED_COMBAT_COSTUMES_20261210 = Object.freeze({version:'reconciled-official-static-costumes-20261210/1',coverage:'static-pose',requested:additions.length,get accepted() {return admitted.length;},get keys() {return Object.freeze([...admitted]);},get coveredExisting() {return Object.freeze([...covered]);},get pending() {return Object.freeze([...pending.keys()]);},install});
  install();
})(globalThis);
