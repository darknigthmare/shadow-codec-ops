/* Original1998PS1 geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot3-tower-hind-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_tower_hind",
      "name": "TOUR B · TOIT DES COMMUNICATIONS",
      "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model game captures reproduced by Samurai Gamers in 2023; exact playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs1_tower_hind"
      ],
      "targetEpisodeIDs": [
        "mgs1_tower_hind"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Tower B rather than Tower A roof: preserved the very large parabolic communications dish with triangular feed-arm truss and braced pedestal on the right, the flat-roof concrete stairwell house at rear left, the central two-fan ventilation unit, low parapet with two horizontal rail bars, cold concrete slabs and brown grated strips. The saved geometry reference fixes Tower B roof identity; original-model Hind cutscene fixes night palette only. The original roof is navigated in perspective; this side-on CQC projection opens its front combat lane and simplifies the rear depth. Top dish rim may be bounded by camera framing at full zoom; dish apparent angle, unseen wall surfaces, distant mountain silhouettes and foreground drainage lip are authored adaptations. Source map is a secondary reconstruction, not official concept art. No Hind D is painted into the scene; a helicopter encounter is a separate actor system. Snow motion is project-authored environmental presentation, not exact original timing. Three independently drawn native1672x941PNG planes, unchanged source pixels, bounded source crops and preserved aspect ratios. Floor registration y568, plain ground overscan2000 and architecture overscan1520 cover camera +/-220 at zoom0.9..1.15 without repeating architecture; foreground clipped below609 with placement starting620. Native images are not UHD4K. Normal Core and Versus stage selection, live combat with advancing frames, and Academy dropdown/launch routes verified in Chromium. Chronicles verified with an explicitly documented first-duel run-stage fixture; no default-route completeness, victory, or mastery completion certified.",
        "reviewer": "2026-12-03 lot3_stages comparison of original-model captures, geometry study and independently drawn planes; source routes independently verified in Chromium",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Hind-D-Boss-MGS1.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot3/references/stages/tower-hind/hind-boss.jpg",
          "sha256": "55135492325203afb376b52045c3680e2c3a8d3d01eedbd1de1103f237caad1a",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model game captures reproduced by Samurai Gamers in 2023; exact playback hardware not independently certified",
          "source": "Samurai Gamers, Hind D boss guide, original PS1-model cutscene reproduction; used for night palette only, not rooftop geometry.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PSX/MetalGearSolid-CommunicationsTower.png",
          "file": "docs/cqc-reprise/2026-12-03/lot3/references/stages/tower-hind/tower-geometry.png",
          "sha256": "031e88c64e4144ac6cb2e595d9ed265637237e7e5bcc7994838b8fc417371bf0",
          "source": "VGCartography via Video Game Atlas, annotated secondary reconstruction from the original1998PS1 game geometry, not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true,
          "studyCrop": {
            "file": "docs/cqc-reprise/2026-12-03/lot3/references/stages/tower-hind/tower-roof-study.png",
            "sha256": "806758954734801f89e4228bd4e0f3ea6e7342a48bd8ef455188f0d6aefdb933",
            "sourcePixelBounds": [
              850,
              420,
              2120,
              1190
            ],
            "purpose": "Non-destructive reference inspection/input crop only; original map retained unchanged."
          }
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot3-20261203/stages/tower-hind/architecture.png",
          "sha256": "61bbc75cce0c1a9f48e0038bfc8f51b5d365f13381b28f434dad88548fac6505",
          "bytes": 2311823,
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
            "height": 776
          },
          "rect": {
            "x": -120,
            "y": -64,
            "width": 1520,
            "height": 705.4545454545455
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Hind-D-Boss-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot3-20261203/stages/tower-hind/ground.png",
          "sha256": "03c3717c693f13ce05c6ba7ae6be9e81f53ae2bb878fa3c06315d42c61a587df",
          "bytes": 550214,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 788,
            "width": 1672,
            "height": 153
          },
          "rect": {
            "x": -360,
            "y": 568,
            "width": 2000,
            "height": 183.01435406698565
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Hind-D-Boss-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot3-20261203/stages/tower-hind/foreground.png",
          "sha256": "e2aa5718a2a413f78c899e00c004d655faecc2ea8bf91b421485e1a6e12b5d95",
          "bytes": 299816,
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
            "x": -360,
            "y": 620,
            "width": 2000,
            "height": 145.93301435406698
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Hind-D-Boss-MGS1.jpg"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#0a111c",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 788,
        "nativeGroundAtlasY": 788,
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
        "count": 18,
        "color": "#c3d6e5",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_tower_hind",
        "name": "TOUR B · TOIT DES COMMUNICATIONS",
        "ep": "MGS1",
        "family": "industrial",
        "sky": [
          "#0a111c",
          "#0a111c",
          "#0a111c"
        ],
        "weather": "snow",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_tower_hind",
        "episodeId": "mgs1",
        "name": "Tour B — toit des communications",
        "template": "hangar",
        "theme": "industrial",
        "status": "playable-adaptation",
        "artStatus": "native-painted",
        "sourceStatus": "Modèles PS1 de1998, captures originales reproduites et relevé VGCartography ; adaptation latérale CQC.",
        "notes": "Sol stable568, architecture rigide et trois plans indépendants. Le Hind reste un acteur indépendant du décor."
      }
    }
  ]
};
  const previous = root.CQC_STAGE_LAYER_DATA || { stages: [] };
  const existing = (previous.stages || []).find(stage => stage.id === addition.stages[0].id);
  if (existing && JSON.stringify(existing) !== JSON.stringify(addition.stages[0])) {
    throw Error('Conflicting lot3 stage registration.');
  }
  if (!existing) {
    root.CQC_STAGE_LAYER_DATA = { ...previous, stages: [...(previous.stages || []), ...addition.stages] };
    if (root.CQC_STAGE_LAYER_ENGINE?.createRenderer) {
      root.CQC_STAGE_LAYERS = root.CQC_STAGE_LAYER_ENGINE.createRenderer(root.CQC_STAGE_LAYER_DATA);
    }
  }
  root.CQC_LOT3_TOWER_HIND_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
