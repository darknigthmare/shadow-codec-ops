/* Original1998PS1 geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot3-first-wolf-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_first_wolf",
      "name": "PASSAGE SOUTERRAIN · PREMIÈRE EMBUSCADE",
      "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model game captures reproduced by Samurai Gamers in 2023; exact playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs1_first_wolf"
      ],
      "targetEpisodeIDs": [
        "mgs1_first_wolf"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Preserved the first Wolf indoor Underground Passage identity: jade-green damp concrete bunker, elevated frontal gallery and square wire-mesh rail, squared riveted steel supports, X-braced rear panels, ceiling pipes, right-hand stairs to the gallery, small left barrel and floor-edge drainage grates. Actual scoped and overhead original-model captures were compared with the saved secondary geometry reconstruction. The original encounter is viewed along a long narrow three-dimensional passage; this CQC stage projects the north gallery into a lateral combat lane. Corridor length, column spacing, hidden surfaces, wider flat foreground and faint dust animation are authored adaptations. The cropped top ceiling is outside the combat composition. No Wolf, Snake, Meryl, scope UI or laser is painted into the background. This arena does not by itself implement the original sniper boss logic. Three independently drawn native1672x941PNG planes, unchanged source pixels, bounded source crops and preserved aspect ratios. Floor registration y568, plain ground overscan2000 and architecture overscan1520 cover camera +/-220 at zoom0.9..1.15 without repeating architecture; foreground clipped below609 with placement starting620. Native images are not UHD4K. Normal Core and Versus stage selection, live combat with advancing frames, and Academy dropdown/launch routes verified in Chromium. Chronicles verified with an explicitly documented first-duel run-stage fixture; no default-route completeness, victory, or mastery completion certified.",
        "reviewer": "2026-12-03 lot3_stages comparison of original-model captures, geometry study and independently drawn planes; source routes independently verified in Chromium",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Sniper-Wolf-Boss-Guide-2-MGS1.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot3/references/stages/first-wolf/wolf-boss.jpg",
          "sha256": "3d75f4c554a488f12d0fa8eddb960b3ddb24d3ed41056c9eb2ddc881095efcae",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model game captures reproduced by Samurai Gamers in 2023; exact playback hardware not independently certified",
          "source": "Samurai Gamers, first Sniper Wolf boss guide, original PS1-model scoped view of the upper gallery; used for gallery mesh, steel supports, pipes and jade lighting.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Passage-Medical-Room-Walkthrough-2-MGS1.jpg",
          "file": "docs/cqc-reprise/2026-12-03/lot3/references/stages/first-wolf/wolf-meryl.jpg",
          "sha256": "a0f367fa2bbec8c692383fde84a2f6a6dc21afc9d8742ef643bc8a956156d8d9",
          "incarnation": "Metal Gear Solid (1998 original PlayStation visual geometry); original-model game captures reproduced by Samurai Gamers in 2023; exact playback hardware not independently certified",
          "source": "Samurai Gamers, Underground Passage walkthrough, original PS1-model top-down capture; used for floor slabs and muted green bunker palette.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PSX/MetalGearSolid-Cave&UndergroundPassage.png",
          "file": "docs/cqc-reprise/2026-12-03/lot3/references/stages/first-wolf/passage-geometry.png",
          "sha256": "02363b921df3194c4eb673814ab8f59e91857e27d7cc30518170fa974e4af2a9",
          "source": "VGCartography via Video Game Atlas, annotated secondary reconstruction from the original1998PS1 game geometry, not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true,
          "studyCrop": {
            "file": "docs/cqc-reprise/2026-12-03/lot3/references/stages/first-wolf/wolf-gallery-study.png",
            "sha256": "789027e49252d9616ef923fb2da73ec841a31dc76c5b52b10ae25e4f231c4c8b",
            "sourcePixelBounds": [
              235,
              1045,
              860,
              1390
            ],
            "purpose": "Non-destructive reference inspection/input crop only; original map retained unchanged."
          }
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot3-20261203/stages/first-wolf/architecture.png",
          "sha256": "32753af355384966fc76858f2f8c38a140c08d2b4bf2edc9f4521d9a94e62337",
          "bytes": 2511587,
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
            "height": 768
          },
          "rect": {
            "x": -120,
            "y": -130.18181818181813,
            "width": 1520,
            "height": 698.1818181818181
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Sniper-Wolf-Boss-Guide-2-MGS1.jpg",
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Passage-Medical-Room-Walkthrough-2-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot3-20261203/stages/first-wolf/ground.png",
          "sha256": "3d68562183145bbfb076fa34495b05a5fd51c001dff6fa87ad258b434ebddf86",
          "bytes": 608119,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 763,
            "width": 1672,
            "height": 178
          },
          "rect": {
            "x": -360,
            "y": 568,
            "width": 2000,
            "height": 212.91866028708134
          },
          "referenceURLs": [
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Sniper-Wolf-Boss-Guide-2-MGS1.jpg",
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Passage-Medical-Room-Walkthrough-2-MGS1.jpg"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot3-20261203/stages/first-wolf/foreground.png",
          "sha256": "4e82a7fff9d579815b90702d704b405d5ba04a1cefc2d58bd9a70b3c85f2672c",
          "bytes": 413927,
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
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Sniper-Wolf-Boss-Guide-2-MGS1.jpg",
            "https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Passage-Medical-Room-Walkthrough-2-MGS1.jpg"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#102b24",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 763,
        "nativeGroundAtlasY": 763,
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
        "type": "embers",
        "enabled": true,
        "count": 5,
        "color": "#6a8a78",
        "label": "sparse bunker dust motes",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_first_wolf",
        "name": "PASSAGE SOUTERRAIN · PREMIÈRE EMBUSCADE",
        "ep": "MGS1",
        "family": "industrial",
        "sky": [
          "#102b24",
          "#102b24",
          "#102b24"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_first_wolf",
        "episodeId": "mgs1",
        "name": "Passage souterrain — première embuscade",
        "template": "hangar",
        "theme": "industrial",
        "status": "playable-adaptation",
        "artStatus": "native-painted",
        "sourceStatus": "Modèles PS1 de1998, captures originales reproduites et relevé VGCartography ; adaptation latérale CQC.",
        "notes": "Sol stable568, architecture rigide et trois plans indépendants. Le duel de tireur reste un système de boss indépendant du décor."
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
  root.CQC_LOT3_FIRST_WOLF_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
