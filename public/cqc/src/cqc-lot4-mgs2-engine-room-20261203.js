/* Original2001PS2-era geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-lot4-mgs2-engine-room-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs2_engine_room",
      "name": "USS DISCOVERY · SALLE DES MACHINES",
      "incarnation": "Metal Gear Solid2SonsOfLiberty (original2001PS2-era geometry shared with Substance); original-era model captures reproduced by Portforward2016; exact release and playback hardware not independently certified",
      "targetCoreIDs": [
        "mgs2_engine_room"
      ],
      "targetEpisodeIDs": [
        "mgs2_engine_room"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Preserved the USS Discovery lower-deck engine-room identity: long chunky grey-green ship-engine bank, four large bright right-angle exhaust bends, smaller mechanical units and corrugated hoses, narrow olive-metal catwalks, thin square rails, pale angular columns and diagonal steel stairs. The actual original-era model captures and secondary extracted geometry establish these features. The original north-south engine axis and multiple floors are deliberately projected into a lateral combat composition; exact hidden connections, engine bay count, apparent depths, unseen rear wall and ceiling lighting are authored adaptations. The foreground walking deck is widened for CQC. No guard, Snake, weapon, HUD, Portforward watermark or map annotations are painted into the scene. The original tanker traversal, guard patrols, laser-trap controls, moving-engine mechanism and ship events are not implemented by this art extension. Sparse dust is authored ambiance; the architecture does not deform or move with fighters. Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.",
        "reviewer": "2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; Core and Versus stage routes plus native parent menu references verified; evidence docs/cqc-reprise/2026-12-03/lot4/qa/runtime/stage-routes.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-24-small.webp",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-engine-room/capture-24.webp",
          "sha256": "153a6dd86d923192eb853bbb41ff4405ae5b353d8f0f5916bfdf3f4486b31794",
          "incarnation": "Metal Gear Solid2SonsOfLiberty (original2001PS2-era geometry shared with Substance); original-era model captures reproduced by Portforward2016; exact release and playback hardware not independently certified",
          "source": "Portforward MGS2 walkthrough capture2016; originalPS2-era geometry. Exact release/playback hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-27-small.webp",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-engine-room/capture-27.webp",
          "sha256": "e171d91573bc05d81374e2ae1d2903dfa0257f44561ba1230164f37932fe78a0",
          "incarnation": "Metal Gear Solid2SonsOfLiberty (original2001PS2-era geometry shared with Substance); original-era model captures reproduced by Portforward2016; exact release and playback hardware not independently certified",
          "source": "Portforward MGS2 walkthrough capture2016; originalPS2-era geometry. Exact release/playback hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "supplementaryGeometryReferences": [
        {
          "url": "https://vgmaps.com/Atlas/PS2/MetalGearSolid2-SonsOfLiberty-USSDiscovery-LowerDecks.png",
          "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-engine-room/geometry.png",
          "sha256": "150fadaba72202effed648f83803c5dbea42aaf5a13fd006e0078e16dc1c7eb4",
          "source": "VGCartography secondary reconstruction of originalPS2-era MGS2SonsOfLiberty geometry; not official art.",
          "type": "secondary_extracted_game_geometry",
          "viewed": true,
          "studyCrop": {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/stages/mgs2-engine-room/geometry-study.png",
            "sha256": "9aa4fcfed281f114219689edf29271400728dd06cb3c41cf2e98fcba9e51e7cd",
            "sourcePixelBounds": [
              300,
              5100,
              1800,
              6800
            ],
            "purpose": "Reference inspection/input crop only; not generated art or modified runtime pixels. Original map preserved unchanged."
          }
        }
      ],
      "layers": [
        {
          "id": "architecture",
          "file": "assets/lot4-20261203/stages/mgs2-engine-room/architecture.png",
          "sha256": "45d8eed6687fcb1119eb9c55fe69759c18f3253901ff6b903905922626e1fca0",
          "bytes": 2223409,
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
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-24-small.webp",
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-27-small.webp"
          ],
          "pixelsEdited": false
        },
        {
          "id": "playable-ground",
          "file": "assets/lot4-20261203/stages/mgs2-engine-room/ground.png",
          "sha256": "3ec4ed55cc8c582f9d4a2c7498a45e9be7653835a66425500473bc47d4655e97",
          "bytes": 702609,
          "width": 1672,
          "height": 941,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 747,
            "width": 1672,
            "height": 194
          },
          "rect": {
            "x": -460.0,
            "y": 568,
            "width": 2200,
            "height": 255.26315789473685
          },
          "referenceURLs": [
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-24-small.webp",
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-27-small.webp"
          ],
          "pixelsEdited": false
        },
        {
          "id": "near-ground-edge",
          "file": "assets/lot4-20261203/stages/mgs2-engine-room/foreground.png",
          "sha256": "556e6732fbb1e01f355fb82782def8a64f371566a9336a30369e1b12124de1d8",
          "bytes": 558773,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "sourceRect": {
            "x": 0,
            "y": 794,
            "width": 1672,
            "height": 147
          },
          "rect": {
            "x": -360.0,
            "y": 620,
            "width": 2000,
            "height": 175.83732057416267
          },
          "referenceURLs": [
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-24-small.webp",
            "https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/metal-gear-solid-2-sons-of-liberty-27-small.webp"
          ],
          "pixelsEdited": false
        }
      ],
      "fillColor": "#101b14",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 747,
        "nativeGroundAtlasY": 747,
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
        "color": "#71876c",
        "label": "sparse tanker engine-room motes",
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgs2_engine_room",
        "name": "USS DISCOVERY · SALLE DES MACHINES",
        "ep": "MGS2",
        "family": "industrial",
        "sky": [
          "#101b14",
          "#101b14",
          "#101b14"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs2_engine_room",
        "episodeId": "mgs2",
        "name": "USS Discovery — salle des machines",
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
  root.CQC_LOT4_MGS2_ENGINE_ROOM_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
