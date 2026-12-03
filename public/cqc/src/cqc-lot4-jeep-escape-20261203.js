/* Original1998PS1 geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot4-jeep-escape-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_jeep_escape",
      "name": "VOIE DE RAVITAILLEMENT · TUNNEL DE FUITE",
      "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs1_jeep_escape"
      ],
      "targetEpisodeIDs": [
        "mgs1_jeep_escape"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Preserved the original supply-route pursuit tunnel identity: dirty brown-grey square concrete piers, dark rectangular recessed wall bays, plain low concrete impact curb, overhead beams, warm simple wall lamps and faded broken white road line. The selected location is the interior tunnel, not the REX garage, snowy exit or Twin Snakes remake. Actual original-model forward-driving capture and original-geometry reconstruction inform this lateral reprojected fighting lane. Wall bay spacing, lamp count within the wider composition, unseen lateral surfaces, road breadth and light-cone positions are adaptations. No jeep, Liquid, companion, driver, guns, countdown, HUD or checkpoint enemies are baked into the background. The original vehicle chase, scrolling journey and branching endings are not implemented by this art extension. The fixed floor remains camera-aligned; sparse dust is authored ambiance. Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.",
        "reviewer": "2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; Core and Versus stage routes plus native parent menu references verified; evidence docs/cqc-reprise/2026-12-03/lot4/qa/runtime/stage-routes.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Base-Walkthrough-8-MGS1.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/jeep-escape/escape-capture.jpg",
          "sha256": "25d5814f35b348c1e8f6351e02fb366a29101992053c0c011e708f7dd03a9699",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
          "source": "Original1998PS1 models capture reproduced by SamuraiGamers2023; exact playback hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PSX/MetalGearSolid-EscapeRoute.png",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/jeep-escape/escape-route-geometry.png",
          "sha256": "78b6d9dd49d6ea5ada60ca09a90924b1c0815993d7524b404d8ba564d07f180d",
          "source": "VGCartography secondary reconstruction of originalPS1 geometry; not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot4-20261203/stages/jeep-escape/architecture.png",
          "sha256": "1b60d3b3c162b781a371d95d9b030cc7b05b42082d9b0ea0127c26be45401e6e",
          "bytes": 2020432,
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
            "height": 697
          },
          "rect": {
            "x": -120,
            "y": -65.63636363636363,
            "width": 1520,
            "height": 633.6363636363636
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Base-Walkthrough-8-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot4-20261203/stages/jeep-escape/ground.png",
          "sha256": "46731e89ec021fc6e57745f604ed93741be75e7508bdbd974a82a6852494e670",
          "bytes": 568843,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 738,
            "width": 1672,
            "height": 203
          },
          "rect": {
            "x": -460.0,
            "y": 568,
            "width": 2200,
            "height": 267.10526315789474
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Base-Walkthrough-8-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot4-20261203/stages/jeep-escape/foreground.png",
          "sha256": "4a6255ab01371225ead694fa42d53c0c992268c88c4e7e7ff9985e9661dcc5e2",
          "bytes": 593584,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 789,
            "width": 1672,
            "height": 152
          },
          "rect": {
            "x": -360.0,
            "y": 620,
            "width": 2000,
            "height": 181.8181818181818
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Base-Walkthrough-8-MGS1.jpg"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#241c13",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 738,
        "nativeGroundAtlasY": 738,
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
        "color": "#96806a",
        "label": "subtle supply-tunnel dust",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_jeep_escape",
        "name": "VOIE DE RAVITAILLEMENT · TUNNEL DE FUITE",
        "ep": "MGS1",
        "family": "industrial",
        "sky": [
          "#241c13",
          "#241c13",
          "#241c13"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_jeep_escape",
        "episodeId": "mgs1",
        "name": "Voie de ravitaillement — tunnel de fuite",
        "template": "hangar",
        "theme": "industrial",
        "status": "playable-adaptation",
        "artStatus": "native-painted",
        "sourceStatus": "Modèles PS1 de1998, captures originales reproduites et relevé VGCartography ; adaptation latérale CQC.",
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
  root.CQC_LOT4_JEEP_ESCAPE_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
