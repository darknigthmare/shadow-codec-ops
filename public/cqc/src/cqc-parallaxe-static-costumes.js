/* Original Parallaxe costumes. Retain the two stills for older entry points. */
(function (root) {
  'use strict';
  if (root.CQC_PARALLAXE_STATIC_COSTUMES) return;
  const additions = [
  {
    "uid": "oc__parallaxe",
    "option": {
      "id": "nextgen",
      "label": "Nouvelle génération",
      "family": "nextgen",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "oc__parallaxe",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
            "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "oc__parallaxe",
        "name": "PARALLAXE",
        "game": "CQC · Station Méridien",
        "incarnation": "Parallaxe · Nouvelle génération",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 875,
        "sourceFrameHeights": {
          "assets/costumes-parallaxe-20261203/nextgen.png": 875,
          "assets/costumes-parallaxe-20261203/nextgen-left.png": 874
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "oc__parallaxe",
          "family": "nextgen",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        },
        "review": {
          "status": "approved",
          "reviewer": "CQC original costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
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
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
              "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
            }
          ],
          "limits": [
            "Une pose statique par direction. Les animations restent à dessiner.",
            "Dessin original créé pour Parallaxe et Station Méridien."
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/costumes-parallaxe-20261203/nextgen.png",
                "sha256": "120f455d5d024aebf65eecb003bffc5bde914d13413203b0208cf7ce8cd1b95c",
                "rect": [
                  171,
                  6,
                  581,
                  879
                ],
                "pivot": [
                  0.5,
                  0.9977246871444824
                ],
                "previewDatumX": 290.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 579,
                  "bottom": 877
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
                "file": "assets/costumes-parallaxe-20261203/nextgen-left.png",
                "sha256": "120f455d5d024aebf65eecb003bffc5bde914d13413203b0208cf7ce8cd1b95c",
                "rect": [
                  1022,
                  7,
                  581,
                  878
                ],
                "pivot": [
                  0.5,
                  0.9977220956719818
                ],
                "previewDatumX": 290.5,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 579,
                  "bottom": 876
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "oc__parallaxe",
          "regions": [
            {
              "face": 1,
              "file": "assets/costumes-parallaxe-20261203/nextgen.png",
              "sha256": "120f455d5d024aebf65eecb003bffc5bde914d13413203b0208cf7ce8cd1b95c",
              "rect": [
                171,
                6,
                581,
                879
              ]
            },
            {
              "face": -1,
              "file": "assets/costumes-parallaxe-20261203/nextgen-left.png",
              "sha256": "120f455d5d024aebf65eecb003bffc5bde914d13413203b0208cf7ce8cd1b95c",
              "rect": [
                1022,
                7,
                581,
                878
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "oc__parallaxe",
    "option": {
      "id": "cyborg",
      "label": "Châssis cybernétique",
      "family": "cyborg",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "oc__parallaxe",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
            "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original costume review 2026-12-03",
        "reviewedAt": "2026-12-03",
        "MGRDesignReviewed": true,
        "fullCyberneticBodyReviewed": true,
        "personalizedDesignReviewed": true
      },
      "sprite": {
        "uid": "oc__parallaxe",
        "name": "PARALLAXE",
        "game": "CQC · Station Méridien",
        "incarnation": "Parallaxe · Châssis cybernétique",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 954,
        "sourceFrameHeights": {
          "assets/costumes-parallaxe-20261203/cyborg.png": 954,
          "assets/costumes-parallaxe-20261203/cyborg-left.png": 956
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "oc__parallaxe",
          "family": "cyborg",
          "originalDesign": true,
          "canonicalAppearanceAttested": false,
          "artDirection": "metal-gear-rising-revengeance",
          "anatomy": "full-body-cybernetic-reconstruction",
          "cyberneticBody": true,
          "identityCodes": [
            "armure olive et articulation noire",
            "optique verte anatomique gauche"
          ]
        },
        "review": {
          "status": "approved",
          "reviewer": "CQC original costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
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
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
              "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
            }
          ],
          "limits": [
            "Une pose statique par direction. Les animations restent à dessiner.",
            "Dessin original créé pour Parallaxe et Station Méridien."
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/costumes-parallaxe-20261203/cyborg.png",
                "sha256": "29a8a1fc6a8b2de3e6275d3fce80205ccf7b0c75d46decadbfb96961ed64ac6a",
                "rect": [
                  113,
                  29,
                  563,
                  954
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 281.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 563,
                  "bottom": 954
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
                "file": "assets/costumes-parallaxe-20261203/cyborg-left.png",
                "sha256": "29a8a1fc6a8b2de3e6275d3fce80205ccf7b0c75d46decadbfb96961ed64ac6a",
                "rect": [
                  855,
                  28,
                  569,
                  956
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 284.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 569,
                  "bottom": 956
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "oc__parallaxe",
          "regions": [
            {
              "face": 1,
              "file": "assets/costumes-parallaxe-20261203/cyborg.png",
              "sha256": "29a8a1fc6a8b2de3e6275d3fce80205ccf7b0c75d46decadbfb96961ed64ac6a",
              "rect": [
                113,
                29,
                563,
                954
              ]
            },
            {
              "face": -1,
              "file": "assets/costumes-parallaxe-20261203/cyborg-left.png",
              "sha256": "29a8a1fc6a8b2de3e6275d3fce80205ccf7b0c75d46decadbfb96961ed64ac6a",
              "rect": [
                855,
                28,
                569,
                956
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "oc__parallaxe",
    "option": {
      "id": "survive",
      "label": "Dité",
      "family": "survive",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "oc__parallaxe",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
            "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "oc__parallaxe",
        "name": "PARALLAXE",
        "game": "CQC · Station Méridien",
        "incarnation": "Parallaxe · Dité",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 981,
        "sourceFrameHeights": {
          "assets/costumes-parallaxe-20261203/survive.png": 981,
          "assets/costumes-parallaxe-20261203/survive-left.png": 980
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "oc__parallaxe",
          "family": "survive",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        },
        "review": {
          "status": "approved",
          "reviewer": "CQC original costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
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
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
              "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
            }
          ],
          "limits": [
            "Une pose statique par direction. Les animations restent à dessiner.",
            "Dessin original créé pour Parallaxe et Station Méridien."
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/costumes-parallaxe-20261203/survive.png",
                "sha256": "bdf2a2378e471003e95029d601dd3e90d50570b9a43715afe084e10c5c337030",
                "rect": [
                  73,
                  15,
                  584,
                  981
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 292.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 584,
                  "bottom": 981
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
                "file": "assets/costumes-parallaxe-20261203/survive-left.png",
                "sha256": "bdf2a2378e471003e95029d601dd3e90d50570b9a43715afe084e10c5c337030",
                "rect": [
                  878,
                  15,
                  587,
                  980
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 293.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 587,
                  "bottom": 980
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "oc__parallaxe",
          "regions": [
            {
              "face": 1,
              "file": "assets/costumes-parallaxe-20261203/survive.png",
              "sha256": "bdf2a2378e471003e95029d601dd3e90d50570b9a43715afe084e10c5c337030",
              "rect": [
                73,
                15,
                584,
                981
              ]
            },
            {
              "face": -1,
              "file": "assets/costumes-parallaxe-20261203/survive-left.png",
              "sha256": "bdf2a2378e471003e95029d601dd3e90d50570b9a43715afe084e10c5c337030",
              "rect": [
                878,
                15,
                587,
                980
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "oc__parallaxe",
    "option": {
      "id": "metalgear",
      "label": "Châssis blindé",
      "family": "metalgear",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "oc__parallaxe",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
            "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "oc__parallaxe",
        "name": "PARALLAXE",
        "game": "CQC · Station Méridien",
        "incarnation": "Parallaxe · Châssis blindé",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 899,
        "sourceFrameHeights": {
          "assets/costumes-parallaxe-20261203/metalgear.png": 899,
          "assets/costumes-parallaxe-20261203/metalgear-left.png": 898
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "oc__parallaxe",
          "family": "metalgear",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        },
        "review": {
          "status": "approved",
          "reviewer": "CQC original costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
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
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
              "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
            }
          ],
          "limits": [
            "Une pose statique par direction. Les animations restent à dessiner.",
            "Dessin original créé pour Parallaxe et Station Méridien."
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/costumes-parallaxe-20261203/metalgear.png",
                "sha256": "c24897f77c30886048f3bfa7cd0cff4f72ab6de5522a0d88ee469e36709388b0",
                "rect": [
                  137,
                  66,
                  559,
                  899
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 279.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 559,
                  "bottom": 899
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
                "file": "assets/costumes-parallaxe-20261203/metalgear-left.png",
                "sha256": "c24897f77c30886048f3bfa7cd0cff4f72ab6de5522a0d88ee469e36709388b0",
                "rect": [
                  841,
                  68,
                  563,
                  898
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 281.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 563,
                  "bottom": 898
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "oc__parallaxe",
          "regions": [
            {
              "face": 1,
              "file": "assets/costumes-parallaxe-20261203/metalgear.png",
              "sha256": "c24897f77c30886048f3bfa7cd0cff4f72ab6de5522a0d88ee469e36709388b0",
              "rect": [
                137,
                66,
                559,
                899
              ]
            },
            {
              "face": -1,
              "file": "assets/costumes-parallaxe-20261203/metalgear-left.png",
              "sha256": "c24897f77c30886048f3bfa7cd0cff4f72ab6de5522a0d88ee469e36709388b0",
              "rect": [
                841,
                68,
                563,
                898
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "oc__parallaxe",
    "option": {
      "id": "tuxedo",
      "label": "Tenue de soirée",
      "family": "tuxedo",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "oc__parallaxe",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
            "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "oc__parallaxe",
        "name": "PARALLAXE",
        "game": "CQC · Station Méridien",
        "incarnation": "Parallaxe · Tenue de soirée",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 1040,
        "sourceFrameHeights": {
          "assets/costumes-parallaxe-20261203/tuxedo.png": 1040,
          "assets/costumes-parallaxe-20261203/tuxedo-left.png": 1040
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "oc__parallaxe",
          "family": "tuxedo",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        },
        "review": {
          "status": "approved",
          "reviewer": "CQC original costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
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
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
              "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
            }
          ],
          "limits": [
            "Une pose statique par direction. Les animations restent à dessiner.",
            "Dessin original créé pour Parallaxe et Station Méridien."
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/costumes-parallaxe-20261203/tuxedo.png",
                "sha256": "347aaa5c7412a0a83ab133bea720a44f4c5adef5f898c9428e57911fbffd586c",
                "rect": [
                  16,
                  125,
                  550,
                  1044
                ],
                "pivot": [
                  0.5,
                  0.9980842911877394
                ],
                "previewDatumX": 275.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 548,
                  "bottom": 1042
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
                "file": "assets/costumes-parallaxe-20261203/tuxedo-left.png",
                "sha256": "347aaa5c7412a0a83ab133bea720a44f4c5adef5f898c9428e57911fbffd586c",
                "rect": [
                  684,
                  125,
                  554,
                  1044
                ],
                "pivot": [
                  0.5,
                  0.9980842911877394
                ],
                "previewDatumX": 277.0,
                "previewStatureBounds": {
                  "left": 2,
                  "top": 2,
                  "right": 552,
                  "bottom": 1042
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "oc__parallaxe",
          "regions": [
            {
              "face": 1,
              "file": "assets/costumes-parallaxe-20261203/tuxedo.png",
              "sha256": "347aaa5c7412a0a83ab133bea720a44f4c5adef5f898c9428e57911fbffd586c",
              "rect": [
                16,
                125,
                550,
                1044
              ]
            },
            {
              "face": -1,
              "file": "assets/costumes-parallaxe-20261203/tuxedo-left.png",
              "sha256": "347aaa5c7412a0a83ab133bea720a44f4c5adef5f898c9428e57911fbffd586c",
              "rect": [
                684,
                125,
                554,
                1044
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "oc__parallaxe",
    "option": {
      "id": "zombie",
      "label": "Mort-vivant",
      "family": "zombie",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "oc__parallaxe",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
            "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "oc__parallaxe",
        "name": "PARALLAXE",
        "game": "CQC · Station Méridien",
        "incarnation": "Parallaxe · Mort-vivant",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 995,
        "sourceFrameHeights": {
          "assets/costumes-parallaxe-20261203/zombie.png": 995,
          "assets/costumes-parallaxe-20261203/zombie-left.png": 994
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "oc__parallaxe",
          "family": "zombie",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        },
        "review": {
          "status": "approved",
          "reviewer": "CQC original costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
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
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
              "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
            }
          ],
          "limits": [
            "Une pose statique par direction. Les animations restent à dessiner.",
            "Dessin original créé pour Parallaxe et Station Méridien."
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/costumes-parallaxe-20261203/zombie.png",
                "sha256": "5c6078362f6fda1890823eede2d9e0f545f15633f4e3fab42029952733dccad0",
                "rect": [
                  25,
                  10,
                  611,
                  995
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 305.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 611,
                  "bottom": 995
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
                "file": "assets/costumes-parallaxe-20261203/zombie-left.png",
                "sha256": "5c6078362f6fda1890823eede2d9e0f545f15633f4e3fab42029952733dccad0",
                "rect": [
                  861,
                  10,
                  619,
                  994
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 309.5,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 619,
                  "bottom": 994
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "oc__parallaxe",
          "regions": [
            {
              "face": 1,
              "file": "assets/costumes-parallaxe-20261203/zombie.png",
              "sha256": "5c6078362f6fda1890823eede2d9e0f545f15633f4e3fab42029952733dccad0",
              "rect": [
                25,
                10,
                611,
                995
              ]
            },
            {
              "face": -1,
              "file": "assets/costumes-parallaxe-20261203/zombie-left.png",
              "sha256": "5c6078362f6fda1890823eede2d9e0f545f15633f4e3fab42029952733dccad0",
              "rect": [
                861,
                10,
                619,
                994
              ]
            }
          ]
        }
      }
    }
  },
  {
    "uid": "oc__parallaxe",
    "option": {
      "id": "furry",
      "label": "Totem animal",
      "family": "furry",
      "provenance": {
        "kind": "original-character-costume",
        "sourceUID": "oc__parallaxe",
        "originalDesign": true,
        "canonicalAppearanceAttested": false,
        "sources": [
          {
            "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
            "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
          }
        ]
      },
      "assetReview": {
        "status": "verified",
        "independentArt": true,
        "reviewer": "CQC original costume review 2026-12-03",
        "reviewedAt": "2026-12-03"
      },
      "sprite": {
        "uid": "oc__parallaxe",
        "name": "PARALLAXE",
        "game": "CQC · Station Méridien",
        "incarnation": "Parallaxe · Totem animal",
        "coverage": "static-pose",
        "displayHeight": 230,
        "baseFrameHeight": 963,
        "sourceFrameHeights": {
          "assets/costumes-parallaxe-20261203/furry.png": 963,
          "assets/costumes-parallaxe-20261203/furry-left.png": 965
        },
        "facing": 1,
        "mirror": false,
        "fallbackMissingActions": false,
        "renderStyle": "painted",
        "costumeConcept": {
          "schema": "cqc.costume-design/1",
          "sourceUID": "oc__parallaxe",
          "family": "furry",
          "originalDesign": true,
          "canonicalAppearanceAttested": false
        },
        "review": {
          "status": "approved",
          "reviewer": "CQC original costume review 2026-12-03",
          "reviewedAt": "2026-12-03",
          "sourceKind": "original-character",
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
              "url": "https://github.com/darknigthmare/shadow-codec-ops/blob/aee6aa54ea71f5a77debe65636816eb23fe3e632/public/cqc/originals/parallaxe/PROFILE.json",
              "scope": "Continuité du personnage original Parallaxe et optique anatomique gauche"
            }
          ],
          "limits": [
            "Une pose statique par direction. Les animations restent à dessiner.",
            "Dessin original créé pour Parallaxe et Station Méridien."
          ]
        },
        "actions": {
          "idle": {
            "fps": 0,
            "loop": true,
            "frames": [
              {
                "file": "assets/costumes-parallaxe-20261203/furry.png",
                "sha256": "f16ac4f37209b58c924e1faabc2eaf22e5592f3e144b216ec6c7f01703e69247",
                "rect": [
                  74,
                  19,
                  588,
                  963
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 294.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 588,
                  "bottom": 963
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
                "file": "assets/costumes-parallaxe-20261203/furry-left.png",
                "sha256": "f16ac4f37209b58c924e1faabc2eaf22e5592f3e144b216ec6c7f01703e69247",
                "rect": [
                  874,
                  17,
                  588,
                  965
                ],
                "pivot": [
                  0.5,
                  1
                ],
                "previewDatumX": 294.0,
                "previewStatureBounds": {
                  "left": 0,
                  "top": 0,
                  "right": 588,
                  "bottom": 965
                }
              }
            ]
          }
        },
        "nativeDirectionRegions": {
          "schema": "cqc.native-direction-regions/1",
          "uid": "oc__parallaxe",
          "regions": [
            {
              "face": 1,
              "file": "assets/costumes-parallaxe-20261203/furry.png",
              "sha256": "f16ac4f37209b58c924e1faabc2eaf22e5592f3e144b216ec6c7f01703e69247",
              "rect": [
                74,
                19,
                588,
                963
              ]
            },
            {
              "face": -1,
              "file": "assets/costumes-parallaxe-20261203/furry-left.png",
              "sha256": "f16ac4f37209b58c924e1faabc2eaf22e5592f3e144b216ec6c7f01703e69247",
              "rect": [
                874,
                17,
                588,
                965
              ]
            }
          ]
        }
      }
    }
  }
];
  // Upgrade these options in place before the wardrobe validates them.
  // The seven IDs and the order used by saved matches stay unchanged.
  const pages=root.CQC_PARALLAXE_MAREE;
  if(pages){
    const review={reviewer:'CQC · Marée · ancrages et orientations',reviewedAt:'2026-12-28'};
    for(const {uid,option} of additions){
      Object.assign(option.sprite,root.CQC_PARALLAXE_ACTIONS(uid,pages[option.id]));
      Object.assign(option.assetReview,review);
      Object.assign(option.sprite.review,review,{
        limits:['Par direction, quatre dessins de marche, six pour le direct et huit pour le coude. Les gestes partagent des transitions.']
      });
    }
  }
  const receipt = root.CQC_PASS19_COSTUMES.registerBatch(additions);
  root.CQC_PARALLAXE_STATIC_COSTUMES = Object.freeze({
    version: pages?'parallaxe-costumes/2':'parallaxe-static-costumes/1',
    coverage: pages?'action-frames':'static-pose',
    identities: 1,
    accepted: receipt.accepted,
    ids: Object.freeze(additions.map(({option}) => option.id))
  });
})(globalThis);
