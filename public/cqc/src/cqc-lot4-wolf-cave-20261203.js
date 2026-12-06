/* Original1998PS1 geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot4-wolf-cave-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_wolf_cave",
      "name": "CAVERNE · REPAIRE DES LOUPS",
      "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs1_wolf_cave"
      ],
      "targetEpisodeIDs": [
        "mgs1_wolf_cave"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Preserved the original low angular dark olive rock, cyan-white snow tongues, narrow low crawl opening and green military door frame at the Underground Passage side. Actual normal-view original-model cave screenshots and a secondary original-geometry reconstruction were compared; the night-vision capture is retained as contextual reference only, not a color target. This lateral fighting view combines the attested cave material and two endpoints into a widened clear lane. Relative doorway/opening position, unseen ceiling surfaces, precise rock contours, hidden wet patch and brightness balance are authored adaptations. No wolves, pups, Meryl, Snake, box, HUD or item icons are painted into the scene. The original eye adaptation and wolf/box interaction remain gameplay systems outside this art extension. Fine cold dust is authored ambiance, not falling snow or canonical timing. Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.",
        "reviewer": "2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; Core and Versus stage routes plus native parent menu references verified; evidence docs/cqc-reprise/2026-12-03/lot4/qa/runtime/stage-routes.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_71.png?w=1280&ssl=1",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/wolf-cave/wolf-capture-71.png",
          "sha256": "084c3dde9ebc606a69f814cc492f847f25cd975273bbb401417cc00c1f5cc753",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
          "source": "Dayngls2023 walkthrough capture of original1998PS1 models through MasterCollection. Exact platform/hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_74.png?w=1280&ssl=1",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/wolf-cave/wolf-capture-74.png",
          "sha256": "a182e488a4fa26e8ba518c39ed3d3c5db6dcf2172b21e6690b4a3fa362200562",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified",
          "source": "Dayngls2023 walkthrough capture of original1998PS1 models through MasterCollection. Exact platform/hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PSX/MetalGearSolid-Cave&UndergroundPassage.png",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/wolf-cave/cave-passage-geometry.png",
          "sha256": "02363b921df3194c4eb673814ab8f59e91857e27d7cc30518170fa974e4af2a9",
          "source": "VGCartography secondary reconstruction of originalPS1 geometry; not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true,
          "studyCrop": {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/wolf-cave/cave-study.png",
            "sha256": "fe78ad2b239ff73e63f408ce427a38d656503a61b390741277c17a5c5895b196",
            "sourcePixelBounds": [
              0,
              2090,
              1510,
              3154
            ],
            "purpose": "Reference inspection/input crop only; not generated art or modified runtime pixels. Original map preserved unchanged."
          }
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot4-20261203/stages/wolf-cave/architecture.png",
          "sha256": "256a9229a5d7d149e292ea1e85eb30fa9453a876e92d31e538cd83963a98d296",
          "bytes": 2793590,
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
            "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_71.png?w=1280&ssl=1",
            "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_74.png?w=1280&ssl=1"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot4-20261203/stages/wolf-cave/ground.png",
          "sha256": "4353707750a381c3cd665a3feafa58e6d7fd4e01d2d5a6e6270c3dc902f4c5ea",
          "bytes": 746960,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 736,
            "width": 1672,
            "height": 205
          },
          "rect": {
            "x": -460.0,
            "y": 568,
            "width": 2200,
            "height": 269.7368421052632
          },
          "referenceURLs": [
            "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_71.png?w=1280&ssl=1",
            "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_74.png?w=1280&ssl=1"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot4-20261203/stages/wolf-cave/foreground.png",
          "sha256": "d9fbcc4440273e9d51526132e64f996bb3269415081b4b06248d0bd1f2db90f0",
          "bytes": 505712,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 828,
            "width": 1672,
            "height": 113
          },
          "rect": {
            "x": -360.0,
            "y": 620,
            "width": 2000,
            "height": 135.16746411483254
          },
          "referenceURLs": [
            "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_71.png?w=1280&ssl=1",
            "https://i0.wp.com/daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_74.png?w=1280&ssl=1"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#10211f",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 736,
        "nativeGroundAtlasY": 736,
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
        "count": 4,
        "color": "#a0bac0",
        "label": "subtle cold cave motes",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_wolf_cave",
        "name": "CAVERNE · REPAIRE DES LOUPS",
        "ep": "MGS1",
        "family": "natural",
        "sky": [
          "#10211f",
          "#10211f",
          "#10211f"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_wolf_cave",
        "episodeId": "mgs1",
        "name": "Caverne — repaire des loups",
        "template": "cave",
        "theme": "natural",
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
  root.CQC_LOT4_WOLF_CAVE_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
