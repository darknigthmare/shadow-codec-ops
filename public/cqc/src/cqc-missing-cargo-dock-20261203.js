/* Cargo Dock is a side-on CQC adaptation of the referenced original MGS1 room. */
(function (root) {
  'use strict';
  const addition = {
  "version": "cqc-missing-cargo-dock-20261203/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgs1_cargo_dock",
      "name": "CARGO DOCK · QUAI D’INFILTRATION",
      "incarnation": "Metal Gear Solid (1998 PlayStation geometry), shown in Master Collection Vol. 1 2023 screenshots and the KONAMI beginner infiltration map",
      "targetCoreIDs": [
        "mgs1_cargo_dock"
      ],
      "targetEpisodeIDs": [
        "mgs1_cargo_dock"
      ],
      "approved": true,
      "candidateOnly": false,
      "status": "native_source_reviewed_runtime_verified",
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "fidelity": "closest_supported",
        "notes": "Reviewed against the saved original-model screenshots and official KONAMI Cargo Dock map. Preserved room enclosure, cold blue concrete/fluorescent palette, four banks of two-high ribbed blue-gray crates, central aisle, north cargo elevator truss and caution edge, small crates, pale forklift at northeast, damp floor and southern green-lit infiltration water. Side-on fighting camera, hidden surfaces, regular uninterrupted lane and perceived crate spacing are explicit CQC adaptations. Screenshots are Master Collection reproductions of original PS1 geometry; exact original hardware is not certified. Native painted room 1672x941, dock1672x940, water1672x941. No claim of UHD, pixel-for-pixel topology or canonical water timing. Five real registered planes from three independent native PNGs. Source rectangles remove only unused transparent canvas and do not edit pixels. Dry floor top calibrated to y568, water fully below y662 and does not change collision. Only water surface animates horizontally2px with subtle opacity, rails and architecture stay rigid. Core, Versus and Academy browser combat verified. Chronicles verified with an explicitly targeted first-duel fixture.",
        "reviewer": "2026-12-03 missing_stages physical comparison of sources and three native painted planes; parent browser runtime verified",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://www.gamepur.com/wp-content/uploads/2023/10/cargo-dock-in-metal-gear-solid-master-collection-vol-1.jpg?w=1024",
          "file": "docs/cqc-reprise/2026-12-03/lot2/references/cargo-dock/cargo-master.jpg",
          "sha256": "f5056d6dbe2d9fdd77ab97a9d8691f79f2c3e8f4db5617e7d2bdae596cd44ff3",
          "incarnation": "Metal Gear Solid (1998 PlayStation geometry), shown in Master Collection Vol. 1 2023 screenshots and the KONAMI beginner infiltration map",
          "source": "Gamepur, Jamie Moorcroft-Sharp, 24 October 2023. Original PS1 models shown through Master Collection; exact emulation/hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://www.gamepur.com/wp-content/uploads/2023/10/forklift-truck-in-cargo-dock-in-metal-gear-solid.jpg?w=1024",
          "file": "docs/cqc-reprise/2026-12-03/lot2/references/cargo-dock/forklift-master.jpg",
          "sha256": "592959507126d1ee64513ee2ee24906c52efc485d0f169b4a7229c7e9c3c95e7",
          "incarnation": "Metal Gear Solid (1998 PlayStation geometry), shown in Master Collection Vol. 1 2023 screenshots and the KONAMI beginner infiltration map",
          "source": "Gamepur, Jamie Moorcroft-Sharp, 24 October 2023. Original PS1 models shown through Master Collection; exact emulation/hardware not certified.",
          "sourceType": "original_game_capture",
          "viewed": true,
          "exactHardwareCertified": false
        },
        {
          "url": "https://metalgear.konami.net/manual/mc1/mgs1/pc/en/img/19_01.png",
          "file": "docs/cqc-reprise/2026-12-03/lot2/references/cargo-dock/konami-map.png",
          "sha256": "5f8ce4f61a3ccab7460b956c6c5a64bd3f3eecc48ea57f70260e18596fc8bd3c",
          "incarnation": "Metal Gear Solid (1998 PlayStation geometry), shown in Master Collection Vol. 1 2023 screenshots and the KONAMI beginner infiltration map",
          "source": "KONAMI official beginner infiltration map",
          "sourceType": "official_art",
          "viewed": true,
          "exactHardwareCertified": false
        }
      ],
      "layers": [
        {
          "id": "room",
          "file": "assets/missing-20261203/stages/cargo-dock/room.png",
          "sha256": "eddae55c23ca4ccda46b57752eebd347a21e845032b0f22ae67bee94086a1046",
          "bytes": 2433474,
          "width": 1672,
          "height": 941,
          "role": "architecture",
          "phase": "background",
          "parallax": 0.18,
          "transparent": false,
          "rect": {
            "x": -50,
            "y": -56.66267942583727,
            "width": 1380,
            "height": 776.6626794258373
          },
          "referenceURLs": [
            "https://www.gamepur.com/wp-content/uploads/2023/10/cargo-dock-in-metal-gear-solid-master-collection-vol-1.jpg?w=1024",
            "https://www.gamepur.com/wp-content/uploads/2023/10/forklift-truck-in-cargo-dock-in-metal-gear-solid.jpg?w=1024",
            "https://metalgear.konami.net/manual/mc1/mgs1/pc/en/img/19_01.png"
          ],
          "pixelsEdited": false
        },
        {
          "id": "dock",
          "file": "assets/missing-20261203/stages/cargo-dock/ground.png",
          "sha256": "7ae5843b0121ccc07015ca7150d6f5d3b6365cf094394a8795cd3c7d40fe28e4",
          "bytes": 430431,
          "width": 1672,
          "height": 940,
          "role": "ground",
          "phase": "background",
          "parallax": 1,
          "transparent": true,
          "rect": {
            "x": 0,
            "y": 565.7033492822967,
            "width": 1280,
            "height": 96.45933014354067
          },
          "referenceURLs": [
            "https://www.gamepur.com/wp-content/uploads/2023/10/cargo-dock-in-metal-gear-solid-master-collection-vol-1.jpg?w=1024",
            "https://www.gamepur.com/wp-content/uploads/2023/10/forklift-truck-in-cargo-dock-in-metal-gear-solid.jpg?w=1024",
            "https://metalgear.konami.net/manual/mc1/mgs1/pc/en/img/19_01.png"
          ],
          "pixelsEdited": false,
          "sourceRect": {
            "x": 0,
            "y": 717,
            "width": 1672,
            "height": 126
          },
          "edgeRepeatPixels": 64,
          "edgeRepeatReviewed": true
        },
        {
          "id": "water",
          "file": "assets/missing-20261203/stages/cargo-dock/water.png",
          "sha256": "589c1db8ac5972f22eee8fb5230cf394703401375666d62bfdfc15b6697f5933",
          "bytes": 307173,
          "width": 1672,
          "height": 941,
          "role": "ambient",
          "phase": "foreground",
          "parallax": 1.12,
          "transparent": true,
          "rect": {
            "x": -260,
            "y": 662.1626794258374,
            "width": 1800,
            "height": 111.96172248803828
          },
          "referenceURLs": [
            "https://www.gamepur.com/wp-content/uploads/2023/10/cargo-dock-in-metal-gear-solid-master-collection-vol-1.jpg?w=1024",
            "https://www.gamepur.com/wp-content/uploads/2023/10/forklift-truck-in-cargo-dock-in-metal-gear-solid.jpg?w=1024",
            "https://metalgear.konami.net/manual/mc1/mgs1/pc/en/img/19_01.png"
          ],
          "pixelsEdited": false,
          "sourceRect": {
            "x": 0,
            "y": 837,
            "width": 1672,
            "height": 104
          },
          "ambient": true,
          "motion": {
            "xAmplitude": 2,
            "yAmplitude": 0,
            "speed": 0.34,
            "phase": 0,
            "opacityAmplitude": 0.018
          }
        },
        {
          "id": "near-left-rail",
          "file": "assets/missing-20261203/stages/cargo-dock/water.png",
          "sha256": "589c1db8ac5972f22eee8fb5230cf394703401375666d62bfdfc15b6697f5933",
          "bytes": 307173,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "rect": {
            "x": -260,
            "y": 625.5598086124403,
            "width": 75.35885167464114,
            "height": 36.602870813397125
          },
          "referenceURLs": [
            "https://www.gamepur.com/wp-content/uploads/2023/10/cargo-dock-in-metal-gear-solid-master-collection-vol-1.jpg?w=1024",
            "https://www.gamepur.com/wp-content/uploads/2023/10/forklift-truck-in-cargo-dock-in-metal-gear-solid.jpg?w=1024",
            "https://metalgear.konami.net/manual/mc1/mgs1/pc/en/img/19_01.png"
          ],
          "pixelsEdited": false,
          "sourceRect": {
            "x": 0,
            "y": 803,
            "width": 70,
            "height": 34
          }
        },
        {
          "id": "near-right-rail",
          "file": "assets/missing-20261203/stages/cargo-dock/water.png",
          "sha256": "589c1db8ac5972f22eee8fb5230cf394703401375666d62bfdfc15b6697f5933",
          "bytes": 307173,
          "width": 1672,
          "height": 941,
          "role": "foreground",
          "phase": "foreground",
          "parallax": 1.15,
          "transparent": true,
          "rect": {
            "x": 1462.4880382775118,
            "y": 625.5598086124403,
            "width": 77.51196172248804,
            "height": 36.602870813397125
          },
          "referenceURLs": [
            "https://www.gamepur.com/wp-content/uploads/2023/10/cargo-dock-in-metal-gear-solid-master-collection-vol-1.jpg?w=1024",
            "https://www.gamepur.com/wp-content/uploads/2023/10/forklift-truck-in-cargo-dock-in-metal-gear-solid.jpg?w=1024",
            "https://metalgear.konami.net/manual/mc1/mgs1/pc/en/img/19_01.png"
          ],
          "pixelsEdited": false,
          "sourceRect": {
            "x": 1600,
            "y": 803,
            "width": 72,
            "height": 34
          }
        }
      ],
      "fillColor": "#10202a",
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 720,
        "nativeGroundAtlasY": 720,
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
        "type": "none",
        "enabled": false
      },
      "legacyVisualDefinition": {
        "id": "mgs1_cargo_dock",
        "name": "CARGO DOCK · QUAI D’INFILTRATION",
        "ep": "MGS1",
        "family": "industrial",
        "sky": [
          "#10202a",
          "#10202a",
          "#10202a"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgs1_cargo_dock",
        "episodeId": "mgs1",
        "name": "Cargo Dock — quai d’infiltration",
        "template": "hangar",
        "theme": "hangar",
        "status": "playable-adaptation",
        "artStatus": "native-painted",
        "sourceStatus": "Références PS1 via Master Collection et plan KONAMI ; adaptation latérale CQC.",
        "notes": "Sol stable, eau séparée du duel, lieu réinterprété en caméra latérale."
      }
    }
  ]
};
  const previous = root.CQC_STAGE_LAYER_DATA || { stages: [] };
  const existing = (previous.stages || []).find(stage => stage.id === addition.stages[0].id);
  if (existing && JSON.stringify(existing) !== JSON.stringify(addition.stages[0])) {
    throw Error('Conflicting Cargo Dock stage registration.');
  }
  if (!existing) {
    root.CQC_STAGE_LAYER_DATA = { ...previous, stages: [...(previous.stages || []), ...addition.stages] };
    if (root.CQC_STAGE_LAYER_ENGINE?.createRenderer) {
      root.CQC_STAGE_LAYERS = root.CQC_STAGE_LAYER_ENGINE.createRenderer(root.CQC_STAGE_LAYER_DATA);
    }
  }
  root.CQC_MISSING_CARGO_DOCK_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
