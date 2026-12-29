/* Versus presentation. All cues are measured in simulation frames except the
 * result card, whose clock starts after the simulation and any finisher end. */
(function(root){
  'use strict';

  const tauntFrames=72;
  const sheets=/^assets\/combat-(?:sprites(?:-pass(?:16|18|19-boxes|19-survive|20-boxes|20-roster|31|35-boxes))?|costumes-pass(?:17|18|19|20|21|22|27|28))\//;
  // Later replacements in the same P38 directory are separate sources.
  const later=/^assets\/combat-costumes-pass21\/(?:core__snake_acid|completion44__(?:gurlukovich_merc|xof_trooper)_44)\/tuxedo\/(?:left|right)-v2\.png$/;
  const directions=new WeakMap(), cards=new WeakMap();
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

  // P39–43 extend these supplied incarnations. Only the selected, published
  // wardrobe record may authorize its own drawings, in either direction.
  const extended=new Set(['archive__captain','core__mantis','core__raiden','core__raiden_mgs2',
    'core__sam','core__snake','core__snake_pw','core__solid','core__sundowner','core__venom']);
  // Later additions pair approved clips from different source revisions.
  // Keep the file and digest together. Two directions may share a digest.
  const originals=new Map([
    ['pass19__raptor_mgr',new Map([
      ['assets/combat-sprites-pass39-raptor/pass19__raptor_mgr/right-v1.png','27a6fb173e18154d0fac2e4af5309b6c9f7f09ceae41a63a46356a9ac09e81c2'],
      ['assets/combat-sprites-pass39-raptor/pass19__raptor_mgr/left-v1.png','f09832d1c0f06194eae519e5874dee27b6feb622530efdc3aeebf0f8661ba015']
    ])],
    ['pass40__raiden_r00',new Map([
      ['assets/combat-sprites-pass40/raiden-r00/right-locomotion-v1.png','56e87cb4de2ec1ab254bffc4f1081a8bd8c33cab4b00e36d96ef9cb09a7ed141'],
      ['assets/combat-sprites-pass31/raiden-r00/right-v1.png','739356e91391e97d73964684fdafcb86d46d2f178ffd37e47868641c8c6476d0'],
      ['assets/combat-sprites-pass40/raiden-r00/right-supplement-v1.png','be9e095b8790e7c84e7cd77855878cd4d4434252781fca910ea048f789c2135e'],
      ['assets/combat-sprites-pass40/raiden-r00/left-held-katana-complete-v1.png','5846b060faed8541dd050f89abef9a134b729f249993e0c1b9377de5dc09e046'],
      ['assets/combat-sprites-pass31/raiden-r00/left-v1.png','d9b487d666e89913cbfa20d0033be33fc6ae7965b55d45edb92c62f93e7d5342'],
      ['assets/combat-sprites-pass40/raiden-r00/left-walkb-locomotion-v1.png','56e87cb4de2ec1ab254bffc4f1081a8bd8c33cab4b00e36d96ef9cb09a7ed141'],
      ['assets/combat-sprites-pass40/raiden-r00/left-supplement-v1.png','d011fb783c48893d2ed0b148cf5f6ad97ae3551209be24ba1f5a59f12bebb4f8']
    ])]
  ]);
  function playable(f){
    const sprites=root.CQC_COMBAT_SPRITES;
    return sprites?.getPlayableEntry?.(f.uid,f) || sprites?.getEntry(f.uid,f);
  }
  function wardrobePins(uid,costume){
    if(!costume||costume==='original')return originals.get(uid);
    if(!extended.has(uid))return null;
    const option=root.CQC_NATIVE_WARDROBE_INDEX?.entries?.find(e=>e.uid===uid&&e.id===costume);
    if(option?.review?.status!=='approved'||option.provenance?.sourceUID!==uid||
       option.provenance?.sourceSpriteUID!==uid||!option.provenance?.canonicalAppearanceAttested)return null;
    const path=option.metadata?.path;
    if(!/^assets\/combat-costumes-pass(?:39|4[0-3])\//.test(path))return null;
    const prefix=path.slice(0,path.lastIndexOf('/')+1);
    if(!prefix.endsWith('/'+uid+'/'+costume+'/'))return null;
    return new Map(option.assets.filter(a=>a.file.startsWith(prefix)&&/^[a-f0-9]{64}$/.test(a.sha256))
      .map(a=>[a.file,a.sha256]));
  }

  // Older builds may have only the initial P17 action tables. Keep their
  // retreat when the impact and prone cells cannot be verified.
  const retreats=new Map([
    ['core__jungle_evil','g'],['core__ninja_mg2','g'],['core__snake','g'],
    ['core__redblaster_mg2','w'],['core__runner_mg2','w'],['core__viper','w']
  ]);
  function nativeSheet(entry,face,costume){
    const actions=face===entry.facing?entry.actions:entry.oppositeActions || (entry.mirror && entry.actions);
    const idle=actions?.idle?.frames[0];
    if(!idle)return null;
    const terrain=entry.coverage==='action-frames' && !!entry.archiveActionFrame;
    const original=entry.uid.startsWith('oc__') ||
      (entry.costumeConcept?.originalDesign===true && entry.costumeConcept.sourceUID===entry.uid);
    if(!terrain && entry.review?.status!=='approved')return null;
    const clips={};
    const pins=wardrobePins(entry.uid,costume);
    const permitted=pins?frame=>pins.has(frame.file)&&pins.get(frame.file)===frame.sha256:
      frame=>terrain || original || (sheets.test(frame.file) && !later.test(frame.file));
    const retreat=costume==='nextgen'&&retreats.get(entry.uid)&&!actions.hit&&!actions.ko&&
      idle.file.startsWith('assets/combat-costumes-pass17/'+entry.uid+'/');
    const required=retreat?['idle','guard','crouch','walk']:['idle','guard','crouch','hit','ko'];
    for(const key of required){
      const clip=actions[key];
      if(!clip?.frames?.length || !clip.frames.every(permitted))return null;
      clips[key]=clip;
    }
    // A duplicated neutral tile (or a pose-only archive) is not a gesture.
    const distinct=frame=>frame.file!==idle.file || frame.rect.some((n,i)=>n!==idle.rect[i]);
    if(!clips.crouch.frames.some(distinct))return null;
    if(retreat){
      const choice=buildChoices(entry,actions,permitted,clips);
      const stop=choice[retreats.get(entry.uid)];
      if(!stop||!choice.c||(entry.uid!=='core__snake'&&choice.u?.action!=='recover'))return null;
      choice.h=stop.action==='walk'?{...stop,brake:true}:stop;
      choice.k=entry.uid==='core__snake'?choice.c:choice.u;
      clips.choices=choice;
      return clips;
    }
    if(!clips.ko.frames.some(distinct))return null;
    // A static guard in an earlier table can still use the low stance.
    clips.lowStance=!clips.guard.frames.some(distinct);
    // Venom and one side of Venus share the impact and downed drawing.
    // Use their real kneeling transition before settling on the KO tile.
    const impact=clips.hit.frames[0],down=clips.ko.frames[0];
    clips.sharedImpact=impact.file===down.file && impact.rect.every((n,i)=>n===down.rect[i]);
    clips.choices=buildChoices(entry,actions,permitted,clips);
    return clips;
  }
  function sheet(fighter,face){
    if(!fighter || (face!==1 && face!==-1) ||
       (fighter.uid!=='core__cunningham' && root.CQC_PASS18_MACHINES?.hasComposite(fighter)))return null;
    const entry=playable(fighter);
    if(!entry || entry.uid!==fighter.uid)return null;
    if(!directions.has(entry))directions.set(entry,new Map());
    const cache=directions.get(entry);
    if(!cache.has(face))cache.set(face,nativeSheet(entry,face,fighter.costume));
    return cache.get(face);
  }

  // A score belongs to an incarnation, not its costume or its combat bonus.
  // Capital letters are held for five units, lower case for two. Absolute
  // boundaries avoid accumulating rounding error during replays or pauses.
  const durations=Object.freeze({
    selection:26,retrait:17,intro:90,provocation:tauntFrames,victoire:90,
    defaite:90,nul:90,ko:90,resultat:100,final:64,repos:1,auSol:1
  });
  const scores=new Map();
  const info=f=>root.CQC_GESTES?.[f?.uid];
  function beats(f,type){
    const row=info(f);
    if(!row || !Object.hasOwn(durations,type))return null;
    if(!scores.has(row)){
      const words=[...row[3].split(' '),'c','k'];
      const cues={};
      for(const [key,span] of Object.entries(durations)){
        const word=Array.from(words.shift());
        const weights=word.map(code=>code===code.toUpperCase()?5:2);
        const total=weights.reduce((a,b)=>a+b,0);
        let time=0,end=0;
        cues[key]=Object.freeze(word.map((letter,i)=>{
          const start=end;
          time+=weights[i];
          end=Math.round(span*time/total);
          return Object.freeze({start,end,code:letter.toLowerCase()});
        }));
      }
      scores.set(row,cues);
    }
    return scores.get(row)[type];
  }
  function beatAt(f,type,age){
    const track=beats(f,type);
    if(!track||!Number.isFinite(age)||age<0||(type==='provocation'&&age>=tauntFrames))return null;
    return track.findLast(b=>age>=b.start);
  }

  const flags={i:{},c:{crouch:true},g:{guard:true},w:{walk:true},
    h:{hit:true},k:{ko:true},a:{attack:true,moveSlot:'light'},u:{animationActive:true,moveSlot:'utility'}};
  function buildChoices(entry,actions,permitted,clips){
    const sprites=root.CQC_COMBAT_SPRITES;
    const direction=actions===entry.actions?entry:{...entry,actions};
    const choice={};
    for(const [letter,pose] of Object.entries(flags)){
      const action=sprites.actionName(pose,direction),clip=actions[action];
      if(!clip?.frames?.length||!clip.frames.every(permitted))continue;
      const visible=clip.frames.some(frame=>frame.file!==clips.idle.frames[0].file||
        frame.rect.some((n,i)=>n!==clips.idle.frames[0].rect[i]));
      if(visible||letter==='i')choice[letter]={pose,clip,action};
    }
    // Some drawings really are identical in the archive. A crouch can
    // articulate a guard or an impact without borrowing a different outfit.
    if(clips.sharedImpact)choice.h=choice.c;
    choice.g??=choice.c;
    choice.w??=choice.g;
    choice.a??=choice.g;
    choice.u??=choice.g;
    choice.h??=choice.c;
    return choice;
  }
  function pose(fighter,face,type,age,reduced=false){
    const beat=beatAt(fighter,type,age);
    if(!beat)return null;
    const clips=sheet(fighter,face);
    if(!clips)return null;
    let {code,start,end}=reduced?beats(fighter,type).at(-1):beat;
    // Keep every authored walk. Otherwise fit the original gestures
    // between a short entrance and the cut, or before a retreat. The
    // selection camera has no world travel. Its timing stays unchanged.
    if(!reduced&&(type==='selection'||type==='retrait')){
      const step=clips.choices.w;
      if(step?.action==='walk'&&step.clip.frames.length===1&&root.CQC_COMBAT_SPRITES.hasStride?.(fighter,step.clip.frames[0])){
        const enter=type==='selection',duration=durations[type],length=enter?7:5;
        const first=enter?0:duration-length;
        const insert=age<duration&&!beats(fighter,type).some(b=>b.code==='w');
        if(code==='w'||(insert&&age>=first&&age<first+length)){
          const t=insert?(age-first)/length:(age-start)/(end-start);
          return {...step.pose,time:0,motion:false,frame:0,actionTime:0,
            stridePhase:enter?t:1-t};
        }
        if(insert){
          age=(age-(enter?length:0))*duration/(duration-length);
          ({code,start,end}=beatAt(fighter,type,age));
        }
      }
    }
    const selected=clips.choices[code];
    if(!selected)return null;
    const {clip,action}=selected;
    const stop=reduced || type==='auSol' || type==='repos';
    const last=clip.frames.length-1;
    const elapsed=Math.min(end-start-1,age-start);
    // Keep a walking cycle at its native rate. For a short single gesture
    // show the full authored range before handing off to the next pose.
    const index=selected.brake?Math.min(1,last):stop?(action==='idle'?0:last):clip.loop?
      Math.floor(elapsed*clip.fps/60)%(last+1):
      Math.min(last,Math.floor(elapsed*Math.max(clip.fps/60,(last+1)/(end-start))));
    return {...selected.pose,time:0,motion:false,frame:0,actionTime:clip.fps?(index+.25)/clip.fps:0};
  }
  // Match scores retain every original exposure. These accents move the
  // torso about the registered belt, the gaze at the collar and the arm
  // about its own pivot. Values are peak timing, reach, glance and weight.
  const accents={
    etincelle:[.26,1.22,.84,.97],oeil:[.45,.72,1.37,.78],ondelette:[.38,.98,.92,1.16],
    trace:[.31,1.09,.94,1.15],faille:[.25,1.29,.70,1.08],reflet:[.48,.89,1.28,.82],
    reseau:[.42,.84,1.18,.88],echo:[.58,.78,1.18,1.08],cristal:[.52,.62,.84,1.22],
    coeur:[.36,.98,.77,1.12],aile:[.31,1.31,.84,.78],neige:[.53,.73,1.02,1.24],
    cadran:[.50,.79,1.14,1.04],cible:[.36,.68,1.29,.72],griffe:[.29,1.12,1.04,1.18],
    sable:[.43,.78,.85,1.27],plume:[.39,1.24,1.05,.68],brume:[.54,.87,.96,1.10],
    carte:[.28,1.19,1.07,.91],onde:[.45,.84,.76,.80],spirale:[.34,1.16,.81,1.20],
    note:[.37,1.20,.83,.76],fleur:[.49,.94,1.14,.90],eclair:[.23,1.17,1.12,1.07]
  };
  const strength={intro:.93,victoire:1.04,defaite:.84,nul:.72,ko:1,provocation:1.18,resultat:1};
  const smooth=t=>t*t*(3-2*t);
  function lift(t,peak){
    return smooth(t<peak?t/peak:(1-t)/(1-peak));
  }
  const exposures=(span,code)=>Math.max(3,Math.round(span/(code==='h'?2:code==='i'?3.5:2.75)));
  // First tick of the strongest held exposure, using the same easing as
  // the shoulders or the arm. Machine pressure changes fastest mid-beat.
  function accentFrame(f,beat,extra=0){
    const {code,start,end}=beat,span=end-start+extra;
    if(rigs.has(f.uid)&&f.uid!=='core__cunningham'&&root.CQC_PASS18_MACHINES?.hasComposite(f))
      return start+Math.floor((end-start)/2);
    const count=exposures(span,code),peak=accents[info(f)?.[1]]?.[0]??.5;
    const crest=code==='h'?.22:peak+('agu'.includes(code)?.13:0);
    let sample=1,best=0;
    for(let i=1;i<count-1;i++){
      const weight=lift(i/(count-1),crest);
      if(weight>best){best=weight;sample=i;}
    }
    return start+Math.ceil(sample*span/count);
  }
  function gesture(f,frame,type,age,reduced,extra=0){
    if(reduced||!strength[type]||frame.ko||frame.defeated||age>=durations[type]+extra)return;
    const track=beats(f,type),beat=beatAt(f,type,age);
    if(!beat||beat.code==='k')return;
    const {code,start,end}=beat;
    const index=track.indexOf(beat),next=track[index+1]?.code;
    const span=end-start+(next?0:extra);
    // Hold each accent for two or three simulation ticks. The first
    // exposure is always the authored drawing, as is the final release.
    const count=exposures(span,code);
    const sample=Math.floor((age-start)*count/span);
    if(sample<=0||sample>=count-1)return;
    const u=sample/(count-1);
    const [peak,reach,eyes,weight]=accents[info(f)[1]];
    const crest=code==='h'?.22:peak;
    const lead=lift(u,crest*.72),body=lift(u,crest),arm=lift(u,crest+.13);
    const release=lift(u,.78),catchUp=release*(1-body);
    const worn=type==='ko'||type==='defaite',salute=type==='victoire'||type==='resultat';
    let tilt,nod,hand,sink;
    switch(code){
      case 'g':
        tilt=2.8*body-1.6*catchUp;hand=-6.7*arm+2*catchUp;
        nod=-1.9*lead;sink=1.65*body;break;
      case 'c':
        tilt=3.35*body-1.1*release;hand=3.9*arm-3*catchUp;
        nod=-3*lead+1.6*catchUp;sink=2.55*body;break;
      case 'w': {
        const step=track[index-1]?.code==='c'?-1:1;
        tilt=1.9*body-.88*catchUp;hand=step*(3.25*arm-2.8*release);
        nod=-1.45*lead;sink=1.4*body;break;
      }
      case 'a':
        tilt=3.7*body-2.25*catchUp;hand=-6.55*arm+4.4*catchUp;
        nod=-1.92*lead;sink=1.55*body;break;
      case 'u':
        tilt=-2.4*body+1.74*release;hand=-5.4*arm+3*catchUp;
        nod=3.25*lead-2.1*release;sink=.98*body;break;
      case 'h':
        tilt=-4.5*body+3.4*release;hand=-7.55*arm+4.6*release;
        nod=-2.7*lead+2.6*release;sink=1.3*body+1.28*release;break;
      default:
        tilt=.96*body-.65*release;hand=1.65*arm-1.3*catchUp;
        nod=-1.3*lead+1.05*release;sink=.89*body;
    }
    // A win lifts the chin, a loss releases the guard. Move towards
    // the following cue without changing the order of the cells.
    if(salute){tilt-=1.7*body;hand-=1.8*arm;nod-=1.7*release;}
    else if(worn){tilt+=1.75*release;hand+=1.8*release;nod+=1.85*arm;sink+=.75*release;}
    else if(type==='provocation'){hand-=1.6*lead;nod-=1.55*catchUp;}
    if(next==='c'||next==='k'){tilt+=1.32*release;sink+=.95*release;}
    if(next==='g'||next==='a')hand-=1.35*release;
    const force=strength[type];
    frame.ritual={
      tilt:clamp(tilt*weight*force,-5.5,5.5),arm:clamp(hand*reach*force,-10,10),
      nod:clamp(nod*eyes*force,-4,4),drop:clamp(sink*weight*force,0,3.8)
    };
  }
  // Elsie's two cords start at the cap, above the white collar. Keep
  // both ties with the head, clear of the sleeves and their own cords.
  // All cuts and pivots refer to the unreflected pixels of one idle cell.
  const capLeft={
    sha:'d1a5abeabe9f51761cf8e65264deda2934ee087d4f0c37bf41c3effad4ad5a7d',
    rect:'100,19,169,327',sign:-1,width:169,height:327,collar:[78,85],overlap:13,nod:1,
    crown:[-2,-2,171,-2,171,123,146,123,144,106,141,96,138,84,135,80,134,74,
      130,70,118,66,108,66,102,72,97,77,91,81,84,85,76,88,67,90,61,87,56,81,
      51,74,41,71,26,76,-2,76],
    ties:[
      [63,23,.88,[17,17,60,17,63,23,56,31,42,45,43,73,18,74]],
      [116,46,1,[116,36,165,36,165,123,147,123,146,110,142,101,140,87,134,79,134,71,118,61]]
    ]
  };
  const capRight={
    sha:'159118635365e0f2eb2bd5dd005fe80bbace81f2e8977e939be47e50a55cccf6',
    rect:'97,16,155,302',sign:1,width:155,height:302,collar:[87,75],overlap:9.5,nod:2/3,
    crown:[-2,-2,157,-2,157,94,137,94,128,88,126,76,120,66,114,61,112,65,108,73,
      105,78,99,81,94,82,84,78,77,74,72,69,65,62,60,55,55,51,48,50,37,55,35,62,
      33,78,35,94,33,111,-2,111],
    ties:[
      [60,33,1,[14,23,57,23,60,33,54,46,39,55,35,62,33,78,34,94,33,111,12,111]],
      [119,38,.68,[119,33,146,33,146,94,131,94,126,85,128,72,121,63,119,51]]
    ]
  };
  function capAndCords(c,sample,{cap:rig,ritual:v}){
    const k=200/rig.height,rad=Math.PI/180;
    const x=u=>100+(u-rig.width*.5)*k*rig.sign;
    // Leave the root of each fine thread underneath its rotating end.
    function trace(points,overlap=0,tie){
      const cover=rig.overlap;
      const bound=u=>!tie?u:tie[0]<rig.width*.5?Math.min(u,tie[0]-cover):Math.max(u,tie[0]+cover);
      c.moveTo(x(bound(points[0])),points[1]*k+overlap);
      for(let i=2;i<points.length;i+=2)c.lineTo(x(bound(points[i])),points[i+1]*k+overlap);
      c.closePath();
    }
    function roll(u,y,angle){
      const tx=x(u),ty=y*k;
      c.translate(tx,ty);c.rotate(angle*rad);c.translate(-tx,-ty);
    }
    const turn=rig.nod*clamp(1.95*v.nod+.55*v.tilt,-4,4);
    c.save();
    c.beginPath();c.rect(-100,-10,400,225);trace(rig.crown,-.83);
    c.clip('evenodd');sample(true);c.restore();
    c.save();roll(...rig.collar,turn);
    c.save();c.beginPath();trace(rig.crown,.44);c.clip();
    c.beginPath();c.rect(-100,-10,400,225);
    for(const tie of rig.ties)trace(tie[3],0,tie);
    c.clip('evenodd');sample();c.restore();
    for(const [u,y,weight,edge]of rig.ties){
      const swing=weight*clamp(-.85*turn+1.12*v.arm-1.6*v.tilt,-5,5);
      c.save();roll(u,y,swing);
      c.beginPath();trace(edge);c.clip();sample();c.restore();
    }
    c.restore();
  }
  function articulate(c,entry,frame,image,factor,pose,sourceFacing){
    if(!pose.ritual||pose.reducedMotion||entry.pixelArt||entry.costumeParts||
       pose.ko||pose.getup||!pose.inMatch)return false;
    const bench=root.CQC_CADENCE,model=bench?.lookup(frame);
    if(!model||frame.clipPolygon&&!model.mask)return false;
    if(entry.uid==='npc53__elsie_frances_acid'&&!model.neck&&!model.arm){
      const cap=model.sign===-1?capLeft:capRight;
      if(frame.sha256===cap.sha&&String(frame.rect)===cap.rect){
        return bench.paint(c,frame,image,factor,model,pose.ritual,null,{motion:true,ritualHead:capAndCords,cap,ritual:pose.ritual});
      }
    }
    // The leg solver is allowed to bend the knee, never to move the sole.
    return bench.paint(c,frame,image,factor,model,pose.ritual,null,{motion:true,plantedFacing:pose.walk&&sourceFacing});
  }

  // Use the articulated bridge, including its paired cameras, textures and
  // support points. Each score modulates a continuous clock. A hold slows the
  // mechanism instead of rewinding its limbs at every change of instruction.
  const rigs=new Map([
    ['pass19__fenrir_mgr',1.18],
    ['archive__dwalker',.92],['archive__walker_gear',1.12],['archive__virgil_at9',.75],
    ['completion__mk2_mgs4',1.28],['completion__mk3_mgs4',1.06],
    ['completion__dwarf_gekko_mgs4',1.36],['completion__gekko_mgs4',.82],
    ['pass19__dwarf_gekko_humanoid_mgr',1.08],['pass19__dwarf_gekko_trenchcoat_mgs4',.84],
    ['pass19__gekko_mgr',1.12],['pass19__gekko_missile_mgs4',.94],
    ['pass19__gekko_suicide_mgs4',1.18],['pass19__hammerhead_mgr',1],
    ['core__khamsin',.76],['core__cunningham',.88],
    ['npc53__arthropod_pod_pw',.74],['npc53__avian_pod_pw',1.15],
    ['npc53__mammal_pod_pw',.83],['npc53__reptile_pod_pw',1.04],
    ['npc53__al_ai_mgs4',1.16],['npc53__gw_ai_mgs4',.86],['npc53__jd_ai_mgs4',.98],
    ['npc53__tj_ai_mgs4',1.24],['npc53__tr_ai_mgs4',.72]
  ]);
  const tempo={i:.65,g:.4,w:1.35,c:.75,u:1.55,a:1.15,h:.9,k:1};
  // Each beat settles smoothly into the next one. Electronic projections
  // use this signal for their light, pods for their lids, walkers for flexion.
  const pressure={i:.12,g:.38,w:.57,c:.93,u:.78,a:.68,h:1,k:0};
  function machinePose(f,face,type,age,reduced=false,extra=0){
    if(!rigs.has(f?.uid)||(face!==1&&face!==-1)||!root.CQC_PASS18_MACHINES?.hasComposite(f))return null;
    if(f.costume && f.costume!=='original' && !(f.costume==='retro-msx'&&
        ['completion__mk2_mgs4','completion__dwarf_gekko_mgs4'].includes(f.uid)))return null;
    const current=beatAt(f,type,age);
    if(!current)return null;
    const track=beats(f,type),beat=reduced?track.at(-1):current;
    const t=reduced?durations[type]-1:Math.min(age,durations[type]-1);
    let tick=0;
    for(const b of track){
      if(t<=b.start)break;
      tick+=Math.min(t-b.start,b.end-b.start)*tempo[b.code];
    }
    const phaseProgress=(t-beat.start)/Math.max(1,beat.end-beat.start-1);
    // The first entrance has a ten-tick hand-off after the score.
    // Keep clock-driven props turning while releasing the last support.
    const settle=reduced?0:clamp(age-t,0,extra);
    const frame=(tick+settle*tempo[beat.code])*rigs.get(f.uid);
    const code=beat.code;
    // Keep both parts of the pilot together. His own sprite time remains
    // independent of the platform's continuous hover time.
    let instruction;
    if(f.uid==='core__cunningham'){
      instruction=pose(f,face,type,age,reduced);
      if(!instruction)return null;
    }else if(code==='u')instruction={action:'deploy'};
    else instruction=flags[code];
    if(f.uid==='pass19__fenrir_mgr'){
      // The quadruped controller accepts body states and seconds elapsed in
      // that state. Keep the feet at the same world position during a cue.
      const low=code==='c'||code==='g'||code==='u';
      const down=code==='k';
      const seconds=(Math.max(0,t-beat.start)+1)/60;
      instruction={guard:low,hit:code==='h',ko:down,attack:code==='a',
        moveKind:code==='a'?'melee':undefined,
        attackTime:down ? .8*phaseProgress : seconds};
      if(type==='auSol')instruction.attackTime=.8;
    }
    const index=track.indexOf(beat),from=index?pressure[track[index-1].code]:0;
    const ease=phaseProgress*phaseProgress*(3-2*phaseProgress);
    const cueLevel=reduced?0:(from+(pressure[code]-from)*ease)*(settle?1-smooth(settle/extra):1);
    return {...instruction,frame,time:frame/60,phaseProgress,defeated:code==='k',reducedMotion:reduced,
      cueLevel,stepSide:track.slice(0,index).filter(b=>b.code==='w').length%2};
  }
  function drawMachineFitted(c,f,box,face,frame){
    const machines=root.CQC_PASS18_MACHINES;
    if(!machines?.ready(f,{face}))return false;
    // Original fitted rendering receives an ID. The retro adapter resolves
    // the entire fighter so each part retains its selected texture.
    return machines.drawFitted(c,f.costume==='retro-msx'?f:f.uid,box,face,frame);
  }

  function accent(c,f,face,type,age,x,y,height,reduced){
    if(reduced)return;
    const beat=beatAt(f,type,age);
    if(!beat||age>=durations[type])return;
    root.CQC_MOTIFS?.draw(c,info(f)[1],type,beat,age/durations[type],
      (age-beat.start)/(beat.end-beat.start),x,y,height,face);
  }
  function drawActor(c,actor,x,y,scale,type,age,reduced=false,extra=0){
    const f=actor.f,face=actor.face,assembly=machinePose(f,face,type,age,reduced,extra);
    const frame=assembly||pose(f,face,type,age,reduced);
    const height=root.CQC_COMBAT_SPRITES?.getEntry(f.uid,f)?.displayHeight||200;
    accent(c,f,face,type,age,x,y,scale*height,reduced);
    if(!frame)return false;
    if(!assembly||f.uid==='core__cunningham')gesture(f,frame,type,age,reduced,extra);
    frame.inMatch=true;
    frame.entityKey='rituel-'+(actor.actorId??actor.slot);
    if(assembly){
      const machines=root.CQC_PASS18_MACHINES;
      if(!machines.ready(f,{face}))return false;
      frame.machineMotion=machines.motionContext(actor,1.12);
      return machines.drawPlayable(c,f,x,y,face,scale,frame);
    }
    return root.CQC_COMBAT_SPRITES.draw(c,f,x,y,face,scale,frame);
  }
  function stageCue(s,p){
    if(s.phase==='intro')return {type:'intro',age:(s.round===1?100:90)-s.phaseT};
    if(s.phase!=='roundEnd')return null;
    const type=p.life<=0?'ko':s.roundWinner<0?'nul':s.roundWinner===p.slot?'victoire':'defaite';
    return {type,age:90-s.phaseT};
  }

  // The existing scene owns contact, victim responses, special props, damage
  // and camera. Let the winner prepare and settle in their own stance.
  function finish(c,f,face,x,y,t,phase,current,reduced){
    // A finisher can settle directly to neutral, even with reduced motion.
    const standing=playable(f)?.combatRest;
    if(standing)current={...current,inMatch:true};
    if(reduced || !info(f))return current;
    const age=Math.min(durations.final-1,Math.floor(t*durations.final));
    const height=root.CQC_COMBAT_SPRITES.getEntry(f.uid,f)?.displayHeight||200;
    accent(c,f,face,'final',age,x,y,height*1.23,false);
    if(t>=.24&&t<.80 || current.moveSlot || current.attackPhase ||
       /^(grapple|crosscut|volley|shot|trigger|arc|barrage|chain|pounce|fracture|confirm|crush|takedown)$/.test(phase))return current;
    const frame=machinePose(f,face,'final',age)||pose(f,face,'final',age)||current;
    return standing?{...frame,inMatch:true}:frame;
  }
  function fallY(p,t,reduced){
    return reduced?568:Math.min(568,p.y+Math.max(0,p.vy)*t+.36*t*(t+1));
  }
  function actor(c,s,p,x,y,zoom,toY,reduced){
    const cue=stageCue(s,p);
    if(cue){
      // The engine freezes at the decisive hit. Land only the visible body,
      // leaving world position, collision boxes, timers and replay data intact.
      if(s.phase==='roundEnd' && p.y<568){
        y=toY(fallY(p,cue.age,reduced));
      }
      const extra=cue.type==='intro'&&s.round===1?10:0;
      return drawActor(c,p,x,y,1.12*zoom,cue.type,cue.age,reduced,extra);
    }
    if(s.phase!=='fight' || s.finished)return false;
    const age=root.CQC_PROVOCATION?.age(s,p);
    if(!Number.isFinite(age) || age<0 || age>=tauntFrames)return false;
    return drawActor(c,p,x,y,1.12*zoom,'provocation',age,reduced);
  }

  function banner(c,s,reduced){
    if(s.finished || (s.phase!=='intro' && s.phase!=='roundEnd'))return;
    const intro=s.phase==='intro',tie=!intro&&s.roundWinner<0;
    const age=(intro&&s.round===1?100:90)-s.phaseT;
    const title=intro?(s.phaseT>45?'MANCHE '+s.round:'COMBAT'):
      tie?'ÉGALITÉ':s.timerStart>0&&s.timer===0?'TEMPS ÉCOULÉ':'K.O.';
    const note=intro||tie?'':'J'+(s.roundWinner+1)+'  ·  MANCHE GAGNÉE';
    const width=title.length>9?436:364,x=640-width/2,y=129,h=note?100:76;
    const progress=reduced?1:clamp(age/12,0,1);
    c.save();
    c.globalAlpha=reduced?1:clamp(s.phaseT/8,0,1);
    c.fillStyle='#06110fe6';c.fillRect(x,y,width,h);
    c.fillStyle=tie?'#91dacf':'#e2cc8a';
    for(const side of [-1,1]){
      c.fillRect(640+side*(width/2+4),y,3,h);
      c.fillRect(640+side*(width/2+14),y+h/2,side*86*progress,2);
    }
    c.textAlign='center';c.font='900 46px ui-monospace,monospace';
    c.fillStyle='#fff5d9';c.fillText(title,640,y+53);
    if(note){c.fillStyle='#e2cc8a';c.font='bold 20px ui-monospace,monospace';c.fillText(note,640,y+83);}
    c.restore();
  }

  // One shared card, reset per match. No extra RAF, timeout or input lock.
  function result(canvas,s,reduced=false,paused=false){
    if(!s.finished)return;
    const now=root.performance.now();
    let card=cards.get(canvas);
    if(card?.state!==s){
      card={state:s,elapsed:0,last:now,frame:-1};
      cards.set(canvas,card);
      canvas.hidden=true;
    }
    if(!paused&&!card.paused)card.elapsed+=Math.min(100,now-card.last);
    card.paused=paused;
    card.last=now;
    const age=reduced?100:Math.min(100,Math.floor(card.elapsed*.06));
    if(age===card.frame && card.reduced===reduced && !card.loading)return;
    card.loading=false;
    card.frame=age;card.reduced=reduced;
    const actors=[s.a,s.b],parts=[];
    for(const p of actors){
      const face=p.slot?-1:1;
      const type=s.winner<0?'nul':s.winner===p.slot?'resultat':p.life<=0?'auSol':'repos';
      const assembly=machinePose(p.f,face,type,age,reduced);
      if(assembly&&root.CQC_PASS18_MACHINES.ready(p.f,{face})){
        parts.push({p,face,frame:assembly,type,articulated:true});
        continue;
      }
      const frame=assembly?null:pose(p.f,face,type,age,reduced);
      if(!frame){
        // Keep a machine or an unsupported outfit in its own channel. A
        // signed transmission never substitutes a different body or skin.
        if(info(p.f))parts.push({p,face,frame:null,type});
        continue;
      }
      const sprites=root.CQC_COMBAT_SPRITES,action=sprites.actionName(frame,playable(p.f));
      const status=sprites.status(p.f.uid,{costume:p.f.costume,action,face});
      if(!status.ready){
        // The last drawing may still be decoding when reduced motion
        // selects it immediately. Retry on the existing display clock.
        if(status.states?.includes('loading'))card.loading=true;
        continue;
      }
      parts.push({p,face,frame,type});
    }
    if(!parts.length || (s.winner>=0 && !parts.some(({p})=>p.slot===s.winner))){canvas.hidden=true;return;}
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);
    const glow=c.createLinearGradient(0,0,0,h);
    glow.addColorStop(0,'#07130f');glow.addColorStop(1,'#1d3c31');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    const span=w/parts.length;
    let shown=false;
    for(const [i,{p,face,frame,type,articulated}] of parts.entries()){
      const x=span*i,win=p.slot===s.winner;
      c.save();c.beginPath();c.rect(x,0,span,h);c.clip();
      c.fillStyle=win?'#dcc786':'#93b4a8';
      c.fillRect(x+8,h-12,span-16,3);
      c.font='bold 26px ui-monospace,monospace';c.textAlign=p.slot?'right':'left';
      c.fillText('J'+(p.slot+1),x+(p.slot?span-23:23),39);
      if(!frame){
        const color=root.CQC_MOTIFS.ink[info(p.f)[1]];
        c.textAlign='center';c.fillStyle=color;c.font='bold 27px system-ui,sans-serif';
        c.fillText(p.f.name,x+span/2,98,span-52);
        c.fillStyle='#e6eee9';c.font='23px system-ui,sans-serif';
        c.fillText(root.CQC_REPLIQUES[p.f.uid],x+span/2,139,span-44);
        c.fillStyle=color;c.fillRect(x+span*.33,174,span*.34,2);
        const cue=win?'resultat':s.winner<0?'nul':p.life<=0?'ko':'defaite';
        accent(c,p.f,face,cue,age,x+span/2,h-26,92,reduced);
        shown=true;c.restore();continue;
      }
      c.fillStyle='#01100cb3';c.beginPath();c.ellipse(x+span/2,h-26,136,11,0,0,Math.PI*2);c.fill();
      const box={x:x+10,y:4,width:span-20,height:h-18,padding:6};
      if(win)accent(c,p.f,face,type,age,x+span/2,h-26,h-42,reduced);
      if(!articulated||p.f.uid==='core__cunningham')gesture(p.f,frame,type,age,reduced);
      const drawn=articulated?drawMachineFitted(c,p.f,box,face,frame):
        root.CQC_COMBAT_SPRITES.drawFitted(c,p.f,box,face,{...frame,inMatch:true,entityKey:'resultat-'+p.slot});
      shown=drawn||shown;
      c.restore();
    }
    canvas.hidden=!shown;
    // Finishers can postpone this card. Count its first visible paint,
    // including the case where a sprite had to finish decoding.
    if(shown&&!card.stamped){
      card.stamped=true;
      if(!paused)root.CQC_BRUITAGES?.stamp?.();
    }
  }
  root.CQC_RITUELS_MATCH=Object.freeze({eligible:(fighter,face)=>!!sheet(fighter,face),
    tauntFrames,durations,beats,beatAt,accentFrame,fallY,pose,articulate,machinePose,drawMachineFitted,accent,drawActor,stageCue,actor,banner,result,finish});
})(globalThis);
