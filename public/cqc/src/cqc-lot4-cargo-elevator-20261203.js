/* Original1998PS1 geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot4-cargo-elevator-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_cargo_elevator",
      "name": "MONTE-CHARGE · PUITS INDUSTRIEL",
      "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs1_cargo_elevator"
      ],
      "targetEpisodeIDs": [
        "mgs1_cargo_elevator"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Preserved the large square blue-grey freight deck, faded white cross deck marking, dense vertical shaft pipes, black guide rails, massive riveted square supports, low safety edge, two cool wall lamps and small right control box. Original top-down cage geometry is reprojected to a lateral arena, with authored shaft breadth, exposed rear wall and a clear foreground lane. The original descending elevator ride, enemies and control-panel interaction are not implemented by this art extension. The floor is fixed in world coordinates during fighting; no artificial up/down platform oscillation or moving architecture is claimed. Sparse dust is authored ambiance. Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.",
        "reviewer": "2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; Core and Versus stage routes plus native parent menu references verified; evidence docs/cqc-reprise/2026-12-03/lot4/qa/runtime/stage-routes.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-2-MGS1.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/cargo-elevator/elevator-capture.jpg",
          "sha256": "f09a2a798f9e5ab0d73e57b7ec362a6801c277a5d0ee5e9ec6ad8e525d4b346a",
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
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/cargo-elevator/elevator-study.png",
            "sha256": "46bb07534a25ad6c96b32addb1e400bb82351cfa9d8168a7595451071dcadf1c",
            "sourcePixelBounds": [
              800,
              1150,
              2010,
              1970
            ],
            "purpose": "Reference inspection/input crop only; not generated art or modified runtime pixels. Original map preserved unchanged."
          }
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot4-20261203/stages/cargo-elevator/architecture.png",
          "sha256": "59c2745aff3850ee2e87d7830c0ca389069b4bf1cfac7c6116f1a4b6b3018949",
          "bytes": 2274381,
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
            "y": -80,
            "width": 1520,
            "height": 855.4545454545455
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-2-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot4-20261203/stages/cargo-elevator/ground.png",
          "sha256": "d9799f8dfaa5bf1a532cf2c6fcbe14a6792bc4eb8cfe0aefd3e470c2f9600b29",
          "bytes": 763233,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 739,
            "width": 1672,
            "height": 202
          },
          "rect": {
            "x": -460.0,
            "y": 568,
            "width": 2200,
            "height": 265.7894736842105
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-2-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot4-20261203/stages/cargo-elevator/foreground.png",
          "sha256": "9b01fd9a2686a1cf20bf78eb614c34e476f8d015a6faeec733d1c7df95a5ee92",
          "bytes": 477248,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 811,
            "width": 1672,
            "height": 130
          },
          "rect": {
            "x": -360.0,
            "y": 620,
            "width": 2000,
            "height": 155.5023923444976
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-2-MGS1.jpg"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#0a141b",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 739,
        "nativeGroundAtlasY": 739,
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
        "color": "#72909c",
        "label": "sparse shaft dust",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_cargo_elevator",
        "name": "MONTE-CHARGE · PUITS INDUSTRIEL",
        "ep": "MGS1",
        "family": "industrial",
        "sky": [
          "#0a141b",
          "#0a141b",
          "#0a141b"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_cargo_elevator",
        "episodeId": "mgs1",
        "name": "Monte-charge — puits industriel",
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
  root.CQC_LOT4_CARGO_ELEVATOR_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
