/* CQC stage art: optional, reviewed image layers. Gameplay coordinates stay in the combat engine. */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) {
    root.CQC_STAGE_LAYER_ENGINE = api;
    root.CQC_STAGE_LAYERS = api.createRenderer(root.CQC_STAGE_LAYER_DATA || { stages: [] });
  }
})(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const WIDTH = 1280, HEIGHT = 720, GROUND = 568;
  // Resolve assets from this script, so root albums, nested modules and /cqc/ all share the same catalog.
  let defaultBaseURL = '../';
  const scriptURL = root?.document?.currentScript?.src;
  if (scriptURL && typeof root.URL === 'function') {
    try { defaultBaseURL = new root.URL('../', scriptURL).href; } catch (_) { /* SSR/inline script keeps the relative default. */ }
  }
  const PHASES = new Set(['background', 'foreground']);
  const ROLES = new Set(['sky', 'distant', 'architecture', 'ground', 'foreground', 'ambient']);
  const WEATHER = new Set(['none', 'snow', 'rain', 'petals', 'embers', 'dust']);
  const HASH = /^[a-f0-9]{64}$/;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const finite = n => typeof n === 'number' && Number.isFinite(n);
  const localPath = value => typeof value === 'string' && value.length > 0 &&
    !/^(?:[a-z]+:|\/|\\)/i.test(value) && !value.split(/[\\/]/).includes('..');
  const externalURL = value => typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value);

  function validateStage(stage) {
    const errors = [];
    if (!stage || typeof stage !== 'object') return ['Stage must be an object.'];
    if (!/^[a-z0-9_]+$/.test(stage.id || '')) errors.push('Invalid stage ID.');
    if (!stage.approved) return errors;
    if (stage.review?.status !== 'accepted_closest')
      errors.push('Approved stage needs an explicit fidelity review.');
    if (!stage.review?.notes || !stage.incarnation) errors.push('Review notes and exact incarnation are required.');
    const references = stage.references || [];
    if (!references.length || references.some(ref => !externalURL(ref.url) || !ref.incarnation || !ref.source ||
        !HASH.test(ref.sha256 || '') || !localPath(ref.file) ||
        !['official_art', 'original_game_capture'].includes(ref.sourceType)))
      errors.push('Approved stage needs documented external references.');
    if (!Array.isArray(stage.layers) || stage.layers.length < 3) {
      errors.push('At least three separate image layers are required.');
      return errors;
    }
    const ids = new Set(), samples = [], paths = new Map(), hashes = new Map(), depths = new Set();
    let hasGround = false, hasForeground = false;
    // A reviewed solid canvas backing can complete semi-transparent native atlas planes.
    // Record that backing explicitly instead of claiming the generated PNG is opaque.
    let opaqueBackground = /^#[a-f0-9]{6}$/i.test(stage.opaqueBackingColor || '') &&
      stage.opaqueBackingReviewed === true && stage.layers.some(layer => layer.sourceRect);
    for (const layer of stage.layers) {
      if (!layer || typeof layer !== 'object') { errors.push('Invalid image layer.'); continue; }
      if (!layer.id || ids.has(layer.id)) errors.push('Layer IDs must be unique.');
      if (!localPath(layer.file) || !/\.png$/i.test(layer.file))
        errors.push('Layer files must be local PNG paths.');
      if (!HASH.test(layer.sha256 || '')) errors.push('Valid SHA-256 values are required.');
      if (!PHASES.has(layer.phase) || !ROLES.has(layer.role)) errors.push('Invalid layer phase or role.');
      if (!finite(layer.parallax) || layer.parallax < 0 || layer.parallax > 1.5) errors.push('Invalid parallax depth.');
      if (!finite(layer.width) || !finite(layer.height) || layer.width < 1 || layer.height < 1)
        errors.push('Original image dimensions are required.');
      const source = layer.sourceRect;
      if (source && (!['x', 'y', 'width', 'height'].every(key => Number.isInteger(source[key])) ||
          source.x < 0 || source.y < 0 || source.width < 1 || source.height < 1 ||
          source.x + source.width > layer.width || source.y + source.height > layer.height))
        errors.push('Atlas source rectangle must fit the original image in whole pixels.');
      const previous = paths.get(layer.file);
      if (previous && (!source || !previous.sourceRect || previous.sha256 !== layer.sha256 ||
          previous.width !== layer.width || previous.height !== layer.height))
        errors.push('Shared atlas layers require consistent dimensions, hash and bounded source rectangles.');
      if (hashes.has(layer.sha256) && hashes.get(layer.sha256) !== layer.file)
        errors.push('A repeated image hash must reference the same registered atlas.');
      if (source && samples.some(item => item.file === layer.file && item.source &&
          source.x < item.source.x + item.source.width && item.source.x < source.x + source.width &&
          source.y < item.source.y + item.source.height && item.source.y < source.y + source.height))
        errors.push('Atlas planes must not overlap.');
      const rect = layer.rect;
      if (!rect || ![rect.x, rect.y, rect.width, rect.height].every(finite) || rect.width <= 0 || rect.height <= 0)
        errors.push('A valid image placement is required.');
      else if (Math.abs(rect.width / rect.height - (source?.width || layer.width) / (source?.height || layer.height)) > .015)
        errors.push('Layer placement must preserve the original aspect ratio.');
      if (layer.phase === 'foreground' && !layer.transparent) errors.push('Foreground PNG must contain transparency.');
      if (layer.role === 'ground') {
        hasGround = true;
        if (layer.parallax !== 1 || layer.phase !== 'background') errors.push('Ground must track the fighter camera exactly.');
      }
      if (layer.edgeRepeatPixels !== undefined &&
          (layer.role !== 'ground' || layer.phase !== 'background' || layer.parallax !== 1 ||
           !Number.isInteger(layer.edgeRepeatPixels) || layer.edgeRepeatPixels < 16 ||
           layer.edgeRepeatPixels > Math.min(512, (source?.width || layer.width) / 4) || layer.edgeRepeatReviewed !== true))
        errors.push('Ground edge extension requires a reviewed narrow outer strip; landmarks must not repeat.');
      if (layer.edgeRepeatSourceX !== undefined) {
        const starts=layer.edgeRepeatSourceX,width=source?.width||layer.width,strip=layer.edgeRepeatPixels;
        if (!starts||layer.edgeRepeatSourceXReviewed!==true||!Number.isInteger(strip)||
            !['left','right'].every(side=>Number.isInteger(starts[side])&&starts[side]>=0&&starts[side]+strip<=width))
          errors.push('Explicit ground extension samples must be reviewed integer windows inside the native plane.');
      }
      if (layer.phase === 'foreground') hasForeground = true;
      if (layer.phase === 'background' && !layer.transparent) opaqueBackground = true;
      if (layer.localLuminance) {
        if (source) errors.push('Frozen local luminance anchors cannot be atlas planes.');
        const glow = layer.localLuminance;
        const cap = stage.id === 'outer_heaven' ? .02 : stage.id === 'arsenal_corridor' ? .03 : stage.id === 'mgs1_rex_hangar' ? .025 : 0;
        const color = stage.id === 'outer_heaven' ? 'red' : 'cyan';
        if (!cap || layer.id !== 'architecture' || layer.role !== 'architecture' || layer.ambient ||
            layer.motion || layer.phase !== 'background' || glow.enabled !== true ||
            glow.maskColor !== color || glow.anchorSha256 !== layer.sha256 || glow.sourceCanonicalTiming !== false ||
            glow.operation !== 'source_color_selected_local_composite_dimming' || glow.maskResampling !== 'nearest_neighbor')
          errors.push('Local luminance requires its reviewed, frozen architecture anchor.');
        if (!finite(glow.maximumDimmingFraction) || glow.maximumDimmingFraction <= 0 || glow.maximumDimmingFraction > cap)
          errors.push('Local luminance exceeds its stage-specific dimming limit.');
        const regions = glow.sourcePixelRegions;
        if (!Array.isArray(regions) || regions.length !== 4 || !Array.isArray(glow.authoredPeriodSeconds) ||
            glow.authoredPeriodSeconds.length !== 4 || glow.authoredPeriodSeconds.some(period => !finite(period) || period < 4 || period > 12))
          errors.push('Four bounded local regions and authored periods are required.');
        if (Array.isArray(regions) && regions.some(region => !region ||
            ![region.x, region.y, region.width, region.height].every(Number.isInteger) ||
            region.x < 0 || region.y < 0 || region.width < 1 || region.height < 1 ||
            region.width * region.height > 1024 || region.x + region.width > layer.width || region.y + region.height > layer.height))
          errors.push('Local luminance region must fit the native PNG.');
        if (Array.isArray(regions) && regions.some((a, i) => a && regions.slice(i+1).some(b => b &&
            a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height)))
          errors.push('Local luminance regions must not overlap or compound dimming.');
      }
      if (layer.motion) {
        const motion = layer.motion;
        if (!layer.ambient) errors.push('Ambient motion cannot deform static architecture or the floor.');
        for (const key of ['xAmplitude', 'yAmplitude', 'speed', 'phase', 'opacityAmplitude'])
          if (motion[key] !== undefined && !finite(motion[key])) errors.push('Invalid ambient animation value.');
        if (Math.abs(motion.xAmplitude || 0) > 24 || Math.abs(motion.yAmplitude || 0) > 24 ||
            Math.abs(motion.opacityAmplitude || 0) > .35) errors.push('Ambient animation exceeds its safety bounds.');
      }
      if (layer.railScroll) {
        const {speed, period, segments} = layer.railScroll;
        if (stage.id !== 'acid2_cargo_train' || layer.phase !== 'background' ||
            !['architecture', 'distant'].includes(layer.role) || !source || !layer.transparent ||
            layer.motion || !finite(speed) || speed <= 0 || speed > 720 ||
            !Number.isInteger(segments) || segments < 1 || segments > 4 ||
            !finite(period) || period < WIDTH || period > 24000 || period < rect?.width * segments)
          errors.push('Rail motion requires a bounded train scenery strip behind the fight lane.');
      }
      if (!Array.isArray(layer.referenceURLs) || !layer.referenceURLs.length ||
          layer.referenceURLs.some(url => !references.some(ref => ref.url === url)))
        errors.push('Each layer must identify its reviewed references.');
      ids.add(layer.id); paths.set(layer.file, layer); hashes.set(layer.sha256, layer.file);
      samples.push({file:layer.file, source}); depths.add(layer.parallax);
    }
    if (!hasGround || !hasForeground || !opaqueBackground || depths.size < 3)
      errors.push('Stage needs an opaque background, camera-aligned ground, transparent foreground and three depths.');
    if (stage.weather && !WEATHER.has(stage.weather.type)) errors.push('Unsupported weather animation.');
    return errors;
  }

  function layerTransform(layer, options = {}) {
    const depth = layer.parallax;
    const zoom = finite(options.zoom) ? clamp(options.zoom, .5, 1.5) : 1;
    const camera = finite(options.camera) ? clamp(options.camera, -220, 220) : 0;
    // Registered image planes share a lens: differing vertical zoom tears connected horizons.
    // Depth changes horizontal parallax only; the ground still follows the fighter camera exactly.
    const scale = zoom;
    return { scale, x: WIDTH / 2 - (WIDTH / 2 + camera * depth) * scale, y: GROUND * (1 - scale) };
  }

  function optionsFor(value, reducedMotion) {
    const options = value || {};
    return {
      time: finite(options.time) && options.motion !== false && options.animate !== false && !reducedMotion ? options.time : 0,
      camera: finite(options.camera) ? clamp(options.camera, -220, 220) : 0,
      zoom: finite(options.zoom) ? clamp(options.zoom, .5, 1.5) : 1,
      preview: options.preview === true,
      animate: options.motion !== false && options.animate !== false && !reducedMotion,
      allowAmbientLuminance: options.allowAmbientLuminance !== false && options.ambient !== false
    };
  }

  function createRenderer(catalog, dependencies = {}) {
    const ImageClass = dependencies.Image || root.Image;
    const createCanvas = dependencies.createCanvas || (() => root.document.createElement('canvas'));
    const baseURL = dependencies.baseURL !== undefined ? dependencies.baseURL : defaultBaseURL;
    const reduced = dependencies.reducedMotion || (() => Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
    const cacheLimit = Number.isInteger(dependencies.maxReadyStages) && dependencies.maxReadyStages > 0 ?
      clamp(dependencies.maxReadyStages, 1, 30) : 6;
    const records = new Map(), frame = new WeakMap();
    let useClock = 0;
    for (const stage of catalog.stages || []) {
      if (!stage || records.has(stage.id)) continue;
      const errors = validateStage(stage);
      records.set(stage.id, { stage, errors, state: errors.length ? 'invalid' : stage.approved ? 'unloaded' : 'pending', images: [], pins: 0, lastUse: 0 });
    }
    function recordFor(stage) { return records.get(typeof stage === 'string' ? stage : stage?.id); }
    function touch(record) { if (record) record.lastUse = ++useClock; }
    function releaseImages(record) {
      const released = new Set();
      for (const item of record.images) {
        const {image} = item;
        for (const mask of item.luminanceMasks || []) { mask.canvas.width = 0; mask.canvas.height = 0; }
        item.luminanceMasks = null; item.luminanceFailed = false;
        if (released.has(image)) continue;
        released.add(image);
        image.onload = image.onerror = null;
        try { image.src = ''; } catch (_) { /* Host image implementations may not allow cancellation. */ }
      }
      record.images = [];
    }
    function trimCache(protectedRecord) {
      const readyRecords = [...records.values()].filter(record => record.state === 'ready');
      const victims = readyRecords.filter(record => record !== protectedRecord && !record.pins)
        .sort((a, b) => a.lastUse - b.lastUse);
      let excess = readyRecords.length - cacheLimit;
      while (excess > 0 && victims.length) {
        const record = victims.shift(); releaseImages(record); record.promise = null; record.state = 'unloaded'; excess--;
      }
    }
    function releaseFrame(ctx, protectedRecord) {
      const marker = frame.get(ctx);
      if (marker) marker.record.pins = Math.max(0, marker.record.pins - 1);
      frame.delete(ctx); trimCache(protectedRecord);
    }
    function load(record, options = {}) {
      if (record) touch(record);
      // Only an explicit retry resets a failed approved load. Invalid art stays rejected.
      if (options.retry === true && record?.state === 'error' && record.stage.approved) {
        releaseImages(record); record.errors = []; record.promise = null; record.state = 'unloaded';
      }
      if (!record || record.state !== 'unloaded') {
        if (record?.state === 'ready') trimCache(record);
        return record?.promise || Promise.resolve(false);
      }
      if (!ImageClass) { record.state = 'error'; record.errors.push('Image loader unavailable.'); return Promise.resolve(false); }
      record.state = 'loading';
      const loading = new Map();
      const loadImage = layer => {
        if (loading.has(layer.file)) {
          const item = loading.get(layer.file);
          record.images.push({layer, image:item.image});
          return item.promise;
        }
        const image = new ImageClass();
        record.images.push({ layer, image });
        const promise = new Promise(resolve => {
        let settled = false;
        const finish = (ok, message) => {
          if (settled) return;
          settled = true; if (message) record.errors.push(message); resolve(ok);
        };
        image.decoding = 'async';
        image.onload = () => {
          if ((image.naturalWidth || image.width) !== layer.width || (image.naturalHeight || image.height) !== layer.height) {
            finish(false, 'Unexpected dimensions: ' + layer.file); return;
          }
          if (typeof image.decode !== 'function') { finish(true); return; }
          const failed = () => finish(false, 'Undecodable image: ' + layer.file);
          try { Promise.resolve(image.decode()).then(() => finish(true), failed); }
          catch (_) { failed(); }
        };
        image.onerror = () => finish(false, 'Missing or unreadable image: ' + layer.file);
        image.src = baseURL + layer.file;
        });
        loading.set(layer.file, {image, promise});
        return promise;
      };
      record.promise = Promise.all(record.stage.layers.map(loadImage)).then(results => {
        record.state = results.every(Boolean) ? 'ready' : 'error';
        if (record.state === 'ready') { touch(record); trimCache(record); }
        else releaseImages(record);
        return record.state === 'ready';
      });
      return record.promise;
    }
    function ready(record) {
      if (!record || record.state === 'invalid' || record.state === 'pending' || record.state === 'error') return false;
      if (record.state === 'unloaded') load(record);
      return record.state === 'ready';
    }
    function selectedColor(r, g, b, alpha, color) {
      if (alpha < 128) return false;
      return color === 'red' ? r >= g + 25 && r >= b + 20 :
        color === 'cyan' ? g >= r + 18 && b >= r + 18 : false;
    }
    function makeLuminanceMasks(item) {
      const {layer, image} = item, glow = layer.localLuminance;
      const created = [];
      try {
        for (const region of glow.sourcePixelRegions) {
          const canvas = createCanvas(); created.push({canvas});
          canvas.width = region.width; canvas.height = region.height;
          const context = canvas.getContext('2d', {willReadFrequently: true});
          context.drawImage(image, region.x, region.y, region.width, region.height, 0, 0, region.width, region.height);
          const pixels = context.getImageData(0, 0, region.width, region.height);
          for (let i = 0; i < pixels.data.length; i += 4) {
            const p = pixels.data;
            const selected = selectedColor(p[i], p[i+1], p[i+2], p[i+3], glow.maskColor);
            p[i] = p[i+1] = p[i+2] = 0;
            if (!selected) p[i+3] = 0;
          }
          context.putImageData(pixels, 0, 0);
          Object.assign(created[created.length-1], {region, world: {
            x: layer.rect.x + region.x * layer.rect.width / layer.width,
            y: layer.rect.y + region.y * layer.rect.height / layer.height,
            width: region.width * layer.rect.width / layer.width,
            height: region.height * layer.rect.height / layer.height}});
        }
      } catch (error) {
        for (const mask of created) { mask.canvas.width = 0; mask.canvas.height = 0; }
        throw error;
      }
      return created;
    }
    function paintLocalLuminance(ctx, record, item, options) {
      const glow = item.layer.localLuminance;
      if (!glow?.enabled || !options.animate || !options.allowAmbientLuminance || item.luminanceFailed) return;
      // Masks are allocated lazily. A cold render with motion disabled allocates none.
      if (!item.luminanceMasks) {
        try { item.luminanceMasks = makeLuminanceMasks(item); }
        catch (_) { item.luminanceFailed = true; record.errors.push('Local luminance masks unavailable: ' + item.layer.file); return; }
      }
      for (let index = 0; index < item.luminanceMasks.length; index++) {
        const strength = glow.maximumDimmingFraction * (.5 - .5 * Math.cos(2 * Math.PI * options.time / glow.authoredPeriodSeconds[index]));
        if (!strength) continue;
        const mask = item.luminanceMasks[index], world = mask.world;
        ctx.save();
        ctx.globalAlpha *= strength; ctx.globalCompositeOperation = 'source-over';
        ctx.imageSmoothingEnabled = false;
        // Same architecture transform, no position or shape animation; no halo is added.
        ctx.drawImage(mask.canvas, world.x, world.y, world.width, world.height);
        ctx.restore();
      }
    }
    // The camera is attached to the roof. Only the scenery on the other track travels.
    // Reconstruct from the game clock so a paused or replayed frame never accumulates drift.
    function paintRail(ctx, layer, image, transform, time) {
      const {speed, period, segments} = layer.railScroll;
      const {sourceRect: src, rect} = layer;
      const left = -transform.x / transform.scale, right = (WIDTH - transform.x) / transform.scale;
      const origin = rect.x - (time % (period / speed)) * speed;
      const first = origin + Math.floor((left - origin) / period) * period;
      // Minimum period is one viewport and maximum visible width is two at half zoom.
      for (let start = first, n = 0; start < right && n < 3; start += period, n++) {
        for (let i = 0; i < segments; i++) {
          // Join adjacent wall tiles inside the same dark pillar to avoid subpixel cracks.
          const x = start + i * (rect.width - 1);
          if (x + rect.width <= left || x >= right) continue;
          ctx.drawImage(image, src.x, src.y, src.width, src.height, x, rect.y, rect.width, rect.height);
        }
      }
    }
    function paint(ctx, record, phase, options, start=0, end=record.images.length) {
      for (let i=start;i<end;i++) {
        const item=record.images[i];
        const {layer, image} = item;
        if (layer.phase !== phase) continue;
        const transform = layerTransform(layer, options), motion = layer.motion || {};
        const angle = options.time * (motion.speed || .3) + (motion.phase || 0);
        const dx = options.animate ? Math.sin(angle) * (motion.xAmplitude || 0) : 0;
        const dy = options.animate ? Math.cos(angle) * (motion.yAmplitude || 0) : 0;
        ctx.save();
        ctx.translate(transform.x, transform.y); ctx.scale(transform.scale, transform.scale);
        ctx.globalAlpha = clamp((layer.opacity === undefined ? 1 : layer.opacity) +
          (options.animate ? Math.sin(angle) * (motion.opacityAmplitude || 0) : 0), 0, 1);
        if (layer.edgeRepeatPixels) {
          // Extend only the reviewed texture outside the image; central landmarks remain byte-exact.
          // These tiles use the same world transform as the ground and therefore the fighters.
          const source = layer.sourceRect || {x:0, y:0, width:layer.width, height:layer.height};
          const strip = layer.edgeRepeatPixels, tileWidth = strip * layer.rect.width / source.width;
          const visibleLeft = -transform.x / transform.scale, visibleRight = (WIDTH - transform.x) / transform.scale;
          for (let x = layer.rect.x - tileWidth, n = 0; x + tileWidth > visibleLeft && n < 12; x -= tileWidth, n++)
            ctx.drawImage(image, source.x + (layer.edgeRepeatSourceX?.left || 0), source.y, strip, source.height, x, layer.rect.y, tileWidth, layer.rect.height);
          for (let x = layer.rect.x + layer.rect.width, n = 0; x < visibleRight && n < 12; x += tileWidth, n++)
            ctx.drawImage(image, source.x + (layer.edgeRepeatSourceX?.right ?? source.width - strip), source.y, strip, source.height, x, layer.rect.y, tileWidth, layer.rect.height);
        }
        if (layer.railScroll) {
          paintRail(ctx, layer, image, transform, options.time);
        } else if (layer.sourceRect) {
          const source = layer.sourceRect;
          ctx.drawImage(image, source.x, source.y, source.width, source.height,
            layer.rect.x + dx, layer.rect.y + dy, layer.rect.width, layer.rect.height);
        } else ctx.drawImage(image, layer.rect.x + dx, layer.rect.y + dy, layer.rect.width, layer.rect.height);
        paintLocalLuminance(ctx, record, item, options);
        ctx.restore();
      }
    }
    function weather(ctx, stage, options) {
      const config = stage.weather;
      if (!config || config.type === 'none' || options.preview || config.enabled === false) return;
      const count = clamp(config.count || 30, 0, 64), time = options.time;
      const speedX = config.type === 'rain' ? -140 : config.type === 'snow' ? 24 : 48;
      const speedY = config.type === 'rain' ? 580 : config.type === 'embers' ? -34 : 46;
      ctx.save(); ctx.globalAlpha = .4; ctx.fillStyle = config.color || '#e9eff0'; ctx.strokeStyle = config.color || '#e9eff0';
      for (let i = 0; i < count; i++) {
        // Camera affects each particle's screen location once, independently of the fighters' zoom.
        const x = ((i * 97 + time * speedX - options.camera * .9) % 1380 + 1380) % 1380 - 50;
        const y = ((i * 61 + time * speedY) % 780 + 780) % 780 - 30;
        if (config.type === 'rain') {
          ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 17); ctx.stroke();
        } else if (config.type === 'snow') {
          ctx.beginPath(); ctx.arc(x, y, 1.1 + i % 3, 0, Math.PI * 2); ctx.fill();
        } else if (config.type === 'petals') {
          ctx.beginPath(); ctx.ellipse(x, y, 3.5, 1.5, i + time * .35, 0, Math.PI * 2); ctx.fill();
        } else ctx.fillRect(x, y, 1 + i % 3, 1 + i % 2);
      }
      ctx.restore();
    }
    function drawBackground(ctx, stage, value) {
      // Adaptive backdrops can be drawn on a smaller target. Pin this
      // exact frame for the display that will draw its full-size foreground.
      const display = value?.display || ctx;
      const record = recordFor(stage);
      if (!ready(record)) { releaseFrame(display, record); return false; }
      touch(record); releaseFrame(display, record);
      const options = optionsFor(value, reduced());
      // Cache the opaque prefix only. From the first moving or pulsing
      // plane on, preserve the native draw order and blend on every frame.
      const render=(target,end)=>{
        target.save();target.fillStyle=record.stage.opaqueBackingColor || record.stage.fillColor || '#101820';
        target.fillRect(0,0,WIDTH,HEIGHT);target.restore();
        paint(target,record,'background',options,0,end);
      };
      const moving=options.animate?record.images.findIndex(({layer})=>layer.phase==='background'&&
        (layer.motion||layer.railScroll||options.allowAmbientLuminance&&layer.localLuminance?.enabled)):-1;
      const limit=moving<0?record.images.length:moving;
      const copied=value?.fight&&!options.preview&&limit>0&&
        root.CQC_OPTIQUE?.stillBackground?.(ctx,record.images,options.camera,options.zoom,target=>render(target,limit),limit,stage);
      if(!copied)render(ctx);
      else if(moving>0)paint(ctx,record,'background',options,moving);
      record.pins++;
      frame.set(display, { record, options });
      return true;
    }
    function drawForeground(ctx, stage, value) {
      const marker = frame.get(ctx), record = recordFor(stage);
      if (!marker || marker.record !== record || record?.state !== 'ready') return false;
      const options = optionsFor(value, reduced());
      if (options.time !== marker.options.time || options.camera !== marker.options.camera || options.zoom !== marker.options.zoom ||
          options.animate !== marker.options.animate || options.allowAmbientLuminance !== marker.options.allowAmbientLuminance)
        return false;
      const clipY=record.stage.renderHints?.foregroundClipY;
      if(finite(clipY)&&clipY>=0&&clipY<HEIGHT){
        ctx.save();ctx.beginPath();ctx.rect(0,clipY,WIDTH,HEIGHT-clipY);ctx.clip();
        paint(ctx, record, 'foreground', options);ctx.restore();
      }else paint(ctx, record, 'foreground', options);
      weather(ctx, record.stage, options);
      releaseFrame(ctx, record); // Never paint the same foreground twice or leak it into a different scene.
      return true;
    }
    function status(stage) {
      const record = recordFor(stage);
      return record ? { id: record.stage.id, state: record.state, errors: record.errors.slice(),
        approved: Boolean(record.stage.approved), layers: record.stage.layers?.length || 0,
        weatherType: record.stage.approved ? record.stage.weather?.type || 'none' : null } :
        { state: 'unknown', approved: false, layers: 0, weatherType: null, errors: [] };
    }
    return { drawBackground, drawForeground, preload: (stage, options = {}) => load(recordFor(stage), options), status,
      cacheInfo: () => {
        const readyRecords = [...records.values()].filter(record => record.state === 'ready');
        return {limit:cacheLimit, readyStages:readyRecords.map(record => record.stage.id),
          pinnedStages:readyRecords.filter(record => record.pins).map(record => record.stage.id),
          images:readyRecords.reduce((sum, record) => sum + new Set(record.images.map(item => item.image)).size, 0),
          decodedBytes:readyRecords.reduce((sum, record) => sum + [...new Map(record.images.map(item => [item.image,item])).values()].reduce((size, item) =>
            size + item.layer.width * item.layer.height * 4, 0), 0),
          luminanceMaskCanvases: readyRecords.reduce((sum, record) => sum + record.images.reduce((n, item) => n + (item.luminanceMasks?.length || 0), 0), 0),
          luminanceMaskBytes: readyRecords.reduce((sum, record) => sum + record.images.reduce((n, item) => n + (item.luminanceMasks || []).reduce((size, mask) => size + mask.canvas.width * mask.canvas.height * 4, 0), 0), 0),
          decodedBytesMethod:'Retained PNG width × height × 4 estimate; browser allocations may differ.' };
      },
      summary: () => [...records.values()].map(record => status(record.stage.id)),
      coordinates: Object.freeze({ width: WIDTH, height: HEIGHT, ground: GROUND, cameraMin: -220, cameraMax: 220 }) };
  }
  return { createRenderer, validateStage, layerTransform, WIDTH, HEIGHT, GROUND };
});
