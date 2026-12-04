/* Original2004GameCube geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot4-tts-rex-hangar-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "tts_rex_hangar",
      "name": "VOIE DE RAVITAILLEMENT · ARÈNE REX",
      "incarnation": "Metal Gear Solid:TheTwinSnakes (2004GameCube edition); contemporary GameSpot2004 original-game capture and edition-attested combat photo from RetroAchievements; exact replay hardware for the latter not certified",
      "targetCoreIDs": [
        "tts_rex_hangar"
      ],
      "targetEpisodeIDs": [
        "tts_rex_hangar"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "GameCube2004 TheTwinSnakes edition only. Preserved the actual SupplyRoute REX-fight rear wall seen in the combat photo: recessed rectangular horizontal-louver banks, a narrow central vertical pipe/rib cluster and small rectangular white fixture on its horizontal beam. The contemporary GameSpot2004 REX cutscene establishes high steel ceiling trusses, plain square building supports, cool white wall lights and the broad grey industrial arena floor. The photo-album foreground angled hydraulic masses are REX legs, not building pillars, and are deliberately absent from the newly drawn scene. This is not the pre-PAL UndergroundBase catwalk/control-room chamber, the1998PS1 arena or the ruined2014MGS4 hangar. The attested rear-wall motif is extended laterally for CQC. Exact bay counts, obscured side walls, light positions/counts, distant floor-panel relief, drainage fascia and apparent room breadth are authored adaptations because REX obscures these surfaces in the references. No REX, Snake, ghost portrait, boss health, album frame, logos or HUD is painted into the backdrop. SupplyRoute is the source guide's fight-location name; the stageID uses the established REX-hangar convention without merging editions. This art extension does not implement the original PAL puzzle, cutscenes, boss behavior or scripted destruction. Sparse dust is authored ambiance; the building and floor remain fixed. Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.",
        "reviewer": "2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; Core and Versus stage routes plus native parent menu references verified; evidence docs/cqc-reprise/2026-12-03/lot4/qa/runtime/stage-routes.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/553316-589712_20040308_030.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/tts-rex-hangar/rex-fight-2004.jpg",
          "sha256": "f22f9d70923e396911d84a2f504c2b4dd397f89164accc9165a3d4fce3e20648",
          "incarnation": "Metal Gear Solid:TheTwinSnakes (2004GameCube edition); contemporary GameSpot2004 original-game capture and edition-attested combat photo from RetroAchievements; exact replay hardware for the latter not certified",
          "source": "GameSpot contemporary2004 GameCube TwinSnakes review/walkthrough capture: actualREX boss arena ceiling and wall geometry, not prePAL control room.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://i.imgur.com/CL1WUk1.png",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/tts-rex-hangar/rex-fight-camera.png",
          "sha256": "936e211f3777fa763be00eb54488154f806d88de26008faaf98e33eb9a84189a",
          "incarnation": "Metal Gear Solid:TheTwinSnakes (2004GameCube edition); contemporary GameSpot2004 original-game capture and edition-attested combat photo from RetroAchievements; exact replay hardware for the latter not certified",
          "source": "RetroAchievements GameCubeTwinSnakes guide, SupplyRoute boss-fight photo taken between REX legs; editionGameCube attested, exact playback hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false,
          "studyCrop": {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/tts-rex-hangar/rear-wall-study.png",
            "sha256": "806fc6c3bbe0c98c358d0c9af1ec0b42193538a47ea4ae948cb5ad0c4eeb3163",
            "sourcePixelBounds": [
              470,
              195,
              1250,
              765
            ],
            "purpose": "Reference inspection/input crop only; excludes foreground REX legs and album UI. Original capture retained unchanged."
          }
        }
      ],
      "supplementaryGeometryReferences": [],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot4-20261203/stages/tts-rex-hangar/architecture.png",
          "sha256": "7720df8fb6ed6bfddba381afb26b61aaaf113d2f97c579b88271067b722ed611",
          "bytes": 1876584,
          "width": 1672,
          "height": 941,
          "role": "architecture",
          "phase": "background",
          "parallax": 0.18,
          "transparent": false,
          "sourceRect": {
            "x": 0,
            "y": 0,
            "width": 1672,
            "height": 941
          },
          "rect": {
            "x": -120,
            "y": -100,
            "width": 1520,
            "height": 855.4545454545455
          },
          "referenceURLs": [
            "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/553316-589712_20040308_030.jpg",
            "https://i.imgur.com/CL1WUk1.png"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot4-20261203/stages/tts-rex-hangar/ground.png",
          "sha256": "260c64b4ddcc21834c93f5b5eb30145c394d5bfdc32acea40a48c9bd77ba9d3f",
          "bytes": 534221,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 765,
            "width": 1672,
            "height": 176
          },
          "rect": {
            "x": -460.0,
            "y": 568,
            "width": 2200,
            "height": 231.57894736842104
          },
          "referenceURLs": [
            "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/553316-589712_20040308_030.jpg",
            "https://i.imgur.com/CL1WUk1.png"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot4-20261203/stages/tts-rex-hangar/foreground.png",
          "sha256": "3a6d28274907bde0cb2510aab3805a1d64af7cd444bc277550614eecbe3abef2",
          "bytes": 494183,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 806,
            "width": 1672,
            "height": 135
          },
          "rect": {
            "x": -360.0,
            "y": 620,
            "width": 2000,
            "height": 161.48325358851676
          },
          "referenceURLs": [
            "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/553316-589712_20040308_030.jpg",
            "https://i.imgur.com/CL1WUk1.png"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#0e1a18",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 765,
        "nativeGroundAtlasY": 765,
        "sourceRectAtlas": true,
        "sharedNativePixelScale": 1.3157894736842106,
        "pixelsEdited": false
      },
      "renderHints": {
        "coreGroundY": 578,
        "foregroundClipY": 609
      },
      "geometry": {
        "width": 1280,
        "height": 720,
        "ground": 568,
        "cameraMin": -220,
        "cameraMax": 220,
        "collisionChange": false
      },
      "weather": {
        "type": "dust",
        "enabled": true,
        "count": 5,
        "color": "#74908c",
        "label": "sparse REX-arena dust",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "tts_rex_hangar",
        "name": "VOIE DE RAVITAILLEMENT · ARÈNE REX",
        "ep": "TTS",
        "family": "industrial",
        "sky": [
          "#0e1a18",
          "#0e1a18",
          "#0e1a18"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "tts_rex_hangar",
        "episodeId": "twin",
        "name": "The Twin Snakes — arène REX",
        "template": "hangar",
        "theme": "industrial",
        "status": "playable-adaptation",
        "artStatus": "native-painted",
        "sourceStatus": "Édition GameCube2004 TheTwinSnakes, capture GameSpot2004 et photographie de combat de la même édition ; adaptation latérale CQC.",
        "notes": "Sol stable568, architecture rigide et trois plans indépendants. Les acteurs, véhicules et objectifs du jeu original restent des systèmes indépendants du décor."
      }
    }
  ]
};
  const previous = root.CQC_STAGE_LAYER_DATA || { stages: [] };
  const existing = (previous.stages || []).find(stage => stage.id === addition.stages[0].id);
  if (existing && JSON.stringify(existing) !== JSON.stringify(addition.stages[0])) {
    throw Error('Conflicting lot4 stage registration.');
  }
  if (!existing) {
    root.CQC_STAGE_LAYER_DATA = { ...previous, stages: [...(previous.stages || []), ...addition.stages] };
    if (root.CQC_STAGE_LAYER_ENGINE?.createRenderer) {
      root.CQC_STAGE_LAYERS = root.CQC_STAGE_LAYER_ENGINE.createRenderer(root.CQC_STAGE_LAYER_DATA);
    }
  }
  root.CQC_LOT4_TTS_REX_HANGAR_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
