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

  // Single standing drawings. The three historical requests retain their
  // separate IDs. Loading a sheet must never grant it to another incarnation.
  const adaptations = new Map([
    ['nage-pacifique','archive__paz'],
    ['pilote-zeke','archive__paz'],
    ['x-raiden-vr','archive__raiden_vr']
  ]);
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
      if (root.CQC_ADAPTATIONS_PAGES?.includes(row)) {
        const slug = /^official--([a-z0-9-]+)-adaptation$/.exec(row.id)?.[1];
        if (adaptations.get(slug) !== row.uid || row.origin !== 'official' || row.family !== 'canonical' ||
            row.file !== 'assets/wardrobe-archive/'+slug+'.png' || row.facing !== 1 ||
            row.x !== 0 || row.y !== 0 || row.sheet) return false;
      } else if (!packed && !source && !field) return false;
      if (!/^[0-9a-f]{64}$/.test(row.sha256)) return false;
    } else if (dite) {
      if (!/^assets\/dite-archive\/p[0-9]+\.png$/.test(row.file)) return false;
    } else if (!/^assets\/zombie-archive\/[a-zA-Z0-9_-]+\.png$/.test(row.file)) return false;
    return validCell(row);
  }
  function validCell({x, y, w, h, pivot}) {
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
    // This atlas cell has 28px of masked padding below Paz's boots.
    // Ground the rest frame at the silhouette, like all six action poses.
    if (row.uid==='archive__paz' && row.id==='oc-survive-archive' && frame.clipPolygon && frame.previewStatureBounds)
      frame.pivot[1]=frame.previewStatureBounds.bottom/h;
    // The support point for each masked walker is the bottom of its
    // visible feet, even when the atlas stores another 17–43 rows below.
    if (row.id==='oc-metalgear-archive' && frame.clipPolygon && h===512) {
      const bottom=frame.previewStatureBounds?.bottom;
      if ((row.uid==='completion44__diamond_dogs_scout_44' && file==='assets/wardrobe-archive/oc-030.png' && x===520 && y===1036 && bottom===478) ||
          (row.uid==='archive__gustava_heffner' && file==='assets/wardrobe-archive/oc-027.png' && x===4 && y===520 && bottom===481) ||
          (row.uid==='archive__man_on_fire' && file==='assets/wardrobe-archive/oc-028.png' && x===1036 && y===4 && bottom===469) ||
          (row.uid==='archive__captain' && file==='assets/wardrobe-archive/oc-025.png' && x===338 && y===524 && bottom===495))
        frame.pivot[1]=bottom/h;
    }
    // On this Dité cell the last 25 rows belong to the translucent backdrop.
    // Measure both standing height and contact at the soles, not the atlas edge.
    if (row.uid==='roster50__naomi_mgs4' && row.id==='oc-survive-archive' &&
        file==='assets/wardrobe-archive/oc-042.png' && x===1036 && y===520 &&
        h===512 && frame.previewStatureBounds?.bottom===512) {
      frame.previewStatureBounds.bottom=487;
      frame.pivot[1]=487/h;
    }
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
  // A long blade may pass over a neighbouring boot. The two painted regions
  // must still be disjoint even when their source rectangles intersect.
  function paintedCell({x,y,w,h,clipPolygon}) {
    const points=clipPolygon===undefined ? [[0,0],[1,0],[1,1],[0,1]] : clipPolygon;
    if (!Array.isArray(points) || points.length<3 || points.length>12 ||
        !points.every(p=>Array.isArray(p) && p.length===2 && p.every(v=>Number.isFinite(v) && v>=0 && v<=1))) return;
    const poly=points.map(([u,v])=>[x+u*w,y+v*h]);
    if (clipPolygon!==undefined) {
      // Require a strictly convex, clockwise polygon in image coordinates.
      // Testing every other vertex also rejects a self-intersecting star.
      for (let i=0;i<poly.length;i++) {
        const a=poly[i],next=(i+1)%poly.length,b=poly[next];
        if (poly.some((p,j)=>j!==i && j!==next && side(a,b,p)<=0)) return;
      }
    }
    return poly;
  }
  function side(a,b,p) {
    return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  }
  function separated(a,b) {
    return a.some((p,i)=>b.every(q=>side(p,a[(i+1)%a.length],q)<=0));
  }
  function readCells(sheet,sourceSHA,slots) {
    if (!sheet) return;
    const {file,sha256,width,height,standingHeight,cells} = sheet;
    if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || sha256 === sourceSHA ||
        ![width,height].every(n=>Number.isSafeInteger(n) && n>0) ||
        !Number.isFinite(standingHeight) || standingHeight<=0 || standingHeight>height ||
        !cells || Object.keys(cells).length !== slots.length) return;
    const frames = {}, bounds = [];
    for (const action of slots) {
      if (!Object.hasOwn(cells,action) || !cells[action]) return;
      // Some gestures carry a measured torso axis independent of the foot
      // pivot. Older sheets continue using the renderer’s decoded image.
      const {x,y,w,h,pivot,previewDatumX,clipPolygon} = cells[action];
      if (previewDatumX!==undefined &&
          (!Number.isFinite(previewDatumX) || previewDatumX<0 || previewDatumX>w)) return;
      if (![x,y,w,h].every(Number.isSafeInteger) || x<0 || y<0 || w<=0 || h<=0 ||
          x+w>width || y+h>height || !Array.isArray(pivot) || pivot.length!==2 ||
          ![pivot[0],pivot[1]].every(n=>Number.isFinite(n) && n>=0 && n<=1) ||
          (clipPolygon!==undefined && slots!==ageCells)) return;
      const poly=paintedCell(cells[action]);
      if (!poly || bounds.some(b=>x<b.right && b.left<x+w && y<b.bottom && b.top<y+h &&
          !separated(poly,b.poly) && !separated(b.poly,poly))) return;
      bounds.push({left:x,top:y,right:x+w,bottom:y+h,poly});
      frames[action] = frameFor({file,sha256,x,y,w,h,pivot,previewDatumX,clipPolygon});
    }
    return frames;
  }
  function attachCells(sprite,sheet,source,sourceSHA) {
    const frames=readCells(sheet,sourceSHA,sheetActions);
    if (!frames) return;
    applyCells(sprite,sheet,source,frames);
    return true;
  }
  function applyCells(sprite,sheet,source,frames) {
    const {file,standingHeight}=sheet;
    const actions={};
    for (const name of sheetActions) actions[name]={fps:0,loop:false,frames:[frames[name]]};
    // Commit only a complete sheet. Broken metadata keeps the approved rest pose.
    Object.assign(sprite.actions,actions);
    sprite.coverage = 'action-frames';
    sprite.sourceFrameHeights = {[source]:sprite.baseFrameHeight, ...sprite.sourceFrameHeights, [file]:standingHeight};
    sprite.archiveActionFrame = actions.attack.frames[0];
  }
  // The signed native options must remain identical to the objects admitted
  // by the wardrobe. Derive the playable clips without mutating those options.
  const extras = new WeakMap();
  const ids = [
    ['archive__crying_beauty','mgs4-nextgen'], ['archive__laughing_beauty','mgs4-nextgen'],
    ['archive__raging_beauty','mgs4-nextgen'], ['archive__screaming_beauty','mgs4-nextgen'],
    ['core__crying_wolf','mgs4-nextgen'], ['core__laughing_octopus','mgs4-nextgen'],
    ['core__raging_raven','mgs4-nextgen'], ['core__screaming_mantis','mgs4-nextgen'],
    ['oc__parallaxe','nextgen'], ['core__venus','oc-nextgen-collection'],
    ['completion44__diamond_dogs_scout_44','oc-alternate-collection'],
    ['archive__xof_hospital_1984','original']
  ];
  const additions = new Map(ids.map(([uid,id],index)=>[uid,{id,index:index+19}]));
  // The same incarnation can own several outfits on one atlas. Match the
  // actual idle rectangles as well as the file digests before adding any pose.
  const outfits = new Map([
    ['core__meryl_mgs1:official--deguisement-genome',{index:31,paired:false}],
    ['core__meryl_mgs1:official--sneaking-suit-integral',{index:32,paired:false}],
    ['core__meryl_mgs1:official--veste-fin',{index:33,paired:false}],
    ['core__solid:zombie',{index:34,paired:true}],
    ['core__solid:official--smoking',{index:35,paired:false}],
    ['core__solid:furry',{index:36,paired:true}],
    ['core__snake_mgs2:official--lunettes-bonus',{index:37,paired:false}],
    ['core__snake_mgs2:official--poncho-intro',{index:38,paired:false}],
    ['core__snake_mgs2:retro',{index:39,paired:true}],
    ['core__snake_mgs2:official--smoking-substance',{index:40,paired:false}],
    ['core__sundowner:oc-furry-archive',{index:41,paired:false}],
    ['core__sundowner:oc-metalgear-archive',{index:42,paired:false}],
    ['core__sundowner:zombie-archive',{index:43,paired:false}],
    ['core__snake:mgs3-camo-barracuda',{index:44,paired:true}],
    ['core__snake:cyborg',{index:45,paired:true}],
    ['core__snake:mgs3-crocodile-cap',{index:46,paired:true}],
    ['core__snake:mgs3-us-ceremony-uniform',{index:47,paired:true}],
    ['core__snake:zombie',{index:48,paired:true}],
    ['core__snake:mgs3-camo-ga-ko',{index:49,paired:true}],
    ['core__snake:mgs3-maintenance-uniform',{index:50,paired:true}],
    ['core__snake:official--naked-tiger-stripe',{index:51,paired:false}],
    ['core__snake:mgs3-officer-raikov-mask',{index:52,paired:true}],
    ['core__snake:mgs3-officer-unmasked',{index:53,paired:true}],
    ['core__snake:mgs3-camo-olive-drab',{index:54,paired:true}],
    ['core__snake:official--prisoner-bandaged',{index:55,paired:false}],
    ['core__snake:mgs3-scientist-uniform',{index:56,paired:true}],
    ['core__snake:mgs3-sneaking-suit-post-injury',{index:57,paired:true}],
    ['core__snake:mgs3-camo-snow',{index:58,paired:true}],
    ['core__snake:mgs3-camo-soviet-woodland',{index:59,paired:true}],
    ['core__snake:furry',{index:60,paired:true}],
    ['core__snake:mgs3-tuxedo',{index:61,paired:true}],
    ['core__snake:metalgear',{index:62,paired:true}],
    ['core__snake:official--halo-equipment',{index:63,paired:false}],
    ['core__ocelot_mgs2:survive',{index:64,paired:true}],
    ['core__ocelot_mgs2:furry',{index:65,paired:true}],
    ['core__ocelot_mgs2:metalgear',{index:66,paired:true}],
    ['core__armstrong:official--shirtless-nanomachines',{index:67,paired:false}],
    ['core__armstrong:official--senator-suit',{index:68,paired:false}],
    ['core__armstrong:oc-furry-archive',{index:69,paired:false}],
    ['core__armstrong:oc-metalgear-archive',{index:70,paired:false}],
    ['core__vamp:cyborg',{index:71,paired:true}],
    ['core__vamp:oc-furry-archive',{index:72,paired:false}],
    ['core__vamp:oc-metalgear-archive',{index:73,paired:false}],
    ['core__raiden_mgs2:official--deguisement-bdu',{index:74,paired:false}],
    ['core__raiden_mgs2:oc-furry-archive',{index:75,paired:false}],
    ['core__raiden_mgs2:oc-metalgear-archive',{index:76,paired:false}],
    ['core__raiden_mgs2:official--ninja-substance',{index:77,paired:false}],
    ['core__raiden_mgs2:official--ninja-substance-archives',{index:78,paired:false}],
    ['core__olga_mgs2:zombie',{index:79,paired:true}],
    ['core__olga_mgs2:survive',{index:80,paired:true}],
    ['core__olga_mgs2:furry',{index:81,paired:true}],
    ['core__olga_mgs2:official--uniforme-plant',{index:82,paired:false}],
    ['core__mantis:metalgear',{index:83,paired:true}],
    ['core__mantis:survive',{index:84,paired:true}],
    ['core__mantis:zombie',{index:85,paired:true}],
    ['core__mantis:furry',{index:86,paired:true}],
    ['core__ocelot_mgs1:dite-archive',{index:87,paired:false}],
    ['core__ocelot_mgs1:oc-furry-archive',{index:88,paired:false}],
    ['core__ocelot_mgs1:official--sans-manteau',{index:89,paired:false}],
    ['core__ocelot_mgs1:zombie-archive',{index:90,paired:false}],
    ['core__wolf:metalgear',{index:91,paired:true}],
    ['core__wolf:survive',{index:92,paired:true}],
    ['core__wolf:zombie',{index:93,paired:true}],
    ['core__wolf:furry',{index:94,paired:true}],
    ['core__pain:oc-survive-archive',{index:95,paired:false}],
    ['core__pain:oc-metalgear-archive',{index:96,paired:false}],
    ['core__pain:oc-metalgear-collection',{index:97,paired:false}],
    ['core__pain:zombie-archive',{index:98,paired:false}],
    ['core__viper:cyborg',{index:99,paired:true}],
    ['core__viper:oc-furry-archive',{index:100,paired:false}],
    ['core__viper:oc-metalgear-archive',{index:101,paired:false}],
    ['core__viper:zombie-archive',{index:102,paired:false}],
    ['core__mistral:official--two-arm-configuration',{index:103,paired:false}],
    ['core__mistral:oc-survive-archive',{index:104,paired:false}],
    ['core__mistral:oc-furry-archive',{index:105,paired:false}],
    ['core__mistral:zombie-archive',{index:106,paired:false}],
    ['core__ocelot:oc-furry-archive',{index:107,paired:false}],
    ['core__ocelot:oc-metalgear-archive',{index:108,paired:false}],
    ['core__ocelot:oc-retro-archive',{index:109,paired:false}],
    ['core__ocelot:zombie-archive',{index:110,paired:false}],
    ['core__ocelot_mgsv:zombie',{index:111,paired:true}],
    ['core__ocelot_mgsv:retro',{index:112,paired:true}],
    ['core__ocelot_mgsv:furry',{index:113,paired:true}],
    ['core__ocelot_mgsv:metalgear',{index:114,paired:true}],
    ['core__end:cyborg',{index:115,paired:true}],
    ['core__end:oc-survive-archive',{index:116,paired:false}],
    ['core__end:oc-furry-archive',{index:117,paired:false}],
    ['core__end:oc-metalgear-archive',{index:118,paired:false}],
    ['core__volgin:cyborg',{index:119,paired:true}],
    ['core__volgin:oc-survive-archive',{index:120,paired:false}],
    ['core__volgin:oc-furry-archive',{index:121,paired:false}],
    ['core__volgin:oc-metalgear-archive',{index:122,paired:false}],
    ['core__kaz_pw:dite-archive',{index:123,paired:false}],
    ['core__kaz_pw:oc-furry-archive',{index:124,paired:false}],
    ['core__kaz_pw:official--swimsuit',{index:125,paired:false}],
    ['core__kaz_pw:oc-metalgear-archive',{index:126,paired:false}],
    ['core__kaz_pw:zombie-archive',{index:127,paired:false}],
    ['core__liquid:metalgear',{index:128,paired:true}],
    ['core__liquid:survive',{index:129,paired:true}],
    ['core__liquid:zombie',{index:130,paired:true}],
    ['core__liquid:official--manteau-ouvert',{index:131,paired:false}],
    ['core__liquid:furry',{index:132,paired:true}],
    ['core__meryl_mgs4:survive',{index:133,paired:true}],
    ['core__meryl_mgs4:official--wedding-dress',{index:134,paired:false}],
    ['core__meryl_mgs4:retro',{index:135,paired:true}],
    ['core__meryl_mgs4:furry',{index:136,paired:true}],
    ['core__meryl_mgs4:metalgear',{index:137,paired:true}],
    ['core__teliko:official--link-battle-red-camo',{index:138,paired:false}],
    ['core__teliko:oc-furry-archive',{index:139,paired:false}],
    ['core__teliko:oc-metalgear-archive',{index:140,paired:false}],
    ['core__teliko:official--original-archives',{index:141,paired:false}],
    ['core__teliko:zombie-archive',{index:142,paired:false}],
    ['core__boss:cyborg',{index:143,paired:true}],
    ['core__boss:zombie',{index:144,paired:true}],
    ['core__boss:survive',{index:145,paired:true}],
    ['core__boss:mgs3-boss-poncho-rokovoj',{index:146,paired:true}],
    ['core__boss:furry',{index:147,paired:true}],
    ['core__raiden:mgr-custom-body-blue',{index:148,paired:true,directional:true}],
    ['core__raiden:mgr-custom-body-red',{index:149,paired:true,directional:true}],
    ['core__raiden:mgr-custom-body-desperado',{index:150,paired:true,directional:true}],
    ['core__raiden:mgr-mariachi-uniform',{index:151,paired:true,directional:true}],
    ['core__raiden:official--business-suit',{index:152,paired:false,directional:true}],
    ['core__raiden:official--epilogue-suit',{index:153,paired:false,directional:true}],
    ['core__sam:official--dlc-original-right-arm',{index:154,paired:false,directional:true}],
    ['core__sam:cyborg',{index:155,paired:true}],
    ['core__sam:metalgear',{index:156,paired:true}],
    ['core__sam:zombie',{index:157,paired:true}],
    ['core__sam:survive',{index:158,paired:true}],
    ['core__sam:furry',{index:159,paired:true}],
    ['core__eva_mgs3:cyborg',{index:160,paired:true}],
    ['core__eva_mgs3:zombie',{index:161,paired:true}],
    ['core__eva_mgs3:metalgear',{index:162,paired:true}],
    ['core__eva_mgs3:furry',{index:163,paired:true}],
    ['core__eva_mgs3:survive',{index:164,paired:true}],
    ['core__fortune:survive',{index:165,paired:true}],
    ['core__fortune:zombie',{index:166,paired:true}],
    ['core__fortune:retro',{index:167,paired:true}],
    ['core__fortune:furry',{index:168,paired:true}],
    ['core__fortune:metalgear',{index:169,paired:true}],
    ['core__liquid_ocelot:official--final-duel',{index:170,paired:false}],
    ['core__liquid_ocelot:oc-survive-archive',{index:171,paired:false}],
    ['core__liquid_ocelot:oc-furry-archive',{index:172,paired:false}],
    ['core__liquid_ocelot:oc-retro-archive',{index:173,paired:false}],
    ['core__liquid_ocelot:zombie-archive',{index:174,paired:false}],
    ['roster50__otacon_mgs4:oc-cyborg-archive',{index:175,paired:false}],
    ['roster50__otacon_mgs4:oc-furry-archive',{index:176,paired:false}],
    ['roster50__otacon_mgs4:oc-metalgear-archive',{index:177,paired:false}],
    ['roster50__otacon_mgs4:official--nomad-casual',{index:178,paired:false}],
    ['roster50__otacon_mgs4:zombie-archive',{index:179,paired:false}],
    ['core__vamp_mgs4:official--long-coat',{index:180,paired:false}],
    ['core__vamp_mgs4:survive',{index:181,paired:true}],
    ['core__vamp_mgs4:retro',{index:182,paired:true}],
    ['core__vamp_mgs4:furry',{index:183,paired:true}],
    ['core__vamp_mgs4:metalgear',{index:184,paired:true}],
    ['core__monsoon:oc-furry-archive',{index:185,paired:false}],
    ['core__monsoon:oc-metalgear-archive',{index:186,paired:false}],
    ['core__monsoon:oc-tuxedo-archive',{index:187,paired:false}],
    ['core__monsoon:zombie-archive',{index:188,paired:false}],
    ['archive__paz:oc-cyborg-archive',{index:189,paired:false}],
    ['archive__paz:official--nage-pacifique-adaptation',{index:190,paired:false}],
    ['archive__paz:oc-survive-archive',{index:191,paired:false}],
    ['archive__paz:oc-furry-archive',{index:192,paired:false}],
    ['archive__paz:oc-metalgear-archive',{index:193,paired:false}],
    ['archive__paz:official--pilote-zeke-adaptation',{index:194,paired:false}],
    ['archive__paz:zombie-archive',{index:195,paired:false}],
    ['core__raiden:zombie',{index:196,paired:true}],
    ['core__raiden:survive',{index:197,paired:true}],
    ['core__raiden:official--infinite-wig-a',{index:198,paired:false}],
    ['core__raiden:official--infinite-wig-b',{index:199,paired:false}],
    ['core__raiden:official--blade-mode-wig',{index:200,paired:false}],
    ['core__raiden:furry',{index:201,paired:true}],
    ['core__raiden:metalgear',{index:202,paired:true}],
    ['core__johnny_mgs4:official--wedding-suit',{index:203,paired:false}],
    ['core__johnny_mgs4:survive',{index:204,paired:true}],
    ['core__johnny_mgs4:zombie',{index:205,paired:true}],
    ['core__johnny_mgs4:official--unmasked',{index:206,paired:false}],
    ['core__johnny_mgs4:furry',{index:207,paired:true}],
    ['core__johnny_mgs4:metalgear',{index:208,paired:true}],
    ['core__raiden_mgs4:zombie',{index:209,paired:true}],
    ['core__raiden_mgs4:furry',{index:210,paired:true}],
    ['core__raiden_mgs4:official--outer-haven-damaged',{index:211,paired:false}],
    ['core__raiden_mgs4:metalgear',{index:212,paired:true}],
    ['core__raiden_mgs4:official--closed-visor',{index:213,paired:false}],
    ['core__raiden_mgs4:official--epilogue-human-shell',{index:214,paired:false}],
    ['core__snake_acid:furry',{index:215,paired:true}],
    ['core__snake_acid:survive',{index:216,paired:true}],
    ['core__snake_acid:zombie',{index:217,paired:true}],
    ['core__snake_acid:official--link-battle-red',{index:218,paired:false}],
    ['core__snake_acid:official--original-archives',{index:219,paired:false}],
    ['core__snake_acid:metalgear',{index:220,paired:true}],
    ['core__solidus:official--cape-avant-blessure',{index:221,paired:false}],
    ['core__solidus:dite-archive',{index:222,paired:false}],
    ['core__solidus:oc-furry-archive',{index:223,paired:false}],
    ['core__solidus:oc-metalgear-archive',{index:224,paired:false}],
    ['core__solidus:official--duel-sans-tentacules',{index:225,paired:false}],
    ['core__solidus:zombie-archive',{index:226,paired:false}],
    ['core__quiet:official--arrival-cloak',{index:227,paired:false}],
    ['core__quiet:official--hospital-assassin',{index:228,paired:false}],
    ['core__quiet:zombie',{index:229,paired:true}],
    ['core__quiet:official--gray-xof',{index:230,paired:false}],
    ['core__quiet:official--blood',{index:231,paired:false}],
    ['core__quiet:official--gold',{index:232,paired:false}],
    ['core__quiet:official--silver',{index:233,paired:false}],
    ['core__quiet:official--sniper-wolf',{index:234,paired:false}],
    ['core__quiet:metalgear',{index:235,paired:true}],
    ['archive__big_mama:oc-cyborg-archive',{index:236,paired:false}],
    ['archive__big_mama:oc-survive-archive',{index:237,paired:false}],
    ['archive__big_mama:oc-furry-archive',{index:238,paired:false}],
    ['archive__big_mama:oc-metalgear-archive',{index:239,paired:false}],
    ['archive__big_mama:zombie-archive',{index:240,paired:false}],
    ['core__chris_jenner:oc-cyborg-archive',{index:241,paired:false}],
    ['core__chris_jenner:dite-archive',{index:242,paired:false}],
    ['core__chris_jenner:oc-furry-archive',{index:243,paired:false}],
    ['core__chris_jenner:oc-metalgear-archive',{index:244,paired:false}],
    ['core__chris_jenner:zombie-archive',{index:245,paired:false}],
    ['archive__drebin:oc-cyborg-archive',{index:246,paired:false}],
    ['archive__drebin:oc-survive-archive',{index:247,paired:false}],
    ['archive__drebin:oc-furry-archive',{index:248,paired:false}],
    ['archive__drebin:oc-metalgear-archive',{index:249,paired:false}],
    ['archive__drebin:zombie-archive',{index:250,paired:false}],
    ['core__ed_mgs4:oc-cyborg-archive',{index:251,paired:false}],
    ['core__ed_mgs4:oc-survive-archive',{index:252,paired:false}],
    ['core__ed_mgs4:oc-furry-archive',{index:253,paired:false}],
    ['core__ed_mgs4:oc-metalgear-archive',{index:254,paired:false}],
    ['core__ed_mgs4:zombie-archive',{index:255,paired:false}],
    ['roster50__emma_mgs2:oc-cyborg-archive',{index:256,paired:false}],
    ['roster50__emma_mgs2:oc-survive-archive',{index:257,paired:false}],
    ['roster50__emma_mgs2:oc-furry-archive',{index:258,paired:false}],
    ['roster50__emma_mgs2:oc-metalgear-archive',{index:259,paired:false}],
    ['roster50__emma_mgs2:zombie-archive',{index:260,paired:false}],
    ['core__gene:dite-archive',{index:261,paired:false}],
    ['core__gene:oc-furry-archive',{index:262,paired:false}],
    ['core__gene:oc-metalgear-archive',{index:263,paired:false}],
    ['core__gene:oc-retro-archive',{index:264,paired:false}],
    ['core__gene:zombie-archive',{index:265,paired:false}],
    ['core__fox_mg2:oc-cyborg-archive',{index:266,paired:false}],
    ['core__fox_mg2:dite-archive',{index:267,paired:false}],
    ['core__fox_mg2:oc-furry-archive',{index:268,paired:false}],
    ['core__fox_mg2:oc-metalgear-archive',{index:269,paired:false}],
    ['core__fox_mg2:zombie-archive',{index:270,paired:false}],
    ['archive__holly_white:oc-cyborg-archive',{index:271,paired:false}],
    ['archive__holly_white:oc-survive-archive',{index:272,paired:false}],
    ['archive__holly_white:oc-furry-archive',{index:273,paired:false}],
    ['archive__holly_white:oc-metalgear-archive',{index:274,paired:false}],
    ['archive__holly_white:zombie-archive',{index:275,paired:false}],
    ['core__raikov_mgs3:cyborg',{index:276,paired:true}],
    ['core__raikov_mgs3:dite-archive',{index:277,paired:false}],
    ['core__raikov_mgs3:oc-furry-archive',{index:278,paired:false}],
    ['core__raikov_mgs3:oc-metalgear-archive',{index:279,paired:false}],
    ['core__raikov_mgs3:zombie-archive',{index:280,paired:false}],
    ['core__leone:oc-survive-archive',{index:281,paired:false}],
    ['core__leone:oc-furry-archive',{index:282,paired:false}],
    ['core__leone:oc-metalgear-archive',{index:283,paired:false}],
    ['core__leone:oc-retro-archive',{index:284,paired:false}],
    ['core__leone:zombie-archive',{index:285,paired:false}],
    ['roster50__zero_mgs3:cyborg',{index:286,paired:true}],
    ['roster50__zero_mgs3:oc-survive-archive',{index:287,paired:false}],
    ['roster50__zero_mgs3:oc-furry-archive',{index:288,paired:false}],
    ['roster50__zero_mgs3:oc-metalgear-archive',{index:289,paired:false}],
    ['roster50__zero_mgs3:zombie-archive',{index:290,paired:false}],
    ['roster50__meiling_mgs4:oc-cyborg-archive',{index:291,paired:false}],
    ['roster50__meiling_mgs4:oc-survive-archive',{index:292,paired:false}],
    ['roster50__meiling_mgs4:oc-furry-archive',{index:293,paired:false}],
    ['roster50__meiling_mgs4:oc-metalgear-archive',{index:294,paired:false}],
    ['roster50__meiling_mgs4:zombie-archive',{index:295,paired:false}],
    ['roster50__naomi_mgs1:oc-cyborg-archive',{index:296,paired:false}],
    ['roster50__naomi_mgs1:oc-survive-archive',{index:297,paired:false}],
    ['roster50__naomi_mgs1:oc-furry-archive',{index:298,paired:false}],
    ['roster50__naomi_mgs1:oc-metalgear-archive',{index:299,paired:false}],
    ['roster50__naomi_mgs1:zombie-archive',{index:300,paired:false}],
    ['roster50__nastasha_mgs1:oc-cyborg-archive',{index:301,paired:false}],
    ['roster50__nastasha_mgs1:oc-survive-archive',{index:302,paired:false}],
    ['roster50__nastasha_mgs1:oc-furry-archive',{index:303,paired:false}],
    ['roster50__nastasha_mgs1:oc-metalgear-archive',{index:304,paired:false}],
    ['roster50__nastasha_mgs1:zombie-archive',{index:305,paired:false}],
    ['core__null_mpo:dite-archive',{index:306,paired:false}],
    ['core__null_mpo:oc-furry-archive',{index:307,paired:false}],
    ['core__null_mpo:oc-metalgear-archive',{index:308,paired:false}],
    ['core__null_mpo:oc-retro-archive',{index:309,paired:false}],
    ['core__null_mpo:zombie-archive',{index:310,paired:false}],
    ['core__olga_ninja:oc-cyborg-archive',{index:311,paired:false}],
    ['core__olga_ninja:dite-archive',{index:312,paired:false}],
    ['core__olga_ninja:oc-furry-archive',{index:313,paired:false}],
    ['core__olga_ninja:oc-retro-archive',{index:314,paired:false}],
    ['core__olga_ninja:zombie-archive',{index:315,paired:false}],
    ['roster50__otacon_mgs2:oc-cyborg-archive',{index:316,paired:false}],
    ['roster50__otacon_mgs2:oc-survive-archive',{index:317,paired:false}],
    ['roster50__otacon_mgs2:oc-furry-archive',{index:318,paired:false}],
    ['roster50__otacon_mgs2:oc-metalgear-archive',{index:319,paired:false}],
    ['roster50__otacon_mgs2:zombie-archive',{index:320,paired:false}],
    ['roster50__paramedic_mgs3:oc-cyborg-archive',{index:321,paired:false}],
    ['roster50__paramedic_mgs3:oc-survive-archive',{index:322,paired:false}],
    ['roster50__paramedic_mgs3:oc-furry-archive',{index:323,paired:false}],
    ['roster50__paramedic_mgs3:oc-metalgear-archive',{index:324,paired:false}],
    ['roster50__paramedic_mgs3:zombie-archive',{index:325,paired:false}],
    ['core__pyro:cyborg',{index:326,paired:true}],
    ['core__pyro:oc-survive-archive',{index:327,paired:false}],
    ['core__pyro:oc-furry-archive',{index:328,paired:false}],
    ['core__pyro:oc-metalgear-archive',{index:329,paired:false}],
    ['core__pyro:zombie-archive',{index:330,paired:false}],
    ['core__python_mpo:dite-archive',{index:331,paired:false}],
    ['core__python_mpo:oc-furry-archive',{index:332,paired:false}],
    ['core__python_mpo:oc-metalgear-archive',{index:333,paired:false}],
    ['core__python_mpo:oc-retro-archive',{index:334,paired:false}],
    ['core__python_mpo:zombie-archive',{index:335,paired:false}],
    ['core__campbell_mpo:cyborg',{index:336,paired:true}],
    ['core__campbell_mpo:dite-archive',{index:337,paired:false}],
    ['core__campbell_mpo:oc-furry-archive',{index:338,paired:false}],
    ['core__campbell_mpo:oc-metalgear-archive',{index:339,paired:false}],
    ['core__campbell_mpo:zombie-archive',{index:340,paired:false}],
    ['roster50__campbell_mg2:oc-cyborg-archive',{index:341,paired:false}],
    ['roster50__campbell_mg2:oc-survive-archive',{index:342,paired:false}],
    ['roster50__campbell_mg2:oc-furry-archive',{index:343,paired:false}],
    ['roster50__campbell_mg2:oc-metalgear-archive',{index:344,paired:false}],
    ['roster50__campbell_mg2:zombie-archive',{index:345,paired:false}],
    ['roster50__campbell_mgs4:oc-cyborg-archive',{index:346,paired:false}],
    ['roster50__campbell_mgs4:oc-survive-archive',{index:347,paired:false}],
    ['roster50__campbell_mgs4:oc-furry-archive',{index:348,paired:false}],
    ['roster50__campbell_mgs4:oc-metalgear-archive',{index:349,paired:false}],
    ['roster50__campbell_mgs4:zombie-archive',{index:350,paired:false}],
    ['roster50__sigint_mgs3:cyborg',{index:351,paired:true}],
    ['roster50__sigint_mgs3:oc-survive-archive',{index:352,paired:false}],
    ['roster50__sigint_mgs3:oc-furry-archive',{index:353,paired:false}],
    ['roster50__sigint_mgs3:oc-metalgear-archive',{index:354,paired:false}],
    ['roster50__sigint_mgs3:zombie-archive',{index:355,paired:false}],
    ['archive__skull_face:oc-cyborg-archive',{index:356,paired:false}],
    ['archive__skull_face:oc-survive-archive',{index:357,paired:false}],
    ['archive__skull_face:oc-furry-archive',{index:358,paired:false}],
    ['archive__skull_face:oc-metalgear-archive',{index:359,paired:false}],
    ['archive__skull_face:zombie-archive',{index:360,paired:false}],
    ['core__hawk:cyborg',{index:361,paired:true}],
    ['core__hawk:dite-archive',{index:362,paired:false}],
    ['core__hawk:oc-furry-archive',{index:363,paired:false}],
    ['core__hawk:oc-metalgear-archive',{index:364,paired:false}],
    ['core__hawk:zombie-archive',{index:365,paired:false}],
    ['core__fury:cyborg',{index:366,paired:true}],
    ['core__fury:oc-survive-archive',{index:367,paired:false}],
    ['core__fury:oc-furry-archive',{index:368,paired:false}],
    ['core__fury:oc-retro-archive',{index:369,paired:false}],
    ['core__fury:zombie-archive',{index:370,paired:false}],
    ['archive__zadornov:oc-cyborg-archive',{index:371,paired:false}],
    ['archive__zadornov:oc-survive-archive',{index:372,paired:false}],
    ['archive__zadornov:oc-furry-archive',{index:373,paired:false}],
    ['archive__zadornov:oc-metalgear-archive',{index:374,paired:false}],
    ['archive__zadornov:zombie-archive',{index:375,paired:false}],
    ['core__venus:cyborg',{index:376,paired:true}],
    ['core__venus:dite-archive',{index:377,paired:false}],
    ['core__venus:oc-furry-archive',{index:378,paired:false}],
    ['core__venus:official--link-battle-white',{index:379,paired:false}],
    ['core__venus:official--link-battle-color-b',{index:380,paired:false}],
    ['core__venus:oc-metalgear-archive',{index:381,paired:false}],
    ['core__venus:zombie-archive',{index:382,paired:false}],
    ['core__amanda_pw:cyborg',{index:383,paired:true}],
    ['core__amanda_pw:official--injured-recovery',{index:384,paired:false}],
    ['core__amanda_pw:dite-archive',{index:385,paired:false}],
    ['core__amanda_pw:oc-furry-archive',{index:386,paired:false}],
    ['core__amanda_pw:oc-metalgear-archive',{index:387,paired:false}],
    ['core__amanda_pw:zombie-archive',{index:388,paired:false}],
    ['archive__crying_beauty:oc-cyborg-archive',{index:389,paired:false}],
    ['archive__crying_beauty:oc-survive-archive',{index:390,paired:false}],
    ['archive__crying_beauty:oc-furry-archive',{index:391,paired:false}],
    ['archive__crying_beauty:oc-metalgear-archive',{index:392,paired:false}],
    ['archive__crying_beauty:oc-tuxedo-archive',{index:393,paired:false}],
    ['archive__crying_beauty:zombie-archive',{index:394,paired:false}],
    ['roster50__mei_mgs1:oc-cyborg-archive',{index:395,paired:false}],
    ['roster50__mei_mgs1:oc-survive-archive',{index:396,paired:false}],
    ['roster50__mei_mgs1:oc-furry-archive',{index:397,paired:false}],
    ['roster50__mei_mgs1:oc-metalgear-archive',{index:398,paired:false}],
    ['roster50__mei_mgs1:oc-survive-collection',{index:399,paired:false}],
    ['roster50__mei_mgs1:zombie-archive',{index:400,paired:false}],
    ['core__snake_mpo:oc-cyborg-archive',{index:401,paired:false}],
    ['core__snake_mpo:oc-furry-archive',{index:402,paired:false}],
    ['core__snake_mpo:oc-metalgear-archive',{index:403,paired:false}],
    ['core__snake_mpo:oc-tuxedo-archive',{index:404,paired:false}],
    ['core__snake_mpo:official--epilogue-uniform',{index:405,paired:false}],
    ['core__snake_mpo:zombie-archive',{index:406,paired:false}],
    ['roster50__naomi_mgs4:official--blouse-and-skirt',{index:407,paired:false}],
    ['roster50__naomi_mgs4:oc-cyborg-archive',{index:408,paired:false}],
    ['roster50__naomi_mgs4:oc-survive-archive',{index:409,paired:false}],
    ['roster50__naomi_mgs4:oc-furry-archive',{index:410,paired:false}],
    ['roster50__naomi_mgs4:oc-metalgear-archive',{index:411,paired:false}],
    ['roster50__naomi_mgs4:zombie-archive',{index:412,paired:false}],
    ['core__raging_raven:cyborg',{index:413,paired:true}],
    ['core__raging_raven:survive',{index:414,paired:true}],
    ['core__raging_raven:zombie',{index:415,paired:true}],
    ['core__raging_raven:retro',{index:416,paired:true}],
    ['core__raging_raven:furry',{index:417,paired:true}],
    ['core__raging_raven:metalgear',{index:418,paired:true}],
    ['core__screaming_mantis:cyborg',{index:419,paired:true}],
    ['core__screaming_mantis:survive',{index:420,paired:true}],
    ['core__screaming_mantis:zombie',{index:421,paired:true}],
    ['core__screaming_mantis:retro',{index:422,paired:true}],
    ['core__screaming_mantis:furry',{index:423,paired:true}],
    ['core__screaming_mantis:metalgear',{index:424,paired:true}],
    ['core__snake_gb:oc-retro-collection',{index:425,paired:false}],
    ['core__snake_gb:cyborg',{index:426,paired:true}],
    ['core__snake_gb:dite-archive',{index:427,paired:false}],
    ['core__snake_gb:oc-furry-archive',{index:428,paired:false}],
    ['core__snake_gb:oc-metalgear-archive',{index:429,paired:false}],
    ['core__snake_gb:zombie-archive',{index:430,paired:false}],
    ['core__fear:oc-survive-collection',{index:431,paired:false}],
    ['core__fear:cyborg',{index:432,paired:true}],
    ['core__fear:oc-survive-archive',{index:433,paired:false}],
    ['core__fear:oc-furry-archive',{index:434,paired:false}],
    ['core__fear:oc-metalgear-archive',{index:435,paired:false}],
    ['core__fear:zombie-archive',{index:436,paired:false}],
    ['core__cunningham:oc-cyborg-archive',{index:437,paired:false}],
    ['core__cunningham:oc-survive-archive',{index:438,paired:false}],
    ['core__cunningham:oc-furry-archive',{index:439,paired:false}],
    ['core__cunningham:oc-metalgear-archive',{index:440,paired:false}],
    ['core__cunningham:oc-metalgear-collection',{index:441,paired:false}],
    ['core__cunningham:oc-retro-archive',{index:442,paired:false}],
    ['core__cunningham:zombie-archive',{index:443,paired:false}],
    ['core__fox:official--canon-bras',{index:444,paired:false}],
    ['core__fox:zombie',{index:445,paired:true}],
    ['core__fox:survive',{index:446,paired:true}],
    ['core__fox:furry',{index:447,paired:true}],
    ['core__fox:official--palette-rouge-bleu',{index:448,paired:false}],
    ['core__fox:metalgear',{index:449,paired:true}],
    ['core__fox:official--visiere-ouverte',{index:450,paired:false}],
    ['roster50__sunny_mgs4:oc-cyborg-archive',{index:451,paired:false}],
    ['roster50__sunny_mgs4:oc-survive-archive',{index:452,paired:false}],
    ['roster50__sunny_mgs4:oc-furry-archive',{index:453,paired:false}],
    ['roster50__sunny_mgs4:oc-metalgear-archive',{index:454,paired:false}],
    ['roster50__sunny_mgs4:official--original-archives',{index:455,paired:false}],
    ['roster50__sunny_mgs4:official--wedding-dress',{index:456,paired:false}],
    ['roster50__sunny_mgs4:zombie-archive',{index:457,paired:false}],
    ['core__venom:battle-dress',{index:458,paired:true}],
    ['core__venom:official--blast-arm',{index:459,paired:false}],
    ['core__venom:leather-jacket',{index:460,paired:true}],
    ['core__venom:official--chicken-hat',{index:461,paired:false}],
    ['core__venom:parasite-suit',{index:462,paired:true}],
    ['core__venom:survive',{index:463,paired:true}],
    ['core__venom:official--naked-snake-fatigues',{index:464,paired:false}],
    ['core__venom:official--naked-snake-fatigues-naked',{index:465,paired:false}],
    ['core__venom:official--scarf-fatigues',{index:466,paired:false}],
    ['core__venom:golden-tiger',{index:467,paired:true}],
    ['core__venom:official--hand-of-jehuty',{index:468,paired:false}],
    ['core__venom:official--lil-chick-hat',{index:469,paired:false}],
    ['core__venom:olive-drab-scarf',{index:470,paired:true}],
    ['core__venom:official--hospital-patient',{index:471,paired:false}],
    ['core__venom:official--rocket-arm',{index:472,paired:false}],
    ['core__venom:official--naked-snake-sneaking-suit',{index:473,paired:false}],
    ['core__venom:sneaking-suit',{index:474,paired:true}],
    ['core__venom:splitter',{index:475,paired:true}],
    ['core__venom:official--stun-arm',{index:476,paired:false}],
    ['core__venom:sv-sneaking-suit',{index:477,paired:true}],
    ['core__venom:furry',{index:478,paired:true}],
    ['core__venom:official--tuxedo',{index:479,paired:false}],
    ['core__venom:metalgear',{index:480,paired:true}],
    ['core__venom:wetwork',{index:481,paired:true}],
    ['core__bloody_brad:oc-survive-archive',{index:482,paired:false}],
    ['core__bloody_brad:oc-furry-archive',{index:483,paired:false}],
    ['core__bloody_brad:oc-metalgear-archive',{index:484,paired:false}],
    ['core__bloody_brad:oc-retro-archive',{index:485,paired:false}],
    ['core__bloody_brad:zombie-archive',{index:486,paired:false}],
    ['completion__dwarf_gekko_mgs4:oc-survive-archive',{index:487,paired:false}],
    ['completion__dwarf_gekko_mgs4:oc-furry-archive',{index:488,paired:false}],
    ['completion__dwarf_gekko_mgs4:oc-metalgear-archive',{index:489,paired:false}],
    ['completion__dwarf_gekko_mgs4:oc-tuxedo-archive',{index:490,paired:false}],
    ['completion__dwarf_gekko_mgs4:zombie-archive',{index:491,paired:false}],
    ['completion__mk2_mgs4:oc-survive-archive',{index:492,paired:false}],
    ['completion__mk2_mgs4:oc-furry-archive',{index:493,paired:false}],
    ['completion__mk2_mgs4:oc-metalgear-archive',{index:494,paired:false}],
    ['completion__mk2_mgs4:oc-tuxedo-archive',{index:495,paired:false}],
    ['completion__mk2_mgs4:zombie-archive',{index:496,paired:false}],
    ['archive__raiden_rising_proto:oc-survive-archive',{index:497,paired:false}],
    ['archive__raiden_rising_proto:oc-furry-archive',{index:498,paired:false}],
    ['archive__raiden_rising_proto:oc-metalgear-archive',{index:499,paired:false}],
    ['archive__raiden_rising_proto:oc-tuxedo-archive',{index:500,paired:false}],
    ['archive__raiden_rising_proto:zombie-archive',{index:501,paired:false}],
  ]);
  // These six-slot runs are numbered independently of menu order.
  for (const [uid,first,choices,paired=[]] of [
    ['roster50__granin_mgs3',502,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__doktor_mgr',508,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__madnar_mg2',514,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__sokolov_mgs3',520,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__cecile_pw',526,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['archive__coldman',532,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__miller_mg2',538,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__strangelove_pw',544,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['archive__seth',550,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive','official--original-archives']],
    ['archive__golab',556,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['completion__wiseman_acid2',562,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['completion__gary_murray',568,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__johnny_mgs1',574,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['roster50__campbell_mgs1',580,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__rose_mgs2',586,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__rose_mgs4',592,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['completion44__gru_heavy_44',598,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__haven_trooper',604,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['completion44__pieuvre_armement_pmc_44',610,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['completion44__xof_trooper_44',616,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['completion44__navy_seal_44',622,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__scott_dolph',628,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['roster50__ames_mgs2',634,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster50__johnson_mgs2',640,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['core__shotmaker',646,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__machinegun_kid',652,['oc-cyborg-archive','dite-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__firetrooper',658,['oc-cyborg-archive','dite-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['core__dirtyduck',664,['oc-cyborg-archive','dite-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__snake_mg1',670,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__runner_mg2',676,['oc-cyborg-archive','dite-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__redblaster_mg2',682,['oc-cyborg-archive','dite-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__jungle_evil',688,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__snake_acid_mobile',694,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__clown',700,['oc-cyborg-archive','dite-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__lucy_acid2',706,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['roster51__mantis_tts',712,['oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','oc-retro-archive','zombie-archive']],
    ['archive__chico_pw',718,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['pass19__dwarf_gekko_humanoid_mgr',724,['oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','oc-retro-archive','zombie-archive']],
    ['archive__eli',730,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__owl',736,['cyborg','dite-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive'],['cyborg']],
    ['oc__parallaxe',742,['cyborg','survive','furry','metalgear','tuxedo','zombie'],['cyborg','survive','furry','metalgear','tuxedo','zombie']],
    ['npc53__paz_gz',748,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['npc53__paz_phantom_tpp',754,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['roster51__galvez_pw',760,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['core__skull_armor',766,['cyborg','survive','furry','metalgear','tuxedo','zombie'],['cyborg','survive','furry','metalgear','tuxedo','zombie']],
    ['roster50__sunny_mgr',772,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['archive__tretij',778,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['completion44__armored_wanderer_44',784,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['pass19__big_mouth_survive',789,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['pass19__crawler_survive',794,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['pass19__frostbite_survive',799,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['pass19__mortar_survive',804,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['pass19__tracker_survive',809,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['pass19__wanderer_survive',814,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['completion44__wanderer_bomber_44',819,['oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive']],
    ['completion44__diamond_dogs_scout_44',824,['official--battle-dress','official--tactical-vest','official--tactical-vest-archives','oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','official--sneaking-suit','oc-tuxedo-archive','zombie-archive']],
    ['core__ninja_mg2',834,['oc-cyborg-archive','official--marv-disguise','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__crying_wolf',841,['cyborg','survive','tuxedo','retro','furry','metalgear','zombie'],['cyborg','survive','tuxedo','retro','furry','metalgear','zombie']],
    ['archive__elisa',848,['oc-cyborg-archive','official--elisa-playable-trousers','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['npc53__elsie_frances_acid',855,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__gustava_heffner',862,['oc-cyborg-archive','official--soldier-disguise','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['roster51__pliskin_mgs2',869,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__ishmael',876,['official--big-boss-leather-jacket','oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__laughing_beauty',883,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__laughing_octopus',890,['cyborg','survive','tuxedo','zombie','retro','furry','metalgear'],['cyborg','survive','tuxedo','zombie','retro','furry','metalgear']],
    ['archive__man_on_fire',897,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive','zombie-archive','official--extinguished']],
    ['roster50__otacon_mgs1',904,['oc-survive-collection','oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive']],
    ['archive__raging_beauty',911,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive','zombie-archive']],
    ['archive__screaming_beauty',918,['oc-cyborg-archive','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive','zombie-archive']],
    ['npc53__tatyana_mgs3',925,['oc-cyborg-atelier','oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive','zombie-archive']],
    ['core__raven',932,['cyborg','metalgear','survive','zombie','oc-survive-collection','retro','furry'],['cyborg','metalgear','survive','zombie','retro','furry']],
    ['archive__captain',939,[
      'official--boxman-diamond-dogs','oc-cyborg-archive','official--raiden-mgs4',
      'official--crocodile-cap','official--cyborg-ninja-helmet','official--divine-equine',
      'official--tgs2017-female','official--tgs2017-male','official--black-facepaint',
      'official--oyama-facepaint','official--splitter-facepaint','official--woodland-facepaint',
      'official--zombie-facepaint','official--green-facepaint','oc-furry-archive',
      'oc-metalgear-archive','official--ocelot-unit-beret','official--ocelot-beret-balaclava',
      'official--pilot-goggles','official--pyramid-head','official--ricky',
      'official--ski-goggles','official--snorkel','official--stogie-bear',
      'oc-tuxedo-archive','official--visitor','zombie-archive'
    ]],
    ['completion44__gurlukovich_merc_44',966,[
      'official--assaut-bouclier','oc-cyborg-archive','oc-survive-archive',
      'oc-furry-archive','oc-metalgear-archive','oc-retro-archive',
      'official--uniforme-tanker','zombie-archive'
    ]],
    ['archive__raiden_vr',974,[
      'oc-cyborg-archive','oc-survive-archive','oc-furry-archive',
      'oc-metalgear-archive','oc-retro-archive','oc-tuxedo-archive',
      'official--x-raiden-vr-adaptation','zombie-archive'
    ]],
    ['completion44__saintlogic_guard_44',982,[
      'oc-cyborg-archive','oc-survive-archive','official--security-division-unmasked',
      'oc-furry-archive','official--shield-guard','oc-metalgear-archive',
      'oc-tuxedo-archive','zombie-archive'
    ]],
    ['core__snake_mg2',990,[
      'official--oxygen-cylinder','official--bucket-cover','oc-cyborg-archive',
      'dite-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-tuxedo-archive','zombie-archive'
    ]],
    ['archive__ddog',998,[
      'official--battle-dress','oc-cyborg-archive','oc-survive-archive',
      'oc-furry-archive','oc-metalgear-archive','official--sneaking-suit-stun',
      'official--tactical-fulton','oc-tuxedo-archive','zombie-archive'
    ]],
    ['archive__snake_tts',1007,[
      'oc-cyborg-archive','oc-survive-archive','oc-furry-archive',
      'oc-metalgear-archive','official--smoking','official--smoking-archives',
      'oc-tuxedo-archive','zombie-archive','official--torse-nu'
    ]],
    ['archive__chris_survive',1016,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['archive__dan_survive',1022,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['archive__miranda_survive',1028,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['archive__nicholas_survive',1034,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['archive__goodluck',1040,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__enrique_survive',1046,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__joseph_gruen_survive',1052,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__chloe_dubois_survive',1058,[
      'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__gekko_mgr',1064,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__gekko_missile_mgs4',1070,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__gekko_suicide_mgs4',1076,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__dwarf_gekko_trenchcoat_mgs4',1082,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['completion__mk3_mgs4',1088,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__mastiff_mgr',1094,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__raptor_mgr',1100,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__fenrir_mgr',1106,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__hammerhead_mgr',1112,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass19__slider_mgr',1118,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['core__khamsin',1124,[
      'dite-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__arthropod_pod_pw',1130,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__avian_pod_pw',1136,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__mammal_pod_pw',1142,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__reptile_pod_pw',1148,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__al_ai_mgs4',1154,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__gw_ai_mgs4',1160,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__jd_ai_mgs4',1166,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__tj_ai_mgs4',1172,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['npc53__tr_ai_mgs4',1178,[
      'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
      'oc-retro-archive','oc-tuxedo-archive','zombie-archive'
    ]],
    ['pass40__raiden_r00',1184,[
      'zombie','survive','oc-furry-archive',
      'oc-retro-archive','metalgear','oc-tuxedo-archive'
    ],['zombie','survive','metalgear']],
  ]) choices.forEach((id,offset)=>outfits.set(uid+':'+id,{index:first+offset,paired:paired.includes(id)}));
  // Each Horde row binds one sheet to one exact wardrobe key. The four
  // signed local variants retain their separate right and left rests.
  // Each triplet selects preparation, contact and recovery. The existing
  // fighter clock supplies the durations. Core only uses the contact.
  const fighterScores=new Map();
  const hordeSlots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
  const hordePoses={w:'walk',g:'guard',c:'crouch',a:'attack'};
  for(const [index,uid,id,score] of [
    [1190,'core__snake_pw','zombie','gac cag wcg wag gaw wcg wac cgw wag cgw'],
    [1191,'npc53__adam_mgs3','zombie-archive','gaw caw wcg wag gac gcw cag gwc wag cgw'],
    [1192,'npc53__adam_prototype_mgs4','zombie-archive','wag cag gcw wag gaw wcg gac cwg wac wgc'],
    [1193,'roster51__granin_delta','zombie-archive','gaw caw wcg wac wag cgw cwg gwc cag wgc'],
    [1194,'roster50__alice_acid','zombie-archive','gac caw wcg wag gaw wgc cwg cgw gaw cgw'],
    [1195,'archive__arcade_operator','zombie-archive','gac cag wcg wac wag gcw wag cwg gaw cgw'],
    [1196,'pass19__assassin_box_pw','zombie-archive','gac wac wcg caw wag wcg gwc wcg wac gcw'],
    [1197,'completion__augustine_eguabon','zombie-archive','gaw gac wcg wac wag gcw wag wgc cag cgw'],
    [1198,'npc53__bb_acid2','zombie-archive','caw gac wcg gaw wag wac cwg cgw gac cgw'],
    [1199,'core__bigboss_sr','zombie-archive','cag wac wcg wag caw wgc wag gcw gac wcg'],
    [1200,'core__snake_gz','zombie-archive','wac cag wcg wag caw wcg caw gcw caw wcg'],
    [1201,'core__bigboss_mg1','zombie-archive','wag caw wcg gaw wac wcg gac cwg gaw cgw'],
    [1202,'core__bigboss_mg2','zombie-archive','wag cag gcw wag gaw wcg wac gwc gaw wgc'],
    [1203,'completion__big_boss_epilogue','zombie-archive','wag gac wcg wac caw gcw wag cgw wag wgc'],
    [1204,'completion44__black_chamber_soldier_44','zombie-archive','caw wag wcg cag gac gcw gac cwg gaw cgw'],
    [1205,'roster50__boris_mgr','zombie-archive','wag caw wcg wag gaw gcw cag gwc wag cgw'],
    [1206,'pass19__bomb_box_pw','zombie-archive','cag caw wcg wag gcw wcg cwg wcg caw gcw'],
    [1207,'pass19__smoke_box_pw','zombie-archive','wac cag gcw caw wcg gcw cwg wcg gaw cgw'],
    [1208,'pass19__stun_box_pw','zombie-archive','gac cag wcg wag gcw wcg cwg gcw wac wcg'],
    [1209,'pass19__box_tank_pw','zombie-archive','caw wac wcg gac wag wcg cwg wcg gaw cgw'],
    [1210,'pass19__box_tank_smoke_pw','zombie-archive','gac wac wcg caw caw wcg gwc wcg gaw wcg'],
    [1211,'pass19__box_tank_stun_pw','zombie-archive','gac cag wcg wac wag gcw gwc wcg gaw cgw'],
    [1212,'roster50__mcbride_gb','zombie-archive','wag caw wcg wag gac gcw wag cwg gaw wcg'],
    [1213,'npc53__carlos_esmeralda_mgs1','zombie-archive','wag cag wcg wag wac cgw cwg cwg gaw wgc'],
    [1214,'archive__carter_survive','zombie-archive','wag gac wcg wac cag wgc cwg gwc wag cgw'],
    [1215,'archive__chaigidiel','zombie-archive','wag gac wcg wac wag gcw wag gwc gaw wgc'],
    [1216,'npc53__schmeiser_acid','zombie-archive','cag gac wcg wag gaw wgc cwg cwg caw cgw'],
    [1217,'npc53__chico_gz','zombie-archive','cag gac gcw wag wag wgc wcg gwc caw wcg'],
    [1218,'roster50__codetalker_mgsv','zombie-archive','gaw cag wcg wag gac gcw cgw cwg caw wgc'],
    [1219,'roster50__colonel_ai_mgs2','zombie-archive','cag gac wcg wac caw cgw gwc cgw gaw gcw'],
    [1220,'npc53__daniel_quinn_mgs2','zombie-archive','gac caw wcg wag cag wgc cwg cgw gaw cgw'],
    [1221,'archive__skowronski_mpo','zombie-archive','wag caw wcg wag gac wcg gaw cwg wag wgc'],
    [1222,'npc53__consuela_acid2','zombie-archive','wag caw wcg wac gac wcg gaw cwg gaw wgc'],
    [1223,'roster50__courtney_mgr','zombie-archive','gac caw wcg wag gaw cgw cwg gwc wag wgc'],
    [1224,'completion__dalton_acid2','zombie-archive','wag caw wcg wag gaw wcg wag gwc cag wgc'],
    [1225,'npc53__dave_copeland_acid2','zombie-archive','wag caw wcg gac wac gcw wag cwg gaw cgw'],
    [1226,'npc53__dead_cell_mystic_mgs2','zombie-archive','gaw cag wcg wag gac cgw cwg cgw wac wgc'],
    [1227,'archive__decoy','zombie-archive','wac cag wcg wag gac wcg wgc gcw gaw cgw'],
    [1228,'roster51__decoy_tts','zombie-archive','gac cag wcg wag caw gcw wgc gcw gaw wcg'],
    [1229,'npc53__delgado_acid2','zombie-archive','wac caw wcg wag gac cag gwc wgc caw wcg'],
    [1230,'roster50__diane_mg1','zombie-archive','gaw caw wcg wac wag gcw gaw gwc gac wgc'],
    [1231,'roster51__dolzaev_mgr','zombie-archive','wag cag wcg wag gac cgw wac wgc gaw wgc'],
    [1232,'roster50__anderson_mgs1','zombie-archive','wag cag wcg wag gac gcw wac cwg gaw cgw'],
    [1233,'npc53__dr_clark_mgs1','zombie-archive','gac caw wcg wag cag wgc cwg gwc gaw cgw'],
    [1234,'roster50__marv_mg2','zombie-archive','cag caw wcg wag gaw wgc cwg cwg gac cgw'],
    [1235,'roster50__madnar_mg1','zombie-archive','gaw cag wcg wag gac cgw cwg gwc wac wgc'],
    [1236,'roster50__ellen_mg1','zombie-archive','gaw caw wcg wag cag wgc gwc gwc wac cgw'],
    [1237,'npc53__escobar_acid2','zombie-archive','gaw cag gcw wag wac wcg wgc gwc gac wgc'],
    [1238,'completion__eva_mpo','zombie-archive','wac cag wcg gaw wag gcw wag cwg wag wgc'],
    [1239,'core__fatman','zombie-archive','wac caw wcg wag gac wcg cgw cwg wac gcw'],
    [1240,'completion__flemming_acid','zombie-archive','wag caw wcg wag cag wgc cwg gwc gaw cgw'],
    [1241,'roster50__four_horsemen_mg2','zombie-archive','gaw cag wcg wac gac wcg wag wgc gaw wgc'],
    [1242,'archive__fox_plus','zombie-archive','gaw caw wcg wag gac wcg gaw gwc cag cgw'],
    [1243,'completion44__fox_trooper_mpo_44','zombie-archive','gaw cag wcg wag wac gcw wag cwg gac wgc'],
    [1244,'completion__gekko_mgs4','zombie-archive','cag caw wcg wag wac wcg gaw wgc wag gcw'],
    [1245,'archive__genome_mgo1','zombie-archive','wag caw wcg cag gaw wcg gac cwg wac cgw'],
    [1246,'roster50__kasler_mg2','zombie-archive','wag caw wcg wag gac wcg gaw gwc wag cgw'],
    [1247,'npc53__glaz_gz','zombie-archive','gaw wag gcw gaw cag gcw wgc gwc wac wcg'],
    [1248,'archive__gray_fox_mg1','zombie-archive','cag caw wcg wag wac wcg gaw gwc gac cgw'],
    [1249,'roster51__guy_savage_delta','zombie-archive','cag gac wcg wag gac gcw cwg cgw caw wgc'],
    [1250,'npc53__hans_davis_acid','zombie-archive','wag cag wcg wag gaw gcw wac gwc gac cgw'],
    [1251,'archive__harab','zombie-archive','wag gac wcg wac gaw gcw cag cwg caw gcw'],
    [1252,'roster50__huey_pw','zombie-archive','gac cag wcg wac gaw cgw gwc gwc cag wcg'],
    [1253,'roster51__raikov_delta','zombie-archive','gaw cag wcg wag gac gcw wac cwg gaw wgc'],
    [1254,'roster50__harks_gb','zombie-archive','gaw cag wcg wac wag wgc cwg gwc wag cgw'],
    [1255,'npc53__jeff_jones_acid','zombie-archive','gac caw gcw wag wag gcw cag cwg gaw cgw'],
    [1256,'roster50__jennifer_mg1','zombie-archive','cag gaw wcg wac cag wcg gac cwg wag cgw'],
    [1257,'archive__jennifer_sr','zombie-archive','wag gaw wcg gac caw wgc cwg gwc cag wgc'],
    [1258,'roster50__houseman_mgs1','zombie-archive','gaw caw wcg wag cag gcw wag gwc wag cgw'],
    [1259,'roster50__jacobsen_mg2','zombie-archive','wac caw wcg wac cag wgc gwc cwg gaw cgw'],
    [1260,'core__john_sr','zombie-archive','gaw cag wcg wag gaw gcw caw gwc gac wgc'],
    [1261,'roster50__johnny_sr_mgs3','zombie-archive','gaw caw wcg gaw gac gcw wag gwc gaw cgw'],
    [1262,'roster51__johnny_delta','zombie-archive','wag caw wcg gaw wac gcw gac cwg gaw wgc'],
    [1263,'roster51__johnny_tts','zombie-archive','wac caw gcw cag wag wcg caw cwg gaw cgw'],
    [1264,'core__jonathan_mpo','zombie-archive','gaw caw gcw wag gaw gcw cag gwc gaw cgw'],
    [1265,'core__jonathan_mgs4','zombie-archive','wag caw wcg wac gaw wcg gac cwg wag cgw'],
    [1266,'npc53__kaz_gz','zombie-archive','wag gaw wcg wac gac gcw cag cwg gac wcg'],
    [1267,'roster50__baker_mgs1','zombie-archive','gac caw wcg wag gaw wcg gaw cwg gaw wgc'],
    [1268,'roster50__kevin_mgr','zombie-archive','gaw caw wcg wag gac gcw gaw cwg gaw cgw'],
    [1269,'npc53__lena_arrow_acid','zombie-archive','wag cag wcg gaw gaw wcg wag cwg caw wgc'],
    [1270,'completion__little_gray_mgs4','zombie-archive','gaw wag gcw caw wac gcw gwc cwg cag cgw'],
    [1271,'pass19__love_box_pw','zombie-archive','wag gaw wcg wac cgw wcg cwg wcg cag wgc'],
    [1272,'npc53__lucinda_acid2','zombie-archive','gac cag wcg wag caw cgw gwc cwg gaw cgw'],
    [1273,'npc53__zero_2014_mgs4','zombie-archive','wag cag wcg wag gaw gcw wac cwg gac cgw'],
    [1274,'roster51__zero_delta','zombie-archive','gaw caw wcg wag cag gcw gac gwc wag cgw'],
    [1275,'npc53__zero_mpo','zombie-archive','wag caw wcg wag gaw gcw cag cwg gac cgw'],
    [1276,'roster51__miller_mgs1','zombie-archive','gac cag wcg wag wag gcw gaw cgw wac wgc'],
    [1277,'npc53__max_wark_mgs2','zombie-archive','gaw caw wcg wag cag wgc cwg cgw wag cgw'],
    [1278,'roster50__meiling_gb','zombie-archive','wag gaw wcg wag cag wgc gwc cwg wac cgw'],
    [1279,'roster50__takiyama_acid2','zombie-archive','gaw cag wcg wag gac gcw wgc cwg caw cgw'],
    [1280,'npc53__minette_acid','zombie-archive','cag wac gcw wag wag wgc cwg cwg gaw cgw'],
    [1281,'npc53__morpho_gz','zombie-archive','gaw caw wcg gaw cag gcw gwc wgc wag cgw'],
    [1282,'npc53__msf_medic_gz','zombie-archive','wag gac wcg cag caw wgc gwc cwg gaw cgw'],
    [1283,'core__nick_sr','zombie-archive','caw gac wcg wag gac gcw cgw gwc gaw wgc'],
    [1284,'core__night_fright','zombie-archive','wac cag wcg caw gac gcw wac wcg gaw cgw'],
    [1285,'roster51__sokolov_delta','zombie-archive','wag wac gcw gaw cag wgc cwg gwc caw wgc'],
    [1286,'npc53__sokolov_mpo','zombie-archive','gac cag wcg gaw gac wgc gwc cwg wac cgw'],
    [1287,'completion44__ocelot_unit_soldier_44','zombie-archive','cag gac wcg wag cag gcw wac cwg gaw wgc'],
    [1288,'roster51__ocelot_delta','zombie-archive','wac caw gcw wag cag wcg gwc wgc gaw cgw'],
    [1289,'npc53__old_boy_mgs2','zombie-archive','cag wac wcg wag gac wag gwc wgc gaw cgw'],
    [1290,'npc53__old_snake_mpo_plus','zombie-archive','gac cag wcg wac wag gcw cag gwc gaw cgw'],
    [1291,'archive__old_snake_touch','zombie-archive','cag gac wcg wag cag gcw wgc gwc caw cgw'],
    [1292,'npc53__vr_otacon_mobile','zombie-archive','gaw cag wcg wag gac wgc cwg cgw caw cgw'],
    [1293,'roster50__otacon_mobile','zombie-archive','wac cag wcg gaw wag cgw cwg gwc wag cgw'],
    [1294,'roster51__otacon_tts','zombie-archive','gac cag wcg wag gaw wgc cwg gwc caw wgc'],
    [1295,'npc53__palitz_gz','zombie-archive','gac cag wcg wag caw gcw cgw cwg gaw wgc'],
    [1296,'roster51__paramedic_delta','zombie-archive','wag cag wcg wac gaw wgc cwg gwc wag wgc'],
    [1297,'npc53__paramedic_mpo','zombie-archive','wag caw wcg wag cag cgw gwc cwg gaw wgc'],
    [1298,'completion44__parasite_camo_44','zombie-archive','wac cag wcg caw wac gcw cwg wcg wag gcw'],
    [1299,'roster50__stillman_mgs2','zombie-archive','wac cag wcg wag gaw wcg cgw gwc wag wgc'],
    [1300,'completion44__praying_mantis_pmc_44','zombie-archive','caw gaw wcg wag wac gcw cag gwc gac cgw'],
    [1301,'roster50__nmani_mgr','zombie-archive','wag caw wcg wag gaw wgc cwg gwc gac cgw'],
    [1302,'roster51__ghost_mpo','zombie-archive','wag gac gcw cag gaw wgc cwg gwc wac cgw'],
    [1303,'npc53__raiden_mpo_plus','zombie-archive','wag gac wcg gaw caw wcg gaw cwg wac wgc'],
    [1304,'completion__raikov_mpo','zombie-archive','caw gaw wcg wac wag gcw cag cwg wag cgw'],
    [1305,'completion44__raven_sword_pmc_44','zombie-archive','gaw gac wcg wag gaw gcw wgc cwg caw gcw'],
    [1306,'archive__reeve','zombie-archive','wac cag wcg wag wag wcg gac gcw gaw wcg'],
    [1307,'pass19__rescue_box_pw','zombie-archive','gac caw wcg wac cgw gcw gwc gcw gaw wcg'],
    [1308,'npc53__roddy_louiz_acid2','zombie-archive','wag caw wcg gaw gac gcw gaw cwg wag wgc'],
    [1309,'npc53__rodzinski_acid2','zombie-archive','wac cag gcw wag cag wcg gaw cwg gac gcw'],
    [1310,'roster50__mccoy_acid','zombie-archive','gaw cag wcg wag gac gcw cgw gwc caw wgc'],
    [1311,'completion__ronald_lensen','zombie-archive','wag gac wcg wag gaw gcw wac gwc wag cgw'],
    [1312,'roster50__campbell_gb','zombie-archive','wag caw wcg gaw wag gcw wag cwg gac wgc'],
    [1313,'roster50__schneider_mg1','zombie-archive','gaw caw wcg wag gac gcw wac gwc gac cgw'],
    [1314,'archive__sergei_gurlukovich','zombie-archive','wag cag wcg gaw wac wcg gac gwc gaw cgw'],
    [1315,'npc53__shabani_tpp','zombie-archive','wac cag wcg caw wag cgw cwg cwg wac cgw'],
    [1316,'roster51__sigint_delta','zombie-archive','gac cag wcg wag wag gcw wac cwg gaw cgw'],
    [1317,'npc53__sigint_mpo','zombie-archive','wag gac wcg wac cag wgc cwg cwg gaw wgc'],
    [1318,'npc53__skull_face_gz','zombie-archive','gac caw wcg wag cag gcw wag gwc gaw cgw'],
    [1319,'core__skull_mist','zombie','caw wac wcg wac wag gcw cag cwg gaw cgw'],
    [1320,'core__skull_sniper','zombie','wac cag wcg wag gac wcg caw gwc caw wcg'],
    [1321,'roster51__wolf_tts','zombie-archive','wag caw wcg wac cag cwg wgc gwc caw gcw'],
    [1322,'archive__social_agent','zombie-archive','gac caw wcg wag gaw gcw wgc cwg wag cgw'],
    [1323,'archive__snake_mobile','zombie-archive','wag gac wcg wag gaw wcg caw cwg gac wgc'],
    [1324,'core__snake_sr','zombie-archive','wac caw wcg gaw wag wcg gac cwg wag cgw'],
    [1325,'archive__snake_vr','zombie-archive','wag cag wcg wac wag gcw wag gwc gaw cgw'],
    [1326,'completion__sophie_ndram','zombie-archive','gac wac wcg gaw gaw gcw wag cwg cag cgw'],
    [1327,'roster50__steve_mg1','zombie-archive','wag caw gcw wag cag wcg gaw cwg gaw wgc'],
    [1328,'npc53__teliko_mpo','zombie-archive','gac caw wcg wag wag gcw gaw cwg wag cgw'],
    [1329,'completion44__tengu_soldier_44','zombie-archive','gac caw wcg cag wag cag gaw wgc gac cgw'],
    [1330,'npc53__boss_horse_mgs3','zombie-archive','gaw caw wcg wag gaw wac cwg gwc cag wgc'],
    [1331,'roster50__commander_mobile','zombie-archive','wag caw wcg cag gac cag wac wgc gaw cgw'],
    [1332,'roster51__end_delta','zombie-archive','wag cag gcw wac caw wgc wcg gcw wac wcg'],
    [1333,'npc53__end_parrot_mgs3','zombie-archive','gac cag wcg caw wag wac cgw cwg gaw cgw'],
    [1334,'roster51__fear_delta','zombie-archive','cag gac gcw wag caw wcg cwg wcg gaw cgw'],
    [1335,'roster51__fury_delta','zombie-archive','wag gaw wcg wac wag gcw gwc wgc gac cgw'],
    [1336,'roster51__general_gb','zombie-archive','gaw cag wcg wag wac gcw gac cgw wag gcw'],
    [1337,'roster51__pain_delta','zombie-archive','gac cag gcw wag caw cgw wac cwg caw wcg'],
    [1338,'roster51__sorrow_mgs3','zombie-archive','wac caw wcg wag gaw wgc cwg cgw cag cgw'],
    [1339,'roster51__sorrow_delta','zombie-archive','caw wac wcg gac gaw wgc cwg cgw wag cgw'],
    [1340,'npc53__viscount_tpp','zombie-archive','gac caw wcg wag gaw wgc cwg gwc wag cgw'],
    [1341,'archive__koppelthorn','zombie-archive','gaw cag wcg wag gac cgw cwg gwc caw wgc'],
    [1342,'archive__venus_acid2_mobile','zombie-archive','wac cag wcg wag gaw wcg wgc gwc caw gcw'],
    [1343,'npc53__venus_mpo','zombie-archive','caw gaw wcg gaw gac gcw wag cwg wac cgw'],
    [1344,'npc53__victoria_reed_mobile','zombie-archive','gaw cag wcg wag gac wgc gwc cwg wac cgw'],
    [1345,'npc53__viggo_hach_acid','zombie-archive','gaw wag wcg wac gac gcw cag cwg gaw cgw'],
    [1346,'archive__vince','zombie-archive','gaw caw wcg gac wag gcw cgw wgc gaw wgc'],
    [1347,'roster51__raven_tts','zombie-archive','wag caw wcg wag gaw cag gcw wgc gac wgc'],
    [1348,'archive__weasel_gb','zombie-archive','wag caw gcw wag gac gcw wac cwg gaw cgw'],
    [1349,'completion44__werewolf_pmc_44','zombie-archive','gac caw wcg wag gaw wcg cag cwg wag wgc'],
    [1350,'npc53__doc_wilson_mgs2','zombie-archive','gac cag wcg wag wac cgw gwc cgw gaw wgc'],
    [1351,'archive__xof_hospital_1984','oc-zombie-atelier','caw gaw wcg gaw wac gcw gac gwc cag wcg'],
    [1352,'completion44__zanzibar_mercenary_44','zombie-archive','wac gac gcw wag gaw wcg wag gwc wag cgw'],
    [1353,'npc53__zero_cipher_tpp','zombie-archive','wag cag wcg wag gaw gcw wac gwc gac wgc'],
    [1354,'core__old_snake','zombie-archive','wac gac wcg wag gac gcw cag wcg cag cgw'],
    [1355,'core__blade_wolf','zombie-archive','gaw wac gcw caw wag gac gwc wgc cag cgw'],
    [1356,'archive__dwalker','zombie-archive','wag gac wcg wag wac cag gaw wgc wag wgc'],
    [1357,'roster51__eva_delta','zombie-archive','wag wac gcw gaw cag wcg wag cwg caw wgc'],
    [1358,'roster50__george_mgr','zombie-archive','gaw wac wcg wag cag wgc cwg gwc caw cgw'],
    [1359,'roster51__grayfox_tts','zombie-archive','cag caw wcg wac cag wag gcw cgw gac cgw'],
    [1360,'roster50__huey_mgsv','zombie-archive','gac caw wcg wag gaw wgc gwc cwg cag cgw'],
    [1361,'roster51__liquid_tts','zombie-archive','wac caw wcg wag gaw wcg gac wgc wag wgc'],
    [1362,'npc53__malak_tpp','zombie-archive','cag caw wcg wag gac cgw gwc gwc cag cgw'],
    [1363,'npc53__mosquito_tpp','zombie-archive','wag caw wcg gaw wag wcg cag gwc wag wgc'],
    [1364,'completion__ocelot_mpo','zombie-archive','gaw caw wcg wag cag gcw cwg wgc gaw wgc'],
    [1365,'archive__pmc_mgo2','zombie-archive','gaw gac wcg wac wag gcw wgc gwc cag cgw'],
    [1366,'roster51__ocelot_tts','zombie-archive','wag gaw wcg wag cag wcg cwg cgw wac gcw'],
    [1367,'archive__snake_nes','zombie-archive','wag caw wcg wac cag wcg wac gwc gaw wgc'],
    [1368,'roster51__boss_delta','zombie-archive','gaw caw wcg wag wac cag gac cgw wag wgc'],
    [1369,'archive__virgil_at9','zombie-archive','gac caw wcg wac wag wgc wcg gwc cag gcw'],
    [1370,'archive__walker_gear','zombie-archive','gaw caw wcg wac cag gac wag cgw gac wcg'],
    [1371,'archive__dd_mgo3','zombie-archive','caw wac wcg cag wag gcw wac cwg gac wgc'],
    [1372,'roster50__kaz_mgsv','zombie','gac cag gcw wag gaw wcg caw gwc gaw cgw'],
    [1373,'completion44__genome_soldier_44','zombie-archive','wag gac wcg wac gaw gcw gaw cwg caw wgc'],
    [1374,'roster51__meryl_tts','zombie-archive','wag caw wcg wag gac gcw wag gwc gaw wgc'],
    [1375,'roster51__volgin_delta','zombie-archive','gac caw wcg wag cag wgc wac wgc gaw gcw'],
    [1376,'archive__dhorse','zombie-archive','wac cag wcg wag gaw caw cwg gwc wag gcw'],
    [1377,'core__snake_acid2','zombie-archive','cag wac gcw wag gac wcg cgw gwc wag wgc'],
    [1378,'completion44__msf_soldier_44','zombie-archive','gaw wac wcg wag cag gcw wag gcw gac cgw'],
    [1379,'archive__naked_delta','zombie-archive','cag gaw wcg wag gac gcw wac wcg cag wcg']
  ]) {
    const actionMap={},versusBeats={};
    score.split(' ').forEach(([start,active,end],i)=>{
      const key=hordeSlots[i];
      actionMap[key]=hordePoses[active];
      versusBeats[key]={startup:hordePoses[start],recovery:hordePoses[end]};
    });
    const track={actionMap,versusBeats};
    fighterScores.set(uid,track);
    outfits.set(uid+':'+id,{index,paired:id==='zombie',track});
  }
  // Insigne shares only the ten-command choreography of each incarnation.
  // Its exact costume keys, source directions and sheets remain independent
  // of the availability of the Horde catalog and its idle drawings.
  for(const [uid,first,choices] of [
    ['core__bigboss_sr',1380,['official--pre-transformation']],
    ['completion__gekko_mgs4',1381,['official--original-archives']],
    ['core__blade_wolf',1382,['official--rebuilt-by-doktor']],
    ['archive__dwalker',1383,['official--fulton-ballista','official--flamethrower']],
    ['roster51__eva_delta',1385,['official--tatyana-disguise']],
    ['roster50__george_mgr',1386,['official--epilogue-cybernetic']],
    ['roster51__grayfox_tts',1387,['official--canon-bras','official--visiere-ouverte']],
    ['roster50__huey_mgsv',1389,['official--without-exoskeleton']],
    ['roster51__liquid_tts',1390,['official--torse-nu-duel']],
    ['npc53__malak_tpp',1391,['official--captive']],
    ['npc53__mosquito_tpp',1392,['official--msf-mutineer']],
    ['completion__ocelot_mpo',1393,['official--epilogue-civilian-coat']],
    ['archive__pmc_mgo2',1394,['official--white-beret']],
    ['roster51__ocelot_tts',1395,['official--sans-manteau']],
    ['archive__snake_nes',1396,['official--infrared-goggles']],
    ['roster51__boss_delta',1397,['official--poncho']],
    ['archive__virgil_at9',1398,['official--deployed-archives','official--deployed']],
    ['archive__walker_gear',1400,['official--pf-slate-rocket','official--pf-tan-rocket']],
    ['archive__dd_mgo3',1402,['official--scout-ghillie','official--patrol-cap']],
    ['roster50__kaz_mgsv',1404,['official--rescued-captive']],
    ['completion44__genome_soldier_44',1405,[
      'official--combinaison-masque-gaz','official--light-radio','official--tenue-hiver'
    ]],
    ['roster51__meryl_tts',1408,[
      'official--deguisement-genome','official--sneaking-suit','official--veste-fin'
    ]],
    ['roster51__volgin_delta',1411,[
      'official--shirtless-battle','official--red-combat-suit-archives','official--red-combat-suit'
    ]],
    ['archive__dhorse',1414,[
      'official--battle-dress','official--furicorn','official--parade-tack',
      'official--western-tack'
    ]],
    ['core__snake_acid2',1418,[
      'official--epilogue-bandages','official--epilogue-bandages-archives','official--link-battle-color-b',
      'official--link-battle-white'
    ]],
    ['core__snake_pw',1422,[
      'pw-jungle-fatigues-auscam','pw-jungle-fatigues-black','official--jungle-fatigues-choco-chip',
      'pw-jungle-fatigues-comrade','pw-jungle-fatigues-dpm','official--jungle-fatigues-gear-rex',
      'pw-jungle-fatigues-green','pw-jungle-fatigues-g-and-j','pw-jungle-fatigues-khaki',
      'official--jungle-fatigues-leaf','pw-jungle-fatigues-navy-blue','official--jungle-fatigues-neo-moss',
      'official--jungle-fatigues-rathalos','pw-jungle-fatigues-red','official--jungle-fatigues-snake-camo',
      'official--jungle-fatigues-splitter','official--jungle-fatigues-squares','official--jungle-fatigues-stench',
      'official--jungle-fatigues-tiger-stripe','official--jungle-fatigues-tigrex','pw-jungle-fatigues-tree-bark',
      'pw-jungle-fatigues-water','pw-jungle-fatigues-white','pw-jungle-fatigues-yellow',
      'official--miller-uniform','pw-naked','pw-sneaking-suit',
      'pw-swim-trunks','official--plain-tshirt','pw-tuxedo',
      'official--ut-n425l','official--ut-big-boss-tshirt'
    ]],
    ['core__old_snake',1454,[
      'mgs4-altair','mgs4-civilian-disguise','official--formal-suit',
      'official--microwave-damaged-octocamo','official--facecamo-big-boss','official--facecamo-crying-beauty',
      'official--facecamo-drebin','official--facecamo-blank','official--facecamo-young-snake',
      'official--facecamo-young-snake-bandana','official--facecamo-laughing-beauty','official--facecamo-otacon',
      'official--facecamo-raging-beauty','official--facecamo-raiden-a','official--facecamo-raiden-b',
      'official--facecamo-campbell','official--facecamo-screaming-beauty','official--facecamo-mgs1',
      'mgs4-middle-east-militia','official--octocamo-digital-red','official--octocamo-digital-red-archives',
      'official--octocamo-laughing','official--octocamo-laughing-archives','official--octocamo-snake',
      'official--octocamo-snake-archives','official--octocamo-three-color-desert','official--octocamo-beauty',
      'official--octocamo-crying','official--octocamo-digital-blue','official--octocamo-fly',
      'official--octocamo-gear','official--octocamo-haven','official--octocamo-metal',
      'official--octocamo-olive-drab','official--octocamo-raging','official--octocamo-screaming',
      'official--octocamo-tiger-stripe','official--octocamo-urban-marpat','official--octocamo-woodland',
      'mgs4-south-american-rebel','official--nomad-briefing'
    ]],
    ['completion44__msf_soldier_44',1495,[
      'official--battle-dress','official--battle-dress-helmet','official--commando-versus',
      'official--escort-versus','official--guard-versus','official--guard-versus-archives',
      'official--mechanic-versus','official--miller-uniform','official--naked-leaf',
      'official--patrolman-versus','official--pow-versus','official--russian-commando',
      'official--russian-soldier','official--sneaking-suit','official--swim-trunks',
      'official--plain-tshirt','official--tuxedo','official--scout-versus',
      'official--scout-versus-archives'
    ]],
    ['archive__naked_delta',1514,[
      'official--animals','official--anubis','official--auscam',
      'official--banana','official--barracuda','official--battle-dress-pw',
      'official--black','official--chameleon','official--choco-chip',
      'official--cold-war','official--one-eyed-crocodile-cap','official--one-eyed-crocodile-cap-archives',
      'official--crocodile-cap','official--crocodile-suit','official--desert-tiger',
      'official--dododo','official--dpm','official--festival',
      'official--fire','official--flecktarn','official--flower',
      'official--fly','official--former-east-germany','official--former-west-germany',
      'official--ga-ko','official--ga-ko-mask','official--gold',
      'official--grenade','official--hornet-stripe','official--kerotan-mask',
      'official--klmk','official--leaf','official--moss',
      'official--mummy','official--naked-ammunition-belt','official--naked-woodland',
      'official--naked','official--night-desert','official--virtuous-mission-medical',
      'official--prisoner-bandaged','official--prisoner-bandaged-archives','official--rainbow',
      'official--raindrop','official--rock','official--santa-claus',
      'official--scientist-disguise','official--white-tuxedo','official--tuxedo',
      'official--snake','official--sneaking-suit','official--sneaking-suit-pw',
      'official--snow','official--soviet-woodland','official--spider',
      'official--spirit','official--splitter','official--squares',
      'official--st-valentine','official--sunglasses','official--swamp',
      'official--tiger-stripe','official--tree-bark','official--maintenance-uniform',
      'official--officer-disguise','official--urban-tiger','official--water',
      'official--watersnake','official--halo-equipment'
    ]]
  ]) choices.forEach((id,offset)=>{
    const index=first+offset;
    const paired=id.startsWith('pw-')||id.startsWith('mgs4-');
    outfits.set(uid+':'+id,{index,paired,track:fighterScores.get(uid)});
  });
  // Armature uses its own sheet order. Match the ten commands by fighter,
  // keeping both native rests on the four locally registered chassis.
  [
    ['core__old_snake'],
    ['archive__naked_delta'],
    ['core__snake_pw','metalgear'],
    ['completion44__msf_soldier_44'],
    ['archive__dhorse'],
    ['core__snake_acid2'],
    ['completion44__genome_soldier_44'],
    ['roster51__meryl_tts'],
    ['roster51__volgin_delta'],
    ['archive__dwalker'],
    ['roster51__grayfox_tts'],
    ['archive__virgil_at9'],
    ['archive__walker_gear'],
    ['archive__dd_mgo3'],
    ['core__bigboss_sr'],
    ['completion__gekko_mgs4'],
    ['core__blade_wolf'],
    ['roster51__eva_delta'],
    ['roster50__george_mgr'],
    ['roster50__huey_mgsv'],
    ['roster51__liquid_tts'],
    ['npc53__malak_tpp'],
    ['npc53__mosquito_tpp'],
    ['completion__ocelot_mpo'],
    ['archive__pmc_mgo2'],
    ['roster51__ocelot_tts'],
    ['archive__snake_nes'],
    ['roster51__boss_delta'],
    ['roster50__kaz_mgsv','metalgear'],
    ['npc53__adam_mgs3'],
    ['npc53__adam_prototype_mgs4'],
    ['roster51__granin_delta'],
    ['roster50__alice_acid'],
    ['archive__arcade_operator'],
    ['pass19__assassin_box_pw'],
    ['completion__augustine_eguabon'],
    ['npc53__bb_acid2'],
    ['core__snake_gz'],
    ['core__bigboss_mg1'],
    ['core__bigboss_mg2'],
    ['completion__big_boss_epilogue'],
    ['completion44__black_chamber_soldier_44'],
    ['roster50__boris_mgr'],
    ['pass19__bomb_box_pw'],
    ['pass19__smoke_box_pw'],
    ['pass19__stun_box_pw'],
    ['pass19__box_tank_pw'],
    ['pass19__box_tank_smoke_pw'],
    ['pass19__box_tank_stun_pw'],
    ['roster50__mcbride_gb'],
    ['npc53__carlos_esmeralda_mgs1'],
    ['archive__carter_survive'],
    ['archive__chaigidiel'],
    ['npc53__schmeiser_acid'],
    ['npc53__chico_gz'],
    ['roster50__codetalker_mgsv'],
    ['roster50__colonel_ai_mgs2'],
    ['npc53__daniel_quinn_mgs2'],
    ['archive__skowronski_mpo'],
    ['npc53__consuela_acid2'],
    ['roster50__courtney_mgr'],
    ['completion__dalton_acid2'],
    ['npc53__dave_copeland_acid2'],
    ['npc53__dead_cell_mystic_mgs2'],
    ['archive__decoy'],
    ['roster51__decoy_tts'],
    ['npc53__delgado_acid2'],
    ['roster50__diane_mg1'],
    ['roster51__dolzaev_mgr'],
    ['roster50__anderson_mgs1'],
    ['npc53__dr_clark_mgs1'],
    ['roster50__marv_mg2'],
    ['roster50__madnar_mg1'],
    ['roster50__ellen_mg1'],
    ['npc53__escobar_acid2'],
    ['completion__eva_mpo'],
    ['core__fatman'],
    ['completion__flemming_acid'],
    ['roster50__four_horsemen_mg2'],
    ['archive__fox_plus'],
    ['completion44__fox_trooper_mpo_44'],
    ['archive__genome_mgo1'],
    ['roster50__kasler_mg2'],
    ['npc53__glaz_gz'],
    ['archive__gray_fox_mg1'],
    ['roster51__guy_savage_delta'],
    ['npc53__hans_davis_acid'],
    ['archive__harab'],
    ['roster50__huey_pw'],
    ['roster51__raikov_delta'],
    ['roster50__harks_gb'],
    ['npc53__jeff_jones_acid'],
    ['roster50__jennifer_mg1'],
    ['archive__jennifer_sr'],
    ['roster50__houseman_mgs1'],
    ['roster50__jacobsen_mg2'],
    ['core__john_sr'],
    ['roster50__johnny_sr_mgs3'],
    ['roster51__johnny_delta'],
    ['roster51__johnny_tts'],
    ['core__jonathan_mpo'],
    ['core__jonathan_mgs4'],
    ['npc53__kaz_gz'],
    ['roster50__baker_mgs1'],
    ['roster50__kevin_mgr'],
    ['npc53__lena_arrow_acid'],
    ['completion__little_gray_mgs4'],
    ['pass19__love_box_pw'],
    ['npc53__lucinda_acid2'],
    ['npc53__zero_2014_mgs4'],
    ['roster51__zero_delta'],
    ['npc53__zero_mpo'],
    ['roster51__miller_mgs1'],
    ['npc53__max_wark_mgs2'],
    ['roster50__meiling_gb'],
    ['roster50__takiyama_acid2'],
    ['npc53__minette_acid'],
    ['npc53__morpho_gz'],
    ['npc53__msf_medic_gz'],
    ['core__nick_sr'],
    ['core__night_fright'],
    ['roster51__sokolov_delta'],
    ['npc53__sokolov_mpo'],
    ['completion44__ocelot_unit_soldier_44'],
    ['roster51__ocelot_delta'],
    ['npc53__old_boy_mgs2'],
    ['npc53__old_snake_mpo_plus'],
    ['archive__old_snake_touch'],
    ['npc53__vr_otacon_mobile'],
    ['roster50__otacon_mobile'],
    ['roster51__otacon_tts'],
    ['npc53__palitz_gz'],
    ['roster51__paramedic_delta'],
    ['npc53__paramedic_mpo'],
    ['completion44__parasite_camo_44'],
    ['roster50__stillman_mgs2'],
    ['completion44__praying_mantis_pmc_44'],
    ['roster50__nmani_mgr'],
    ['roster51__ghost_mpo'],
    ['npc53__raiden_mpo_plus'],
    ['completion__raikov_mpo'],
    ['completion44__raven_sword_pmc_44'],
    ['archive__reeve'],
    ['pass19__rescue_box_pw'],
    ['npc53__roddy_louiz_acid2'],
    ['npc53__rodzinski_acid2'],
    ['roster50__mccoy_acid'],
    ['completion__ronald_lensen'],
    ['roster50__campbell_gb'],
    ['roster50__schneider_mg1'],
    ['archive__sergei_gurlukovich'],
    ['npc53__shabani_tpp'],
    ['roster51__sigint_delta'],
    ['npc53__sigint_mpo'],
    ['npc53__skull_face_gz'],
    ['core__skull_mist','metalgear'],
    ['core__skull_sniper','metalgear'],
    ['roster51__wolf_tts'],
    ['archive__social_agent'],
    ['archive__snake_mobile'],
    ['core__snake_sr'],
    ['archive__snake_vr'],
    ['completion__sophie_ndram'],
    ['roster50__steve_mg1'],
    ['npc53__teliko_mpo'],
    ['completion44__tengu_soldier_44'],
    ['npc53__boss_horse_mgs3'],
    ['roster50__commander_mobile'],
    ['roster51__end_delta','oc-metalgear-atelier'],
    ['npc53__end_parrot_mgs3'],
    ['roster51__fear_delta'],
    ['roster51__fury_delta'],
    ['roster51__general_gb'],
    ['roster51__pain_delta'],
    ['roster51__sorrow_mgs3'],
    ['roster51__sorrow_delta'],
    ['npc53__viscount_tpp'],
    ['archive__koppelthorn'],
    ['archive__venus_acid2_mobile'],
    ['npc53__venus_mpo'],
    ['npc53__victoria_reed_mobile'],
    ['npc53__viggo_hach_acid'],
    ['archive__vince'],
    ['roster51__raven_tts'],
    ['archive__weasel_gb'],
    ['completion44__werewolf_pmc_44'],
    ['npc53__doc_wilson_mgs2'],
    ['archive__xof_hospital_1984','oc-metalgear-atelier'],
    ['completion44__zanzibar_mercenary_44'],
    ['npc53__zero_cipher_tpp']
  ].forEach(([uid,id='oc-metalgear-archive'],offset)=>{
    outfits.set(uid+':'+id,{index:1582+offset,paired:id==='metalgear',track:fighterScores.get(uid)});
  });
  // Soirée shares command timing by fighter. Virgil, Kaz and Reeve each
  // have two independent outfits. Both Skulls retain two native rests.
  [
    ['archive__naked_delta'],
    ['completion44__msf_soldier_44'],
    ['archive__dhorse'],
    ['core__snake_acid2'],
    ['archive__dwalker'],
    ['roster51__grayfox_tts'],
    ['archive__virgil_at9','oc-tuxedo-collection'],
    ['archive__virgil_at9'],
    ['archive__walker_gear'],
    ['completion44__genome_soldier_44'],
    ['roster51__meryl_tts'],
    ['roster51__volgin_delta'],
    ['core__bigboss_sr'],
    ['completion__gekko_mgs4'],
    ['archive__dd_mgo3'],
    ['core__blade_wolf'],
    ['roster51__eva_delta'],
    ['roster50__george_mgr'],
    ['roster50__huey_mgsv'],
    ['roster51__liquid_tts'],
    ['npc53__malak_tpp'],
    ['npc53__mosquito_tpp'],
    ['completion__ocelot_mpo'],
    ['archive__pmc_mgo2'],
    ['roster51__ocelot_tts'],
    ['archive__snake_nes'],
    ['roster51__boss_delta'],
    ['roster50__kaz_mgsv','oc-tuxedo-collection'],
    ['roster50__kaz_mgsv'],
    ['npc53__adam_mgs3'],
    ['npc53__adam_prototype_mgs4'],
    ['roster51__granin_delta'],
    ['roster50__alice_acid'],
    ['archive__arcade_operator'],
    ['pass19__assassin_box_pw'],
    ['completion__augustine_eguabon'],
    ['npc53__bb_acid2'],
    ['core__snake_gz'],
    ['core__bigboss_mg1'],
    ['core__bigboss_mg2'],
    ['completion__big_boss_epilogue'],
    ['completion44__black_chamber_soldier_44'],
    ['roster50__boris_mgr'],
    ['pass19__bomb_box_pw'],
    ['pass19__smoke_box_pw'],
    ['pass19__stun_box_pw'],
    ['pass19__box_tank_pw'],
    ['pass19__box_tank_smoke_pw'],
    ['pass19__box_tank_stun_pw'],
    ['roster50__mcbride_gb'],
    ['npc53__carlos_esmeralda_mgs1'],
    ['archive__carter_survive'],
    ['archive__chaigidiel'],
    ['npc53__schmeiser_acid'],
    ['npc53__chico_gz'],
    ['roster50__codetalker_mgsv'],
    ['roster50__colonel_ai_mgs2'],
    ['npc53__daniel_quinn_mgs2'],
    ['archive__skowronski_mpo'],
    ['npc53__consuela_acid2'],
    ['roster50__courtney_mgr'],
    ['completion__dalton_acid2'],
    ['npc53__dave_copeland_acid2'],
    ['npc53__dead_cell_mystic_mgs2'],
    ['archive__decoy'],
    ['roster51__decoy_tts'],
    ['npc53__delgado_acid2'],
    ['roster50__diane_mg1'],
    ['roster51__dolzaev_mgr'],
    ['roster50__anderson_mgs1'],
    ['npc53__dr_clark_mgs1'],
    ['roster50__marv_mg2'],
    ['roster50__madnar_mg1'],
    ['roster50__ellen_mg1'],
    ['npc53__escobar_acid2'],
    ['completion__eva_mpo'],
    ['core__fatman'],
    ['completion__flemming_acid'],
    ['roster50__four_horsemen_mg2'],
    ['archive__fox_plus'],
    ['completion44__fox_trooper_mpo_44'],
    ['archive__genome_mgo1'],
    ['roster50__kasler_mg2'],
    ['npc53__glaz_gz'],
    ['archive__gray_fox_mg1'],
    ['roster51__guy_savage_delta'],
    ['npc53__hans_davis_acid'],
    ['archive__harab'],
    ['roster50__huey_pw'],
    ['roster51__raikov_delta'],
    ['roster50__harks_gb'],
    ['npc53__jeff_jones_acid'],
    ['roster50__jennifer_mg1'],
    ['archive__jennifer_sr'],
    ['roster50__houseman_mgs1'],
    ['roster50__jacobsen_mg2'],
    ['core__john_sr'],
    ['roster50__johnny_sr_mgs3'],
    ['roster51__johnny_delta'],
    ['roster51__johnny_tts'],
    ['core__jonathan_mpo'],
    ['core__jonathan_mgs4'],
    ['npc53__kaz_gz'],
    ['roster50__baker_mgs1'],
    ['roster50__kevin_mgr'],
    ['npc53__lena_arrow_acid'],
    ['completion__little_gray_mgs4'],
    ['pass19__love_box_pw'],
    ['npc53__lucinda_acid2'],
    ['npc53__zero_2014_mgs4'],
    ['roster51__zero_delta'],
    ['npc53__zero_mpo'],
    ['roster51__miller_mgs1'],
    ['npc53__max_wark_mgs2'],
    ['roster50__meiling_gb'],
    ['roster50__takiyama_acid2'],
    ['npc53__minette_acid'],
    ['npc53__morpho_gz'],
    ['npc53__msf_medic_gz'],
    ['core__nick_sr'],
    ['core__night_fright'],
    ['roster51__sokolov_delta'],
    ['npc53__sokolov_mpo'],
    ['completion44__ocelot_unit_soldier_44'],
    ['roster51__ocelot_delta'],
    ['npc53__old_boy_mgs2'],
    ['npc53__old_snake_mpo_plus'],
    ['archive__old_snake_touch'],
    ['npc53__vr_otacon_mobile'],
    ['roster50__otacon_mobile'],
    ['roster51__otacon_tts'],
    ['npc53__palitz_gz'],
    ['roster51__paramedic_delta'],
    ['npc53__paramedic_mpo'],
    ['completion44__parasite_camo_44'],
    ['roster50__stillman_mgs2'],
    ['completion44__praying_mantis_pmc_44'],
    ['roster50__nmani_mgr'],
    ['roster51__ghost_mpo'],
    ['npc53__raiden_mpo_plus'],
    ['completion__raikov_mpo'],
    ['completion44__raven_sword_pmc_44'],
    ['archive__reeve','oc-tuxedo-collection'],
    ['archive__reeve'],
    ['pass19__rescue_box_pw'],
    ['npc53__roddy_louiz_acid2'],
    ['npc53__rodzinski_acid2'],
    ['roster50__mccoy_acid'],
    ['completion__ronald_lensen'],
    ['roster50__campbell_gb'],
    ['roster50__schneider_mg1'],
    ['archive__sergei_gurlukovich'],
    ['npc53__shabani_tpp'],
    ['roster51__sigint_delta'],
    ['npc53__sigint_mpo'],
    ['npc53__skull_face_gz'],
    ['core__skull_mist','tuxedo'],
    ['core__skull_sniper','tuxedo'],
    ['roster51__wolf_tts'],
    ['archive__social_agent'],
    ['archive__snake_mobile'],
    ['core__snake_sr'],
    ['archive__snake_vr'],
    ['completion__sophie_ndram'],
    ['roster50__steve_mg1'],
    ['npc53__teliko_mpo'],
    ['completion44__tengu_soldier_44'],
    ['npc53__boss_horse_mgs3'],
    ['roster50__commander_mobile'],
    ['roster51__end_delta'],
    ['npc53__end_parrot_mgs3'],
    ['roster51__fear_delta'],
    ['roster51__fury_delta'],
    ['roster51__general_gb'],
    ['roster51__pain_delta'],
    ['roster51__sorrow_mgs3'],
    ['roster51__sorrow_delta'],
    ['npc53__viscount_tpp'],
    ['archive__koppelthorn'],
    ['archive__venus_acid2_mobile'],
    ['npc53__venus_mpo'],
    ['npc53__victoria_reed_mobile'],
    ['npc53__viggo_hach_acid'],
    ['archive__vince'],
    ['roster51__raven_tts'],
    ['archive__weasel_gb'],
    ['completion44__werewolf_pmc_44'],
    ['npc53__doc_wilson_mgs2'],
    ['archive__xof_hospital_1984','oc-tuxedo-atelier'],
    ['completion44__zanzibar_mercenary_44'],
    ['npc53__zero_cipher_tpp']
  ].forEach(([uid,id='oc-tuxedo-archive'],offset)=>{
    outfits.set(uid+':'+id,{index:1772+offset,paired:id==='tuxedo',track:fighterScores.get(uid)});
  });
  // Furry follows the same choreography for each fighter and keeps
  // the independent left and right resting poses of Kaz and both Skulls.
  [
    ['archive__naked_delta'],
    ['core__snake_pw'],
    ['completion44__msf_soldier_44'],
    ['archive__virgil_at9'],
    ['archive__dwalker'],
    ['roster51__grayfox_tts'],
    ['archive__walker_gear'],
    ['archive__dhorse'],
    ['core__snake_acid2'],
    ['completion44__genome_soldier_44'],
    ['roster51__meryl_tts'],
    ['roster51__volgin_delta'],
    ['core__bigboss_sr'],
    ['completion__gekko_mgs4'],
    ['archive__reeve'],
    ['archive__dd_mgo3'],
    ['roster50__kaz_mgsv','furry'],
    ['core__blade_wolf'],
    ['roster51__eva_delta'],
    ['roster50__george_mgr'],
    ['roster50__huey_mgsv'],
    ['roster51__liquid_tts'],
    ['npc53__malak_tpp'],
    ['npc53__mosquito_tpp'],
    ['completion__ocelot_mpo'],
    ['archive__pmc_mgo2'],
    ['roster51__ocelot_tts'],
    ['archive__snake_nes'],
    ['roster51__boss_delta'],
    ['npc53__adam_mgs3'],
    ['npc53__adam_prototype_mgs4'],
    ['roster51__granin_delta'],
    ['roster50__alice_acid'],
    ['archive__arcade_operator'],
    ['pass19__assassin_box_pw'],
    ['completion__augustine_eguabon'],
    ['npc53__bb_acid2'],
    ['core__snake_gz'],
    ['core__bigboss_mg1'],
    ['core__bigboss_mg2'],
    ['completion__big_boss_epilogue'],
    ['completion44__black_chamber_soldier_44'],
    ['roster50__boris_mgr'],
    ['pass19__bomb_box_pw'],
    ['pass19__smoke_box_pw'],
    ['pass19__stun_box_pw'],
    ['pass19__box_tank_pw'],
    ['pass19__box_tank_smoke_pw'],
    ['pass19__box_tank_stun_pw'],
    ['roster50__mcbride_gb'],
    ['npc53__carlos_esmeralda_mgs1'],
    ['archive__carter_survive'],
    ['archive__chaigidiel'],
    ['npc53__schmeiser_acid'],
    ['npc53__chico_gz'],
    ['roster50__codetalker_mgsv'],
    ['roster50__colonel_ai_mgs2'],
    ['npc53__daniel_quinn_mgs2'],
    ['archive__skowronski_mpo'],
    ['npc53__consuela_acid2'],
    ['roster50__courtney_mgr'],
    ['completion__dalton_acid2'],
    ['npc53__dave_copeland_acid2'],
    ['npc53__dead_cell_mystic_mgs2'],
    ['archive__decoy'],
    ['roster51__decoy_tts'],
    ['npc53__delgado_acid2'],
    ['roster50__diane_mg1'],
    ['roster51__dolzaev_mgr'],
    ['roster50__anderson_mgs1'],
    ['npc53__dr_clark_mgs1'],
    ['roster50__marv_mg2'],
    ['roster50__madnar_mg1'],
    ['roster50__ellen_mg1'],
    ['npc53__escobar_acid2'],
    ['completion__eva_mpo'],
    ['core__fatman'],
    ['completion__flemming_acid'],
    ['roster50__four_horsemen_mg2'],
    ['archive__fox_plus'],
    ['completion44__fox_trooper_mpo_44'],
    ['archive__genome_mgo1'],
    ['roster50__kasler_mg2'],
    ['npc53__glaz_gz'],
    ['archive__gray_fox_mg1'],
    ['roster51__guy_savage_delta'],
    ['npc53__hans_davis_acid'],
    ['archive__harab'],
    ['roster50__huey_pw'],
    ['roster51__raikov_delta'],
    ['roster50__harks_gb'],
    ['npc53__jeff_jones_acid'],
    ['roster50__jennifer_mg1'],
    ['archive__jennifer_sr'],
    ['roster50__houseman_mgs1'],
    ['roster50__jacobsen_mg2'],
    ['core__john_sr'],
    ['roster50__johnny_sr_mgs3'],
    ['roster51__johnny_delta'],
    ['roster51__johnny_tts'],
    ['core__jonathan_mpo'],
    ['core__jonathan_mgs4'],
    ['npc53__kaz_gz'],
    ['roster50__baker_mgs1'],
    ['roster50__kevin_mgr'],
    ['npc53__lena_arrow_acid'],
    ['completion__little_gray_mgs4'],
    ['pass19__love_box_pw'],
    ['npc53__lucinda_acid2'],
    ['npc53__zero_2014_mgs4'],
    ['roster51__zero_delta'],
    ['npc53__zero_mpo'],
    ['roster51__miller_mgs1'],
    ['npc53__max_wark_mgs2'],
    ['roster50__meiling_gb'],
    ['roster50__takiyama_acid2'],
    ['npc53__minette_acid'],
    ['npc53__morpho_gz'],
    ['npc53__msf_medic_gz'],
    ['core__nick_sr'],
    ['core__night_fright'],
    ['roster51__sokolov_delta'],
    ['npc53__sokolov_mpo'],
    ['completion44__ocelot_unit_soldier_44'],
    ['roster51__ocelot_delta'],
    ['npc53__old_boy_mgs2'],
    ['npc53__old_snake_mpo_plus'],
    ['archive__old_snake_touch'],
    ['npc53__vr_otacon_mobile'],
    ['roster50__otacon_mobile'],
    ['roster51__otacon_tts'],
    ['npc53__palitz_gz'],
    ['roster51__paramedic_delta'],
    ['npc53__paramedic_mpo'],
    ['completion44__parasite_camo_44'],
    ['roster50__stillman_mgs2'],
    ['completion44__praying_mantis_pmc_44'],
    ['roster50__nmani_mgr'],
    ['roster51__ghost_mpo'],
    ['npc53__raiden_mpo_plus'],
    ['completion__raikov_mpo'],
    ['completion44__raven_sword_pmc_44'],
    ['pass19__rescue_box_pw'],
    ['npc53__roddy_louiz_acid2'],
    ['npc53__rodzinski_acid2'],
    ['roster50__mccoy_acid'],
    ['completion__ronald_lensen'],
    ['roster50__campbell_gb'],
    ['roster50__schneider_mg1'],
    ['archive__sergei_gurlukovich'],
    ['npc53__shabani_tpp'],
    ['roster51__sigint_delta'],
    ['npc53__sigint_mpo'],
    ['npc53__skull_face_gz'],
    ['core__skull_mist','furry'],
    ['core__skull_sniper','furry'],
    ['roster51__wolf_tts'],
    ['archive__social_agent'],
    ['archive__snake_mobile'],
    ['core__snake_sr'],
    ['archive__snake_vr'],
    ['completion__sophie_ndram'],
    ['roster50__steve_mg1'],
    ['npc53__teliko_mpo'],
    ['completion44__tengu_soldier_44'],
    ['npc53__boss_horse_mgs3'],
    ['roster50__commander_mobile'],
    ['roster51__end_delta'],
    ['npc53__end_parrot_mgs3'],
    ['roster51__fear_delta'],
    ['roster51__fury_delta'],
    ['roster51__general_gb'],
    ['roster51__pain_delta'],
    ['roster51__sorrow_mgs3'],
    ['roster51__sorrow_delta'],
    ['npc53__viscount_tpp'],
    ['archive__koppelthorn'],
    ['archive__venus_acid2_mobile'],
    ['npc53__venus_mpo'],
    ['npc53__victoria_reed_mobile'],
    ['npc53__viggo_hach_acid'],
    ['archive__vince'],
    ['roster51__raven_tts'],
    ['archive__weasel_gb'],
    ['completion44__werewolf_pmc_44'],
    ['npc53__doc_wilson_mgs2'],
    ['archive__xof_hospital_1984','oc-furry-atelier'],
    ['completion44__zanzibar_mercenary_44'],
    ['npc53__zero_cipher_tpp']
  ].forEach(([uid,id='oc-furry-archive'],offset)=>{
    outfits.set(uid+':'+id,{index:1963+offset,paired:id==='furry',track:fighterScores.get(uid)});
  });
  // Retro follows the same choreography for each fighter and keeps
  // the independent left and right resting poses of the Mist Skull.
  [
    ['archive__virgil_at9'],
    ['completion44__msf_soldier_44'],
    ['archive__dwalker'],
    ['roster51__grayfox_tts'],
    ['archive__walker_gear'],
    ['core__bigboss_sr'],
    ['completion__gekko_mgs4'],
    ['archive__reeve'],
    ['archive__dhorse'],
    ['core__snake_acid2'],
    ['completion44__genome_soldier_44'],
    ['roster51__meryl_tts'],
    ['roster51__volgin_delta'],
    ['archive__dd_mgo3'],
    ['roster50__kaz_mgsv'],
    ['core__blade_wolf'],
    ['roster51__eva_delta'],
    ['roster50__george_mgr'],
    ['roster50__huey_mgsv'],
    ['roster51__liquid_tts'],
    ['npc53__malak_tpp'],
    ['npc53__mosquito_tpp'],
    ['completion__ocelot_mpo'],
    ['archive__pmc_mgo2'],
    ['roster51__ocelot_tts'],
    ['archive__snake_nes'],
    ['roster51__boss_delta'],
    ['npc53__adam_mgs3'],
    ['npc53__adam_prototype_mgs4'],
    ['roster51__granin_delta'],
    ['roster50__alice_acid'],
    ['archive__arcade_operator'],
    ['pass19__assassin_box_pw'],
    ['completion__augustine_eguabon'],
    ['npc53__bb_acid2'],
    ['core__snake_gz'],
    ['core__bigboss_mg1'],
    ['core__bigboss_mg2'],
    ['completion__big_boss_epilogue'],
    ['completion44__black_chamber_soldier_44'],
    ['roster50__boris_mgr'],
    ['pass19__bomb_box_pw'],
    ['pass19__smoke_box_pw'],
    ['pass19__stun_box_pw'],
    ['pass19__box_tank_pw'],
    ['pass19__box_tank_smoke_pw'],
    ['pass19__box_tank_stun_pw'],
    ['roster50__mcbride_gb'],
    ['npc53__carlos_esmeralda_mgs1'],
    ['archive__carter_survive'],
    ['archive__chaigidiel'],
    ['npc53__schmeiser_acid'],
    ['npc53__chico_gz'],
    ['roster50__codetalker_mgsv'],
    ['roster50__colonel_ai_mgs2'],
    ['npc53__daniel_quinn_mgs2'],
    ['archive__skowronski_mpo'],
    ['npc53__consuela_acid2'],
    ['roster50__courtney_mgr'],
    ['completion__dalton_acid2'],
    ['npc53__dave_copeland_acid2'],
    ['npc53__dead_cell_mystic_mgs2'],
    ['archive__decoy'],
    ['roster51__decoy_tts'],
    ['npc53__delgado_acid2'],
    ['roster50__diane_mg1'],
    ['roster51__dolzaev_mgr'],
    ['roster50__anderson_mgs1'],
    ['npc53__dr_clark_mgs1'],
    ['roster50__marv_mg2'],
    ['roster50__madnar_mg1'],
    ['roster50__ellen_mg1'],
    ['npc53__escobar_acid2'],
    ['completion__eva_mpo'],
    ['core__fatman'],
    ['completion__flemming_acid'],
    ['roster50__four_horsemen_mg2'],
    ['archive__fox_plus'],
    ['completion44__fox_trooper_mpo_44'],
    ['archive__genome_mgo1'],
    ['roster50__kasler_mg2'],
    ['npc53__glaz_gz'],
    ['archive__gray_fox_mg1'],
    ['roster51__guy_savage_delta'],
    ['npc53__hans_davis_acid'],
    ['archive__harab'],
    ['roster50__huey_pw'],
    ['roster51__raikov_delta'],
    ['roster50__harks_gb'],
    ['npc53__jeff_jones_acid'],
    ['roster50__jennifer_mg1'],
    ['archive__jennifer_sr'],
    ['roster50__houseman_mgs1'],
    ['roster50__jacobsen_mg2'],
    ['core__john_sr'],
    ['roster50__johnny_sr_mgs3'],
    ['roster51__johnny_delta'],
    ['roster51__johnny_tts'],
    ['core__jonathan_mpo'],
    ['core__jonathan_mgs4'],
    ['npc53__kaz_gz'],
    ['roster50__baker_mgs1'],
    ['roster50__kevin_mgr'],
    ['npc53__lena_arrow_acid'],
    ['completion__little_gray_mgs4'],
    ['pass19__love_box_pw'],
    ['npc53__lucinda_acid2'],
    ['npc53__zero_2014_mgs4'],
    ['roster51__zero_delta'],
    ['npc53__zero_mpo'],
    ['roster51__miller_mgs1'],
    ['npc53__max_wark_mgs2'],
    ['roster50__meiling_gb'],
    ['roster50__takiyama_acid2'],
    ['npc53__minette_acid'],
    ['npc53__morpho_gz'],
    ['npc53__msf_medic_gz'],
    ['core__nick_sr'],
    ['core__night_fright'],
    ['roster51__sokolov_delta'],
    ['npc53__sokolov_mpo'],
    ['completion44__ocelot_unit_soldier_44'],
    ['roster51__ocelot_delta'],
    ['npc53__old_boy_mgs2'],
    ['npc53__old_snake_mpo_plus'],
    ['archive__old_snake_touch'],
    ['npc53__vr_otacon_mobile'],
    ['roster50__otacon_mobile'],
    ['roster51__otacon_tts'],
    ['npc53__palitz_gz'],
    ['roster51__paramedic_delta'],
    ['npc53__paramedic_mpo'],
    ['completion44__parasite_camo_44'],
    ['roster50__stillman_mgs2'],
    ['completion44__praying_mantis_pmc_44'],
    ['roster50__nmani_mgr'],
    ['roster51__ghost_mpo'],
    ['npc53__raiden_mpo_plus'],
    ['completion__raikov_mpo'],
    ['completion44__raven_sword_pmc_44'],
    ['pass19__rescue_box_pw'],
    ['npc53__roddy_louiz_acid2'],
    ['npc53__rodzinski_acid2'],
    ['roster50__mccoy_acid'],
    ['completion__ronald_lensen'],
    ['roster50__campbell_gb'],
    ['roster50__schneider_mg1'],
    ['archive__sergei_gurlukovich'],
    ['npc53__shabani_tpp'],
    ['roster51__sigint_delta'],
    ['npc53__sigint_mpo'],
    ['npc53__skull_face_gz'],
    ['core__skull_mist','retro'],
    ['core__skull_sniper'],
    ['roster51__wolf_tts'],
    ['archive__social_agent'],
    ['archive__snake_mobile'],
    ['core__snake_sr'],
    ['archive__snake_vr'],
    ['completion__sophie_ndram'],
    ['roster50__steve_mg1'],
    ['npc53__teliko_mpo'],
    ['completion44__tengu_soldier_44'],
    ['npc53__boss_horse_mgs3'],
    ['roster50__commander_mobile'],
    ['roster51__end_delta'],
    ['npc53__end_parrot_mgs3'],
    ['roster51__fear_delta'],
    ['roster51__fury_delta'],
    ['roster51__general_gb'],
    ['roster51__pain_delta'],
    ['roster51__sorrow_mgs3'],
    ['roster51__sorrow_delta'],
    ['npc53__viscount_tpp'],
    ['archive__koppelthorn'],
    ['archive__venus_acid2_mobile'],
    ['npc53__venus_mpo'],
    ['npc53__victoria_reed_mobile'],
    ['npc53__viggo_hach_acid'],
    ['archive__vince'],
    ['roster51__raven_tts'],
    ['archive__weasel_gb'],
    ['completion44__werewolf_pmc_44'],
    ['npc53__doc_wilson_mgs2'],
    ['archive__xof_hospital_1984','oc-retro-atelier'],
    ['completion44__zanzibar_mercenary_44'],
    ['npc53__zero_cipher_tpp']
  ].forEach(([uid,id='oc-retro-archive'],offset)=>{
    outfits.set(uid+':'+id,{index:2152+offset,paired:id==='retro',track:fighterScores.get(uid)});
  });
  // Dité includes both of Blade Wolf's suits. Keep its archive and collection
  // entries separate, just like the remaining outfits and cybernetic chassis.
  [
    ['archive__naked_delta'],
    ['core__snake_pw','survive'],
    ['completion44__msf_soldier_44'],
    ['archive__dwalker'],
    ['roster51__grayfox_tts'],
    ['archive__walker_gear'],
    ['core__bigboss_sr','dite-archive'],
    ['completion__gekko_mgs4'],
    ['archive__dhorse'],
    ['core__snake_acid2'],
    ['completion44__genome_soldier_44'],
    ['roster51__meryl_tts'],
    ['roster51__volgin_delta'],
    ['archive__dd_mgo3'],
    ['roster50__kaz_mgsv','survive'],
    ['core__blade_wolf'],
    ['core__blade_wolf','oc-survive-collection'],
    ['roster51__eva_delta'],
    ['roster50__george_mgr'],
    ['roster50__huey_mgsv'],
    ['roster51__liquid_tts'],
    ['npc53__malak_tpp'],
    ['npc53__mosquito_tpp'],
    ['completion__ocelot_mpo'],
    ['archive__pmc_mgo2'],
    ['roster51__ocelot_tts'],
    ['archive__snake_nes'],
    ['roster51__boss_delta'],
    ['npc53__adam_mgs3'],
    ['npc53__adam_prototype_mgs4'],
    ['roster51__granin_delta'],
    ['roster50__alice_acid'],
    ['archive__arcade_operator'],
    ['pass19__assassin_box_pw'],
    ['completion__augustine_eguabon'],
    ['npc53__bb_acid2'],
    ['core__snake_gz','dite-archive'],
    ['core__bigboss_mg1'],
    ['core__bigboss_mg2','dite-archive'],
    ['completion__big_boss_epilogue'],
    ['completion44__black_chamber_soldier_44'],
    ['roster50__boris_mgr'],
    ['pass19__bomb_box_pw'],
    ['pass19__smoke_box_pw'],
    ['pass19__stun_box_pw'],
    ['pass19__box_tank_pw'],
    ['pass19__box_tank_smoke_pw'],
    ['pass19__box_tank_stun_pw'],
    ['roster50__mcbride_gb'],
    ['npc53__carlos_esmeralda_mgs1'],
    ['archive__carter_survive','oc-survive-collection'],
    ['archive__chaigidiel'],
    ['npc53__schmeiser_acid'],
    ['npc53__chico_gz'],
    ['roster50__codetalker_mgsv'],
    ['roster50__colonel_ai_mgs2'],
    ['npc53__daniel_quinn_mgs2'],
    ['archive__skowronski_mpo'],
    ['npc53__consuela_acid2'],
    ['roster50__courtney_mgr'],
    ['completion__dalton_acid2'],
    ['npc53__dave_copeland_acid2'],
    ['npc53__dead_cell_mystic_mgs2'],
    ['archive__decoy'],
    ['roster51__decoy_tts'],
    ['npc53__delgado_acid2'],
    ['roster50__diane_mg1'],
    ['roster51__dolzaev_mgr'],
    ['roster50__anderson_mgs1'],
    ['npc53__dr_clark_mgs1'],
    ['roster50__marv_mg2'],
    ['roster50__madnar_mg1'],
    ['roster50__ellen_mg1'],
    ['npc53__escobar_acid2'],
    ['completion__eva_mpo'],
    ['core__fatman','dite-archive'],
    ['completion__flemming_acid'],
    ['roster50__four_horsemen_mg2'],
    ['archive__fox_plus'],
    ['completion44__fox_trooper_mpo_44'],
    ['archive__genome_mgo1'],
    ['roster50__kasler_mg2'],
    ['npc53__glaz_gz'],
    ['archive__gray_fox_mg1'],
    ['roster51__guy_savage_delta'],
    ['npc53__hans_davis_acid'],
    ['archive__harab'],
    ['roster50__huey_pw'],
    ['roster51__raikov_delta'],
    ['roster50__harks_gb'],
    ['npc53__jeff_jones_acid'],
    ['roster50__jennifer_mg1'],
    ['archive__jennifer_sr'],
    ['roster50__houseman_mgs1'],
    ['roster50__jacobsen_mg2'],
    ['core__john_sr'],
    ['roster50__johnny_sr_mgs3'],
    ['roster51__johnny_delta'],
    ['roster51__johnny_tts'],
    ['core__jonathan_mpo','dite-archive'],
    ['core__jonathan_mgs4','dite-archive'],
    ['npc53__kaz_gz'],
    ['roster50__baker_mgs1'],
    ['roster50__kevin_mgr'],
    ['npc53__lena_arrow_acid'],
    ['completion__little_gray_mgs4'],
    ['pass19__love_box_pw'],
    ['npc53__lucinda_acid2'],
    ['npc53__zero_2014_mgs4'],
    ['roster51__zero_delta'],
    ['npc53__zero_mpo'],
    ['roster51__miller_mgs1'],
    ['npc53__max_wark_mgs2'],
    ['roster50__meiling_gb'],
    ['roster50__takiyama_acid2'],
    ['npc53__minette_acid'],
    ['npc53__morpho_gz'],
    ['npc53__msf_medic_gz'],
    ['core__nick_sr','dite-archive'],
    ['core__night_fright','dite-archive'],
    ['roster51__sokolov_delta'],
    ['npc53__sokolov_mpo'],
    ['completion44__ocelot_unit_soldier_44'],
    ['roster51__ocelot_delta'],
    ['npc53__old_boy_mgs2'],
    ['npc53__old_snake_mpo_plus'],
    ['archive__old_snake_touch'],
    ['npc53__vr_otacon_mobile'],
    ['roster50__otacon_mobile'],
    ['roster51__otacon_tts'],
    ['npc53__palitz_gz'],
    ['roster51__paramedic_delta'],
    ['npc53__paramedic_mpo'],
    ['completion44__parasite_camo_44'],
    ['roster50__stillman_mgs2'],
    ['completion44__praying_mantis_pmc_44'],
    ['roster50__nmani_mgr'],
    ['roster51__ghost_mpo'],
    ['npc53__raiden_mpo_plus'],
    ['completion__raikov_mpo'],
    ['completion44__raven_sword_pmc_44'],
    ['pass19__rescue_box_pw'],
    ['npc53__roddy_louiz_acid2'],
    ['npc53__rodzinski_acid2'],
    ['roster50__mccoy_acid'],
    ['completion__ronald_lensen'],
    ['roster50__campbell_gb'],
    ['roster50__schneider_mg1'],
    ['archive__sergei_gurlukovich'],
    ['npc53__shabani_tpp'],
    ['roster51__sigint_delta'],
    ['npc53__sigint_mpo'],
    ['npc53__skull_face_gz'],
    ['core__skull_mist','survive'],
    ['core__skull_sniper','survive'],
    ['roster51__wolf_tts'],
    ['archive__social_agent'],
    ['archive__snake_mobile'],
    ['core__snake_sr'],
    ['archive__snake_vr'],
    ['completion__sophie_ndram'],
    ['roster50__steve_mg1'],
    ['npc53__teliko_mpo'],
    ['completion44__tengu_soldier_44'],
    ['npc53__boss_horse_mgs3'],
    ['roster50__commander_mobile'],
    ['roster51__end_delta'],
    ['npc53__end_parrot_mgs3'],
    ['roster51__fear_delta'],
    ['roster51__fury_delta'],
    ['roster51__general_gb'],
    ['roster51__pain_delta'],
    ['roster51__sorrow_mgs3'],
    ['roster51__sorrow_delta'],
    ['npc53__viscount_tpp'],
    ['archive__koppelthorn'],
    ['archive__venus_acid2_mobile'],
    ['npc53__venus_mpo'],
    ['npc53__victoria_reed_mobile'],
    ['npc53__viggo_hach_acid'],
    ['archive__vince'],
    ['roster51__raven_tts'],
    ['archive__weasel_gb'],
    ['completion44__werewolf_pmc_44'],
    ['npc53__doc_wilson_mgs2'],
    ['archive__xof_hospital_1984','oc-survive-atelier'],
    ['completion44__zanzibar_mercenary_44'],
    ['npc53__zero_cipher_tpp'],
    ['archive__naked_delta'],
    ['core__snake_pw','cyborg'],
    ['completion44__msf_soldier_44'],
    ['archive__reeve'],
    ['archive__dhorse'],
    ['core__snake_acid2','cyborg'],
    ['completion44__genome_soldier_44'],
    ['roster51__meryl_tts'],
    ['roster51__volgin_delta'],
    ['archive__dd_mgo3'],
    ['roster50__kaz_mgsv'],
    ['roster51__eva_delta','oc-cyborg-atelier'],
    ['roster50__george_mgr'],
    ['roster50__huey_mgsv'],
    ['roster51__liquid_tts'],
    ['npc53__malak_tpp'],
    ['npc53__mosquito_tpp'],
    ['completion__ocelot_mpo'],
    ['archive__pmc_mgo2'],
    ['roster51__ocelot_tts'],
    ['archive__snake_nes'],
    ['roster51__boss_delta'],
    ['npc53__adam_mgs3'],
    ['npc53__adam_prototype_mgs4'],
    ['roster51__granin_delta'],
    ['roster50__alice_acid'],
    ['archive__arcade_operator'],
    ['pass19__assassin_box_pw'],
    ['completion__augustine_eguabon'],
    ['npc53__bb_acid2'],
    ['core__snake_gz','cyborg'],
    ['core__bigboss_mg1'],
    ['core__bigboss_mg2'],
    ['completion__big_boss_epilogue'],
    ['completion44__black_chamber_soldier_44'],
    ['roster50__boris_mgr'],
    ['pass19__bomb_box_pw'],
    ['pass19__smoke_box_pw'],
    ['pass19__stun_box_pw'],
    ['pass19__box_tank_pw'],
    ['pass19__box_tank_smoke_pw'],
    ['pass19__box_tank_stun_pw'],
    ['roster50__mcbride_gb'],
    ['npc53__carlos_esmeralda_mgs1'],
    ['archive__carter_survive'],
    ['archive__chaigidiel'],
    ['npc53__schmeiser_acid'],
    ['npc53__chico_gz'],
    ['roster50__codetalker_mgsv'],
    ['roster50__colonel_ai_mgs2'],
    ['npc53__daniel_quinn_mgs2'],
    ['archive__skowronski_mpo'],
    ['npc53__consuela_acid2'],
    ['roster50__courtney_mgr'],
    ['completion__dalton_acid2'],
    ['npc53__dave_copeland_acid2'],
    ['npc53__dead_cell_mystic_mgs2'],
    ['archive__decoy'],
    ['roster51__decoy_tts'],
    ['npc53__delgado_acid2'],
    ['roster50__diane_mg1'],
    ['roster51__dolzaev_mgr'],
    ['roster50__anderson_mgs1'],
    ['npc53__dr_clark_mgs1'],
    ['roster50__marv_mg2'],
    ['roster50__madnar_mg1'],
    ['roster50__ellen_mg1'],
    ['npc53__escobar_acid2'],
    ['completion__eva_mpo'],
    ['core__fatman','cyborg'],
    ['completion__flemming_acid'],
    ['roster50__four_horsemen_mg2'],
    ['archive__fox_plus'],
    ['completion44__fox_trooper_mpo_44'],
    ['archive__genome_mgo1'],
    ['roster50__kasler_mg2'],
    ['npc53__glaz_gz'],
    ['archive__gray_fox_mg1'],
    ['roster51__guy_savage_delta'],
    ['npc53__hans_davis_acid'],
    ['archive__harab'],
    ['roster50__huey_pw'],
    ['roster51__raikov_delta'],
    ['roster50__harks_gb'],
    ['npc53__jeff_jones_acid'],
    ['roster50__jennifer_mg1'],
    ['archive__jennifer_sr'],
    ['roster50__houseman_mgs1'],
    ['roster50__jacobsen_mg2'],
    ['core__john_sr'],
    ['roster50__johnny_sr_mgs3'],
    ['roster51__johnny_delta'],
    ['roster51__johnny_tts'],
    ['core__jonathan_mpo','cyborg'],
    ['core__jonathan_mgs4'],
    ['npc53__kaz_gz'],
    ['roster50__baker_mgs1'],
    ['roster50__kevin_mgr'],
    ['npc53__lena_arrow_acid'],
    ['completion__little_gray_mgs4'],
    ['pass19__love_box_pw'],
    ['npc53__lucinda_acid2'],
    ['npc53__zero_2014_mgs4'],
    ['roster51__zero_delta'],
    ['npc53__zero_mpo'],
    ['roster51__miller_mgs1'],
    ['npc53__max_wark_mgs2'],
    ['roster50__meiling_gb'],
    ['roster50__takiyama_acid2'],
    ['npc53__minette_acid'],
    ['npc53__morpho_gz'],
    ['npc53__msf_medic_gz'],
    ['core__nick_sr'],
    ['core__night_fright'],
    ['roster51__sokolov_delta'],
    ['npc53__sokolov_mpo'],
    ['completion44__ocelot_unit_soldier_44'],
    ['roster51__ocelot_delta'],
    ['npc53__old_boy_mgs2'],
    ['npc53__old_snake_mpo_plus'],
    ['archive__old_snake_touch'],
    ['npc53__vr_otacon_mobile'],
    ['roster50__otacon_mobile'],
    ['roster51__otacon_tts'],
    ['npc53__palitz_gz'],
    ['roster51__paramedic_delta'],
    ['npc53__paramedic_mpo'],
    ['completion44__parasite_camo_44'],
    ['roster50__stillman_mgs2'],
    ['completion44__praying_mantis_pmc_44'],
    ['roster50__nmani_mgr'],
    ['roster51__ghost_mpo'],
    ['npc53__raiden_mpo_plus'],
    ['completion__raikov_mpo'],
    ['completion44__raven_sword_pmc_44'],
    ['pass19__rescue_box_pw'],
    ['npc53__roddy_louiz_acid2'],
    ['npc53__rodzinski_acid2'],
    ['roster50__mccoy_acid'],
    ['completion__ronald_lensen'],
    ['roster50__campbell_gb'],
    ['roster50__schneider_mg1'],
    ['archive__sergei_gurlukovich'],
    ['npc53__shabani_tpp'],
    ['roster51__sigint_delta'],
    ['npc53__sigint_mpo'],
    ['npc53__skull_face_gz'],
    ['core__skull_mist','cyborg'],
    ['core__skull_sniper','cyborg'],
    ['roster51__wolf_tts'],
    ['archive__social_agent'],
    ['archive__snake_mobile'],
    ['core__snake_sr'],
    ['archive__snake_vr'],
    ['completion__sophie_ndram'],
    ['roster50__steve_mg1'],
    ['npc53__teliko_mpo'],
    ['completion44__tengu_soldier_44'],
    ['npc53__boss_horse_mgs3'],
    ['roster50__commander_mobile'],
    ['roster51__end_delta'],
    ['npc53__end_parrot_mgs3'],
    ['roster51__fear_delta','oc-cyborg-atelier'],
    ['roster51__fury_delta'],
    ['roster51__general_gb'],
    ['roster51__pain_delta'],
    ['roster51__sorrow_mgs3'],
    ['roster51__sorrow_delta'],
    ['npc53__viscount_tpp'],
    ['archive__koppelthorn'],
    ['archive__venus_acid2_mobile'],
    ['npc53__venus_mpo'],
    ['npc53__victoria_reed_mobile'],
    ['npc53__viggo_hach_acid'],
    ['archive__vince'],
    ['roster51__raven_tts'],
    ['archive__weasel_gb'],
    ['completion44__werewolf_pmc_44'],
    ['npc53__doc_wilson_mgs2'],
    ['archive__xof_hospital_1984','oc-cyborg-atelier'],
    ['completion44__zanzibar_mercenary_44'],
    ['npc53__zero_cipher_tpp']
  ].forEach(([uid,choice],offset)=>{
    const index=2339+offset;
    const id=choice || (index<2527?'oc-survive-archive':'oc-cyborg-archive');
    outfits.set(uid+':'+id,{index,paired:id==='survive'||id==='cyborg',track:fighterScores.get(uid)});
  });
  function idleMatches(clip,path,sha,rect,checkRect) {
    if (clip?.frames?.length!==1 || !/^[a-f0-9]{64}$/.test(sha)) return false;
    const frame=clip.frames[0];
    return frame?.file===path && frame.sha256===sha && (!checkRect ||
      (Array.isArray(rect) && rect.length===4 && rect.every((v,i)=>frame.rect?.[i]===v)));
  }
  // A few signed atlases contain poses that were absent from their first action
  // tables. Only use the measured cells in those exact revisions and views.
  const nativeCells=new Map([
    ['archive__ddog:original',{
      oppositeActions:{
        file:'assets/combat-sprites-pass18/archive__ddog/left-v1.png',
        sha256:'a490b433f1fef0894f38d4e7f6c952eff9de7debfa629be221fe558494d2d104',
        guard:[405,575,290,243,.5]
      }
    }],
    ['core__snake:nextgen',{
      actions:{file:'assets/combat-costumes-pass17/core__snake/right-v1.png',
        sha256:'7f3979cf45b9d4be0025716fa79af1a65f8cd18d4a44b11085679291b07536ed',
        hit:[329, 935, 259, 283, 0.738271],ko:[622, 1102, 322, 107, 0.537891]},
      oppositeActions:{file:'assets/combat-costumes-pass17/core__snake/left-v1.png',
        sha256:'dcb21c427453ae58cbad855b18096713cb7dba0f382c65377df2db1196757474',
        hit:[355, 923, 223, 319, 0.532474],ko:[623, 1123, 376, 106, 0.467127]}
    }],
    ['core__viper:nextgen',{
      actions:{file:'assets/combat-costumes-pass17/core__viper/right-v1.png',
        sha256:'5315167cb729d1b83bd9c752b7d0fb5938dc2055e68a4e95dd65fb487b874458',
        hit:[339, 961, 268, 281, 0.444628],ko:[623, 1158, 381, 73, 0.519132]},
      oppositeActions:{file:'assets/combat-costumes-pass17/core__viper/left-v1.png',
        sha256:'3a8da21c1ddf8a7478cf912f396230191fba5bc2001414748bd601a2730f0fe9',
        hit:[344, 910, 235, 314, 0.823377],ko:[606, 1089, 372, 99, 0.448125]}
    }],
    ['core__runner_mg2:nextgen',{
      actions:{file:'assets/combat-costumes-pass17/core__runner_mg2/right-v1.png',
        sha256:'16fe48e3a1e9a503dbcb59cc3754f12007de1d91917acff59bea9e0bbfcc0b80',
        hit:[346, 969, 229, 266, 0.471279],ko:[599, 1140, 340, 83, 0.551347]},
      oppositeActions:{file:'assets/combat-costumes-pass17/core__runner_mg2/left-v1.png',
        sha256:'779dcc73493336fd14c59adead3c5ab8a424a67863222893441866181ba5983b',
        hit:[349, 956, 224, 284, 0.656821],ko:[610, 1114, 332, 97, 0.449424]}
    }],
    ['core__jungle_evil:nextgen',{
      actions:{file:'assets/combat-costumes-pass17/core__jungle_evil/right-v1.png',
        sha256:'8550160fd7038086e974233481143f8a799b360d181bf7539b251c77f5ce1047',
        hit:[385, 924, 196, 285, 0.495],ko:[614, 1096, 362, 101, 0.5]},
      oppositeActions:{file:'assets/combat-costumes-pass17/core__jungle_evil/left-v1.png',
        sha256:'837de3882d289ba86fa8d176254b88b6451c67b203c53b8963d9a98ad302113d',
        hit:[344, 930, 239, 277, 0.46],ko:[623, 1097, 319, 89, 0.5]}
    }],
    ['core__redblaster_mg2:nextgen',{
      actions:{file:'assets/combat-costumes-pass17/core__redblaster_mg2/right-v1.png',
        sha256:'a2293a46db82121eeba71bd3225f06e86314a7c4bb33336b497a15d48830c894',
        hit:[364, 940, 232, 283, 0.5],ko:[604, 1114, 346, 97, 0.5]},
      oppositeActions:{file:'assets/combat-costumes-pass17/core__redblaster_mg2/left-v1.png',
        sha256:'d9b7d69b10ac34490fed18d61b899012405381ee74c94bc0968a2baa89f4cb2f',
        hit:[367, 962, 207, 273, 0.507],ko:[637, 1134, 361, 91, 0.5]}
    }],
    ['core__ninja_mg2:nextgen',{
      actions:{file:'assets/combat-costumes-pass17/core__ninja_mg2/right-v1.png',
        sha256:'87b5cccdca149f8586822fc651a319db37e7b303770e2d557fc643a7c190232d',
        hit:[337, 942, 218, 298, 0.46],ko:[577, 1141, 385, 88, 0.5]},
      oppositeActions:{file:'assets/combat-costumes-pass17/core__ninja_mg2/left-v1.png',
        sha256:'ca54056d0ea634c89e46401905e5076f1d525afebe5610e2348402081275c490',
        hit:[354, 957, 220, 268, 0.5],ko:[605, 1138, 369, 85, 0.5]}
    }]
  ]);
  function restoreCells(entry,id) {
    const specs=nativeCells.get(entry.uid+':'+id);
    if (!specs || entry.facing!==1 || entry.mirror || entry.review?.status!=='approved') return entry;
    if (extras.has(entry)) return extras.get(entry);
    const out={...entry};
    for (const [key,spec] of Object.entries(specs)) {
      const {file,sha256,...cells}=spec;
      const base=entry[key],rest=base?.idle?.frames?.[0];
      if (!rest || rest.file!==file || rest.sha256!==sha256) return entry;
      out[key]={...base};
      for (const [action,[x,y,w,h,px]] of Object.entries(cells)) {
        // The old left guard aliases idle. Never override a later, distinct clip.
        const old=base[action]?.frames;
        if (old && (action!=='guard' || old.length!==1 || old[0].file!==file ||
            old[0].rect.some((n,i)=>n!==rest.rect[i]))) return entry;
        const frame={file,sha256,rect:[x,y,w,h],pivot:[px,(h-5)/h]};
        out[key][action]={fps:0,loop:false,frames:[frame]};
      }
    }
    extras.set(entry,out);
    return out;
  }
  // Versus supplies the timing of each technique. Keep its active pose
  // in actionMap and use two more drawings for anticipation and recovery.
  const signatureSlots=['special','specialDown','specialForward','specialBack','super'];
  function transitions(slots,pairs) {
    return Object.fromEntries(slots.map((slot,i)=>[slot,{startup:pairs[i][0],recovery:pairs[i][1]}]));
  }
  function beats(...pairs) {
    return transitions(signatureSlots,pairs);
  }
  // Light, heavy, low, throw and utility can share a contact pose but have
  // separate lead-ins and returns. This only affects Versus, never the clock.
  function fullBeats(basics,...specials) {
    return {...transitions(['light','heavy','low','throw','utility'],basics),...beats(...specials)};
  }
  const versusBeats={
    pass19__gekko_mgr:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['walk','crouch'],['walk','crouch']],
      ['crouch','guard'],['walk','guard'],['guard','walk'],['guard','crouch'],['guard','crouch']),
    pass19__gekko_missile_mgs4:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','guard'],['walk','guard'],['walk','guard']],
      ['guard','crouch'],['guard','walk'],['crouch','guard'],['guard','crouch'],['walk','crouch']),
    pass19__gekko_suicide_mgs4:fullBeats(
      [['crouch','walk'],['walk','guard'],['guard','walk'],['guard','walk'],['walk','crouch']],
      ['walk','crouch'],['walk','guard'],['guard','crouch'],['crouch','guard'],['crouch','guard']),
    pass19__dwarf_gekko_trenchcoat_mgs4:fullBeats(
      [['walk','guard'],['guard','crouch'],['walk','guard'],['crouch','walk'],['walk','crouch']],
      ['guard','walk'],['guard','walk'],['crouch','guard'],['walk','guard'],['walk','guard']),
    completion__mk3_mgs4:fullBeats(
      [['guard','crouch'],['walk','guard'],['guard','walk'],['walk','crouch'],['guard','walk']],
      ['guard','walk'],['walk','crouch'],['walk','guard'],['guard','crouch'],['crouch','guard']),
    pass19__mastiff_mgr:fullBeats(
      [['guard','walk'],['crouch','walk'],['walk','guard'],['walk','guard'],['walk','crouch']],
      ['guard','crouch'],['walk','guard'],['guard','crouch'],['crouch','guard'],['crouch','guard']),
    pass19__raptor_mgr:fullBeats(
      [['crouch','guard'],['guard','walk'],['guard','walk'],['walk','crouch'],['crouch','walk']],
      ['walk','guard'],['walk','guard'],['crouch','guard'],['guard','crouch'],['guard','crouch']),
    pass19__fenrir_mgr:fullBeats(
      [['walk','guard'],['walk','crouch'],['guard','walk'],['guard','crouch'],['walk','guard']],
      ['crouch','guard'],['walk','crouch'],['guard','crouch'],['crouch','guard'],['guard','walk']),
    pass19__hammerhead_mgr:fullBeats(
      [['walk','guard'],['crouch','guard'],['walk','guard'],['guard','walk'],['crouch','walk']],
      ['guard','crouch'],['walk','crouch'],['guard','crouch'],['crouch','guard'],['walk','guard']),
    pass19__slider_mgr:fullBeats(
      [['walk','crouch'],['guard','walk'],['guard','walk'],['walk','guard'],['walk','crouch']],
      ['crouch','guard'],['walk','guard'],['guard','crouch'],['crouch','guard'],['walk','guard']),
    core__khamsin:fullBeats(
      [['guard','crouch'],['crouch','walk'],['walk','guard'],['walk','guard'],['guard','walk']],
      ['crouch','guard'],['walk','crouch'],['crouch','guard'],['guard','walk'],['walk','crouch']),
    npc53__arthropod_pod_pw:fullBeats(
      [['crouch','walk'],['guard','crouch'],['walk','guard'],['guard','walk'],['walk','guard']],
      ['crouch','guard'],['guard','walk'],['crouch','guard'],['walk','crouch'],['walk','guard']),
    npc53__avian_pod_pw:fullBeats(
      [['walk','guard'],['walk','crouch'],['guard','walk'],['crouch','walk'],['walk','crouch']],
      ['guard','walk'],['walk','guard'],['guard','crouch'],['crouch','walk'],['crouch','guard']),
    npc53__mammal_pod_pw:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','guard'],['walk','crouch'],['guard','walk']],
      ['guard','crouch'],['guard','walk'],['crouch','guard'],['walk','crouch'],['walk','guard']),
    npc53__reptile_pod_pw:fullBeats(
      [['crouch','guard'],['walk','guard'],['walk','guard'],['guard','walk'],['walk','crouch']],
      ['walk','crouch'],['guard','walk'],['guard','crouch'],['crouch','walk'],['guard','crouch']),
    npc53__al_ai_mgs4:fullBeats(
      [['walk','crouch'],['guard','walk'],['walk','guard'],['crouch','walk'],['crouch','walk']],
      ['walk','guard'],['guard','walk'],['guard','crouch'],['walk','crouch'],['crouch','guard']),
    npc53__gw_ai_mgs4:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['guard','crouch'],['walk','crouch']],
      ['walk','crouch'],['walk','guard'],['crouch','guard'],['crouch','walk'],['guard','walk']),
    npc53__jd_ai_mgs4:fullBeats(
      [['guard','crouch'],['crouch','walk'],['guard','walk'],['walk','guard'],['walk','guard']],
      ['crouch','guard'],['walk','crouch'],['guard','crouch'],['crouch','walk'],['guard','walk']),
    npc53__tj_ai_mgs4:fullBeats(
      [['crouch','walk'],['walk','guard'],['walk','guard'],['guard','crouch'],['walk','guard']],
      ['guard','walk'],['guard','walk'],['crouch','guard'],['crouch','walk'],['walk','crouch']),
    npc53__tr_ai_mgs4:fullBeats(
      [['guard','walk'],['guard','crouch'],['guard','walk'],['crouch','walk'],['guard','walk']],
      ['crouch','guard'],['walk','guard'],['guard','crouch'],['walk','crouch'],['walk','crouch']),
    pass40__raiden_r00:fullBeats(
      [['walk','guard'],['crouch','guard'],['guard','walk'],['walk','crouch'],['guard','walk']],
      ['guard','walk'],['crouch','walk'],['guard','crouch'],['walk','guard'],['guard','crouch']),
    archive__chris_survive:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['walk','crouch'],['walk','guard']],
      ['crouch','guard'],['crouch','walk'],['crouch','guard'],['guard','crouch'],['guard','crouch']),
    archive__dan_survive:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','guard'],['walk','guard'],['crouch','walk']],
      ['guard','crouch'],['guard','walk'],['crouch','walk'],['walk','guard'],['walk','crouch']),
    archive__miranda_survive:fullBeats(
      [['crouch','guard'],['guard','walk'],['guard','walk'],['walk','crouch'],['crouch','walk']],
      ['walk','guard'],['walk','guard'],['guard','crouch'],['crouch','guard'],['guard','crouch']),
    archive__nicholas_survive:fullBeats(
      [['walk','guard'],['guard','crouch'],['walk','guard'],['crouch','walk'],['walk','crouch']],
      ['guard','walk'],['walk','guard'],['crouch','guard'],['guard','walk'],['walk','crouch']),
    archive__goodluck:fullBeats(
      [['guard','crouch'],['walk','guard'],['walk','guard'],['crouch','walk'],['crouch','walk']],
      ['guard','walk'],['walk','crouch'],['crouch','guard'],['guard','crouch'],['crouch','guard']),
    npc53__enrique_survive:fullBeats(
      [['crouch','walk'],['walk','guard'],['guard','walk'],['guard','walk'],['walk','crouch']],
      ['guard','crouch'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['walk','crouch']),
    npc53__joseph_gruen_survive:fullBeats(
      [['walk','guard'],['guard','crouch'],['walk','guard'],['crouch','walk'],['crouch','walk']],
      ['guard','walk'],['guard','walk'],['crouch','guard'],['crouch','guard'],['walk','crouch']),
    npc53__chloe_dubois_survive:fullBeats(
      [['guard','walk'],['walk','crouch'],['guard','walk'],['crouch','guard'],['guard','walk']],
      ['walk','guard'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['guard','crouch']),
    archive__ddog:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['guard','crouch'],['walk','guard']],
      ['crouch','guard'],['walk','guard'],['walk','crouch'],['guard','crouch'],['walk','crouch']),
    archive__snake_tts:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','attack'],['guard','crouch'],['crouch','walk']],
      ['guard','walk'],['walk','guard'],['crouch','walk'],['guard','walk'],['walk','crouch']),
    completion44__gurlukovich_merc_44:fullBeats(
      [['walk','guard'],['guard','crouch'],['walk','guard'],['crouch','walk'],['walk','crouch']],
      ['guard','walk'],['guard','walk'],['walk','crouch'],['crouch','guard'],['crouch','guard']),
    archive__raiden_vr:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','attack'],['guard','crouch'],['guard','walk']],
      ['walk','crouch'],['crouch','walk'],['walk','guard'],['crouch','walk'],['guard','crouch']),
    completion44__saintlogic_guard_44:fullBeats(
      [['guard','crouch'],['walk','guard'],['guard','walk'],['crouch','walk'],['crouch','walk']],
      ['guard','walk'],['attack','guard'],['walk','crouch'],['guard','crouch'],['crouch','guard']),
    core__snake_mg2:fullBeats(
      [['crouch','walk'],['walk','guard'],['guard','attack'],['guard','crouch'],['guard','walk']],
      ['crouch','guard'],['walk','guard'],['guard','walk'],['guard','crouch'],['walk','crouch']),
    // Captain braces to place the barricade and crouches for field care.
    archive__captain:fullBeats(
      [['walk','crouch'],['guard','walk'],['guard','attack'],['crouch','guard'],['walk','guard']],
      ['walk','guard'],['attack','guard'],['crouch','attack'],['guard','walk'],['guard','crouch']),
    // Granin presents the model from a low stance. Doktor steps in to examine the chassis.
    roster50__granin_mgs3:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['walk','crouch'],['walk','crouch']],
      ['guard','walk'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['guard','crouch']),
    roster50__doktor_mgr:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','guard'],['walk','crouch'],['walk','guard']],
      ['walk','guard'],['walk','crouch'],['crouch','guard'],['guard','crouch'],['crouch','walk']),
    roster50__madnar_mg2:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['guard','crouch'],['walk','crouch']],
      ['crouch','guard'],['crouch','walk'],['crouch','guard'],['guard','crouch'],['walk','guard']),
    roster50__sokolov_mgs3:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','guard'],['walk','guard'],['crouch','walk']],
      ['guard','crouch'],['walk','crouch'],['guard','crouch'],['crouch','guard'],['walk','crouch']),
    // Cécile listens on the move. Miller steps out of a low parry.
    roster50__cecile_pw:fullBeats(
      [['walk','guard'],['crouch','walk'],['walk','guard'],['guard','crouch'],['crouch','walk']],
      ['guard','walk'],['walk','crouch'],['guard','crouch'],['crouch','guard'],['walk','guard']),
    archive__coldman:fullBeats(
      [['guard','walk'],['crouch','guard'],['guard','walk'],['walk','guard'],['walk','crouch']],
      ['crouch','walk'],['crouch','walk'],['crouch','guard'],['guard','crouch'],['guard','crouch']),
    roster50__miller_mg2:fullBeats(
      [['guard','walk'],['walk','crouch'],['walk','guard'],['crouch','guard'],['crouch','walk']],
      ['walk','guard'],['guard','crouch'],['crouch','walk'],['crouch','walk'],['guard','walk']),
    roster50__strangelove_pw:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['crouch','guard'],['walk','crouch']],
      ['guard','crouch'],['crouch','walk'],['crouch','guard'],['guard','crouch'],['walk','guard']),
    // Seth recovers low from the lunge. Golab alternates a shield and a card.
    archive__seth:fullBeats(
      [['walk','guard'],['crouch','guard'],['guard','walk'],['guard','crouch'],['crouch','walk']],
      ['crouch','walk'],['walk','crouch'],['walk','guard'],['guard','walk'],['guard','crouch']),
    archive__golab:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','guard'],['walk','crouch'],['crouch','walk']],
      ['walk','guard'],['guard','walk'],['crouch','walk'],['walk','crouch'],['guard','crouch']),
    completion__wiseman_acid2:fullBeats(
      [['walk','guard'],['crouch','guard'],['guard','walk'],['walk','crouch'],['walk','crouch']],
      ['walk','crouch'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['guard','walk']),
    completion__gary_murray:fullBeats(
      [['walk','guard'],['guard','crouch'],['guard','walk'],['crouch','guard'],['walk','crouch']],
      ['crouch','walk'],['walk','guard'],['walk','crouch'],['guard','crouch'],['guard','walk']),
    // The two Rose incarnations have different starts and returns, even on a shared command.
    archive__johnny_mgs1:fullBeats(
      [['guard','walk'],['crouch','walk'],['walk','guard'],['guard','crouch'],['crouch','walk']],
      ['walk','crouch'],['guard','walk'],['crouch','guard'],['crouch','guard'],['walk','guard']),
    roster50__campbell_mgs1:fullBeats(
      [['walk','guard'],['crouch','guard'],['guard','walk'],['walk','crouch'],['crouch','walk']],
      ['guard','walk'],['walk','guard'],['guard','crouch'],['guard','crouch'],['crouch','walk']),
    roster50__rose_mgs2:fullBeats(
      [['guard','walk'],['crouch','guard'],['guard','walk'],['crouch','walk'],['walk','crouch']],
      ['walk','guard'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['guard','walk']),
    roster50__rose_mgs4:fullBeats(
      [['walk','guard'],['crouch','walk'],['walk','guard'],['crouch','guard'],['crouch','walk']],
      ['guard','crouch'],['walk','crouch'],['crouch','guard'],['guard','crouch'],['guard','walk']),
    // The four squads each have a distinct cadence and a separate stance for retreat.
    completion44__gru_heavy_44:fullBeats(
      [['walk','guard'],['crouch','guard'],['guard','walk'],['guard','crouch'],['walk','crouch']],
      ['guard','crouch'],['crouch','walk'],['guard','walk'],['crouch','walk'],['walk','guard']),
    archive__haven_trooper:fullBeats(
      [['guard','walk'],['walk','crouch'],['walk','guard'],['guard','crouch'],['walk','crouch']],
      ['walk','guard'],['guard','walk'],['crouch','walk'],['guard','crouch'],['walk','crouch']),
    completion44__pieuvre_armement_pmc_44:fullBeats(
      [['walk','guard'],['guard','crouch'],['guard','walk'],['crouch','guard'],['crouch','walk']],
      ['crouch','walk'],['walk','guard'],['guard','walk'],['crouch','guard'],['walk','guard']),
    completion44__xof_trooper_44:fullBeats(
      [['guard','walk'],['crouch','walk'],['walk','guard'],['walk','crouch'],['crouch','walk']],
      ['crouch','guard'],['guard','walk'],['walk','guard'],['crouch','guard'],['guard','crouch']),
    // The pair signals low and regroups on the move. Dolph opens upright
    // and braces before stepping back on the deck.
    completion44__navy_seal_44:fullBeats(
      [['crouch','guard'],['walk','guard'],['walk','guard'],['crouch','walk'],['walk','crouch']],
      ['crouch','guard'],['walk','crouch'],['crouch','guard'],['guard','crouch'],['guard','walk']),
    archive__scott_dolph:fullBeats(
      [['guard','walk'],['walk','crouch'],['guard','walk'],['walk','guard'],['crouch','walk']],
      ['guard','walk'],['guard','walk'],['walk','guard'],['crouch','guard'],['crouch','guard']),
    // Ames signals from cover. Johnson braces before calling his escort.
    roster50__ames_mgs2:fullBeats(
      [['guard','crouch'],['crouch','walk'],['walk','guard'],['walk','guard'],['crouch','walk']],
      ['guard','walk'],['guard','walk'],['walk','guard'],['crouch','guard'],['crouch','guard']),
    roster50__johnson_mgs2:fullBeats(
      [['walk','guard'],['guard','walk'],['guard','walk'],['crouch','guard'],['walk','crouch']],
      ['crouch','guard'],['crouch','walk'],['attack','crouch'],['crouch','guard'],['walk','guard']),
    // Outer Heaven. Keep the two gunners' stocks distinct from the thermal charge and evasive jump.
    core__shotmaker:fullBeats(
      [['guard','walk'],['crouch','guard'],['guard','walk'],['walk','crouch'],['walk','crouch']],
      ['guard','crouch'],['walk','guard'],['walk','guard'],['crouch','guard'],['crouch','walk']),
    core__machinegun_kid:fullBeats(
      [['walk','guard'],['crouch','walk'],['walk','guard'],['guard','crouch'],['crouch','walk']],
      ['guard','walk'],['attack','walk'],['walk','crouch'],['guard','crouch'],['crouch','guard']),
    core__firetrooper:fullBeats(
      [['guard','walk'],['walk','guard'],['guard','walk'],['walk','crouch'],['crouch','walk']],
      ['crouch','guard'],['walk','guard'],['crouch','attack'],['walk','crouch'],['guard','crouch']),
    core__dirtyduck:fullBeats(
      [['walk','crouch'],['guard','walk'],['guard','walk'],['crouch','guard'],['walk','crouch']],
      ['guard','crouch'],['attack','walk'],['crouch','guard'],['guard','crouch'],['walk','guard']),
    // Vigie. Separate the sprint and parry, each card turn and Mantis’s deflection.
    core__snake_mg1:fullBeats(
      [['guard','walk'],['walk','crouch'],['guard','walk'],['crouch','guard'],['walk','crouch']],
      ['guard','crouch'],['walk','guard'],['walk','guard'],['crouch','guard'],['crouch','walk']),
    core__runner_mg2:fullBeats(
      [['crouch','walk'],['walk','guard'],['walk','guard'],['guard','crouch'],['walk','crouch']],
      ['crouch','guard'],['attack','walk'],['guard','walk'],['crouch','walk'],['crouch','guard']),
    core__redblaster_mg2:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['walk','crouch'],['crouch','walk']],
      ['crouch','guard'],['walk','guard'],['guard','walk'],['crouch','guard'],['guard','crouch']),
    core__jungle_evil:fullBeats(
      [['crouch','guard'],['walk','crouch'],['walk','attack'],['guard','walk'],['walk','crouch']],
      ['guard','crouch'],['walk','guard'],['walk','guard'],['guard','walk'],['crouch','walk']),
    archive__snake_acid_mobile:fullBeats(
      [['guard','crouch'],['crouch','guard'],['walk','guard'],['walk','crouch'],['walk','crouch']],
      ['guard','walk'],['attack','walk'],['attack','walk'],['crouch','guard'],['walk','guard']),
    core__clown:fullBeats(
      [['walk','crouch'],['guard','walk'],['guard','attack'],['walk','guard'],['attack','crouch']],
      ['crouch','guard'],['walk','guard'],['crouch','walk'],['walk','crouch'],['guard','crouch']),
    archive__lucy_acid2:fullBeats(
      [['guard','walk'],['crouch','walk'],['walk','guard'],['guard','crouch'],['attack','walk']],
      ['walk','guard'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['crouch','guard']),
    roster51__mantis_tts:fullBeats(
      [['crouch','guard'],['guard','crouch'],['walk','attack'],['guard','walk'],['walk','crouch']],
      ['walk','guard'],['attack','crouch'],['guard','crouch'],['crouch','walk'],['crouch','walk']),
    // Phare. The two Paz appearances use different rhythms for cover and memory.
    archive__chico_pw:fullBeats(
      [['crouch','walk'],['walk','crouch'],['guard','walk'],['walk','guard'],['walk','crouch']],
      ['guard','crouch'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['crouch','guard']),
    pass19__dwarf_gekko_humanoid_mgr:fullBeats(
      [['walk','guard'],['guard','crouch'],['walk','guard'],['crouch','walk'],['crouch','walk']],
      ['guard','walk'],['attack','walk'],['crouch','guard'],['guard','crouch'],['walk','crouch']),
    archive__eli:fullBeats(
      [['guard','crouch'],['crouch','walk'],['walk','attack'],['walk','guard'],['crouch','walk']],
      ['crouch','guard'],['guard','walk'],['guard','walk'],['walk','crouch'],['walk','crouch']),
    core__owl:fullBeats(
      [['walk','crouch'],['crouch','guard'],['guard','walk'],['guard','walk'],['guard','attack']],
      ['attack','guard'],['walk','guard'],['walk','guard'],['crouch','guard'],['guard','crouch']),
    oc__parallaxe:fullBeats(
      [['crouch','guard'],['walk','crouch'],['guard','attack'],['walk','guard'],['attack','walk']],
      ['attack','walk'],['walk','guard'],['guard','walk'],['guard','crouch'],['crouch','walk']),
    npc53__paz_gz:fullBeats(
      [['crouch','guard'],['guard','crouch'],['walk','attack'],['walk','guard'],['attack','crouch']],
      ['walk','crouch'],['guard','walk'],['guard','crouch'],['crouch','guard'],['crouch','walk']),
    npc53__paz_phantom_tpp:fullBeats(
      [['guard','walk'],['crouch','walk'],['walk','guard'],['guard','crouch'],['crouch','walk']],
      ['walk','guard'],['guard','walk'],['crouch','guard'],['walk','crouch'],['crouch','guard']),
    roster51__galvez_pw:fullBeats(
      [['walk','guard'],['guard','crouch'],['guard','walk'],['crouch','walk'],['walk','guard']],
      ['crouch','guard'],['attack','walk'],['walk','crouch'],['guard','crouch'],['guard','walk']),
    core__skull_armor:fullBeats(
      [['guard','crouch'],['walk','guard'],['walk','attack'],['crouch','guard'],['guard','walk']],
      ['guard','walk'],['crouch','walk'],['walk','crouch'],['guard','crouch'],['crouch','walk']),
    roster50__sunny_mgr:fullBeats(
      [['walk','crouch'],['guard','walk'],['guard','attack'],['crouch','guard'],['attack','walk']],
      ['crouch','walk'],['guard','walk'],['guard','crouch'],['crouch','guard'],['walk','crouch']),
    archive__tretij:fullBeats(
      [['crouch','walk'],['walk','guard'],['walk','guard'],['walk','crouch'],['attack','walk']],
      ['guard','crouch'],['guard','walk'],['crouch','guard'],['crouch','walk'],['crouch','guard']),
    // Essor. The creatures brace and recover differently from the scout.
    completion44__armored_wanderer_44:fullBeats(
      [['guard','walk'],['crouch','guard'],['walk','guard'],['walk','guard'],['attack','walk']],
      ['guard','crouch'],['crouch','walk'],['walk','crouch'],['guard','walk'],['crouch','walk']),
    pass19__big_mouth_survive:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['guard','crouch'],['walk','crouch']],
      ['walk','crouch'],['attack','guard'],['guard','walk'],['guard','crouch'],['crouch','guard']),
    pass19__crawler_survive:fullBeats(
      [['crouch','walk'],['guard','crouch'],['attack','walk'],['walk','guard'],['guard','attack']],
      ['crouch','guard'],['walk','guard'],['walk','crouch'],['guard','crouch'],['guard','walk']),
    pass19__frostbite_survive:fullBeats(
      [['guard','crouch'],['walk','guard'],['walk','attack'],['crouch','guard'],['attack','guard']],
      ['crouch','walk'],['guard','walk'],['guard','walk'],['crouch','guard'],['walk','crouch']),
    pass19__mortar_survive:fullBeats(
      [['walk','guard'],['crouch','walk'],['attack','guard'],['walk','crouch'],['walk','guard']],
      ['guard','walk'],['guard','walk'],['crouch','guard'],['crouch','guard'],['guard','crouch']),
    pass19__tracker_survive:fullBeats(
      [['walk','crouch'],['guard','walk'],['guard','walk'],['crouch','guard'],['walk','guard']],
      ['crouch','walk'],['attack','walk'],['walk','guard'],['guard','crouch'],['guard','crouch']),
    pass19__wanderer_survive:fullBeats(
      [['guard','walk'],['walk','crouch'],['guard','attack'],['crouch','guard'],['attack','crouch']],
      ['walk','guard'],['walk','guard'],['crouch','walk'],['crouch','guard'],['guard','crouch']),
    completion44__wanderer_bomber_44:fullBeats(
      [['walk','crouch'],['guard','walk'],['walk','guard'],['guard','crouch'],['walk','crouch']],
      ['crouch','walk'],['guard','attack'],['walk','guard'],['guard','walk'],['crouch','guard']),
    completion44__diamond_dogs_scout_44:fullBeats(
      [['guard','crouch'],['walk','guard'],['walk','guard'],['crouch','walk'],['attack','guard']],
      ['guard','walk'],['crouch','guard'],['walk','crouch'],['guard','crouch'],['crouch','guard']),
    // Envol. Keep each preparation and recovery distinct from the active pose.
    core__ninja_mg2:fullBeats(
      [['walk','crouch'],['crouch','guard'],['attack','walk'],['guard','walk'],['walk','crouch']],
      ['guard','crouch'],['walk','guard'],['crouch','attack'],['guard','crouch'],['crouch','walk']),
    core__crying_wolf:fullBeats(
      [['crouch','walk'],['walk','guard'],['guard','walk'],['walk','crouch'],['guard','attack']],
      ['guard','crouch'],['crouch','guard'],['walk','crouch'],['crouch','guard'],['guard','walk']),
    archive__elisa:fullBeats(
      [['guard','crouch'],['crouch','guard'],['attack','guard'],['walk','crouch'],['walk','attack']],
      ['crouch','walk'],['walk','guard'],['attack','crouch'],['crouch','walk'],['guard','walk']),
    npc53__elsie_frances_acid:fullBeats(
      [['walk','guard'],['guard','walk'],['walk','guard'],['guard','crouch'],['attack','walk']],
      ['walk','crouch'],['crouch','attack'],['attack','guard'],['guard','crouch'],['crouch','guard']),
    archive__gustava_heffner:fullBeats(
      [['walk','crouch'],['guard','walk'],['guard','walk'],['crouch','guard'],['attack','crouch']],
      ['walk','guard'],['walk','guard'],['crouch','walk'],['guard','crouch'],['guard','crouch']),
    roster51__pliskin_mgs2:fullBeats(
      [['guard','walk'],['walk','crouch'],['walk','guard'],['crouch','guard'],['guard','attack']],
      ['guard','crouch'],['attack','walk'],['walk','guard'],['crouch','guard'],['crouch','walk']),
    archive__ishmael:fullBeats(
      [['crouch','guard'],['walk','crouch'],['attack','walk'],['guard','walk'],['walk','crouch']],
      ['guard','crouch'],['walk','guard'],['crouch','walk'],['guard','walk'],['walk','guard']),
    archive__laughing_beauty:fullBeats(
      [['guard','walk'],['walk','guard'],['attack','guard'],['walk','crouch'],['attack','crouch']],
      ['crouch','guard'],['walk','guard'],['attack','crouch'],['guard','crouch'],['crouch','walk']),
    core__laughing_octopus:fullBeats(
      [['crouch','walk'],['guard','crouch'],['guard','attack'],['walk','guard'],['attack','crouch']],
      ['guard','walk'],['attack','guard'],['walk','guard'],['crouch','walk'],['walk','crouch']),
    archive__man_on_fire:fullBeats(
      [['walk','guard'],['crouch','walk'],['guard','walk'],['guard','crouch'],['crouch','attack']],
      ['guard','walk'],['attack','guard'],['walk','crouch'],['walk','crouch'],['crouch','guard']),
    roster50__otacon_mgs1:fullBeats(
      [['crouch','guard'],['guard','walk'],['guard','walk'],['walk','crouch'],['walk','crouch']],
      ['guard','crouch'],['attack','walk'],['crouch','attack'],['crouch','guard'],['walk','guard']),
    archive__raging_beauty:fullBeats(
      [['crouch','walk'],['walk','crouch'],['attack','guard'],['walk','guard'],['walk','crouch']],
      ['guard','walk'],['guard','attack'],['attack','guard'],['crouch','guard'],['guard','crouch']),
    archive__screaming_beauty:fullBeats(
      [['guard','crouch'],['crouch','guard'],['walk','attack'],['guard','walk'],['walk','guard']],
      ['walk','crouch'],['attack','guard'],['crouch','attack'],['guard','crouch'],['walk','guard']),
    npc53__tatyana_mgs3:fullBeats(
      [['guard','walk'],['crouch','walk'],['walk','guard'],['guard','crouch'],['walk','crouch']],
      ['walk','crouch'],['attack','guard'],['crouch','guard'],['guard','crouch'],['walk','guard']),
    core__raven:fullBeats(
      [['walk','guard'],['guard','crouch'],['attack','guard'],['crouch','walk'],['attack','walk']],
      ['guard','walk'],['crouch','guard'],['walk','guard'],['crouch','walk'],['walk','crouch']),
    // Brad braces before contact. His low stomp ends in a planted stance.
    core__bloody_brad:beats(['guard','crouch'],['crouch','walk'],['walk','guard'],['walk','guard'],['crouch','walk']),
    // The rolling chassis coils first on approach, then brakes low in reverse.
    completion__dwarf_gekko_mgs4:beats(['walk','guard'],['crouch','walk'],['crouch','guard'],['guard','crouch'],['crouch','walk']),
    // The Mk. II folds its mast while hidden and raises it to scan.
    completion__mk2_mgs4:beats(['guard','walk'],['walk','crouch'],['guard','walk'],['crouch','guard'],['walk','crouch']),
    // The prototype steps through a cut, loads low for the rise, then pulls back after deflection.
    archive__raiden_rising_proto:beats(['walk','guard'],['crouch','walk'],['walk','guard'],['crouch','walk'],['guard','crouch']),
    // Venom hits on Back, unlike Fox's counter. Brace after contact and step in on Forward.
    core__venom:beats(['guard','crouch'],['crouch','guard'],['walk','guard'],['crouch','walk'],['walk','crouch']),
    // Prepare a card from a step, settle low, then recover into a new hand.
    core__venus:beats(['guard','walk'],['crouch','guard'],['walk','crouch'],['guard','crouch'],['walk','guard']),
    // Amanda advances. Crying Beauty reaches forward and folds down.
    core__amanda_pw:beats(['walk','guard'],['guard','walk'],['crouch','walk'],['crouch','guard'],['guard','walk']),
    archive__crying_beauty:beats(['walk','crouch'],['walk','guard'],['guard','walk'],['guard','crouch'],['crouch','walk']),
    // Mei Ling checks her radar. The fugitive guards during the FOX counter.
    roster50__mei_mgs1:beats(['guard','crouch'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['walk','guard']),
    core__snake_mpo:beats(['crouch','guard'],['guard','walk'],['walk','guard'],['walk','crouch'],['crouch','walk']),
    // Naomi retreats after contact. Raven rises from a crouch before landing.
    roster50__naomi_mgs4:beats(['walk','crouch'],['walk','crouch'],['crouch','guard'],['guard','crouch'],['guard','crouch']),
    core__raging_raven:beats(['crouch','walk'],['walk','guard'],['crouch','guard'],['guard','crouch'],['guard','crouch']),
    // Mantis draws her arms back. In Gindra, Snake resets his stance after a roll.
    core__screaming_mantis:beats(['walk','crouch'],['crouch','walk'],['guard','crouch'],['walk','crouch'],['guard','walk']),
    core__snake_gb:beats(['guard','walk'],['walk','guard'],['walk','guard'],['guard','crouch'],['crouch','guard']),
    // The Fear stays low during camouflage. Cunningham braces on the platform.
    core__fear:beats(['crouch','guard'],['walk','guard'],['crouch','guard'],['guard','walk'],['walk','crouch']),
    core__cunningham:beats(['guard','crouch'],['walk','guard'],['guard','crouch'],['crouch','walk'],['crouch','walk']),
    // Fox parries, then steps away. Sunny uses three non-contact poses for all five simulations.
    core__fox:beats(['crouch','walk'],['guard','crouch'],['walk','guard'],['crouch','walk'],['walk','guard']),
    roster50__sunny_mgs4:beats(['crouch','walk'],['guard','walk'],['crouch','guard'],['guard','crouch'],['walk','crouch']),
    // Naomi studies her subject at close range. Nastasha stays under cover.
    roster50__naomi_mgs1:beats(['guard','walk'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['walk','guard']),
    roster50__nastasha_mgs1:beats(['guard','crouch'],['walk','crouch'],['crouch','guard'],['guard','crouch'],['guard','walk']),
    // Null closes quickly. Olga disappears low and rises behind her guard.
    core__null_mpo:beats(['crouch','walk'],['walk','guard'],['guard','walk'],['walk','crouch'],['crouch','guard']),
    core__olga_ninja:beats(['crouch','guard'],['walk','crouch'],['guard','walk'],['crouch','walk'],['guard','crouch']),
    // Otacon backs off after each check. Para-Medic steps back in to assist.
    roster50__otacon_mgs2:beats(['walk','crouch'],['walk','crouch'],['guard','crouch'],['guard','crouch'],['crouch','walk']),
    roster50__paramedic_mgs3:beats(['walk','guard'],['crouch','walk'],['crouch','guard'],['guard','crouch'],['walk','guard']),
    // Pyro braces low for a rush. Python pauses between bursts to cool down.
    core__pyro:beats(['crouch','walk'],['guard','walk'],['crouch','walk'],['walk','crouch'],['guard','crouch']),
    core__python_mpo:beats(['guard','crouch'],['crouch','walk'],['crouch','guard'],['guard','crouch'],['crouch','guard']),
    // Campbell leaves the cell cautiously, leads from the front at Zanzibar,
    core__campbell_mpo:beats(['crouch','guard'],['guard','walk'],['walk','crouch'],['crouch','guard'],['walk','crouch']),
    // then steps back to observe events in his later UN role.
    roster50__campbell_mg2:beats(['guard','walk'],['walk','guard'],['guard','walk'],['guard','crouch'],['walk','guard']),
    roster50__campbell_mgs4:beats(['guard','crouch'],['guard','walk'],['walk','guard'],['crouch','guard'],['guard','walk']),
    // SIGINT checks his equipment. Skull Face draws out each order.
    roster50__sigint_mgs3:beats(['walk','crouch'],['walk','guard'],['crouch','guard'],['guard','crouch'],['crouch','guard']),
    archive__skull_face:beats(['walk','crouch'],['crouch','walk'],['guard','crouch'],['guard','crouch'],['walk','guard']),
    // Hawk follows the return arc. The Fury launches from a crouch.
    core__hawk:beats(['walk','guard'],['guard','walk'],['crouch','walk'],['crouch','guard'],['guard','walk']),
    core__fury:beats(['crouch','guard'],['walk','guard'],['crouch','guard'],['crouch','walk'],['walk','crouch']),
    // Zadornov starts a second escape after an apparent pause.
    archive__zadornov:beats(['guard','walk'],['walk','crouch'],['walk','crouch'],['crouch','guard'],['crouch','walk']),
    // Fox closes bare-handed and brings his guard back up. Holly
    // checks her cover before committing to a step out of concealment.
    core__fox_mg2:beats(['walk','guard'],['walk','guard'],['crouch','guard'],['crouch','walk'],['walk','guard']),
    archive__holly_white:beats(['guard','walk'],['guard','walk'],['crouch','walk'],['guard','crouch'],['crouch','guard']),
    // Raikov straightens after each command. Leone braces behind his
    // shield, including when advancing or changing his hand.
    core__raikov_mgs3:beats(['guard','walk'],['guard','walk'],['walk','guard'],['crouch','guard'],['guard','crouch']),
    core__leone:beats(['guard','crouch'],['guard','walk'],['walk','crouch'],['crouch','walk'],['guard','walk']),
    // Zero gives orders from a measured stance. Mei Ling plants a foot
    // on the deck and recovers her balance after the signal.
    roster50__zero_mgs3:beats(['guard','crouch'],['walk','guard'],['guard','walk'],['crouch','guard'],['guard','walk']),
    roster50__meiling_mgs4:beats(['walk','crouch'],['guard','walk'],['walk','guard'],['guard','crouch'],['walk','guard']),
    // The Prague resistance moves under cover. Chris stops to check
    // behind her. Drebin draws back and checks his stock between steps.
    archive__big_mama:beats(['walk','guard'],['guard','walk'],['walk','crouch'],['crouch','guard'],['guard','walk']),
    core__chris_jenner:beats(['crouch','guard'],['walk','guard'],['guard','walk'],['guard','crouch'],['crouch','walk']),
    archive__drebin:beats(['guard','walk'],['walk','guard'],['walk','guard'],['crouch','guard'],['walk','crouch']),
    // Ed alternates observation and cover. Emma takes a short step away
    // after working on the terminal. Gene waits, then closes the distance.
    core__ed_mgs4:beats(['guard','crouch'],['guard','crouch'],['crouch','walk'],['guard','crouch'],['guard','walk']),
    roster50__emma_mgs2:beats(['crouch','walk'],['crouch','walk'],['guard','crouch'],['crouch','guard'],['guard','crouch']),
    core__gene:beats(['guard','walk'],['walk','guard'],['crouch','walk'],['walk','crouch'],['walk','guard']),
    // Akiba checks his balance before committing. Raiden holds low,
    // then steps forward to cover Snake. These are their 2014 incarnations.
    core__johnny_mgs4:beats(['guard','crouch'],['guard','walk'],['walk','guard'],['crouch','guard'],['walk','crouch']),
    core__raiden_mgs4:beats(['crouch','guard'],['walk','crouch'],['guard','crouch'],['crouch','walk'],['guard','walk']),
    // Snake pauses to plan a play. Solidus carries the stride of his suit.
    core__snake_acid:beats(['guard','walk'],['walk','guard'],['crouch','walk'],['guard','crouch'],['guard','crouch']),
    core__solidus:beats(['walk','guard'],['guard','walk'],['crouch','guard'],['walk','crouch'],['walk','crouch']),
    // Quiet alternates still observation and a sudden change of support.
    core__quiet:beats(['crouch','walk'],['guard','walk'],['walk','crouch'],['crouch','guard'],['guard','crouch']),
    // Sam stops to challenge his opponent. Raiden builds momentum on the move.
    core__sam:beats(['guard','walk'],['crouch','guard'],['walk','crouch'],['crouch','walk'],['guard','crouch']),
    core__raiden:beats(['walk','guard'],['crouch','walk'],['walk','crouch'],['walk','crouch'],['crouch','walk']),
    core__eva_mgs3:beats(['guard','crouch'],['walk','guard'],['walk','guard'],['guard','crouch'],['crouch','walk']),
    // Fortune holds her ground. Liquid Ocelot closes the distance, then boxes.
    core__fortune:beats(['guard','crouch'],['crouch','walk'],['walk','crouch'],['guard','crouch'],['crouch','guard']),
    core__liquid_ocelot:beats(['guard','walk'],['walk','guard'],['walk','guard'],['crouch','walk'],['crouch','guard']),
    // Otacon returns to his controls, Vamp rises from a low coiled stance.
    roster50__otacon_mgs4:beats(['crouch','guard'],['walk','crouch'],['crouch','guard'],['guard','crouch'],['walk','guard']),
    core__vamp_mgs4:beats(['crouch','walk'],['guard','walk'],['walk','crouch'],['walk','guard'],['crouch','guard']),
    core__monsoon:beats(['walk','crouch'],['guard','walk'],['crouch','guard'],['walk','crouch'],['crouch','walk']),
    // A defensive simulation. No offensive pose for Paz's five signatures.
    archive__paz:beats(['walk','crouch'],['guard','walk'],['crouch','guard'],['guard','crouch'],['crouch','walk'])
  };
  // The early sheets already own their contacts. Each pair adds only the
  // approach and return, in the same order as fullBeats (five basics,
  // then the five signatures). Reuse an incarnation's existing signatures
  // where available. Never infer a rhythm from the costume or family.
  const earlySteps={
    // The sniper settles low, Mistral turns through her guard, Armstrong
    // starts from a brace. The four Ocelots keep separate draw patterns.
    core__wolf:'cg wc gw wg wc gc cg wc gc cw',
    core__raiden_mgs2:'gw cg wg wc cw wg gw gw cg gc',
    core__mistral:'wg cw ga wc wc gw ag wg cw cg',
    core__armstrong:'gw gc gw wg wc cg wc gw cw cw',
    core__kaz_pw:'wg cw wg gc cw gw wg cg gc wc',
    core__solid:'gc cw wg wg wc cg gw gw cg wc',
    core__viper:'gc wg wg cw gw gw gw cg gc wg',
    core__vamp:'cw wc gw gw cw wg wg cg gw gc',
    core__snake:'gw cg aw wg wc gc gw wc cw cw',
    core__boss:'gc cg gw wc wc gw cw wg cw cg',
    core__ocelot:'wg gw ag wc wc cw wg gc cw cg',
    core__meryl_mgs4:'wg gc wg cw cw gw gw wc gc cg',
    core__meryl_mgs1:'wc cg gw wg wc gw wg cg cg gc',
    core__snake_mgs2:'cw gc wg wg cw cg ag wc gw gw',
    core__sundowner:'gw wc wg gc cw wg cw cw wc cg',
    core__ocelot_mgs2:'gc wc gw wg cw gw wg gc wc cg',
    core__olga_mgs2:'wg cg wg gw cw wc gw wg cg gc',
    core__mantis:'gc cw wg gw cw wg gw cg wc cg',
    core__ocelot_mgs1:'gw wg gw wc cw cg wg cg wc gc',
    core__pain:'gc cw gw wg wg cg wc gw cg wc',
    core__ocelot_mgsv:'gw cg wg wg wc wc gw gc cw cw',
    core__end:'cg cw gw gc cw wg wc ag wg wc',
    core__volgin:'gc cg wg cw cw gw cw wc wc wg',
    core__liquid:'wg cw gw wc cw cg wg gw wc gc',
    core__teliko:'gw wc wg wg cw cw gw gc gc cg',
    // Vestiaire through Flux already have all five signature transitions.
    core__solidus:'gw cw wg cg cw',
    core__monsoon:'gw cg gw wc cw',
    core__sam:'wg cw gw wc wc',
    core__fortune:'gw wc wg cg wc',
    core__liquid_ocelot:'wg gc gw cw cw',
    archive__paz:'wg cw wg gc cw',
    archive__crying_beauty:'cw cg gw wg wg',
    core__raging_raven:'cw wc gw wg cw',
    core__screaming_mantis:'gc cw wg wg cw',
    core__venus:'gw wc gw wg wg',
    core__raiden:'wg cw wg gc cw',
    core__eva_mgs3:'gw wc gw cg cw',
    roster50__otacon_mgs4:'gw cg wg wc wc',
    core__vamp_mgs4:'cw gc wg wg cw',
    core__johnny_mgs4:'wc cg gw gw wc',
    core__raiden_mgs4:'gc cw gw wg wc',
    core__snake_acid:'gw cw wg wg cw',
    core__quiet:'cw wc wg wg cw',
    archive__big_mama:'wg cg gw gw wc',
    core__chris_jenner:'gw wc gw wg cw',
    archive__drebin:'gw cw wg gc cw',
    core__ed_mgs4:'gw cg gw wc wc',
    roster50__emma_mgs2:'gc cg wg wg wc',
    core__gene:'gw cg gw wc cw',
    core__fox_mg2:'wg cw gw wc cw',
    archive__holly_white:'gw wc wg wg cw',
    core__raikov_mgs3:'wg cw wg gc wc',
    core__leone:'gc wc gw wg wc',
    roster50__zero_mgs3:'gw cg gw wc wc',
    roster50__meiling_mgs4:'wg cg wg gw cw',
    roster50__naomi_mgs1:'gw cw gw gc wc',
    roster50__nastasha_mgs1:'gc cw wg wg wc',
    core__null_mpo:'cw gc wg wg gw',
    core__olga_ninja:'cg wc gw wg wc',
    roster50__otacon_mgs2:'wc cg wg wg cw',
    roster50__paramedic_mgs3:'wg cw gw gc cw',
    core__pyro:'cg wg wg wc cw',
    core__python_mpo:'gc cw wg wg cw',
    core__campbell_mpo:'cg cw gw wg wc',
    roster50__campbell_mg2:'gw cg wg wc cw',
    roster50__campbell_mgs4:'gc cw gw wg wc',
    roster50__sigint_mgs3:'cw cg wg wg wc',
    archive__skull_face:'gw cw wg wg wc',
    core__hawk:'wg gc gw cw wc',
    core__fury:'cw wc wg wg wc',
    archive__zadornov:'gw wc gw cg wc',
    core__amanda_pw:'wg cw wg gc cw',
    roster50__mei_mgs1:'wg cw gw gc wc',
    core__snake_mpo:'gw cg gw wc cw',
    roster50__naomi_mgs4:'gc cw gw wg cw',
    core__snake_gb:'gw cw wg wg wc',
    core__fear:'cw cg gw wg wc',
    core__cunningham:'gw wc wg cg cw',
    core__fox:'gw cg gw wc cw',
    roster50__sunny_mgs4:'cw cg gw wg wc',
    core__venom:'gw cw wg wg wc',
    core__bloody_brad:'wg cg wg gw wc',
    completion__dwarf_gekko_mgs4:'cw gc wg wg wc',
    completion__mk2_mgs4:'gw cg wg wc cw',
    archive__raiden_rising_proto:'gw cg wg wc wc'
  };
  function earlyBeats(sprite) {
    const {uid}=sprite;
    const inherited=versusBeats[uid] || fighterScores.get(uid)?.versusBeats;
    const result={};
    if (inherited) {
      for (const [slot,beat] of Object.entries(inherited)) result[slot]={...beat};
    }
    const pairs=earlySteps[uid];
    if (pairs) {
      const steps=pairs.split(' ').map(([a,b])=>[hordePoses[a],hordePoses[b]]);
      Object.assign(result,transitions(['light','heavy','low','throw','utility'],steps));
      if (steps.length===10) Object.assign(result,beats(...steps.slice(5)));
    }
    // The VR training outfit steps back and guards, while the MGS4
    // portrait holds a high guard. Their later sheets contact lower.
    if (uid==='archive__raiden_vr') {
      result.specialBack={startup:'crouch',recovery:'guard'};
      result.utility={startup:'walk',recovery:'crouch'};
    } else if (uid==='archive__screaming_beauty') {
      result.utility={startup:'walk',recovery:'crouch'};
    }
    return result;
  }
  // An optional second sheet belongs to one exact revision of the base drawings.
  // Leave the entire base set usable if this extension is incomplete or stale.
  const techniqueSlots=['light','heavy','special','specialDown','super','specialBack'];
  function attachTechniques(sprite,id,index,baseSHA) {
    if (!(index>=444 && index<=450 || index>=497 && index<=501)) return;
    if (!Array.isArray(root.CQC_ECLAT_ACTIONS)) return;
    const matches=root.CQC_ECLAT_ACTIONS.filter(r=>r?.uid===sprite.uid && r.id===id);
    if (matches.length!==1 || matches[0].sourceSHA256!==baseSHA) return;
    const {sheet}=matches[0];
    if (sheet?.file!=='assets/wardrobe-archive/techniques-'+index+'.png' ||
        sheet.width!==1536 || sheet.height!==1024) return;
    const frames=readCells(sheet,baseSHA,techniqueSlots);
    if (!frames) return;
    if (sprite.oppositeActions) for (const frame of Object.values(frames)) frame.reflected=true;
    sprite.techniqueFrames=frames;
    sprite.sourceFrameHeights[sheet.file]=sheet.standingHeight;
    sprite.review.limits.push('Six gestes de duel supplémentaires, réfléchis à gauche.');
  }
  function supplement(entry,id) {
    if (!entry) return entry;
    if (entry.coverage!=='static-pose') return restoreCells(entry,id);
    const outfit=outfits.get(entry.uid+':'+id);
    // Two TGS and three Insigne sheets face left. Reflect the
    // whole sequence for player one, keeping the native rest and its pivot.
    const leftNative=[945,946,1394,1403,1406].includes(outfit?.index);
    if (entry.facing!==(leftNative ? -1 : 1)) return entry;
    const target=outfit || additions.get(entry.uid);
    const catalog=!outfit ? root.CQC_SOMMET_ACTIONS :
      outfit.index<44 ? root.CQC_CIMES_ACTIONS :
      outfit.index<74 ? root.CQC_ASCENSION_ACTIONS :
      outfit.index<99 ? root.CQC_CRETE_ACTIONS :
      outfit.index<148 ? root.CQC_FRONT_ACTIONS :
      outfit.directional ? root.CQC_VESTIAIRE_ACTIONS :
      outfit.index<203 ? root.CQC_ELAN_ACTIONS :
      outfit.index<236 ? root.CQC_CAP_ACTIONS :
      outfit.index<266 ? root.CQC_RIVE_ACTIONS :
      outfit.index<296 ? root.CQC_ARC_ACTIONS :
      outfit.index<376 ? root.CQC_DELTA_ACTIONS :
      outfit.index<482 ? root.CQC_ONDE_ACTIONS :
      outfit.index<502 ? root.CQC_FLUX_ACTIONS :
      outfit.index<622 ? root.CQC_PRISME_ACTIONS :
      outfit.index<634 ? root.CQC_SILLAGE_ACTIONS :
      outfit.index<646 ? root.CQC_RESSAC_ACTIONS :
      outfit.index<670 ? root.CQC_BALISE_ACTIONS :
      outfit.index<718 ? root.CQC_VIGIE_ACTIONS :
      outfit.index<784 ? root.CQC_PHARE_ACTIONS :
      outfit.index<834 ? root.CQC_ESSOR_ACTIONS :
      outfit.index<939 ? root.CQC_ENVOL_ACTIONS :
      outfit.index<966 ? root.CQC_BASTION_ACTIONS :
      outfit.index<998 ? root.CQC_RELAIS_ACTIONS :
      outfit.index<1016 ? root.CQC_BINOME_ACTIONS :
      outfit.index<1064 ? root.CQC_ESCALE_ACTIONS :
      outfit.index<1190 ? root.CQC_ESSAIM_ACTIONS :
      outfit.index<1380 ? root.CQC_HORDE_ACTIONS :
      outfit.index<1582 ? root.CQC_INSIGNE_ACTIONS :
      outfit.index<1772 ? root.CQC_ARMATURE_ACTIONS :
      outfit.index<1963 ? root.CQC_SOIREE_ACTIONS :
      outfit.index<2152 ? root.CQC_FURRY_ACTIONS :
      outfit.index<2339 ? root.CQC_RETRO_ACTIONS : root.CQC_DITE_ACTIONS;
    if (!target || (!outfit && target.id!==id) || !Array.isArray(catalog)) return entry;
    const file='assets/wardrobe-archive/releve-actions-'+String(target.index).padStart(3,'0')+'.png';
    const cached=extras.get(entry);
    if (cached) return cached.archiveActionFrame?.file===file ? cached : entry;
    const rows=catalog.filter(r=>r?.uid===entry.uid && r.id===id);
    if (rows.length!==1) return entry;
    const {source,sourceSHA256,sourceRect,oppositeSource,oppositeSHA256,oppositeSourceRect,sheet,oppositeSheet}=rows[0];
    const paired=outfit ? outfit.paired : target.index<=27;
    if (outfit?.index>=1380 && (!outfit.track || oppositeSheet || rows[0].sourceFacing!==entry.facing)) return entry;
    if ((rows[0].sourceFacing ?? 1)!==entry.facing || sheet?.file!==file ||
        sheet.width!==1536 || sheet.height!==1024 ||
        !idleMatches(entry.actions?.idle,source,sourceSHA256,sourceRect,outfit) ||
        (paired ? entry.mirror===true ||
          !idleMatches(entry.oppositeActions?.idle,oppositeSource,oppositeSHA256,oppositeSourceRect,outfit) :
          !entry.mirror || entry.oppositeActions || oppositeSource || oppositeSHA256 || oppositeSourceRect)) return entry;
    const copy={...entry,actions:{...entry.actions},review:{...entry.review}};
    if (!attachCells(copy,sheet,source,sourceSHA256)) return entry;
    if (outfit?.index>=2152 && outfit.index<=2338) copy.renderStyle='pixel';
    // This batch has independently drawn left-hand poses. Require the complete
    // second sheet before using either side, retaining the historical idle.
    let opposite;
    if (outfit?.directional) {
      if (oppositeSheet?.file!==file.replace(/\.png$/,'-left.png') ||
          oppositeSheet.sha256===sheet.sha256 ||
          oppositeSheet.width!==1536 || oppositeSheet.height!==1024) return entry;
      opposite={actions:{},baseFrameHeight:entry.baseFrameHeight,sourceFrameHeights:copy.sourceFrameHeights};
      if (!attachCells(opposite,oppositeSheet,source,sourceSHA256)) return entry;
      copy.sourceFrameHeights=opposite.sourceFrameHeights;
    }
    copy.actionMap=contactPoses(entry.uid);
    // Only the seven Envol outfits use a low utility pose. The earlier
    // MGS4 next-gen drawing holds its guard through the same cue.
    if(entry.uid==='archive__screaming_beauty' && outfit?.index>=918 && outfit.index<=924)
      copy.actionMap.utility='crouch';
    if (entry.uid==='archive__captain' && outfit?.index>=939 && outfit.index<=965) {
      copy.actionMap.specialBack='crouch';
      copy.actionMap.utility='crouch';
    }
    // Null braces low after guarding. His selection score combines G and u.
    if(entry.uid==='core__null_mpo' && outfit?.index>=306 && outfit.index<=310)
      copy.actionMap.utility='crouch';
    // The historical epilogue portrait is a hospital bed. Keep it in
    // the gallery, but return to the standing silhouette between moves.
    if (outfit?.index===214 && entry.uid==='core__raiden_mgs4' && id==='official--epilogue-human-shell') {
      copy.combatRest={file:'assets/wardrobe-archive/epilogue-standing.png',
        sha256:'18dbfc34934dce74fb6e75a852e804b84fef6bea94d7ad067993c5f9b17bffc3',
        rect:[0,0,1024,1536],pivot:[505/1024,1495/1536]};
      copy.sourceFrameHeights={...copy.sourceFrameHeights,[copy.combatRest.file]:1470};
    }
    if (target.index<=501) copy.versusBeats=earlyBeats(copy);
    else if (target.index<=1189) copy.versusBeats=versusBeats[entry.uid];
    if (outfit?.track) {
      copy.actionMap={...outfit.track.actionMap};
      copy.versusBeats=Object.fromEntries(hordeSlots.map(k=>[k,{...outfit.track.versusBeats[k]}]));
    }
    if (opposite) {
      // Three older costumes have only one rest drawing. Its existing left
      // reflection stays exact; none of the twelve new action drawings reflect.
      const idle=entry.oppositeActions?.idle || {...entry.actions.idle,
        frames:entry.actions.idle.frames.map(frame=>({...frame,reflected:true}))};
      copy.oppositeActions={idle,...opposite.actions};
      copy.archiveOppositeActionFrame=opposite.archiveActionFrame;
      copy.mirror=false;
      if (typeof rows[0].incarnation==='string' && rows[0].incarnation.trim())
        copy.incarnation=rows[0].incarnation;
      copy.anatomy={...rows[0].anatomy};
      copy.directionalReview={...rows[0].directionalReview};
    } else if (paired) {
      copy.oppositeActions={...entry.oppositeActions};
      for (const name of sheetActions) {
        const clip=copy.actions[name];
        copy.oppositeActions[name]={...clip,frames:[{...clip.frames[0],reflected:true}]};
      }
    }
    copy.review.limits=opposite ? [paired ?
      'Deux repos natifs conservés. Six poses distinctes par direction, sans reflet des actions.' :
      'Repos historique et son reflet conservés. Six poses distinctes par direction, sans reflet des actions.',
      'Une image par pose. Les gestes sont adaptés au duel 2D ; fidélité graphique absolue non certifiée.'] :
      [paired?'Deux repos natifs. Six poses à droite avec reflet à gauche.':
        leftNative?'Un repos et six poses à gauche avec reflet à droite.':
        'Un repos et six poses à droite avec reflet à gauche.'];
    attachTechniques(copy,id,outfit?.index,sheet.sha256);
    extras.set(entry,copy);
    return copy;
  }
  function contactPoses(uid) {
    const special={
      pass19__gekko_mgr:{specialForward:'attack'},
      pass19__gekko_missile_mgs4:{utility:'crouch'},
      pass19__dwarf_gekko_trenchcoat_mgs4:{specialBack:'crouch'},
      completion__mk3_mgs4:{specialDown:'guard',specialForward:'crouch',utility:'crouch'},
      pass19__fenrir_mgr:{specialDown:'guard',utility:'crouch'},
      pass19__hammerhead_mgr:{specialDown:'attack'},
      pass19__slider_mgr:{specialForward:'attack'},
      core__khamsin:{specialDown:'guard',specialBack:'attack',utility:'crouch'},
      npc53__arthropod_pod_pw:{specialBack:'guard',utility:'crouch'},
      npc53__avian_pod_pw:{specialBack:'guard'},
      npc53__mammal_pod_pw:{specialBack:'guard',utility:'crouch'},
      npc53__reptile_pod_pw:{specialBack:'guard'},
      npc53__al_ai_mgs4:{specialBack:'guard'},
      npc53__gw_ai_mgs4:{specialBack:'guard'},
      npc53__jd_ai_mgs4:{specialDown:'guard',specialBack:'guard',utility:'crouch'},
      npc53__tj_ai_mgs4:{specialBack:'guard',utility:'crouch'},
      npc53__tr_ai_mgs4:{specialBack:'guard',utility:'crouch'},
      pass40__raiden_r00:{specialDown:'guard',specialBack:'crouch',utility:'crouch'},
      archive__chris_survive:{specialDown:'guard',utility:'crouch'},
      archive__dan_survive:{specialForward:'attack',specialBack:'crouch'},
      archive__nicholas_survive:{specialForward:'attack',specialBack:'crouch'},
      archive__goodluck:{specialDown:'guard'},
      npc53__enrique_survive:{specialDown:'guard'},
      npc53__joseph_gruen_survive:{specialForward:'attack'},
      npc53__chloe_dubois_survive:{specialDown:'guard',utility:'crouch'},
      archive__ddog:{specialDown:'attack',specialForward:'guard',utility:'crouch'},
      archive__snake_tts:{specialDown:'attack',specialForward:'attack',specialBack:'crouch'},
      completion44__gurlukovich_merc_44:{specialForward:'attack'},
      archive__raiden_vr:{specialDown:'attack',specialForward:'attack',specialBack:'guard',utility:'crouch'},
      completion44__saintlogic_guard_44:{specialForward:'guard'},
      core__snake_mg2:{specialForward:'attack',utility:'crouch'},
      // Doktor bends over the controls after bracing during deselection.
      roster50__granin_mgs3:{specialDown:'guard'},
      roster50__doktor_mgr:{specialDown:'guard',utility:'crouch'},
      roster50__madnar_mg2:{specialDown:'guard'},
      roster50__sokolov_mgs3:{specialDown:'guard'},
      roster50__cecile_pw:{specialDown:'guard'},
      archive__coldman:{specialDown:'guard'},
      roster50__miller_mg2:{specialDown:'attack',specialForward:'attack',specialBack:'guard'},
      roster50__strangelove_pw:{specialDown:'guard'},
      archive__seth:{specialDown:'guard',specialForward:'attack',specialBack:'crouch'},
      archive__golab:{specialForward:'guard',specialBack:'guard'},
      completion__wiseman_acid2:{specialDown:'guard'},
      completion__gary_murray:{specialForward:'attack'},
      archive__johnny_mgs1:{specialForward:'attack'},
      roster50__campbell_mgs1:{specialForward:'attack'},
      roster50__rose_mgs2:{specialDown:'guard'},
      roster50__rose_mgs4:{specialDown:'guard'},
      completion44__gru_heavy_44:{specialDown:'attack',specialForward:'crouch',specialBack:'guard'},
      archive__haven_trooper:{specialForward:'attack'},
      completion44__pieuvre_armement_pmc_44:{specialForward:'crouch',super:'crouch'},
      completion44__xof_trooper_44:{specialForward:'attack'},
      completion44__navy_seal_44:{specialDown:'guard'},
      archive__scott_dolph:{specialForward:'attack'},
      roster50__ames_mgs2:{specialForward:'attack'},
      core__shotmaker:{specialForward:'attack'},
      core__machinegun_kid:{specialForward:'attack'},
      core__firetrooper:{specialBack:'guard'},
      core__snake_mg1:{specialForward:'attack'},
      core__runner_mg2:{special:'walk',specialForward:'attack',specialBack:'guard'},
      core__redblaster_mg2:{specialForward:'attack'},
      core__jungle_evil:{specialForward:'attack',specialBack:'crouch'},
      archive__snake_acid_mobile:{specialForward:'guard'},
      core__clown:{specialForward:'guard',specialBack:'guard'},
      archive__lucy_acid2:{specialDown:'guard'},
      roster51__mantis_tts:{specialDown:'guard',specialBack:'guard'},
      archive__chico_pw:{specialDown:'guard'},
      pass19__dwarf_gekko_humanoid_mgr:{specialForward:'attack'},
      archive__eli:{specialForward:'attack',specialBack:'guard'},
      core__owl:{special:'crouch',specialDown:'attack',specialForward:'crouch',utility:'crouch'},
      npc53__paz_gz:{special:'guard',super:'guard'},
      npc53__paz_phantom_tpp:{specialBack:'guard'},
      roster51__galvez_pw:{specialDown:'guard',specialForward:'attack',utility:'crouch'},
      core__skull_armor:{specialDown:'guard',specialForward:'attack',utility:'crouch'},
      roster50__sunny_mgr:{special:'guard',super:'guard',utility:'crouch'},
      archive__tretij:{specialBack:'guard',utility:'crouch'},
      completion44__armored_wanderer_44:{specialDown:'guard',specialForward:'attack',specialBack:'crouch'},
      pass19__big_mouth_survive:{specialForward:'attack'},
      pass19__crawler_survive:{specialForward:'attack',utility:'crouch'},
      pass19__frostbite_survive:{special:'guard',specialForward:'attack',utility:'crouch'},
      pass19__mortar_survive:{specialForward:'attack',utility:'crouch'},
      pass19__tracker_survive:{specialForward:'attack',utility:'crouch'},
      pass19__wanderer_survive:{specialForward:'attack'},
      completion44__wanderer_bomber_44:{specialForward:'attack',specialBack:'crouch'},
      core__ninja_mg2:{specialDown:'attack'},
      archive__elisa:{specialBack:'guard'},
      npc53__elsie_frances_acid:{specialDown:'guard',utility:'crouch'},
      archive__gustava_heffner:{specialForward:'attack'},
      roster51__pliskin_mgs2:{specialForward:'attack',utility:'crouch'},
      archive__ishmael:{specialForward:'attack',specialBack:'crouch'},
      archive__man_on_fire:{specialForward:'attack',specialBack:'guard'},
      roster50__otacon_mgs1:{specialDown:'guard'},
      npc53__tatyana_mgs3:{specialForward:'attack'},
      core__raven:{specialDown:'attack',specialForward:'crouch',specialBack:'guard'},
      roster50__johnson_mgs2:{specialDown:'guard'},
      core__bloody_brad:{specialDown:'guard',specialForward:'attack',specialBack:'crouch'},
      completion__dwarf_gekko_mgs4:{specialDown:'guard'},
      completion__mk2_mgs4:{specialDown:'guard',specialForward:'crouch'},
      archive__raiden_rising_proto:{specialDown:'attack',specialForward:'crouch',specialBack:'guard'},
      core__venom:{specialDown:'attack',specialForward:'attack',specialBack:'attack'},
      core__amanda_pw:{specialForward:'attack'},
      roster50__mei_mgs1:{specialDown:'guard'},
      core__snake_mpo:{specialForward:'attack',specialBack:'guard'},
      roster50__naomi_mgs4:{specialDown:'guard'},
      core__snake_gb:{specialForward:'attack'},
      core__fear:{specialBack:'crouch'},
      core__cunningham:{specialDown:'attack',specialBack:'guard'},
      core__fox:{specialDown:'attack',specialForward:'crouch',specialBack:'guard'},
      roster50__sunny_mgs4:{special:'guard',super:'guard'},
      roster50__naomi_mgs1:{specialDown:'guard'},
      roster50__nastasha_mgs1:{specialDown:'guard'},
      core__null_mpo:{specialDown:'attack',specialForward:'attack',specialBack:'guard'},
      core__olga_ninja:{specialDown:'attack',specialForward:'crouch',specialBack:'guard'},
      roster50__otacon_mgs2:{specialDown:'guard'},
      roster50__paramedic_mgs3:{specialDown:'guard'},
      core__pyro:{specialForward:'attack',specialBack:'guard'},
      core__python_mpo:{specialDown:'guard',specialForward:'attack'},
      core__campbell_mpo:{specialForward:'attack'},
      roster50__campbell_mg2:{specialForward:'attack'},
      roster50__campbell_mgs4:{specialForward:'attack'},
      roster50__sigint_mgs3:{specialForward:'attack'},
      archive__skull_face:{special:'guard',specialDown:'guard',specialForward:'attack'},
      core__hawk:{specialDown:'attack',specialForward:'attack'},
      core__fury:{specialBack:'guard'},
      archive__zadornov:{specialDown:'attack',specialForward:'attack'},
      core__fox_mg2:{specialForward:'attack',specialBack:'guard'},
      archive__holly_white:{specialForward:'attack'},
      core__raikov_mgs3:{specialForward:'attack'},
      core__leone:{specialForward:'guard',specialBack:'guard'},
      roster50__zero_mgs3:{specialForward:'attack'},
      roster50__meiling_mgs4:{specialForward:'attack'},
      archive__big_mama:{specialForward:'attack'},
      core__chris_jenner:{specialForward:'attack'},
      archive__drebin:{specialForward:'attack'},
      core__ed_mgs4:{specialDown:'walk',specialForward:'guard'},
      roster50__emma_mgs2:{specialDown:'guard'},
      core__gene:{specialDown:'attack',specialForward:'attack',specialBack:'guard'},
      core__johnny_mgs4:{specialForward:'attack'},
      core__raiden_mgs4:{specialDown:'attack',specialBack:'guard'},
      core__snake_acid:{specialForward:'guard'},
      core__solidus:{specialBack:'guard'},
      core__quiet:{specialForward:'guard'},
      // Sam pauses to invite a challenge. Raiden advances, then engages
      // his mode from guard. Keep those different timings on every outfit.
      core__sam:{specialDown:'attack',specialForward:'guard',specialBack:'guard'},
      core__raiden:{specialDown:'attack',specialForward:'attack',specialBack:'guard',super:'guard'},
      core__eva_mgs3:{specialForward:'attack'},
      core__fortune:{specialDown:'guard',specialForward:'guard'},
      core__liquid_ocelot:{specialForward:'attack',specialBack:'guard'},
      roster50__otacon_mgs4:{specialDown:'guard'},
      core__vamp_mgs4:{specialForward:'attack',specialBack:'crouch'},
      core__monsoon:{specialDown:'attack',specialBack:'guard'},
      // In the Peace Walker simulation Paz watches, retreats and recovers.
      archive__paz:{special:'guard',super:'guard'},
      // A low placement is not the same gesture as a forward tripwire.
      core__viper:{specialForward:'attack',utility:'crouch',super:'crouch'},
      core__mistral:{specialForward:'crouch',specialBack:'guard'},
      core__ocelot:{specialBack:'guard'},
      core__ocelot_mgsv:{specialBack:'guard'},
      // Observe from guard, then settle low to hide or recover.
      core__end:{specialDown:'guard',specialForward:'crouch',specialBack:'crouch'},
      core__volgin:{specialDown:'guard',specialForward:'attack',specialBack:'guard'},
      core__kaz_pw:{specialForward:'attack'},
      core__liquid:{specialForward:'attack',specialBack:'guard'},
      core__meryl_mgs4:{specialForward:'attack'},
      core__teliko:{specialForward:'attack'},
      core__boss:{specialDown:'attack',specialForward:'attack',specialBack:'guard'},
      core__raiden_mgs2:{specialForward:'attack'},
      core__olga_mgs2:{specialForward:'attack'},
      core__mantis:{specialBack:'guard'},
      core__ocelot_mgs1:{specialBack:'guard'},
      core__wolf:{specialDown:'walk',specialForward:'guard'},
      // His selection starts with the swarm recall, then raises the guard.
      core__pain:{specialDown:'guard',specialForward:'attack',utility:'crouch'},
      core__snake:{specialForward:'attack',specialBack:'guard'},
      core__ocelot_mgs2:{specialBack:'guard'},
      core__armstrong:{specialDown:'guard',specialForward:'crouch',specialBack:'guard'},
      core__vamp:{specialForward:'attack',specialBack:'crouch'},
      core__meryl_mgs1:{specialForward:'attack'},
      core__solid:{specialForward:'attack'},
      core__snake_mgs2:{specialForward:'attack',specialBack:'crouch'},
      core__sundowner:{specialForward:'attack',specialBack:'guard',specialDown:'guard'},
      archive__crying_beauty:{specialForward:'crouch',utility:'crouch'},
      core__crying_wolf:{specialDown:'attack',specialForward:'guard',utility:'crouch'},
      core__laughing_octopus:{specialForward:'crouch',specialBack:'guard'},
      core__raging_raven:{specialDown:'attack'},
      core__screaming_mantis:{special:'guard',specialDown:'guard',specialBack:'guard'},
      oc__parallaxe:{special:'crouch',specialForward:'attack'},
      core__venus:{specialDown:'attack',specialForward:'guard',utility:'crouch'},
      completion44__diamond_dogs_scout_44:{specialDown:'walk',specialForward:'guard',utility:'crouch'},
      archive__xof_hospital_1984:{specialForward:'attack',utility:'crouch'}
    };
    // A quick step, retreat and preparation should not look like the attack.
    return {
      light:'attack',heavy:'attack',low:'crouch',throw:'attack',
      special:'attack',specialDown:'crouch',specialForward:'walk',specialBack:'walk',
      super:'attack',utility:'guard',...special[uid]
    };
  }
  function addActionSheet(sprite, row, choice) {
    if (row.origin !== 'invented' || sprite.facing !== 1 || !sprite.mirror) return;
    const sheet = actionSheetFor(row,choice);
    if (!attachCells(sprite,sheet,row.file,row.sha256)) return;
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
    sprite.versusBeats=earlyBeats(sprite);
    sprite.review.limits = ['Repos et six poses distinctes à droite, reflet à gauche. Une image par pose.'];
  }
  // Keep the fighter's own contact and timing. When two commands use the
  // same three drawings, vary only the wind-up or the return. A rest is
  // available for the few scores with more than six strikes.
  function ageScore(uid) {
    const track=fighterScores.get(uid);
    const actionMap=track ? {...track.actionMap} : contactPoses(uid);
    const beats=track ? {...track.versusBeats} : earlyBeats({uid});
    if (uid==='archive__captain') Object.assign(actionMap,{specialBack:'crouch',utility:'crouch'});
    if (uid==='core__null_mpo') actionMap.utility='crouch';
    if (uid==='archive__raiden_vr') Object.assign(actionMap,{specialBack:'walk',utility:'guard'});
    const used=new Set(), repeated=[];
    for (const slot of hordeSlots) {
      const beat=beats[slot];
      if (!beat) return;
      const triplet=[beat.startup,actionMap[slot],beat.recovery];
      if (new Set(triplet).size!==3 || !triplet.every(pose=>sheetActions.includes(pose))) return;
      const key=triplet.join();
      if (used.has(key)) repeated.push(slot);
      used.add(key);
    }
    for (const slot of repeated) {
      const contact=actionMap[slot], {startup,recovery}=beats[slot];
      const ready=['guard','walk','crouch'].filter(pose=>pose!==contact);
      const pairs=[
        ...ready.map(end=>[startup,end]), ...ready.map(start=>[start,recovery]),
        ...ready.flatMap(start=>ready.map(end=>[start,end])),
        ...ready.map(start=>[start,'idle']), ...ready.map(end=>['idle',end])
      ];
      const pair=pairs.find(([a,b])=>a!==b && !used.has([a,contact,b].join()));
      if (!pair) return;
      beats[slot]={startup:pair[0],recovery:pair[1]};
      used.add([pair[0],contact,pair[1]].join());
    }
    return {actionMap,versusBeats:beats};
  }

  // Admission requires four walking frames, an aerial pose and a complete
  // strike. The gallery can display the portrait before the motion is ready.
  const ageWalk=['walk','passing','stride','passingBack'];
  const ageCells=[...ageWalk,'jump','guard','crouch','windup','attack','follow','hit','ko'];
  const agePath=/^assets\/ages\/[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*\.(?:png|webp)$/;
  // A launch drawing belongs to one costume, one source and the actual
  // command slots. It must not replace a melee strike or an unarmed ability.
  const launchTags=new Set(['ballistic','precision','rail','tranq','rocket','fire','explosive',
    'psychic','bind','knife','laser','card','boomerang','shuriken','cold','voice','hawk',
    'puppet','metal','swarm','bolt','electric','mist','emp']);
  function releaseCell(row,shot) {
    const {file,sha256,width,height,x,y,w,h,tip,standingHeight,previewDatumX,clipPolygon}=shot;
    if (shot.uid!==row.uid || shot.source!==row.sha256 || !validCell(shot) ||
        !/^assets\/ages\/distance-[a-z0-9-]+\.webp$/.test(file) ||
        !/^[0-9a-f]{64}$/.test(sha256) || [row.sha256,row.sheet.sha256].includes(sha256) ||
        ![width,height,standingHeight].every(v=>Number.isSafeInteger(v) && v>0) ||
        x+w>width || y+h>height || standingHeight>height ||
        !Number.isFinite(previewDatumX) || previewDatumX<0 || previewDatumX>w ||
        !Array.isArray(tip) || tip.length!==3 || !tip.every(Number.isFinite) ||
        tip[0]<0 || tip[0]>w || tip[1]<0 || tip[1]>h || Math.abs(tip[2])>Math.PI ||
        shot.contour) return;
    // Sleeves and boots in neighbouring cells can require a stepped
    // outline. The shipping audit checks separation for these cuts too.
    if (clipPolygon!==undefined && (!Array.isArray(clipPolygon) ||
        clipPolygon.length<3 || clipPolygon.length>12 ||
        !clipPolygon.every(p=>Array.isArray(p) && p.length===2 &&
          p.every(v=>Number.isFinite(v) && v>=0 && v<=1)))) return;
    const frame=frameFor(shot);
    frame.muzzle=[x+tip[0],y+tip[1],tip[2]];
    frame.muzzleLocal=true;
    return frame;
  }
  function attachLaunch(sprite,row) {
    const list=root.CQC_AGE_SHOTS?.[row.uid];
    if (!Array.isArray(list)) return;
    const sheets=list.filter(s=>s?.id===row.id);
    if (!sheets.length || sheets.length>2) return;
    const slots={},actions={},heights={};
    for (const [i,shot] of sheets.entries()) {
      if (!shot.slots || !Object.keys(shot.slots).length) return;
      const {file,standingHeight}=shot,action=i?'launch':'shoot';
      const frame=releaseCell(row,shot);
      if (!frame) return;
      for (const [slot,tag] of Object.entries(shot.slots)) {
        if (!/^(special(Down|Forward|Back)?|super)$/.test(slot) || !launchTags.has(tag) || slots[slot]) return;
        slots[slot]={tag,action};
      }
      if (heights[file]) return;
      heights[file]=standingHeight;
      actions[action]={fps:0,loop:false,frames:[frame]};
    }
    Object.assign(sprite.actions,actions);
    Object.assign(sprite.sourceFrameHeights,heights);
    sprite.ageLaunch={id:row.id,slots};
    sprite.review.limits=['Création originale. Treize poses et '+(sheets.length===1?'un geste de lancement':'deux gestes de lancement')+' vers la droite, reflet à gauche.'];
  }

  // Arcade names can represent a deck, not a single animation. Bind each
  // card and projectile to a drawing of this exact incarnation. A missing
  // or inconsistent table leaves the original movement cycle available.
  function attachCore(sprite,row) {
    const data=root.CQC_AGE_CORE?.[row.uid];
    if (!Array.isArray(data?.extra) || !Array.isArray(data.commands) || !data.commands.length) return;
    const sheets=data.extra.filter(s=>s?.id===row.id);
    const byKind=new Map(),commands=[],seen=new Set(),actions={},heights={};
    for (const [i,shot] of sheets.entries()) {
      if (!/^[a-zA-Z][a-zA-Z0-9]+$/.test(shot.kind) || byKind.has(shot.kind)) return;
      const frame=releaseCell(row,shot),action='arcade'+i;
      if (!frame || sprite.sourceFrameHeights[shot.file] ||
          (heights[shot.file] && heights[shot.file]!==shot.standingHeight)) return;
      heights[shot.file]=shot.standingHeight;
      actions[action]={fps:0,loop:false,frames:[frame]};
      byKind.set(shot.kind,action);
    }
    for (const cmd of data.commands) {
      if (!cmd || typeof cmd.move!=='string' || !cmd.move || typeof cmd.kind!=='string' ||
          (cmd.move==='acPlay' ? typeof cmd.card!=='string' || !cmd.card : cmd.card!==null)) return;
      const {move,card,kind,from,tag}=cmd;
      const key=move+':'+(card||'');
      if (seen.has(key)) return;
      seen.add(key);
      const cue=sprite.ageLaunch?.slots[from];
      const action=from===undefined && tag===undefined ? byKind.get(kind)
        : cue && cue.tag===tag && launchTags.has(tag) ? cue.action : null;
      if (!action) return;
      commands.push({move,card,kind,action});
    }
    if ([...byKind.values()].some(a=>!commands.some(c=>c.action===a))) return;
    Object.assign(sprite.actions,actions);
    Object.assign(sprite.sourceFrameHeights,heights);
    sprite.coreLaunch={id:row.id,commands};
    if (sheets.length) sprite.review.limits.push('Gestes additionnels en arcade, selon la commande et la carte.');
  }

  // A corrected pose can live on a different page from the other eleven.
  // Validate the entire set before changing any frame or its source scale.
  function revisedFrames(row,frames) {
    if (!row.revisions) return {};
    const heights={},seen=new Set(),patched={};
    for (const [action,cell] of Object.entries(row.revisions)) {
      if (!ageCells.includes(action) || !cell || !validCell(cell)) return;
      const {file,sha256,width,height,x,y,w,h,standingHeight,previewDatumX}=cell;
      const key=[file,x,y,w,h].join();
      if (!/^assets\/ages\/reprise-\d+\.webp$/.test(file) ||
          !/^[0-9a-f]{64}$/.test(sha256) || [row.sha256,row.sheet.sha256].includes(sha256) ||
          ![width,height,standingHeight].every(v=>Number.isSafeInteger(v) && v>0) ||
          x+w>width || y+h>height || standingHeight>height || cell.contour || seen.has(key) ||
          (heights[file] && heights[file]!==standingHeight) || !paintedCell(cell) ||
          !Number.isFinite(previewDatumX) || previewDatumX<0 || previewDatumX>w) return;
      seen.add(key);
      heights[file]=standingHeight;
      patched[action]=frameFor(cell);
    }
    Object.assign(frames,patched);
    return heights;
  }

  function ageEntry(row) {
    if (!/^[a-z0-9]+__[a-z0-9_]+$/.test(row?.uid) || !row.sheet ||
        row.origin!=='invented' || row.family!=='alternate' ||
        !['oc-child','oc-young','oc-adult','oc-elder'].includes(row.id) || typeof row.label!=='string' || !row.label.trim() ||
        !Number.isFinite(row.heightCm) || row.heightCm<100 || row.heightCm>500 || row.left || (row.facing??1)!==1 ||
        row.scale!==undefined || row.clipPolygon || row.contour || !validCell(row) ||
        !agePath.test(row.file) || !agePath.test(row.sheet.file) || !/^[0-9a-f]{64}$/.test(row.sha256) ||
        !Number.isFinite(row.previewDatumX) || row.previewDatumX<0 || row.previewDatumX>row.w) return;
    const {left,top,right,bottom}=row.previewStatureBounds || {};
    if (![left,top,right,bottom].every(Number.isFinite) || left<0 || top<0 ||
        right<=left || bottom<=top || right>row.w || bottom>row.h) return;
    if (row.id==='oc-child'||row.id==='oc-elder') {
      // The owner's standing height and the size of a piloted machine
      // or a seated silhouette are independent visual measurements.
      if (!Number.isFinite(row.bodyCm) || row.bodyCm<90 || row.bodyCm>500 ||
          (row.id==='oc-child' && row.heightCm>175)) return;
    }
    const {sheet}=row;
    const frames=readCells(sheet,row.sha256,ageCells);
    if (!frames || row.file===sheet.file) return;
    const score=ageScore(row.uid);
    const pages=revisedFrames(row,frames);
    if (score&&pages) return {frames,score,pages};
  }
  // These two actors have an articulated original and no base sprite.
  // Never apply the adult human default when swapping to their drawn costumes.
  const compactRigs=new Map([['completion__dwarf_gekko_mgs4',133],['completion__mk2_mgs4',155]]);
  function build(row, choice = id, age) {
    const {uid} = row;
    const base = root.CQC_COMBAT_SPRITES?.getEntry(uid) || root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[uid];
    const record = root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[uid];
    const frame = frameFor(row), left = row.left && frameFor(row.left);
    // Khamsin's age variant still rides his heavy biped. Its pilot's
    // estimated height must never become the chassis' collision height.
    const fallbackRigHeight=age && uid==='core__khamsin' ? 420 : compactRigs.get(uid);
    const rigHeight=fallbackRigHeight
      ? root.CQC_PASS19_WORLD_SCALE?.height?.(uid)?.originalPixels || fallbackRigHeight
      : null;
    const height = f => f.previewStatureBounds ? f.previewStatureBounds.bottom - f.previewStatureBounds.top : f.rect[3];
    const idle = f => ({idle: {fps: 0, loop: true, frames: [f]}});
    let sprite = {
      uid, name: base?.name || record?.name || row.name || uid,
      game: base?.game || record?.game || row.game || '',
      incarnation: base?.incarnation || row.incarnation || record?.game || uid,
      coverage: 'static-pose', displayHeight: rigHeight || base?.displayHeight || row.displayHeight || 230,
      baseFrameHeight: height(frame) / (row.scale || 1), facing: row.facing === -1 ? -1 : 1, mirror: !left, fallbackMissingActions: false, renderStyle: 'painted',
      actionMap: {}, actions: idle(frame),
      review: {status: 'archive', limits: [left ? 'Pose statique dans les deux sens.' : row.facing === -1 ? 'Pose statique à gauche et reflet à droite.' : 'Pose statique à droite et reflet à gauche.']}
    };
    if (left) {
      sprite.oppositeActions = idle(left);
      sprite.sourceFrameHeights = {[frame.file]:height(frame), [left.file]:height(left)};
    }
    if (age) {
      applyCells(sprite,row.sheet,row.file,age.frames);
      Object.assign(sprite,age.score,{heightCm:row.heightCm});
      Object.assign(sprite.sourceFrameHeights,age.pages);
      const {actions}=sprite;
      // A jab that uses a planted leg must not advance the walking clock.
      actions.walk={fps:10,loop:true,frames:ageWalk.map(k=>age.frames[k])};
      sprite.phaseMap={walk:{startup:[0],active:[0],recovery:[0]}};
      for (const pose of ['jump','windup','follow']) actions[pose]={fps:0,loop:false,frames:[age.frames[pose]]};
      sprite.review.limits=['Création originale. Treize dessins vers la droite, reflet à gauche.'];
      attachLaunch(sprite,row);
      attachCore(sprite,row);
      if (sprite.ageLaunch || sprite.coreLaunch || row.revisions) {
        const pages=new Map();
        for (const action of Object.values(actions)) {
          for (const f of action.frames) if (!pages.has(f.file)) pages.set(f.file,f);
        }
        sprite.agePages=[...pages.values()];
      }
    } else addActionSheet(sprite,row,choice);
    // Keep Cimes' original signed entries and their provenance visible to
    // the wardrobe. The renderer augments only the selected incarnation.
    if (row.origin==='invented' && additions.get(uid)?.id===choice) sprite=supplement(sprite,choice);
    if (row.family === 'metalgear') sprite.costumeConcept = {family: row.family};
    if (row.scale) sprite.archivePosture = row.scale;
    const survival = choice === 'dite-archive';
    const label=uid==='archive__man_on_fire' && choice==='official--extinguished'
      ? 'État non enflammé' : row.label || (survival?'Dité':'Zombie');
    return freeze({id:choice, family:row.family || (survival?'survive':'zombie'), label, sprite,
      ...(age ? {heightCm:row.heightCm,bodyCm:row.bodyCm??row.heightCm} : {}),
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
                     ...(root.CQC_COLLECTION_PAGES || []), ...(root.CQC_TERRAIN_PAGES || []),
                     ...(root.CQC_ADAPTATIONS_PAGES || [])]) {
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
    if (official || custom) addWardrobe(row);
  }
  const ages=new Map();
  // A second period for the same actor is valid. Two definitions of
  // the same option quarantine that option only.
  for (const source of [root.CQC_AGES,root.CQC_GENERATIONS]) {
    if (!Array.isArray(source?.rows)) continue;
    for (const row of source.rows) {
      if (!row?.uid || !row.id) continue;
      const key=row.uid+':'+row.id;
      ages.set(key,ages.has(key)?null:row);
    }
  }
  for (const row of ages.values()) {
    const age=ageEntry(row);
    if (age) addWardrobe(row,age);
  }
  function addWardrobe(row,age) {
    const {uid,id:choice}=row;
    if (reserved.has(uid+':'+choice) ||
        root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options?.some(o=>o.id===choice)) return;
    if (!wardrobe.has(uid)) wardrobe.set(uid,new Map());
    const options=wardrobe.get(uid);
    if (!options.has(choice)) options.set(choice,{row:freeze(row),age});
  }
  function optionsFor(uid) {
    const result=[optionFor(uid,id),optionFor(uid,'dite-archive')].filter(Boolean);
    const added=wardrobe.get(uid);
    if (added) for (const choice of added.keys()) result.push(optionFor(uid,choice));
    return result;
  }
  function optionFor(uid, choice) {
    const item=wardrobe.get(uid)?.get(choice);
    if (item) return item.option ||= build(item.row,choice,item.age);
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
    const registered = optionFor(uid,choice)?.sprite ||
      (outfits.has(uid+':'+choice) && root.CQC_COMBAT_SPRITES?.getEntry?.(uid,{costume:choice}));
    const sprite = supplement(registered,choice);
    if (!sprite || typeof action !== 'string' || (face!==1 && face!==-1)) return null;
    if (sprite.techniqueFrames && Object.hasOwn(sprite.techniqueFrames,action)) return sprite.techniqueFrames[action];
    const poses = face!==sprite.facing && sprite.oppositeActions || sprite.actions;
    const key = Object.hasOwn(sprite.actionMap,action) ? sprite.actionMap[action] : action;
    return (Object.hasOwn(poses,key) ? poses[key] : poses.idle).frames[0];
  }
  root.CQC_ZOMBIE_ARCHIVE = Object.freeze({id, uids: Object.freeze([...pages.keys()]), coreOnly: Object.freeze(coreOnly), supplement, optionsFor, optionFor, frameForAction});
})(globalThis);
