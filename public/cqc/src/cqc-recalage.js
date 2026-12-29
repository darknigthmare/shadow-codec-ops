/* A source can place its pivot beneath a toe, a fallen knee or the end
 * of an outstretched limb. Register the body when the next drawing has
 * a different support. The original source and its dimensions are shared.
 * Only these exact transient exposures can borrow a horizontal datum. */
(function(root){
  'use strict';
  const pages=new Map(),cache=new WeakMap(),strides=new Map();
  function install(sheets){
    // Sheet, source rectangle, fighters, costume, clip, facing (0 for
    // both), authored pivot x, general correction, optional correction
    // for a hit from rest. All pivots are normalized. A null keeps the
    // source anchor during a moving contact.
    for(const [sha,...rows]of sheets){
      pages.set(sha,rows);
      for(const row of rows)if(row[6]==='walk')for(const uid of row[4]){
        if(!strides.has(uid))strides.set(uid,new Set());
        strides.get(uid).add(row[5]);
      }
    }
  }
  function locate(frame){
    if(cache.has(frame))return cache.get(frame);
    const [x,y,w,h]=frame.rect;
    const row=pages.get(frame.sha256)?.find(r=>r[0]===x&&r[1]===y&&r[2]===w&&r[3]===h&&
      Math.abs(frame.pivot[0]-r[8])<1e-7);
    const pivot=row&&{row,
      frame:row[9]===null?frame:{...frame,pivot:[row[9],frame.pivot[1]]},
      rest:row[10]&&{...frame,pivot:[row[10],frame.pivot[1]]}};
    cache.set(frame,pivot);
    return pivot;
  }
  // A stride can be entered or released in the air. Transfer the load
  // on the 19 flight exposures, without stepping either foot along the
  // floor. A turn at unchanged speed keeps the same support.
  // At least six exposures for a full transfer. An early change has
  // room to ease in and out. A change in the last few ticks is bounded:
  // do not fling the body across the stance to meet a late input.
  const finalBeat=19,range=108,limit=18;
  function follow(arc,p){
    if(arc.beat===undefined){
      if(!strides.get(p.f?.uid)?.has(p.f.costume||'original')){arc.beat=null;return;}
      arc.beat=1;
      arc.weight=arc.still?range:0;
      return;
    }
    if(!arc.beat)return;
    const jump=root.CQC_ENVOL?.sample(p.f.uid,{jump:true,airSpeed:12.6,airVelocity:p.vy},p.face);
    if(!jump||jump.at<=arc.beat)return;
    const end=Math.abs(p.vx)<=.5?range:0;
    if(arc.goal!==end){
      arc.goal=end;
      arc.start=arc.weight;
      arc.shift=arc.beat;
    }
    arc.beat=jump.at;
    if(arc.weight===end)return;
    const span=Math.abs(end-arc.start),ticks=Math.max(finalBeat-arc.shift,Math.ceil(span/limit));
    const u=Math.min(1,(arc.beat-arc.shift)/ticks);
    const ease=Math.min(1,2*(limit*ticks/span-1));
    const v=u+ease*(u*u*(3-2*u)-u);
    arc.weight=Math.round(arc.start+(end-arc.start)*v);
  }
  function carry(mark,frame,weight){
    if(!(weight>0&&weight<range))return mark.frame;
    const steps=mark.steps||(mark.steps=[]);
    if(steps[weight])return steps[weight];
    const blend=weight/range;
    const [x,y]=frame.pivot;
    const pivot=[x+(mark.row[9]-x)*blend,y];
    return steps[weight]={...frame,pivot};
  }
  function align(selected,fighter,face,pose,air,step){
    const source=pose.nativeSpriteMotion?.source;
    if((source!=='engine-versus-owner'&&source!=='codex')||
       pose.reducedMotion||pose.motion===false||pose.ko||pose.getup||pose.ritual||
       pose.guard||pose.crouch||pose.defense||pose.attack||pose.animationActive||pose.moveSlot)return selected;
    const hit=pose.hit&&pose.impact&&selected.action==='hit';
    const weight=source==='codex'&&pose.codexJump?range:pose.stepWeight??(pose.fromRest?range:0);
    if(!hit&&(!air||!pose.jump||pose.hit||
       (step?!weight:selected.action!=='jump')))return selected;
    const mark=locate(selected.frame);
    if(!mark)return selected;
    const {row}=mark;
    if(!row[4].includes(fighter.uid)||row[5]!==(fighter.costume||'original')||
       row[6]!==selected.action||row[7]&&row[7]!==face)return selected;
    const still=hit&&mark.rest&&(pose.hitFromRest||source==='codex');
    const frame=still?mark.rest:step?carry(mark,selected.frame,weight):mark.frame;
    return frame===selected.frame?selected:{...selected,frame};
  }
  root.CQC_RECALAGE=Object.freeze({follow,align});
  install([
    ["015d912d4c4d44c1f74d33bb4f3d7c97fadc43458593eac7346ae642a6c2ee70",[436,852,227,219,["completion__gary_murray"],"original","hit",1,0.226872,0.42731278]],
    ["02e4d2f0a947cd843c126b0264a566caa327b364e8c05c1995409d73e5ccddc3",[367,926,243,281,["archive__vince"],"original","hit",1,0.1893,0.42798354]],
    ["03efe279f54efc3bcdb5008e45e6c661cab6d7bbe94b6e1c23f609d11d55d52c",[625,898,355,376,["roster50__paramedic_mgs3"],"retro-msx","hit",-1,0.32394366,0.51267606]],
    ["0566fcf9487d653d6c61b99dc0609bb5a167aefa13fac1a2518559d8c270235b",[949,280,167,221,["core__ocelot_mgs2"],"cyborg","hit",1,0.18743831,0.4011976]],
    ["093ca7906f4d3962d091aeb24e4789e13710dd0346ed1ea62d7372515883ccfb",[527,532,413,462,["completion44__wanderer_bomber_44"],"oc-furry-archive","hit",0,0.56658596,0.3874092]],
    ["0b44ffd2b6b8bb913d23df961404320c8fcb0fe30ff246861cbc0ef68a115122",[346,966,239,259,["archive__goodluck"],"original","hit",-1,0.895397,0.64016736]],
    ["0c0d6678a6c0c9423c2f253bd91af8ca4cce9ba75b84e3a424f7ac8c4a7ce464",[369,959,238,272,["npc53__sigint_mpo"],"original","hit",-1,0.905462,0.62184874]],
    ["0e4ee65938bceb787b16e5b06356d97f58f816e4619488022da2a07fb746ea8f",[359,979,250,254,["npc53__venus_mpo"],"original","hit",-1,0.912,0.572]],
    ["0f3a5ab6e94b946332ca37001441fb0597832078a7c92a364dbe6752adeebe7a",[318,949,271,287,["core__ocelot_mgs1"],"tuxedo","hit",-1,0.82841308,0.60885609]],
    ["1202463903d66d20a89713e71d3a8d26ac9ae9ff4390752c50fef381ca359879",[374,946,235,283,["core__bigboss_mg1"],"original","hit",-1,0.817021,0.47234043]],
    ["134d2f8b8f9bd65f6804ba26f9a3d4309b785b41ef00008972776aad89c5821b",[375,337,252,288,["core__solid"],"nextgen","jump",-1,0.795635,0.53968254]],
    ["14739e116b9c517f3a31a278b86e95552a65027c878742868a21dec60ac2a259",[344,946,244,266,["archive__scott_dolph"],"original","hit",-1,0.872951,0.58606557]],
    ["15a6780e376a4f2b4ee5a0261f3a2295fa4aa3959dc4022f8d047bb8da0ecb44",[355,974,230,257,["archive__johnny_mgs1"],"original","hit",1,0.228261,0.43913043]],
    ["15baaeb09143034cd4954b1ae567f391bac6d418c7d28aaa6f334699a18f0fd8",[592,522,381,445,["pass19__raptor_mgr"],"oc-tuxedo-archive","hit",0,0.50131234,0.42257218]],
    ["19da4f89356708230a705460141466131666274e5ae463cbb0eb32fe08901a2c",[344,969,235,236,["roster51__johnny_tts"],"original","hit",-1,0.908511,0.6212766]],
    ["1d74ee3db203daa381aa2d6ed2bbadbb98b499dae13946ad7799217a7a715355",[526,588,454,309,["pass19__big_mouth_survive"],"oc-cyborg-archive","hit",0,0.5969163,0.55726872]],
    ["1dc18a9b75d24d8352a5c385d20d5947738564bb916cf4298f44f54286f8a1c3",[346,939,255,282,["npc53__old_snake_mpo_plus"],"original","hit",-1,0.837255,0.63137255]],
    ["1f756a76e71e264f0483729a6d5cebcd880fec89912c3249003e6ce4b5efc9b2",[376,948,202,270,["roster50__huey_mgsv"],"original","hit",-1,0.80198,0.59405941]],
    ["203c72cd70275c5cd0ad3ff630c6989d9288df5ee6393fc2aed7773a7194ccc9",[422,758,315,248,["core__solid"],"metalgear","hit",-1,0.83174603,0.66031746]],
    ["21c26e3a1e144498676adf70a499a00fa20d70c81fa7b97b468e3add609ac83d",[526,513,463,441,["roster50__meiling_gb"],"oc-metalgear-archive","hit",0,0.587473,0.43412527]],
    ["21d8102d42dcf93f212e6f0ab1ce71eda95a703e9fbf13089689d532249436af",[396,929,230,230,["archive__big_mama"],"original","hit",1,0.169565,0.38695652]],
    ["26efc2fb8e216de70e047ab4e3346aa4243e9836c6b73ab7f01e58c836ea3352",[310,1022,302,215,["roster50__nmani_mgr"],"original","hit",1,0.690397,0.54635762]],
    ["2bcfea389661b7a5e4f3a63ad3b6d9a29c44c51088ad954b6e897b89623c065b",[479,792,206,214,["archive__koppelthorn"],"original","hit",1,0.213592,0.44174757]],
    ["2c93d781139ff29258d295521e01bfd6503c6daea93f23efdd0c6dd671041168",[31,77,459,347,["roster51__grayfox_tts"],"oc-metalgear-archive","walk",0,0.42701525,0.63398693]],
    ["2ccac9701951197219958e17aaeb5fb1f9139a5f4c4629dea05f27c5b4d20790",[343,946,247,286,["roster50__johnny_sr_mgs3"],"original","hit",-1,0.906883,0.52631579]],
    ["2f272b65ec4e979f53600df7777c734bd35ee5abd5940a47c8208d862ccb22ff",[364,946,223,249,["core__sundowner"],"original","hit",1,0.206278,0.39910314]],
    ["318192bac8ce515aa6a49ec7e6c5baa54be8ad91d383b2b27a779efefaba007a",[32,63,497,374,["core__khamsin"],"dite-archive","walk",0,0.39637827,0.53923541]],
    ["33a4dac86de5cee36284fc315c95633d74b56b457ad287bd772eb2b2e8198d7d",[553,516,461,463,["roster50__johnson_mgs2"],"oc-metalgear-archive","hit",0,0.3340564,0.46203905]],
    ["34ad357dd428807468f0d2feb335862a28f2d4d63a4dfccbc0a2912c368745d8",[371,963,221,260,["archive__holly_white"],"original","hit",-1,0.794118,0.53393665]],
    ["358d291609e50e584b8b2799b7a235f59776661b46658ae435fe5b47a16e4647",[432,861,214,229,["archive__decoy","roster51__decoy_tts"],"original","hit",1,0.186916,0.41588785]],
    ["35c689862af37b70d1e8b7b9d5461c12e81fab8bfa63ce019bb8f1a566b50764",[405,862,211,243,["archive__dan_survive"],"original","hit",-1,0.85782,0.64454976]],
    ["3ac3bc8b9d02a542a02d640ea46dc04800274d4ab03c4c6068ff8e2b2cc1d57c",[386,863,238,246,["completion__ocelot_mpo"],"original","hit",-1,0.892857,0.64705882]],
    ["3aef959ff3e8511ebd9b97cac936e190c79f42bbd427769bda9497df70d542fd",[576,520,365,479,["pass19__wanderer_survive"],"oc-furry-archive","hit",0,0.50410959,0.38630137]],
    ["3b143b1d85dc9b5d9216b7d4813d4b102e0349a0dae18e92b9b9a0d4c67c3e2a",[586,607,332,348,["roster51__grayfox_tts"],"oc-retro-archive","hit",0,0.61445783,0.45180723]],
    ["3c2eb1850ac42053e2e1cdec03079c8d58bd3e3e8e1294daecdc8dc2ff9881f8",[570,537,412,432,["npc53__morpho_gz"],"oc-metalgear-archive","hit",0,0.60194175,0.39563107]],
    ["3dc4d22d1464733ad78577a01a31c03a97278fcbd85be1ca6afa9c7a2fbb2610",[336,958,256,258,["npc53__palitz_gz"],"original","hit",-1,0.8125,0.59765625]],
    ["3df08a310151dcfd9bf2e16197dba6c3e77cf3c5a6da649a22e963d2d3158a21",[1012,728,435,322,["core__raging_raven"],"original","jump",-1,0.82068966,0.43678161],[743,720,304,330,["core__raging_raven"],"original","jump",-1,0.60197368,0.375]],
    ["3f64d75f603a2c1cb1dce6bd2fd3fccc66f8152bb9430ba6be3cf3fa86550bec",[406,901,242,235,["completion44__armored_wanderer_44"],"original","hit",-1,0.890496,0.57438017]],
    ["448e3ad6f245bbb6dc55dc53572c05bebc770652f2abba09d6002c0176759e73",[346,995,225,224,["npc53__msf_medic_gz"],"original","hit",-1,0.862222,0.61777778]],
    ["44eb69007426c95fe9ddbb07cff04712ef69cf6deca81a34dbba7cc453539e9b",[413,285,249,267,["pass19__mastiff_mgr"],"original","jump",-1,0.953815,0.55421687]],
    ["46c09769b16d9e260002d96d8a0cf4a6c1dad767ccd8beb1293967a7538a1ea9",[360,872,304,246,["core__owl"],"original","hit",-1,0.924342,0.67105263]],
    ["48a35b439f971c2b232fdb49ee94a603035388876f032024fbbc8c433da801c2",[349,933,239,274,["roster50__campbell_mgs4"],"original","hit",-1,0.895397,0.67364017]],
    ["4b30a69ab68ef632e7559293c4a2443ff87036342bc897a8fcb230dec69ce258",[400,750,335,254,["pass19__big_mouth_survive"],"original","hit",-1,0.816418,0.67462687,0.47761194]],
    ["4b58a966ff5942db4d9e5dd3dd9fba2cf58c21aaae1aa07a48bf11a66098172a",[37,62,438,392,["npc53__roddy_louiz_acid2"],"oc-metalgear-archive","walk",0,0.61643836,0.37442922],[555,552,452,380,["npc53__roddy_louiz_acid2"],"oc-metalgear-archive","hit",0,0.5,0.38938053]],
    ["4c3498c1077636ae962754e0689a911610ea07fa7ea95c3f1f1bfc87f66a7def",[552,532,398,457,["completion44__wanderer_bomber_44"],"oc-tuxedo-archive","hit",0,0.58040201,0.39698492]],
    ["4d7aeb161457c1b5fbe23977838313138388ad22edb96fa7dbdedac1ee4c961f",[350,956,244,279,["core__armstrong"],"original","hit",-1,0.909836,0.59836066]],
    ["4e4578c916efdb1a774b954bc249ecc94b305da7d575d44c89d80bd9cea428b7",[1065,854,319,254,["core__ocelot_mgs1"],"metalgear","jump",1,0.17554859,0.39184953],[346,848,343,260,["core__ocelot_mgs1"],"metalgear","hit",1,0.15889213,0.47230321]],
    ["4f0dcbd4e9f7cb0bc809651c7a47b320cb773f2e287420b8058536b8b0549f06",[275,851,172,309,["core__meryl_mgs1"],"furry","hit",-1,0.87335454,0.51162791]],
    ["4f88ead16b5503f3b7684dc9414e2be6c223f9bbc3740267b7f33e97711d2837",[405,947,206,228,["npc53__palitz_gz"],"original","hit",1,0.160194,0.40776699]],
    ["5090d3862411297eb5b38c86693809984a8c1cfa151624bed242a0a0d3b275fd",[394,847,255,234,["roster50__mccoy_acid"],"original","hit",1,0.243137,0.51764706]],
    ["5380ed41f1bfd675dc75c013d6f008dd9f41e71064af154976820d39fab86622",[580,562,383,360,["core__bigboss_mg1"],"oc-metalgear-archive","hit",0,0.53524804,0.45953003]],
    ["538c18b63fd7ac8b504871094779ef89afcf88c172686223dba92323dc295d64",[389,926,224,255,["core__volgin"],"original","hit",-1,0.912946,0.58482143]],
    ["5472cc0638cc733b07104217b3a73ae1bb4070eccd75402a9f4e6102f09642d8",[547,549,442,443,["roster50__johnson_mgs2"],"oc-cyborg-archive","hit",0,0.53167421,0.35294118]],
    ["562bfef7e309846e258d6c693f2ea5d3752affd8a20b1dbf3bfb88c83b412084",[421,856,222,259,["npc53__adam_prototype_mgs4"],"original","hit",-1,0.918919,0.63063063]],
    ["56541c92726f15799261aeaf01e21fb4c69ee74bcd0e7d9cf200fbe503bf6352",[554,520,372,477,["core__fury"],"oc-survive-archive","hit",0,0.59946237,0.43010753]],
    ["58aff946009c48d9b4188fd5de0e8d5f3b1d976a2d38554800e57a32d625e2b9",[331,1018,236,221,["core__bigboss_sr"],"original","hit",-1,0.508475,0.64830508]],
    ["59c3b7be632ab6da7bc8627d56412a193748e255e6600ecb08701c3a9bfedc8b",[360,957,238,277,["npc53__vr_otacon_mobile"],"original","hit",-1,0.802521,0.62605042]],
    ["5a6b226ba6f67a4fe9c938b1c1f310009821439b31ab3c75cfd7943149c7fde4",[370,923,220,263,["roster50__otacon_mgs1"],"original","hit",-1,0.9,0.66818182]],
    ["5b74f68f469bff1edd64fa81f4351fb4bfffa8b59ed54f990f8dc8ff82a91796",[383,993,221,244,["core__mistral"],"original","hit",-1,0.739819,0.4841629]],
    ["5b82091656582e687d144996609a090f4be5132a54b1b177c62ff831d676cb7a",[554,534,373,451,["completion44__wanderer_bomber_44"],"oc-cyborg-archive","hit",0,0.5924933,0.43967828]],
    ["5c56ad992507629e9083cc24111600f8629264c8d5c2310b7a08af0c8e785ca7",[342,1038,259,208,["roster50__doktor_mgr"],"original","hit",-1,0.913127,0.70656371]],
    ["5cd0c270c7fdef410b3d5485ac062f84cf2cef0a52e24721b67d127b453f3300",[47,975,257,275,["core__campbell_mpo"],"nextgen","hit",1,0.097276,0.35019455]],
    ["5da5051f9e2f3d8e250d767aa5d38b47fb147b55ea2f5d5ecaeb0455113457dd",[344,986,238,245,["roster50__commander_mobile"],"original","hit",1,0.239496,0.42436975]],
    ["60f9e5f35794b180a978a04dbab362a338e52d94eec9f36cffe34a57f7f4d89e",[1007,938,210,237,["core__null_mpo"],"original","jump",-1,0.707143,0.4952381]],
    ["649733f4c68ec9d6952092a993cc0e9cb05fe354a2d7edce86dff40c1fa9b4c5",[432,913,207,210,["completion44__ocelot_unit_soldier_44"],"original","hit",-1,0.818841,0.62318841]],
    ["65373dbf387c79e43c253387640d49937ddcad9f9ffd99439ccb948b03f7680d",[576,527,374,481,["npc53__dr_clark_mgs1"],"oc-cyborg-archive","hit",0,0.60427807,0.39304813]],
    ["67c04bf894a768335b3228214e03a693fd506c0115eaf9bfe7a4b59e50f52abc",[339,914,278,256,["completion44__wanderer_bomber_44"],"original","hit",1,0.620504,0.5,0.34532374]],
    ["67cbccfe3cc2aea47d742d37b3519a61946cd93489f60277fe70c0161a16496b",[587,565,373,380,["completion__gekko_mgs4"],"oc-tuxedo-archive","hit",0,0.60857909,0.48525469]],
    ["68bb841f4ecb40fbc06d7dcce33270886d2022ec3e0d194ffd10d9245347a1c0",[339,934,286,291,["npc53__bb_acid2"],"original","hit",-1,0.791958,0.54545455]],
    ["6930c49e12b25fa4ae6e79068c7801e64cedd02073092cdda012dbf6e8aa5899",[332,984,260,243,["roster51__dolzaev_mgr"],"original","hit",-1,0.782692,0.46153846]],
    ["69c6a94e4bc234a5a0de069ac198975e1c75702b297ad177623a8b7abd240f71",[357,994,221,241,["npc53__carlos_esmeralda_mgs1"],"original","hit",1,0.165158,0.40723982]],
    ["6b6192c09a3c041ddbabff6aa427d844601341dbc75cc2f3b4e9367b41298502",[412,893,311,208,["completion44__xof_trooper_44"],"original","hit",1,0.72508,0.4340836]],
    ["6be344af8ae4baaa1170eeea2c2334a79c538589311b1cfce367281cecc344e1",[1085,762,344,324,["archive__raging_beauty"],"original","jump",-1,0.9505814,0.64825581],[792,762,225,291,["archive__raging_beauty"],"original","jump",-1,0.68,0.56444444]],
    ["6f2bc6dc5458f232c8ebcb13f4677d0f24ff0b103e53da84a216400946314b16",[405,944,186,235,["archive__haven_trooper"],"original","hit",1,0.629032,0.43548387]],
    ["7108a1630086dc7ec3b13748e8c98037ae0e5222c6823a5ddcf65b681b10ac33",[355,981,271,258,["core__monsoon"],"original","hit",-1,0.809963,0.58671587]],
    ["7221d415c27031e615ab6bb31cc9e7df15886ee4e5464f7b4404ef1ff4bf1b23",[538,568,450,375,["archive__venus_acid2_mobile"],"oc-metalgear-archive","hit",0,0.57555556,0.44222222]],
    ["74463cf74ea25f1cec98e7bd35a3e16b85e0b9caa2f5e66004a312db48c0ca0f",[565,551,432,413,["completion__gekko_mgs4"],"oc-survive-archive","hit",0,0.55324074,0.43518519]],
    ["7456db987a5ec26fff64a0ace7701cfba541b2732a552e8ebd0a36540480d44e",[558,575,403,351,["pass19__frostbite_survive"],"oc-metalgear-archive","hit",0,0.35235732,0.54590571,0.63523573],[63,89,421,350,["pass19__frostbite_survive"],"oc-metalgear-archive","walk",0,0.42042755,0.58669834]],
    ["75daf4d6580902e4082dbbbe32982b718512c5302b91ee4f741d495755188c66",[542,607,447,321,["pass19__big_mouth_survive"],"oc-furry-archive","hit",0,0.62863535,0.57941834]],
    ["787d7edf4628bf6dccdfb097046525b36cc3bdc9cf576b94359847c6ae1b8a9b",[19,9,494,450,["pass19__wanderer_survive"],"oc-metalgear-archive","walk",0,0.46963563,0.33198381]],
    ["7b5067c0bf38a53d769f416f25cbdd2477a293ac333e98d1a0803ba519953c24",[368,981,244,246,["completion44__armored_wanderer_44"],"original","hit",1,0.209016,0.42213115]],
    ["7bc089f503fe039483bdddb413ce14c1cac01283ae226f016eff5cd7f657856c",[426,880,212,214,["npc53__elsie_frances_acid"],"nextgen","hit",-1,0.806604,0.55188679]],
    ["7ca99d3e30eef40649419fa89a5c1d6088799cba88bc3cf029e3f79b9e5c6553",[396,881,229,238,["completion44__gru_heavy_44"],"original","hit",-1,0.862445,0.65502183]],
    ["7ce453f15180758f7380eafeaa1c903404a8f8e8ea52bdda01825511542fde11",[353,1026,234,217,["completion44__gurlukovich_merc_44"],"original","hit",-1,0.880342,0.70512821]],
    ["7e8e76ae0a9142f1437c55f4054d157ca8f87d7ea67f5361d877690abb2db342",[944,798,179,201,["core__teliko"],"cyborg","hit",-1,0.14393234,0.4301676]],
    ["833829150276f74e2073bd8ecdc0201d920ce195a8c72a768bb7985a14aecec2",[353,985,225,255,["core__dirtyduck"],"original","hit",1,0.282222,0.48]],
    ["84481c27e011e3d5857b2161215d41afb789626ba3b140b6a807f6b141d599c2",[944,475,343,381,["core__fortune"],"cyborg","hit",1,0.87301795,0.60058309]],
    ["84c7417bb5e37c69e26f82fecd2d7e9a31fd54941f94e9668f1166520e65bf37",[667,970,240,254,["pass19__mastiff_mgr"],"original","hit",1,0.185417,0.425]],
    ["87a8eb2b014999ef2fe8e2fd13fd369f719fc1733e49e45dec36dec3169b313d",[443,593,227,173,["pass19__crawler_survive"],"original","jump",-1,0.54185,0.09251101],[693,362,332,165,["pass19__crawler_survive"],"original","jump",-1,0.673193,0.30421687]],
    ["882a8166b18b80c0bfa810cbba3462f7480144fb6df24dd9d55e557ff3a827a4",[408,855,223,255,["archive__decoy","roster51__decoy_tts"],"original","hit",-1,0.91704,0.53363229]],
    ["8991014e3ea3ba96a5dc60d62b521d322259e7a883d8d1dc20f870eeae443719",[573,605,393,385,["roster51__grayfox_tts"],"oc-tuxedo-archive","hit",0,0.57506361,0.40458015]],
    ["8a5da06caf90416bfae42095f337263ddde530a01b33589e88f039ec6f7364a5",[365,973,215,271,["npc53__daniel_quinn_mgs2"],"original","hit",-1,0.888372,0.63255814]],
    ["8c4e1e2bbe707bafe7ab7e1bfbfb1e43be106f57d38297cde866c366259549c5",[317,980,279,244,["archive__ishmael"],"original","hit",-1,0.84767,0.59498208]],
    ["8ce04a44e5e38eb3cb911a72a41e2f20f92817d9d584348916fd912f08d305c9",[334,950,266,254,["core__sundowner"],"original","hit",-1,0.87782,0.60902256]],
    ["8dbda628d4800a30d630b99b6a5aeaa3ef514db0997a111d3326fcaea1d3d26e",[362,942,219,292,["archive__elisa"],"original","hit",-1,0.901826,0.42465753]],
    ["8e5caa44a44525bd2fdabef7bf480cd6e19aaadbf73b69311f6699d7e5a0f878",[408,850,206,268,["roster51__sorrow_mgs3"],"original","hit",-1,0.900485,0.51941748]],
    ["8ea7afc81ee9bc9b7fcf9f0f8b795018f477084ff21eddec8e60517521553e6f",[524,535,456,406,["roster51__fury_delta"],"oc-metalgear-archive","hit",0,0.61622807,0.45394737]],
    ["8fceb103624662843182d5d6324cc357023176febd826736a544d3c56b35c213",[407,858,258,245,["npc53__minette_acid"],"original","hit",-1,0.829457,0.56589147]],
    ["90008891ed48c3534cb26195a3bc7bd275eed0994f9a9b14d81fa84c11aa8403",[568,580,413,373,["archive__man_on_fire"],"oc-metalgear-archive","hit",0,0.26634383,0.41646489]],
    ["90c38c69cbf6ae762196564ce3266b98b999fced59d1650f1c03deed7c3d00c0",[360,971,233,261,["completion44__praying_mantis_pmc_44"],"original","hit",-1,0.813305,0.64806867]],
    ["9150c9357a84d6c4dfb10aa35da213d41e5ba9f3987e3fc73fb1bbfe40d76d07",[551,521,399,488,["archive__scott_dolph"],"oc-furry-archive","hit",0,0.66917293,0.49373434]],
    ["918d48c8b9ff3858eb2b72f929d3387664ed67571a4203065015ba94c50f8971",[338,974,264,247,["pass19__mortar_survive"],"original","hit",-1,0.837121,0.59848485]],
    ["92596ad08e4f25130096c57ca5628479e52ac98c07c32be7966a12a67fa9c96b",[381,964,214,219,["roster50__nastasha_mgs1"],"original","hit",-1,0.88785,0.50934579]],
    ["93e4281cb71bebeb7dc521ad19b2045cc88064708aa2850e0dee53d3637afa5b",[423,872,213,240,["archive__carter_survive"],"original","hit",-1,0.84507,0.48356808]],
    ["956e228aa120aff2c958fcac2aa881908a14ca78e7c0f700ab0e4bf30908c278",[36,55,463,381,["core__khamsin"],"oc-tuxedo-archive","walk",0,0.39092873,0.54211663]],
    ["9584977e75b1c43f68401f87e26f08022842c634167fb307c23a638b9c85beec",[341,954,287,267,["roster51__grayfox_tts"],"original","hit",-1,0.388502,0.46689895]],
    ["9685853a202c2686462cbbd9b79fb89b0778db3b4b1387fb295094a384e9e26e",[439,847,222,242,["archive__dan_survive"],"original","hit",1,0.195946,0.49099099]],
    ["9aa9d0fb349c8831b8c07203a3375652eaf9ce8fdfd7a0f3cced3cc74d079391",[26,57,470,397,["core__python_mpo"],"oc-metalgear-archive","walk",0,0.45531915,0.61702128],[552,522,442,453,["core__python_mpo"],"oc-metalgear-archive","hit",0,0.40950226,0.47285068]],
    ["9b563883e38250f6b295d98b797e4c618f857350e21f7db75d523eeebf21fee8",[378,765,323,297,["archive__raging_beauty"],"original","hit",1,0.86996904,0.51083591]],
    ["9c7d54c503ff848dbac24608470ec5ee0e5ba8d2e005be64dc4e066a0884facd",[323,954,264,281,["core__ocelot_mgs1"],"original","hit",-1,0.837121,0.60606061]],
    ["a2d65746eaa4959adb12308603254493a81ce5a9ebcfc560737b8638ebf39d63",[409,947,199,230,["archive__man_on_fire"],"original","hit",1,0.183417,0.4120603]],
    ["a51ede6c27b732fdd78b53d9cbf7dc2f109226da504b5e7479b1607c9a0164a0",[22,48,477,394,["roster50__courtney_mgr"],"oc-metalgear-archive","walk",0,0.38574423,0.73375262],[598,569,373,368,["roster50__courtney_mgr"],"oc-metalgear-archive","hit",0,0.46648794,null,0.70509383]],
    ["a543bf4e51a4205a1f37a3c2a760e53f93f0670115f843684dd3c4323ab078ed",[359,962,229,281,["archive__old_snake_touch"],"original","hit",-1,0.759825,0.52838428]],
    ["a5fade3ec473f296c587478f4ed5208b481f2a57817a80d13c28eb9067b1117d",[356,971,236,262,["core__jonathan_mpo"],"original","hit",-1,0.898305,0.49576271]],
    ["a76f96ea3e9330da65357d3abc43a9c73f1937f4a3834b4dc80c5fba054c8705",[31,37,465,446,["core__monsoon"],"oc-furry-archive","walk",0,0.58494624,0.4],[520,546,446,451,["core__monsoon"],"oc-furry-archive","hit",0,0.59865471,0.47309417]],
    ["a937fb1591504371b80c399fb3dda4caeef8bc28da0870db42405856e26def03",[322,975,242,235,["completion44__werewolf_pmc_44"],"original","hit",-1,0.493802,0.69421488]],
    ["abe4bde24d785d9f09c30758275e48873636c47fae40d71fb2e88559a2d5e76a",[568,543,367,453,["core__shotmaker"],"oc-cyborg-archive","hit",0,0.52043597,0.35967302]],
    ["ad8d4bf1cd0dd7e5f96c8a061b8ece274a99c95fdd192a9840fc1069c4ec7d54",[362,985,250,251,["core__nick_sr"],"original","hit",-1,0.344,0.592]],
    ["adaba4c75ca32e9488828e33452ac5cc693b8b64f65e5b99b0e6355188ccb0cd",[569,570,396,348,["core__crying_wolf"],"cyborg","hit",1,0.37878788,0.45707071]],
    ["ae60136e9cadf5746e5efeef694fe9f933fc6e6b66e08af983a5369574bf57fa",[25,57,484,380,["completion44__raven_sword_pmc_44"],"oc-metalgear-archive","walk",0,0.40909091,0.61983471],[538,543,437,393,["completion44__raven_sword_pmc_44"],"oc-metalgear-archive","hit",0,0.41647597,null,0.75743707]],
    ["b259adc0671dd7f3653b96ce476f1210d07d52fcd2ed84777fcb72ecd3dd7fda",[27,83,470,344,["archive__captain"],"oc-metalgear-archive","walk",0,0.40425532,0.50212766],[574,586,396,339,["archive__captain"],"oc-metalgear-archive","hit",0,0.33333333,0.45959596]],
    ["b27f55e648f0abb04a65eabe13135f52411524c77e020cd910850bf83791715f",[369,983,221,239,["npc53__morpho_gz"],"original","hit",-1,0.904977,0.60180995]],
    ["b402467588b28381fddf05b9be5a246d007c8452f57814c36822dc44470cb3ac",[439,824,224,271,["npc53__teliko_mpo"],"original","hit",-1,0.919643,0.62053571]],
    ["b438e989dddd59c60c3931ebaeb3ac34353ea3bbcc03844e88611707cf9349fe",[397,335,248,271,["core__solid"],"nextgen","jump",1,0.15121,0.46370968]],
    ["b607cf87164c8a9a18ee8ff8e9df3598405fa83ed268c25c8c93976bc545fdaf",[512,854,499,337,["core__raiden"],"mgr-custom-body-yellow","jump",-1,0.53707415,0.36673347]],
    ["b6714ddfdad5805d8fb31cff4f9f014df22df72e8f81b8fb25adcc64547c31ec",[971,16,163,199,["core__vamp_mgs4"],"cyborg","jump",1,0.24395525,0.44785276]],
    ["b71687eb71cbe668ea1ba13ee54fd859d77bafa1dc45582c4bb3103ed5971b53",[530,601,446,314,["pass19__big_mouth_survive"],"oc-retro-archive","hit",0,0.64125561,0.5896861]],
    ["b822248ce0e253b94b2c5953cb64386e80c3df2523667085d3d000f889970655",[382,913,276,198,["roster51__ocelot_tts"],"original","hit",-1,0.802536,0.65942029]],
    ["bb15ba1a97908343de758aa7c0012d9f78c4c52468af9d654a27ea2ec48df153",[381,871,234,249,["completion44__fox_trooper_mpo_44"],"original","hit",1,0.211538,0.43162393]],
    ["bdfbe9ea725414a92bb4b59efcf0b2987542d4789c5b328d6862b615afb8a4a6",[552,547,346,449,["core__fury"],"oc-retro-archive","hit",0,0.62716763,0.43352601]],
    ["c08544e3cc243f976d66b24a1143a6fb8e9ddd86e031a334a8ca309fabbf88ff",[371,829,460,148,["pass19__big_mouth_survive"],"original","hit",1,0.820652,0.45434783]],
    ["c2a54d14389518ea0c4694636f30fa0b3c3dc2f8c21bb6c1b2b3f2b86b9d12c4",[369,975,221,263,["completion44__raven_sword_pmc_44"],"original","hit",-1,0.819005,0.65158371]],
    ["c52382fdfe9daa5cbdedb8a729bed22a8b8db39e8643ea0b881341df1226a932",[551,536,431,439,["core__ed_mgs4"],"oc-metalgear-archive","hit",0,0.33410673,0.41763341]],
    ["ca839b7f9f75361cbea8f051d0002b7a37186b0412fa061d70e166216954aad4",[37,961,253,272,["roster50__boris_mgr"],"original","hit",-1,0.897233,0.30039526]],
    ["cafa75e04b0547293e100e9ef5887219de691ef770c290b2d2da5dbb4436125d",[27,973,248,258,["roster50__boris_mgr"],"original","hit",1,0.899194,0.40725806]],
    ["ce9727c825bac97d6d2ce638d2b2f35a0b75fd465e008ee2c467dc5fe55323d3",[364,926,202,286,["core__fox_mg2"],"original","hit",-1,0.831683,0.56930693]],
    ["d00c3c84aad99a5be11fe3f6ba8580c195e85967b52ee39503d414a5f1425653",[357,980,237,249,["npc53__schmeiser_acid"],"original","hit",1,0.187764,0.40506329]],
    ["d011fb783c48893d2ed0b148cf5f6ad97ae3551209be24ba1f5a59f12bebb4f8",[490,845,273,393,["pass40__raiden_r00"],"original","hit",-1,0.88885111,0.67765568]],
    ["d02119dec6350cd82700bef959ab9ccb21b1825f04f92b13a57bbbfa07500967",[332,960,238,260,["npc53__viscount_tpp"],"original","hit",-1,0.878151,0.52941176]],
    ["d17d3e9ec057f471db4133df8181eb7656538cc3172507c42c51cbae1be63ee9",[27,46,472,392,["npc53__zero_cipher_tpp"],"oc-metalgear-archive","walk",0,0.48940678,0.36440678],[560,532,432,382,["npc53__zero_cipher_tpp"],"oc-metalgear-archive","hit",0,0.40509259,0.35416667]],
    ["d528ed0f44a056dae43846d8242f30b96a2fe9c4a2982342387f634e87ef6f2b",[361,925,231,263,["roster50__otacon_mgs1"],"tuxedo","hit",-1,0.88095238,0.66233766]],
    ["d68afeec732550498f7b4e2402dd439c35caf8f376aa29917f0f58a1a4651ee7",[408,920,272,199,["completion44__gru_heavy_44"],"original","hit",1,0.779412,0.34558824]],
    ["d715a64686043a1a9fd72bc1db6d896b80592d4c65022ca9d342b45588413824",[571,544,434,413,["roster50__madnar_mg2"],"oc-metalgear-archive","hit",0,0.46082949,0.33640553]],
    ["db48de129e10a3c72603bb19e4a07f0db039c20f63164773c2ad52a0de72388c",[598,528,324,446,["completion44__navy_seal_44"],"oc-cyborg-archive","hit",0,0.62037037,0.38580247]],
    ["dbf482806554f7e528e84d2ed3f27b44c04a6836754641aa67298fa412d862ab",[565,568,421,325,["pass19__frostbite_survive"],"oc-cyborg-archive","hit",0,0.3111639,0.45368171]],
    ["dca12db646e0b3a96b145761be0a0138f4b41eead007345223bf2b3027038420",[389,913,234,226,["core__raikov_mgs3"],"original","hit",1,0.602564,0.41025641]],
    ["dfdfb1e05d5fbbd928f19790bc936b26b40108d8af837241589ef8216843a0c6",[424,869,235,218,["npc53__lucinda_acid2"],"original","hit",1,0.255319,0.45531915]],
    ["e1b8b28f0f82bc62830946054e0707b50bdb7186f08e031e27eb5ef2d6d2650d",[372,969,230,257,["archive__snake_nes"],"original","hit",-1,0.313043,0.66086957]],
    ["e2e8b894b847f7778c001c6af3c02e93bebc079a22f3448fb32ea7acaa81e06b",[391,949,170,267,["roster51__fury_delta"],"original","hit",-1,0.341176,null,0.65294118]],
    ["e5bbb0cba175a8f2acb89147ac12c673ccbc1caa598823f35f537d79d394f3ab",[51,987,233,237,["roster50__kevin_mgr"],"original","hit",1,0.206009,0.43347639]],
    ["e69f096f53cd998d4ea01b9a130ce63a2da907b62a14f8de8c92b12cdc8ab293",[575,533,350,471,["completion44__raven_sword_pmc_44"],"oc-furry-archive","hit",0,0.56285714,0.38857143]],
    ["eac1006ca1511dccce60888ee9d78cf67097205e577e23120e01d39103b6fc5d",[533,524,456,488,["roster50__kaz_mgsv"],"zombie","hit",0,0.61184211,0.47587719]],
    ["eb91ec75aabc2bf26093a6afe7f652ae01d395d6423cf5814aad595203753fae",[409,854,230,256,["roster50__granin_mgs3"],"original","hit",-1,0.91087,0.60869565]],
    ["ebc622480ab4588c219e1a124d78b6821f50c225ed0e6ccc2f18b4f7c0a1966e",[30,37,468,401,["completion44__pieuvre_armement_pmc_44"],"oc-metalgear-archive","walk",0,0.3974359,0.54273504],[535,559,470,395,["completion44__pieuvre_armement_pmc_44"],"oc-metalgear-archive","hit",0,0.44468085,null,0.61702128]],
    ["eca3224b66ebe83bdfff99123b4247687e2d774014dfeaa8f875b1c6312fed69",[570,610,394,302,["archive__snake_nes"],"oc-metalgear-archive","hit",0,0.40862944,0.47208122]],
    ["ecfebaed8b45a5c9c96f43cc6c48618c481a4065968167bad66dc7b5658f58cf",[352,638,271,223,["pass19__tracker_survive"],"original","jump",-1,0.642066,0.47232472],[361,937,239,284,["pass19__tracker_survive"],"original","hit",-1,0.838912,0.53974895],[651,352,270,216,["pass19__tracker_survive"],"original","jump",-1,0.685185,0.5],[655,717,291,204,["pass19__tracker_survive"],"original","jump",-1,0.116838,0.36082474]],
    ["eea5d7eb3c4515d64f674431faf3dab532f95399f926feebd8868f8433470bcd",[375,961,259,263,["archive__golab"],"original","hit",-1,0.725869,0.55984556]],
    ["ef952b23548a6bc231e3ece4382b9649b32734e1436c496c7774da9b47444df5",[566,601,397,321,["pass19__big_mouth_survive"],"oc-metalgear-archive","hit",0,0.53400504,0.46095718]],
    ["f04f79e8bcf92158660fb3a8766b5c9da6cddc30f1961c43dff119a62dd99b19",[22,770,374,226,["pass19__frostbite_survive"],"original","hit",-1,0.544118,0.40909091]],
    ["f1001375ba7ee2b667d95ed033d6df285b1e7f337036da2893709202700807f3",[450,859,209,228,["roster50__campbell_mgs1"],"original","hit",1,0.217703,0.42583732]],
    ["f306e1766959155f8f3e90775a857dc7d4c66a2f629f971155bef4ebb319b8f6",[402,873,276,223,["archive__captain"],"original","hit",-1,0.771739,0.61231884]],
    ["f4bfe906a2a88957deeac84fb29b4be2c2df1f14507d7ee78c6bab2388138e53",[82,109,358,315,["archive__dhorse"],"oc-tuxedo-archive","walk",0,0.41620112,0.60614525]],
    ["f6cec4274ec0ddc66f8528d50858c38842b468986c3d82e70e62eac9e0e69cde",[36,45,465,400,["core__fox_mg2"],"oc-metalgear-archive","walk",0,0.44946237,0.63225806],[537,532,445,417,["core__fox_mg2"],"oc-metalgear-archive","hit",0,0.4,0.46516854,0.65617978]],
    ["f78b209a01956ba723b7f0a80fd021cf8c380e52c588748f81d582b0fa4279b7",[593,582,371,356,["roster50__kaz_mgsv"],"metalgear","hit",-1,0.60377358,0.49595687]],
    ["f81415359c43074cb40b12e4f58a6242e81d47f8c431342e58f7cf5d9b999725",[320,1026,188,224,["core__clown"],"retro","hit",-1,0.85106383,0.4893617]],
    ["f97e938728f60f45e0c070a1668c99feba913cd668c3f71e4557cba22b0baec0",[381,948,211,286,["archive__snake_acid_mobile"],"original","hit",-1,0.791469,0.49763033]],
    ["fa18e5fbacc82d2f9bc014614634a945b2e2386d54f1abc539b17fd0000d9002",[29,39,465,395,["roster50__nastasha_mgs1"],"oc-metalgear-archive","walk",0,0.48602151,0.31827957],[559,549,433,406,["roster50__nastasha_mgs1"],"oc-metalgear-archive","hit",0,0.44803695,0.34642032]],
    ["fa789c1dfbdca6f31a112ac61a51ecb9d5210b5e5317da18ec44004041d735a5",[724,810,252,256,["archive__raging_beauty"],"original","jump",1,0.48412698,0.40873016],[981,822,430,272,["archive__raging_beauty"],"original","jump",1,0.02790698,0.30232558]],
    ["fc47a39efc48d584d044ed694502160d3c552ccb776c613b39f33f11617cdaef",[40,8,445,440,["roster50__otacon_mobile"],"oc-metalgear-archive","walk",0,0.47191011,0.3258427],[556,532,440,421,["roster50__otacon_mobile"],"oc-metalgear-archive","hit",0,0.5,0.325]],
    ["fe628891cd9d13644e6888c26e1ef02cb5d960b0d127dfb0ad7388782ebcafb0",[570,586,397,345,["archive__pmc_mgo2"],"oc-metalgear-archive","hit",0,0.52141058,0.45843829]],
    ["fe6e8bf170481bf3dc5b0e5d2715ca686b04e03b7299fb13cf7e09c950525514",[1069,735,375,311,["core__raging_raven"],"original","jump",1,0.176,0.58933333],[714,728,376,278,["core__raging_raven"],"original","jump",1,0.48404255,0.6037234]],
    ["fece109763eba890b3d9eed09cf53b60bebcac3d59bec703d1a9323c6cd0cee6",[349,970,276,220,["roster50__courtney_mgr"],"original","hit",1,0.653986,0.43115942]]
  ]);
})(globalThis);
