/* Archived CQC poses per incarnation. These choices do not certify new
   two-sided native animation sets or modify the original costume catalogue. */
(function (root) {
  'use strict';
  if (root.CQC_ZOMBIE_ARCHIVE) return;
  const id = 'zombie-archive';
  const pages = new Map(), options = new Map(), coreOnly = [];
  const zombie = item => item.family === 'zombie' || item.id === 'zombie' || item.id === id;
  const existing = new Set((root.CQC_NATIVE_WARDROBE_INDEX?.entries || []).filter(zombie).map(item => item.uid));
  for (const [uid, record] of Object.entries(root.CQC_COMBAT_COSTUME_CATALOG?.entries || {})) {
    if (record.options?.some(zombie)) existing.add(uid);
  }

  function valid(row, pairUID, dite = false, wardrobe = false) {
    if (!row) return false;
    if (pairUID) {
      if (!/^assets\/combat-costumes-pass4[78]\/core__[a-z0-9_]+\/zombie\/[a-zA-Z0-9_-]+\.png$/.test(row.file) ||
          row.file.split('/')[2] !== pairUID) return false;
    } else if (wardrobe) {
      const packed = /^assets\/wardrobe-archive\/(oc|of|atelier|gala|complement|restauration|portraits|collection)-[0-9]{3}\.png$/.test(row.file);
      const source = root.CQC_DOSSIERS_PAGES?.includes(row) && row.x === 0 && row.y === 0 &&
        (row.facing === 1 || row.facing === -1) && /^assets\/p(60|61|64|67|69)\/[a-z0-9-]+\.png$/.test(row.file);
      const field = root.CQC_TERRAIN_PAGES?.includes(row) && row.x === 0 && row.y === 0 &&
        /^assets\/wardrobe-archive\/terrain-00[123]\.png$/.test(row.file);
      if ((!packed && !source && !field) ||
          !/^[0-9a-f]{64}$/.test(row.sha256)) return false;
    } else if (dite) {
      if (!/^assets\/dite-archive\/p[0-9]+\.png$/.test(row.file)) return false;
    } else if (!/^assets\/zombie-archive\/[a-zA-Z0-9_-]+\.png$/.test(row.file)) return false;
    const {x, y, w, h, pivot} = row;
    return [x, y, w, h].every(Number.isInteger) && x >= 0 && y >= 0 && w > 0 && h > 0 &&
      Array.isArray(pivot) && pivot.length === 2 && pivot.every(v => Number.isFinite(v) && v >= 0 && v <= 1);
  }
  function include(rows, core, paired) {
    for (const row of rows || []) {
      if (!/^[a-z0-9]+__[a-z0-9_]+$/.test(row?.uid) || existing.has(row.uid) || pages.has(row.uid)) continue;
      if (core && !row.uid.startsWith('core__')) continue;
      if (paired ? !valid(row,row.uid) || !valid(row.left,row.uid) : !valid(row) || row.left) continue;
      pages.set(row.uid, row);
      if (core) coreOnly.push(row.uid);
    }
  }
  include(root.CQC_ZOMBIE_PAGES, false, false);
  if (/(^|\/)modules\/core-v032\.html$/.test(root.location?.pathname || '')) {
    // Keep Versus' existing multi-action descriptors and verification untouched.
    include(root.CQC_ZOMBIE_CORE_PAGES, true, false);
    include(root.CQC_ZOMBIE_CORE_IDLES, true, true);
  }

  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
    return value;
  }
  function frameFor(row) {
    const {file, x, y, w, h, pivot} = row;
    const frame = {file, rect: [x, y, w, h], pivot: [...pivot]};
    if (row.sha256) frame.sha256 = row.sha256;
    if (row.clipPolygon) frame.clipPolygon = row.clipPolygon.map(point => [...point]);
    if (row.contour) {
      frame.clipPolygon = [];
      for (let i=0; i<row.contour.length; i+=2) {
        frame.clipPolygon.push([+(row.contour[i]/w).toFixed(9), +(row.contour[i+1]/h).toFixed(9)]);
      }
    }
    if (Number.isFinite(row.previewDatumX)) frame.previewDatumX = row.previewDatumX;
    if (row.previewStatureBounds) frame.previewStatureBounds = {...row.previewStatureBounds};
    return frame;
  }
  // All six drawings use one native right-facing sheet per costume. The
  // standing scale is shared, so a crouch or knockdown cannot grow to idle height.
  const sheetActions = ['walk','guard','crouch','attack','hit','ko'];
  const terrainFiles = new Map([
    ['archive__paz:oc-alternate-sauvetage','001'],
    ['archive__paz:oc-alternate-pilote','002'],
    ['archive__raiden_vr:oc-alternate-simulation','003']
  ]);
  // These idle pages are shared atlases. Both the exact costume and the
  // original atlas must match before a separate action sheet can be attached.
  const releveFiles = new Map([
    ['core__meryl_mgs4:oc-survive-collection',['collection-007','001']],
    ['core__ocelot:oc-survive-archive',['oc-070','002']],
    ['core__liquid_ocelot:oc-cyborg-archive',['oc-052','003']],
    ['core__boss:oc-tuxedo-collection',['collection-002','004']],
    ['core__snake:oc-tuxedo-archive',['gala-001','005']],
    ['core__fortune:oc-cyborg-collection',['collection-004','006']],
    ['core__vamp:oc-survive-archive',['oc-058','007']],
    ['core__viper:oc-survive-archive',['oc-037','008']],
    ['core__solid:oc-metalgear-collection',['collection-013','009']],
    ['core__snake_pw:oc-tuxedo-archive',['gala-001','010']],
    ['core__kaz_pw:oc-cyborg-collection',['collection-008','011']],
    ['core__sam:oc-tuxedo-collection',['collection-009','012']],
    ['core__armstrong:oc-survive-archive',['oc-021','013']],
    ['core__mistral:oc-tuxedo-archive',['oc-034','014']],
    ['core__monsoon:oc-survive-archive',['oc-053','015']],
    ['core__raiden_mgs2:oc-survive-archive',['oc-020','016']],
    ['core__solidus:oc-cyborg-archive',['oc-070','017']],
    ['core__wolf:oc-survive-collection',['collection-005','018']]
  ]);
  function actionSheetFor(row,choice) {
    const key = row.uid+':'+choice, number = terrainFiles.get(key);
    if (number) {
      if (row.family === 'alternate' && root.CQC_TERRAIN_PAGES?.includes(row) &&
          row.file === 'assets/wardrobe-archive/terrain-'+number+'.png' &&
          row.sheet?.file === 'assets/wardrobe-archive/terrain-actions-'+number+'.png') return row.sheet;
      return;
    }
    const pair = releveFiles.get(key);
    if (!pair || !Array.isArray(root.CQC_RELEVE_ACTIONS) ||
        row.file !== 'assets/wardrobe-archive/'+pair[0]+'.png') return;
    const links = root.CQC_RELEVE_ACTIONS.filter(r=>r?.uid===row.uid && r.id===choice);
    if (links.length !== 1) return;
    const {source,sourceSHA256,sheet} = links[0];
    if (source===row.file && sourceSHA256===row.sha256 &&
        sheet?.file==='assets/wardrobe-archive/releve-actions-'+pair[1]+'.png') return sheet;
  }
  function addActionSheet(sprite, row, choice) {
    if (row.origin !== 'invented' || sprite.facing !== 1 || !sprite.mirror) return;
    const sheet = actionSheetFor(row,choice);
    if (!sheet) return;
    const {file,sha256,width,height,standingHeight,cells} = sheet;
    if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || sha256 === row.sha256 ||
        ![width,height].every(n=>Number.isSafeInteger(n) && n>0) ||
        !Number.isFinite(standingHeight) || standingHeight<=0 || standingHeight>height ||
        !cells || Object.keys(cells).length !== sheetActions.length) return;
    const actions = {}, bounds = [];
    for (const action of sheetActions) {
      if (!Object.hasOwn(cells,action) || !cells[action]) return;
      const {x,y,w,h,pivot} = cells[action];
      if (![x,y,w,h].every(Number.isSafeInteger) || x<0 || y<0 || w<=0 || h<=0 ||
          x+w>width || y+h>height || !Array.isArray(pivot) || pivot.length!==2 ||
          ![pivot[0],pivot[1]].every(n=>Number.isFinite(n) && n>=0 && n<=1) ||
          bounds.some(b=>x<b.right && b.left<x+w && y<b.bottom && b.top<y+h)) return;
      bounds.push({left:x,top:y,right:x+w,bottom:y+h});
      actions[action] = {fps:0,loop:false,frames:[frameFor({file,sha256,x,y,w,h,pivot})]};
    }
    // Commit only a complete sheet. Broken metadata keeps the approved rest pose.
    Object.assign(sprite.actions,actions);
    sprite.coverage = 'action-frames';
    sprite.sourceFrameHeights = {[row.file]:sprite.baseFrameHeight, [file]:standingHeight};
    sprite.archiveActionFrame = actions.attack.frames[0];
    // In Versus the two Ocelots counter on back. Only the major steps
    // forward, while Liquid Ocelot sweeps low. Paz's specials do no damage.
    const paz = row.uid === 'archive__paz', major = row.uid === 'core__ocelot';
    const duel = row.uid === 'core__liquid_ocelot';
    sprite.actionMap = {
      light:'attack', heavy:'attack', low:'crouch', throw:'attack',
      special:paz?'guard':'attack', specialDown:paz||duel?'crouch':'attack',
      specialForward:paz||major?'walk':'attack', specialBack:major||duel?'guard':'walk',
      super:paz?'guard':'attack', utility:'guard'
    };
    // The stock of devices is retrieved low. Viper can put weight on
    // the floor without losing his guard during the selection beat.
    const overrides={
      core__boss:{specialBack:'guard'},
      core__snake:{specialBack:'guard'},
      core__fortune:{specialDown:'guard'},
      core__vamp:{specialBack:'crouch'},
      core__viper:{specialDown:'crouch',utility:'crouch',super:'crouch'},
      core__snake_pw:{specialDown:'crouch',specialBack:'guard'},
      core__sam:{specialForward:'guard',specialBack:'guard'},
      core__armstrong:{specialDown:'guard',specialForward:'crouch',specialBack:'guard'},
      core__mistral:{specialDown:'crouch',specialForward:'crouch',specialBack:'guard'},
      core__monsoon:{specialForward:'walk',specialBack:'guard'},
      core__solidus:{specialDown:'crouch',specialForward:'walk',specialBack:'guard'},
      core__wolf:{specialDown:'walk',specialForward:'guard'}
    };
    Object.assign(sprite.actionMap,overrides[row.uid]);
    sprite.review.limits = ['Repos et six poses distinctes à droite, reflet à gauche. Une image par pose.'];
  }
  function build(row, choice = id) {
    const {uid} = row;
    const base = root.CQC_COMBAT_SPRITES?.getEntry(uid) || root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[uid];
    const record = root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[uid];
    const frame = frameFor(row), left = row.left && frameFor(row.left);
    const height = f => f.previewStatureBounds ? f.previewStatureBounds.bottom - f.previewStatureBounds.top : f.rect[3];
    const idle = f => ({idle: {fps: 0, loop: true, frames: [f]}});
    const sprite = {
      uid, name: base?.name || record?.name || row.name || uid,
      game: base?.game || record?.game || row.game || '',
      incarnation: base?.incarnation || row.incarnation || record?.game || uid,
      coverage: 'static-pose', displayHeight: base?.displayHeight || row.displayHeight || 230,
      baseFrameHeight: height(frame) / (row.scale || 1), facing: row.facing === -1 ? -1 : 1, mirror: !left, fallbackMissingActions: false, renderStyle: 'painted',
      actionMap: {}, actions: idle(frame),
      review: {status: 'archive', limits: [left ? 'Pose statique dans les deux sens.' : row.facing === -1 ? 'Pose statique à gauche et reflet à droite.' : 'Pose statique à droite et reflet à gauche.']}
    };
    if (left) {
      sprite.oppositeActions = idle(left);
      sprite.sourceFrameHeights = {[frame.file]:height(frame), [left.file]:height(left)};
    }
    addActionSheet(sprite,row,choice);
    if (row.family === 'metalgear') sprite.costumeConcept = {family: row.family};
    if (row.scale) sprite.archivePosture = row.scale;
    const survival = choice === 'dite-archive';
    return freeze({id:choice, family:row.family || (survival?'survive':'zombie'), label:row.label || (survival?'Dité':'Zombie'), sprite,
      provenance: {kind: sprite.archiveActionFrame ? 'archived-action-costume' : 'archived-static-costume', sourceUID: uid, sourceSpriteUID: uid,
        originalDesign: row.origin !== 'official', canonicalAppearanceAttested: false, mirrored: !left}});
  }
  // Keep static poses independent from the original multi-action wardrobe.
  const survivalPages = new Map(), survivalOptions = new Map();
  const isSurvival = item => item.family === 'survive' || item.id === 'survive' || item.id === 'dite-archive';
  const equipped = new Set((root.CQC_NATIVE_WARDROBE_INDEX?.entries || []).filter(isSurvival).map(r=>r.uid));
  for (const row of root.CQC_OC_PAGES || []) {
    if (!/^core__[a-z0-9_]+$/.test(row?.uid) || !valid(row,null,true) || row.left ||
        equipped.has(row.uid) || survivalPages.has(row.uid) ||
        root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]?.options?.some(isSurvival)) continue;
    survivalPages.set(row.uid,row);
  }
  // A costume belongs to one incarnation. A static record can never replace a
  // registered local option or a downloadable multi-action descriptor.
  const wardrobe = new Map();
  const reserved = new Set((root.CQC_NATIVE_WARDROBE_INDEX?.entries || []).map(r=>r.uid+':'+r.id));
  const families = new Set(['cyborg','furry','metalgear','retro','survive','tuxedo']);
  for (const row of [...(root.CQC_WARDROBE_PAGES || []), ...(root.CQC_COMPLEMENT_PAGES || []), ...(root.CQC_RESTAURATION_PAGES || []),
                     ...(root.CQC_PORTRAITS_PAGES || []), ...(root.CQC_DOSSIERS_PAGES || []),
                     ...(root.CQC_COLLECTION_PAGES || []), ...(root.CQC_TERRAIN_PAGES || [])]) {
    if (!/^[a-z0-9]+__[a-z0-9_]+$/.test(row?.uid) || !valid(row,null,false,true) ||
        !row.label || row.left || (row.scale !== undefined && !(row.scale>0 && row.scale<=1))) continue;
    const {uid,id:choice,family,origin} = row;
    const official = origin==='official' && family==='canonical' && /^official--[a-z0-9-]+$/.test(choice);
    // An extra roster member may have no entry in the historical zombie archive.
    const extraZombie = uid==='archive__xof_hospital_1984' && family==='zombie' && choice==='oc-zombie-atelier' &&
      !existing.has(uid) && !pages.has(uid) && row.file.startsWith('assets/wardrobe-archive/complement-');
    const collection = root.CQC_COLLECTION_PAGES?.includes(row) &&
      row.file.startsWith('assets/wardrobe-archive/collection-') &&
      (families.has(family) || family==='nextgen' || family==='alternate') && choice==='oc-'+family+'-collection';
    const field = root.CQC_TERRAIN_PAGES?.includes(row) && family==='alternate' &&
      ((uid==='archive__paz' && ['oc-alternate-sauvetage','oc-alternate-pilote'].includes(choice)) ||
        (uid==='archive__raiden_vr' && choice==='oc-alternate-simulation'));
    const custom = origin==='invented' && (collection || field || ((families.has(family) || extraZombie) &&
      (choice==='oc-'+family+'-archive' || choice==='oc-'+family+'-atelier')));
    if ((!official && !custom) || reserved.has(uid+':'+choice) ||
        root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options?.some(o=>o.id===choice)) continue;
    if (!wardrobe.has(uid)) wardrobe.set(uid,new Map());
    const options=wardrobe.get(uid);
    if (!options.has(choice)) options.set(choice,{row:freeze(row)});
  }
  function optionsFor(uid) {
    const result=[optionFor(uid,id),optionFor(uid,'dite-archive')].filter(Boolean);
    const added=wardrobe.get(uid);
    if (added) for (const choice of added.keys()) result.push(optionFor(uid,choice));
    return result;
  }
  function optionFor(uid, choice) {
    const item=wardrobe.get(uid)?.get(choice);
    if (item) return item.option ||= build(item.row,choice);
    if (choice==='dite-archive' && survivalPages.has(uid)) {
      if (!survivalOptions.has(uid)) survivalOptions.set(uid,build(survivalPages.get(uid),choice));
      return survivalOptions.get(uid);
    }
    if (choice !== id || !pages.has(uid)) return null;
    if (!options.has(uid)) options.set(uid, build(pages.get(uid)));
    return options.get(uid);
  }
  // A reader can ask for a Versus move slot or a pose without loading images.
  function frameForAction(uid,choice,action='idle',face=1) {
    const sprite = optionFor(uid,choice)?.sprite;
    if (!sprite || typeof action !== 'string' || (face!==1 && face!==-1)) return null;
    const poses = face!==sprite.facing && sprite.oppositeActions || sprite.actions;
    const key = Object.hasOwn(sprite.actionMap,action) ? sprite.actionMap[action] : action;
    return (Object.hasOwn(poses,key) ? poses[key] : poses.idle).frames[0];
  }
  root.CQC_ZOMBIE_ARCHIVE = Object.freeze({id, uids: Object.freeze([...pages.keys()]), coreOnly: Object.freeze(coreOnly), optionsFor, optionFor, frameForAction});
})(globalThis);
