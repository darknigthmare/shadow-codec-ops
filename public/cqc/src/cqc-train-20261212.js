/* AC!D 2, PSP. New lateral adaptation of the train sequence. P63 stays an archive. */
(function (root) {
  'use strict';
  const id = 'acid2_cargo_train';
  const incarnation = 'Metal Gear AC!D 2 · PSP · Cargo Train';
  const references = [
    {
      url: 'https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2005/348/reviews/704166-928434_20051219_002.jpg',
      file: 'docs/cqc-reprise/2026-12-12/train/references/704166-928434_20051219_002.jpg',
      sha256: '1eac30d9331dee3d8230b1febb50be30b88091f0498a656851848f552716f401',
      source: 'GameSpot, PSP, December 2005. Green and yellow wagon roof, wire-topped recessed track, lattice supports and golden light.',
      sourceType: 'original_game_capture', incarnation, viewed: true
    },
    {
      url: 'https://www.gamespot.com/wp-content/uploads/original/mig/6/5/3/4/2076534-169_metalgearacid2_om_psp2_012506.jpg',
      file: 'docs/cqc-reprise/2026-12-12/train/references/2076534-169_metalgearacid2_om_psp2_012506.jpg',
      sha256: '1d440634f02240981a95d5858446edda47c76988e10da63538b04cf7315ed755',
      source: 'GameSpot PSP Official Movie 2 still. Overhead gantries, dark cutting and warm sky. No frame timing inferred.',
      sourceType: 'original_game_capture', incarnation, viewed: true
    }
  ];
  const plane = (file, role, parallax, crop, x, y, width, bytes, sha256, railScroll) => {
    const [sx, sy, sw, sh] = crop;
    return {
      id: file.split('/').pop().slice(0, -4), file, sha256, bytes,
      width: 1672, height: 941, pixelsEdited: false, role, parallax,
      phase: role === 'foreground' ? 'foreground' : 'background', transparent: role !== 'sky',
      referenceURLs: references.map(ref => ref.url),
      sourceRect: {x: sx, y: sy, width: sw, height: sh},
      rect: {x, y, width, height: width * sh / sw},
      ...(railScroll ? {railScroll} : {})
    };
  };
  const ground = 568, nativeGroundSourceY = 438, deckWidth = 2200;
  const stage = {
    id, incarnation, name: 'TRAIN DE FRET', approved: true, candidateOnly: false,
    targetCoreIDs: [id], targetEpisodeIDs: [id], references,
    review: {
      status: 'accepted_closest', absolute1to1Certified: false,
      notes: 'PSP roof, wire-topped walls, overhead steelwork and amber lighting translated to a side-on fight lane. The passing parallel train and views of the port draw on the project’s P63 painting. Timing, spacing and framing are original. No turn-based grid, scripted collisions or player transfers.'
    },
    layers: [
      plane('assets/train-20261212/skyline.png', 'sky', .08, [0, 0, 1672, 941], -260, -274, 1800, 1699351,
        '3905e9efeec156ec34bea3296e7b87df28a569722897c25fbd5f1eb4db228e19'),
      plane('assets/train-20261212/cutting.png', 'distant', .36, [62, 282, 1548, 659], -356, 158, 1184, 1741584,
        'f453f13fbbda60a2d6b8236dbdcd588000b2b44322b8ba371145c7d64db43e67',
        {speed: 224, period: 5600, segments: 3}),
      plane('assets/train-20261212/gantry.png', 'architecture', .52, [10, 64, 1652, 836], 60, 6, 1160, 559578,
        'a8e413882bfd456bde28142e8bd4f45660f6017234cb7ede3e8e102a3362cd86',
        {speed: 328, period: 2460, segments: 1}),
      plane('assets/train-20261212/wagons.png', 'architecture', .72, [0, 280, 1672, 414], 2600, 258, 1330, 856456,
        'db73605cd1f076ac51a5932cefb8f501aca6118a130cef443a0199b487e8b649',
        {speed: 512, period: 12800, segments: 1}),
      plane('assets/train-20261212/container.png', 'ground', 1, [0, 380, 1672, 260], -460,
        ground - (nativeGroundSourceY - 380) * deckWidth / 1672, deckWidth, 664795,
        '721938091136fccb694ca59f2cf76b1a7bb0be9ef8c7e5c71747e16418116aaf'),
      plane('assets/train-20261212/fascia.png', 'foreground', 1, [0, 382, 1672, 225], -460, 652, deckWidth, 467271,
        'f17c93b199e31432c1468c1777a8fd55f91184d41a1d7d9151e4f7d64f00ce67')
    ],
    registration: {nativeGroundSourceY},
    geometry: {width: 1280, height: 720, ground, cameraMin: -220, cameraMax: 220, collisionChange: false},
    renderHints: {coreGroundY: 578, foregroundClipY: 609},
    legacyVisualDefinition: {
      id, name: 'TRAIN DE FRET', ep: 'AC!D 2', family: 'industrial',
      sky: ['#f69a31', '#d9751b', '#4b3325'], weather: 'none', props: []
    },
    coreVisualDefinition: {
      id, episodeId: 'acid2', name: 'AC!D 2 — Train de fret', template: 'x22SaintBridge', theme: 'industrial',
      status: 'playable-adaptation', artStatus: 'native-painted',
      sourceStatus: 'PSP · Train de fret · adaptation latérale',
      notes: 'Sur le toit du convoi, les portiques défilent et la tranchée s’ouvre sur le port.'
    }
  };
  const previous = root.CQC_STAGE_LAYER_DATA || {stages: []};
  const existing = previous.stages.find(row => row.id === id);
  if (existing) {
    if (JSON.stringify(existing) !== JSON.stringify(stage)) throw Error('Conflicting Cargo Train stage registration.');
    return;
  }
  root.CQC_STAGE_LAYER_DATA = {...previous, stages: [...previous.stages, stage]};
  if (root.CQC_STAGE_LAYER_ENGINE?.createRenderer)
    root.CQC_STAGE_LAYERS = root.CQC_STAGE_LAYER_ENGINE.createRenderer(root.CQC_STAGE_LAYER_DATA);
})(typeof globalThis === 'object' ? globalThis : this);
