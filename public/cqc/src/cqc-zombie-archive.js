/* One archived CQC pose per incarnation. These choices do not certify new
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

  function valid(row, pairUID, dite = false) {
    if (!row) return false;
    if (pairUID) {
      if (!/^assets\/combat-costumes-pass4[78]\/core__[a-z0-9_]+\/zombie\/[a-zA-Z0-9_-]+\.png$/.test(row.file) ||
          row.file.split('/')[2] !== pairUID) return false;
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
      baseFrameHeight: height(frame), facing: 1, mirror: !left, fallbackMissingActions: false, renderStyle: 'painted',
      actionMap: {}, actions: idle(frame),
      review: {status: 'archive', limits: [left ? 'Pose statique dans les deux sens.' : 'Pose statique à droite et reflet à gauche.']}
    };
    if (left) {
      sprite.oppositeActions = idle(left);
      sprite.sourceFrameHeights = {[frame.file]:height(frame), [left.file]:height(left)};
    }
    const survival = choice === 'dite-archive';
    return freeze({id:choice, family:survival?'survive':'zombie', label:survival?'Dité':'Zombie', sprite,
      provenance: {kind: 'archived-static-costume', sourceUID: uid, sourceSpriteUID: uid,
        originalDesign: true, canonicalAppearanceAttested: false, mirrored: !left}});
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
  function optionsFor(uid) {
    return [optionFor(uid,id),optionFor(uid,'dite-archive')].filter(Boolean);
  }
  function optionFor(uid, choice) {
    if (choice==='dite-archive' && survivalPages.has(uid)) {
      if (!survivalOptions.has(uid)) survivalOptions.set(uid,build(survivalPages.get(uid),choice));
      return survivalOptions.get(uid);
    }
    if (choice !== id || !pages.has(uid)) return null;
    if (!options.has(uid)) options.set(uid, build(pages.get(uid)));
    return options.get(uid);
  }
  root.CQC_ZOMBIE_ARCHIVE = Object.freeze({id, uids: Object.freeze([...pages.keys()]), coreOnly: Object.freeze(coreOnly), optionsFor, optionFor});
})(globalThis);
