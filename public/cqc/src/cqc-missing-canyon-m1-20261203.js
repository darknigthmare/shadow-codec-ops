/* The original MGS1 Canyon is adapted to CQC side-on combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-missing-canyon-m1-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_canyon_m1",
      "name": "CANYON · APPROCHE DU M1",
      "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry), Canyon M1 arena; original-model screenshots reproduced by 2023 walkthroughs, exact playback hardware not certified",
      "targetCoreIDs": [
        "mgs1_canyon_m1"
      ],
      "targetEpisodeIDs": [
        "mgs1_canyon_m1"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Reviewed against the saved original-model PS1 screenshots and VGCartography secondary reconstruction of the original game geometry. Preserved narrow canyon enclosure with high dark rock walls and white snow caps, cold teal snow palette, recessed north reinforced cargo shutter, two cameras on its upper corners, the rear-right cylindrical tank and pipework, and squat concrete side-door enclosures. Side-on projection, visible sky, hidden wall surfaces, simplified open combat width and snowbank placement are explicit CQC adaptations; no absolute topographic1:1, exact hardware or canonical snow timing claimed. Three independent native1672x941PNG planes, source rectangles exclude unused transparent space and the old near snowbank from the far room. Fixed ground y568, the plain snow plane overscans laterally to cover the full camera range without repeating any landmark or texture strip; nearer snowbank starts below620 and cannot obscure fighter legs. Subtle project snowfall is environmental presentation. No M1 painted into backdrop, so actual tank remains an independent actor and this stage does not itself implement a tank boss encounter. Core, Versus and Academy browser combat verified. Chronicles verified with an explicitly targeted first-duel fixture.",
        "reviewer": "2026-12-03 missing_stages physical comparison of source captures, geometry map and three native painted planes; parent browser runtime verified",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_40.png",
          "file": "docs/cqc-reprise/2026-12-03/lot2/references/canyon-m1/tank-original.png",
          "sha256": "9fe9b3ab123a17b70f9f9f15a346af7263ca6d38f34557d53864dc3d597e0208",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry), Canyon M1 arena; original-model screenshots reproduced by 2023 walkthroughs, exact playback hardware not certified",
          "source": "Original PS1-model game capture reproduced in Dayngls Game Guides, MGS walkthrough, 23 October 2023; version metadata does not independently establish original hardware.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-M1-Tank-Boss-MGS1.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot2/references/canyon-m1/tank-boss.jpg",
          "sha256": "b01dac70f0fa98f64c68d13ebb85533c882a421d3f8ac2e0f52f626218fd9eb6",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry), Canyon M1 arena; original-model screenshots reproduced by 2023 walkthroughs, exact playback hardware not certified",
          "source": "Original PS1-model game capture reproduced in Samurai Gamers, Canyon walkthrough, 2023; version metadata does not independently establish original hardware.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PSX/MetalGearSolid-Canyon.png",
          "file": "docs/cqc-reprise/2026-12-03/lot2/references/canyon-m1/canyon-map.png",
          "sha256": "46dbb97a448bbaebb5ca790dd4b8eb09e272672133c30e98bbbb808605e7cfb7",
          "source": "VGCartography via Video Game Atlas, secondary annotated reconstruction from original game geometry, not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true
        }
      ],
      "layers": [
        {
          "id": "cliff-and-gate",
          "file": "assets/missing-20261203/stages/canyon-m1/canyon.png",
          "sha256": "5581e0c20b81e64dae5c65e501d03ebe3ddeaae83b68d5a1c7228d0dcccabceb",
          "bytes": 3100365,
          "width": 1672,
          "height": 941,
          "role": "architecture",
          "phase": "background",
          "parallax": 0.18,
          "transparent": false,
          "rect": {
            "x": -50,
            "y": -59.27272727272725,
            "width": 1380,
            "height": 627.2727272727273
          },
          "referenceURLs": [
            "https://daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_40.png",
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-M1-Tank-Boss-MGS1.jpg"
          ],
          "pixelsEdited": false,
          "sourceRect": {
            "x": 0,
            "y": 0,
            "width": 1672,
            "height": 760
          }
        },
        {
          "id": "snow-ground",
          "file": "assets/missing-20261203/stages/canyon-m1/ground.png",
          "sha256": "fa1137025d75d2c0d4fec333143dd3351f681c2b4f261981a6061d79f4bc9f97",
          "bytes": 752335,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "rect": {
            "x": -260,
            "y": 568,
            "width": 1800,
            "height": 233.61244019138755
          },
          "referenceURLs": [
            "https://daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_40.png",
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-M1-Tank-Boss-MGS1.jpg"
          ],
          "pixelsEdited": false,
          "sourceRect": {
            "x": 0,
            "y": 724,
            "width": 1672,
            "height": 217
          }
        },
        {
          "id": "near-snowbank",
          "file": "assets/missing-20261203/stages/canyon-m1/snowbank.png",
          "sha256": "428c107a708d795febbdc6ce58e274d62b4f6a747ac1ad011226a6cd8a3c63c3",
          "bytes": 361770,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "rect": {
            "x": -260,
            "y": 620,
            "width": 1800,
            "height": 131.3397129186603
          },
          "referenceURLs": [
            "https://daynglsgameguides.com/wp-content/uploads/2023/09/Snapshot_40.png",
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-M1-Tank-Boss-MGS1.jpg"
          ],
          "pixelsEdited": false,
          "sourceRect": {
            "x": 0,
            "y": 819,
            "width": 1672,
            "height": 122
          }
        }
      ],
      "fillColor": "#8ab3bc",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 724,
        "nativeGroundAtlasY": 724,
        "sourceRectAtlas": true,
        "sharedNativePixelScale": 0.7655502392344498,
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
        "type": "snow",
        "enabled": true,
        "count": 22,
        "color": "#d0e7e8",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_canyon_m1",
        "name": "CANYON · APPROCHE DU M1",
        "ep": "MGS1",
        "family": "snow",
        "sky": [
          "#10242c",
          "#10242c",
          "#10242c"
        ],
        "weather": "snow",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_canyon_m1",
        "episodeId": "mgs1",
        "name": "Canyon — approche du M1",
        "template": "ravine",
        "theme": "snow",
        "status": "playable-adaptation",
        "artStatus": "native-painted",
        "sourceStatus": "Captures des modèles PS1 et relevé de géométrie VGCartography ; adaptation latérale CQC.",
        "notes": "Sol stable, neige ambiante. M1 reste un acteur indépendant du décor."
      }
    }
  ]
};
  const previous = root.CQC_STAGE_LAYER_DATA || { stages: [] };
  const existing = (previous.stages || []).find(stage => stage.id === addition.stages[0].id);
  if (existing && JSON.stringify(existing) !== JSON.stringify(addition.stages[0])) {
    throw Error('Conflicting Canyon stage registration.');
  }
  if (!existing) {
    root.CQC_STAGE_LAYER_DATA = { ...previous, stages: [...(previous.stages || []), ...addition.stages] };
    if (root.CQC_STAGE_LAYER_ENGINE?.createRenderer) {
      root.CQC_STAGE_LAYERS = root.CQC_STAGE_LAYER_ENGINE.createRenderer(root.CQC_STAGE_LAYER_DATA);
    }
  }
  root.CQC_MISSING_CANYON_M1_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
