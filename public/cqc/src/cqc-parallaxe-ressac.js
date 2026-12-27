/* Station Méridien. Each side is drawn separately, including the optic,
   armband, transponder and aiming hand. Never mirror the character. */
(function(root){
  'use strict';
  const uid='oc__parallaxe',id='ressac',family='alternate';
  const wardrobe=root.CQC_PASS19_COSTUMES;
  if(wardrobe.optionFor(uid,id))return;
  const pages={
    appuis:['assets/ressac/appuis.png','5ba44746568f75de53641cf528795f579a80f17d6007cba8b1d0c9df5cad854d',648],
    droite:['assets/ressac/droite.png','da70c626c3ba3d7a0eb23cbf39f0c5c3664455a5d810d92c18a4c501f7875e5b',495],
    gauche:['assets/ressac/gauche.png','aa86dea6b00bf1c25addb20bec38c6c259186629a409104605611c631e7af221',491],
    signal:['assets/ressac/signal.png','038e0daaf35b874586362d5a491725932e5d2173bb4b34ec551a5566b54baae9',548],
    balise:['assets/ressac/balise.png','a501f8e8154a182f295806c3e4e1aabfcd03aa8c466e96e17b6df4fd87e46fe3',495],
    contact:['assets/ressac/contact.png','fc1b347d7a244a57bc938e7316140a98eff4a3002c5f2c1df0125988b8c7ec31',508]
  };
  const heights={},regions=[],sides={};
  // Measured sole line and pelvis anchor in sheet coordinates. Crouch and
  // knockdown must keep their page's standing scale instead of filling the box.
  function moves(face){
    const front=face===1;
    function frame(name,x,y,w,h,bodyX){
      const [file,sha256,height]=pages[name];
      heights[file]=height;
      const rect=[x,y,w,h];
      regions.push({file,sha256,rect,face});
      return {file,sha256,rect,pivot:[(bodyX-x)/w,1-2/h],previewDatumX:bodyX-x};
    }
    const a=front?'droite':'gauche';
    const [idle,start,pass,end,guard,crouch,elbow,hit]=(front?[
      [70,5,257,499,186],[423,6,310,495,565],[861,4,193,499,958],[1171,11,355,487,1334],
      [21,522,323,495,176],[406,623,304,387,540],[778,523,349,494,945],[1197,520,298,497,1340]
    ]:[
      [72,7,255,495,206],[416,8,334,493,589],[892,8,179,495,983],[1160,10,363,489,1357],
      [58,526,314,490,216],[422,623,291,387,578],[790,527,340,489,969],[1168,520,302,495,1337]
    ]).map(args=>frame(a,...args));
    const lift=front?frame('appuis',117,11,401,650,282):frame('appuis',708,13,386,648,950);
    // Short and long placements use different reaches. Keep the beacon over
    // the floor socket at 72 and 120 world units without changing hitboxes.
    const short=front?frame('appuis',52,768,462,473,292):frame('appuis',683,767,512,471,907);
    const jump=front?frame('signal',106,21,274,433,205):frame('signal',647,21,267,431,819);
    const optic=front?frame('signal',75,525,359,557,219):frame('signal',590,524,361,558,804);
    const down=front?frame('signal',15,1277,490,155,241):frame('signal',521,1277,491,156,782);
    const aim=front?frame('balise',23,20,386,494,186):frame('balise',617,20,383,494,838);
    // Barrel tip measured on the active source, before world scaling.
    const [x,y,w,h]=aim.rect;
    sides[front?'right':'left']={carbine:{file:aim.file,sourceSHA256:aim.sha256,
      rect:aim.rect,pivot:aim.pivot,frameFraction:[((front?405:620)-x)/w,(114.5-y)/h]}};
    const low=front?frame('balise',9,625,488,317,166):frame('balise',530,625,485,317,859);
    const deploy=front?frame('balise',17,1137,404,348,157):frame('balise',594,1137,413,348,866);
    const punch=front?frame('contact',12,33,487,459,218):frame('contact',525,34,486,458,805);
    const grab=front?frame('contact',12,565,477,380,191):frame('contact',531,568,480,377,832);
    const trigger=front?frame('contact',112,980,295,546,252):frame('contact',617,980,295,546,772);
    const pose=f=>({frames:[f],fps:0,loop:true});
    const clip=(...frames)=>({frames,fps:13,loop:false});
    return {
      idle:pose(idle),guard:pose(guard),crouch:pose(crouch),hit:pose(hit),ko:pose(down),jump:pose(jump),
      walk:{frames:[start,pass,end,lift],fps:8,loop:true},
      attack:clip(guard,punch,idle),heavy:clip(start,elbow,guard),low:clip(crouch,low,deploy),
      throw:clip(guard,grab,crouch),deploy:clip(crouch,short,trigger),
      reload:clip(optic,trigger,guard),shoot:clip(guard,aim,guard),roll:clip(crouch,pass,guard),
      charge:clip(optic,deploy,trigger),optic:clip(trigger,optic,idle)
    };
  }
  const actionMap={light:'attack',heavy:'heavy',low:'low',throw:'throw',special:'deploy',
    specialDown:'reload',specialForward:'shoot',specialBack:'roll',super:'charge',utility:'optic'};
  const phaseMap={};
  for(const name of Object.values(actionMap))phaseMap[name]={startup:[0],active:[1],recovery:[2]};
  const sources=[{url:'https://github.com/darknigthmare/shadow-codec-ops/blob/ac0dffe7c249f7783013c2061570abb933cc38be/public/cqc/originals/parallaxe/PROFILE.json',
    scope:'Station Méridien, optique amovible gauche et terminal de terrain'}];
  const design={originalDesign:true,canonicalAppearanceAttested:false,sourceUID:uid};
  const review={reviewer:'CQC · Ressac · contrôle des deux orientations',reviewedAt:'2026-12-27'};
  const sprite={
    uid,name:'PARALLAXE',game:'CQC · Station Méridien',incarnation:'Parallaxe · Ressac',
    coverage:'action-frames',displayHeight:230,baseFrameHeight:495,facing:1,mirror:false,
    renderStyle:'painted',fallbackMissingActions:false,sourceFrameHeights:heights,
    costumeConcept:{schema:'cqc.costume-design/1',family,...design},
    review:{...review,status:'approved',sourceKind:'original-character',sources,
      checks:{identity:true,costume:true,equipment:true,anatomicalSides:true,singleFigure:true,transparentBackground:true},
      limits:['Quatre dessins de marche par direction. Les dix gestes réemploient leurs poses de transition.']},
    actions:moves(1),oppositeActions:moves(-1),actionMap,phaseMap,
    nativeAttachments:{sides},
    nativeDirectionRegions:{schema:'cqc.native-direction-regions/1',uid,regions}
  };
  wardrobe.registerBatch([{uid,option:{id,label:'Ressac · Essais en mer',family,sprite,
    provenance:{kind:'original-character-costume',...design,sources},
    assetReview:{...review,status:'verified',independentArt:true}}}]);
})(globalThis);
