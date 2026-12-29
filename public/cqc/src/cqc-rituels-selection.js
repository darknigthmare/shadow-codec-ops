/* The normal canvases remain the source of truth. Temporary layers have a
 * separate lifetime per side, never change the selection, and own no images. */
(function(root){
  'use strict';
  const sides=new Map();
  const player=canvas=>canvas.id==='p1Portrait'?1:canvas.id==='p2Portrait'?2:0;
  const identity=f=>f.uid+'|'+(f.costume||'original');
  let screen,options;

  function enabled(){
    return screen&&!screen.classList.contains('hidden')&&!document.hidden&&options.motion()&&typeof screen.animate==='function';
  }
  function remove(s,node){
    if(!node)return;
    for(const animation of node.getAnimations())animation.cancel();
    node.remove();s.nodes.delete(node);
  }
  function stop(s){
    if(!s)return;
    s.pending=false;
    s.mobileFx?.cancel();s.mobileFx=null;
    for(const animation of s.cards||[])animation.cancel();
    for(const timer of s.timers)clearTimeout(timer);
    s.timers.clear();
    for(const node of s.nodes)remove(s,node);
    s.previous=s.incoming=s.exit=null;
  }
  function later(s,delay,run){
    const timer=setTimeout(()=>{
      s.timers.delete(timer);
      if(sides.get(s.side)!==s)return;
      if(!enabled()){stop(s);return}
      run();
    },delay);
    s.timers.add(timer);
  }
  function layer(s,host,node){
    node.setAttribute('aria-hidden','true');
    node.dataset.player=String(s.side);
    host.append(node);s.nodes.add(node);
    return node;
  }
  function surface(s,kind){
    const node=s.canvas.cloneNode(false);
    node.removeAttribute('id');node.removeAttribute('role');node.removeAttribute('aria-label');
    node.className='cqc-transition '+kind;
    return layer(s,s.canvas.parentElement,node);
  }
  function cue(s,host,kind){
    if(!host?.offsetWidth)return;
    const node=document.createElement('span');
    node.className='cqc-selection-cue';node.dataset.kind=kind;
    layer(s,host,node);
    const release=kind==='release',time=release?300:650;
    const uid=release?s.leaving:s.uid;
    const color=root.CQC_MOTIFS?.ink[root.CQC_GESTES?.[uid]?.[1]];
    if(color)node.style.setProperty('--ink',color);
    const slice=s.side===1?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
    node.animate(release?[{opacity:.85,clipPath:'inset(0)'},{opacity:0,clipPath:slice}]:
      [{opacity:0},{opacity:.9,offset:.18},{opacity:.72,offset:.55},{opacity:0}],
      {duration:time,easing:'ease-out',fill:'both'});
    later(s,time,()=>remove(s,node));
  }
  function thumbnail(uid){
    return [...screen.querySelectorAll('#roster .fighter-card')].find(card=>card.dataset.uid===uid)?.querySelector('.fighter-portrait-pass10');
  }
  // Fit both independently drawn sides to the wider silhouette. This also
  // keeps machines with their own costume texture on the same baseline.
  function machineBox(f,box){
    const api=root.CQC_COMBAT_SPRITES,m=root.CQC_PASS18_MACHINES;
    const sizes=[1,-1].map(side=>m.bounds(m.physical(f.uid,side))).filter(Boolean);
    const platform=f.uid==='core__cunningham';
    if(!sizes.length&&!platform)return box;
    const aspect=platform?260/445:Math.max(...sizes.map(b=>b.width/b.height));
    const pixels=root.CQC_PASS19_WORLD_SCALE.height(f).pixels;
    const fit=api.selectionFrame(box,pixels,aspect);
    return {...box,y:fit.floor-fit.height,height:fit.height,padding:0,alignBottom:true,selection:true};
  }
  function machinePortrait(canvas,f){
    const machines=root.CQC_PASS18_MACHINES,face=options.face(canvas);
    if(!machines.ready(f,{face}))return false;
    const {width,height}=canvas,c=canvas.getContext('2d');
    machines.cancelPortrait(canvas);
    c.clearRect(0,0,width,height);
    const box=machineBox(f,{x:0,y:0,width,height});
    return machines.drawFitted(c,f,box,face,{action:'idle',frame:0});
  }
  // A menu performance stretches the existing score in wall time. Combat
  // still reads exactly the same ticks, clips and equipment as before.
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  // Similar names can denote a person, a unit or a quadruped. Resolve
  // locomotion by identity before consulting the individual score.
  const routes=new Map();
  function route(style,...uids){for(const uid of uids)routes.set(uid,style)}
  route('bound','core__blade_wolf');
  route('trail','archive__chris_survive');
  route('patrol','archive__dan_survive');
  route('aid','archive__miranda_survive');
  route('brace','archive__nicholas_survive');
  route('transmission','archive__goodluck');
  route('workshop','npc53__enrique_survive');
  route('porter','npc53__joseph_gruen_survive');
  route('triage','npc53__chloe_dubois_survive');
  route('scent','archive__ddog');
  route('vault','archive__snake_tts');
  route('pulse','roster50__ames_mgs2');
  route('escort','roster50__johnson_mgs2');
  route('catwalk','completion44__gurlukovich_merc_44');
  route('trial','archive__raiden_vr');
  route('checkpoint','completion44__saintlogic_guard_44');
  route('marsh','core__snake_mg2');
  route('bivouac','archive__captain');
  route('zanzi','core__ninja_mg2');
  route('track','core__crying_wolf');
  route('echo','archive__elisa');
  route('duet','npc53__elsie_frances_acid');
  route('glide','archive__gustava_heffner');
  route('lieutenant','roster51__pliskin_mgs2');
  route('guide','archive__ishmael');
  route('embrace','archive__laughing_beauty');
  route('mimic','core__laughing_octopus');
  route('ember','archive__man_on_fire');
  route('terminal','roster50__otacon_mgs1');
  route('takeoff','archive__raging_beauty');
  route('suspension','archive__screaming_beauty');
  route('secretary','npc53__tatyana_mgs3');
  route('vulcan','core__raven');
  route('plating','completion44__armored_wanderer_44');
  route('maw','pass19__big_mouth_survive');
  route('crawl','pass19__crawler_survive');
  route('frost','pass19__frostbite_survive');
  route('artillery','pass19__mortar_survive');
  route('pursuit','pass19__tracker_survive');
  route('wander','pass19__wanderer_survive');
  route('fuse','completion44__wanderer_bomber_44');
  route('recon','completion44__diamond_dogs_scout_44');
  route('scout','archive__chico_pw');
  route('tandem','pass19__dwarf_gekko_humanoid_mgr');
  route('defy','archive__eli');
  route('strings','core__owl');
  route('decoy','oc__parallaxe');
  route('breath','npc53__paz_gz');
  route('memory','npc53__paz_phantom_tpp');
  route('salute','roster51__galvez_pw');
  route('shell','core__skull_armor');
  route('launch','roster50__sunny_mgr');
  route('trance','archive__tretij');
  route('infiltrate','core__snake_mg1');
  route('sprint','core__runner_mg2');
  route('tripwire','core__redblaster_mg2');
  route('thicket','core__jungle_evil');
  route('draw','archive__snake_acid_mobile');
  route('mask','core__clown');
  route('double','archive__lucy_acid2');
  route('mind','roster51__mantis_tts');
  route('sentry','core__shotmaker');
  route('burst','core__machinegun_kid');
  route('thruster','core__firetrooper');
  route('boomerang','core__dirtyduck');
  route('trot','npc53__boss_horse_mgs3','archive__dhorse');
  route('cover','core__wolf','roster51__wolf_tts','core__quiet','core__end','completion44__navy_seal_44');
  route('dash','core__raiden','core__raiden_mgs4','archive__raiden_rising_proto',
    'core__fox','roster51__grayfox_tts','core__sam','core__monsoon','core__olga_ninja',
    'core__null_mpo','archive__fox_plus','core__vamp','core__vamp_mgs4');
  route('hover','core__screaming_mantis','core__mantis');
  route('flight','core__raging_raven','core__cunningham','npc53__end_parrot_mgs3');
  route('signal','core__skull_mist','core__skull_sniper','roster51__sorrow_mgs3',
    'roster51__sorrow_delta','archive__decoy','roster51__decoy_tts','archive__virgil_at9',
    'roster50__colonel_ai_mgs2');
  route('weight','roster51__raven_tts','core__armstrong','core__sundowner',
    'archive__golab','completion44__gru_heavy_44','archive__walker_gear');
  route('skid','core__fatman','completion__mk2_mgs4','completion__dwarf_gekko_mgs4',
    'pass19__love_box_pw','pass19__box_tank_pw','pass19__box_tank_stun_pw','pass19__box_tank_smoke_pw',
    'pass19__bomb_box_pw','pass19__stun_box_pw','pass19__smoke_box_pw','pass19__assassin_box_pw','pass19__rescue_box_pw');
  route('pause','archive__scott_dolph','archive__skull_face','npc53__skull_face_gz');
  route('hindStep','pass19__gekko_mgr');
  route('silo','pass19__gekko_missile_mgs4');
  route('breach','pass19__gekko_suicide_mgs4');
  route('overcoat','pass19__dwarf_gekko_trenchcoat_mgs4');
  route('probe','completion__mk3_mgs4');
  route('knuckle','pass19__mastiff_mgr');
  route('talon','pass19__raptor_mgr');
  route('rail','pass19__fenrir_mgr');
  route('rotor','pass19__hammerhead_mgr');
  route('bank','pass19__slider_mgr');
  route('piston','core__khamsin');
  route('siege','npc53__arthropod_pod_pw');
  route('updraft','npc53__avian_pod_pw');
  route('verdict','npc53__mammal_pod_pw');
  route('coil','npc53__reptile_pod_pw');
  route('replica','npc53__al_ai_mgs4');
  route('static','npc53__gw_ai_mgs4');
  route('hub','npc53__jd_ai_mgs4');
  route('sonar','npc53__tj_ai_mgs4');
  route('gate','npc53__tr_ai_mgs4');
  route('sheath','pass40__raiden_r00');
  route('weight','completion44__werewolf_pmc_44');
  route('cover','completion44__praying_mantis_pmc_44');
  route('pause','completion44__raven_sword_pmc_44');
  function performanceFor(f,type,costume){
    const uid=f.uid, motif=root.CQC_GESTES?.[uid]?.[1];
    const R=root.CQC_RITUELS_MATCH, beats=R.beats(f,type)||[];
    const first=beats[0]?.code;
    let style;
    if(costume)style='relay';
    else if(f.costume==='metalgear'||f.costume?.startsWith('oc-metalgear-'))style='weight';
    else if(f.costume==='zombie'||f.costume==='zombie-archive')style='stagger';
    else if(routes.has(uid))style=routes.get(uid);
    else if(root.CQC_PASS18_MACHINES?.hasComposite(f))style='weight';
    else if(motif==='eclair')style='dash';
    else if(['brume','reflet','spirale'].includes(motif))style='signal';
    else if(first==='c'||['oeil','trace','cible','neige'].includes(motif))style='cover';
    else if(first==='i'||['carte','note','cadran','fleur'].includes(motif))style='pause';
    else style='step';
    const weight={dash:0,skid:1,bound:1,trot:2,step:2,cover:3,signal:3,flight:3,pause:4,hover:4,pulse:4,escort:5,
      hindStep:3,silo:5,breach:1,overcoat:4,probe:2,knuckle:4,talon:1,rail:2,rotor:5,bank:1,piston:5,
      siege:5,updraft:3,verdict:5,coil:1,replica:3,static:2,hub:5,sonar:4,gate:3,sheath:0,
      trail:2,patrol:3,aid:4,brace:5,transmission:5,workshop:2,porter:5,triage:3,
      scent:4,vault:1,catwalk:4,trial:0,checkpoint:5,marsh:3,bivouac:4,zanzi:0,track:2,echo:4,duet:2,glide:3,lieutenant:2,guide:4,embrace:3,mimic:4,
      ember:5,terminal:4,takeoff:1,suspension:4,secretary:2,vulcan:5,
      plating:4,maw:5,crawl:1,frost:4,artillery:5,pursuit:1,wander:4,fuse:3,recon:2,
      scout:3,tandem:2,defy:1,strings:4,decoy:2,breath:5,memory:5,salute:4,shell:5,launch:2,trance:4,
      infiltrate:3,sprint:0,tripwire:5,thicket:4,draw:2,mask:3,double:4,mind:5,
      sentry:4,burst:1,thruster:5,boomerang:2,weight:5,stagger:5}[style]||0;
    const out=type==='retrait';
    const duration=costume?(out?320:870):(out?650:1450)+weight*(out?30:80)+Math.min(4,beats.length)*(out?10:25);
    return {style,duration,beats};
  }

  // Local coordinates point towards the opponent. In both directions the
  // feet settle at (0,0) before control returns to the exact idle portrait.
  function path(track,p,out){
    const t=out?1-p:p, t0=smooth(t/.68), t1=smooth((t-.12)/.43);
    const pulse=(from,to)=>Math.sin(Math.PI*smooth((t-from)/(to-from)));
    const arrive=1-smooth(t/.6);
    let x=0,y=0,alpha=smooth(t/.31),scan=0;
    switch(track.style){
      case 'quick':
        x=-.07*(1-smooth(t/.65));alpha=.88+.12*smooth(t/.4);break;
      case 'pulse':
        // Two short, uneven beats as Ames checks himself among the hostages.
        x=-.49*(1-smooth(t/.33))-.11*(1-smooth((t-.45)/.2));
        y=-.012*pulse(.02,.31)-.009*pulse(.45,.56)-.005*pulse(.58,.68);break;
      case 'escort':
        // Johnson stops behind his guard, then steps into the light.
        x=-.48*(1-smooth(t/.35))-.3*(1-smooth((t-.51)/.28));
        y=-.016*pulse(.04,.35)-.014*pulse(.51,.79);break;
      // The three bipeds transfer their weight before lifting a foot. Only
      // the breaching model commits to a continuous forward charge.
      case 'hindStep':
        x=out?-.22*smooth(p/.32)-.72*smooth((p-.38)/.57):
          -.55*(1-smooth(t/.35))-.34*(1-smooth((t-.37)/.31))+.03*pulse(.62,.87);
        y=-.037*pulse(.01,.32)-.022*pulse(.38,.67);break;
      case 'silo':
        x=out?.018*pulse(.74,.97)-.86*smooth((p-.34)/.63):
          -.71*(1-smooth(t/.48))-.12*(1-smooth((t-.58)/.19));
        y=-.021*pulse(.05,.46)-.008*pulse(.59,.77);break;
      case 'breach':
        x=out?-.91*smooth(p/.57):-.98*(1-smooth(t/.48))+.055*pulse(.43,.64);
        y=-.02*(pulse(.01,.17)+pulse(.17,.33)+pulse(.33,.48));break;
      case 'overcoat':
        x=out?-.19*smooth(p/.29)-.57*smooth((p-.43)/.5):
          -.31*(1-smooth(t/.22))-.17*(1-smooth((t-.34)/.23))-.28*(1-smooth((t-.6)/.2));
        y=-.014*pulse(.13,.25)-.018*pulse(.5,.63);break;
      case 'probe':
        x=out?.034*pulse(.82,.98)-.92*smooth((p-.15)/.55):
          -.88*(1-smooth(t/.43))+.072*pulse(.39,.6)-.018*pulse(.62,.81);
        alpha*=1-.24*pulse(.41,.6);break;
      case 'knuckle':
        x=out?-.13*smooth(p/.3)-.77*smooth((p-.35)/.48):
          -.64*(1-smooth(t/.38))-.26*(1-smooth((t-.47)/.29));
        y=-.062*pulse(.04,.34)-.019*pulse(.52,.73);break;
      case 'talon':
        x=out?-.74*smooth((p-.1)/.48)-.21*smooth((p-.63)/.25):
          -.22*(1-smooth(t/.24))-.73*(1-smooth((t-.25)/.45));
        y=out?-.096*pulse(.43,.9):-.087*pulse(.27,.65);break;
      case 'rail':
        x=out?.052*pulse(.68,.94)-.91*smooth((p-.28)/.48):
          -.77*(1-smooth(t/.36))-.18*(1-smooth((t-.48)/.25));
        y=-.052*pulse(.02,.33)-.012*pulse(.48,.72);break;
      case 'rotor':
        x=out?-.92*smooth((p-.25)/.68):-.87*(1-smooth(t/.57))+.04*pulse(.48,.81);
        y=out?-.09*smooth(p/.35):-.11*(1-smooth((t-.2)/.48))-.018*pulse(.65,.94);break;
      case 'bank':
        x=out?-.94*smooth(p/.68):-.99*(1-smooth(t/.46))+.067*pulse(.44,.67);
        y=out?-.15*smooth(p/.59):-.13*(1-smooth(t/.32))-.04*pulse(.31,.77);break;
      case 'piston':
        x=out?-.34*smooth(p/.46)-.51*smooth((p-.53)/.44):
          -.59*(1-smooth(t/.41))-.26*(1-smooth((t-.5)/.32))+.019*pulse(.77,.91);
        y=-.013*pulse(.04,.38)-.009*pulse(.52,.81);break;
      // Four AI pods. The trajectory follows the platform that carried it.
      case 'siege':
        x=out?-.76*smooth((p-.24)/.76):-.8*(1-smooth(t/.66))+.029*pulse(.59,.81);
        y=-.006*(pulse(.02,.16)+pulse(.16,.3)+pulse(.3,.44)+pulse(.44,.59));break;
      case 'updraft':
        x=out?-.82*smooth(p/.78):-.68*(1-smooth(t/.63))-.16*(1-smooth((t-.63)/.21));
        y=out?-.13*smooth(p/.51):-.12*pulse(.01,.67)-.021*pulse(.67,.92);break;
      case 'verdict':
        x=out?-.78*smooth((p-.42)/.55):
          -.53*(1-smooth(t/.39))-.22*(1-smooth((t-.61)/.25));
        scan=smooth(t/.68);alpha*=1-.16*pulse(.39,.61);break;
      case 'coil':
        x=out?-.24*smooth(p/.2)-.62*smooth((p-.27)/.43):
          -.93*(1-smooth(t/.41))+.058*pulse(.36,.57)-.032*pulse(.57,.76);
        y=-.053*pulse(.17,.4);break;
      // The five network projections lock on, break up or echo at different times.
      case 'replica':
        x=-.41*(1-smooth(t/.43))-.083*pulse(.41,.56)-.038*pulse(.56,.74);
        scan=smooth(t/.46);alpha*=1-.36*pulse(.4,.55);break;
      case 'static':
        x=-.27*(1-smooth(t/.56))+.044*pulse(.24,.37)-.024*pulse(.38,.55);
        scan=smooth(t/.57);alpha*=1-.31*pulse(.29,.41)-.19*pulse(.44,.54);break;
      case 'hub':
        x=-.055*(1-smooth(t/.65));y=-.085*(1-smooth((t-.15)/.57));
        scan=smooth(t/.71);alpha=smooth(t/.51);break;
      case 'sonar':
        x=-.32*(1-smooth(t/.34))-.09*(1-smooth((t-.53)/.24));
        scan=smooth(t/.38);y=-.032*pulse(.27,.54)-.016*pulse(.54,.81);break;
      case 'gate':
        x=-.43*(1-smooth(t/.37))-.21*(1-smooth((t-.43)/.22));
        scan=smooth(t/.62);alpha=smooth(t/.47);break;
      case 'sheath':
        x=out?.025*pulse(.69,.94)-.96*smooth((p-.29)/.37):
          -.23*(1-smooth(t/.21))-.76*(1-smooth((t-.22)/.23))+.04*pulse(.41,.65);
        y=-.024*pulse(.24,.43);break;
      case 'trail':
        // Chris checks the dust midway, then takes the clear path.
        x=out?-.22*smooth(p/.24)-.65*smooth((p-.4)/.48):
          -.52*(1-smooth(t/.32))-.34*(1-smooth((t-.52)/.25))-.034*pulse(.34,.52);
        break;
      case 'patrol':
        // Dan strides to the line and holds it until the last moment.
        x=out?.032*pulse(.65,.97)-.83*smooth((p-.34)/.58):
          -.87*(1-smooth(t/.46))+.035*pulse(.4,.62)-.019*pulse(.64,.81);
        y=-.012*pulse(.02,.23)-.012*pulse(.23,.46);break;
      case 'aid':
        // Miranda stops beside the stretcher before stepping to the front.
        x=out?-.42*smooth(p/.45)-.32*smooth((p-.59)/.35):
          -.29*(1-smooth(t/.27))-.45*(1-smooth((t-.48)/.32));
        y=-.006*pulse(.04,.27)-.014*pulse(.48,.8);break;
      case 'brace':
        // Nicholas checks his barricade with a short, braced second step.
        x=out?-.12*smooth(p/.32)-.71*smooth((p-.49)/.44):
          -.66*(1-smooth(t/.43))-.17*(1-smooth((t-.6)/.17))+.025*pulse(.74,.87);
        y=-.011*pulse(.1,.43)-.007*pulse(.6,.77);break;
      case 'transmission':
        // The second movement of Goodluck's transmission arrives late.
        x=out?-.45*smooth(p/.35)-.14*smooth((p-.58)/.24):
          -.44*(1-smooth(t/.34))-.15*(1-smooth((t-.62)/.2));
        alpha*=1-.15*pulse(.36,.5)-.08*pulse(.51,.62);break;
      case 'workshop':
        // Enrique slides into a crouch and steadies himself against the wind.
        x=out?-.31*smooth(p/.27)-.55*smooth((p-.3)/.45):
          -.86*(1-smooth(t/.53))+.048*pulse(.44,.67)-.02*pulse(.68,.84);
        y=-.009*pulse(.06,.32)-.008*pulse(.65,.83);break;
      case 'porter':
        // Joseph takes three progressively shorter steps under the load.
        x=out?-.18*smooth(p/.26)-.26*smooth((p-.32)/.25)-.32*smooth((p-.66)/.29):
          -.36*(1-smooth(t/.28))-.25*(1-smooth((t-.32)/.22))-.15*(1-smooth((t-.62)/.19));
        y=-.012*pulse(.02,.28)-.009*pulse(.32,.54)-.006*pulse(.62,.81);break;
      case 'triage':
        // Chloé crosses quickly, pauses to assess and backs out carefully.
        x=out?-.15*smooth(p/.32)-.63*smooth((p-.43)/.53):
          -.6*(1-smooth(t/.29))-.18*(1-smooth((t-.55)/.28))+.023*pulse(.27,.49);
        y=-.019*pulse(.01,.29)-.009*pulse(.55,.83);break;
      case 'scent':
        if(out){
          // Crouch at the signal, then bound backwards in one motion.
          x=.026*pulse(.62,.95)-.88*smooth((p-.31)/.62);
          y=-.043*pulse(.12,.65);
          break;
        }
        // Follow the trail, check the scent and spring the last short distance.
        x=-.49*(1-smooth(t/.32))-.34*(1-smooth((t-.53)/.29))+.022*pulse(.32,.54);
        y=-.013*pulse(.06,.3)-.033*pulse(.54,.82);
        break;
      case 'vault':
        if(out){
          // One check step, then slip away under cover.
          x=-.17*smooth(p/.26)-.69*smooth((p-.38)/.52);
          y=-.015*pulse(.72,.99);
          break;
        }
        // A low approach followed by a fast rise and a checked landing.
        x=-.26*(1-smooth(t/.2))-.63*(1-smooth((t-.19)/.39))+.042*pulse(.5,.8);
        y=-.048*pulse(.18,.56)-.007*pulse(.57,.74);
        break;
      case 'catwalk':
        // Heavy boots on a steel grating. Listen between steps, then brace.
        x=-.51*(1-smooth(t/.32))-.34*(1-smooth((t-.52)/.29));
        y=-.024*pulse(.02,.31)-.016*pulse(.52,.81);
        break;
      case 'trial':
        // From a low start, the trainee checks the dash just past the mark.
        x=-.88*(1-smooth((t-.13)/.41))+.047*pulse(.44,.77);
        y=-.023*pulse(.17,.5);
        scan=smooth(t/.25);
        break;
      case 'checkpoint':
        // Stop at the reader and take one short step through the gate.
        x=-.65*(1-smooth(t/.39))-.14*(1-smooth((t-.64)/.2));
        y=-.011*pulse(.02,.38)-.009*pulse(.63,.84);
        break;
      case 'marsh':
        // Probe the ground at Zanzibar, draw back, then cross in one stride.
        x=-.27*(1-smooth(t/.24))-.55*(1-smooth((t-.44)/.36))-.05*pulse(.24,.51);
        y=-.008*pulse(0,.24)-.019*pulse(.45,.8);
        break;
      case 'bivouac':
        // Two strides into the dust, a low pause and one last push.
        // On departure, the Captain ducks before breaking from cover.
        if(out){
          x=-.13*smooth(p/.28)-.81*smooth((p-.36)/.56);
          y=-.012*pulse(.13,.58);
        }else{
          x=-.60*(1-smooth(t/.28))-.22*(1-smooth((t-.36)/.17))-.09*(1-smooth((t-.63)/.18));
          y=-.02*pulse(.01,.27)-.013*pulse(.36,.53)-.007*pulse(.63,.81);
        }
        break;
      case 'zanzi':
        // Schneider changes level before planting his feet after the dodge.
        x=-.76*(1-smooth(t/.23))-.16*(1-smooth((t-.39)/.22))+.057*pulse(.18,.4);
        y=-.046*pulse(.02,.23)-.012*pulse(.4,.6);
        if(out)x-=.065*pulse(.51,.89);break;
      case 'track':
        // Wolf runs low, stops to read the trail, then closes the last distance.
        x=-.73*(1-smooth(t/.33))-.31*(1-smooth((t-.6)/.18));
        y=-.029*pulse(.02,.17)-.019*pulse(.17,.33)-.021*pulse(.6,.78);
        if(out)x+=.038*pulse(.35,.58);break;
      case 'echo':
        // Elisa and Ursula interrupt each other's step.
        x=-.58*(1-smooth(t/.58))-.095*pulse(.37,.63)+.026*pulse(.64,.83);
        alpha*=1-.32*pulse(.31,.54);
        y=-.009*pulse(.12,.36)-.012*pulse(.56,.78);break;
      case 'duet':
        // A matched pair of steps, with a shorter response on the second beat.
        x=-.45*(1-smooth(t/.29))-.35*(1-smooth((t-.38)/.3));
        y=-.026*pulse(.02,.29)-.021*pulse(.38,.68);
        if(out)x+=.035*pulse(.68,.92);break;
      case 'glide':
        // Gustava pushes off once and brakes on the long outside edge.
        x=-.95*(1-smooth(t/.72))+.053*pulse(.43,.88);
        y=-.018*pulse(.1,.45)-.006*pulse(.65,.82);
        if(out)x-=.04*pulse(.32,.68);break;
      case 'lieutenant':
        // Pliskin checks the lane from cover and resumes a measured stride.
        x=-.46*(1-smooth(t/.24))-.24*(1-smooth((t-.41)/.16))-.15*(1-smooth((t-.58)/.16));
        y=-.008*pulse(0,.24)-.016*pulse(.41,.57)-.011*pulse(.58,.74);break;
      case 'guide':
        // Ishmael stops in the corridor and doubles back to signal his companion.
        x=-.72*(1-smooth(t/.44))-.12*pulse(.43,.77);
        y=-.012*pulse(.02,.22)-.009*pulse(.22,.44);
        if(out)x+=.042*pulse(.54,.91);break;
      case 'embrace':
        // Two short shudders give way to a lunge for the embrace.
        x=-.61*(1-smooth(t/.4))+.085*pulse(.5,.82);
        y=-.012*pulse(.22,.35)-.016*pulse(.35,.48)-.021*pulse(.5,.73);
        if(out)x-=.12*pulse(.41,.86);break;
      case 'mimic':
        // OctoCamo flickers once more when the suit contracts.
        x=-.29*(1-smooth(t/.67))+.032*pulse(.49,.65)-.019*pulse(.66,.8);
        alpha=smooth(t/.43)*(1-.57*pulse(.36,.6));
        y=-.008*pulse(.44,.62)-.008*pulse(.63,.78);break;
      case 'ember':
        // Volgin stops, smoulders and drives forward on a second heavy step.
        x=-.39*(1-smooth(t/.37))-.34*(1-smooth((t-.55)/.23));
        y=-.011*pulse(.06,.36)-.014*pulse(.55,.78);
        alpha*=1-.23*pulse(.39,.55)-.1*pulse(.58,.74);break;
      case 'terminal':
        // Otacon tests the edge of his cover before exposing himself.
        x=-.49*(1-smooth(t/.32))-.22*(1-smooth((t-.53)/.22))-.045*pulse(.34,.52);
        y=-.008*pulse(.08,.31)-.013*pulse(.53,.75);
        if(out)x-=.18*pulse(.34,.81);break;
      case 'takeoff':
        // Without wings she can only turn the launch into a small leap.
        x=-.68*(1-smooth(t/.55))+.025*pulse(.5,.74);
        y=-.076*pulse(.17,.53)-.011*pulse(.54,.69);break;
      case 'suspension':
        // Three irregular pulls, followed by a release of tension.
        x=-.26*(1-smooth(t/.18))-.32*(1-smooth((t-.28)/.14))-.15*(1-smooth((t-.57)/.16));
        y=-.035*pulse(.05,.4)-.021*pulse(.41,.74);break;
      case 'secretary':
        // Tatyana walks in openly but retreats in a single evasive movement.
        x=out?-.83*smooth((p-.18)/.5):-.44*(1-smooth(t/.38))-.19*(1-smooth((t-.43)/.29))+.022*pulse(.66,.84);
        y=out?-.012*pulse(.32,.69):-.015*pulse(.02,.37)-.012*pulse(.43,.72);break;
      case 'vulcan':
        // Two heavy footfalls. Let the cannon settle after the second stop.
        x=-.49*(1-smooth(t/.31))-.32*(1-smooth((t-.4)/.3))+.028*pulse(.69,.85);
        y=-.015*pulse(.02,.31)-.013*pulse(.4,.7)-.004*pulse(.7,.82);break;
      case 'plating':
        // The armoured shoulder plants first. Release the stance before backing out.
        x=-.51*(1-smooth(t/.37))-.2*(1-smooth((t-.42)/.28))+.018*pulse(.68,.85);
        y=-.013*pulse(0,.37)-.007*pulse(.42,.7);
        if(out)x-=.052*pulse(.68,1);break;
      case 'maw':
        // Hold the weight behind the jaws, then lunge and recoil.
        x=-.71*(1-smooth(t/.44))-.12*pulse(.32,.54)+.077*pulse(.54,.82);
        y=-.019*pulse(0,.44)-.027*pulse(.5,.71);
        if(out)x-=.13*pulse(.45,.83);break;
      case 'crawl':
        // Three low pulls. The rear contracts between each one.
        x=-.46*(1-smooth(t/.23))-.31*(1-smooth((t-.27)/.19))-.21*(1-smooth((t-.53)/.22));
        y=-.006*pulse(0,.23)-.005*pulse(.27,.46)-.004*pulse(.53,.75);break;
      case 'frost':
        // The breath dissipates in two waves before the claws find purchase.
        alpha=smooth(t/.52)*(1-.19*pulse(.43,.64));
        x=-.4*(1-smooth(t/.59))+.036*pulse(.52,.76);
        y=-.034*(1-smooth(t/.71));break;
      case 'artillery':
        // The base locks before the recoil. Unseat it before retreating.
        x=-.63*(1-smooth(t/.43))+(out?-.08:-.031)*pulse(.47,.71);
        y=-.009*pulse(0,.43)-.004*pulse(.48,.71);break;
      case 'pursuit':
        // A short hop locates the target. Cover the rest in one long bound.
        x=-.33*(1-smooth(t/.22))-.74*(1-smooth((t-.29)/.32))+.039*pulse(.58,.8);
        y=-.033*pulse(.02,.23)-.077*pulse(.29,.61)-.009*pulse(.61,.76);break;
      case 'wander':
        // One leg drags after the other. The last half-step catches the body.
        x=-.37*(1-smooth(t/.41))-.43*(1-smooth((t-.56)/.21))-.025*pulse(.39,.55);
        y=-.012*pulse(.06,.41)-.018*pulse(.56,.77);break;
      case 'fuse':
        // Accelerate in uneven bursts as the core pulses.
        x=-.4*(1-smooth(t/.43))-.26*(1-smooth((t-.47)/.18))-.14*(1-smooth((t-.67)/.1));
        y=-.008*pulse(.06,.43)-.012*pulse(.47,.65)-.019*pulse(.67,.77);
        alpha*=1-.14*pulse(.51,.68)-.09*pulse(.7,.82);break;
      case 'recon':
        // Check the approach from cover, take a low step, withdraw behind the guard.
        x=out?-.14*smooth(p/.24)-.83*smooth((p-.34)/.51):
          -.47*(1-smooth(t/.25))-.49*(1-smooth((t-.46)/.28))+.028*pulse(.25,.44);
        y=-.008*pulse(.02,.25)-.018*pulse(.46,.74);break;
      case 'scout':
        // Chico tests the clearing, shelters for a beat, then steps out.
        x=-.38*(1-smooth(t/.25))-.35*(1-smooth((t-.47)/.24))-.06*pulse(.24,.49);
        y=-.015*pulse(0,.25)-.026*pulse(.47,.71);break;
      case 'tandem':
        // Each Tripod counterbalances its partner as the pair stops.
        x=-.58*(1-smooth(t/.38))-.21*(1-smooth((t-.39)/.27))
          +.022*pulse(.32,.54)-.018*pulse(.64,.83);
        y=-.028*pulse(.01,.38)-.016*pulse(.39,.66)-.006*pulse(.66,.83);break;
      case 'defy':
        // Eli steps into the opponent's space, even before breaking away.
        x=out?.072*pulse(0,.39)-.96*smooth((p-.27)/.64):
          -.93*(1-smooth(t/.34))+.085*pulse(.25,.55)+.028*pulse(.54,.76);
        y=-.025*pulse(0,.34)-.012*pulse(.34,.55);break;
      case 'strings':
        // A short pull on the wire, a pause, then the delayed response.
        x=-.33*(1-smooth(t/.27))-.31*(1-smooth((t-.49)/.19))+.019*pulse(.69,.85);
        y=-.009*pulse(.03,.27)-.035*pulse(.46,.69)-.007*pulse(.69,.8);break;
      case 'decoy':
        // Parallaxe leaves a false opening before changing the distance.
        x=-.74*(1-smooth(t/.32))+.051*pulse(.22,.44)-.16*pulse(.4,.72);
        y=-.022*pulse(0,.32)-.014*pulse(.44,.67);
        alpha*=1-.36*pulse(.36,.6);break;
      case 'breath':
        // Ground Zeroes. A cautious step and a long recovery in cover.
        x=-.41*(1-smooth(t/.43))-.094*(1-smooth((t-.62)/.22));
        alpha=smooth(t/.46);
        y=-.008*pulse(0,.43)-.006*pulse(.42,.72)-.004*pulse(.72,.9);break;
      case 'memory':
        // The medical platform apparition fades in like a developing print.
        x=-.075*(1-t0)+.017*pulse(.38,.81);
        y=-.037*(1-t0)-.014*pulse(.24,.8);
        alpha=smooth(t/.61)*(1-.21*pulse(.49,.76));break;
      case 'salute':
        // Gálvez finishes his greeting before making the last half-step.
        x=-.5*(1-smooth(t/.39))-.16*(1-smooth((t-.58)/.24));
        y=-.017*pulse(0,.39)-.005*pulse(.38,.56)-.012*pulse(.58,.82);break;
      case 'shell':
        // The parasite armour comes to rest in two heavy, locking steps.
        x=-.63*(1-smooth(t/.32))-.22*(1-smooth((t-.48)/.25))-.014*pulse(.73,.83);
        y=-.013*pulse(0,.32)-.006*pulse(.32,.41)-.012*pulse(.48,.73);break;
      case 'launch':
        // Three accelerating beats lead into Sunny's forward step at Solis.
        x=-.31*(1-smooth(t/.29))-.19*(1-smooth((t-.29)/.22))-.17*(1-smooth((t-.51)/.16));
        y=-.016*pulse(0,.29)-.012*pulse(.29,.51)-.01*pulse(.51,.67);break;
      case 'trance':
        // Tretij hangs still, then answers a sudden psychic impulse.
        x=-.23*(1-smooth((t-.28)/.32))+.038*pulse(.48,.78);
        y=-.14*(1-smooth((t-.4)/.4))-.046*pulse(.25,.59);
        alpha=smooth(t/.38);break;
      case 'infiltrate':
        // MG1 Snake probes the opening, hesitates, then crosses to cover.
        x=-.44*(1-smooth(t/.28))-.33*(1-smooth((t-.42)/.24))-.032*pulse(.26,.46);
        y=-.013*pulse(0,.28)-.021*pulse(.42,.66);break;
      case 'sprint':
        // The runner pushes off from a low start. On release he first
        // leans into the turn, then clears the panel in a single stride.
        if(out){
          x=.042*pulse(0,.32)-1.04*smooth((p-.26)/.59);
          y=-.019*pulse(.26,.52)-.03*pulse(.52,.85);
        }else{
          x=-1.01*(1-smooth((t-.08)/.37))+.063*pulse(.34,.58);
          y=-.018*pulse(.08,.27)-.029*pulse(.27,.45)-.009*pulse(.45,.58);
        }
        break;
      case 'tripwire':
        // Red Blaster stops at the wire and steps over it deliberately.
        x=-.45*(1-smooth(t/.31))-.24*(1-smooth((t-.52)/.25));
        y=-.009*pulse(0,.31)-.043*pulse(.51,.77);break;
      case 'thicket':
        // Jungle Evil emerges in two low steps, staying concealed between them.
        x=-.39*(1-smooth(t/.23))-.19*(1-smooth((t-.48)/.2));
        alpha=smooth(t/.23)*(.46+.54*smooth((t-.44)/.28));
        y=-.007*pulse(0,.23)-.009*pulse(.48,.68);break;
      case 'draw':
        // A short card turn precedes the second move on the grid.
        x=-.38*(1-smooth(t/.22))-.35*(1-smooth((t-.39)/.23));
        y=-.016*pulse(0,.22)-.016*pulse(.39,.62);
        scan=smooth(t/.36);break;
      case 'mask':
        // Clown breaks the silhouette at the feint, then swaps stance.
        x=-.61*(1-smooth(t/.35))+.056*pulse(.29,.51)-.07*pulse(.48,.73);
        alpha*=1-.56*pulse(.36,.6);
        y=-.015*pulse(0,.35)-.019*pulse(.49,.73);break;
      case 'double':
        // Lucy makes a false start before committing to the second step.
        x=-.54*(1-smooth(t/.24))-.19*(1-smooth((t-.49)/.26))-.1*pulse(.24,.5);
        y=-.013*pulse(0,.24)-.008*pulse(.26,.48)-.018*pulse(.49,.75);break;
      case 'mind':
        // The remake's Mantis briefly reverses his drift before landing.
        x=-.26*(1-t0)+.047*pulse(.14,.47)-.035*pulse(.43,.79);
        y=-.23*(1-t0)-.052*pulse(.34,.78)-.011*pulse(.75,.92);
        alpha=smooth(t/.44);break;
      case 'sentry':
        // Shotmaker steps across the cell door and plants his weight at guard.
        x=-.68*(1-smooth(t/.32))-.14*(1-smooth((t-.38)/.18));
        y=-.018*pulse(0,.32)-.006*pulse(.38,.56);break;
      case 'burst':
        // The Kid brakes in two quick steps and absorbs a short burst.
        x=-.54*(1-smooth(t/.23))-.31*(1-smooth((t-.22)/.24))
          -.022*pulse(.62,.72)-.016*pulse(.71,.81)-.011*pulse(.8,.9);
        y=-.021*pulse(0,.23)-.016*pulse(.22,.46);break;
      case 'thruster':
        // A short assisted hop, followed by a slower transfer off the backpack.
        x=-.73*(1-smooth(t/.48))-.09*(1-smooth((t-.59)/.22));
        y=-.072*pulse(0,.48)-.008*pulse(.59,.81);break;
      case 'boomerang':
        // Dirty Duck leans past the mark and pulls back under cover.
        x=-.72*(1-smooth(t/.37))+.066*pulse(.18,.59)-.045*pulse(.58,.88);
        y=-.02*pulse(0,.37)-.012*pulse(.47,.67);break;
      case 'hover':
        x=-.18*(1-t0);y=-.3*(1-t0)-.048*pulse(.2,.82)-.009*pulse(.82,1);
        alpha=smooth(t/.48);break;
      case 'trot':
        x=-.94*(1-smooth(t/.68));y=-.026*(pulse(0,.23)+pulse(.23,.46)+pulse(.46,.69));break;
      case 'stagger':
        x=-.46*(1-smooth(t/.27))-.29*(1-smooth((t-.4)/.31))+.025*pulse(.71,.95);
        y=-.012*pulse(.07,.28)-.023*pulse(.43,.71);break;
      case 'flight':
        x=-.24*(1-t0);y=-.92*(1-t0)+.018*pulse(.62,.85)-.012*pulse(.85,1);break;
      case 'bound':
        x=-.98*(1-t1)+.022*pulse(.55,.74);
        y=-.13*pulse(.12,.55)-.02*pulse(.55,.77);break;
      case 'skid':
        x=-.92*arrive+.054*pulse(.56,.85); y=-.009*pulse(.54,.67);break;
      case 'dash':
        x=-1.05*(1-smooth((t-.09)/.29))+.045*pulse(.37,.58);
        y=-.022*pulse(.08,.38);break;
      case 'signal':
      case 'relay':
        scan=smooth(t/(track.style==='relay'?.56:.66));
        alpha=smooth(t/.42);x=-.025*(1-scan);break;
      case 'cover':
        x=-.53*arrive;alpha=smooth(t/.45);y=-.016*pulse(.28,.6);break;
      case 'pause':
        x=-.5*(1-smooth(t/.34))-.16*(1-smooth((t-.43)/.28));
        y=-.014*pulse(0,.34)-.012*pulse(.43,.71);break;
      default:{
        const heavy=track.style==='weight',stride=heavy?.39:.31;
        const lift=heavy?.011:.019;
        x=-.56*(1-smooth(t/stride))-.29*(1-smooth((t-stride)/stride));
        y=-lift*(pulse(0,stride)+pulse(stride,2*stride));
      }
    }
    return {x,y,alpha,scan};
  }

  // A card is shared by the two players. The equipped portraits above the
  // roster keep independent performances even during a mirror match.
  function cardMotion(s,f,track,out){
    const card=thumbnail(f.uid)?.querySelector('canvas');
    if(!card?.offsetWidth||card.closest('.fighter-card').classList.contains(s.side===1?'p2':'p1'))return;
    const sign=s.side===1?1:-1;
    // A thumbnail remains a control throughout a handoff. Echo the
    // individual path inside the selection camera's 2.5% safe inset.
    const inset=Math.min(card.clientWidth,card.clientHeight)*.02;
    const frames=Array.from({length:25},(_,i)=>{
      const p=i/24,step=path(track,p,out);
      const back=out?smooth((p-.67)/.33):0;
      const drift=(1-back)*inset/Math.max(1,Math.abs(step.x),Math.abs(step.y)*4);
      const alpha=out?Math.max(back,step.alpha):step.alpha;
      const mask=track.style==='signal'||track.style==='relay'||track.style==='draw'?1-Math.max(back,step.scan):0;
      return {opacity:.74+.26*alpha-.09*mask,
        transform:'translate('+(step.x*drift*sign)+'px,'+(step.y*4*drift)+'px)'};
    });
    s.cards.push(card.animate(frames,{duration:track.duration}));
  }

  function before(canvas,f){
    const side=player(canvas);
    if(!side||!screen)return;
    const old=sides.get(side),key=identity(f),zoom=canvas.dataset.zoom;
    const label=document.getElementById('mobile-costume-p'+side+'-pass17')?.previousElementSibling;
    if(label)label.textContent='J'+side+' · '+f.name;
    if(old?.key===key){
      if(old.zoom!==zoom){stop(old);old.zoom=zoom}
      return;
    }
    // A second choice interrupts the previous performance. Reusing an
    // almost transparent exit made a fast browse stay blank indefinitely.
    const quick=!!(old?.previous||old?.incoming||old?.pending);
    // During an interruption the main canvas may contain a new portrait
    // nobody has seen. Preserve the visible layers in their CSS paint order.
    const visible=[old?.incoming,old?.previous].filter(Boolean);
    if(!visible.length&&canvas.dataset.artState==='ready')visible.push(canvas);
    stop(old);
    const s={canvas,key,uid:f.uid,fighter:{...f},side,zoom,nodes:new Set(),timers:new Set(),pending:false};
    sides.set(side,s);
    if(!old||zoom==='true')return;
    if(!enabled()){
      if(!screen.classList.contains('hidden'))root.CQC_BRUITAGES?.choice?.(f,side,old.uid===f.uid?'costume':'quick');
      return;
    }
    s.leaving=old.uid;
    s.kind=old.uid===f.uid?'costume':'select';
    const track=performanceFor(f,'selection',s.kind==='costume');
    s.track=quick?{...track,style:'quick',duration:410}:track;
    const peer=sides.get(3-side),target=thumbnail(s.uid);
    // Taking the card the other player just released must stop its
    // withdrawal, without interrupting either player's large portrait.
    if(target&&peer){
      for(const animation of peer.cards||[])if(animation.effect?.target?.parentElement===target)animation.cancel();
      for(const node of peer.nodes)if(node.parentElement===target)remove(peer,node);
    }
    if(s.kind==='select'&&peer?.uid!==old.uid)cue(s,thumbnail(old.uid),'release');
    cue(s,target,s.kind);
    const mobile=document.getElementById('mobile-costume-p'+side+'-pass17')?.closest('.cqc-wardrobe-slot-pass19');
    if(mobile?.offsetWidth&&!quick){
      s.cards=[];
      if(s.kind==='select')cardMotion(s,old.fighter,performanceFor(old.fighter,'retrait',false),true);
      cardMotion(s,f,s.track,false);
    }
    if(mobile?.offsetWidth){
      const ink=root.CQC_MOTIFS?.ink[root.CQC_GESTES?.[f.uid]?.[1]]||'#efcf82';
      const flashes=s.track.beats.map(({start,code})=>({
        boxShadow:'inset 0 -'+({i:1,g:4,c:2,u:5,w:3}[code]||2)+'px '+ink,
        offset:start/root.CQC_RITUELS_MATCH.durations.selection
      }));
      if(flashes.length)s.mobileFx=mobile.animate([...flashes,{boxShadow:'inset 0 -2px transparent'}],{duration:s.track.duration});
    }
    if(!canvas.offsetWidth){
      if(mobile?.offsetWidth)root.CQC_BRUITAGES?.choice?.(f,side,s.kind==='costume'?'costume':'quick');
      return;
    }
    s.pending=true;
    // Keep the last decoded portrait through a cold load. drawPortrait
    // clears the main canvas even if the new atlas is still in flight.
    if(visible.length&&old.zoom!=='true'){
      const layer=s.previous=surface(s,'cqc-depart');
      layer.dataset.hold='true';
      const context=layer.getContext('2d');
      for(const image of visible)context.drawImage(image,0,0,layer.width,layer.height);
      if(!quick)s.exit={fighter:old.fighter,track:performanceFor(old.fighter,'retrait',s.kind==='costume')};
    }
  }

  function play(s,f,type,track,clock){
    const api=root.CQC_COMBAT_SPRITES,R=root.CQC_RITUELS_MATCH;
    const canvas=s.canvas,face=options.face(canvas),out=type==='retrait';
    const layer=out?s.previous:surface(s,'cqc-entree');
    Object.assign(layer.dataset,{uid:f.uid,duration:track.duration,style:track.style});
    const c=layer.getContext('2d'),machine=root.CQC_PASS18_MACHINES?.hasComposite(f);
    const entry=api.getPlayableEntry?.(f.uid,f)||api.getEntry(f.uid,f);
    const direction=entry?.facing!==face&&entry?.oppositeActions?{...entry,actions:entry.oppositeActions}:entry;
    // Keep an illustrated gallery rest (the hospital bed) distinct from
    // the standing stance strictly reserved for combat.
    const gestures=entry&&!entry.combatRest;
    const ink=root.CQC_MOTIFS?.ink[root.CQC_GESTES?.[f.uid]?.[1]]||'#efcf82';
    const idle={time:0,actionTime:0,frame:0,action:'idle'};
    const duration=R.durations[type];
    // A replacement discards this layer and any cue not yet crossed.
    // The incoming beat belongs to the figure actually shown after decode.
    const arrival=out||track.style==='quick'?0:s.kind==='costume'?2:
      Math.max(4,Math.min(8,Math.round((track.beats[0]?.end||8)*.7)));
    let heard=out&&s.kind==='costume';
    let start,width,height,colors,box,geometry,restAxis;
    let support;
    function frameScale(frame){
      return geometry.scale*entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||frame.rect[3]);
    }
    function fit(){
      width=layer.width=canvas.width;height=layer.height=canvas.height;
      box={x:0,y:0,width,height,padding:Math.min(width,height)*.055,selection:true};
      if(machine)box=machineBox(f,box);
      else{
        geometry=api.previewGeometry(f,box,face);
        restAxis=geometry?.bodyX;
        if(geometry)support={worldX:geometry.x,velocityX:0,nativeWorldScale:geometry.scale,source:'selection'};
        // Two independent rests can share one mirrored set of gestures. Fit
        // each transition to the visible torso on that side, keeping the
        // artist's original idle framing and combat pivot intact.
        if(geometry&&entry?.oppositeActions&&entry.archiveActionFrame&&!entry.archiveOppositeActionFrame){
          const rest=direction.actions.idle.frames[0];
          const axis=api.selectionGestureAxis(rest,true);
          if(axis!=null)restAxis+=(axis-geometry.datum.sourceX)*frameScale(rest);
        }
      }
      colors=c.createRadialGradient(width*.5,height*.35,0,width*.5,height*.35,Math.max(width,height)*.8);
      colors.addColorStop(0,options.tone(f.color,.15));colors.addColorStop(1,'#07110d');
    }
    function place(pose){
      if(!geometry||!direction||!pose)return null;
      const {action,frame}=api.selectFrame(direction,pose);
      if(!frame||!api.status(f.uid,{action,face,costume:f.costume}).ready)return null;
      const reflect=entry.facing!==face&&(!entry.oppositeActions||frame.reflected===true);
      const [,,w,h]=frame.rect,[x,py]=frame.pivot,px=reflect?1-x:x;
      const scale=frameScale(frame);
      const min=px*w*scale,max=width-(1-px)*w*scale;
      const archive=frame.file===entry.archiveActionFrame?.file||frame.file===entry.archiveOppositeActionFrame?.file;
      // A wide aircraft can occupy only a narrow band of its square tile.
      // Its idle geometry already fits the visible hull. Padding outside
      // the portrait must not cancel the idle beat of a transition.
      if(action==='idle'&&entry.archiveActionFrame&&frame===direction.actions.idle.frames[0])return geometry;
      const y=archive?geometry.floor:geometry.y;
      // The walking rig knows the travel limits of its swinging props.
      // Leave its placement to drawFitted, using the same resting axis.
      if(archive&&Number.isFinite(pose.stridePhase))return geometry;
      if(min>max||y-py*h*scale<0||y+(1-py)*h*scale>height)return null;
      if(!archive)return geometry.x>=min&&geometry.x<=max?geometry:null;

      // The action sheet has its own support points. Anchor its torso to
      // the idle body axis and retain the whole tile at the original scale.
      const axis=api.selectionGestureAxis(frame)??x*w;
      const target=restAxis-(axis-x*w)*(reflect?-1:1)*scale;
      const anchor=Math.max(min,Math.min(max,target));
      // On a registered guard or low stance the feet stay planted. Allow
      // room for the shoulders and head without resizing the drawing.
      const margin=Math.max(w,h)*scale*.04;
      const settle=(action==='guard'||action==='crouch')&&Math.min(anchor-min,max-anchor,y-py*h*scale)>margin;
      return {x:anchor,y,settle:settle&&action,frame};
    }
    function draw(){
      if(!s.nodes.has(layer)||sides.get(s.side)!==s)return;
      if(!enabled()||!canvas.offsetWidth||canvas.dataset.zoom==='true'){stop(s);return}
      if(canvas.width!==width||canvas.height!==height)fit();
      const p=Math.min(1,(clock.now-start)/track.duration);
      const time=p*duration/.93,tick=Math.min(duration-1,time),age=Math.floor(tick);
      if(!heard&&age>=arrival){
        heard=true;
        if(p<.93&&!screen.classList.contains('hidden'))root.CQC_BRUITAGES?.choice?.(f,s.side,out?'retrait':track.style==='quick'?'quick':s.kind);
      }
      const {x,y,alpha,scan}=clock.costume?{x:0,y:0,alpha:1}:path(track,p,out),dx=face*x*width,dy=y*height;
      const floor=geometry?.floor??(box.y+box.height);
      const size=geometry?.standingHeight??box.height;
      c.clearRect(0,0,width,height);
      c.save();
      if(clock.costume){
        const edge=clock.edge;
        c.beginPath();c.rect(0,out?0:edge,width,out?edge:height-edge);c.clip();
      }
      if(!machine){
        c.globalAlpha=clock.costume?1:out?1-smooth((p-.29)/.44):track.style==='quick'?1:smooth(p/.32);
        c.fillStyle=colors;c.fillRect(0,0,width,height);
      }
      c.globalAlpha=alpha;
      if(scan>0&&scan<1){
        const edge=height*(1-scan);
        c.fillStyle=ink;c.fillRect(0,edge,width,Math.max(1,height/320));
        c.beginPath();c.rect(0,edge,width,height-edge);c.clip();
      }
      c.translate(dx,dy);
      const active=out?p>.035:p<.93;
      if(machine){
        // The mechanism has a continuous clock. Its last exposure is a
        // hold, so the joint interpolation never runs past the cue.
        const end=track.beats.find(b=>b.end>age)?.end??duration;
        const pose=active&&R.machinePose(f,face,type,Math.min(tick,end-1));
        if(!pose||!R.drawMachineFitted(c,f,box,face,pose))
          root.CQC_PASS18_MACHINES.drawFitted(c,f,box,face,idle);
      }else{
        const pose=active&&gestures&&R.pose(f,face,type,age);
        const origin=place(pose);
        c.save();
        if(origin)c.translate(origin.x-geometry.x,origin.y-geometry.y);
        // Utility cues sometimes choose the same guard tile. Keep that
        // actual action and animate its hold without inventing an attack.
        const held=origin?.settle&&root.CQC_CADENCE?.lookup?.(origin.frame)?{
          ...pose,[origin.settle]:true,animationActive:false,motion:true,
          nativeSpriteMotion:support,frame:Math.floor((clock.now-start)*.06)
        }:pose;
        api.drawFitted(c,f,box,face,{...(origin?held:idle),strideAxis:restAxis,entityKey:type+'-'+s.side});
        c.restore();
      }
      if(active){
        c.globalAlpha*=smooth(p/.08)*smooth((1-p)/.13);
        R.accent(c,f,face,type,time,geometry?.bodyX??width/2,floor,size,false);
      }
      c.restore();c.globalAlpha=1;
      if(clock.costume&&!out&&clock.edge>0&&clock.edge<height){
        c.fillStyle=ink;c.fillRect(0,clock.edge,width,Math.max(1,height/320));
      }
      // Even if a slow frame skipped the last beat, end at the exact
      // idle pose and anchor before releasing the overlay.
      if(p>=1){remove(s,layer);s.incoming=null;return}
    }
    start=out?clock.start:clock.enter;
    if(out)return draw;
    s.incoming=layer;
    // Decode the handful of relevant pages concurrently with the departure.
    // Idle or slow network never blocks the menu or resurrects an old cue.
    if(gestures&&R.eligible(f,face)){
      const needed=new Set();
      for(const cue of ['selection','retrait'])for(const beat of R.beats(f,cue)){
        const image=R.pose(f,face,cue,beat.start);
        if(image)needed.add(api.actionName(image,direction));
      }
      for(const action of needed){
        const ask={action,face,costume:f.costume};
        if(!api.status(f.uid,ask).ready)api.whenReady(f.uid,ask).catch(()=>{});
      }
    }
    return draw;
  }
  function after(canvas,f,status){
    const s=sides.get(player(canvas));
    if(!s?.pending||s.key!==identity(f)||status==='loading')return;
    if(!enabled()||status!=='ready'||!canvas.offsetWidth){stop(s);return}
    s.pending=false;
    const exit=s.exit;
    s.exit=null;
    if(s.previous)delete s.previous.dataset.hold;
    // Each player owns one clock. If a slow frame skips the handoff the
    // incoming fighter is already in motion when the old layer is removed.
    const start=performance.now(),duration=exit?.track.duration||0,end=start+duration;
    const clock={start,enter:start+duration*.3,costume:!!exit&&s.kind==='costume'};
    const depart=exit&&play(s,exit.fighter,'retrait',exit.track,clock);
    const arrive=play(s,f,'selection',s.track,clock);
    let announced=false;
    function frame(){
      if(!s.incoming||sides.get(s.side)!==s)return;
      clock.now=performance.now();
      if(clock.costume){
        // Keep a single pixel boundary for the two outfits.
        const progress=smooth((clock.now-clock.enter)/(end-clock.enter));
        clock.edge=Math.round(s.canvas.height*(1-progress));
      }
      if(depart&&clock.now<end)depart();
      else if(s.previous){remove(s,s.previous);s.previous=null}
      if(s.incoming&&clock.now>=clock.enter){
        if(!announced&&clock.now<clock.enter+s.track.duration){
          cue(s,s.canvas.parentElement,s.kind);announced=true;
        }
        arrive();
      }
      if(s.incoming)requestAnimationFrame(frame);
    }
    frame();
  }
  function dossierControls(){
    const rail=screen.querySelector('.dossier-rail-pass16');
    const heading=screen.querySelector('.dossier-heading-pass16');
    if(!rail||!heading||heading.querySelector('.dossier-pages'))return;
    const pages=document.createElement('div');
    pages.className='dossier-pages';
    const button=(direction,icon,label)=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=icon;b.title=label;b.setAttribute('aria-label',label);
      b.addEventListener('click',()=>{
        const stride=rail.children[0]?.getBoundingClientRect().width+parseFloat(getComputedStyle(rail).columnGap);
        if(!stride)return;
        const columns=Math.max(1,Math.round(rail.clientWidth/stride));
        rail.scrollBy({left:direction*columns*stride,behavior:enabled()?'smooth':'instant'});
      });
      pages.append(b);
      return b;
    };
    const previous=button(-1,'‹','Dossiers précédents'),next=button(1,'›','Dossiers suivants');
    heading.querySelector('input').before(pages);
    const sync=()=>{
      pages.hidden=rail.scrollWidth<=rail.clientWidth+1;
      previous.disabled=rail.scrollLeft<=1;
      next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1;
    };
    rail.addEventListener('scroll',sync,{passive:true});
    new ResizeObserver(sync).observe(rail);
    sync();
  }
  function mount(hooks){
    options=hooks;screen=document.getElementById('selectScreen');
    // The operation buttons are built immediately after mount.
    queueMicrotask(dossierControls);
    // Reparent the existing portrait, so zoom, the chosen outfit and
    // decoder callbacks keep the same target across a rotation.
    const compact=matchMedia('(max-width:900px)');
    for(const side of [1,2]){
      const panel=document.getElementById('p'+side+'Portrait').parentElement;
      const home=panel.parentElement;
      const layout=()=>{
        const slot=document.getElementById('mobile-costume-p'+side+'-pass17')?.closest('.cqc-wardrobe-slot-pass19');
        const host=compact.matches?slot:home;
        if(!host||panel.parentElement===host)return;
        stop(sides.get(side));
        if(compact.matches)panel.querySelector('.portraitZoom[aria-pressed=true]')?.click();
        host.prepend(panel);
      };
      compact.addEventListener('change',layout);
      queueMicrotask(layout);
    }
    const suspend=()=>{if(!enabled())for(const s of sides.values())stop(s)};
    new MutationObserver(suspend).observe(screen,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',suspend);
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',suspend);
    root.addEventListener('pagehide',()=>{for(const s of sides.values())stop(s)});
  }
  root.CQC_RITUELS_SELECTION=Object.freeze({mount,before,after,machinePortrait});
})(globalThis);
