/* Documented Rising locations with four independent native planes. */
(function(root){
 'use strict';
 const addition={
  "version": "cqc-rising-stage-completion/1",
  "coordinates": {
    "width": 1280,
    "height": 720,
    "ground": 568
  },
  "stages": [
    {
      "id": "mgr_wm_japanese_garden",
      "name": "World Marshal — jardin japonais",
      "incarnation": "Metal Gear Rising: Revengeance (2013), R-04, World Marshal Japanese garden",
      "approved": true,
      "candidateOnly": false,
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "referenceGeometryValidated": false,
        "visualReferenceCompared": true,
        "notes": "Vue latérale adaptée du jardin R-04. Pagode rouge étagée, cerisiers pâles, pont et murs comparés aux captures du jeu, dont une capture officielle Konami. Le candidat P63 historique reste conservé. Fidélité des motifs visibles comparée, topographie non certifiée. Pagode rouge à toits superposés sombres et lanternes hautes ambrées. Cerisiers rose pâle, pont arqué rouge, murs sombres à croisillons blancs. Ambiance bleu nuit de jardin intérieur simulé, confirmée par capture Konami officielle. Perspective 3D reconstruite en scène latérale ; proportions, nombre/espacement des détails d’étage et topographie ne sont pas un relevé exact. Le cadrage latéral laisse le sommet de la pagode hors champ. Le chemin de combat est une bande continue adaptée aux règles de CQC, sans prétention au tracé original du jardin. Sol contact source y850, sourceRect commence846. Architecture à échelle 1,72 après comparaison des rendus Chromium à caméras 0 et ±220 : davantage d’étages restent visibles ; base source444 alignée568, couverture latérale maintenue. Le fond est presque opaque (alpha médian252) et exige un backing opaque. Atlas natif conservé sans retouche de pixels ; quatre rectangles indépendants, proportions natives conservées, sol ancré à y=568. Avant-plan élargi proportionnellement à 1776 pixels, x = -248, en conservant sa base verticale : les caméras ±220 à profondeur 1,12 restent couvertes, sans terminaison du plan dans la vue. PNG et rectangles source inchangés. Nouvelle vérification du catalogue corrigé en attente.",
        "reviewer": "2026-12-14 original capture comparison and Chromium 158 production-renderer review: all three stages at cameras 0 and ±220, floor contact and actual Raiden/Sam sprites; no missing images or browser errors. Evidence: docs/cqc-reprise/2026-12-14/rising/checks/browser-report.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://www.trueachievements.com/customimages/l/015310.jpg",
          "page": "https://www.trueachievements.com/n12526/ta-review-metal-gear-rising-revengeance",
          "sha256": "9c072332b55f451c3ef9b18df20f707518bb2390016e7c1227b105e224b77943",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013)",
          "source": "Original game screenshot hosted in a public review; host is not the publisher",
          "file": "assets/stages-rising-20261214/mgr_wm_japanese_garden/references/japanese-garden-gameplay.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": true
        },
        {
          "url": "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/7a7da6a3-f234-44e4-828f-b5d021d02a70/179.jpg",
          "page": "https://www.toplevelcanon.com/reviews/culphq5y9tiq7zmfnqmkl2wdrgjsw3",
          "sha256": "a6805d00b6296a93c94e9242475b55f542419b0ca67ad41ac9c7bc99d0f930ec",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013)",
          "source": "Original game screenshot hosted in a public review; host is not the publisher",
          "file": "assets/stages-rising-20261214/mgr_wm_japanese_garden/references/japanese-garden-overview.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": true
        },
        {
          "url": "https://www.konami.com/mg/archive/mgr/jp/dlc/_img/dlc2_pic3b.jpg",
          "page": "https://www.konami.com/mg/archive/mgr/jp/dlc/",
          "sha256": "00e192d32e559d382ed580a97b92e3f2b5dc7eab4d167818e8d11208b91e92ac",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013), World Marshal Japanese garden; same environment in Jetstream Sam DLC",
          "source": "Konami, official Jetstream Sam DLC gameplay screenshot",
          "file": "assets/stages-rising-20261214/mgr_wm_japanese_garden/references/japanese-garden-konami-official.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": false
        }
      ],
      "targetCoreIDs": [
        "mgr_wm_japanese_garden"
      ],
      "targetEpisodeIDs": [
        "mgr_wm_japanese_garden"
      ],
      "layers": [
        {
          "id": "distant-backdrop",
          "sourceRect": {
            "x": 0,
            "y": 0,
            "width": 836,
            "height": 470
          },
          "rect": {
            "x": -220,
            "y": -213.81818181818176,
            "width": 1720,
            "height": 966.9856459330143
          },
          "parallax": 0,
          "phase": "background",
          "referenceURLs": [
            "https://www.trueachievements.com/customimages/l/015310.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/7a7da6a3-f234-44e4-828f-b5d021d02a70/179.jpg",
            "https://www.konami.com/mg/archive/mgr/jp/dlc/_img/dlc2_pic3b.jpg"
          ],
          "role": "sky",
          "file": "assets/stages-rising-20261214/mgr_wm_japanese_garden/planes-v1.png",
          "sha256": "afe3fe8fe46cf4427ab2559f64b6fd5b847d357011fb457c426b664d1cf1bd69",
          "bytes": 1785954,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        },
        {
          "id": "garden-architecture",
          "sourceRect": {
            "x": 836,
            "y": 0,
            "width": 836,
            "height": 446
          },
          "rect": {
            "x": -78.96,
            "y": -195.68,
            "width": 1437.92,
            "height": 767.12
          },
          "parallax": 0.34,
          "phase": "background",
          "referenceURLs": [
            "https://www.trueachievements.com/customimages/l/015310.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/7a7da6a3-f234-44e4-828f-b5d021d02a70/179.jpg",
            "https://www.konami.com/mg/archive/mgr/jp/dlc/_img/dlc2_pic3b.jpg"
          ],
          "role": "architecture",
          "file": "assets/stages-rising-20261214/mgr_wm_japanese_garden/planes-v1.png",
          "sha256": "afe3fe8fe46cf4427ab2559f64b6fd5b847d357011fb457c426b664d1cf1bd69",
          "bytes": 1785954,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        },
        {
          "id": "fighting-floor",
          "sourceRect": {
            "x": 0,
            "y": 846,
            "width": 836,
            "height": 95
          },
          "rect": {
            "x": -220,
            "y": 559.7703349282297,
            "width": 1720,
            "height": 195.45454545454544
          },
          "parallax": 1,
          "phase": "background",
          "referenceURLs": [
            "https://www.trueachievements.com/customimages/l/015310.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/7a7da6a3-f234-44e4-828f-b5d021d02a70/179.jpg",
            "https://www.konami.com/mg/archive/mgr/jp/dlc/_img/dlc2_pic3b.jpg"
          ],
          "role": "ground",
          "file": "assets/stages-rising-20261214/mgr_wm_japanese_garden/planes-v1.png",
          "sha256": "afe3fe8fe46cf4427ab2559f64b6fd5b847d357011fb457c426b664d1cf1bd69",
          "bytes": 1785954,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false,
          "nativeContactSourceY": 4
        },
        {
          "id": "near-branches-stones",
          "sourceRect": {
            "x": 836,
            "y": 474,
            "width": 836,
            "height": 467
          },
          "rect": {
            "x": -248,
            "y": -236.87081339712915,
            "width": 1776,
            "height": 992.0956937799043
          },
          "parallax": 1.12,
          "phase": "foreground",
          "referenceURLs": [
            "https://www.trueachievements.com/customimages/l/015310.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/7a7da6a3-f234-44e4-828f-b5d021d02a70/179.jpg",
            "https://www.konami.com/mg/archive/mgr/jp/dlc/_img/dlc2_pic3b.jpg"
          ],
          "role": "foreground",
          "file": "assets/stages-rising-20261214/mgr_wm_japanese_garden/planes-v1.png",
          "sha256": "afe3fe8fe46cf4427ab2559f64b6fd5b847d357011fb457c426b664d1cf1bd69",
          "bytes": 1785954,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        }
      ],
      "fillColor": "#081126",
      "opaqueBackingColor": "#081126",
      "opaqueBackingReviewed": true,
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 4,
        "nativeGroundAtlasY": 850,
        "sourceRectAtlas": true,
        "nativePixelScaleByLayer": {
          "distant-backdrop": 2.0574162679425836,
          "garden-architecture": 1.72,
          "fighting-floor": 2.0574162679425836,
          "near-branches-stones": 2.124401913875598
        },
        "pixelsEdited": false
      },
      "renderHints": {
        "coreGroundY": 578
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
        "enabled": false,
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgr_wm_japanese_garden",
        "name": "World Marshal — jardin japonais",
        "ep": "REVENGEANCE",
        "family": "industrial",
        "sky": [
          "#0b1021",
          "#17294b",
          "#6079a4"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgr_wm_japanese_garden",
        "episodeId": "mgr",
        "name": "World Marshal — jardin japonais",
        "template": "mgrPlaza",
        "theme": "mgr",
        "status": "playable-native-art",
        "artStatus": "reviewed-layers",
        "sourceStatus": "documented-2d-visual-adaptation",
        "notes": "Vue latérale adaptée du jardin R-04. Pagode rouge étagée, cerisiers pâles, pont et murs comparés aux captures du jeu, dont une capture officielle Konami. Le candidat P63 historique reste conservé. Fidélité des motifs visibles comparée, topographie non certifiée."
      }
    },
    {
      "id": "mgr_wm_reception",
      "name": "World Marshal — réception",
      "incarnation": "Metal Gear Rising: Revengeance (2013), R-04, World Marshal reception lobby",
      "approved": true,
      "candidateOnly": false,
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "referenceGeometryValidated": false,
        "visualReferenceCompared": true,
        "notes": "Vue dirigée vers la réception R-04, reconnaissable au globe bleu et au comptoir courbe. Ce cadrage ne représente pas le côté entrée où les Hammerheads sont suspendus. Adaptation latérale documentée, topographie non certifiée. Globe holographique bleu au-dessus du comptoir sombre courbe. Colonnes cylindriques inox cannelées et colliers sombres. Mezzanine, escalier droit, panneaux froids, posts lumineux rouges et dalles grises. Organisation et échelle reconstruites pour une vue latérale ; aucun relevé géométrique complet. Le robot réceptionniste, les combattants, HUD et armes ont été retirés. Le côté entrée et ses hélicoptères suspendus sont hors du cadrage documenté choisi. Architecture à échelle 1,72 pour supprimer la couture verticale de paroi aux caméras 0 et ±220 ; haut du globe hors champ mais continents lisibles, comptoir entièrement visible, base426 alignée558 derrière les combattants. Fond et sol couvrent caméra±220. Sol contact source818, sourceRect814. Backing opaque nécessaire (alpha médian253). Atlas natif conservé sans retouche de pixels ; quatre rectangles indépendants, proportions natives conservées, sol ancré à y=568. Avant-plan élargi proportionnellement à 1776 pixels, x = -248, en conservant sa base verticale : les caméras ±220 à profondeur 1,12 restent couvertes, sans terminaison du plan dans la vue. PNG et rectangles source inchangés. Nouvelle vérification du catalogue corrigé en attente.",
        "reviewer": "2026-12-14 original capture comparison and Chromium 158 production-renderer review: all three stages at cameras 0 and ±220, floor contact and actual Raiden/Sam sprites; no missing images or browser errors. Evidence: docs/cqc-reprise/2026-12-14/rising/checks/browser-report.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/a27cbebb-073e-49f9-8337-96b72033f9c0/4-4.jpg",
          "page": "https://www.toplevelcanon.com/reviews/metal-gear-rising-revengeance-pt-14",
          "sha256": "4a16618f9d7bd375740739ab8cb05de83c5f28c0e408d2add4dfdeeb92b30c87",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013)",
          "source": "Original game screenshot hosted in a public review; host is not the publisher",
          "file": "assets/stages-rising-20261214/mgr_wm_reception/references/wm-lobby-entrance.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": true
        },
        {
          "url": "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/0a1dc1b9-cc0c-4d6c-a1b1-6ddb738bf2f4/4-8.jpg",
          "page": "https://www.toplevelcanon.com/reviews/metal-gear-rising-revengeance-pt-14",
          "sha256": "3c029efeca9620539572d9436bf7e020d8d791da5a15b5f196853b4ddc5ce3ff",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013)",
          "source": "Original game screenshot hosted in a public review; host is not the publisher",
          "file": "assets/stages-rising-20261214/mgr_wm_reception/references/wm-lobby-battle.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": true
        },
        {
          "url": "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/6a322360-1051-47bd-888c-192c1dab8de6/4-9.jpg",
          "page": "https://www.toplevelcanon.com/reviews/metal-gear-rising-revengeance-pt-14",
          "sha256": "7d0c9ff6a459a8761f0ebed0a61b19ae5d90fac6a8db59759c4b0a93ebc3215b",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013)",
          "source": "Original game screenshot hosted in a public review; host is not the publisher",
          "file": "assets/stages-rising-20261214/mgr_wm_reception/references/wm-lobby-mezzanine.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": true
        }
      ],
      "targetCoreIDs": [
        "mgr_wm_reception"
      ],
      "targetEpisodeIDs": [
        "mgr_wm_reception"
      ],
      "layers": [
        {
          "id": "interior-backdrop",
          "sourceRect": {
            "x": 0,
            "y": 0,
            "width": 836,
            "height": 424
          },
          "rect": {
            "x": -220,
            "y": -152.3444976076554,
            "width": 1720,
            "height": 872.3444976076554
          },
          "parallax": 0,
          "phase": "background",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/a27cbebb-073e-49f9-8337-96b72033f9c0/4-4.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/0a1dc1b9-cc0c-4d6c-a1b1-6ddb738bf2f4/4-8.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/6a322360-1051-47bd-888c-192c1dab8de6/4-9.jpg"
          ],
          "role": "sky",
          "file": "assets/stages-rising-20261214/mgr_wm_reception/planes-v1.png",
          "sha256": "18039c53903885cc758cb18bc835760c002fbdce6abb63b38cb9a9e73bf14e89",
          "bytes": 1277650,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        },
        {
          "id": "reception-architecture",
          "sourceRect": {
            "x": 836,
            "y": 0,
            "width": 836,
            "height": 466
          },
          "rect": {
            "x": -78.96,
            "y": -174.72,
            "width": 1437.92,
            "height": 801.52
          },
          "parallax": 0.34,
          "phase": "background",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/a27cbebb-073e-49f9-8337-96b72033f9c0/4-4.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/0a1dc1b9-cc0c-4d6c-a1b1-6ddb738bf2f4/4-8.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/6a322360-1051-47bd-888c-192c1dab8de6/4-9.jpg"
          ],
          "role": "architecture",
          "file": "assets/stages-rising-20261214/mgr_wm_reception/planes-v1.png",
          "sha256": "18039c53903885cc758cb18bc835760c002fbdce6abb63b38cb9a9e73bf14e89",
          "bytes": 1277650,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        },
        {
          "id": "fighting-floor",
          "sourceRect": {
            "x": 0,
            "y": 814,
            "width": 836,
            "height": 127
          },
          "rect": {
            "x": -220,
            "y": 559.7703349282297,
            "width": 1720,
            "height": 261.2918660287081
          },
          "parallax": 1,
          "phase": "background",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/a27cbebb-073e-49f9-8337-96b72033f9c0/4-4.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/0a1dc1b9-cc0c-4d6c-a1b1-6ddb738bf2f4/4-8.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/6a322360-1051-47bd-888c-192c1dab8de6/4-9.jpg"
          ],
          "role": "ground",
          "file": "assets/stages-rising-20261214/mgr_wm_reception/planes-v1.png",
          "sha256": "18039c53903885cc758cb18bc835760c002fbdce6abb63b38cb9a9e73bf14e89",
          "bytes": 1277650,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false,
          "nativeContactSourceY": 4
        },
        {
          "id": "near-edge-fragments",
          "sourceRect": {
            "x": 836,
            "y": 474,
            "width": 836,
            "height": 467
          },
          "rect": {
            "x": -248,
            "y": -272.0956937799043,
            "width": 1776,
            "height": 992.0956937799043
          },
          "parallax": 1.12,
          "phase": "foreground",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/a27cbebb-073e-49f9-8337-96b72033f9c0/4-4.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/0a1dc1b9-cc0c-4d6c-a1b1-6ddb738bf2f4/4-8.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/6a322360-1051-47bd-888c-192c1dab8de6/4-9.jpg"
          ],
          "role": "foreground",
          "file": "assets/stages-rising-20261214/mgr_wm_reception/planes-v1.png",
          "sha256": "18039c53903885cc758cb18bc835760c002fbdce6abb63b38cb9a9e73bf14e89",
          "bytes": 1277650,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        }
      ],
      "fillColor": "#20282d",
      "opaqueBackingColor": "#20282d",
      "opaqueBackingReviewed": true,
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 4,
        "nativeGroundAtlasY": 818,
        "sourceRectAtlas": true,
        "nativePixelScaleByLayer": {
          "interior-backdrop": 2.0574162679425836,
          "reception-architecture": 1.72,
          "fighting-floor": 2.0574162679425836,
          "near-edge-fragments": 2.124401913875598
        },
        "pixelsEdited": false
      },
      "renderHints": {
        "coreGroundY": 578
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
        "enabled": false,
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgr_wm_reception",
        "name": "World Marshal — réception",
        "ep": "REVENGEANCE",
        "family": "industrial",
        "sky": [
          "#171e23",
          "#3a454c",
          "#8cabb7"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgr_wm_reception",
        "episodeId": "mgr",
        "name": "World Marshal — réception",
        "template": "hangar",
        "theme": "mgr",
        "status": "playable-native-art",
        "artStatus": "reviewed-layers",
        "sourceStatus": "documented-2d-visual-adaptation",
        "notes": "Vue dirigée vers la réception R-04, reconnaissable au globe bleu et au comptoir courbe. Ce cadrage ne représente pas le côté entrée où les Hammerheads sont suspendus. Adaptation latérale documentée, topographie non certifiée."
      }
    },
    {
      "id": "mgr_pakistan_airfield_apron",
      "name": "Pakistan — aire des hangars",
      "incarnation": "Metal Gear Rising: Revengeance (2013), R-07, Pakistan airfield apron",
      "approved": true,
      "candidateOnly": false,
      "review": {
        "status": "accepted_closest",
        "absolute1to1Certified": false,
        "referenceGeometryValidated": false,
        "visualReferenceCompared": true,
        "notes": "R-07, aire des hangars tournée vers la tour de contrôle. Architecture et relief comparés à la vue du jeu et matière du sol à la capture de hangar. La position de la bande de combat est une adaptation latérale, sans certification topographique. Tour haute au fût rectangulaire clair, contreventement diagonal, bande rouge et cabine vitrée saillante. Radôme/disque et antennes supérieures, bâtiment bas beige et toit de hangar cintré. Avions de transport stationnés, relief rocheux aride et lumière diurne pâle. Dalles de béton et petit fragment de bâti de maintenance vert issus des matières observées. La capture générale est une vue en surplomb ; la disposition latérale est reconstruite et non mesurée. Le foreground et la bande continue de combat sont adaptés à CQC. Le nom précise aire des hangars ; l’ancien candidat P63 représentant une porte extérieure différente n’est pas utilisé comme preuve. Tour conservée entière par architecture échelle1.3, base418 alignée558. Les 2px gauches du plan architecture/avant-plan sont exclus pour supprimer une couture de cellule. Sol contact y840, sourceRect836. Les fausses couleurs visibles dans certaines prévisualisations brutes sont des pixels alpha1, pas un fond peint ; contrôle canvas runtime requis. Atlas natif conservé sans retouche de pixels ; quatre rectangles indépendants, proportions natives conservées, sol ancré à y=568. Avant-plan élargi proportionnellement à 1776 pixels, x = -248, en conservant sa base verticale : les caméras ±220 à profondeur 1,12 restent couvertes, sans terminaison du plan dans la vue. PNG et rectangles source inchangés. Nouvelle vérification du catalogue corrigé en attente.",
        "reviewer": "2026-12-14 original capture comparison and Chromium 158 production-renderer review: all three stages at cameras 0 and ±220, floor contact and actual Raiden/Sam sprites; no missing images or browser errors. Evidence: docs/cqc-reprise/2026-12-14/rising/checks/browser-report.json",
        "runtimeIntegrationValidated": true
      },
      "references": [
        {
          "url": "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/c4f6bde6-82be-4116-b317-2d3d9b2466bd/255.jpg",
          "page": "https://www.toplevelcanon.com/reviews/e4vs2rqzjptw3ry61my4p7gg0nmlj3",
          "sha256": "3ff6bcfedfb8806d491997fca65bd033825a3387e4d9b0e1a82da4ad59a76b2b",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013)",
          "source": "Original game screenshot hosted in a public review; host is not the publisher",
          "file": "assets/stages-rising-20261214/mgr_pakistan_airfield_apron/references/pakistan-overlook-gameplay.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": true
        },
        {
          "url": "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/3ffea882-5acf-417e-bffa-d17d23c56ab8/258.jpg",
          "page": "https://www.toplevelcanon.com/reviews/e4vs2rqzjptw3ry61my4p7gg0nmlj3",
          "sha256": "3c69e605c405c9642bd7cd6938eb692419b0fc65327790b7f0c8cb0239791053",
          "sourceType": "original_game_capture",
          "incarnation": "Metal Gear Rising: Revengeance (2013)",
          "source": "Original game screenshot hosted in a public review; host is not the publisher",
          "file": "assets/stages-rising-20261214/mgr_pakistan_airfield_apron/references/pakistan-hangar-approach.jpg",
          "viewed": true,
          "exactHardwareCertified": false,
          "usedForGeneration": true
        }
      ],
      "targetCoreIDs": [
        "mgr_pakistan_airfield_apron"
      ],
      "targetEpisodeIDs": [
        "mgr_pakistan_airfield_apron"
      ],
      "layers": [
        {
          "id": "mountains-sky",
          "sourceRect": {
            "x": 0,
            "y": 0,
            "width": 836,
            "height": 470
          },
          "rect": {
            "x": -220,
            "y": -193.2440191387559,
            "width": 1720,
            "height": 966.9856459330143
          },
          "parallax": 0,
          "phase": "background",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/c4f6bde6-82be-4116-b317-2d3d9b2466bd/255.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/3ffea882-5acf-417e-bffa-d17d23c56ab8/258.jpg"
          ],
          "role": "sky",
          "file": "assets/stages-rising-20261214/mgr_pakistan_airfield_apron/planes-v1.png",
          "sha256": "2bd20fde09edd65ca14b90259217101203b7f3d0e43b45aa8375a13033380368",
          "bytes": 1200543,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        },
        {
          "id": "airfield-architecture",
          "sourceRect": {
            "x": 838,
            "y": 0,
            "width": 834,
            "height": 422
          },
          "rect": {
            "x": 97.89999999999998,
            "y": 14.600000000000023,
            "width": 1084.2,
            "height": 548.6
          },
          "parallax": 0.34,
          "phase": "background",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/c4f6bde6-82be-4116-b317-2d3d9b2466bd/255.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/3ffea882-5acf-417e-bffa-d17d23c56ab8/258.jpg"
          ],
          "role": "architecture",
          "file": "assets/stages-rising-20261214/mgr_pakistan_airfield_apron/planes-v1.png",
          "sha256": "2bd20fde09edd65ca14b90259217101203b7f3d0e43b45aa8375a13033380368",
          "bytes": 1200543,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        },
        {
          "id": "fighting-floor",
          "sourceRect": {
            "x": 0,
            "y": 836,
            "width": 836,
            "height": 105
          },
          "rect": {
            "x": -220,
            "y": 559.7703349282297,
            "width": 1720,
            "height": 216.02870813397126
          },
          "parallax": 1,
          "phase": "background",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/c4f6bde6-82be-4116-b317-2d3d9b2466bd/255.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/3ffea882-5acf-417e-bffa-d17d23c56ab8/258.jpg"
          ],
          "role": "ground",
          "file": "assets/stages-rising-20261214/mgr_pakistan_airfield_apron/planes-v1.png",
          "sha256": "2bd20fde09edd65ca14b90259217101203b7f3d0e43b45aa8375a13033380368",
          "bytes": 1200543,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false,
          "nativeContactSourceY": 4
        },
        {
          "id": "near-maintenance-edge",
          "sourceRect": {
            "x": 838,
            "y": 474,
            "width": 834,
            "height": 467
          },
          "rect": {
            "x": -248,
            "y": -218.67577708168392,
            "width": 1776,
            "height": 994.4748201438849
          },
          "parallax": 1.12,
          "phase": "foreground",
          "referenceURLs": [
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/c4f6bde6-82be-4116-b317-2d3d9b2466bd/255.jpg",
            "https://images.squarespace-cdn.com/content/v1/5e6c6d81898be713ac68c06e/3ffea882-5acf-417e-bffa-d17d23c56ab8/258.jpg"
          ],
          "role": "foreground",
          "file": "assets/stages-rising-20261214/mgr_pakistan_airfield_apron/planes-v1.png",
          "sha256": "2bd20fde09edd65ca14b90259217101203b7f3d0e43b45aa8375a13033380368",
          "bytes": 1200543,
          "width": 1672,
          "height": 941,
          "transparent": true,
          "pixelsEdited": false
        }
      ],
      "fillColor": "#b3b0aa",
      "opaqueBackingColor": "#b3b0aa",
      "opaqueBackingReviewed": true,
      "registration": {
        "groundY": 568,
        "markersReviewed": true,
        "nativeGroundSourceY": 4,
        "nativeGroundAtlasY": 840,
        "sourceRectAtlas": true,
        "nativePixelScaleByLayer": {
          "mountains-sky": 2.0574162679425836,
          "airfield-architecture": 1.3,
          "fighting-floor": 2.0574162679425836,
          "near-maintenance-edge": 2.129496402877698
        },
        "pixelsEdited": false
      },
      "renderHints": {
        "coreGroundY": 578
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
        "enabled": false,
        "sourceCanonicalTiming": false
      },
      "legacyVisualDefinition": {
        "id": "mgr_pakistan_airfield_apron",
        "name": "Pakistan — aire des hangars",
        "ep": "REVENGEANCE",
        "family": "industrial",
        "sky": [
          "#d9e3eb",
          "#afb5b9",
          "#8e8072"
        ],
        "weather": "none",
        "props": []
      },
      "coreVisualDefinition": {
        "id": "mgr_pakistan_airfield_apron",
        "episodeId": "mgr",
        "name": "Pakistan — aire des hangars",
        "template": "desert",
        "theme": "mgr",
        "status": "playable-native-art",
        "artStatus": "reviewed-layers",
        "sourceStatus": "documented-2d-visual-adaptation",
        "notes": "R-07, aire des hangars tournée vers la tour de contrôle. Architecture et relief comparés à la vue du jeu et matière du sol à la capture de hangar. La position de la bande de combat est une adaptation latérale, sans certification topographique."
      }
    }
  ]
};
 const previous=root.CQC_STAGE_LAYER_DATA||{stages:[]};
 const known=new Map((previous.stages||[]).map(stage=>[stage.id,stage]));
 const fresh=[];
 for(const stage of addition.stages){
  if(known.has(stage.id)){
   if(JSON.stringify(known.get(stage.id))!==JSON.stringify(stage))throw Error('Conflicting Rising native stage: '+stage.id);
  }else{fresh.push(stage);known.set(stage.id,stage);}
 }
 root.CQC_STAGE_LAYER_DATA={...previous,stages:[...(previous.stages||[]),...fresh]};
 if(fresh.length&&root.CQC_STAGE_LAYER_ENGINE?.createRenderer)
  root.CQC_STAGE_LAYERS=root.CQC_STAGE_LAYER_ENGINE.createRenderer(root.CQC_STAGE_LAYER_DATA);
 root.CQC_RISING_STAGE_COMPLETION=Object.freeze(addition);
})(typeof globalThis==='object'?globalThis:this);
