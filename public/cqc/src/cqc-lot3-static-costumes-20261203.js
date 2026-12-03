/* Reviewed static LOT3 costumes. Late roster profiles register after native admission. */
(function (root) {
  'use strict';
  if (root.CQC_LOT3_STATIC_COSTUMES_20261203) return;
  const additions = [
  {
    "uid": "core__venom",
    "option": {
      "id": "leather-jacket",
      "label": "Blouson de cuir · bras argenté",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
            "scope": "MGSV uniform guide published2015, identifies same-era uniform option."
          },
          {
            "url": "https://cdn.gosu-noob.com/static/img/1/2015/09/mgs5-leather-jacket-uniform.jpg",
            "sha256": "48bc8f1f71532a93b5b9465bdf0317c6d662f79474846864a8a496cd4444089b",
            "bytes": 246653,
            "dimensions": [
              1920,
              1080
            ],
            "scope": "Physically inspected native MGSV gameplay screenshot, 1920x1080. Official uniform and selected bionic-arm color; exact platform unspecified.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/retries/leather-jacket-ref.jpg"
          }
        ],
        "incarnation": "Venom Snake · Blouson de cuir · bras argenté · 1984",
        "costumeName": "Leather Jacket"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "retry_refused physical source and two-view anatomy comparison2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Blouson de cuir · bras argenté · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1004,
        "sourceFrameHeights": {
          "assets/lot3-20261203/retries/leather-jacket.png": 1004,
          "assets/lot3-20261203/retries/leather-jacket-left.png": 997
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "retry_refused physical source and two-view anatomy comparison2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "notes": "Compared with the native uniform-menu screenshot. Preserved short black biker jacket, raised buckle collar, pale chest insignia, beige cargo trousers, black high boots and silver LEFT prosthetic forearm. The RIGHT eyepatch and RIGHT forehead shrapnel remain visible in the right-facing view and on the far side in the left-facing view. ImageGen cleanup removed a loose unintended silver stick near the natural right hand. Empty-hand idle rather than the screenshot pistol pose.",
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited game capture. Absolute1:1 pixel-perfect fidelity is not certified.",
            "Reference does not establish exact unseen rear construction, microseams, or exact vector insignia.",
            "Native output resolution retained without upscaling; no4K/UHD claim.",
            "Anatomical LEFT prosthetic forearm is silver matching selected reference customization. Arm color is separate from the official uniform.",
            "The stills use empty hands. Weapon actions remain the pre-existing fighter gameplay.",
            "Very faint translucent edge antialiasing may remain. Alpha crop measured above10/255 excludes isolated near-transparent pixels.",
            "Chest insignia is a painted approximation, and boot/jacket microfasteners remain a closest-supported interpretation."
          ],
          "sources": [
            {
              "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
              "scope": "MGSV uniform guide published2015, identifies same-era uniform option."
            },
            {
              "url": "https://cdn.gosu-noob.com/static/img/1/2015/09/mgs5-leather-jacket-uniform.jpg",
              "sha256": "48bc8f1f71532a93b5b9465bdf0317c6d662f79474846864a8a496cd4444089b",
              "bytes": 246653,
              "dimensions": [
                1920,
                1080
              ],
              "scope": "Physically inspected native MGSV gameplay screenshot, 1920x1080. Official uniform and selected bionic-arm color; exact platform unspecified.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/retries/leather-jacket-ref.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/retries/leather-jacket.png",
                "sha256": "97ab7a9984e56f115f5ff44935c4a2c6350af7316e8c5c96236aed7a2f617ac7",
                "rect": [
                  122,
                  8,
                  542,
                  1004
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 271.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 542,
                  "bottom": 1004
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
                "file": "assets/lot3-20261203/retries/leather-jacket-left.png",
                "sha256": "97ab7a9984e56f115f5ff44935c4a2c6350af7316e8c5c96236aed7a2f617ac7",
                "rect": [
                  878,
                  15,
                  544,
                  997
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 272.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 544,
                  "bottom": 997
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__venom",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/retries/leather-jacket.png",
              "sha256": "97ab7a9984e56f115f5ff44935c4a2c6350af7316e8c5c96236aed7a2f617ac7",
              "rect": [
                122,
                8,
                542,
                1004
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/retries/leather-jacket-left.png",
              "sha256": "97ab7a9984e56f115f5ff44935c4a2c6350af7316e8c5c96236aed7a2f617ac7",
              "rect": [
                878,
                15,
                544,
                997
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__venom",
    "option": {
      "id": "sv-sneaking-suit",
      "label": "SV-Sneaking Suit · bras rouge",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://livedoor.blogimg.jp/tanukioyabun/imgs/d/2/d2597471.jpg",
            "sha256": "6d82884dd3771ea37f139f1b8a1640fe2a9e1aa8f69ea74cd3d09b7d774c7469",
            "bytes": 98433,
            "dimensions": [
              1024,
              576
            ],
            "scope": "Physically inspected native MGSV gameplay screenshot, 1024x576. Official uniform and selected bionic-arm color; exact platform unspecified.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/retries/sv-sneaking-suit-ref.jpg"
          }
        ],
        "incarnation": "Venom Snake · SV-Sneaking Suit · bras rouge · 1984",
        "costumeName": "SV-Sneaking Suit"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "retry_refused physical source and two-view anatomy comparison2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · SV-Sneaking Suit · bras rouge · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 988,
        "sourceFrameHeights": {
          "assets/lot3-20261203/retries/sv-sneaking-suit.png": 988,
          "assets/lot3-20261203/retries/sv-sneaking-suit-left.png": 985
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "retry_refused physical source and two-view anatomy comparison2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "notes": "Compared with the saved MGSV SV-Sneaking Suit game capture. Dark blue-gray/black reinforced full suit, olive-gray chest harness and belt/leg straps, knee plates, dark boots and red LEFT prosthetic forearm retained. This is the MGSV Venom incarnation wearing the uniform, not a replacement by the Ground Zeroes Big Boss identity. RIGHT eyepatch and forehead shrapnel remain on their anatomical side. Fine panel seams behind the body are inferred.",
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited game capture. Absolute1:1 pixel-perfect fidelity is not certified.",
            "Reference does not establish exact unseen rear construction, microseams, or exact vector insignia.",
            "Native output resolution retained without upscaling; no4K/UHD claim.",
            "Anatomical LEFT prosthetic forearm is red matching selected reference customization. Arm color is separate from the official uniform.",
            "The stills use empty hands. Weapon actions remain the pre-existing fighter gameplay.",
            "Very faint translucent edge antialiasing may remain. Alpha crop measured above10/255 excludes isolated near-transparent pixels."
          ],
          "sources": [
            {
              "url": "https://livedoor.blogimg.jp/tanukioyabun/imgs/d/2/d2597471.jpg",
              "sha256": "6d82884dd3771ea37f139f1b8a1640fe2a9e1aa8f69ea74cd3d09b7d774c7469",
              "bytes": 98433,
              "dimensions": [
                1024,
                576
              ],
              "scope": "Physically inspected native MGSV gameplay screenshot, 1024x576. Official uniform and selected bionic-arm color; exact platform unspecified.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/retries/sv-sneaking-suit-ref.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/retries/sv-sneaking-suit.png",
                "sha256": "da936d97ad1c370a7e54da85d6938a14b6712e1ea2f813863b8753a97745f674",
                "rect": [
                  152,
                  21,
                  464,
                  988
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 232.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 464,
                  "bottom": 988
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
                "file": "assets/lot3-20261203/retries/sv-sneaking-suit-left.png",
                "sha256": "da936d97ad1c370a7e54da85d6938a14b6712e1ea2f813863b8753a97745f674",
                "rect": [
                  916,
                  22,
                  472,
                  985
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 236.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 472,
                  "bottom": 985
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__venom",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/retries/sv-sneaking-suit.png",
              "sha256": "da936d97ad1c370a7e54da85d6938a14b6712e1ea2f813863b8753a97745f674",
              "rect": [
                152,
                21,
                464,
                988
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/retries/sv-sneaking-suit-left.png",
              "sha256": "da936d97ad1c370a7e54da85d6938a14b6712e1ea2f813863b8753a97745f674",
              "rect": [
                916,
                22,
                472,
                985
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__venom",
    "option": {
      "id": "wetwork",
      "label": "Wetwork · bras doré",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
            "scope": "MGSV uniform guide published2015, identifies same-era uniform option."
          },
          {
            "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgsv-phantom-pain-wetwork-uniform.jpg",
            "sha256": "1c301944b2939ca28dd7123925c621e8d5a0709a496e4b2bd8f1dfd79686b6a4",
            "bytes": 263903,
            "dimensions": [
              1920,
              1080
            ],
            "scope": "Physically inspected native MGSV gameplay screenshot, 1920x1080. Official uniform and selected bionic-arm color; exact platform unspecified.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/retries/wetwork-ref.jpg"
          }
        ],
        "incarnation": "Venom Snake · Wetwork · bras doré · 1984",
        "costumeName": "Wetwork"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "retry_refused physical source and two-view anatomy comparison2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Wetwork · bras doré · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 870,
        "sourceFrameHeights": {
          "assets/lot3-20261203/retries/wetwork.png": 870,
          "assets/lot3-20261203/retries/wetwork-left.png": 863
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "retry_refused physical source and two-view anatomy comparison2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-game-capture",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "notes": "Compared with the native uniform-menu screenshot. Rolled fatigues sleeves, swamp brown/olive/gray mottled camouflage, olive chest webbing/front pouches, leg holster/straps, camouflage trousers, worn high boots and gold LEFT prosthetic forearm retained. RIGHT natural forearm remains biological and fingerless-gloved. RIGHT eyepatch and shrapnel keep their side in both views. The dog, aircraft, UI and screenshot weapons are absent from this static idle sheet.",
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited game capture. Absolute1:1 pixel-perfect fidelity is not certified.",
            "Reference does not establish exact unseen rear construction, microseams, or exact vector insignia.",
            "Native output resolution retained without upscaling; no4K/UHD claim.",
            "Anatomical LEFT prosthetic forearm is gold matching selected reference customization. Arm color is separate from the official uniform.",
            "The stills use empty hands. Weapon actions remain the pre-existing fighter gameplay.",
            "Very faint translucent edge antialiasing may remain. Alpha crop measured above10/255 excludes isolated near-transparent pixels."
          ],
          "sources": [
            {
              "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
              "scope": "MGSV uniform guide published2015, identifies same-era uniform option."
            },
            {
              "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgsv-phantom-pain-wetwork-uniform.jpg",
              "sha256": "1c301944b2939ca28dd7123925c621e8d5a0709a496e4b2bd8f1dfd79686b6a4",
              "bytes": 263903,
              "dimensions": [
                1920,
                1080
              ],
              "scope": "Physically inspected native MGSV gameplay screenshot, 1920x1080. Official uniform and selected bionic-arm color; exact platform unspecified.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/retries/wetwork-ref.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/retries/wetwork.png",
                "sha256": "d980e3f8ef554aefd4dc211d67aebee589f68926a9a74bd0cd03c6f40e8094e3",
                "rect": [
                  195,
                  8,
                  514,
                  870
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 257.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 514,
                  "bottom": 870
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
                "file": "assets/lot3-20261203/retries/wetwork-left.png",
                "sha256": "d980e3f8ef554aefd4dc211d67aebee589f68926a9a74bd0cd03c6f40e8094e3",
                "rect": [
                  1028,
                  13,
                  552,
                  863
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 276.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 552,
                  "bottom": 863
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__venom",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/retries/wetwork.png",
              "sha256": "d980e3f8ef554aefd4dc211d67aebee589f68926a9a74bd0cd03c6f40e8094e3",
              "rect": [
                195,
                8,
                514,
                870
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/retries/wetwork-left.png",
              "sha256": "d980e3f8ef554aefd4dc211d67aebee589f68926a9a74bd0cd03c6f40e8094e3",
              "rect": [
                1028,
                13,
                552,
                863
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake",
    "option": {
      "id": "mgs3-scientist-uniform",
      "label": "Scientist — Graniny Gorki",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Saved Konami official original MGS3 character render; young 1964 identity and original uniform topology, not a Delta remake.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
          },
          {
            "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
            "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
          },
          {
            "url": "https://media.tenor.com/EsRYnsNFNwIAAAAe/naked-snake-metal-gear-solid.png",
            "scope": "Secondary repost of an actual classic Survival Viewer/game-model screenshot: white lab coat, black turtleneck, bandana, round glasses, M4 marks, left chest badge and white-grey gloves. Platform/hardware of repost not established. No 3DS mod is used as design evidence.",
            "sha256": "fb8b165a85bd76ce8c0596ec43839fc3b5d59b9c0828dab33f56f79df48df3de",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/scientist-tenor.png"
          },
          {
            "url": "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/626785-914828_20041207_037.jpg",
            "scope": "Direct physically inspected original-PS2 guide screenshot with NO PAINT/SCIENTIST HUD corroborates in-game white knee-length labcoat and disguise silhouette. Character is small, so badge/glasses/glove details are compared to classic-model repost, not this capture.",
            "sha256": "e1f706be3caa4ae26941e978993e17bd5695dc54785e0c8d52d80c965dc0825f",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/scientist-gamespot-ps2.jpg"
          }
        ],
        "incarnation": "Naked Snake — original MGS3 1964 before eye injury, two healthy eyes, Scientist disguise supplied by EVA for Graniny Gorki and Groznyj Grad; not another scientist identity",
        "costumeName": "Scientist uniform"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 1964 before eye injury, two healthy eyes, Scientist disguise supplied by EVA for Graniny Gorki and Groznyj Grad; not another scientist identity",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 995,
        "sourceFrameHeights": {
          "assets/lot3-20261203/official/snake-scientist.png": 995
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "official-game-reference",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "One static pose per direction. Direct original-PS2 GameSpot capture corroborates costume silhouette; finer details use a secondary repost of the classic model. Original hardware of that repost, hidden rear seams and tiny badge lettering remain unverified.",
            "Thin white-grey gloves corrected after independent comparison. The separately retrieved Scientist 3DS modification was excluded from evidence.",
            "Closest-supported static 2D adaptation; absolute model/pixel 1:1, animation and native UHD/4K are not certified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Saved Konami official original MGS3 character render; young 1964 identity and original uniform topology, not a Delta remake.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
            },
            {
              "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
              "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
            },
            {
              "url": "https://media.tenor.com/EsRYnsNFNwIAAAAe/naked-snake-metal-gear-solid.png",
              "scope": "Secondary repost of an actual classic Survival Viewer/game-model screenshot: white lab coat, black turtleneck, bandana, round glasses, M4 marks, left chest badge and white-grey gloves. Platform/hardware of repost not established. No 3DS mod is used as design evidence.",
              "sha256": "fb8b165a85bd76ce8c0596ec43839fc3b5d59b9c0828dab33f56f79df48df3de",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/scientist-tenor.png"
            },
            {
              "url": "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/626785-914828_20041207_037.jpg",
              "scope": "Direct physically inspected original-PS2 guide screenshot with NO PAINT/SCIENTIST HUD corroborates in-game white knee-length labcoat and disguise silhouette. Character is small, so badge/glasses/glove details are compared to classic-model repost, not this capture.",
              "sha256": "e1f706be3caa4ae26941e978993e17bd5695dc54785e0c8d52d80c965dc0825f",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/scientist-gamespot-ps2.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/official/snake-scientist.png",
                "sha256": "973dc0d7993d5f13e5f7bf9a41bad3290baf059ddb426029d5f3212255697d6a",
                "rect": [
                  97,
                  14,
                  536,
                  999
                ],
                "pivot": [
                  0.498134328358209,
                  0.997997997997998
                ],
                "previewDatumX": 267,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 534,
                  "bottom": 997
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
                "file": "assets/lot3-20261203/official/snake-scientist.png",
                "sha256": "973dc0d7993d5f13e5f7bf9a41bad3290baf059ddb426029d5f3212255697d6a",
                "rect": [
                  874,
                  14,
                  550,
                  999
                ],
                "pivot": [
                  0.5,
                  0.997997997997998
                ],
                "previewDatumX": 275,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 548,
                  "bottom": 997
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/official/snake-scientist.png",
              "sha256": "973dc0d7993d5f13e5f7bf9a41bad3290baf059ddb426029d5f3212255697d6a",
              "rect": [
                97,
                14,
                536,
                999
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/official/snake-scientist.png",
              "sha256": "973dc0d7993d5f13e5f7bf9a41bad3290baf059ddb426029d5f3212255697d6a",
              "rect": [
                874,
                14,
                550,
                999
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake",
    "option": {
      "id": "mgs3-tuxedo",
      "label": "Tuxedo — Snake Eater",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Saved Konami official original MGS3 character render; young 1964 identity and original uniform topology, not a Delta remake.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
          },
          {
            "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
            "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
          },
          {
            "url": "https://i.pinimg.com/736x/25/3a/38/253a381f5a649a27a7d940161271f3ce.jpg",
            "scope": "Secondary repost of classic-game young Snake in tuxedo: black jacket, white shirt, black bow tie, no bandana or eyepatch. Only the bust is visible; pants and shoes are an inferred full-body continuation, not a saved direct game view.",
            "sha256": "2bbb464a9f0084bf6c815c56c55d0b34848038cfd271c4b9a0a4c5ac7c0df2a2",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/tuxedo-pin.jpg"
          }
        ],
        "incarnation": "Naked Snake — original MGS3 1964 young two-eye New Game Plus incarnation, unlockable Tuxedo with no bandana, not Solid Snake or older Big Boss",
        "costumeName": "Tuxedo"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 1964 young two-eye New Game Plus incarnation, unlockable Tuxedo with no bandana, not Solid Snake or older Big Boss",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 982,
        "sourceFrameHeights": {
          "assets/lot3-20261203/official/snake-tuxedo.png": 982,
          "assets/lot3-20261203/official/snake-tuxedo-left.png": 980
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "official-game-reference",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "One static pose per direction. Saved classic-game image establishes face and upper outfit only; full trousers, formal shoes, jacket back and reverse-side seams are an inferred continuation. Exact screenshot platform provenance is not established.",
            "CQC-ready static idle is this game adaptation; the original PS2 Tuxedo disables CQC according to the cited guide.",
            "Closest-supported static 2D adaptation; absolute model/pixel 1:1, animation and native UHD/4K are not certified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Saved Konami official original MGS3 character render; young 1964 identity and original uniform topology, not a Delta remake.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
            },
            {
              "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
              "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
            },
            {
              "url": "https://i.pinimg.com/736x/25/3a/38/253a381f5a649a27a7d940161271f3ce.jpg",
              "scope": "Secondary repost of classic-game young Snake in tuxedo: black jacket, white shirt, black bow tie, no bandana or eyepatch. Only the bust is visible; pants and shoes are an inferred full-body continuation, not a saved direct game view.",
              "sha256": "2bbb464a9f0084bf6c815c56c55d0b34848038cfd271c4b9a0a4c5ac7c0df2a2",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/tuxedo-pin.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/official/snake-tuxedo.png",
                "sha256": "d20bc540d6fbfc435f2d2383206dda68f9bb5b1e017e8b9a2db91b5a021ea1ea",
                "rect": [
                  121,
                  22,
                  542,
                  986
                ],
                "pivot": [
                  0.5,
                  0.9979716024340771
                ],
                "previewDatumX": 271,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 540,
                  "bottom": 984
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
                "file": "assets/lot3-20261203/official/snake-tuxedo-left.png",
                "sha256": "d20bc540d6fbfc435f2d2383206dda68f9bb5b1e017e8b9a2db91b5a021ea1ea",
                "rect": [
                  868,
                  24,
                  552,
                  984
                ],
                "pivot": [
                  0.5,
                  0.9979674796747967
                ],
                "previewDatumX": 276,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 550,
                  "bottom": 982
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/official/snake-tuxedo.png",
              "sha256": "d20bc540d6fbfc435f2d2383206dda68f9bb5b1e017e8b9a2db91b5a021ea1ea",
              "rect": [
                121,
                22,
                542,
                986
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/official/snake-tuxedo-left.png",
              "sha256": "d20bc540d6fbfc435f2d2383206dda68f9bb5b1e017e8b9a2db91b5a021ea1ea",
              "rect": [
                868,
                24,
                552,
                984
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake",
    "option": {
      "id": "mgs3-officer-raikov-mask",
      "label": "Officer — masque Raikov",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
            "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
          },
          {
            "url": "https://static.wikia.nocookie.net/metalgear/images/1/12/RaikovI2.png/revision/latest?cb=20130212151403",
            "scope": "Classic game Raikov mask capture; youthful blond beardless face and peaked cap, no Snake bandana or eyepatch.",
            "sha256": "cb0eea70d7ae41b6737ba51293c9b26fa421295b125e90d19929ddc45656b7ef",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-mask.png"
          },
          {
            "url": "https://i.pinimg.com/736x/4f/3d/88/4f3d88524b12b0516aa25fc2a472855c.jpg",
            "scope": "Repost of Japanese character-guide scan showing original full-body Raikov officer model. Medals on anatomical left, holster on anatomical right, independent diagonal strap from right shoulder to left hip, gloves and tall boots.",
            "sha256": "40acb5fcb813ef4b6662349c6c46d43c3a2c9e04b9c98f3a0892e0c9f0435ce8",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-illustration.jpg"
          },
          {
            "url": "https://i.pinimg.com/originals/ef/1c/eb/ef1ceb3d2958b0ca03f7e359aa2d3754.jpg",
            "scope": "Classic MGS3 game-model image supports cap, red piping, medal placement and mask identity; repost provenance is secondary.",
            "sha256": "334e99122048edc0ba89400accdbd5ae3adab996edbfd4e4c9ea8809664e3c73",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-original.jpg"
          }
        ],
        "incarnation": "Naked Snake — original MGS3 1964 before torture/eye injury, wearing Raikov officer uniform and Raikov mask as a disguise at Groznyj Grad; not a merged Raikov playable identity",
        "costumeName": "Officer uniform with Raikov mask"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 1964 before torture/eye injury, wearing Raikov officer uniform and Raikov mask as a disguise at Groznyj Grad; not a merged Raikov playable identity",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 960,
        "sourceFrameHeights": {
          "assets/lot3-20261203/official/snake-officer-raikov.png": 960,
          "assets/lot3-20261203/official/snake-officer-raikov-left.png": 961
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "official-game-reference",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "One static pose per direction. Full-body source is a secondary repost of a Japanese guide scan; exact printed edition and hidden reverse seams are not certified.",
            "Anatomical right holster was corrected in the second view. Right-shoulder-to-left-hip diagonal strap follows the reference independently of the right-side holster.",
            "Closest-supported static 2D adaptation; absolute model/pixel 1:1, animation and native UHD/4K are not certified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
              "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
            },
            {
              "url": "https://static.wikia.nocookie.net/metalgear/images/1/12/RaikovI2.png/revision/latest?cb=20130212151403",
              "scope": "Classic game Raikov mask capture; youthful blond beardless face and peaked cap, no Snake bandana or eyepatch.",
              "sha256": "cb0eea70d7ae41b6737ba51293c9b26fa421295b125e90d19929ddc45656b7ef",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-mask.png"
            },
            {
              "url": "https://i.pinimg.com/736x/4f/3d/88/4f3d88524b12b0516aa25fc2a472855c.jpg",
              "scope": "Repost of Japanese character-guide scan showing original full-body Raikov officer model. Medals on anatomical left, holster on anatomical right, independent diagonal strap from right shoulder to left hip, gloves and tall boots.",
              "sha256": "40acb5fcb813ef4b6662349c6c46d43c3a2c9e04b9c98f3a0892e0c9f0435ce8",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-illustration.jpg"
            },
            {
              "url": "https://i.pinimg.com/originals/ef/1c/eb/ef1ceb3d2958b0ca03f7e359aa2d3754.jpg",
              "scope": "Classic MGS3 game-model image supports cap, red piping, medal placement and mask identity; repost provenance is secondary.",
              "sha256": "334e99122048edc0ba89400accdbd5ae3adab996edbfd4e4c9ea8809664e3c73",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-original.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/official/snake-officer-raikov.png",
                "sha256": "4e71af03c979c2e7b57faaaa1c995b640b56bfa4556dd9ae90ba938782b74226",
                "rect": [
                  50,
                  3,
                  604,
                  1014
                ],
                "pivot": [
                  0.5,
                  0.9980276134122288
                ],
                "previewDatumX": 302,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 52,
                  "right": 602,
                  "bottom": 1012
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
                "file": "assets/lot3-20261203/official/snake-officer-raikov-left.png",
                "sha256": "4e71af03c979c2e7b57faaaa1c995b640b56bfa4556dd9ae90ba938782b74226",
                "rect": [
                  853,
                  3,
                  605,
                  1015
                ],
                "pivot": [
                  0.5,
                  0.9980295566502463
                ],
                "previewDatumX": 302.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 52,
                  "right": 603,
                  "bottom": 1013
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/official/snake-officer-raikov.png",
              "sha256": "4e71af03c979c2e7b57faaaa1c995b640b56bfa4556dd9ae90ba938782b74226",
              "rect": [
                50,
                3,
                604,
                1014
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/official/snake-officer-raikov-left.png",
              "sha256": "4e71af03c979c2e7b57faaaa1c995b640b56bfa4556dd9ae90ba938782b74226",
              "rect": [
                853,
                3,
                605,
                1015
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake",
    "option": {
      "id": "mgs3-us-ceremony-uniform",
      "label": "Cérémonie — Snake Eater",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Saved Konami official original MGS3 character render; young 1964 identity and original uniform topology, not a Delta remake.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
          },
          {
            "url": "https://first4figures.com/en-gb/products/big-boss-requiem-standard-edition",
            "scope": "Licensed original MGS3 Big Boss Requiem collectible based on the 1964 ending; supports ceremony costume. A statue is used as design evidence, not claimed as a PS2 game capture."
          },
          {
            "url": "https://first4figures.com/cdn/shop/files/bigbossst_08.jpg",
            "scope": "Saved licensed statue front full-body: olive four-pocket dress uniform, green beret, right eyepatch, ribbon bars and one cross medal on left chest, trousers and lace-up boots.",
            "sha256": "7a87681e71d4536a0f6408608aafaa760a1db08780e20f986883f00544076846",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/bigbossst_08.jpg"
          },
          {
            "url": "https://first4figures.com/cdn/shop/files/bigbossst_14.jpg",
            "scope": "Saved close-up of licensed statue left-chest ribbon bars and gold cross on blue-purple ribbon; tiny ribbon pattern and medal sculpt are not exact pixel certification.",
            "sha256": "6748cc3985f607d17a35517675e9c76305fb10575bc3de430e48411cd053c012",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/bigbossst_14.jpg"
          }
        ],
        "incarnation": "Young Big Boss / Naked Snake — original MGS3 ending 1964 immediately after Operation Snake Eater, anatomical RIGHT eyepatch and healthy LEFT eye; olive US dress uniform with green beret; not older Peace Walker or MGS4 Big Boss",
        "costumeName": "US ceremony dress uniform at the end of MGS3"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Young Big Boss / Naked Snake — original MGS3 ending 1964 immediately after Operation Snake Eater, anatomical RIGHT eyepatch and healthy LEFT eye; olive US dress uniform with green beret; not older Peace Walker or MGS4 Big Boss",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 828,
        "sourceFrameHeights": {
          "assets/lot3-20261203/official/snake-us-ceremony.png": 828,
          "assets/lot3-20261203/official/snake-us-ceremony-left.png": 827
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "official-game-reference",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "One static pose per direction. Licensed statue supports costume shape and materials; no extracted or saved direct PS2 ceremony model is present. Exact original shader, hidden back seams and tiny medal/ribbon geometry remain unverified.",
            "Stored PNG includes stray colored RGB values at alpha 1/255 outside the silhouette; actual alpha compositing was physically inspected on opaque blue. Crop bounds use alpha >10/255 and do not treat invisible RGB as body geometry.",
            "Closest-supported static 2D adaptation; absolute model/pixel 1:1, animation and native UHD/4K are not certified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Saved Konami official original MGS3 character render; young 1964 identity and original uniform topology, not a Delta remake.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
            },
            {
              "url": "https://first4figures.com/en-gb/products/big-boss-requiem-standard-edition",
              "scope": "Licensed original MGS3 Big Boss Requiem collectible based on the 1964 ending; supports ceremony costume. A statue is used as design evidence, not claimed as a PS2 game capture."
            },
            {
              "url": "https://first4figures.com/cdn/shop/files/bigbossst_08.jpg",
              "scope": "Saved licensed statue front full-body: olive four-pocket dress uniform, green beret, right eyepatch, ribbon bars and one cross medal on left chest, trousers and lace-up boots.",
              "sha256": "7a87681e71d4536a0f6408608aafaa760a1db08780e20f986883f00544076846",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/bigbossst_08.jpg"
            },
            {
              "url": "https://first4figures.com/cdn/shop/files/bigbossst_14.jpg",
              "scope": "Saved close-up of licensed statue left-chest ribbon bars and gold cross on blue-purple ribbon; tiny ribbon pattern and medal sculpt are not exact pixel certification.",
              "sha256": "6748cc3985f607d17a35517675e9c76305fb10575bc3de430e48411cd053c012",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/bigbossst_14.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/official/snake-us-ceremony.png",
                "sha256": "5462eebeb48619d0b5060d1c94a1ee4da872b6d64b23c7d163b7fee38a71823a",
                "rect": [
                  31,
                  8,
                  547,
                  867
                ],
                "pivot": [
                  0.5,
                  0.9976931949250288
                ],
                "previewDatumX": 273.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 37,
                  "right": 545,
                  "bottom": 865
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
                "file": "assets/lot3-20261203/official/snake-us-ceremony-left.png",
                "sha256": "5462eebeb48619d0b5060d1c94a1ee4da872b6d64b23c7d163b7fee38a71823a",
                "rect": [
                  1200,
                  9,
                  558,
                  865
                ],
                "pivot": [
                  0.5062724014336918,
                  0.9976878612716763
                ],
                "previewDatumX": 282.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 36,
                  "right": 556,
                  "bottom": 863
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/official/snake-us-ceremony.png",
              "sha256": "5462eebeb48619d0b5060d1c94a1ee4da872b6d64b23c7d163b7fee38a71823a",
              "rect": [
                31,
                8,
                547,
                867
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/official/snake-us-ceremony-left.png",
              "sha256": "5462eebeb48619d0b5060d1c94a1ee4da872b6d64b23c7d163b7fee38a71823a",
              "rect": [
                1200,
                9,
                558,
                865
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake",
    "option": {
      "id": "mgs3-officer-unmasked",
      "label": "Officer — sans masque",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
            "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
          },
          {
            "url": "https://static.wikia.nocookie.net/metalgear/images/1/12/RaikovI2.png/revision/latest?cb=20130212151403",
            "scope": "Classic game Raikov mask capture; youthful blond beardless face and peaked cap, no Snake bandana or eyepatch.",
            "sha256": "cb0eea70d7ae41b6737ba51293c9b26fa421295b125e90d19929ddc45656b7ef",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-mask.png"
          },
          {
            "url": "https://i.pinimg.com/736x/4f/3d/88/4f3d88524b12b0516aa25fc2a472855c.jpg",
            "scope": "Repost of Japanese character-guide scan showing original full-body Raikov officer model. Medals on anatomical left, holster on anatomical right, independent diagonal strap from right shoulder to left hip, gloves and tall boots.",
            "sha256": "40acb5fcb813ef4b6662349c6c46d43c3a2c9e04b9c98f3a0892e0c9f0435ce8",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-illustration.jpg"
          },
          {
            "url": "https://i.pinimg.com/originals/ef/1c/eb/ef1ceb3d2958b0ca03f7e359aa2d3754.jpg",
            "scope": "Classic MGS3 game-model image supports cap, red piping, medal placement and mask identity; repost provenance is secondary.",
            "sha256": "334e99122048edc0ba89400accdbd5ae3adab996edbfd4e4c9ea8809664e3c73",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-original.jpg"
          },
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Saved official classic-game young Snake face, hair and beard used for the unmasked combination. The uniform references above establish garment topology independently, not this exact combined screenshot.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
          },
          {
            "url": "https://w.atwiki.jp/aniwotawiki/pages/32735.html",
            "scope": "Secondary original-game uniform discussion explicitly distinguishes Officer with mask and without mask; unmasked version can still fool guards from behind. No direct saved capture of this combined loadout is claimed."
          }
        ],
        "incarnation": "Naked Snake — original MGS3 1964 before torture/eye injury, two natural healthy eyes, wearing the Officer uniform with his actual brown-haired bearded face and peaked cap, with no Raikov face mask; same incarnation as masked disguise",
        "costumeName": "Officer uniform without Raikov mask"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 1964 before torture/eye injury, two natural healthy eyes, wearing the Officer uniform with his actual brown-haired bearded face and peaked cap, with no Raikov face mask; same incarnation as masked disguise",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 961,
        "sourceFrameHeights": {
          "assets/lot3-20261203/official/snake-officer-unmasked.png": 961
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "official-game-reference",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "One static pose per direction. Officer uniform and classic Snake face have separate physically inspected sources, with independent original-game attestation that mask can be unequipped. A direct screenshot of this exact combined loadout was not saved; concealed cap/hair junction and reverse seams are inferred.",
            "Anatomical right holster, anatomical left medals and right-shoulder-to-left-hip diagonal strap follow classic full-body Raikov uniform reference. Age is not mixed.",
            "Closest-supported 2D adaptation; absolute model/pixel 1:1, animation and native UHD/4K are not certified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
              "scope": "Contemporary original-PS2 guide attests Scientist, Officer, Tuxedo, Snow and GA-KO. This text does not establish hidden garment geometry."
            },
            {
              "url": "https://static.wikia.nocookie.net/metalgear/images/1/12/RaikovI2.png/revision/latest?cb=20130212151403",
              "scope": "Classic game Raikov mask capture; youthful blond beardless face and peaked cap, no Snake bandana or eyepatch.",
              "sha256": "cb0eea70d7ae41b6737ba51293c9b26fa421295b125e90d19929ddc45656b7ef",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-mask.png"
            },
            {
              "url": "https://i.pinimg.com/736x/4f/3d/88/4f3d88524b12b0516aa25fc2a472855c.jpg",
              "scope": "Repost of Japanese character-guide scan showing original full-body Raikov officer model. Medals on anatomical left, holster on anatomical right, independent diagonal strap from right shoulder to left hip, gloves and tall boots.",
              "sha256": "40acb5fcb813ef4b6662349c6c46d43c3a2c9e04b9c98f3a0892e0c9f0435ce8",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-illustration.jpg"
            },
            {
              "url": "https://i.pinimg.com/originals/ef/1c/eb/ef1ceb3d2958b0ca03f7e359aa2d3754.jpg",
              "scope": "Classic MGS3 game-model image supports cap, red piping, medal placement and mask identity; repost provenance is secondary.",
              "sha256": "334e99122048edc0ba89400accdbd5ae3adab996edbfd4e4c9ea8809664e3c73",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/raikov-original.jpg"
            },
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Saved official classic-game young Snake face, hair and beard used for the unmasked combination. The uniform references above establish garment topology independently, not this exact combined screenshot.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
            },
            {
              "url": "https://w.atwiki.jp/aniwotawiki/pages/32735.html",
              "scope": "Secondary original-game uniform discussion explicitly distinguishes Officer with mask and without mask; unmasked version can still fool guards from behind. No direct saved capture of this combined loadout is claimed."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/official/snake-officer-unmasked.png",
                "sha256": "d54c0b1d82839ac6be46fd51054342b6c8d0beb6b77478e072a685158a8d6dae",
                "rect": [
                  51,
                  3,
                  604,
                  1015
                ],
                "pivot": [
                  0.5,
                  0.9980295566502463
                ],
                "previewDatumX": 302,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 52,
                  "right": 602,
                  "bottom": 1013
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
                "file": "assets/lot3-20261203/official/snake-officer-unmasked.png",
                "sha256": "d54c0b1d82839ac6be46fd51054342b6c8d0beb6b77478e072a685158a8d6dae",
                "rect": [
                  852,
                  4,
                  606,
                  1014
                ],
                "pivot": [
                  0.5,
                  0.9980276134122288
                ],
                "previewDatumX": 303,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 51,
                  "right": 604,
                  "bottom": 1012
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/official/snake-officer-unmasked.png",
              "sha256": "d54c0b1d82839ac6be46fd51054342b6c8d0beb6b77478e072a685158a8d6dae",
              "rect": [
                51,
                3,
                604,
                1015
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/official/snake-officer-unmasked.png",
              "sha256": "d54c0b1d82839ac6be46fd51054342b6c8d0beb6b77478e072a685158a8d6dae",
              "rect": [
                852,
                4,
                606,
                1014
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__snake",
    "option": {
      "id": "mgs3-maintenance-uniform",
      "label": "Maintenance — Shagohod",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gamespot.com/articles/metal-gear-solid-3-snake-eater-walkthrough/1100-6114610/",
            "scope": "Original PS2 walkthrough, published 2004-12-09T02:06:19Z and modified 2006-06-13T21:41:25Z in saved page metadata. Direct maintenance capture has original-game HUD NO PAINT/MAINTENANCE; not HD, 3DS or Delta.",
            "sha256": "b75a51234db0286ff3eb634dfab5a1ab07ae6392e0c76cc67db4cdcd0097a60f"
          },
          {
            "url": "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/626816-914828_20041207_068.jpg",
            "scope": "Physically inspected original PS2 capture dated 20041207 in filename. Low-resolution small figure establishes blue-grey one-piece coverall, cream/offwhite shoulder panels, long sleeves, bare light hands and dark footwear; exact seams, collar, pockets and zipper are not resolved.",
            "sha256": "a8d0990af412cca5ca2b4d0f7dfb953bc3d935dd4d1850dc2800fe34c0f90bc9",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/maintenance-gamespot-ps2.jpg"
          },
          {
            "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
            "scope": "Contemporary PS2 guide attests Maintenance disguise in lockers on return to Groznyj Grad Shagohod hangar."
          },
          {
            "url": "https://metalgear.fandom.com/wiki/Camouflage_(Metal_Gear_Solid_3)",
            "scope": "Secondary original-game notes attest maintenance disguise is late-game and only available with eye-injury model; screenshot face is too small to establish patch by itself."
          },
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Official original young Snake identity only. Existing separately drawn ceremony sheet supplied internal continuity for post-injury right-eye patch; it is not external evidence of Maintenance clothing.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
          }
        ],
        "incarnation": "Naked Snake — original MGS3 1964 after torture/eye injury during second Groznyj Grad infiltration, anatomical RIGHT eyepatch and healthy LEFT eye; disguised in blue-grey Shagohod maintenance jumpsuit, not Portable Ops engineer or another age",
        "costumeName": "Maintenance crew uniform"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 1964 after torture/eye injury during second Groznyj Grad infiltration, anatomical RIGHT eyepatch and healthy LEFT eye; disguised in blue-grey Shagohod maintenance jumpsuit, not Portable Ops engineer or another age",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 869,
        "sourceFrameHeights": {
          "assets/lot3-20261203/official/snake-maintenance.png": 869
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Producer comparison plus independent official_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "official-game-reference",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "One static pose per direction. The physically inspected PS2 GameSpot screenshot establishes silhouette and broad colors, but the character is very small: pockets, central closure, collar and seams are inferred and not certified as exact game topology.",
            "Right-eye injury follows the documented late-game period independently of the tiny screenshot face. Rear мч marking is not visible in these opposing three-quarter views. No cross-era identity is substituted.",
            "Closest-supported 2D adaptation; absolute model/pixel 1:1, animation and native UHD/4K are not certified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://www.gamespot.com/articles/metal-gear-solid-3-snake-eater-walkthrough/1100-6114610/",
              "scope": "Original PS2 walkthrough, published 2004-12-09T02:06:19Z and modified 2006-06-13T21:41:25Z in saved page metadata. Direct maintenance capture has original-game HUD NO PAINT/MAINTENANCE; not HD, 3DS or Delta.",
              "sha256": "b75a51234db0286ff3eb634dfab5a1ab07ae6392e0c76cc67db4cdcd0097a60f"
            },
            {
              "url": "https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2004/reviews/626816-914828_20041207_068.jpg",
              "scope": "Physically inspected original PS2 capture dated 20041207 in filename. Low-resolution small figure establishes blue-grey one-piece coverall, cream/offwhite shoulder panels, long sleeves, bare light hands and dark footwear; exact seams, collar, pockets and zipper are not resolved.",
              "sha256": "a8d0990af412cca5ca2b4d0f7dfb953bc3d935dd4d1850dc2800fe34c0f90bc9",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/maintenance-gamespot-ps2.jpg"
            },
            {
              "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
              "scope": "Contemporary PS2 guide attests Maintenance disguise in lockers on return to Groznyj Grad Shagohod hangar."
            },
            {
              "url": "https://metalgear.fandom.com/wiki/Camouflage_(Metal_Gear_Solid_3)",
              "scope": "Secondary original-game notes attest maintenance disguise is late-game and only available with eye-injury model; screenshot face is too small to establish patch by itself."
            },
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Official original young Snake identity only. Existing separately drawn ceremony sheet supplied internal continuity for post-injury right-eye patch; it is not external evidence of Maintenance clothing.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/official/snake-official.png"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/official/snake-maintenance.png",
                "sha256": "0068a172123c41b3c3cd57623561cb80873fc3d12fe184cb40bb6b6c303cecc3",
                "rect": [
                  32,
                  4,
                  544,
                  873
                ],
                "pivot": [
                  0.4944852941176471,
                  0.997709049255441
                ],
                "previewDatumX": 269,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 542,
                  "bottom": 871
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
                "file": "assets/lot3-20261203/official/snake-maintenance.png",
                "sha256": "0068a172123c41b3c3cd57623561cb80873fc3d12fe184cb40bb6b6c303cecc3",
                "rect": [
                  1196,
                  4,
                  552,
                  873
                ],
                "pivot": [
                  0.5063405797101449,
                  0.997709049255441
                ],
                "previewDatumX": 279.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 550,
                  "bottom": 871
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__snake",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/official/snake-maintenance.png",
              "sha256": "0068a172123c41b3c3cd57623561cb80873fc3d12fe184cb40bb6b6c303cecc3",
              "rect": [
                32,
                4,
                544,
                873
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/official/snake-maintenance.png",
              "sha256": "0068a172123c41b3c3cd57623561cb80873fc3d12fe184cb40bb6b6c303cecc3",
              "rect": [
                1196,
                4,
                552,
                873
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__raiden_mgs4",
    "option": {
      "id": "zombie",
      "label": "Cadavre cybernétique",
      "family": "zombie",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__raiden_mgs4",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/history/jp/ja/mgs4",
            "imageURL": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_04.png",
            "title": "Official Konami MGS4 Raiden promotional render",
            "publisher": "Konami",
            "sha256": "ee018973b447bba0414e83ab56624cd938025ed23dda6d16a072c06ad69fa040",
            "accessedAt": "2026-12-03",
            "scope": "Official exact MGS4 identity, face, mechanical jaw, silver and bronze body",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-official-face.png"
          },
          {
            "url": "https://www.mobygames.com/game/34773/metal-gear-solid-4-guns-of-the-patriots/promo/group-95801/image-754120/",
            "imageURL": "https://cdn.mobygames.com/promos/6362318-metal-gear-solid-4-guns-of-the-patriots-render-raiden.jpg",
            "title": "MGS4 Press Assets disc: Raiden full-body render",
            "publisher": "Konami press material redistributed by MobyGames",
            "sha256": "b87b6cf857f2000f14c679f2c10d1dd1335e582dd2de02e91a4b32ec371ce790",
            "accessedAt": "2026-12-03",
            "scope": "Full silver/bronze MGS4 body and equipment; secondary hosting of publisher press asset",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-press-render.jpg"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__raiden_mgs4",
        "name": "RAIDEN · MGS4",
        "game": "Metal Gear Solid 4: Guns of the Patriots",
        "incarnation": "Adult Raiden MGS4, silver and bronze body and mechanical jaw; original decomposed zombie variant",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 996,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-a/core__raiden_mgs4--zombie.png": 996,
          "assets/lot3-20261203/original-a/core__raiden_mgs4--zombie-left.png": 1000
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "sourceKind": "original-character",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Original CQC costume, not an attested released outfit.",
            "One independently drawn static idle illustration per direction; animation is still to produce.",
            "Native source sheet retained without upscaling; no UHD4K or absolute 1:1 fidelity certification."
          ],
          "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approved for this original adaptation only, using saved exact-era external reference and direct physical review of both fullbody directions, materials, gear attachment, human body height and foot support.",
          "calibrationNote": "Both complete MGS4 zombie figures preserve mechanical lower jaw and bronze shoulders, unlike natural-face R-00. Body support-axis midpoint 398/1131px, same skull-to-foot scale per direction, no accessories extend beyond stature width.",
          "sources": [
            {
              "url": "https://www.konami.com/mg/history/jp/ja/mgs4",
              "imageURL": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_04.png",
              "title": "Official Konami MGS4 Raiden promotional render",
              "publisher": "Konami",
              "sha256": "ee018973b447bba0414e83ab56624cd938025ed23dda6d16a072c06ad69fa040",
              "accessedAt": "2026-12-03",
              "scope": "Official exact MGS4 identity, face, mechanical jaw, silver and bronze body",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-official-face.png"
            },
            {
              "url": "https://www.mobygames.com/game/34773/metal-gear-solid-4-guns-of-the-patriots/promo/group-95801/image-754120/",
              "imageURL": "https://cdn.mobygames.com/promos/6362318-metal-gear-solid-4-guns-of-the-patriots-render-raiden.jpg",
              "title": "MGS4 Press Assets disc: Raiden full-body render",
              "publisher": "Konami press material redistributed by MobyGames",
              "sha256": "b87b6cf857f2000f14c679f2c10d1dd1335e582dd2de02e91a4b32ec371ce790",
              "accessedAt": "2026-12-03",
              "scope": "Full silver/bronze MGS4 body and equipment; secondary hosting of publisher press asset",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-press-render.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--zombie.png",
                "sha256": "fc9199096c55ff99a8468f2ab14343e936eb44b354729ebdc6361d6e8044b0ba",
                "rect": [
                  176,
                  11,
                  444,
                  996
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 222.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 444,
                  "bottom": 996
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
                "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--zombie-left.png",
                "sha256": "fc9199096c55ff99a8468f2ab14343e936eb44b354729ebdc6361d6e8044b0ba",
                "rect": [
                  901,
                  11,
                  475,
                  1000
                ],
                "pivot": [
                  0.4842105263157895,
                  1
                ],
                "previewDatumX": 230.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 475,
                  "bottom": 1000
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__raiden_mgs4",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--zombie.png",
              "sha256": "fc9199096c55ff99a8468f2ab14343e936eb44b354729ebdc6361d6e8044b0ba",
              "rect": [
                176,
                11,
                444,
                996
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--zombie-left.png",
              "sha256": "fc9199096c55ff99a8468f2ab14343e936eb44b354729ebdc6361d6e8044b0ba",
              "rect": [
                901,
                11,
                475,
                1000
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "family": "zombie",
          "sourceUID": "core__raiden_mgs4",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "description": "Visible decomposed face with dried exposed cheek/skull contours, clouded eyes, patchy hair; corroded MGS4 frame and torn cable sheaths. No R-01 body or eyepatch."
        }
      }
    }
  },
  {
    "uid": "core__raiden_mgs4",
    "option": {
      "id": "furry",
      "label": "Loup de l’orage",
      "family": "furry",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__raiden_mgs4",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/history/jp/ja/mgs4",
            "imageURL": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_04.png",
            "title": "Official Konami MGS4 Raiden promotional render",
            "publisher": "Konami",
            "sha256": "ee018973b447bba0414e83ab56624cd938025ed23dda6d16a072c06ad69fa040",
            "accessedAt": "2026-12-03",
            "scope": "Official exact MGS4 identity, face, mechanical jaw, silver and bronze body",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-official-face.png"
          },
          {
            "url": "https://www.mobygames.com/game/34773/metal-gear-solid-4-guns-of-the-patriots/promo/group-95801/image-754120/",
            "imageURL": "https://cdn.mobygames.com/promos/6362318-metal-gear-solid-4-guns-of-the-patriots-render-raiden.jpg",
            "title": "MGS4 Press Assets disc: Raiden full-body render",
            "publisher": "Konami press material redistributed by MobyGames",
            "sha256": "b87b6cf857f2000f14c679f2c10d1dd1335e582dd2de02e91a4b32ec371ce790",
            "accessedAt": "2026-12-03",
            "scope": "Full silver/bronze MGS4 body and equipment; secondary hosting of publisher press asset",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-press-render.jpg"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__raiden_mgs4",
        "name": "RAIDEN · MGS4",
        "game": "Metal Gear Solid 4: Guns of the Patriots",
        "incarnation": "Adult Raiden MGS4, original white wolf interpretation of exact-era silver/bronze cyborg body",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 964,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-a/core__raiden_mgs4--furry.png": 964
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "sourceKind": "original-character",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Original CQC costume, not an attested released outfit.",
            "One independently drawn static idle illustration per direction; animation is still to produce.",
            "Native source sheet retained without upscaling; no UHD4K or absolute 1:1 fidelity certification.",
            "Wolf head, ears and tail are original reinterpretations; the preserved identity codes are exact-era body palette, proportions and equipment."
          ],
          "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approved for this original adaptation only, using saved exact-era external reference and direct physical review of both fullbody directions, materials, gear attachment, human body height and foot support.",
          "calibrationNote": "White wolf ears lie above body top45px and tail extends left214..260/right1290..1325px; these are excluded from stature width/height. Body height964px in BOTH directions; pivots388/1144.5px are foot support axes, independent of tail.",
          "sources": [
            {
              "url": "https://www.konami.com/mg/history/jp/ja/mgs4",
              "imageURL": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_04.png",
              "title": "Official Konami MGS4 Raiden promotional render",
              "publisher": "Konami",
              "sha256": "ee018973b447bba0414e83ab56624cd938025ed23dda6d16a072c06ad69fa040",
              "accessedAt": "2026-12-03",
              "scope": "Official exact MGS4 identity, face, mechanical jaw, silver and bronze body",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-official-face.png"
            },
            {
              "url": "https://www.mobygames.com/game/34773/metal-gear-solid-4-guns-of-the-patriots/promo/group-95801/image-754120/",
              "imageURL": "https://cdn.mobygames.com/promos/6362318-metal-gear-solid-4-guns-of-the-patriots-render-raiden.jpg",
              "title": "MGS4 Press Assets disc: Raiden full-body render",
              "publisher": "Konami press material redistributed by MobyGames",
              "sha256": "b87b6cf857f2000f14c679f2c10d1dd1335e582dd2de02e91a4b32ec371ce790",
              "accessedAt": "2026-12-03",
              "scope": "Full silver/bronze MGS4 body and equipment; secondary hosting of publisher press asset",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-press-render.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--furry.png",
                "sha256": "467e1b740878a7e560e995cdb7bdd496ba2a0df0125e6d637e86951420c314d1",
                "rect": [
                  214,
                  20,
                  335,
                  989
                ],
                "pivot": [
                  0.5194029850746269,
                  1
                ],
                "previewDatumX": 174.0,
                "previewStatureBounds": {
                  "left": 46,
                  "top": 25,
                  "right": 335,
                  "bottom": 989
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
                "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--furry.png",
                "sha256": "467e1b740878a7e560e995cdb7bdd496ba2a0df0125e6d637e86951420c314d1",
                "rect": [
                  985,
                  21,
                  340,
                  988
                ],
                "pivot": [
                  0.46911764705882353,
                  1
                ],
                "previewDatumX": 159.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 24,
                  "right": 305,
                  "bottom": 988
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__raiden_mgs4",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--furry.png",
              "sha256": "467e1b740878a7e560e995cdb7bdd496ba2a0df0125e6d637e86951420c314d1",
              "rect": [
                214,
                20,
                335,
                989
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--furry.png",
              "sha256": "467e1b740878a7e560e995cdb7bdd496ba2a0df0125e6d637e86951420c314d1",
              "rect": [
                985,
                21,
                340,
                988
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "family": "furry",
          "sourceUID": "core__raiden_mgs4",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "description": "Anthropomorphic white wolf head with dark MGS4 lower-jaw bracket, restrained ears/tail and exact-era silver/bronze mechanical body. Human-body preview datum excludes ears."
        }
      }
    }
  },
  {
    "uid": "pass40__raiden_r00",
    "option": {
      "id": "survive",
      "label": "Expédition de Dité",
      "family": "survive",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "pass40__raiden_r00",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://gameadvanceplaythroughs.weebly.com/metal-gear-rising-revengeance-body.html",
            "imageURL": "https://gameadvanceplaythroughs.weebly.com/uploads/1/1/5/8/11580409/4061131.png?1362876815",
            "title": "MGR body selection: Standard Cyborg Body",
            "publisher": "GameAdvancePlaythroughs, game menu capture",
            "sha256": "4f9bc38e60ffd57ae7ca867a34d0e8befa1ed43145bd02a3ada8ea1b8e6fa9ec",
            "accessedAt": "2026-12-03",
            "scope": "Exact R-00 silver/gold standard cyborg body, intact natural face without eyepatch; secondary guide capture",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-r00-game.png"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "pass40__raiden_r00",
        "name": "RAIDEN · R-00",
        "game": "Metal Gear Rising: Revengeance — File R-00",
        "incarnation": "Adult Raiden R-00 standard silver and gold cyborg body, intact natural face; original Dité expedition outfit",
        "coverage": "static-pose",
        "displayHeight": 222,
        "baseFrameHeight": 997,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-a/pass40__raiden_r00--survive.png": 997,
          "assets/lot3-20261203/original-a/pass40__raiden_r00--survive-left.png": 998
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "sourceKind": "original-character",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Original CQC costume, not an attested released outfit.",
            "One independently drawn static idle illustration per direction; animation is still to produce.",
            "Native source sheet retained without upscaling; no UHD4K or absolute 1:1 fidelity certification.",
            "R-00 body reference is a low-resolution standard-body game-menu capture from a secondary guide; fine face and seam details remain an adaptation."
          ],
          "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approved for this original adaptation only, using saved exact-era external reference and direct physical review of both fullbody directions, materials, gear attachment, human body height and foot support.",
          "calibrationNote": "Open expedition coat and rear equipment extend left182..267/right1290..1324px and are excluded from anatomical stature width. Both human head-to-feet heights997/998px. Axes428/1089.5px are between boot contacts, not coat extents. Natural unpatched face remains distinct from MGS4 mechanical jaw.",
          "sources": [
            {
              "url": "https://gameadvanceplaythroughs.weebly.com/metal-gear-rising-revengeance-body.html",
              "imageURL": "https://gameadvanceplaythroughs.weebly.com/uploads/1/1/5/8/11580409/4061131.png?1362876815",
              "title": "MGR body selection: Standard Cyborg Body",
              "publisher": "GameAdvancePlaythroughs, game menu capture",
              "sha256": "4f9bc38e60ffd57ae7ca867a34d0e8befa1ed43145bd02a3ada8ea1b8e6fa9ec",
              "accessedAt": "2026-12-03",
              "scope": "Exact R-00 silver/gold standard cyborg body, intact natural face without eyepatch; secondary guide capture",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-r00-game.png"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--survive.png",
                "sha256": "91d4ac4638be30e3d864863cd8e6ede6a51f93d7c77076242e7f19ba4bc09830",
                "rect": [
                  182,
                  8,
                  414,
                  997
                ],
                "pivot": [
                  0.5942028985507246,
                  1
                ],
                "previewDatumX": 246.0,
                "previewStatureBounds": {
                  "left": 85,
                  "top": 0,
                  "right": 414,
                  "bottom": 997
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
                "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--survive-left.png",
                "sha256": "91d4ac4638be30e3d864863cd8e6ede6a51f93d7c77076242e7f19ba4bc09830",
                "rect": [
                  929,
                  8,
                  395,
                  998
                ],
                "pivot": [
                  0.40632911392405063,
                  1
                ],
                "previewDatumX": 160.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 361,
                  "bottom": 998
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "pass40__raiden_r00",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--survive.png",
              "sha256": "91d4ac4638be30e3d864863cd8e6ede6a51f93d7c77076242e7f19ba4bc09830",
              "rect": [
                182,
                8,
                414,
                997
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--survive-left.png",
              "sha256": "91d4ac4638be30e3d864863cd8e6ede6a51f93d7c77076242e7f19ba4bc09830",
              "rect": [
                929,
                8,
                395,
                998
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "family": "survive",
          "sourceUID": "pass40__raiden_r00",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "description": "Open repaired expedition coat, scarf, maintenance pack and orange right-side repair pouch around source R-00 body. Sheathed katana at anatomical left hip, visible near-side in left-facing view and concealed far-side in right-facing view."
        }
      }
    }
  },
  {
    "uid": "core__raiden_mgs4",
    "option": {
      "id": "metalgear",
      "label": "Prototype de l’orage",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__raiden_mgs4",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/history/jp/ja/mgs4",
            "imageURL": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_04.png",
            "title": "Official Konami MGS4 Raiden promotional render",
            "publisher": "Konami",
            "sha256": "ee018973b447bba0414e83ab56624cd938025ed23dda6d16a072c06ad69fa040",
            "accessedAt": "2026-12-03",
            "scope": "Official exact MGS4 identity, face, mechanical jaw, silver and bronze body",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-official-face.png"
          },
          {
            "url": "https://www.mobygames.com/game/34773/metal-gear-solid-4-guns-of-the-patriots/promo/group-95801/image-754120/",
            "imageURL": "https://cdn.mobygames.com/promos/6362318-metal-gear-solid-4-guns-of-the-patriots-render-raiden.jpg",
            "title": "MGS4 Press Assets disc: Raiden full-body render",
            "publisher": "Konami press material redistributed by MobyGames",
            "sha256": "b87b6cf857f2000f14c679f2c10d1dd1335e582dd2de02e91a4b32ec371ce790",
            "accessedAt": "2026-12-03",
            "scope": "Full silver/bronze MGS4 body and equipment; secondary hosting of publisher press asset",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-press-render.jpg"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__raiden_mgs4",
        "name": "RAIDEN · MGS4",
        "game": "Metal Gear Solid 4: Guns of the Patriots",
        "incarnation": "Original personal Metal Gear reinterpretation of adult MGS4 Raiden visual codes; not canonical machine",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 922,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-a/core__raiden_mgs4--metalgear.png": 922
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "sourceKind": "original-character",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Original CQC costume, not an attested released outfit.",
            "One independently drawn static idle illustration per direction; animation is still to produce.",
            "Native source sheet retained without upscaling; no UHD4K or absolute 1:1 fidelity certification.",
            "Entire robot geometry and its character-sized scale are original; the external source attests the character visual codes, not this machine or physical dimensions."
          ],
          "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approved for this original adaptation only, using saved exact-era external reference and direct physical review of both fullbody directions, materials, gear attachment, human body height and foot support.",
          "calibrationNote": "Primary nonhuman turret-to-feet stature starts70px, excluding upper rear blade-fin tips beginning22px. Matched bilateral forearm pincers and complete grounded taloned feet; body support axes398/1138px. Robot scale is an original character-sized reinterpretation, not an official machine-size attestation.",
          "sources": [
            {
              "url": "https://www.konami.com/mg/history/jp/ja/mgs4",
              "imageURL": "https://www.konami.com/mg/s/img/history/chara_mgs4/chara_04.png",
              "title": "Official Konami MGS4 Raiden promotional render",
              "publisher": "Konami",
              "sha256": "ee018973b447bba0414e83ab56624cd938025ed23dda6d16a072c06ad69fa040",
              "accessedAt": "2026-12-03",
              "scope": "Official exact MGS4 identity, face, mechanical jaw, silver and bronze body",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-official-face.png"
            },
            {
              "url": "https://www.mobygames.com/game/34773/metal-gear-solid-4-guns-of-the-patriots/promo/group-95801/image-754120/",
              "imageURL": "https://cdn.mobygames.com/promos/6362318-metal-gear-solid-4-guns-of-the-patriots-render-raiden.jpg",
              "title": "MGS4 Press Assets disc: Raiden full-body render",
              "publisher": "Konami press material redistributed by MobyGames",
              "sha256": "b87b6cf857f2000f14c679f2c10d1dd1335e582dd2de02e91a4b32ec371ce790",
              "accessedAt": "2026-12-03",
              "scope": "Full silver/bronze MGS4 body and equipment; secondary hosting of publisher press asset",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-mgs4-press-render.jpg"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--metalgear.png",
                "sha256": "f890e499a84b5092a1efc5234d403bda3d8a4a422d2972532c751a7a1cff52d2",
                "rect": [
                  102,
                  22,
                  563,
                  970
                ],
                "pivot": [
                  0.5257548845470693,
                  1
                ],
                "previewDatumX": 296.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 48,
                  "right": 563,
                  "bottom": 970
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
                "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--metalgear.png",
                "sha256": "f890e499a84b5092a1efc5234d403bda3d8a4a422d2972532c751a7a1cff52d2",
                "rect": [
                  871,
                  22,
                  563,
                  970
                ],
                "pivot": [
                  0.47424511545293074,
                  1
                ],
                "previewDatumX": 267.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 48,
                  "right": 563,
                  "bottom": 970
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__raiden_mgs4",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--metalgear.png",
              "sha256": "f890e499a84b5092a1efc5234d403bda3d8a4a422d2972532c751a7a1cff52d2",
              "rect": [
                102,
                22,
                563,
                970
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-a/core__raiden_mgs4--metalgear.png",
              "sha256": "f890e499a84b5092a1efc5234d403bda3d8a4a422d2972532c751a7a1cff52d2",
              "rect": [
                871,
                22,
                563,
                970
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "family": "metalgear",
          "sourceUID": "core__raiden_mgs4",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "description": "True nonhuman biped machine: silver blade-fin sensor turret, charcoal reactor chassis, curved bronze shoulders, actuator joints and four matched pincer tools. No skin, human hair, face, cloth or fingers. Bilateral tools correct the first attempt switching equipment arms."
        }
      }
    }
  },
  {
    "uid": "pass40__raiden_r00",
    "option": {
      "id": "zombie",
      "label": "Corps standard décomposé",
      "family": "zombie",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "pass40__raiden_r00",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://gameadvanceplaythroughs.weebly.com/metal-gear-rising-revengeance-body.html",
            "imageURL": "https://gameadvanceplaythroughs.weebly.com/uploads/1/1/5/8/11580409/4061131.png?1362876815",
            "title": "MGR body selection: Standard Cyborg Body",
            "publisher": "GameAdvancePlaythroughs, game menu capture",
            "sha256": "4f9bc38e60ffd57ae7ca867a34d0e8befa1ed43145bd02a3ada8ea1b8e6fa9ec",
            "accessedAt": "2026-12-03",
            "scope": "Exact R-00 silver/gold standard cyborg body, intact natural face without eyepatch; secondary guide capture",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-r00-game.png"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "pass40__raiden_r00",
        "name": "RAIDEN · R-00",
        "game": "Metal Gear Rising: Revengeance — File R-00",
        "incarnation": "Adult Raiden R-00 standard silver and gold body, original decayed natural-face zombie variant; no MGS4 mechanical face-mask",
        "coverage": "static-pose",
        "displayHeight": 222,
        "baseFrameHeight": 988,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-a/pass40__raiden_r00--zombie.png": 988
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "sourceKind": "original-character",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Original CQC costume, not an attested released outfit.",
            "One independently drawn static idle illustration per direction; animation is still to produce.",
            "Native source sheet retained without upscaling; no UHD4K or absolute 1:1 fidelity certification.",
            "R-00 body reference is a low-resolution standard-body game-menu capture from a secondary guide; fine face and seam details remain an adaptation."
          ],
          "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approved for this original adaptation only, using saved exact-era external reference and direct physical review of both fullbody directions, materials, gear attachment, human body height and foot support.",
          "calibrationNote": "Both natural-face R-00 views now equally decomposed, same skull-to-feet988px; visible sheath remains anatomical left. Support axes414.5/1100.5px. No MGS4 mechanical jaw or R-01 eyepatch.",
          "sources": [
            {
              "url": "https://gameadvanceplaythroughs.weebly.com/metal-gear-rising-revengeance-body.html",
              "imageURL": "https://gameadvanceplaythroughs.weebly.com/uploads/1/1/5/8/11580409/4061131.png?1362876815",
              "title": "MGR body selection: Standard Cyborg Body",
              "publisher": "GameAdvancePlaythroughs, game menu capture",
              "sha256": "4f9bc38e60ffd57ae7ca867a34d0e8befa1ed43145bd02a3ada8ea1b8e6fa9ec",
              "accessedAt": "2026-12-03",
              "scope": "Exact R-00 silver/gold standard cyborg body, intact natural face without eyepatch; secondary guide capture",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-r00-game.png"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--zombie.png",
                "sha256": "f10c5351e890a02bb07a620af800e3bba064c1ad725980e3c42407ae514d9f23",
                "rect": [
                  239,
                  7,
                  349,
                  988
                ],
                "pivot": [
                  0.502865329512894,
                  1
                ],
                "previewDatumX": 175.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 349,
                  "bottom": 988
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
                "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--zombie.png",
                "sha256": "f10c5351e890a02bb07a620af800e3bba064c1ad725980e3c42407ae514d9f23",
                "rect": [
                  930,
                  7,
                  354,
                  988
                ],
                "pivot": [
                  0.481638418079096,
                  1
                ],
                "previewDatumX": 170.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 354,
                  "bottom": 988
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "pass40__raiden_r00",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--zombie.png",
              "sha256": "f10c5351e890a02bb07a620af800e3bba064c1ad725980e3c42407ae514d9f23",
              "rect": [
                239,
                7,
                349,
                988
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--zombie.png",
              "sha256": "f10c5351e890a02bb07a620af800e3bba064c1ad725980e3c42407ae514d9f23",
              "rect": [
                930,
                7,
                354,
                988
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "family": "zombie",
          "sourceUID": "pass40__raiden_r00",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "description": "Visibly decomposed natural human face with clouded sunken eyes, desiccated cheek tears exposing teeth and dry bone contours, patchy silver hair; severely damaged and oxidized standard silver/gold body. Corrected both opposed views to equal visible decomposition. Katana remains sheathed at anatomical left hip."
        }
      }
    }
  },
  {
    "uid": "pass40__raiden_r00",
    "option": {
      "id": "metalgear",
      "label": "Sentinelle du corps standard",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "pass40__raiden_r00",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://gameadvanceplaythroughs.weebly.com/metal-gear-rising-revengeance-body.html",
            "imageURL": "https://gameadvanceplaythroughs.weebly.com/uploads/1/1/5/8/11580409/4061131.png?1362876815",
            "title": "MGR body selection: Standard Cyborg Body",
            "publisher": "GameAdvancePlaythroughs, game menu capture",
            "sha256": "4f9bc38e60ffd57ae7ca867a34d0e8befa1ed43145bd02a3ada8ea1b8e6fa9ec",
            "accessedAt": "2026-12-03",
            "scope": "Exact R-00 silver/gold standard cyborg body, intact natural face without eyepatch; secondary guide capture",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-r00-game.png"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "pass40__raiden_r00",
        "name": "RAIDEN · R-00",
        "game": "Metal Gear Rising: Revengeance — File R-00",
        "incarnation": "Original personal Metal Gear reinterpretation of R-00 silver and gold standard body codes; distinct from MGS4 robot",
        "coverage": "static-pose",
        "displayHeight": 222,
        "baseFrameHeight": 945,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-a/pass40__raiden_r00--metalgear.png": 945
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "sourceKind": "original-character",
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Original CQC costume, not an attested released outfit.",
            "One independently drawn static idle illustration per direction; animation is still to produce.",
            "Native source sheet retained without upscaling; no UHD4K or absolute 1:1 fidelity certification.",
            "R-00 body reference is a low-resolution standard-body game-menu capture from a secondary guide; fine face and seam details remain an adaptation.",
            "Entire robot geometry and its character-sized scale are original; the external source attests the character visual codes, not this machine or physical dimensions."
          ],
          "reviewer": "CQC lot3 original-a physical source and costume comparison 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approved for this original adaptation only, using saved exact-era external reference and direct physical review of both fullbody directions, materials, gear attachment, human body height and foot support.",
          "calibrationNote": "Turret body stature begins50px; dorsal metal radiator fins above it, from21px, are excluded from main bodyHeight. Support axes388/1148.5px correspond to full planted machine feet. Broad blue optical visor and gold shoulders distinguish this from MGS4 robot.",
          "sources": [
            {
              "url": "https://gameadvanceplaythroughs.weebly.com/metal-gear-rising-revengeance-body.html",
              "imageURL": "https://gameadvanceplaythroughs.weebly.com/uploads/1/1/5/8/11580409/4061131.png?1362876815",
              "title": "MGR body selection: Standard Cyborg Body",
              "publisher": "GameAdvancePlaythroughs, game menu capture",
              "sha256": "4f9bc38e60ffd57ae7ca867a34d0e8befa1ed43145bd02a3ada8ea1b8e6fa9ec",
              "accessedAt": "2026-12-03",
              "scope": "Exact R-00 silver/gold standard cyborg body, intact natural face without eyepatch; secondary guide capture",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-a/raiden-r00-game.png"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--metalgear.png",
                "sha256": "2d284cac5848e771e46528c1b038c04a7869fc2a70e20a805538717240d15903",
                "rect": [
                  158,
                  21,
                  451,
                  974
                ],
                "pivot": [
                  0.5099778270509978,
                  1
                ],
                "previewDatumX": 230.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 29,
                  "right": 451,
                  "bottom": 974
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
                "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--metalgear.png",
                "sha256": "2d284cac5848e771e46528c1b038c04a7869fc2a70e20a805538717240d15903",
                "rect": [
                  927,
                  21,
                  451,
                  974
                ],
                "pivot": [
                  0.4911308203991131,
                  1
                ],
                "previewDatumX": 221.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 29,
                  "right": 451,
                  "bottom": 974
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "pass40__raiden_r00",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--metalgear.png",
              "sha256": "2d284cac5848e771e46528c1b038c04a7869fc2a70e20a805538717240d15903",
              "rect": [
                158,
                21,
                451,
                974
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-a/pass40__raiden_r00--metalgear.png",
              "sha256": "2d284cac5848e771e46528c1b038c04a7869fc2a70e20a805538717240d15903",
              "rect": [
                927,
                21,
                451,
                974
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "family": "metalgear",
          "sourceUID": "pass40__raiden_r00",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "description": "Complete robot reinterpretation with broad blue optical visor turret, curved gold shoulder shells, platinum actuator armor, compact black chassis, symmetrical integrated forearm blade guards and matching industrial grippers. No face, skin, human hair or fingers."
        }
      }
    }
  },
  {
    "uid": "core__quiet",
    "option": {
      "id": "zombie",
      "label": "Décomposition — Silence",
      "family": "zombie",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__quiet",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_05.jpg",
            "sha256": "8ab4ad0bde73d45c06d479650730b42c691316c0bb8610ffbb696650148b5787",
            "scope": "Primary MGSV TPP official Quiet portrait, identity/hair/face.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/quiet-official.jpg"
          },
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites/core__quiet/a-right-v1.png",
            "sha256": "fa9a9b1ef18731cd1b94f58d2c708acb052856b2291cdf8b9c7aef555042e13b",
            "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__quiet",
        "name": "QUIET",
        "game": "Metal Gear Solid V: The Phantom Pain (2015), 1984 incarnation",
        "incarnation": "Adult MGSV Quiet, brown ponytail and facial identity, fully clothed original high-neck black tank, olive tactical layers and cargo trousers, decayed cheek/jaw and ragged necrotic forearms and legs; rifle stowed on back.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 969,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-b/core__quiet--zombie.png": 969
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true,
            "completeSilhouette": true,
            "groundContacts": true
          },
          "limits": [
            "New fully clothed decomposition costume, not an official released Quiet outfit. Biological damage is original and bilateral.",
            "Exact MGSV 1984 incarnation retained; no Peace Walker or MGS4 age/incarnation merged.",
            "One static separately generated pose per direction; no motion frames or boss joints.",
            "Generated maximum built-in image quality at actual native 1536×1024; no native UHD/4K or absolute 1:1 certification."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_05.jpg",
              "sha256": "8ab4ad0bde73d45c06d479650730b42c691316c0bb8610ffbb696650148b5787",
              "scope": "Primary MGSV TPP official Quiet portrait, identity/hair/face.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/quiet-official.jpg"
            },
            {
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites/core__quiet/a-right-v1.png",
              "sha256": "fa9a9b1ef18731cd1b94f58d2c708acb052856b2291cdf8b9c7aef555042e13b",
              "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-b/core__quiet--zombie.png",
                "sha256": "3c48160a64e6590b0969aed54d23928ebf5115ebc9b3494f0ac37d1526b43b2e",
                "rect": [
                  160,
                  8,
                  495,
                  1006
                ],
                "pivot": [
                  0.472727,
                  0.996024
                ],
                "previewDatumX": 234,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 33,
                  "right": 495,
                  "bottom": 1002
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
                "file": "assets/lot3-20261203/original-b/core__quiet--zombie.png",
                "sha256": "3c48160a64e6590b0969aed54d23928ebf5115ebc9b3494f0ac37d1526b43b2e",
                "rect": [
                  878,
                  8,
                  495,
                  1005
                ],
                "pivot": [
                  0.521212,
                  0.997015
                ],
                "previewDatumX": 258,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 33,
                  "right": 495,
                  "bottom": 1002
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__quiet",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-b/core__quiet--zombie.png",
              "sha256": "3c48160a64e6590b0969aed54d23928ebf5115ebc9b3494f0ac37d1526b43b2e",
              "rect": [
                160,
                8,
                495,
                1006
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-b/core__quiet--zombie.png",
              "sha256": "3c48160a64e6590b0969aed54d23928ebf5115ebc9b3494f0ac37d1526b43b2e",
              "rect": [
                878,
                8,
                495,
                1005
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__quiet",
          "family": "zombie",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "identityCodes": [
            "Adult MGSV Quiet face and brown tied-back hair",
            "Olive/black reconnaissance palette and sniper equipment"
          ]
        }
      }
    }
  },
  {
    "uid": "core__quiet",
    "option": {
      "id": "metalgear",
      "label": "Unité blindée — Silence",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__quiet",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_05.jpg",
            "sha256": "8ab4ad0bde73d45c06d479650730b42c691316c0bb8610ffbb696650148b5787",
            "scope": "Primary MGSV TPP official Quiet portrait, identity/hair/face.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/quiet-official.jpg"
          },
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites/core__quiet/a-right-v1.png",
            "sha256": "fa9a9b1ef18731cd1b94f58d2c708acb052856b2291cdf8b9c7aef555042e13b",
            "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__quiet",
        "name": "QUIET",
        "game": "Metal Gear Solid V: The Phantom Pain (2015), 1984 incarnation",
        "incarnation": "Entirely mechanical olive/graphite biped, dual green rectangular optics, segmented armoured cable arch evoking tied-back silhouette, TWO symmetrical claw arms, TWO feet, sniper cannon mounted centrally to sternum turret and aimed toward opponent.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 775,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-b/core__quiet--metalgear.png": 775
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true,
            "completeSilhouette": true,
            "groundContacts": true
          },
          "limits": [
            "Original robot with no human flesh/hair. High armoured cable arch is retained in crop but excluded from body stature. Central cannon attachment corrected with ImageGen; both claws are mechanically symmetric.",
            "Exact MGSV 1984 incarnation retained; no Peace Walker or MGS4 age/incarnation merged.",
            "One static separately generated pose per direction; no motion frames or boss joints.",
            "Generated maximum built-in image quality at actual native 1774×887; no native UHD/4K or absolute 1:1 certification."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_05.jpg",
              "sha256": "8ab4ad0bde73d45c06d479650730b42c691316c0bb8610ffbb696650148b5787",
              "scope": "Primary MGSV TPP official Quiet portrait, identity/hair/face.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/quiet-official.jpg"
            },
            {
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites/core__quiet/a-right-v1.png",
              "sha256": "fa9a9b1ef18731cd1b94f58d2c708acb052856b2291cdf8b9c7aef555042e13b",
              "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-b/core__quiet--metalgear.png",
                "sha256": "faf010d7342cce57ca332925d8a5d85fa60c374a854f43af71c80e2874be051a",
                "rect": [
                  80,
                  16,
                  746,
                  849
                ],
                "pivot": [
                  0.4437,
                  0.995289
                ],
                "previewDatumX": 331,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 70,
                  "right": 746,
                  "bottom": 845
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
                "file": "assets/lot3-20261203/original-b/core__quiet--metalgear.png",
                "sha256": "faf010d7342cce57ca332925d8a5d85fa60c374a854f43af71c80e2874be051a",
                "rect": [
                  948,
                  15,
                  746,
                  848
                ],
                "pivot": [
                  0.557641,
                  0.997642
                ],
                "previewDatumX": 416,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 71,
                  "right": 746,
                  "bottom": 846
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__quiet",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-b/core__quiet--metalgear.png",
              "sha256": "faf010d7342cce57ca332925d8a5d85fa60c374a854f43af71c80e2874be051a",
              "rect": [
                80,
                16,
                746,
                849
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-b/core__quiet--metalgear.png",
              "sha256": "faf010d7342cce57ca332925d8a5d85fa60c374a854f43af71c80e2874be051a",
              "rect": [
                948,
                15,
                746,
                848
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__quiet",
          "family": "metalgear",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "identityCodes": [
            "Olive/graphite sniper palette and twin green optics",
            "Sniper cannon mounted centrally on a visible sternum turret",
            "Armoured cable arch evokes tied-back silhouette, without human hair or flesh"
          ]
        }
      }
    }
  },
  {
    "uid": "roster50__kaz_mgsv",
    "option": {
      "id": "survive",
      "label": "Dité — Commandement",
      "family": "survive",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "roster50__kaz_mgsv",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
            "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
            "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
          },
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
            "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
            "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
          },
          {
            "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
            "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "roster50__kaz_mgsv",
        "name": "KAZUHIRA MILLER — MGSV",
        "game": "Metal Gear Solid V: The Phantom Pain (2015), 1984 incarnation",
        "incarnation": "1984 MGSV Kaz identity, blond hair, aviator sunglasses, black beret and red tie; patched tan expedition coat, olive utility kit, map case/filter/canteen. Anatomical RIGHT arm absent with tied empty sleeve; only LEFT hand holds crutch; LEFT lower leg replaced by a simple nonpowered support peg, normal RIGHT boot.",
        "coverage": "static-pose",
        "displayHeight": 204,
        "baseFrameHeight": 863,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-b/roster50__kaz_mgsv--survive.png": 863,
          "assets/lot3-20261203/original-b/roster50__kaz_mgsv--survive-left.png": 862
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true,
            "completeSilhouette": true,
            "groundContacts": true
          },
          "limits": [
            "Simple exposed mechanical support peg is a new CQC expedition aid, not an attested canonical costume or an advanced biological limb restoration. ImageGen correction aligns normal boot, peg and crutch ground contacts.",
            "Exact MGSV 1984 incarnation retained; no Peace Walker or MGS4 age/incarnation merged.",
            "One static separately generated pose per direction; no motion frames or boss joints.",
            "Generated maximum built-in image quality at actual native 1774×887; no native UHD/4K or absolute 1:1 certification.",
            "External primary reference is a Konami portrait, not full-body limb geometry. Internal base and secondary text inform anatomy; generated original costume cannot be certified absolute 1:1. Kaz UID is existing Versus roster, absent Core legacy roster."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
              "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
              "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
            },
            {
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
              "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
              "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
            },
            {
              "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
              "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--survive.png",
                "sha256": "801a3061d85e2131e4e78ad7fbb661b5069dea7a9235cd27ac66b7e19178b11c",
                "rect": [
                  57,
                  9,
                  655,
                  868
                ],
                "pivot": [
                  0.496183,
                  0.996544
                ],
                "previewDatumX": 325,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 2,
                  "right": 655,
                  "bottom": 865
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
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--survive-left.png",
                "sha256": "801a3061d85e2131e4e78ad7fbb661b5069dea7a9235cd27ac66b7e19178b11c",
                "rect": [
                  1062,
                  10,
                  655,
                  867
                ],
                "pivot": [
                  0.503817,
                  0.99654
                ],
                "previewDatumX": 330,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 2,
                  "right": 655,
                  "bottom": 864
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "roster50__kaz_mgsv",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--survive.png",
              "sha256": "801a3061d85e2131e4e78ad7fbb661b5069dea7a9235cd27ac66b7e19178b11c",
              "rect": [
                57,
                9,
                655,
                868
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--survive-left.png",
              "sha256": "801a3061d85e2131e4e78ad7fbb661b5069dea7a9235cd27ac66b7e19178b11c",
              "rect": [
                1062,
                10,
                655,
                867
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "roster50__kaz_mgsv",
          "family": "survive",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "identityCodes": [
            "1984 Kaz blond hair, beret, aviator sunglasses and red tie",
            "Missing anatomical right arm and left lower leg preserved",
            "Only left hand grips walking crutch; simple nonpowered support peg is original expedition aid"
          ]
        }
      }
    }
  },
  {
    "uid": "roster50__kaz_mgsv",
    "option": {
      "id": "zombie",
      "label": "Décomposition — Commandement",
      "family": "zombie",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "roster50__kaz_mgsv",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
            "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
            "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
          },
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
            "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
            "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
          },
          {
            "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
            "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "roster50__kaz_mgsv",
        "name": "KAZUHIRA MILLER — MGSV",
        "game": "Metal Gear Solid V: The Phantom Pain (2015), 1984 incarnation",
        "incarnation": "1984 Kaz as decomposed undead: gray cadaver face, exposed jaw/teeth, rotted neck and left hand, ragged stained coat, blond hair, beret, aviator sunglasses and red tie. Anatomical RIGHT arm absent and LEFT lower leg on simple nonpowered support peg; only LEFT hand grips crutch; normal RIGHT boot.",
        "coverage": "static-pose",
        "displayHeight": 204,
        "baseFrameHeight": 869,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-b/roster50__kaz_mgsv--zombie.png": 869
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true,
            "completeSilhouette": true,
            "groundContacts": true
          },
          "limits": [
            "Decomposition and visible support peg are original CQC costume design. Neither missing biological limb is restored; normal right boot, left peg and left-hand crutch remain separate supports.",
            "Exact MGSV 1984 incarnation retained; no Peace Walker or MGS4 age/incarnation merged.",
            "One static separately generated pose per direction; no motion frames or boss joints.",
            "Generated maximum built-in image quality at actual native 1774×887; no native UHD/4K or absolute 1:1 certification.",
            "External primary reference is a Konami portrait, not full-body limb geometry. Internal base and secondary text inform anatomy; generated original costume cannot be certified absolute 1:1. Kaz UID is existing Versus roster, absent Core legacy roster."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
              "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
              "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
            },
            {
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
              "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
              "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
            },
            {
              "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
              "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--zombie.png",
                "sha256": "82d39e5deb3a1c090e4d659ced6446bc680f0b99da32e20f0d7814eb68385c51",
                "rect": [
                  50,
                  7,
                  671,
                  875
                ],
                "pivot": [
                  0.508197,
                  0.995429
                ],
                "previewDatumX": 341,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 2,
                  "right": 671,
                  "bottom": 871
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
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--zombie.png",
                "sha256": "82d39e5deb3a1c090e4d659ced6446bc680f0b99da32e20f0d7814eb68385c51",
                "rect": [
                  1057,
                  7,
                  670,
                  874
                ],
                "pivot": [
                  0.495522,
                  0.996568
                ],
                "previewDatumX": 332,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 2,
                  "right": 670,
                  "bottom": 871
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "roster50__kaz_mgsv",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--zombie.png",
              "sha256": "82d39e5deb3a1c090e4d659ced6446bc680f0b99da32e20f0d7814eb68385c51",
              "rect": [
                50,
                7,
                671,
                875
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--zombie.png",
              "sha256": "82d39e5deb3a1c090e4d659ced6446bc680f0b99da32e20f0d7814eb68385c51",
              "rect": [
                1057,
                7,
                670,
                874
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "roster50__kaz_mgsv",
          "family": "zombie",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "identityCodes": [
            "1984 Kaz beret, aviators, blond hair and command coat",
            "Visible cadaver jaw and rotted neck/hand",
            "Right arm and left lower leg remain absent"
          ]
        }
      }
    }
  },
  {
    "uid": "roster50__kaz_mgsv",
    "option": {
      "id": "furry",
      "label": "Chacal — Commandement",
      "family": "furry",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "roster50__kaz_mgsv",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
            "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
            "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
          },
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
            "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
            "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
          },
          {
            "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
            "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "roster50__kaz_mgsv",
        "name": "KAZUHIRA MILLER — MGSV",
        "game": "Metal Gear Solid V: The Phantom Pain (2015), 1984 incarnation",
        "incarnation": "Original adult golden-jackal 1984 Kaz with sandy blond mane, black beret, aviator sunglasses, red tie and worn tan command coat. Anatomical RIGHT arm absent, only LEFT paw holding crutch; LEFT lower leg on simple nonpowered peg, normal RIGHT boot; tail hangs behind and is not a third support.",
        "coverage": "static-pose",
        "displayHeight": 204,
        "baseFrameHeight": 757,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-b/roster50__kaz_mgsv--furry.png": 757,
          "assets/lot3-20261203/original-b/roster50__kaz_mgsv--furry-left.png": 756
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true,
            "completeSilhouette": true,
            "groundContacts": true
          },
          "limits": [
            "Original anthropomorphic jackal, not a canonical Metal Gear species/costume. Ears are excluded from human stature; tail/crutch are excluded from horizontal body datum but retained completely in crop. Padding corrected with ImageGen to avoid clipped ear tips.",
            "Exact MGSV 1984 incarnation retained; no Peace Walker or MGS4 age/incarnation merged.",
            "One static separately generated pose per direction; no motion frames or boss joints.",
            "Generated maximum built-in image quality at actual native 1774×887; no native UHD/4K or absolute 1:1 certification.",
            "External primary reference is a Konami portrait, not full-body limb geometry. Internal base and secondary text inform anatomy; generated original costume cannot be certified absolute 1:1. Kaz UID is existing Versus roster, absent Core legacy roster."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
              "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
              "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
            },
            {
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
              "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
              "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
            },
            {
              "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
              "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--furry.png",
                "sha256": "5051a6c475eb5ce1eec8af161f279afbdc74f35950bea6446a36d2c4fb5a89e3",
                "rect": [
                  89,
                  41,
                  621,
                  805
                ],
                "pivot": [
                  0.529791,
                  0.996273
                ],
                "previewDatumX": 329,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 45,
                  "right": 621,
                  "bottom": 802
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
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--furry-left.png",
                "sha256": "5051a6c475eb5ce1eec8af161f279afbdc74f35950bea6446a36d2c4fb5a89e3",
                "rect": [
                  1066,
                  42,
                  622,
                  804
                ],
                "pivot": [
                  0.511254,
                  0.996269
                ],
                "previewDatumX": 318,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 45,
                  "right": 622,
                  "bottom": 801
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "roster50__kaz_mgsv",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--furry.png",
              "sha256": "5051a6c475eb5ce1eec8af161f279afbdc74f35950bea6446a36d2c4fb5a89e3",
              "rect": [
                89,
                41,
                621,
                805
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--furry-left.png",
              "sha256": "5051a6c475eb5ce1eec8af161f279afbdc74f35950bea6446a36d2c4fb5a89e3",
              "rect": [
                1066,
                42,
                622,
                804
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "roster50__kaz_mgsv",
          "family": "furry",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "identityCodes": [
            "Golden jackal silhouette personalised to 1984 Kaz command identity",
            "Beret, aviators and red tie preserved",
            "Only left hand/crutch and missing right arm/left lower leg preserved"
          ]
        }
      }
    }
  },
  {
    "uid": "roster50__kaz_mgsv",
    "option": {
      "id": "metalgear",
      "label": "Unité blindée — Commandement",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "roster50__kaz_mgsv",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
            "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
            "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
            "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
          },
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
            "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
            "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
          },
          {
            "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
            "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "roster50__kaz_mgsv",
        "name": "KAZUHIRA MILLER — MGSV",
        "game": "Metal Gear Solid V: The Phantom Pain (2015), 1984 incarnation",
        "incarnation": "Entirely mechanical Kaz command-unit biped with rectangular armoured sensor block, twin smoked flush optical windows, broad sloped turret roof plate, side gold radiator louvers and a rigid narrow dark sternum groove containing a small red status strip. Flared bolted tan armour plates and fixed command-equipment housings, no cloth/hair/flesh, skull, jaw, literal hat, sunglasses or tie. Anatomical RIGHT shoulder capped with no arm; only LEFT scanner/claw arm; full RIGHT leg and slim LEFT support pylon.",
        "coverage": "static-pose",
        "displayHeight": 204,
        "baseFrameHeight": 731,
        "sourceFrameHeights": {
          "assets/lot3-20261203/original-b/roster50__kaz_mgsv--metalgear.png": 731
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B producer visual comparison; independent raw-art review by original_art_review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true,
            "completeSilhouette": true,
            "groundContacts": true
          },
          "limits": [
            "Original robot reinterpretation using abstract mechanical identity codes, not a released canonical Metal Gear. Literal skull/hat/tie redesigned into rectangular sensor block, sloped turret roof and sternum groove; no human face/flesh/hair or clothing. Antennae excluded from body stature and retained fully in crop. Pylon shares ground with full mechanical foot. Pale background from intermediate generation corrected via ImageGen; final alpha verified.",
            "Exact MGSV 1984 incarnation retained; no Peace Walker or MGS4 age/incarnation merged.",
            "One static separately generated pose per direction; no motion frames or boss joints.",
            "Generated maximum built-in image quality at actual native 1774×887; no native UHD/4K or absolute 1:1 certification.",
            "External primary reference is a Konami portrait, not full-body limb geometry. Internal base and secondary text inform anatomy; generated original costume cannot be certified absolute 1:1. Kaz UID is existing Versus roster, absent Core legacy roster."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/mgs5/tpp/jp/story/_img/chara_02.jpg",
              "sha256": "34e6f93df049727842b93a3a96b6cec5da214c7fc37aebea8baa5cdd1b485610",
              "scope": "Primary MGSV TPP official Kaz portrait, 1984 identity/beret/aviators; no full limb geometry.",
              "savedReference": "docs/cqc-reprise/2026-12-03/lot3/references/costumes/original-b/kaz-official.jpg"
            },
            {
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/a3577e6d21e09fe01d7a7994a126a436c2bcd6be/public/cqc/assets/combat-sprites-pass18/roster50__kaz_mgsv/right-v1.png",
              "sha256": "b5511bf9ab4119fb2992b9ca0d8034d1018aa4c3a1e0543bb8804971690eb535",
              "scope": "Internal era-specific sprite identity/style input; does not certify canonical costume or full limb geometry."
            },
            {
              "url": "https://metalgear.fandom.com/wiki/Kazuhira_Miller",
              "scope": "Secondary textual era/amputation reference. Official fetched portrait establishes facial identity only; no external full-body source was successfully downloaded."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--metalgear.png",
                "sha256": "c30b38da2246b75a6235b5f32040748f44d1a29916a45090b68acbba616e495c",
                "rect": [
                  85,
                  11,
                  699,
                  862
                ],
                "pivot": [
                  0.386266,
                  0.99652
                ],
                "previewDatumX": 270,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 128,
                  "right": 699,
                  "bottom": 859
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
                "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--metalgear.png",
                "sha256": "c30b38da2246b75a6235b5f32040748f44d1a29916a45090b68acbba616e495c",
                "rect": [
                  991,
                  11,
                  699,
                  862
                ],
                "pivot": [
                  0.620887,
                  0.99652
                ],
                "previewDatumX": 434,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 128,
                  "right": 699,
                  "bottom": 859
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "roster50__kaz_mgsv",
          "regions": [
            {
              "face": 1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--metalgear.png",
              "sha256": "c30b38da2246b75a6235b5f32040748f44d1a29916a45090b68acbba616e495c",
              "rect": [
                85,
                11,
                699,
                862
              ]
            },
            {
              "face": -1,
              "file": "assets/lot3-20261203/original-b/roster50__kaz_mgsv--metalgear.png",
              "sha256": "c30b38da2246b75a6235b5f32040748f44d1a29916a45090b68acbba616e495c",
              "rect": [
                991,
                11,
                699,
                862
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "roster50__kaz_mgsv",
          "family": "metalgear",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "identityCodes": [
            "Twin smoked flush optics, broad sloped turret roof, gold radiator louvers",
            "Dark sternum armour groove, recessed red status strip and flared bolted tan armour",
            "Capped right shoulder and narrow left support pylon retain amputation motif"
          ]
        }
      }
    }
  }
];
  const api = root.CQC_PASS19_COSTUMES;
  const pending = new Map(additions.map(item => [item.uid + ':' + item.option.id, item]));
  const admitted = [];
  let previousAddRoster = null;
  let wrappedAddRoster = null;

  function install() {
    const available = [...pending.values()].filter(({uid}) =>
      root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[uid]
      || root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]);
    if (available.length) {
      for (const {uid, option} of available) {
        const original = root.CQC_COMBAT_SPRITES.getEntry(uid);
        if (original) option.sprite.displayHeight = original.displayHeight;
      }
      api.registerBatch(available);
      for (const {uid, option} of available) {
        const key = uid + ':' + option.id;
        pending.delete(key);
        admitted.push(key);
      }
    }
    if (!pending.size && wrappedAddRoster && api.addRoster === wrappedAddRoster) {
      api.addRoster = previousAddRoster;
    }
    return {accepted: admitted.length, pending: pending.size};
  }

  root.CQC_LOT3_STATIC_COSTUMES_20261203 = Object.freeze({
    version: 'lot3-static-costumes-20261203/1',
    coverage: 'static-pose',
    requested: additions.length,
    get accepted() { return admitted.length; },
    get keys() { return Object.freeze([...admitted]); },
    get pending() { return Object.freeze([...pending.keys()]); },
    install
  });
  install();
  if (pending.size) {
    previousAddRoster = api.addRoster;
    wrappedAddRoster = function addRosterWithLot3() {
      const result = previousAddRoster.apply(this, arguments);
      install();
      return result;
    };
    api.addRoster = wrappedAddRoster;
  }
})(globalThis);
