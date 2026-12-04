/* Original2001PS2-era geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot4-mgs2-strut-c-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs2_strut_c",
      "name": "BIG SHELL · RÉFECTOIRE C",
      "incarnation": "Metal Gear Solid2SonsOfLiberty (original2001PS2-era geometry shared with Substance); original-era model captures reproduced by Portforward2016; exact release and playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs2_strut_c"
      ],
      "targetEpisodeIDs": [
        "mgs2_strut_c"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Preserved the StrutC dining hall rather than a generic mess: three rectangular cream tables, restrained olive metal chairs and simple thin legs, grey square floor panels, rear-left green node/cabinet, and the right-side kitchen/service partition with stainless worktop, cream cupboards and dark rectangular extraction canopy. Secondary extracted geometry establishes the full dining layout; the physically inspected Stillman/kitchen captures establish original materials and green-grey lighting. These captures do not by themselves show the complete cafeteria frontage. The side-on composition rearranges the original table orientations into one rear row and widens a clear foreground lane. Exact chair placement, unseen ceiling surfaces, number of fluorescent panels, poster art, cabinet text, countertop fittings and relative room depths are authored adaptations. No Stillman, Raiden, Snake, weapon, item icons, HUD or Portforward watermark is painted into the scene. The original bomb-disposal briefing, kitchen items and restroom puzzle are not implemented by this art extension. Tiny dust motion is authored ambiance; tables and floor are rigid. Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.",
        "reviewer": "2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; Core and Versus stage routes plus native parent menu references verified; evidence docs/cqc-reprise/2026-12-03/lot4/qa/runtime/stage-routes.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-54-small.webp",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-strut-c/capture-54.webp",
          "sha256": "0b5f5faff9bab534f350dc26e19bbf765314afcc2161d502d6d7ed381fcb59e7",
          "incarnation": "Metal Gear Solid2SonsOfLiberty (original2001PS2-era geometry shared with Substance); original-era model captures reproduced by Portforward2016; exact release and playback hardware not independently certified",
          "source": "Portforward MGS2 walkthrough capture2016; originalPS2-era geometry. Exact release/playback hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-55-small.webp",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-strut-c/capture-55.webp",
          "sha256": "bf9bc493f7ef200d5a050722037be3cf30b8a404e658156a4d029d5e8b5b156c",
          "incarnation": "Metal Gear Solid2SonsOfLiberty (original2001PS2-era geometry shared with Substance); original-era model captures reproduced by Portforward2016; exact release and playback hardware not independently certified",
          "source": "Portforward MGS2 walkthrough capture2016; originalPS2-era geometry. Exact release/playback hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PS2/MetalGearSolid2-SonsOfLiberty-BigShell-StrutC.png",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-strut-c/geometry.png",
          "sha256": "82da9319a0727ee9a4e9404d1a273fc19029515f1b9e1ab7d40c71716de0ac54",
          "source": "VGCartography secondary reconstruction of originalPS2-era MGS2SonsOfLiberty geometry; not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true,
          "studyCrop": {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-strut-c/geometry-study.png",
            "sha256": "a060810ef7881e308fda14c610fc6cc60fdd68604504d88932f6e3d10bb5ecf2",
            "sourcePixelBounds": [
              210,
              160,
              1690,
              1090
            ],
            "purpose": "Reference inspection/input crop only; not generated art or modified runtime pixels. Original map preserved unchanged."
          }
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot4-20261203/stages/mgs2-strut-c/architecture.png",
          "sha256": "21829659906205bb406ac54c101723653f3bf5d674be86f0249777a08d3ac69a",
          "bytes": 1961930,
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
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-54-small.webp",
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-55-small.webp"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot4-20261203/stages/mgs2-strut-c/ground.png",
          "sha256": "e52332652ff51f5db3d7049069b5f8528c1f255bee72f92d7bc5a966b5cc0d4f",
          "bytes": 621928,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 723,
            "width": 1672,
            "height": 218
          },
          "rect": {
            "x": -460.0,
            "y": 568,
            "width": 2200,
            "height": 286.8421052631579
          },
          "referenceURLs": [
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-54-small.webp",
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-55-small.webp"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot4-20261203/stages/mgs2-strut-c/foreground.png",
          "sha256": "bdc70dbb2c285a8b9e985ea5c5cf27f4b8e0f0d369c77b7eae7b06b8ae0b25d9",
          "bytes": 480776,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 772,
            "width": 1672,
            "height": 169
          },
          "rect": {
            "x": -360.0,
            "y": 620,
            "width": 2000,
            "height": 202.1531100478469
          },
          "referenceURLs": [
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-54-small.webp",
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-55-small.webp"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#242b23",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 723,
        "nativeGroundAtlasY": 723,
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
        "count": 3,
        "color": "#8c9585",
        "label": "subtle cafeteria dust",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs2_strut_c",
        "name": "BIG SHELL · RÉFECTOIRE C",
        "ep": "MGS2",
        "family": "industrial",
        "sky": [
          "#242b23",
          "#242b23",
          "#242b23"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs2_strut_c",
        "episodeId": "mgs2",
        "name": "Big Shell — réfectoire C",
        "template": "hangar",
        "theme": "industrial",
        "status": "playable-adaptation",
        "artStatus": "native-painted",
        "sourceStatus": "Géométrie PS2 de MGS2, captures originales reproduites et relevé VGCartography ; adaptation latérale CQC.",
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
  root.CQC_LOT4_MGS2_STRUT_C_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
