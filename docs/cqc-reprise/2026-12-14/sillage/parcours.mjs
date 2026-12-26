// Exercise the real portraits, renderer and gesture library. The clock skips
// between cues here. rapide.mjs checks the visible frames during interruptions.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(120000);
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const ids=await page.evaluate(()=>{
    const game=__CQC055Versus,sprites=CQC_COMBAT_SPRITES,machines=CQC_PASS18_MACHINES;
    window.paintPair=async i=>{
      const pair=game.fighters.slice(i,i+2).map((fighter,side)=>{
        const f=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,side,'original');
        const face=side?-1:1,canvas=document.getElementById('p'+(side+1)+'Portrait');
        return {f,face,canvas};
      });
      await Promise.all(pair.map(({f,face})=>machines.hasComposite(f)?machines.whenReadyComposite(f,{face}):
        sprites.whenReady(f.uid,{face,costume:'original',action:'idle'})));
      return pair.map(({f,canvas})=>{
        game.drawPortrait(canvas,f);
        if(canvas.dataset.artState!=='ready')throw Error('Repos indisponible '+f.uid);
        const info=kind=>{
          const el=canvas.parentElement.querySelector('.'+kind);
          return el?[el.dataset.uid,el.dataset.style,Number(el.dataset.duration)]:null;
        };
        return [info('cqc-depart'),info('cqc-entree')];
      });
    };
    return game.fighters.map(f=>f.uid);
  });
  assert.equal(new Set(ids).size,382);
  const draw=i=>page.evaluate(i=>window.paintPair(i),i);
  await draw(ids.length-2);
  await page.clock.install({time:new Date('2026-12-15T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-15T12:00:02Z'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  const arrival=new Map(),exit=new Map();
  for(let i=0;i<ids.length;i+=2){
    const layers=await draw(i);
    for(const [side,[old,next]] of layers.entries()){
      assert.equal(old?.[0],ids[(ids.length+i-2+side)%ids.length]);
      assert.equal(next?.[0],ids[i+side]);
      assert.ok(old[2]>=650&&old[2]<=850,JSON.stringify(old));
      assert.ok(next[2]>=1450&&next[2]<=1950,JSON.stringify(next));
      exit.set(old[0],old[1]);arrival.set(next[0],next[1]);
    }
    await page.clock.fastForward(960);
    await page.clock.fastForward(2100);
    assert.equal(await page.locator('.cqc-transition,.cqc-selection-cue').count(),0,ids[i]);
    if(i%80===0)console.log(i+2,'/',ids.length);
  }
  assert.equal(arrival.size,382);assert.equal(exit.size,382);
  for(const [style,uids] of Object.entries({
    catwalk:['completion44__gurlukovich_merc_44'],
    trial:['archive__raiden_vr'],
    checkpoint:['completion44__saintlogic_guard_44'],
    marsh:['core__snake_mg2'],
    bivouac:['archive__captain'],
    zanzi:['core__ninja_mg2'],track:['core__crying_wolf'],
    echo:['archive__elisa'],duet:['npc53__elsie_frances_acid'],
    glide:['archive__gustava_heffner'],lieutenant:['roster51__pliskin_mgs2'],
    guide:['archive__ishmael'],embrace:['archive__laughing_beauty'],
    mimic:['core__laughing_octopus'],ember:['archive__man_on_fire'],
    terminal:['roster50__otacon_mgs1'],takeoff:['archive__raging_beauty'],
    suspension:['archive__screaming_beauty'],secretary:['npc53__tatyana_mgs3'],
    vulcan:['core__raven'],
    plating:['completion44__armored_wanderer_44'],maw:['pass19__big_mouth_survive'],
    crawl:['pass19__crawler_survive'],frost:['pass19__frostbite_survive'],
    artillery:['pass19__mortar_survive'],pursuit:['pass19__tracker_survive'],
    wander:['pass19__wanderer_survive'],fuse:['completion44__wanderer_bomber_44'],
    recon:['completion44__diamond_dogs_scout_44'],
    scout:['archive__chico_pw'],tandem:['pass19__dwarf_gekko_humanoid_mgr'],
    defy:['archive__eli'],strings:['core__owl'],
    decoy:['oc__parallaxe'],breath:['npc53__paz_gz'],
    memory:['npc53__paz_phantom_tpp'],salute:['roster51__galvez_pw'],
    shell:['core__skull_armor'],launch:['roster50__sunny_mgr'],
    trance:['archive__tretij'],
    infiltrate:['core__snake_mg1'],sprint:['core__runner_mg2'],
    tripwire:['core__redblaster_mg2'],thicket:['core__jungle_evil'],
    draw:['archive__snake_acid_mobile'],mask:['core__clown'],
    double:['archive__lucy_acid2'],mind:['roster51__mantis_tts'],
    sentry:['core__shotmaker'],burst:['core__machinegun_kid'],
    thruster:['core__firetrooper'],boomerang:['core__dirtyduck'],
    pulse:['roster50__ames_mgs2'],escort:['roster50__johnson_mgs2'],
    cover:['core__wolf','roster51__wolf_tts','completion44__navy_seal_44','completion44__praying_mantis_pmc_44'],
    hindStep:['pass19__gekko_mgr'],
    silo:['pass19__gekko_missile_mgs4'],
    breach:['pass19__gekko_suicide_mgs4'],
    overcoat:['pass19__dwarf_gekko_trenchcoat_mgs4'],
    probe:['completion__mk3_mgs4'],
    knuckle:['pass19__mastiff_mgr'],
    talon:['pass19__raptor_mgr'],
    rail:['pass19__fenrir_mgr'],
    rotor:['pass19__hammerhead_mgr'],
    bank:['pass19__slider_mgr'],
    piston:['core__khamsin'],
    siege:['npc53__arthropod_pod_pw'],
    updraft:['npc53__avian_pod_pw'],
    verdict:['npc53__mammal_pod_pw'],
    coil:['npc53__reptile_pod_pw'],
    replica:['npc53__al_ai_mgs4'],
    static:['npc53__gw_ai_mgs4'],
    hub:['npc53__jd_ai_mgs4'],
    sonar:['npc53__tj_ai_mgs4'],
    gate:['npc53__tr_ai_mgs4'],
    sheath:['pass40__raiden_r00'],
    trail:['archive__chris_survive'],
    patrol:['archive__dan_survive'],
    aid:['archive__miranda_survive'],
    brace:['archive__nicholas_survive'],
    transmission:['archive__goodluck'],
    workshop:['npc53__enrique_survive'],
    porter:['npc53__joseph_gruen_survive'],
    triage:['npc53__chloe_dubois_survive'],
    scent:['archive__ddog'],
    vault:['archive__snake_tts'],
    bound:['core__blade_wolf'],
    weight:['completion44__werewolf_pmc_44'],
    pause:['archive__skull_face','completion44__raven_sword_pmc_44','archive__scott_dolph'],
    hover:['core__mantis','core__screaming_mantis'],
    flight:['core__raging_raven'],trot:['archive__dhorse'],
    skid:['completion__dwarf_gekko_mgs4'],
    dash:['core__raiden_mgs4','core__fox'],signal:['roster51__sorrow_delta','core__skull_mist']
  })){
    for(const uid of uids)for(const tracks of [arrival,exit])assert.equal(tracks.get(uid),style,uid);
  }
  assert.deepEqual(errors,[]);
  console.log('Entrées',arrival.size,'Retraits',exit.size,'Trajectoires',new Set(arrival.values()).size);
}finally{
  await browser?.close();
  server.close();
}
