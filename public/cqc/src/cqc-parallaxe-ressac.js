/* Station Méridien. Each side is drawn separately, including the optic,
   armband, transponder and aiming hand. Never mirror the character. */
(function(root){
  'use strict';
  const uid='oc__parallaxe',id='ressac',family='alternate';
  const wardrobe=root.CQC_PASS19_COSTUMES;
  if(wardrobe.optionFor(uid,id))return;
  const pages={
    prise:{file:'assets/ressac/prise.png',sha256:'0cb0e5af7a026d763084408e2311daaffaf8cca039d0991ecfe6c72ae7974249',height:352,
      cells:[[73,23,200,284,183],[359,48,393,259,504],[882,25,189,283,978],[1153,48,368,259,1388],
        [19,339,352,307,157],[388,341,315,306,583],[788,344,388,302,1005],[1218,342,303,302,1330],
        [49,676,180,335,127],[332,681,391,330,495],[869,682,184,328,971],[1156,681,354,328,1363]]},
    capteur:{file:'assets/ressac/capteur.png',sha256:'bf9fb118f5b51d41c104f2c3d23a78e2872b0769fdc8699dbfbbc9621d5977b2',height:346,
      cells:[[77,21,285,282,238],[436,5,245,299,554],[831,19,287,284,963],[1209,6,260,297,1323],
        [83,311,244,354,189],[445,311,237,354,542],[846,311,244,355,992],[1209,313,245,353,1337],
        [80,681,246,342,189],[450,670,232,353,552],[849,683,258,340,994],[1220,668,232,355,1345]]},
    affut:{file:'assets/ressac/affut.png',sha256:'e5d48a9167ad84a9ba42c19bbbe2f415cbfd9aecd54c6db2a0cf200d7e8e08a0',height:318,
      muzzles:[[308.5,412.91,-0.0096],[670.5,387.25,-0.0831],[844.5,413.53,0.0175],[1249.5,386.35,-0.1472]],
      cells:[[65,7,247,323,187],[428,25,246,305,543],[841,7,249,323,970],[1246,30,247,300,1376],
        [33,345,279,311,159],[425,343,263,313,542],[841,346,277,311,993],[1246,346,260,310,1387],
        [37,673,251,341,157],[419,669,263,345,546],[853,673,264,341,992],[1242,671,253,343,1371]]},
    appuis:{file:'assets/ressac/appuis.png',sha256:'5ba44746568f75de53641cf528795f579a80f17d6007cba8b1d0c9df5cad854d',height:648,
      cells:[[117,11,401,650,282],[708,13,386,648,950],[52,768,462,473,291.881988],[683,767,512,471,906.118012]]},
    droite:{file:'assets/ressac/droite.png',sha256:'da70c626c3ba3d7a0eb23cbf39f0c5c3664455a5d810d92c18a4c501f7875e5b',height:495,
      cells:[[70,5,257,499,186],[423,6,310,495,565],[861,4,193,499,958],[1171,11,355,487,1334],[21,522,323,495,176],[406,623,304,387,540],[778,523,349,494,945],[1197,520,298,497,1340]]},
    gauche:{file:'assets/ressac/gauche.png',sha256:'aa86dea6b00bf1c25addb20bec38c6c259186629a409104605611c631e7af221',height:491,
      cells:[[72,7,255,495,206],[416,8,334,493,589],[892,8,179,495,983],[1160,10,363,489,1357],[58,526,314,490,216],[422,623,291,387,578],[790,527,340,489,969],[1168,520,302,495,1337]]},
    signal:{file:'assets/ressac/signal.png',sha256:'038e0daaf35b874586362d5a491725932e5d2173bb4b34ec551a5566b54baae9',height:548,
      cells:[[106,21,274,433,205],[647,21,267,431,819],[75,525,359,557,219],[590,524,361,558,804],[15,1277,490,155,241],[521,1277,491,156,782]]},
    balise:{file:'assets/ressac/balise.png',sha256:'a501f8e8154a182f295806c3e4e1aabfcd03aa8c466e96e17b6df4fd87e46fe3',height:495,
      muzzles:[[405,114.5],[620,114.5]],
      cells:[[23,20,386,494,186],[617,20,383,494,838],[9,625,488,317,166],[530,625,485,317,859],[17,1137,404,348,155.409938],[594,1137,413,348,858.590062]]},
    direct:{file:'assets/ressac/direct.png',sha256:'eb883c5b8edb97fadfcda2ff28bc8095e732198517c8fa63cceb9f3cb26b7f5a',height:538,
      cells:[[20,11,411,491,222],[519,14,433,488,732],[1032,13,447,490,1245],
        [54,520,444,495,283],[548,521,465,493,798],[1062,522,460,493,1307]]},
    coude:{file:'assets/ressac/coude.png',sha256:'8ea096b4ce9d1853c1402dba8aca044f8759dcf6be108205245a37a37fa11c52',height:528,
      cells:[[25,16,440,483,243],[526,12,449,485,755],[1036,9,473,489,1269],
        [41,529,462,490,272],[545,526,434,492,766],[1029,523,492,496,1277]]},
    contact:{file:'assets/ressac/contact.png',sha256:'fc1b347d7a244a57bc938e7316140a98eff4a3002c5f2c1df0125988b8c7ec31',height:508,
      cells:[[12,33,487,459,218],[525,34,486,458,805],[12,565,477,380,191],[531,568,480,377,832],[112,980,295,546,252],[617,980,295,546,772]]}
  };
  const sources=[{url:'https://github.com/darknigthmare/shadow-codec-ops/blob/ac0dffe7c249f7783013c2061570abb933cc38be/public/cqc/originals/parallaxe/PROFILE.json',
    scope:'Station Méridien, optique amovible gauche et terminal de terrain'}];
  const design={originalDesign:true,canonicalAppearanceAttested:false,sourceUID:uid};
  const review={reviewer:'CQC · Ressac · contrôle des deux orientations',reviewedAt:'2026-12-29'};
  const sprite={
    uid,name:'PARALLAXE',game:'CQC · Station Méridien',incarnation:'Parallaxe · Ressac',
    ...root.CQC_PARALLAXE_ACTIONS(uid,pages),
    costumeConcept:{schema:'cqc.costume-design/1',family,...design},
    review:{...review,status:'approved',sourceKind:'original-character',sources,
      checks:{identity:true,costume:true,equipment:true,anatomicalSides:true,singleFigure:true,transparentBackground:true},
      limits:['Chaque côté compte 43 dessins. Quatre servent à la marche. Les dix techniques utilisent aussi des transitions communes.']}
  };
  wardrobe.registerBatch([{uid,option:{id,label:'Ressac · Essais en mer',family,sprite,
    provenance:{kind:'original-character-costume',...design,sources},
    assetReview:{...review,status:'verified',independentArt:true}}}]);
})(globalThis);
