/* Reviewed static costume illustrations. Each orientation has one authored pose. */
(function (root) {
  'use strict';
  if (root.CQC_MISSING_STATIC_COSTUMES_20261203) return;
  const additions = [
  {
    "uid": "core__boss",
    "option": {
      "id": "mgs3-boss-poncho-rokovoj",
      "label": "Poncho — Rokovoj Bereg",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__boss",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://ec.nintendo.com/AU/en/titles/70010000066791",
            "scope": "Publisher storefront screenshot of classic MGS3 model wearing black cloak before Rokovoj Bereg duel."
          },
          {
            "url": "https://img-eshop.cdn.nintendo.net/i/f01c387755e0493593609422088fb679cabfd227b3d7a5ec28141aac8cf8b923.jpg",
            "scope": "Saved official classic-game capture, black poncho silhouette and collar.",
            "sha256": "f01c387755e0493593609422088fb679cabfd227b3d7a5ec28141aac8cf8b923"
          }
        ],
        "incarnation": "The Boss — Metal Gear Solid 3 original 2004 PS2 design, black poncho over closed ivory sneaking suit at Rokovoj Bereg; classic Master Collection screenshot used for continuity",
        "costumeName": "Black poncho at Rokovoj Bereg"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "MGS3 static costume visual comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__boss",
        "name": "THE BOSS",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "The Boss — Metal Gear Solid 3 original 2004 PS2 design, black poncho over closed ivory sneaking suit at Rokovoj Bereg; classic Master Collection screenshot used for continuity",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 853,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-a/boss-poncho-rokovoj.png": 853,
          "assets/missing-20261203/official-a/boss-poncho-rokovoj-left.png": 854
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "MGS3 static costume visual comparison 2026-12-03",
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
            "One static pose per direction. Cloth deformation, rear seams and reverse-side garment occlusion are inferred from the frontal classic-game capture.",
            "Closest-supported 2D adaptation of the classic design; absolute model/pixel 1:1 and native UHD are not certified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://ec.nintendo.com/AU/en/titles/70010000066791",
              "scope": "Publisher storefront screenshot of classic MGS3 model wearing black cloak before Rokovoj Bereg duel."
            },
            {
              "url": "https://img-eshop.cdn.nintendo.net/i/f01c387755e0493593609422088fb679cabfd227b3d7a5ec28141aac8cf8b923.jpg",
              "scope": "Saved official classic-game capture, black poncho silhouette and collar.",
              "sha256": "f01c387755e0493593609422088fb679cabfd227b3d7a5ec28141aac8cf8b923"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-a/boss-poncho-rokovoj.png",
                "sha256": "2f227f6cceb5e7461706d0449fda831a2f3b22c55d6cc87f9d4eebdf63522e71",
                "rect": [
                  238,
                  15,
                  495,
                  857
                ],
                "pivot": [
                  0.5,
                  0.9976662777129521
                ],
                "previewDatumX": 247.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 493,
                  "bottom": 855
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
                "file": "assets/missing-20261203/official-a/boss-poncho-rokovoj-left.png",
                "sha256": "2f227f6cceb5e7461706d0449fda831a2f3b22c55d6cc87f9d4eebdf63522e71",
                "rect": [
                  1041,
                  15,
                  502,
                  858
                ],
                "pivot": [
                  0.5,
                  0.9976689976689976
                ],
                "previewDatumX": 251.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 500,
                  "bottom": 856
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__boss",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/official-a/boss-poncho-rokovoj.png",
              "sha256": "2f227f6cceb5e7461706d0449fda831a2f3b22c55d6cc87f9d4eebdf63522e71",
              "rect": [
                238,
                15,
                495,
                857
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-a/boss-poncho-rokovoj-left.png",
              "sha256": "2f227f6cceb5e7461706d0449fda831a2f3b22c55d6cc87f9d4eebdf63522e71",
              "rect": [
                1041,
                15,
                502,
                858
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
      "id": "mgs3-crocodile-cap",
      "label": "Crocodile Cap",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://metalgear.konami.net/manual/mc1/mgs3/pc/en/page22.html",
            "scope": "Official manual equipment identity; Crocodile Cap is head equipment, not Delta Crocodile Suit."
          },
          {
            "url": "https://www.konami.com/mg/history/jp/ja/mgs3",
            "scope": "Official original MGS3 Naked Snake model, Tiger Stripe uniform and harness."
          },
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Saved Konami official original character render for face, harness, Tiger Stripe and side equipment.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
          },
          {
            "url": "https://videogamejunk.com/catalog/m/game/metal-gear-solid-3-snake-eater/snake-12-inch-camo",
            "scope": "Documented Konami/Medicom 2005 licensed MGS3 RAH figure with Crocodile Cap; secondary design support, not an actual game capture."
          },
          {
            "url": "https://metalgear.fandom.com/wiki/Crocodile_Cap",
            "scope": "Secondary corroboration of MGS3 Crocodile Cap identity and usage; article unavailable to save during this pass."
          },
          {
            "url": "https://metalgear.konami.net/manual/mc1/mgs3/pc/en/img/22_icon17.png",
            "scope": "Saved official classic-game inventory icon of Crocodile Cap, muzzle and open-jaw shape compared physically.",
            "sha256": "d76a08533dc57601638153c2b52df46d00f9e178b078cf3f381a1acccc67b6c7"
          }
        ],
        "incarnation": "Naked Snake — original Metal Gear Solid 3 PS2, 1964, before eye injury, two natural eyes, equipped Crocodile Cap over Tiger Stripe fatigues",
        "costumeName": "Crocodile Cap with Tiger Stripe fatigues"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "MGS3 static costume visual comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original Metal Gear Solid 3 PS2, 1964, before eye injury, two natural eyes, equipped Crocodile Cap over Tiger Stripe fatigues",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 881,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-a/snake-crocodile-cap.png": 881,
          "assets/missing-20261203/official-a/snake-crocodile-cap-left.png": 879
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "MGS3 static costume visual comparison 2026-12-03",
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
            "One static pose per direction. The cap uses the licensed 2005 Konami/Medicom figure as shape reference; exact in-game cap proportions and unseen reverse geometry remain uncertain.",
            "Two natural eyes and one-incarnation body retained. Drawing is a closest-supported 2D adaptation, with no absolute 1:1 or native UHD claim.",
            "Human stature datum under the cap is calibrated at source y=130 so the accessory extends above ordinary head height rather than shrinking Snake; hidden scalp position is an estimate."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://metalgear.konami.net/manual/mc1/mgs3/pc/en/page22.html",
              "scope": "Official manual equipment identity; Crocodile Cap is head equipment, not Delta Crocodile Suit."
            },
            {
              "url": "https://www.konami.com/mg/history/jp/ja/mgs3",
              "scope": "Official original MGS3 Naked Snake model, Tiger Stripe uniform and harness."
            },
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Saved Konami official original character render for face, harness, Tiger Stripe and side equipment.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
            },
            {
              "url": "https://videogamejunk.com/catalog/m/game/metal-gear-solid-3-snake-eater/snake-12-inch-camo",
              "scope": "Documented Konami/Medicom 2005 licensed MGS3 RAH figure with Crocodile Cap; secondary design support, not an actual game capture."
            },
            {
              "url": "https://metalgear.fandom.com/wiki/Crocodile_Cap",
              "scope": "Secondary corroboration of MGS3 Crocodile Cap identity and usage; article unavailable to save during this pass."
            },
            {
              "url": "https://metalgear.konami.net/manual/mc1/mgs3/pc/en/img/22_icon17.png",
              "scope": "Saved official classic-game inventory icon of Crocodile Cap, muzzle and open-jaw shape compared physically.",
              "sha256": "d76a08533dc57601638153c2b52df46d00f9e178b078cf3f381a1acccc67b6c7"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-a/snake-crocodile-cap.png",
                "sha256": "02975eed70a264b50d2056687bc1bde8f07dbee8918d2cc3b6253dacc64982a8",
                "rect": [
                  40,
                  7,
                  614,
                  1006
                ],
                "pivot": [
                  0.5,
                  0.9980119284294234
                ],
                "previewDatumX": 307.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 123,
                  "right": 612,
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
                "file": "assets/missing-20261203/official-a/snake-crocodile-cap-left.png",
                "sha256": "02975eed70a264b50d2056687bc1bde8f07dbee8918d2cc3b6253dacc64982a8",
                "rect": [
                  890,
                  7,
                  614,
                  1004
                ],
                "pivot": [
                  0.5,
                  0.99800796812749
                ],
                "previewDatumX": 307.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 123,
                  "right": 612,
                  "bottom": 1002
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
              "file": "assets/missing-20261203/official-a/snake-crocodile-cap.png",
              "sha256": "02975eed70a264b50d2056687bc1bde8f07dbee8918d2cc3b6253dacc64982a8",
              "rect": [
                40,
                7,
                614,
                1006
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-a/snake-crocodile-cap-left.png",
              "sha256": "02975eed70a264b50d2056687bc1bde8f07dbee8918d2cc3b6253dacc64982a8",
              "rect": [
                890,
                7,
                614,
                1004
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
      "id": "mgs3-camo-barracuda",
      "label": "Barracuda",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs3/uk/camouflage_main.html",
            "scope": "Original Konami PS2 download catalogue attests Barracuda, distribution beginning June 1 2005."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs3/uk/pic/camo_unifo_barracuda.gif",
            "scope": "Saved official Barracuda front/rear character plate and circular fabric pattern, compared physically.",
            "sha256": "c50e274f75f5ffad76b3d3a0dc9d53341e9a6025bbfc1e0e1334b9ab05029e86"
          },
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Original official character anatomy and load-bearing gear.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
          }
        ],
        "incarnation": "Naked Snake — original MGS3 PS2 1964 before eye injury, two natural eyes, Barracuda download camouflage",
        "costumeName": "Barracuda"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "MGS3 static costume visual comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 PS2 1964 before eye injury, two natural eyes, Barracuda download camouflage",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 852,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-a/snake-barracuda.png": 852,
          "assets/missing-20261203/official-a/snake-barracuda-left.png": 853
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "MGS3 static costume visual comparison 2026-12-03",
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
            "One static pose per direction. Barracuda dot print corrected against original Konami colour plate; tiny motif placement and reverse pouch occlusion are closest-supported adaptations, not absolute pixel/model 1:1.",
            "Native source definition retained; UHD and animated actions remain open."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs3/uk/camouflage_main.html",
              "scope": "Original Konami PS2 download catalogue attests Barracuda, distribution beginning June 1 2005."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs3/uk/pic/camo_unifo_barracuda.gif",
              "scope": "Saved official Barracuda front/rear character plate and circular fabric pattern, compared physically.",
              "sha256": "c50e274f75f5ffad76b3d3a0dc9d53341e9a6025bbfc1e0e1334b9ab05029e86"
            },
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Original official character anatomy and load-bearing gear.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-a/snake-barracuda.png",
                "sha256": "e32cabe162c2681d1fae293276ae240c06e237ccf844836b3ffb89de718673f9",
                "rect": [
                  161,
                  15,
                  552,
                  856
                ],
                "pivot": [
                  0.5,
                  0.9976635514018691
                ],
                "previewDatumX": 276.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 550,
                  "bottom": 854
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
                "file": "assets/missing-20261203/official-a/snake-barracuda-left.png",
                "sha256": "e32cabe162c2681d1fae293276ae240c06e237ccf844836b3ffb89de718673f9",
                "rect": [
                  1062,
                  15,
                  554,
                  857
                ],
                "pivot": [
                  0.5,
                  0.9976662777129521
                ],
                "previewDatumX": 277.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 552,
                  "bottom": 855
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
              "file": "assets/missing-20261203/official-a/snake-barracuda.png",
              "sha256": "e32cabe162c2681d1fae293276ae240c06e237ccf844836b3ffb89de718673f9",
              "rect": [
                161,
                15,
                552,
                856
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-a/snake-barracuda-left.png",
              "sha256": "e32cabe162c2681d1fae293276ae240c06e237ccf844836b3ffb89de718673f9",
              "rect": [
                1062,
                15,
                554,
                857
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
      "id": "mgs3-camo-soviet-woodland",
      "label": "Soviet Woodland",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs3/uk/camouflage_main.html",
            "scope": "Original Konami PS2 download catalogue attests Soviet Woodland, distribution beginning April 1 2005."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs3/uk/pic/camo_unifo_soviet_wood.gif",
            "scope": "Saved official Soviet Woodland front/rear character plate and brown woodland motif, compared physically.",
            "sha256": "f8296e7a949e1569ca3efc1a87d7688ed6ea61151b59739b668a6e557e16b619"
          },
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Original official character anatomy and load-bearing gear.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
          }
        ],
        "incarnation": "Naked Snake — original MGS3 PS2 1964 before eye injury, two natural eyes, Soviet Woodland download camouflage",
        "costumeName": "Soviet Woodland"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "MGS3 static costume visual comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 PS2 1964 before eye injury, two natural eyes, Soviet Woodland download camouflage",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 988,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-a/snake-soviet-woodland.png": 988
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "MGS3 static costume visual comparison 2026-12-03",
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
            "One static pose per direction. Brown woodland palette and pattern family were compared to Konami plate; precise motif placement and dynamic folds remain closest-supported 2D adaptation.",
            "Native source definition retained; no absolute 1:1 or UHD certification."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs3/uk/camouflage_main.html",
              "scope": "Original Konami PS2 download catalogue attests Soviet Woodland, distribution beginning April 1 2005."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs3/uk/pic/camo_unifo_soviet_wood.gif",
              "scope": "Saved official Soviet Woodland front/rear character plate and brown woodland motif, compared physically.",
              "sha256": "f8296e7a949e1569ca3efc1a87d7688ed6ea61151b59739b668a6e557e16b619"
            },
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Original official character anatomy and load-bearing gear.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-a/snake-soviet-woodland.png",
                "sha256": "9dff8d4cac442760a2d0863a32dd79d40dfb2797be1aa54b3c51d053875042b9",
                "rect": [
                  51,
                  17,
                  614,
                  992
                ],
                "pivot": [
                  0.5,
                  0.9979838709677419
                ],
                "previewDatumX": 307.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 612,
                  "bottom": 990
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
                "file": "assets/missing-20261203/official-a/snake-soviet-woodland.png",
                "sha256": "9dff8d4cac442760a2d0863a32dd79d40dfb2797be1aa54b3c51d053875042b9",
                "rect": [
                  871,
                  17,
                  614,
                  992
                ],
                "pivot": [
                  0.5,
                  0.9979838709677419
                ],
                "previewDatumX": 307.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 612,
                  "bottom": 990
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
              "file": "assets/missing-20261203/official-a/snake-soviet-woodland.png",
              "sha256": "9dff8d4cac442760a2d0863a32dd79d40dfb2797be1aa54b3c51d053875042b9",
              "rect": [
                51,
                17,
                614,
                992
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-a/snake-soviet-woodland.png",
              "sha256": "9dff8d4cac442760a2d0863a32dd79d40dfb2797be1aa54b3c51d053875042b9",
              "rect": [
                871,
                17,
                614,
                992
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
      "id": "mgs3-sneaking-suit-post-injury",
      "label": "Sneaking Suit — Groznyj Grad",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
            "scope": "Original PS2 guide attests Sneaking Suit in Raikov locker on second Groznyj Grad visit; fixes narrative injury state."
          },
          {
            "url": "https://www.hottoys.jp/item/view/100001900.php",
            "scope": "Licensed Konami/Hot Toys MGS3 Naked Snake Sneaking Suit collectible, original-game suit design support."
          },
          {
            "url": "https://www.hottoys.jp/catalog/swfdata/ht3279/image/naked_snake-04.png",
            "scope": "Saved licensed 2012 MGS3 full-body suit image: charcoal torso, grey armour, orange-red wrist/calf bands, belt pouches and RIGHT eyepatch.",
            "sha256": "043e43eb401277d25afe9a0ebabc9ce874c1b8845903ff888c0db1019dc0e133"
          },
          {
            "url": "https://www.youtube.com/watch?v=560TU1R3XRQ&t=304",
            "scope": "Classic MGS3 uniform showcase at 05:04 lists Sneaking Suit; linked supporting footage, exact frame not saved."
          }
        ],
        "incarnation": "Naked Snake — original MGS3 PS2 1964 after torture and return to Groznyj Grad, anatomical RIGHT eyepatch, healthy LEFT eye; Soviet prototype sneaking suit",
        "costumeName": "Soviet Sneaking Suit"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "MGS3 static costume visual comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 PS2 1964 after torture and return to Groznyj Grad, anatomical RIGHT eyepatch, healthy LEFT eye; Soviet prototype sneaking suit",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 1001,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-a/snake-sneaking-suit.png": 1001
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "MGS3 static costume visual comparison 2026-12-03",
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
            "One static pose per direction. The suit uses a licensed original-MGS3 collectible as shape/material support, not an extracted in-game model. Exact PS2 shader and unseen rear seam geometry remain unverified.",
            "Right-eye patch orientation separately drawn and checked; same 1964 identity. Closest-supported adaptation, no absolute 1:1 or native UHD claim."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://gamefaqs.gamespot.com/ps2/914828-metal-gear-solid-3-snake-eater/faqs/33541",
              "scope": "Original PS2 guide attests Sneaking Suit in Raikov locker on second Groznyj Grad visit; fixes narrative injury state."
            },
            {
              "url": "https://www.hottoys.jp/item/view/100001900.php",
              "scope": "Licensed Konami/Hot Toys MGS3 Naked Snake Sneaking Suit collectible, original-game suit design support."
            },
            {
              "url": "https://www.hottoys.jp/catalog/swfdata/ht3279/image/naked_snake-04.png",
              "scope": "Saved licensed 2012 MGS3 full-body suit image: charcoal torso, grey armour, orange-red wrist/calf bands, belt pouches and RIGHT eyepatch.",
              "sha256": "043e43eb401277d25afe9a0ebabc9ce874c1b8845903ff888c0db1019dc0e133"
            },
            {
              "url": "https://www.youtube.com/watch?v=560TU1R3XRQ&t=304",
              "scope": "Classic MGS3 uniform showcase at 05:04 lists Sneaking Suit; linked supporting footage, exact frame not saved."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-a/snake-sneaking-suit.png",
                "sha256": "6dfc10f82be189ddf809572c9b7b90295be04624883979e06d2eaf76b97a246e",
                "rect": [
                  105,
                  7,
                  536,
                  1005
                ],
                "pivot": [
                  0.5,
                  0.9980099502487563
                ],
                "previewDatumX": 268.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 534,
                  "bottom": 1003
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
                "file": "assets/missing-20261203/official-a/snake-sneaking-suit.png",
                "sha256": "6dfc10f82be189ddf809572c9b7b90295be04624883979e06d2eaf76b97a246e",
                "rect": [
                  888,
                  7,
                  546,
                  1005
                ],
                "pivot": [
                  0.5,
                  0.9980099502487563
                ],
                "previewDatumX": 273.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 544,
                  "bottom": 1003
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
              "file": "assets/missing-20261203/official-a/snake-sneaking-suit.png",
              "sha256": "6dfc10f82be189ddf809572c9b7b90295be04624883979e06d2eaf76b97a246e",
              "rect": [
                105,
                7,
                536,
                1005
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-a/snake-sneaking-suit.png",
              "sha256": "6dfc10f82be189ddf809572c9b7b90295be04624883979e06d2eaf76b97a246e",
              "rect": [
                888,
                7,
                546,
                1005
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
      "id": "mgs3-camo-olive-drab",
      "label": "Olive Drab",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__snake",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://gamefaqs.gamespot.com/ps2/928437-metal-gear-solid-3-subsistence/faqs/43456",
            "scope": "Original game radio transcript, Sigint describes Olive Drab as a single solid-colour infantry uniform with no camouflage pattern."
          },
          {
            "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
            "scope": "Saved Konami original MGS3 anatomy, cloth construction, harness and side equipment; Tiger Stripe texture is not used for OD.",
            "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
          },
          {
            "url": "https://www.youtube.com/watch?v=560TU1R3XRQ&t=38",
            "scope": "Classic MGS3 uniform showcase at 00:38 lists Olive Drab; linked supporting footage, exact frame not saved."
          }
        ],
        "incarnation": "Naked Snake — original MGS3 PS2 1964 before eye injury, two natural eyes, plain Olive Drab infantry fatigues",
        "costumeName": "Olive Drab"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "MGS3 static costume visual comparison 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__snake",
        "name": "NAKED SNAKE",
        "game": "Metal Gear Solid 3: Snake Eater — original PS2 design",
        "incarnation": "Naked Snake — original MGS3 PS2 1964 before eye injury, two natural eyes, plain Olive Drab infantry fatigues",
        "coverage": "static-pose",
        "displayHeight": 220,
        "baseFrameHeight": 987,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-a/snake-olive-drab.png": 987,
          "assets/missing-20261203/official-a/snake-olive-drab-left.png": 985
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "MGS3 static costume visual comparison 2026-12-03",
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
            "One static pose per direction. Plain olive cloth is corroborated by original radio dialogue, with garment topology compared to official MGS3 model. Exact OD in-game textile tone has no saved direct screenshot in this pass and remains closest-supported.",
            "No camouflage pattern or cross-era eye injury added. Absolute 1:1 and native UHD remain uncertified."
          ],
          "absolute1to1Certified": false,
          "sources": [
            {
              "url": "https://gamefaqs.gamespot.com/ps2/928437-metal-gear-solid-3-subsistence/faqs/43456",
              "scope": "Original game radio transcript, Sigint describes Olive Drab as a single solid-colour infantry uniform with no camouflage pattern."
            },
            {
              "url": "https://www.konami.com/mg/s/img/history/chara_mgs3/chara_01.png",
              "scope": "Saved Konami original MGS3 anatomy, cloth construction, harness and side equipment; Tiger Stripe texture is not used for OD.",
              "sha256": "8f2d1554cb97d19d84f7aefd3dc8d973d2da28b1bf63f61567835e20cde1fe61"
            },
            {
              "url": "https://www.youtube.com/watch?v=560TU1R3XRQ&t=38",
              "scope": "Classic MGS3 uniform showcase at 00:38 lists Olive Drab; linked supporting footage, exact frame not saved."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-a/snake-olive-drab.png",
                "sha256": "221a97400044c56b64682a898d08d44922806cdf4e880677812119bc6ceee607",
                "rect": [
                  72,
                  18,
                  597,
                  991
                ],
                "pivot": [
                  0.5,
                  0.9979818365287588
                ],
                "previewDatumX": 298.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 595,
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
                "file": "assets/missing-20261203/official-a/snake-olive-drab-left.png",
                "sha256": "221a97400044c56b64682a898d08d44922806cdf4e880677812119bc6ceee607",
                "rect": [
                  860,
                  20,
                  595,
                  989
                ],
                "pivot": [
                  0.5,
                  0.9979777553083923
                ],
                "previewDatumX": 297.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 593,
                  "bottom": 987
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
              "file": "assets/missing-20261203/official-a/snake-olive-drab.png",
              "sha256": "221a97400044c56b64682a898d08d44922806cdf4e880677812119bc6ceee607",
              "rect": [
                72,
                18,
                597,
                991
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-a/snake-olive-drab-left.png",
              "sha256": "221a97400044c56b64682a898d08d44922806cdf4e880677812119bc6ceee607",
              "rect": [
                860,
                20,
                595,
                989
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
      "id": "parasite-suit",
      "label": "Combinaison parasite",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
            "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
          },
          {
            "url": "https://cdn.gosu-noob.com/static/img/1/2015/09/mgsv-phantom-pain-parasite-suit.jpg",
            "sha256": "1b1c2ab922895095f13fa9f97735df72c89dea333b152aa1b737b9e54908a22c",
            "bytes": 270571,
            "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
            "dimensions": [
              1920,
              1080
            ]
          }
        ],
        "incarnation": "Venom Snake · Combinaison parasite · 1984",
        "costumeName": "Parasite Suit"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Combinaison parasite · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1011,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-b/parasite-suit.png": 1011
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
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
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited native game screenshot. Absolute pixel-perfect1:1 is not certified.",
            "Reference establishes front costume. Exact unseen rear panels and microseams remain unconfirmed.",
            "Native output1536x1024, no4K/UHD claim.",
            "Bionic LEFT forearm is silver matching chosen native customization screenshot. Uniform and arm color are separate official customization options.",
            "No weapon drawn in these stills. Gameplay remains the existing fighter implementation."
          ],
          "sources": [
            {
              "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
              "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
            },
            {
              "url": "https://cdn.gosu-noob.com/static/img/1/2015/09/mgsv-phantom-pain-parasite-suit.jpg",
              "sha256": "1b1c2ab922895095f13fa9f97735df72c89dea333b152aa1b737b9e54908a22c",
              "bytes": 270571,
              "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
              "dimensions": [
                1920,
                1080
              ]
            }
          ],
          "absolute1to1Certified": false,
          "verdict": "accepted_closest"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-b/parasite-suit.png",
                "sha256": "b670822094463794bc29aad61e8ecbda90db8387119af0c537bb81e5716adc76",
                "rect": [
                  232,
                  7,
                  420,
                  1011
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 210.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 420,
                  "bottom": 1011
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
                "file": "assets/missing-20261203/official-b/parasite-suit.png",
                "sha256": "b670822094463794bc29aad61e8ecbda90db8387119af0c537bb81e5716adc76",
                "rect": [
                  894,
                  7,
                  411,
                  1011
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 205.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 411,
                  "bottom": 1011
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
              "file": "assets/missing-20261203/official-b/parasite-suit.png",
              "sha256": "b670822094463794bc29aad61e8ecbda90db8387119af0c537bb81e5716adc76",
              "rect": [
                232,
                7,
                420,
                1011
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-b/parasite-suit.png",
              "sha256": "b670822094463794bc29aad61e8ecbda90db8387119af0c537bb81e5716adc76",
              "rect": [
                894,
                7,
                411,
                1011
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
      "id": "battle-dress",
      "label": "Battle Dress · bras doré",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
            "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
          },
          {
            "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-phantom-pain-battle-dress.jpg",
            "sha256": "9bcd9914abec05bd442fc3309f7144565879a3645595b61f58cc774f96fc84f4",
            "bytes": 287801,
            "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
            "dimensions": [
              1920,
              1080
            ]
          }
        ],
        "incarnation": "Venom Snake · Battle Dress · bras doré · 1984",
        "costumeName": "Battle Dress"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Battle Dress · bras doré · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1007,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-b/battle-dress.png": 1007,
          "assets/missing-20261203/official-b/battle-dress-left.png": 1005
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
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
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited native game screenshot. Absolute pixel-perfect1:1 is not certified.",
            "Reference establishes front costume. Exact unseen rear panels and microseams remain unconfirmed.",
            "Native output1536x1024, no4K/UHD claim.",
            "Bionic LEFT forearm is gold matching chosen native customization screenshot. Uniform and arm color are separate official customization options.",
            "No weapon drawn in these stills. Gameplay remains the existing fighter implementation."
          ],
          "sources": [
            {
              "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
              "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
            },
            {
              "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-phantom-pain-battle-dress.jpg",
              "sha256": "9bcd9914abec05bd442fc3309f7144565879a3645595b61f58cc774f96fc84f4",
              "bytes": 287801,
              "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
              "dimensions": [
                1920,
                1080
              ]
            }
          ],
          "absolute1to1Certified": false,
          "verdict": "accepted_closest"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-b/battle-dress.png",
                "sha256": "800893f86245d277653819ae9188841236c2a6e575db59bec5f0870419bed144",
                "rect": [
                  213,
                  9,
                  440,
                  1007
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 220.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 440,
                  "bottom": 1007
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
                "file": "assets/missing-20261203/official-b/battle-dress-left.png",
                "sha256": "800893f86245d277653819ae9188841236c2a6e575db59bec5f0870419bed144",
                "rect": [
                  878,
                  10,
                  431,
                  1005
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 215.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 431,
                  "bottom": 1005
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
              "file": "assets/missing-20261203/official-b/battle-dress.png",
              "sha256": "800893f86245d277653819ae9188841236c2a6e575db59bec5f0870419bed144",
              "rect": [
                213,
                9,
                440,
                1007
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-b/battle-dress-left.png",
              "sha256": "800893f86245d277653819ae9188841236c2a6e575db59bec5f0870419bed144",
              "rect": [
                878,
                10,
                431,
                1005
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
      "id": "sneaking-suit",
      "label": "Sneaking Suit · bras doré",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
            "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
          },
          {
            "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-snake-uniform-sneaking-suit.jpg",
            "sha256": "25bc043cbd00902638084c823fe850f96b11228431d69d7156ef831d71ffd9ff",
            "bytes": 265233,
            "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
            "dimensions": [
              1920,
              1080
            ]
          }
        ],
        "incarnation": "Venom Snake · Sneaking Suit · bras doré · 1984",
        "costumeName": "Sneaking Suit"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Sneaking Suit · bras doré · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1003,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-b/sneaking-suit.png": 1003,
          "assets/missing-20261203/official-b/sneaking-suit-left.png": 994
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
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
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited native game screenshot. Absolute pixel-perfect1:1 is not certified.",
            "Reference establishes front costume. Exact unseen rear panels and microseams remain unconfirmed.",
            "Native output1536x1024, no4K/UHD claim.",
            "Bionic LEFT forearm is gold matching chosen native customization screenshot. Uniform and arm color are separate official customization options.",
            "No weapon drawn in these stills. Gameplay remains the existing fighter implementation."
          ],
          "sources": [
            {
              "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
              "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
            },
            {
              "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-snake-uniform-sneaking-suit.jpg",
              "sha256": "25bc043cbd00902638084c823fe850f96b11228431d69d7156ef831d71ffd9ff",
              "bytes": 265233,
              "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
              "dimensions": [
                1920,
                1080
              ]
            }
          ],
          "absolute1to1Certified": false,
          "verdict": "accepted_closest"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-b/sneaking-suit.png",
                "sha256": "941f225c537107ff160fb5a9660af5688b30a8a8b03ab2a7ead682fb5e8f9565",
                "rect": [
                  215,
                  9,
                  444,
                  1003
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
                  "bottom": 1003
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
                "file": "assets/missing-20261203/official-b/sneaking-suit-left.png",
                "sha256": "941f225c537107ff160fb5a9660af5688b30a8a8b03ab2a7ead682fb5e8f9565",
                "rect": [
                  875,
                  11,
                  459,
                  994
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 229.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 459,
                  "bottom": 994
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
              "file": "assets/missing-20261203/official-b/sneaking-suit.png",
              "sha256": "941f225c537107ff160fb5a9660af5688b30a8a8b03ab2a7ead682fb5e8f9565",
              "rect": [
                215,
                9,
                444,
                1003
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-b/sneaking-suit-left.png",
              "sha256": "941f225c537107ff160fb5a9660af5688b30a8a8b03ab2a7ead682fb5e8f9565",
              "rect": [
                875,
                11,
                459,
                994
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
      "id": "olive-drab-scarf",
      "label": "Olive Drab · écharpe et bandana",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://tanukimamire.blog.jp/archives/1062519360.html",
            "scope": "ActualMGSV2016 gameplay capture, OLIVE DRAB SCARF ver & BANDANA. No TigerStripe claim."
          },
          {
            "url": "https://livedoor.blogimg.jp/tanukioyabun/imgs/f/1/f193cb75.jpg",
            "sha256": "81a3e5a984b50f177737dd2f5bec5aedaa13dfb5f7ab557a6a55cd6201726d6c",
            "bytes": 106635,
            "scope": "Native MGSV gameplay screenshot physically inspected, 1024x576. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
            "dimensions": [
              1024,
              576
            ]
          }
        ],
        "incarnation": "Venom Snake · Olive Drab · écharpe et bandana · 1984",
        "costumeName": "Olive Drab · Scarf · Bandana"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Olive Drab · écharpe et bandana · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 992,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-b/olive-drab-scarf.png": 992,
          "assets/missing-20261203/official-b/olive-drab-scarf-left.png": 984
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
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
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited native game screenshot. Absolute pixel-perfect1:1 is not certified.",
            "Reference establishes front costume. Exact unseen rear panels and microseams remain unconfirmed.",
            "Native output1536x1024, no4K/UHD claim.",
            "Bionic LEFT forearm is red matching chosen native customization screenshot. Uniform and arm color are separate official customization options.",
            "No weapon drawn in these stills. Gameplay remains the existing fighter implementation."
          ],
          "sources": [
            {
              "url": "https://tanukimamire.blog.jp/archives/1062519360.html",
              "scope": "ActualMGSV2016 gameplay capture, OLIVE DRAB SCARF ver & BANDANA. No TigerStripe claim."
            },
            {
              "url": "https://livedoor.blogimg.jp/tanukioyabun/imgs/f/1/f193cb75.jpg",
              "sha256": "81a3e5a984b50f177737dd2f5bec5aedaa13dfb5f7ab557a6a55cd6201726d6c",
              "bytes": 106635,
              "scope": "Native MGSV gameplay screenshot physically inspected, 1024x576. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
              "dimensions": [
                1024,
                576
              ]
            }
          ],
          "absolute1to1Certified": false,
          "verdict": "accepted_closest"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-b/olive-drab-scarf.png",
                "sha256": "3b578a9ca114208ad7a082ef84928185f175a988f7c287e75e7714405736d2e0",
                "rect": [
                  199,
                  22,
                  451,
                  992
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 225.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 451,
                  "bottom": 992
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
                "file": "assets/missing-20261203/official-b/olive-drab-scarf-left.png",
                "sha256": "3b578a9ca114208ad7a082ef84928185f175a988f7c287e75e7714405736d2e0",
                "rect": [
                  882,
                  23,
                  455,
                  984
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 227.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 455,
                  "bottom": 984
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
              "file": "assets/missing-20261203/official-b/olive-drab-scarf.png",
              "sha256": "3b578a9ca114208ad7a082ef84928185f175a988f7c287e75e7714405736d2e0",
              "rect": [
                199,
                22,
                451,
                992
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-b/olive-drab-scarf-left.png",
              "sha256": "3b578a9ca114208ad7a082ef84928185f175a988f7c287e75e7714405736d2e0",
              "rect": [
                882,
                23,
                455,
                984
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
      "id": "golden-tiger",
      "label": "Golden Tiger · bras doré",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
            "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
          },
          {
            "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-golden-tiger-outfit.jpg",
            "sha256": "af9fefc413360e99a19d358c8467814d1f62df008cd42da4f5052c9088713cb5",
            "bytes": 275861,
            "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
            "dimensions": [
              1920,
              1080
            ]
          }
        ],
        "incarnation": "Venom Snake · Golden Tiger · bras doré · 1984",
        "costumeName": "Golden Tiger"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Golden Tiger · bras doré · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 991,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-b/golden-tiger.png": 991,
          "assets/missing-20261203/official-b/golden-tiger-left.png": 990
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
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
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited native game screenshot. Absolute pixel-perfect1:1 is not certified.",
            "Reference establishes front costume. Exact unseen rear panels and microseams remain unconfirmed.",
            "Native output1536x1024, no4K/UHD claim.",
            "Bionic LEFT forearm is gold matching chosen native customization screenshot. Uniform and arm color are separate official customization options.",
            "No weapon drawn in these stills. Gameplay remains the existing fighter implementation."
          ],
          "sources": [
            {
              "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
              "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
            },
            {
              "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-golden-tiger-outfit.jpg",
              "sha256": "af9fefc413360e99a19d358c8467814d1f62df008cd42da4f5052c9088713cb5",
              "bytes": 275861,
              "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
              "dimensions": [
                1920,
                1080
              ]
            }
          ],
          "absolute1to1Certified": false,
          "verdict": "accepted_closest"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-b/golden-tiger.png",
                "sha256": "13bd5419ee08a921908f64fc93492bfa35e39077a6c42507fb1afa448bb07c10",
                "rect": [
                  242,
                  14,
                  401,
                  991
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 200.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 401,
                  "bottom": 991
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
                "file": "assets/missing-20261203/official-b/golden-tiger-left.png",
                "sha256": "13bd5419ee08a921908f64fc93492bfa35e39077a6c42507fb1afa448bb07c10",
                "rect": [
                  887,
                  14,
                  404,
                  990
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 202.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 404,
                  "bottom": 990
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
              "file": "assets/missing-20261203/official-b/golden-tiger.png",
              "sha256": "13bd5419ee08a921908f64fc93492bfa35e39077a6c42507fb1afa448bb07c10",
              "rect": [
                242,
                14,
                401,
                991
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-b/golden-tiger-left.png",
              "sha256": "13bd5419ee08a921908f64fc93492bfa35e39077a6c42507fb1afa448bb07c10",
              "rect": [
                887,
                14,
                404,
                990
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
      "id": "splitter",
      "label": "Splitter · bras doré",
      "family": "canonical",
      "provenance": {
        "kind": "canonical-game-costume",
        "sourceUID": "core__venom",
        "originalDesign": false,
        "canonicalAppearanceAttested": true,
        "sources": [
          {
            "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
            "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
          },
          {
            "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-snake-uniform-splitter.jpg",
            "sha256": "e04892682c7524dde041bc173789452c879bce61743dc7f8cd4e51a3a5d4230e",
            "bytes": 260946,
            "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
            "dimensions": [
              1920,
              1080
            ]
          }
        ],
        "incarnation": "Venom Snake · Splitter · bras doré · 1984",
        "costumeName": "Splitter"
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__venom",
        "name": "Venom Snake",
        "game": "Metal Gear Solid V: The Phantom Pain",
        "incarnation": "Venom Snake · Splitter · bras doré · 1984",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1005,
        "sourceFrameHeights": {
          "assets/missing-20261203/official-b/splitter.png": 1005,
          "assets/missing-20261203/official-b/splitter-left.png": 1004
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "official-b external screenshot and anatomical opposite-view inspection 2026-12-03",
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
          "limits": [
            "One static pose per direction. No new animation frames.",
            "Generated2D adaptation compared with the cited native game screenshot. Absolute pixel-perfect1:1 is not certified.",
            "Reference establishes front costume. Exact unseen rear panels and microseams remain unconfirmed.",
            "Native output1536x1024, no4K/UHD claim.",
            "Bionic LEFT forearm is gold matching chosen native customization screenshot. Uniform and arm color are separate official customization options.",
            "No weapon drawn in these stills. Gameplay remains the existing fighter implementation."
          ],
          "sources": [
            {
              "url": "https://www.gosunoob.com/metal-gear-solid-5/snake-uniforms-in-mgsv/",
              "scope": "Identifies official MGSV uniform and same-era gameplay appearance, guide published2015."
            },
            {
              "url": "https://cdn.gosu-noob.com/static/img/1/2015/08/mgs5-snake-uniform-splitter.jpg",
              "sha256": "e04892682c7524dde041bc173789452c879bce61743dc7f8cd4e51a3a5d4230e",
              "bytes": 260946,
              "scope": "Native MGSV gameplay screenshot physically inspected, 1920x1080. Costume, palette, silhouette and bionic arm coloration derive from this screenshot. Platform version unspecified.",
              "dimensions": [
                1920,
                1080
              ]
            }
          ],
          "absolute1to1Certified": false,
          "verdict": "accepted_closest"
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/official-b/splitter.png",
                "sha256": "8783177ff4304a9ac34aeb69e80ac16e014d9abc9572066115988f7005f5b89a",
                "rect": [
                  262,
                  10,
                  405,
                  1005
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 202.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 405,
                  "bottom": 1005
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
                "file": "assets/missing-20261203/official-b/splitter-left.png",
                "sha256": "8783177ff4304a9ac34aeb69e80ac16e014d9abc9572066115988f7005f5b89a",
                "rect": [
                  875,
                  11,
                  404,
                  1004
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 202.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 404,
                  "bottom": 1004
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
              "file": "assets/missing-20261203/official-b/splitter.png",
              "sha256": "8783177ff4304a9ac34aeb69e80ac16e014d9abc9572066115988f7005f5b89a",
              "rect": [
                262,
                10,
                405,
                1005
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/official-b/splitter-left.png",
              "sha256": "8783177ff4304a9ac34aeb69e80ac16e014d9abc9572066115988f7005f5b89a",
              "rect": [
                875,
                11,
                404,
                1004
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "core__meryl_mgs4",
    "option": {
      "id": "survive",
      "label": "Commandement en zone contaminée",
      "family": "survive",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__meryl_mgs4",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://metalgear.fandom.com/wiki/Meryl_Silverburgh",
            "imageURL": "https://static.wikia.nocookie.net/metalgear/images/7/7a/MGS4MerylPP.png/revision/latest?cb=20131222064410",
            "sha256": "33f72bc85eb5d47b10fbc7088e5eda9bfb80654988a8ae4b23a33a361d0ef420",
            "scope": "MGS4 game close-up, age, face, short auburn hair and black headband"
          },
          {
            "url": "https://www.pngfind.com/mpng/oJxxTh_400-x-774-9-metal-gear-meryl-hd/",
            "imageURL": "https://www.pngfind.com/pngs/m/101-1016315_400-x-774-9-metal-gear-meryl-hd.png",
            "sha256": "79af00730b82390d2f87499cf4821828c7b2f58e8035e45e754ef2bcaed5fac7",
            "scope": "Secondary repost of MGS4 full-body render, checked against game face and current MGS4 body"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original-a physical source and costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__meryl_mgs4",
        "name": "MERYL SILVERBURGH",
        "game": "Metal Gear Solid 4: Guns of the Patriots",
        "incarnation": "Adult Meryl Rat Patrol MGS4, original contaminated-zone expedition costume, not MGS1",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1002,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-a/core__meryl_mgs4--survive.png": 1002,
          "assets/missing-20261203/original-a/core__meryl_mgs4--survive-left.png": 999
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
            "One static idle illustration per direction; action animation remains to draw.",
            "Native source sheet retained without upscaling; no UHD4K or absolute1:1 certification."
          ],
          "reviewer": "CQC original-a physical source and costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approval for use of this original costume as one static view per direction, with the stated limits. Identity comparison used saved exact-era face/full-body references; not a claim of official costume existence.",
          "sources": [
            {
              "url": "https://metalgear.fandom.com/wiki/Meryl_Silverburgh",
              "imageURL": "https://static.wikia.nocookie.net/metalgear/images/7/7a/MGS4MerylPP.png/revision/latest?cb=20131222064410",
              "sha256": "33f72bc85eb5d47b10fbc7088e5eda9bfb80654988a8ae4b23a33a361d0ef420",
              "scope": "MGS4 game close-up, age, face, short auburn hair and black headband"
            },
            {
              "url": "https://www.pngfind.com/mpng/oJxxTh_400-x-774-9-metal-gear-meryl-hd/",
              "imageURL": "https://www.pngfind.com/pngs/m/101-1016315_400-x-774-9-metal-gear-meryl-hd.png",
              "sha256": "79af00730b82390d2f87499cf4821828c7b2f58e8035e45e754ef2bcaed5fac7",
              "scope": "Secondary repost of MGS4 full-body render, checked against game face and current MGS4 body"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-a/core__meryl_mgs4--survive.png",
                "sha256": "a439a75cb908f24f7a7bcf7a039848d3e816400f1d96d0c594d4f2ac30d14353",
                "rect": [
                  200,
                  8,
                  506,
                  1002
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 253.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 506,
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
                "file": "assets/missing-20261203/original-a/core__meryl_mgs4--survive-left.png",
                "sha256": "a439a75cb908f24f7a7bcf7a039848d3e816400f1d96d0c594d4f2ac30d14353",
                "rect": [
                  828,
                  8,
                  513,
                  999
                ],
                "pivot": [
                  0.49902534113060426,
                  1
                ],
                "previewDatumX": 256.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 513,
                  "bottom": 999
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__meryl_mgs4",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-a/core__meryl_mgs4--survive.png",
              "sha256": "a439a75cb908f24f7a7bcf7a039848d3e816400f1d96d0c594d4f2ac30d14353",
              "rect": [
                200,
                8,
                506,
                1002
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-a/core__meryl_mgs4--survive-left.png",
              "sha256": "a439a75cb908f24f7a7bcf7a039848d3e816400f1d96d0c594d4f2ac30d14353",
              "rect": [
                828,
                8,
                513,
                999
              ]
            }
          ]
        },
        "costumeConcept": {
          "brief": "OC-012 from docs/audit-cqc-2026-10-23/02_costumes_originaux_proposes.csv. Preserve MGS4 age, muscles, hair, tactical rig, holster and magazines; add practical respiratory layer and left-side filter/hose.",
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__meryl_mgs4",
          "family": "survive",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__fortune",
    "option": {
      "id": "survive",
      "label": "Conductrice en expédition",
      "family": "survive",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__fortune",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://x.com/Metalgear/status/1713359033627705397",
            "imageURL": "https://pbs.twimg.com/media/F8bPkHUbsAAtVEr.jpg",
            "sha256": "92c9d1f1879f6c2949050e4d50c5aaa2d2a9b974bc912e5422fe9889cb64e6f7",
            "scope": "Konami official Fortune MGS2 character introduction artwork; hair, navy suit and identity"
          },
          {
            "url": "https://www.playernature.com/2021/05/black-villains-in-video-games.html",
            "imageURL": "https://1.bp.blogspot.com/-R9luTiTTStY/YImf03fbzoI/AAAAAAAAARQ/m-b2he_RztQUHD7BdjziXoNKy0_mS8bYgCPcBGAYYCw/s700/metal-gear-solid-2-fortune.jpg",
            "sha256": "6ea6ae78cbd0cb4073fd81de735317fe96367a8777a9750b21631c8b491817c9",
            "scope": "Secondary repost of MGS2 game close-up checked for dark skin, pale eyes, braided blond hair and face"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original-a physical source and costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__fortune",
        "name": "FORTUNE",
        "game": "Metal Gear Solid 2: Sons of Liberty",
        "incarnation": "Fortune MGS2 adult, original contaminated-zone expedition costume",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1018,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-a/core__fortune--survive.png": 1018,
          "assets/missing-20261203/original-a/core__fortune--survive-left.png": 1015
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
            "One static idle illustration per direction; action animation remains to draw.",
            "Native source sheet retained without upscaling; no UHD4K or absolute1:1 certification."
          ],
          "reviewer": "CQC original-a physical source and costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approval for use of this original costume as one static view per direction, with the stated limits. Identity comparison used saved exact-era face/full-body references; not a claim of official costume existence.",
          "sources": [
            {
              "url": "https://x.com/Metalgear/status/1713359033627705397",
              "imageURL": "https://pbs.twimg.com/media/F8bPkHUbsAAtVEr.jpg",
              "sha256": "92c9d1f1879f6c2949050e4d50c5aaa2d2a9b974bc912e5422fe9889cb64e6f7",
              "scope": "Konami official Fortune MGS2 character introduction artwork; hair, navy suit and identity"
            },
            {
              "url": "https://www.playernature.com/2021/05/black-villains-in-video-games.html",
              "imageURL": "https://1.bp.blogspot.com/-R9luTiTTStY/YImf03fbzoI/AAAAAAAAARQ/m-b2he_RztQUHD7BdjziXoNKy0_mS8bYgCPcBGAYYCw/s700/metal-gear-solid-2-fortune.jpg",
              "sha256": "6ea6ae78cbd0cb4073fd81de735317fe96367a8777a9750b21631c8b491817c9",
              "scope": "Secondary repost of MGS2 game close-up checked for dark skin, pale eyes, braided blond hair and face"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-a/core__fortune--survive.png",
                "sha256": "5d14ec1cba341115732371c38037636cc1fb769905b5ff7de129b5269d68ba26",
                "rect": [
                  109,
                  5,
                  593,
                  1018
                ],
                "pivot": [
                  0.40050590219224286,
                  1
                ],
                "previewDatumX": 237.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 593,
                  "bottom": 1018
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
                "file": "assets/missing-20261203/original-a/core__fortune--survive-left.png",
                "sha256": "5d14ec1cba341115732371c38037636cc1fb769905b5ff7de129b5269d68ba26",
                "rect": [
                  832,
                  6,
                  595,
                  1015
                ],
                "pivot": [
                  0.5890756302521009,
                  1
                ],
                "previewDatumX": 350.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 595,
                  "bottom": 1015
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__fortune",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-a/core__fortune--survive.png",
              "sha256": "5d14ec1cba341115732371c38037636cc1fb769905b5ff7de129b5269d68ba26",
              "rect": [
                109,
                5,
                593,
                1018
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-a/core__fortune--survive-left.png",
              "sha256": "5d14ec1cba341115732371c38037636cc1fb769905b5ff7de129b5269d68ba26",
              "rect": [
                832,
                6,
                595,
                1015
              ]
            }
          ]
        },
        "costumeConcept": {
          "brief": "Original family survive requested in cqc-pass19-costume-request-data.js. Human Fortune with navy base suit, weathered utility coat and insulation for railgun; left rear-hip meter and backpack, right-side spare coils.",
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__fortune",
          "family": "survive",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__fortune",
    "option": {
      "id": "metalgear",
      "label": "Unité blindée — Conductrice",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__fortune",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://x.com/Metalgear/status/1713359033627705397",
            "imageURL": "https://pbs.twimg.com/media/F8bPkHUbsAAtVEr.jpg",
            "sha256": "92c9d1f1879f6c2949050e4d50c5aaa2d2a9b974bc912e5422fe9889cb64e6f7",
            "scope": "Konami official Fortune MGS2 character introduction artwork; hair, navy suit and identity"
          },
          {
            "url": "https://www.playernature.com/2021/05/black-villains-in-video-games.html",
            "imageURL": "https://1.bp.blogspot.com/-R9luTiTTStY/YImf03fbzoI/AAAAAAAAARQ/m-b2he_RztQUHD7BdjziXoNKy0_mS8bYgCPcBGAYYCw/s700/metal-gear-solid-2-fortune.jpg",
            "sha256": "6ea6ae78cbd0cb4073fd81de735317fe96367a8777a9750b21631c8b491817c9",
            "scope": "Secondary repost of MGS2 game close-up checked for dark skin, pale eyes, braided blond hair and face"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original-a physical source and costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__fortune",
        "name": "FORTUNE",
        "game": "Metal Gear Solid 2: Sons of Liberty",
        "incarnation": "Fortune colour/silhouette codes translated into original compact biped artillery robot",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 862,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-a/core__fortune--metalgear.png": 862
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
            "One static idle illustration per direction; action animation remains to draw.",
            "Native source sheet retained without upscaling; no UHD4K or absolute1:1 certification."
          ],
          "reviewer": "CQC original-a physical source and costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approval for use of this original costume as one static view per direction, with the stated limits. Identity comparison used saved exact-era face/full-body references; not a claim of official costume existence.",
          "sources": [
            {
              "url": "https://x.com/Metalgear/status/1713359033627705397",
              "imageURL": "https://pbs.twimg.com/media/F8bPkHUbsAAtVEr.jpg",
              "sha256": "92c9d1f1879f6c2949050e4d50c5aaa2d2a9b974bc912e5422fe9889cb64e6f7",
              "scope": "Konami official Fortune MGS2 character introduction artwork; hair, navy suit and identity"
            },
            {
              "url": "https://www.playernature.com/2021/05/black-villains-in-video-games.html",
              "imageURL": "https://1.bp.blogspot.com/-R9luTiTTStY/YImf03fbzoI/AAAAAAAAARQ/m-b2he_RztQUHD7BdjziXoNKy0_mS8bYgCPcBGAYYCw/s700/metal-gear-solid-2-fortune.jpg",
              "sha256": "6ea6ae78cbd0cb4073fd81de735317fe96367a8777a9750b21631c8b491817c9",
              "scope": "Secondary repost of MGS2 game close-up checked for dark skin, pale eyes, braided blond hair and face"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-a/core__fortune--metalgear.png",
                "sha256": "3fbfa3991348aa9ab767d62a8c907337d859335a8e4fc7a9abfad269794386d6",
                "rect": [
                  117,
                  9,
                  634,
                  862
                ],
                "pivot": [
                  0.499211356466877,
                  1
                ],
                "previewDatumX": 316.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 634,
                  "bottom": 862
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
                "file": "assets/missing-20261203/original-a/core__fortune--metalgear.png",
                "sha256": "3fbfa3991348aa9ab767d62a8c907337d859335a8e4fc7a9abfad269794386d6",
                "rect": [
                  960,
                  8,
                  685,
                  862
                ],
                "pivot": [
                  0.5532846715328467,
                  1
                ],
                "previewDatumX": 379.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 685,
                  "bottom": 862
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__fortune",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-a/core__fortune--metalgear.png",
              "sha256": "3fbfa3991348aa9ab767d62a8c907337d859335a8e4fc7a9abfad269794386d6",
              "rect": [
                117,
                9,
                634,
                862
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-a/core__fortune--metalgear.png",
              "sha256": "3fbfa3991348aa9ab767d62a8c907337d859335a8e4fc7a9abfad269794386d6",
              "rect": [
                960,
                8,
                685,
                862
              ]
            }
          ]
        },
        "costumeConcept": {
          "brief": "Original family metalgear requested per fighter. Fully mechanical navy/olive/pale-gold robot, no human head/hair/flesh. Right integrated railgun, left manipulator, induction core and counterweight battery.",
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__fortune",
          "family": "metalgear",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__fortune",
    "option": {
      "id": "furry",
      "label": "Totem — Lionne",
      "family": "furry",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__fortune",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://x.com/Metalgear/status/1713359033627705397",
            "imageURL": "https://pbs.twimg.com/media/F8bPkHUbsAAtVEr.jpg",
            "sha256": "92c9d1f1879f6c2949050e4d50c5aaa2d2a9b974bc912e5422fe9889cb64e6f7",
            "scope": "Konami official Fortune MGS2 character introduction artwork; hair, navy suit and identity"
          },
          {
            "url": "https://www.playernature.com/2021/05/black-villains-in-video-games.html",
            "imageURL": "https://1.bp.blogspot.com/-R9luTiTTStY/YImf03fbzoI/AAAAAAAAARQ/m-b2he_RztQUHD7BdjziXoNKy0_mS8bYgCPcBGAYYCw/s700/metal-gear-solid-2-fortune.jpg",
            "sha256": "6ea6ae78cbd0cb4073fd81de735317fe96367a8777a9750b21631c8b491817c9",
            "scope": "Secondary repost of MGS2 game close-up checked for dark skin, pale eyes, braided blond hair and face"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original-a physical source and costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__fortune",
        "name": "FORTUNE",
        "game": "Metal Gear Solid 2: Sons of Liberty",
        "incarnation": "Fortune MGS2 original anthropomorphic lioness reinterpretation",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 992,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-a/core__fortune--furry.png": 992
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
            "One static idle illustration per direction; action animation remains to draw.",
            "Native source sheet retained without upscaling; no UHD4K or absolute1:1 certification."
          ],
          "reviewer": "CQC original-a physical source and costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approval for use of this original costume as one static view per direction, with the stated limits. Identity comparison used saved exact-era face/full-body references; not a claim of official costume existence.",
          "sources": [
            {
              "url": "https://x.com/Metalgear/status/1713359033627705397",
              "imageURL": "https://pbs.twimg.com/media/F8bPkHUbsAAtVEr.jpg",
              "sha256": "92c9d1f1879f6c2949050e4d50c5aaa2d2a9b974bc912e5422fe9889cb64e6f7",
              "scope": "Konami official Fortune MGS2 character introduction artwork; hair, navy suit and identity"
            },
            {
              "url": "https://www.playernature.com/2021/05/black-villains-in-video-games.html",
              "imageURL": "https://1.bp.blogspot.com/-R9luTiTTStY/YImf03fbzoI/AAAAAAAAARQ/m-b2he_RztQUHD7BdjziXoNKy0_mS8bYgCPcBGAYYCw/s700/metal-gear-solid-2-fortune.jpg",
              "sha256": "6ea6ae78cbd0cb4073fd81de735317fe96367a8777a9750b21631c8b491817c9",
              "scope": "Secondary repost of MGS2 game close-up checked for dark skin, pale eyes, braided blond hair and face"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-a/core__fortune--furry.png",
                "sha256": "6fd54f68877385fc878076d818f9f7c8a0e079f75b911d5621e8be606cbbaf88",
                "rect": [
                  10,
                  12,
                  711,
                  992
                ],
                "pivot": [
                  0.4831223628691983,
                  1
                ],
                "previewDatumX": 343.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 711,
                  "bottom": 992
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
                "file": "assets/missing-20261203/original-a/core__fortune--furry.png",
                "sha256": "6fd54f68877385fc878076d818f9f7c8a0e079f75b911d5621e8be606cbbaf88",
                "rect": [
                  813,
                  12,
                  711,
                  992
                ],
                "pivot": [
                  0.5182841068917018,
                  1
                ],
                "previewDatumX": 368.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 711,
                  "bottom": 992
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__fortune",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-a/core__fortune--furry.png",
              "sha256": "6fd54f68877385fc878076d818f9f7c8a0e079f75b911d5621e8be606cbbaf88",
              "rect": [
                10,
                12,
                711,
                992
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-a/core__fortune--furry.png",
              "sha256": "6fd54f68877385fc878076d818f9f7c8a0e079f75b911d5621e8be606cbbaf88",
              "rect": [
                813,
                12,
                711,
                992
              ]
            }
          ]
        },
        "costumeConcept": {
          "brief": "Original family furry requested per fighter. Adult brown-fur lioness with pale braided crest, ice-blue eyes, navy high-neck uniform, olive twin-rail gun and right-thigh pouch; original animal anatomy.",
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__fortune",
          "family": "furry",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__meryl_mgs4",
    "option": {
      "id": "furry",
      "label": "Totem — Renarde",
      "family": "furry",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__meryl_mgs4",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://metalgear.fandom.com/wiki/Meryl_Silverburgh",
            "imageURL": "https://static.wikia.nocookie.net/metalgear/images/7/7a/MGS4MerylPP.png/revision/latest?cb=20131222064410",
            "sha256": "33f72bc85eb5d47b10fbc7088e5eda9bfb80654988a8ae4b23a33a361d0ef420",
            "scope": "MGS4 game close-up, age, face, short auburn hair and black headband"
          },
          {
            "url": "https://www.pngfind.com/mpng/oJxxTh_400-x-774-9-metal-gear-meryl-hd/",
            "imageURL": "https://www.pngfind.com/pngs/m/101-1016315_400-x-774-9-metal-gear-meryl-hd.png",
            "sha256": "79af00730b82390d2f87499cf4821828c7b2f58e8035e45e754ef2bcaed5fac7",
            "scope": "Secondary repost of MGS4 full-body render, checked against game face and current MGS4 body"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original-a physical source and costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__meryl_mgs4",
        "name": "MERYL SILVERBURGH",
        "game": "Metal Gear Solid 4: Guns of the Patriots",
        "incarnation": "Adult Meryl Rat Patrol MGS4 original anthropomorphic red fox reinterpretation",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1013,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-a/core__meryl_mgs4--furry.png": 1013,
          "assets/missing-20261203/original-a/core__meryl_mgs4--furry-left.png": 1012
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
            "One static idle illustration per direction; action animation remains to draw.",
            "Native source sheet retained without upscaling; no UHD4K or absolute1:1 certification."
          ],
          "reviewer": "CQC original-a physical source and costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approval for use of this original costume as one static view per direction, with the stated limits. Identity comparison used saved exact-era face/full-body references; not a claim of official costume existence.",
          "sources": [
            {
              "url": "https://metalgear.fandom.com/wiki/Meryl_Silverburgh",
              "imageURL": "https://static.wikia.nocookie.net/metalgear/images/7/7a/MGS4MerylPP.png/revision/latest?cb=20131222064410",
              "sha256": "33f72bc85eb5d47b10fbc7088e5eda9bfb80654988a8ae4b23a33a361d0ef420",
              "scope": "MGS4 game close-up, age, face, short auburn hair and black headband"
            },
            {
              "url": "https://www.pngfind.com/mpng/oJxxTh_400-x-774-9-metal-gear-meryl-hd/",
              "imageURL": "https://www.pngfind.com/pngs/m/101-1016315_400-x-774-9-metal-gear-meryl-hd.png",
              "sha256": "79af00730b82390d2f87499cf4821828c7b2f58e8035e45e754ef2bcaed5fac7",
              "scope": "Secondary repost of MGS4 full-body render, checked against game face and current MGS4 body"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-a/core__meryl_mgs4--furry.png",
                "sha256": "1fcdb576e2f8da8ea1db0f45f1f47252a7ef7ce12c6b13c2f848cd53d2abd7ad",
                "rect": [
                  37,
                  4,
                  621,
                  1013
                ],
                "pivot": [
                  0.5700483091787439,
                  1
                ],
                "previewDatumX": 354.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 621,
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
                "file": "assets/missing-20261203/original-a/core__meryl_mgs4--furry-left.png",
                "sha256": "1fcdb576e2f8da8ea1db0f45f1f47252a7ef7ce12c6b13c2f848cd53d2abd7ad",
                "rect": [
                  861,
                  4,
                  639,
                  1012
                ],
                "pivot": [
                  0.4139280125195618,
                  1
                ],
                "previewDatumX": 264.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 639,
                  "bottom": 1012
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__meryl_mgs4",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-a/core__meryl_mgs4--furry.png",
              "sha256": "1fcdb576e2f8da8ea1db0f45f1f47252a7ef7ce12c6b13c2f848cd53d2abd7ad",
              "rect": [
                37,
                4,
                621,
                1013
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-a/core__meryl_mgs4--furry-left.png",
              "sha256": "1fcdb576e2f8da8ea1db0f45f1f47252a7ef7ce12c6b13c2f848cd53d2abd7ad",
              "rect": [
                861,
                4,
                639,
                1012
              ]
            }
          ]
        },
        "costumeConcept": {
          "brief": "Original family furry requested per fighter. Copper-red fox, green eyes, black headband, green shirt/tan rig/khaki cargo trousers, pale knee pads and boots; holster stays anatomical right thigh.",
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__meryl_mgs4",
          "family": "furry",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__meryl_mgs4",
    "option": {
      "id": "metalgear",
      "label": "Unité blindée — Rat Patrol",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__meryl_mgs4",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://metalgear.fandom.com/wiki/Meryl_Silverburgh",
            "imageURL": "https://static.wikia.nocookie.net/metalgear/images/7/7a/MGS4MerylPP.png/revision/latest?cb=20131222064410",
            "sha256": "33f72bc85eb5d47b10fbc7088e5eda9bfb80654988a8ae4b23a33a361d0ef420",
            "scope": "MGS4 game close-up, age, face, short auburn hair and black headband"
          },
          {
            "url": "https://www.pngfind.com/mpng/oJxxTh_400-x-774-9-metal-gear-meryl-hd/",
            "imageURL": "https://www.pngfind.com/pngs/m/101-1016315_400-x-774-9-metal-gear-meryl-hd.png",
            "sha256": "79af00730b82390d2f87499cf4821828c7b2f58e8035e45e754ef2bcaed5fac7",
            "scope": "Secondary repost of MGS4 full-body render, checked against game face and current MGS4 body"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original-a physical source and costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__meryl_mgs4",
        "name": "MERYL SILVERBURGH",
        "game": "Metal Gear Solid 4: Guns of the Patriots",
        "incarnation": "Meryl MGS4 colour/silhouette codes translated into original mechanical scout robot",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 976,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-a/core__meryl_mgs4--metalgear.png": 976,
          "assets/missing-20261203/original-a/core__meryl_mgs4--metalgear-left.png": 973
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
            "One static idle illustration per direction; action animation remains to draw.",
            "Native source sheet retained without upscaling; no UHD4K or absolute1:1 certification."
          ],
          "reviewer": "CQC original-a physical source and costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "scope": "Approval for use of this original costume as one static view per direction, with the stated limits. Identity comparison used saved exact-era face/full-body references; not a claim of official costume existence.",
          "sources": [
            {
              "url": "https://metalgear.fandom.com/wiki/Meryl_Silverburgh",
              "imageURL": "https://static.wikia.nocookie.net/metalgear/images/7/7a/MGS4MerylPP.png/revision/latest?cb=20131222064410",
              "sha256": "33f72bc85eb5d47b10fbc7088e5eda9bfb80654988a8ae4b23a33a361d0ef420",
              "scope": "MGS4 game close-up, age, face, short auburn hair and black headband"
            },
            {
              "url": "https://www.pngfind.com/mpng/oJxxTh_400-x-774-9-metal-gear-meryl-hd/",
              "imageURL": "https://www.pngfind.com/pngs/m/101-1016315_400-x-774-9-metal-gear-meryl-hd.png",
              "sha256": "79af00730b82390d2f87499cf4821828c7b2f58e8035e45e754ef2bcaed5fac7",
              "scope": "Secondary repost of MGS4 full-body render, checked against game face and current MGS4 body"
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-a/core__meryl_mgs4--metalgear.png",
                "sha256": "be06c5e2b134b8ba4a355583a975d4f681d1729df60bf6c8078b753b2420c470",
                "rect": [
                  77,
                  28,
                  562,
                  976
                ],
                "pivot": [
                  0.5631672597864769,
                  1
                ],
                "previewDatumX": 316.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 562,
                  "bottom": 976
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
                "file": "assets/missing-20261203/original-a/core__meryl_mgs4--metalgear-left.png",
                "sha256": "be06c5e2b134b8ba4a355583a975d4f681d1729df60bf6c8078b753b2420c470",
                "rect": [
                  901,
                  29,
                  551,
                  973
                ],
                "pivot": [
                  0.42286751361161523,
                  1
                ],
                "previewDatumX": 233.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 551,
                  "bottom": 973
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__meryl_mgs4",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-a/core__meryl_mgs4--metalgear.png",
              "sha256": "be06c5e2b134b8ba4a355583a975d4f681d1729df60bf6c8078b753b2420c470",
              "rect": [
                77,
                28,
                562,
                976
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-a/core__meryl_mgs4--metalgear-left.png",
              "sha256": "be06c5e2b134b8ba4a355583a975d4f681d1729df60bf6c8078b753b2420c470",
              "rect": [
                901,
                29,
                551,
                973
              ]
            }
          ]
        },
        "costumeConcept": {
          "brief": "Original family metalgear requested per fighter. Green/tan compact biped, pale knee armour, black-band sensor box, copper heat-exchange fins (not hair), modular chest bays, right integrated pistol and left manipulator; no human features.",
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__meryl_mgs4",
          "family": "metalgear",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__fox",
    "option": {
      "id": "zombie",
      "label": "Gray Fox · Décomposition",
      "family": "zombie",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__fox",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/ch19.html",
            "scope": "Original MGS1 character identity and helmet shape; original zombie costume invented for CQC."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_body.jpg",
            "scope": "Primary Konami original ninja full body art; palette continuity follows original PS1 sourced project sprites."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_face.jpg",
            "scope": "Central circular optic and helmet identity."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B visual review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__fox",
        "name": "GRAY FOX",
        "game": "Metal Gear Solid (1998) — original PlayStation",
        "incarnation": "Original zombie reinterpretation of intact two-arm two-leg PS1 1998 Cyborg Ninja, copper/orange/navy palette, single central orange optic, katana right-handed.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 969,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-b/core__fox--zombie.png": 969,
          "assets/missing-20261203/original-b/core__fox--zombie-left.png": 968
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B visual review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Decomposition is a new CQC design, not an official released costume.",
            "Opposite-view sword hand corrected with ImageGen; both katana grips are anatomical right.",
            "One static pose per direction. No source animation or UHD/4K certification."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/ch19.html",
              "scope": "Original MGS1 character identity and helmet shape; original zombie costume invented for CQC."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_body.jpg",
              "scope": "Primary Konami original ninja full body art; palette continuity follows original PS1 sourced project sprites."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_face.jpg",
              "scope": "Central circular optic and helmet identity."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-b/core__fox--zombie.png",
                "sha256": "b0ff92a280c84a142dabe9c0fc34fc08c5f93209a7c3da552fd3f8ec5807e20e",
                "rect": [
                  49,
                  23,
                  604,
                  969
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 302.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 604,
                  "bottom": 969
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
                "file": "assets/missing-20261203/original-b/core__fox--zombie-left.png",
                "sha256": "b0ff92a280c84a142dabe9c0fc34fc08c5f93209a7c3da552fd3f8ec5807e20e",
                "rect": [
                  871,
                  25,
                  617,
                  968
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 308.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 617,
                  "bottom": 968
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__fox",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-b/core__fox--zombie.png",
              "sha256": "b0ff92a280c84a142dabe9c0fc34fc08c5f93209a7c3da552fd3f8ec5807e20e",
              "rect": [
                49,
                23,
                604,
                969
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-b/core__fox--zombie-left.png",
              "sha256": "b0ff92a280c84a142dabe9c0fc34fc08c5f93209a7c3da552fd3f8ec5807e20e",
              "rect": [
                871,
                25,
                617,
                968
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__fox",
          "family": "zombie",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__eva_mgs3",
    "option": {
      "id": "cyborg",
      "label": "EVA · Châssis cybernétique",
      "family": "cyborg",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__eva_mgs3",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs3/english/chara_eva.html",
            "scope": "Primary 2004 original PS2 EVA identity, motorcycle and Mauser equipment."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs3/english/pic/chara_eva_pic.gif",
            "scope": "Primary official full body art, blonde hair, tan motorcycle gear and anatomical right-thigh holster."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B visual review 2026-12-03",
        "reviewedAt": "2026-12-03",
        "MGRDesignReviewed": true,
        "fullCyberneticBodyReviewed": true,
        "personalizedDesignReviewed": true
      },
      "sprite": {
        "uid": "core__eva_mgs3",
        "name": "EVA",
        "game": "Metal Gear Solid 3: Snake Eater (2004, PS2)",
        "incarnation": "Original EVA-specific mechanical body: graphite/sand brass joints, pistons, tan motorcycle jacket, blonde PS2-era hair and right-thigh Mauser holster.",
        "coverage": "static-pose",
        "displayHeight": 226,
        "baseFrameHeight": 860,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-b/core__eva_mgs3--cyborg.png": 860
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B visual review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Cybernetic chassis is a new CQC design, not an official released incarnation.",
            "Two opposite views preserve right-thigh holster, partially occluded in left-facing view.",
            "One static pose per direction. No source animation or UHD/4K certification.",
            "Rising-style cybernetic art direction is interpreted through segmented armour, artificial-muscle cables and exposed powered joints. Jacket and outer boots remain costume layers around the mechanical body."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs3/english/chara_eva.html",
              "scope": "Primary 2004 original PS2 EVA identity, motorcycle and Mauser equipment."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs3/english/pic/chara_eva_pic.gif",
              "scope": "Primary official full body art, blonde hair, tan motorcycle gear and anatomical right-thigh holster."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-b/core__eva_mgs3--cyborg.png",
                "sha256": "3087b85bbe570f15c84a5fb041611e3334c0512cc5c8b080fc4263921da9b790",
                "rect": [
                  228,
                  14,
                  494,
                  860
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 247.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 494,
                  "bottom": 860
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
                "file": "assets/missing-20261203/original-b/core__eva_mgs3--cyborg.png",
                "sha256": "3087b85bbe570f15c84a5fb041611e3334c0512cc5c8b080fc4263921da9b790",
                "rect": [
                  1049,
                  14,
                  495,
                  860
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 247.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 495,
                  "bottom": 860
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__eva_mgs3",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-b/core__eva_mgs3--cyborg.png",
              "sha256": "3087b85bbe570f15c84a5fb041611e3334c0512cc5c8b080fc4263921da9b790",
              "rect": [
                228,
                14,
                494,
                860
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-b/core__eva_mgs3--cyborg.png",
              "sha256": "3087b85bbe570f15c84a5fb041611e3334c0512cc5c8b080fc4263921da9b790",
              "rect": [
                1049,
                14,
                495,
                860
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__eva_mgs3",
          "family": "cyborg",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "artDirection": "metal-gear-rising-revengeance",
          "anatomy": "full-body-cybernetic-reconstruction",
          "cyberneticBody": true,
          "identityCodes": [
            "2004 PS2 EVA blonde shoulder-length swept hair and facial identity",
            "Tan-brown cropped motorcycle jacket and black neck goggles",
            "Mauser C96 holster remains on anatomical right thigh",
            "Sand-brass and graphite personalized joint design reflecting motorcycle mechanical vocabulary"
          ]
        }
      }
    }
  },
  {
    "uid": "core__fox",
    "option": {
      "id": "survive",
      "label": "Gray Fox · Expédition",
      "family": "survive",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__fox",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/ch19.html",
            "scope": "Original MGS1 character identity and helmet shape; original zombie costume invented for CQC."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_body.jpg",
            "scope": "Primary Konami original ninja full body art; palette continuity follows original PS1 sourced project sprites."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_face.jpg",
            "scope": "Central circular optic and helmet identity."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B visual review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__fox",
        "name": "GRAY FOX",
        "game": "Metal Gear Solid (1998) — original PlayStation",
        "incarnation": "Original postapocalyptic CQC field adaptation of the intact PS1 cyborg ninja, olive canvas cape, wraps and original field-made left-waist katana scabbard.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 983,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-b/core__fox--survive.png": 983,
          "assets/missing-20261203/original-b/core__fox--survive-left.png": 982
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B visual review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Field cape, survival supplies and left-waist scabbard are new CQC design elements, not official source equipment.",
            "Near/far left-waist katana scabbard reviewed in opposed views.",
            "One static pose per direction. No source animation or UHD/4K certification."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/ch19.html",
              "scope": "Original MGS1 character identity and helmet shape; original zombie costume invented for CQC."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_body.jpg",
              "scope": "Primary Konami original ninja full body art; palette continuity follows original PS1 sourced project sprites."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_face.jpg",
              "scope": "Central circular optic and helmet identity."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-b/core__fox--survive.png",
                "sha256": "a6b800c5c4fab538c45350e3b7e6d65bdde3d1de166a99f30ccb0c5b0e7b5f32",
                "rect": [
                  99,
                  12,
                  570,
                  983
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 285.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 570,
                  "bottom": 983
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
                "file": "assets/missing-20261203/original-b/core__fox--survive-left.png",
                "sha256": "a6b800c5c4fab538c45350e3b7e6d65bdde3d1de166a99f30ccb0c5b0e7b5f32",
                "rect": [
                  866,
                  11,
                  564,
                  982
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 282.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 564,
                  "bottom": 982
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__fox",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-b/core__fox--survive.png",
              "sha256": "a6b800c5c4fab538c45350e3b7e6d65bdde3d1de166a99f30ccb0c5b0e7b5f32",
              "rect": [
                99,
                12,
                570,
                983
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-b/core__fox--survive-left.png",
              "sha256": "a6b800c5c4fab538c45350e3b7e6d65bdde3d1de166a99f30ccb0c5b0e7b5f32",
              "rect": [
                866,
                11,
                564,
                982
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__fox",
          "family": "survive",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__fox",
    "option": {
      "id": "furry",
      "label": "Gray Fox · Renard",
      "family": "furry",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__fox",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/ch19.html",
            "scope": "Original MGS1 character identity and helmet shape; original zombie costume invented for CQC."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_body.jpg",
            "scope": "Primary Konami original ninja full body art; palette continuity follows original PS1 sourced project sprites."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_face.jpg",
            "scope": "Central circular optic and helmet identity."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B visual review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__fox",
        "name": "GRAY FOX",
        "game": "Metal Gear Solid (1998) — original PlayStation",
        "incarnation": "Original anthropomorphic red-fox adaptation with slim ninja helmet, central orange optic, copper/navy armour, fox muzzle, ears and single white-tipped tail.",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 815,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-b/core__fox--furry.png": 815,
          "assets/missing-20261203/original-b/core__fox--furry-left.png": 814
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B visual review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Furry anatomy and new left-waist scabbard are original CQC transformations.",
            "Horizontal datum uses support feet/body, excluding the projecting tail.",
            "One static pose per direction. No source animation or UHD/4K certification."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/ch19.html",
              "scope": "Original MGS1 character identity and helmet shape; original zombie costume invented for CQC."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_body.jpg",
              "scope": "Primary Konami original ninja full body art; palette continuity follows original PS1 sourced project sprites."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs/character/images/ch19_face.jpg",
              "scope": "Central circular optic and helmet identity."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-b/core__fox--furry.png",
                "sha256": "fd50f6ab31f72296182d8683d8a7dca4b3ad95d8c2a3786d63c066c9d0a86a2f",
                "rect": [
                  115,
                  7,
                  602,
                  815
                ],
                "pivot": [
                  0.5813953488372093,
                  1
                ],
                "previewDatumX": 350,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 602,
                  "bottom": 815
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
                "file": "assets/missing-20261203/original-b/core__fox--furry-left.png",
                "sha256": "fd50f6ab31f72296182d8683d8a7dca4b3ad95d8c2a3786d63c066c9d0a86a2f",
                "rect": [
                  1161,
                  7,
                  622,
                  814
                ],
                "pivot": [
                  0.4115755627009646,
                  1
                ],
                "previewDatumX": 256,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 622,
                  "bottom": 814
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__fox",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-b/core__fox--furry.png",
              "sha256": "fd50f6ab31f72296182d8683d8a7dca4b3ad95d8c2a3786d63c066c9d0a86a2f",
              "rect": [
                115,
                7,
                602,
                815
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-b/core__fox--furry-left.png",
              "sha256": "fd50f6ab31f72296182d8683d8a7dca4b3ad95d8c2a3786d63c066c9d0a86a2f",
              "rect": [
                1161,
                7,
                622,
                814
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__fox",
          "family": "furry",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__eva_mgs3",
    "option": {
      "id": "zombie",
      "label": "EVA · Décomposition",
      "family": "zombie",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__eva_mgs3",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs3/english/chara_eva.html",
            "scope": "Primary 2004 original PS2 EVA identity, motorcycle and Mauser equipment."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs3/english/pic/chara_eva_pic.gif",
            "scope": "Primary official full body art, blonde hair, tan motorcycle gear and anatomical right-thigh holster."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B visual review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__eva_mgs3",
        "name": "EVA",
        "game": "Metal Gear Solid 3: Snake Eater (2004, PS2)",
        "incarnation": "Original zombie reinterpretation of adult 2004 PS2 EVA, tan motorcycle outfit, blonde hair, goggles, right-thigh Mauser holster, cadaver tissue and decomposition.",
        "coverage": "static-pose",
        "displayHeight": 226,
        "baseFrameHeight": 1003,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-b/core__eva_mgs3--zombie.png": 1003,
          "assets/missing-20261203/original-b/core__eva_mgs3--zombie-left.png": 1001
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B visual review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Decomposition and modestly closed jacket are new CQC costume choices, not an official released zombie incarnation.",
            "Right-thigh holster and its far-side occlusion reviewed.",
            "One static pose per direction. No source animation or UHD/4K certification."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs3/english/chara_eva.html",
              "scope": "Primary 2004 original PS2 EVA identity, motorcycle and Mauser equipment."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs3/english/pic/chara_eva_pic.gif",
              "scope": "Primary official full body art, blonde hair, tan motorcycle gear and anatomical right-thigh holster."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-b/core__eva_mgs3--zombie.png",
                "sha256": "1a40d96d18dac1cc13583ae7468d13abb226f2d1571dca2857d36e78c9f70223",
                "rect": [
                  103,
                  10,
                  516,
                  1003
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 258.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 516,
                  "bottom": 1003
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
                "file": "assets/missing-20261203/original-b/core__eva_mgs3--zombie-left.png",
                "sha256": "1a40d96d18dac1cc13583ae7468d13abb226f2d1571dca2857d36e78c9f70223",
                "rect": [
                  915,
                  11,
                  516,
                  1001
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 258.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 516,
                  "bottom": 1001
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__eva_mgs3",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-b/core__eva_mgs3--zombie.png",
              "sha256": "1a40d96d18dac1cc13583ae7468d13abb226f2d1571dca2857d36e78c9f70223",
              "rect": [
                103,
                10,
                516,
                1003
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-b/core__eva_mgs3--zombie-left.png",
              "sha256": "1a40d96d18dac1cc13583ae7468d13abb226f2d1571dca2857d36e78c9f70223",
              "rect": [
                915,
                11,
                516,
                1001
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__eva_mgs3",
          "family": "zombie",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  },
  {
    "uid": "core__eva_mgs3",
    "option": {
      "id": "metalgear",
      "label": "EVA · Unité blindée",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "core__eva_mgs3",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://www.konami.com/mg/archive/mgs3/english/chara_eva.html",
            "scope": "Primary 2004 original PS2 EVA identity, motorcycle and Mauser equipment."
          },
          {
            "url": "https://www.konami.com/mg/archive/mgs3/english/pic/chara_eva_pic.gif",
            "scope": "Primary official full body art, blonde hair, tan motorcycle gear and anatomical right-thigh holster."
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "Original B visual review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "core__eva_mgs3",
        "name": "EVA",
        "game": "Metal Gear Solid 3: Snake Eater (2004, PS2)",
        "incarnation": "Original unmanned biped machine inspired by EVA tan motorcycle gear, black goggle optical pods and right-side equipment case. No biological face, hair or flesh.",
        "coverage": "static-pose",
        "displayHeight": 226,
        "baseFrameHeight": 869,
        "sourceFrameHeights": {
          "assets/missing-20261203/original-b/core__eva_mgs3--metalgear.png": 869
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "review": {
          "status": "approved",
          "reviewer": "Original B visual review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
          "certifiedAbsoluteOneToOne": false,
          "checks": {
            "identity": true,
            "costume": true,
            "equipment": true,
            "anatomicalSides": true,
            "singleFigure": true,
            "transparentBackground": true
          },
          "limits": [
            "Fully mechanical original CQC interpretation, not an existing named Metal Gear machine.",
            "Static upright robot pose; articulation and machine-specific movement remain to author.",
            "One static pose per direction. No source animation or UHD/4K certification."
          ],
          "sources": [
            {
              "url": "https://www.konami.com/mg/archive/mgs3/english/chara_eva.html",
              "scope": "Primary 2004 original PS2 EVA identity, motorcycle and Mauser equipment."
            },
            {
              "url": "https://www.konami.com/mg/archive/mgs3/english/pic/chara_eva_pic.gif",
              "scope": "Primary official full body art, blonde hair, tan motorcycle gear and anatomical right-thigh holster."
            }
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/missing-20261203/original-b/core__eva_mgs3--metalgear.png",
                "sha256": "d77d958048a6a6a72163f6848461e6b70c6dd1eec9d47fdfafd279d2e68af591",
                "rect": [
                  250,
                  5,
                  488,
                  869
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 244.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 488,
                  "bottom": 869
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
                "file": "assets/missing-20261203/original-b/core__eva_mgs3--metalgear.png",
                "sha256": "d77d958048a6a6a72163f6848461e6b70c6dd1eec9d47fdfafd279d2e68af591",
                "rect": [
                  1037,
                  5,
                  488,
                  869
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 244.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 488,
                  "bottom": 869
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "core__eva_mgs3",
          "regions": [
            {
              "face": 1,
              "file": "assets/missing-20261203/original-b/core__eva_mgs3--metalgear.png",
              "sha256": "d77d958048a6a6a72163f6848461e6b70c6dd1eec9d47fdfafd279d2e68af591",
              "rect": [
                250,
                5,
                488,
                869
              ]
            },
            {
              "face": -1,
              "file": "assets/missing-20261203/original-b/core__eva_mgs3--metalgear.png",
              "sha256": "d77d958048a6a6a72163f6848461e6b70c6dd1eec9d47fdfafd279d2e68af591",
              "rect": [
                1037,
                5,
                488,
                869
              ]
            }
          ]
        },
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "core__eva_mgs3",
          "family": "metalgear",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        }
      }
    }
  }
];
  for (const {uid, option} of additions) {
    const original = root.CQC_COMBAT_SPRITES.getEntry(uid);
    if (original) option.sprite.displayHeight = original.displayHeight;
  }
  const receipt = root.CQC_PASS19_COSTUMES.registerBatch(additions);
  root.CQC_MISSING_STATIC_COSTUMES_20261203 = Object.freeze({
    version: 'missing-static-costumes-20261203/1',
    coverage: 'static-pose',
    accepted: receipt.accepted,
    keys: Object.freeze(additions.map(({uid, option}) => uid + ':' + option.id))
  });
})(globalThis);
