/* Original1998PS1 geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot4-blast-furnace-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_blast_furnace",
      "name": "FOURNAISE · BASSINS DE FUSION",
      "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs1_blast_furnace"
      ],
      "targetEpisodeIDs": [
        "mgs1_blast_furnace"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Preserved original copper-brown reinforced wall bays, clustered pipes, grated back catwalk, long right-descending stair, yellow crane beam and two rectangular bright molten-metal baths from original-game capture and extracted geometry. The top-down original arrangement is deliberately projected into a side-on combat lane: exact bath dimensions, hidden walls, relative depth and the foreground lane are adaptations. The original moving crane arm, ledge traversal and furnace hazard collision are not implemented by this art extension. The beam and rigid architecture remain stationary; authored ember motion does not certify original timing. Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.",
        "reviewer": "2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; Core and Versus stage routes plus native parent menu references verified; evidence docs/cqc-reprise/2026-12-03/lot4/qa/runtime/stage-routes.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-1-MGS1.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/blast-furnace/blast-capture.jpg",
          "sha256": "3445c02d638aeeb1fb1eeb64ef5f7233f0e3cffdd456d7a0cc1aabd6154f4f87",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
          "source": "Original1998PS1 models capture reproduced by SamuraiGamers2023; exact playback hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PSX/MetalGearSolid-BlastFurnace&Warehouse.png",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/blast-furnace/furnace-warehouse-geometry.png",
          "sha256": "bc8365877956c809738a371f52c4d49ce6345f98226259cca957dce4b9842cd1",
          "source": "VGCartography secondary reconstruction of originalPS1 geometry; not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true,
          "studyCrop": {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/blast-furnace/furnace-study.png",
            "sha256": "c35ed32537bf6857976b61410b681de5f15ce55832318f772d7a33c7ac1fe09e",
            "sourcePixelBounds": [
              180,
              335,
              1190,
              1330
            ],
            "purpose": "Reference inspection/input crop only; not generated art or modified runtime pixels. Original map preserved unchanged."
          }
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot4-20261203/stages/blast-furnace/architecture.png",
          "sha256": "864e88c43302a38461a920119ad0cd90d650f4c99035c257c9264f4f315e8d3d",
          "bytes": 2629582,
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
            "height": 803
          },
          "rect": {
            "x": -120,
            "y": -162.0,
            "width": 1520,
            "height": 730.0
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-1-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot4-20261203/stages/blast-furnace/ground.png",
          "sha256": "51edd550a1145a3d34417808254c582f28edf09beb3fe07ddcc8eb7ca1e37df4",
          "bytes": 492037,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 811,
            "width": 1672,
            "height": 130
          },
          "rect": {
            "x": -460.0,
            "y": 568,
            "width": 2200,
            "height": 171.05263157894737
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-1-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot4-20261203/stages/blast-furnace/foreground.png",
          "sha256": "80fc984f7af7929329d5d9aeb40d8baaca7253c539b88e09afb5ec395a822d96",
          "bytes": 481020,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 819,
            "width": 1672,
            "height": 122
          },
          "rect": {
            "x": -360.0,
            "y": 620,
            "width": 2000,
            "height": 145.93301435406698
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-1-MGS1.jpg"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#24140d",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 811,
        "nativeGroundAtlasY": 811,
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
        "type": "embers",
        "enabled": true,
        "count": 14,
        "color": "#d99b42",
        "label": "sparse furnace embers",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_blast_furnace",
        "name": "FOURNAISE · BASSINS DE FUSION",
        "ep": "MGS1",
        "family": "industrial",
        "sky": [
          "#24140d",
          "#24140d",
          "#24140d"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_blast_furnace",
        "episodeId": "mgs1",
        "name": "Fournaise — bassins de fusion",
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
  root.CQC_LOT4_BLAST_FURNACE_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
