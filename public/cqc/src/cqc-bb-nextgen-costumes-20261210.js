/* Independently reviewed static MGS4 presentation. Original bodies remain untouched. */
(function (root) {
  'use strict';
  if (root.CQC_BB_NEXTGEN_COSTUMES_20261210) return;
  const planned = [
  {
    "uid": "core__laughing_octopus",
    "id": "mgs4-nextgen",
    "displayHeight": 230
  },
  {
    "uid": "archive__laughing_beauty",
    "id": "mgs4-nextgen",
    "displayHeight": 230
  },
  {
    "uid": "core__raging_raven",
    "id": "mgs4-nextgen",
    "displayHeight": 245
  },
  {
    "uid": "archive__raging_beauty",
    "id": "mgs4-nextgen",
    "displayHeight": 225
  },
  {
    "uid": "core__crying_wolf",
    "id": "mgs4-nextgen",
    "displayHeight": 195
  },
  {
    "uid": "archive__crying_beauty",
    "id": "mgs4-nextgen",
    "displayHeight": 230
  },
  {
    "uid": "core__screaming_mantis",
    "id": "mgs4-nextgen",
    "displayHeight": 245
  },
  {
    "uid": "archive__screaming_beauty",
    "id": "mgs4-nextgen",
    "displayHeight": 225
  }
];
  const additions = [
  {
    "uid": "core__laughing_octopus",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "core__laughing_octopus",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original MGS4 PS32008 Beast armored tentacle form",
        "sources": [
          {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/c4b6240acfe8-laughing-octopus-mgs4-official.png",
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_17.png",
            "sha256": "c4b6240acfe8c76a7597a75b437420a069c0db17e996b2e2b787ef1f7b1ecf51",
            "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/core__laughing_octopus/references/ps3-13505s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=13505",
            "sha256": "c64a94459c1907ec8063c42b7a208344c9d1735f4bf43ef788d2f0d420892c5f",
            "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/core__laughing_octopus/references/ps3-13506s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=13506",
            "sha256": "61212f1cc1d51d6a2104a34443f759206e66ff2a6f366d8eb4f12b72260b09a7",
            "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__laughing_octopus",
        "name": "LAUGHING OCTOPUS",
        "game": "Metal Gear Solid4: Guns of the Patriots (PS3,2008)",
        "incarnation": "Original MGS4 PS32008 Beast armored tentacle form",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1366,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/core__laughing_octopus/right.png": 1366,
          "assets/bb-nextgen-20261210/core__laughing_octopus/left.png": 1397
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__laughing_octopus",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/c4b6240acfe8-laughing-octopus-mgs4-official.png",
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_17.png",
              "sha256": "c4b6240acfe8c76a7597a75b437420a069c0db17e996b2e2b787ef1f7b1ecf51",
              "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/core__laughing_octopus/references/ps3-13505s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=13505",
              "sha256": "c64a94459c1907ec8063c42b7a208344c9d1735f4bf43ef788d2f0d420892c5f",
              "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/core__laughing_octopus/references/ps3-13506s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=13506",
              "sha256": "61212f1cc1d51d6a2104a34443f759206e66ff2a6f366d8eb4f12b72260b09a7",
              "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/c4b6240acfe8-laughing-octopus-mgs4-official.png",
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_17.png",
              "sha256": "c4b6240acfe8c76a7597a75b437420a069c0db17e996b2e2b787ef1f7b1ecf51",
              "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/core__laughing_octopus/references/ps3-13505s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=13505",
              "sha256": "c64a94459c1907ec8063c42b7a208344c9d1735f4bf43ef788d2f0d420892c5f",
              "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/core__laughing_octopus/references/ps3-13506s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=13506",
              "sha256": "61212f1cc1d51d6a2104a34443f759206e66ff2a6f366d8eb4f12b72260b09a7",
              "scope": "Original PS3 armored body/helmet and official harness/ribbon construction; tiny source text and hidden joints unconfirmed.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "293b41c4bd76a1e1fda34b98a383ab9f725ff15ff98ef73f9d818042f038a88e"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__laughing_octopus/right.png",
                "sha256": "585b12ed46ec5450b14db7b25dea8cc5b96bf7f6f2626e93ecc263d12d23a7d5",
                "rect": [
                  26,
                  19,
                  961,
                  1493
                ],
                "pivot": [
                  0.6550468262226847,
                  0.9986604152712659
                ],
                "previewDatumX": 629.5,
                "previewStatureBounds": {
                  "left": 400,
                  "top": 125,
                  "right": 859,
                  "bottom": 1491
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__laughing_octopus/left.png",
                "sha256": "055ddad7cc0877e4a8b848de24b328ca66a25ca11d4a9ebd6623434dc18201a6",
                "rect": [
                  76,
                  10,
                  885,
                  1469
                ],
                "pivot": [
                  0.22372881355932203,
                  0.998638529611981
                ],
                "previewDatumX": 198,
                "previewStatureBounds": {
                  "left": 1,
                  "top": 70,
                  "right": 395,
                  "bottom": 1467
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__laughing_octopus",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/core__laughing_octopus/right.png",
              "sha256": "585b12ed46ec5450b14db7b25dea8cc5b96bf7f6f2626e93ecc263d12d23a7d5",
              "rect": [
                26,
                19,
                961,
                1493
              ],
              "pivot": [
                0.6550468262226847,
                0.9986604152712659
              ],
              "previewDatumX": 629.5,
              "previewStatureBounds": {
                "left": 400,
                "top": 125,
                "right": 859,
                "bottom": 1491
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/core__laughing_octopus/left.png",
              "sha256": "055ddad7cc0877e4a8b848de24b328ca66a25ca11d4a9ebd6623434dc18201a6",
              "rect": [
                76,
                10,
                885,
                1469
              ],
              "pivot": [
                0.22372881355932203,
                0.998638529611981
              ],
              "previewDatumX": 198,
              "previewStatureBounds": {
                "left": 1,
                "top": 70,
                "right": 395,
                "bottom": 1467
              }
            }
          ]
        }
      }
    }
  },
  {
    "uid": "archive__laughing_beauty",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "archive__laughing_beauty",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original MGS4 PS32008 adult unarmored Beauty form",
        "sources": [
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14240s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14240",
            "sha256": "07241bd962c3cef22e56079414793bfbc9b11cb01ae6515429da9955f34e4f5e",
            "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14260s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14260",
            "sha256": "24f41aef9c3cd1cd5a5d4c2a8f25e8d0a80768a65fae20cf696250055aa976aa",
            "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14280s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14280",
            "sha256": "cb76aa571e9c828a35c745e6b80d933a5460a632af73fb974d2f965f53d7e031",
            "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "archive__laughing_beauty",
        "name": "LAUGHING BEAUTY",
        "game": "Metal Gear Solid4: Guns of the Patriots (PS3,2008)",
        "incarnation": "Original MGS4 PS32008 adult unarmored Beauty form",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1472,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/archive__laughing_beauty/right.png": 1472,
          "assets/bb-nextgen-20261210/archive__laughing_beauty/left.png": 1500
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "archive__laughing_beauty",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14240s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14240",
              "sha256": "07241bd962c3cef22e56079414793bfbc9b11cb01ae6515429da9955f34e4f5e",
              "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14260s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14260",
              "sha256": "24f41aef9c3cd1cd5a5d4c2a8f25e8d0a80768a65fae20cf696250055aa976aa",
              "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14280s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14280",
              "sha256": "cb76aa571e9c828a35c745e6b80d933a5460a632af73fb974d2f965f53d7e031",
              "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14240s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14240",
              "sha256": "07241bd962c3cef22e56079414793bfbc9b11cb01ae6515429da9955f34e4f5e",
              "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14260s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14260",
              "sha256": "24f41aef9c3cd1cd5a5d4c2a8f25e8d0a80768a65fae20cf696250055aa976aa",
              "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__laughing_beauty/references/ps3-14280s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=14280",
              "sha256": "cb76aa571e9c828a35c745e6b80d933a5460a632af73fb974d2f965f53d7e031",
              "scope": "Original PS3 adult Beauty face, short asymmetric blonde hair and complete opaque gray-olive suit.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "228f3763ace664174d1d6e396ed19b24adf981fa26bce903d8bc527862ad94e2"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__laughing_beauty/right.png",
                "sha256": "91d22ee2ae6bdc8031e692e100d2541d9f665998cbe8480f952ed91bb0f16e87",
                "rect": [
                  321,
                  8,
                  410,
                  1476
                ],
                "pivot": [
                  0.5,
                  0.9993224932249323
                ],
                "previewDatumX": 205,
                "previewStatureBounds": {
                  "left": 1,
                  "top": 3,
                  "right": 409,
                  "bottom": 1475
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__laughing_beauty/left.png",
                "sha256": "bfac7d75e2a4c6cfd952dab964901b855e207fe94eb520f81ce0fec818f370d2",
                "rect": [
                  297,
                  15,
                  393,
                  1504
                ],
                "pivot": [
                  0.5,
                  0.9986702127659575
                ],
                "previewDatumX": 196.5,
                "previewStatureBounds": {
                  "left": 1,
                  "top": 2,
                  "right": 392,
                  "bottom": 1502
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "archive__laughing_beauty",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/archive__laughing_beauty/right.png",
              "sha256": "91d22ee2ae6bdc8031e692e100d2541d9f665998cbe8480f952ed91bb0f16e87",
              "rect": [
                321,
                8,
                410,
                1476
              ],
              "pivot": [
                0.5,
                0.9993224932249323
              ],
              "previewDatumX": 205,
              "previewStatureBounds": {
                "left": 1,
                "top": 3,
                "right": 409,
                "bottom": 1475
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/archive__laughing_beauty/left.png",
              "sha256": "bfac7d75e2a4c6cfd952dab964901b855e207fe94eb520f81ce0fec818f370d2",
              "rect": [
                297,
                15,
                393,
                1504
              ],
              "pivot": [
                0.5,
                0.9986702127659575
              ],
              "previewDatumX": 196.5,
              "previewStatureBounds": {
                "left": 1,
                "top": 2,
                "right": 392,
                "bottom": 1502
              }
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__raging_raven",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "core__raging_raven",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original2008 PS3 MGS4 RAGING RAVEN, armored boss form",
        "sources": [
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-23650s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=23650",
            "sha256": "cba5281274d24dbde5c9884f38654de81c1d29ce9315924f777329e1b99f7208",
            "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24000s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24000",
            "sha256": "ac3b346edc2c9a85082b84e4b024d03838894604ebd5f9e00e52a0f6404b9135",
            "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/9dd4485a0220-raging-raven-mgs4-official.png",
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_18.png",
            "sha256": "9dd4485a0220d8fb8db9230026469ce99a7aa37d3499ab8307bc6b0cfc16b2ea",
            "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__raging_raven",
        "name": "RAGING RAVEN",
        "game": "Metal Gear Solid4: Guns of the Patriots (2008), original PlayStation3",
        "incarnation": "Original2008 PS3 MGS4 RAGING RAVEN, armored boss form",
        "coverage": "static-pose",
        "displayHeight": 245,
        "baseFrameHeight": 1317,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/core__raging_raven/right.png": 1317,
          "assets/bb-nextgen-20261210/core__raging_raven/left.png": 1318
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__raging_raven",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-23650s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=23650",
              "sha256": "cba5281274d24dbde5c9884f38654de81c1d29ce9315924f777329e1b99f7208",
              "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24000s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24000",
              "sha256": "ac3b346edc2c9a85082b84e4b024d03838894604ebd5f9e00e52a0f6404b9135",
              "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/9dd4485a0220-raging-raven-mgs4-official.png",
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_18.png",
              "sha256": "9dd4485a0220d8fb8db9230026469ce99a7aa37d3499ab8307bc6b0cfc16b2ea",
              "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-23650s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=23650",
              "sha256": "cba5281274d24dbde5c9884f38654de81c1d29ce9315924f777329e1b99f7208",
              "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24000s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24000",
              "sha256": "ac3b346edc2c9a85082b84e4b024d03838894604ebd5f9e00e52a0f6404b9135",
              "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/9dd4485a0220-raging-raven-mgs4-official.png",
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_18.png",
              "sha256": "9dd4485a0220d8fb8db9230026469ce99a7aa37d3499ab8307bc6b0cfc16b2ea",
              "scope": "Original PS3 armored body, wing/back attachment and hover silhouette; source scene lighting and occlusion limit concealed details.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved.",
            "Canonical hover pose: projected mechanical boots/tips and a virtual anchor, no claim of physical ground contacts. Extra arms, dolls and wings are not counted as feet."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "ba96ff9ee2f79594432e8fc82722a9ef637c0e255f2524065cbd9f9d924fc1f7"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__raging_raven/right.png",
                "sha256": "a2c5e0aab0d8f1dda3f62beae87fa23d299eb13300a248e3c2fba35602f2dfcd",
                "rect": [
                  6,
                  14,
                  1107,
                  1336
                ],
                "pivot": [
                  0.6260162601626016,
                  0.9985029940119761
                ],
                "previewDatumX": 693,
                "previewStatureBounds": {
                  "left": 501,
                  "top": 17,
                  "right": 992,
                  "bottom": 1334
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__raging_raven/left.png",
                "sha256": "cb336184b0dd9d95ad0be97f117cd1f446a1d9694ca9bf6f5f610f8c0a531a19",
                "rect": [
                  35,
                  13,
                  1098,
                  1339
                ],
                "pivot": [
                  0.39799635701275043,
                  0.9985063480209111
                ],
                "previewDatumX": 437,
                "previewStatureBounds": {
                  "left": 213,
                  "top": 19,
                  "right": 589,
                  "bottom": 1337
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__raging_raven",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/core__raging_raven/right.png",
              "sha256": "a2c5e0aab0d8f1dda3f62beae87fa23d299eb13300a248e3c2fba35602f2dfcd",
              "rect": [
                6,
                14,
                1107,
                1336
              ],
              "pivot": [
                0.6260162601626016,
                0.9985029940119761
              ],
              "previewDatumX": 693,
              "previewStatureBounds": {
                "left": 501,
                "top": 17,
                "right": 992,
                "bottom": 1334
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/core__raging_raven/left.png",
              "sha256": "cb336184b0dd9d95ad0be97f117cd1f446a1d9694ca9bf6f5f610f8c0a531a19",
              "rect": [
                35,
                13,
                1098,
                1339
              ],
              "pivot": [
                0.39799635701275043,
                0.9985063480209111
              ],
              "previewDatumX": 437,
              "previewStatureBounds": {
                "left": 213,
                "top": 19,
                "right": 589,
                "bottom": 1337
              }
            }
          ]
        }
      }
    }
  },
  {
    "uid": "archive__raging_beauty",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "archive__raging_beauty",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original2008 PS3 MGS4 RAGING BEAUTY, fully clothed unarmored adult Beauty boss form",
        "sources": [
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24400s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24400",
            "sha256": "1920799fc9c5ba0a36ae2b1b2d7a32e02949e56bf6962e5e27ac71fa8e963c7f",
            "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24410s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24410",
            "sha256": "766335ebf55671262a2f5c0974bffe1f7ac9438d4c38f4d4c027a0a6392c99e4",
            "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24420s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24420",
            "sha256": "01244c37a06c8adf95470f4614d885584e1bdde90632f7edfb459a9ddf701938",
            "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24450s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24450",
            "sha256": "d74f7acbb31bc1b3f8abbfe9302b0c202bc0a5112901188fde592f63706c3942",
            "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "archive__raging_beauty",
        "name": "RAGING BEAUTY",
        "game": "Metal Gear Solid4: Guns of the Patriots (2008), original PlayStation3",
        "incarnation": "Original2008 PS3 MGS4 RAGING BEAUTY, fully clothed unarmored adult Beauty boss form",
        "coverage": "static-pose",
        "displayHeight": 225,
        "baseFrameHeight": 1468,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/archive__raging_beauty/right.png": 1468,
          "assets/bb-nextgen-20261210/archive__raging_beauty/left.png": 1474
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "archive__raging_beauty",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24400s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24400",
              "sha256": "1920799fc9c5ba0a36ae2b1b2d7a32e02949e56bf6962e5e27ac71fa8e963c7f",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24410s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24410",
              "sha256": "766335ebf55671262a2f5c0974bffe1f7ac9438d4c38f4d4c027a0a6392c99e4",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24420s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24420",
              "sha256": "01244c37a06c8adf95470f4614d885584e1bdde90632f7edfb459a9ddf701938",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24450s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24450",
              "sha256": "d74f7acbb31bc1b3f8abbfe9302b0c202bc0a5112901188fde592f63706c3942",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24400s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24400",
              "sha256": "1920799fc9c5ba0a36ae2b1b2d7a32e02949e56bf6962e5e27ac71fa8e963c7f",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24410s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24410",
              "sha256": "766335ebf55671262a2f5c0974bffe1f7ac9438d4c38f4d4c027a0a6392c99e4",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24420s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24420",
              "sha256": "01244c37a06c8adf95470f4614d885584e1bdde90632f7edfb459a9ddf701938",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/raven/references/original-ps3-frame-24450s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=24450",
              "sha256": "d74f7acbb31bc1b3f8abbfe9302b0c202bc0a5112901188fde592f63706c3942",
              "scope": "Original PS3 adult Beauty face, ponytail, gray full suit and integrated feet; no Beast weapon authority.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "bffaea0566b946982c1207df47c3ee909d545d71e80316ac67d9e7920891de85"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__raging_beauty/right.png",
                "sha256": "39e8d72513e176c2ee2fabf833c1a68477483a41fe5eab1579263ef063ef20a7",
                "rect": [
                  272,
                  5,
                  464,
                  1517
                ],
                "pivot": [
                  0.5086206896551724,
                  0.998681608437706
                ],
                "previewDatumX": 236,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 47,
                  "right": 462,
                  "bottom": 1515
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__raging_beauty/left.png",
                "sha256": "0ac64b2b79e8c4240e74c3e5a2704db6c2ec2ba5e4f5f5bd04be6ea421f92f71",
                "rect": [
                  258,
                  7,
                  482,
                  1515
                ],
                "pivot": [
                  0.516597510373444,
                  0.9986798679867986
                ],
                "previewDatumX": 249,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 39,
                  "right": 480,
                  "bottom": 1513
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "archive__raging_beauty",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/archive__raging_beauty/right.png",
              "sha256": "39e8d72513e176c2ee2fabf833c1a68477483a41fe5eab1579263ef063ef20a7",
              "rect": [
                272,
                5,
                464,
                1517
              ],
              "pivot": [
                0.5086206896551724,
                0.998681608437706
              ],
              "previewDatumX": 236,
              "previewStatureBounds": {
                "left": 2,
                "top": 47,
                "right": 462,
                "bottom": 1515
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/archive__raging_beauty/left.png",
              "sha256": "0ac64b2b79e8c4240e74c3e5a2704db6c2ec2ba5e4f5f5bd04be6ea421f92f71",
              "rect": [
                258,
                7,
                482,
                1515
              ],
              "pivot": [
                0.516597510373444,
                0.9986798679867986
              ],
              "previewDatumX": 249,
              "previewStatureBounds": {
                "left": 2,
                "top": 39,
                "right": 480,
                "bottom": 1513
              }
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__crying_wolf",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "core__crying_wolf",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original 2008 Metal Gear Solid 4 PlayStation 3 Crying Wolf armored Beast form",
        "sources": [
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/core__crying_wolf/references/cu-original-mgs4-crying-wolf-render.jpg",
            "url": "https://www.creativeuncut.com/gallery-06/art/mgs4-crying-wolf.jpg",
            "sha256": "373d509b23d6e586dee5da708e199e7dc343b74be82401723c8ea104934358d4",
            "scope": "Closed original MGS4 Crying Wolf render republished by Creative Uncut and official open-construction render; machine geometry only, no PS3 footage attribution for transition-human frames.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/0f087ef1970d-crying-wolf-mgs4-official.png",
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_19.png",
            "sha256": "0f087ef1970d16325bcafbe8734d5b8cee442676328a425095fa4e7e3d4cb042",
            "scope": "Closed original MGS4 Crying Wolf render republished by Creative Uncut and official open-construction render; machine geometry only, no PS3 footage attribution for transition-human frames.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__crying_wolf",
        "name": "CRYING WOLF",
        "game": "Metal Gear Solid 4: Guns of the Patriots (2008, original PlayStation 3)",
        "incarnation": "Original 2008 Metal Gear Solid 4 PlayStation 3 Crying Wolf armored Beast form",
        "coverage": "static-pose",
        "displayHeight": 195,
        "baseFrameHeight": 914.3545454545455,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/core__crying_wolf/right.png": 914.3545454545455,
          "assets/bb-nextgen-20261210/core__crying_wolf/left.png": 915.028880866426
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__crying_wolf",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/core__crying_wolf/references/cu-original-mgs4-crying-wolf-render.jpg",
              "url": "https://www.creativeuncut.com/gallery-06/art/mgs4-crying-wolf.jpg",
              "sha256": "373d509b23d6e586dee5da708e199e7dc343b74be82401723c8ea104934358d4",
              "scope": "Closed original MGS4 Crying Wolf render republished by Creative Uncut and official open-construction render; machine geometry only, no PS3 footage attribution for transition-human frames.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/0f087ef1970d-crying-wolf-mgs4-official.png",
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_19.png",
              "sha256": "0f087ef1970d16325bcafbe8734d5b8cee442676328a425095fa4e7e3d4cb042",
              "scope": "Closed original MGS4 Crying Wolf render republished by Creative Uncut and official open-construction render; machine geometry only, no PS3 footage attribution for transition-human frames.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/core__crying_wolf/references/cu-original-mgs4-crying-wolf-render.jpg",
              "url": "https://www.creativeuncut.com/gallery-06/art/mgs4-crying-wolf.jpg",
              "sha256": "373d509b23d6e586dee5da708e199e7dc343b74be82401723c8ea104934358d4",
              "scope": "Closed original MGS4 Crying Wolf render republished by Creative Uncut and official open-construction render; machine geometry only, no PS3 footage attribution for transition-human frames.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-03/lot4/references/costumes/0f087ef1970d-crying-wolf-mgs4-official.png",
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_19.png",
              "sha256": "0f087ef1970d16325bcafbe8734d5b8cee442676328a425095fa4e7e3d4cb042",
              "scope": "Closed original MGS4 Crying Wolf render republished by Creative Uncut and official open-construction render; machine geometry only, no PS3 footage attribution for transition-human frames.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved.",
            "PS3 frames31000/31010 show the operator in transitional leopard clothing and helmet, not the quadruped; deliberately excluded as machine evidence."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "57f85aef95c3fa83003ecc06f9292762c284e95dc60b609160e843bc38a06e7f"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__crying_wolf/right.png",
                "sha256": "59e4a3491d4ed5ee0166933231ec3c9502c16b14c488310f5a159e7470d53bc9",
                "rect": [
                  47,
                  55,
                  1418,
                  938
                ],
                "pivot": [
                  0.5024682651622003,
                  0.9854526070943982
                ],
                "previewDatumX": 712.5,
                "previewStatureBounds": {
                  "left": 81,
                  "top": 10,
                  "right": 1414,
                  "bottom": 924.3545454545455
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__crying_wolf/left.png",
                "sha256": "4179d5ef47abf96cb040ad63ae164eefb7f7805db2b2aa39fe0c46de3c3dd644",
                "rect": [
                  125,
                  45,
                  1376,
                  939
                ],
                "pivot": [
                  0.5410610465116279,
                  0.9787315025201555
                ],
                "previewDatumX": 744.5,
                "previewStatureBounds": {
                  "left": 4,
                  "top": 4,
                  "right": 1308,
                  "bottom": 919.028880866426
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__crying_wolf",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/core__crying_wolf/right.png",
              "sha256": "59e4a3491d4ed5ee0166933231ec3c9502c16b14c488310f5a159e7470d53bc9",
              "rect": [
                47,
                55,
                1418,
                938
              ],
              "pivot": [
                0.5024682651622003,
                0.9854526070943982
              ],
              "previewDatumX": 712.5,
              "previewStatureBounds": {
                "left": 81,
                "top": 10,
                "right": 1414,
                "bottom": 924.3545454545455
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/core__crying_wolf/left.png",
              "sha256": "4179d5ef47abf96cb040ad63ae164eefb7f7805db2b2aa39fe0c46de3c3dd644",
              "rect": [
                125,
                45,
                1376,
                939
              ],
              "pivot": [
                0.5410610465116279,
                0.9787315025201555
              ],
              "previewDatumX": 744.5,
              "previewStatureBounds": {
                "left": 4,
                "top": 4,
                "right": 1308,
                "bottom": 919.028880866426
              }
            }
          ]
        }
      }
    }
  },
  {
    "uid": "archive__crying_beauty",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "archive__crying_beauty",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original 2008 Metal Gear Solid 4 PlayStation 3 Crying Beauty unarmored phase",
        "sources": [
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/wolf/references/ps3-bounded-new-31142s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31142",
            "sha256": "6c28830296e0d9dacc360c4c1a1248e01e00bc9321712822e8587f6ef1bce624",
            "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/archive__crying_beauty/references/original-ps3-frame-31150s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31150",
            "sha256": "594f74c45f7a3fa6d2105cfea8b3a03beacd88a2b67ef9523b7132b25bbc4b67",
            "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/pass8/sprite-review/archive__crying_beauty/references/original-ps3-frame-31120s.png",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31120",
            "sha256": "5ba4773b8c52df94b3fc766479a118fbd9cdc795d895818c4ca9f2eaa5e2808d",
            "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "archive__crying_beauty",
        "name": "CRYING BEAUTY",
        "game": "Metal Gear Solid 4: Guns of the Patriots (2008, original PlayStation 3)",
        "incarnation": "Original 2008 Metal Gear Solid 4 PlayStation 3 Crying Beauty unarmored phase",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1515.1148225469728,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/archive__crying_beauty/right.png": 1515.1148225469728,
          "assets/bb-nextgen-20261210/archive__crying_beauty/left.png": 1509.2990825688073
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "archive__crying_beauty",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/wolf/references/ps3-bounded-new-31142s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31142",
              "sha256": "6c28830296e0d9dacc360c4c1a1248e01e00bc9321712822e8587f6ef1bce624",
              "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__crying_beauty/references/original-ps3-frame-31150s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31150",
              "sha256": "594f74c45f7a3fa6d2105cfea8b3a03beacd88a2b67ef9523b7132b25bbc4b67",
              "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__crying_beauty/references/original-ps3-frame-31120s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31120",
              "sha256": "5ba4773b8c52df94b3fc766479a118fbd9cdc795d895818c4ca9f2eaa5e2808d",
              "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/wolf/references/ps3-bounded-new-31142s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31142",
              "sha256": "6c28830296e0d9dacc360c4c1a1248e01e00bc9321712822e8587f6ef1bce624",
              "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__crying_beauty/references/original-ps3-frame-31150s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31150",
              "sha256": "594f74c45f7a3fa6d2105cfea8b3a03beacd88a2b67ef9523b7132b25bbc4b67",
              "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/pass8/sprite-review/archive__crying_beauty/references/original-ps3-frame-31120s.png",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv#t=31120",
              "sha256": "5ba4773b8c52df94b3fc766479a118fbd9cdc795d895818c4ca9f2eaa5e2808d",
              "scope": "Original PS3 adult Crying Beauty face/hair, gray panel suit, bare hands and fine integrated feet; no actress photograph.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "82e93604a4c399ded89fccf3a8fb7d7b13243a4d55bd0e95fb5130133bd3e7f0"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__crying_beauty/right.png",
                "sha256": "6b051e5666b5fc103a0c21a6ac6ed033b80da1c1329061e3b424e52d830b73de",
                "rect": [
                  299,
                  6,
                  440,
                  1529
                ],
                "pivot": [
                  0.48522727272727273,
                  0.9941888963681967
                ],
                "previewDatumX": 213.5,
                "previewStatureBounds": {
                  "left": 4,
                  "top": 5,
                  "right": 435,
                  "bottom": 1520.1148225469728
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__crying_beauty/left.png",
                "sha256": "76394159a0be6adb16d4c44b57f4de3a88237c42b125aff0d510a1738b9efb62",
                "rect": [
                  280,
                  3,
                  432,
                  1529
                ],
                "pivot": [
                  0.48842592592592593,
                  0.9903852730992854
                ],
                "previewDatumX": 211,
                "previewStatureBounds": {
                  "left": 4,
                  "top": 5,
                  "right": 427,
                  "bottom": 1514.2990825688073
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "archive__crying_beauty",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/archive__crying_beauty/right.png",
              "sha256": "6b051e5666b5fc103a0c21a6ac6ed033b80da1c1329061e3b424e52d830b73de",
              "rect": [
                299,
                6,
                440,
                1529
              ],
              "pivot": [
                0.48522727272727273,
                0.9941888963681967
              ],
              "previewDatumX": 213.5,
              "previewStatureBounds": {
                "left": 4,
                "top": 5,
                "right": 435,
                "bottom": 1520.1148225469728
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/archive__crying_beauty/left.png",
              "sha256": "76394159a0be6adb16d4c44b57f4de3a88237c42b125aff0d510a1738b9efb62",
              "rect": [
                280,
                3,
                432,
                1529
              ],
              "pivot": [
                0.48842592592592593,
                0.9903852730992854
              ],
              "previewDatumX": 211,
              "previewStatureBounds": {
                "left": 4,
                "top": 5,
                "right": 427,
                "bottom": 1514.2990825688073
              }
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__screaming_mantis",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "core__screaming_mantis",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original2008 MGS4 PS3 armored Beast, closed black dotted helmet, olive cylinders and rig, six extra mechanical arms, attached curved blades and distinct Mantis/Sorrow doll puppets",
        "sources": [
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36802s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
            "sha256": "6002e7687c597cf1eb72255144a183787c9c0813ace5078fb34ee1db87d0bc9d",
            "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36638s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
            "sha256": "bd051208890550b10ea2333825cbae0c6c24de4a93140a8cc78dd6d091bd2936",
            "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36636s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
            "sha256": "90be994a897d30d4dabdbf925ac94271a08190a8cb7ec843d2eec0a5bf61d587",
            "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "core__screaming_mantis",
        "name": "SCREAMING MANTIS",
        "game": "Metal Gear Solid4: Guns of the Patriots (2008, PS3)",
        "incarnation": "Original2008 MGS4 PS3 armored Beast, closed black dotted helmet, olive cylinders and rig, six extra mechanical arms, attached curved blades and distinct Mantis/Sorrow doll puppets",
        "coverage": "static-pose",
        "displayHeight": 245,
        "baseFrameHeight": 1240,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/core__screaming_mantis/right.png": 1240,
          "assets/bb-nextgen-20261210/core__screaming_mantis/left.png": 1253
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__screaming_mantis",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36802s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "6002e7687c597cf1eb72255144a183787c9c0813ace5078fb34ee1db87d0bc9d",
              "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36638s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "bd051208890550b10ea2333825cbae0c6c24de4a93140a8cc78dd6d091bd2936",
              "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36636s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "90be994a897d30d4dabdbf925ac94271a08190a8cb7ec843d2eec0a5bf61d587",
              "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36802s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "6002e7687c597cf1eb72255144a183787c9c0813ace5078fb34ee1db87d0bc9d",
              "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36638s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "bd051208890550b10ea2333825cbae0c6c24de4a93140a8cc78dd6d091bd2936",
              "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-36636s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "90be994a897d30d4dabdbf925ac94271a08190a8cb7ec843d2eec0a5bf61d587",
              "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/b4db8f9cad30-screaming-mantis-mgs4-official.png",
              "url": null,
              "sha256": "b4db8f9cad30b2a8c35356c502a22c844ed7d571574b398e10d62a00a12fca03",
              "scope": "Original PS3 armored hovering form, mask sensors, shoulder/arm construction and dolls; promo supplements fixed forearm mechanisms.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved.",
            "Canonical hover pose: projected mechanical boots/tips and a virtual anchor, no claim of physical ground contacts. Extra arms, dolls and wings are not counted as feet."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "def1d8b45f2e8919e5c3630e95b715fed9b8065638c2a229f69ed60b41067369"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__screaming_mantis/right.png",
                "sha256": "21ba81edc71cb0c9291c4f91ec1ba20b491ce6058cd0df8226128c75a1cd1ef5",
                "rect": [
                  28,
                  11,
                  1145,
                  1291
                ],
                "pivot": [
                  0.5432314410480349,
                  0.9976762199845082
                ],
                "previewDatumX": 622,
                "previewStatureBounds": {
                  "left": 413,
                  "top": 49,
                  "right": 815,
                  "bottom": 1289
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/core__screaming_mantis/left.png",
                "sha256": "831331f59bc2c891e9245b5e42c2644773f7a268023a4ba8a057c87fffc52ac7",
                "rect": [
                  27,
                  15,
                  1142,
                  1287
                ],
                "pivot": [
                  0.4316987740805604,
                  0.9976689976689976
                ],
                "previewDatumX": 493,
                "previewStatureBounds": {
                  "left": 311,
                  "top": 32,
                  "right": 704,
                  "bottom": 1285
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__screaming_mantis",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/core__screaming_mantis/right.png",
              "sha256": "21ba81edc71cb0c9291c4f91ec1ba20b491ce6058cd0df8226128c75a1cd1ef5",
              "rect": [
                28,
                11,
                1145,
                1291
              ],
              "pivot": [
                0.5432314410480349,
                0.9976762199845082
              ],
              "previewDatumX": 622,
              "previewStatureBounds": {
                "left": 413,
                "top": 49,
                "right": 815,
                "bottom": 1289
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/core__screaming_mantis/left.png",
              "sha256": "831331f59bc2c891e9245b5e42c2644773f7a268023a4ba8a057c87fffc52ac7",
              "rect": [
                27,
                15,
                1142,
                1287
              ],
              "pivot": [
                0.4316987740805604,
                0.9976689976689976
              ],
              "previewDatumX": 493,
              "previewStatureBounds": {
                "left": 311,
                "top": 32,
                "right": 704,
                "bottom": 1285
              }
            }
          ]
        }
      }
    }
  },
  {
    "uid": "archive__screaming_beauty",
    "option": {
      "id": "mgs4-nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "style-reinterpretation",
        "sourceUID": "archive__screaming_beauty",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "canonicalBaseAppearanceReferenced": true,
        "incarnation": "Original adult MGS4 PS3 unarmored Beauty, short black swept-up hair, pale face and opaque olive-bronze graphite-lined bodysuit",
        "sources": [
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37150s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
            "sha256": "ae35b819ce007f54d29fed80856721c6cf30ba0c4ed944d4cd04485bbd846d57",
            "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37060s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
            "sha256": "1b6da512ee66a8e6d4da409fedbb03f676999bcde7624d35b30a3613fd1cc09f",
            "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37090s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
            "sha256": "9b7463d1526cba6e5842bc4731418baf3fa795f60057617a29151bccddcf0a5b",
            "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
            "physicallyViewedByIndependentQA": true
          },
          {
            "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37105s.jpg",
            "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
            "sha256": "2feebbe63cfdcaa51a5ad5b00a1ac684e01bb5a385470a70bc2bfe531e1ecf4f",
            "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
            "physicallyViewedByIndependentQA": true
          }
        ],
        "scope": "A newly painted presentation of the same MGS4 PS3 appearance; not a separate official outfit or incarnation."
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "/root/bb_nextgen_qa",
        "reviewedAt": "2026-12-10"
      },
      "sprite": {
        "uid": "archive__screaming_beauty",
        "name": "SCREAMING BEAUTY",
        "game": "Metal Gear Solid 4: Guns of the Patriots (2008, PS3)",
        "incarnation": "Original adult MGS4 PS3 unarmored Beauty, short black swept-up hair, pale face and opaque olive-bronze graphite-lined bodysuit",
        "coverage": "static-pose",
        "displayHeight": 225,
        "baseFrameHeight": 1516,
        "sourceFrameHeights": {
          "assets/bb-nextgen-20261210/archive__screaming_beauty/right.png": 1516,
          "assets/bb-nextgen-20261210/archive__screaming_beauty/left.png": 1516
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "archive__screaming_beauty",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "scope": "Original painted visual presentation; the depicted MGS4 appearance is the reference, not a new canonical alternate."
        },
        "review": {
          "status": "approved",
          "reviewer": "/root/bb_nextgen_qa",
          "reviewedAt": "2026-12-10",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "sources": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37150s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "ae35b819ce007f54d29fed80856721c6cf30ba0c4ed944d4cd04485bbd846d57",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37060s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "1b6da512ee66a8e6d4da409fedbb03f676999bcde7624d35b30a3613fd1cc09f",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37090s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "9b7463d1526cba6e5842bc4731418baf3fa795f60057617a29151bccddcf0a5b",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37105s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "2feebbe63cfdcaa51a5ad5b00a1ac684e01bb5a385470a70bc2bfe531e1ecf4f",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "archivedReferences": [
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37150s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "ae35b819ce007f54d29fed80856721c6cf30ba0c4ed944d4cd04485bbd846d57",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37060s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "1b6da512ee66a8e6d4da409fedbb03f676999bcde7624d35b30a3613fd1cc09f",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37090s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "9b7463d1526cba6e5842bc4731418baf3fa795f60057617a29151bccddcf0a5b",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            },
            {
              "file": "docs/cqc-reprise/2026-12-10/bb-nextgen/mantis/references/original-ps3-hd-37105s.jpg",
              "url": "https://archive.org/download/PS3_Longplay_081_Metal_Gear_Solid_4/PS3_Longplay_081_Metal_Gear_Solid_4.mkv",
              "sha256": "2feebbe63cfdcaa51a5ad5b00a1ac684e01bb5a385470a70bc2bfe531e1ecf4f",
              "scope": "Original PS3 adult Beauty identity, swept hair, bronze stripe suit, gloves and boots; no armor/dolls authority.",
              "physicallyViewedByIndependentQA": true
            }
          ],
          "limits": [
            "Closest-supported authored static reinterpretation of original MGS4 PS3 incarnation. Absolute 1:1, original model/texture extraction, calibrated colors and original animation are not certified.",
            "Native PNG output only, unchanged bytes. All native dimensions below 4K; no UHD certification or upscaling.",
            "Two independently generated directions; exact hidden seams, lettering, tiny badges, fingers and concealed topology remain reconstructed.",
            "Faint native peripheral alpha<=8 is preserved; alpha>8 silhouette defines geometry. Final browser visual inspection separately checks presentation.",
            "No new canonical alternate outfit, character or age/incarnation merge. Original action sprites and pre-existing costumes preserved."
          ],
          "fidelityStatus": "closest_supported",
          "absolute1to1Certified": false,
          "nativeUHD": false,
          "independentReport": "docs/cqc-reprise/2026-12-10/bb-nextgen/qa/art-review.json",
          "independentReportSHA256": "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
          "signedPairProjectionSHA256": "25363a3f91e77f6e61e66fd1b7e9588a8c6480b96e309d61e1e173a72d02200a"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__screaming_beauty/right.png",
                "sha256": "15992adec5718d82f6df175b507d9cfa84865f5021f4b1d5b99245c5f0353361",
                "rect": [
                  246,
                  6,
                  520,
                  1520
                ],
                "pivot": [
                  0.5076923076923077,
                  0.9980263157894737
                ],
                "previewDatumX": 264,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 518,
                  "bottom": 1518
                }
              }
            ]
          }
        },
        "oppositeActions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/bb-nextgen-20261210/archive__screaming_beauty/left.png",
                "sha256": "3a57830c80d844a5f2400df737cbe9791289434ea866c1f6365a2badfec56c67",
                "rect": [
                  234,
                  8,
                  520,
                  1520
                ],
                "pivot": [
                  0.5269230769230769,
                  0.9980263157894737
                ],
                "previewDatumX": 274,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 518,
                  "bottom": 1518
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "archive__screaming_beauty",
          "regions": [
            {
              "face": 1,
              "file": "assets/bb-nextgen-20261210/archive__screaming_beauty/right.png",
              "sha256": "15992adec5718d82f6df175b507d9cfa84865f5021f4b1d5b99245c5f0353361",
              "rect": [
                246,
                6,
                520,
                1520
              ],
              "pivot": [
                0.5076923076923077,
                0.9980263157894737
              ],
              "previewDatumX": 264,
              "previewStatureBounds": {
                "left": 2,
                "top": 2,
                "right": 518,
                "bottom": 1518
              }
            },
            {
              "face": -1,
              "file": "assets/bb-nextgen-20261210/archive__screaming_beauty/left.png",
              "sha256": "3a57830c80d844a5f2400df737cbe9791289434ea866c1f6365a2badfec56c67",
              "rect": [
                234,
                8,
                520,
                1520
              ],
              "pivot": [
                0.5269230769230769,
                0.9980263157894737
              ],
              "previewDatumX": 274,
              "previewStatureBounds": {
                "left": 2,
                "top": 2,
                "right": 518,
                "bottom": 1518
              }
            }
          ]
        }
      }
    }
  }
];
  const evidence = {
  "core__laughing_octopus:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  },
  "archive__laughing_beauty:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  },
  "core__raging_raven:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  },
  "archive__raging_beauty:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  },
  "core__crying_wolf:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  },
  "archive__crying_beauty:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  },
  "core__screaming_mantis:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  },
  "archive__screaming_beauty:mgs4-nextgen": {
    "decision": "approved",
    "reason": "REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION"
  }
};
  const waiting = new Map(planned.filter(row => evidence[row.uid + ':' + row.id].decision !== 'hold').map(row => [row.uid + ':' + row.id, row]));
  const blocked = planned.filter(row => evidence[row.uid + ':' + row.id].decision === 'hold').map(row => Object.freeze({key: row.uid + ':' + row.id, reason: evidence[row.uid + ':' + row.id].reason}));
  const admitted = [], problems = new Map();
  function install() {
    const api = root.CQC_PASS19_COSTUMES, sprites = root.CQC_COMBAT_SPRITES;
    if (!api?.registerBatch || !sprites?.getEntry) return {accepted: admitted.length, pending: waiting.size, blocked: blocked.length};
    const available = [];
    for (const row of additions) {
      const key = row.uid + ':' + row.option.id;
      if (!waiting.has(key)) continue;
      if (!root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[row.uid] && !root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]) {problems.set(key, 'IDENTITY_NOT_REGISTERED'); continue;}
      if (root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]?.options?.some(option => option.id === row.option.id)) {problems.set(key, 'COSTUME_ID_COLLISION'); continue;}
      const original = sprites.getEntry(row.uid) || root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[row.uid];
      if (original?.displayHeight !== row.option.sprite.displayHeight) {problems.set(key, 'ORIGINAL_STATURE_CHANGED_SINCE_REVIEW'); continue;}
      available.push(row);
    }
    if (available.length) {
      try {
        const result = api.registerBatch(available);
        if (result?.accepted !== available.length || result.rejected?.length) throw Error('Incomplete native registration');
        for (const row of available) {const key = row.uid + ':' + row.option.id; waiting.delete(key); problems.delete(key); admitted.push(key);}
      } catch (error) {
        for (const row of available) problems.set(row.uid + ':' + row.option.id, 'NATIVE_REGISTRATION_FAILED: ' + String(error?.message || error));
      }
    }
    return {accepted: admitted.length, pending: waiting.size, blocked: blocked.length};
  }
  root.CQC_BB_NEXTGEN_COSTUMES_20261210 = Object.freeze({version: 'bb-nextgen-static-costumes-20261210/1', coverage: 'static-pose',
    requested: planned.length, approved: additions.length, blocked: blocked.length, independentReportSHA256: "3e17a95152f4317f3fa5c78620ad1c6f9e9ebef09d5c98755d40e2ea54924e59",
    get accepted() {return admitted.length;}, get keys() {return Object.freeze([...admitted]);},
    get pending() {return Object.freeze([...waiting.keys()]);}, get blockedReasons() {return Object.freeze([...blocked]);},
    get pendingReasons() {return Object.freeze([...waiting.keys()].map(key => Object.freeze({key, reason: problems.get(key) || evidence[key].reason})));}, install});
  install();
})(globalThis);
