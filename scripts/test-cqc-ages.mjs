import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {createContext, Script} from 'node:vm';
import {gunzipSync} from 'node:zlib';

const dir='public/cqc/src/';
const scripts=new Map();
const archivePath=dir+'cqc-zombie-archive.js';
const profiles=gunzipSync(readFileSync('docs/cqc-reprise/2026-12-27/optique/Maree-commandes.jsonl.gz')).toString().trim().split('\n').map(l=>JSON.parse(l));
const uids=[...new Set(profiles.map(r=>r.uid))];
const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
const poses='walk passing stride passingBack jump guard crouch windup attack follow hit ko'.split(' ');
const plain=o=>JSON.parse(JSON.stringify(o));
const fixture=(uid,i=0)=>{
  const adult=i%2===1;
  const file='assets/ages/horizon-'+i+'.webp';
  const sha256=i.toString(16).padStart(64,'0');
  return {uid,id:adult?'oc-adult':'oc-young',label:(adult?'Âge adulte':'Jeune adulte')+' · '+i,
    origin:'invented',family:'alternate',heightCm:169+i%18,file,sha256,
    x:0,y:0,w:60,h:100,pivot:[.5,.99],previewDatumX:31,
    previewStatureBounds:{left:2,top:1,right:57,bottom:99},
    sheet:{file:'assets/ages/poses-'+i+'.webp',sha256:(1000+i).toString(16).padStart(64,'0'),
      width:832,height:100,standingHeight:98,
      cells:Object.fromEntries(poses.map((n,j)=>[n,{x:64*(j+1),y:0,w:61,h:100,pivot:[.52,.98]}]))}};
};
function game(rows,extra={}){
  const calls=[];
  class Image{
    set src(url){
      if(!url)return;
      calls.push(new URL(url).pathname.slice(1));
      this.naturalWidth=832;this.naturalHeight=100;
      queueMicrotask(()=>this.onload?.());
    }
  }
  const h=createContext({Image,URL,AbortController,CQC_AGES:{rows},
    CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{}},
    CQC_PASS19_COSTUME_REQUEST_DATA:{entries:Object.fromEntries(uids.map(uid=>[uid,{uid,requests:[]}]))},
    CQC_NATIVE_WARDROBE:{availableFor:()=>[],known:()=>false,cancel:()=>{}},
    ...extra});
  h.window=h;
  for(const name of ['sprite-renderer','pass17-costumes','pass19-costumes','pass17-core-costumes','zombie-archive','pass19-native-wardrobe-launch','pass19-native-wardrobe-ui','p74-team-controls']){
    const file=name==='zombie-archive'?archivePath:dir+'cqc-'+name+'.js';
    if(!scripts.has(file))scripts.set(file,new Script(readFileSync(file,'utf8'),{filename:file}));
    scripts.get(file).runInContext(h);
  }
  return {calls,h,archive:h.CQC_ZOMBIE_ARCHIVE,render:h.CQC_COMBAT_SPRITES,
     choices:h.CQC_COSTUMES_PASS17,wardrobe:h.CQC_PASS19_COSTUMES,
     direct:h.CQC_NATIVE_WARDROBE_UI.createSource(),launch:h.CQC_NATIVE_WARDROBE_LAUNCH};
}

test('Each fighter can own thirteen drawings and ten different three-phase commands without a zombie row',()=>{
  const rows=uids.map(fixture),{archive,choices,render,wardrobe,direct,calls}=game(rows);
  assert.equal(uids.length,382);
  assert.equal(archive.uids.length,0);
  for(const {uid,id,file,sha256,heightCm,sheet,label} of rows){
    const option=archive.optionFor(uid,id),actor={uid,costume:id};
    assert.ok(option,uid);assert.equal(option.heightCm,heightCm);
    assert.ok(Object.isFrozen(option));
    const sprite=option.sprite;
    assert.equal(sprite.uid,uid);assert.equal(sprite.heightCm,heightCm);
    assert.ok(sprite.mirror);assert.equal(sprite.facing,1);
    assert.equal(sprite.baseFrameHeight,98);
    assert.equal(sprite.sourceFrameHeights[file],98);
    assert.equal(sprite.sourceFrameHeights[sheet.file],98);
    assert.equal(sprite.actions.idle.frames[0].sha256,sha256);
    assert.equal(sprite.actions.idle.frames[0].previewDatumX,31);
    assert.equal(option.provenance.sourceUID,uid);
    assert.equal(option.provenance.sourceSpriteUID,uid);
    assert.equal(option.provenance.originalDesign,true);
    assert.equal(option.provenance.canonicalAppearanceAttested,false);
    assert.equal(wardrobe.appearanceReason(uid,option),null);
    assert.ok(wardrobe.selectable(uid,id));
    assert.equal(render.getEntry(uid,actor),sprite);
    assert.equal(render.getPlayableEntry(uid,actor),sprite);
    assert.deepEqual(plain(choices.optionsFor(uid).filter(o=>o.id===id)),[{id,label}]);
    assert.equal(direct.availableFor(uid).filter(o=>o.id===id).length,1);
    const signatures=new Set();
    for(const slot of slots){
      const drawings=['startup','active','recovery'].map(attackPhase=>{
        const selected=render.selectFrame(sprite,{moveKind:'melee',moveSlot:slot,attackPhase,animationActive:true});
        const expected=attackPhase==='active'?sprite.actionMap[slot]:sprite.versusBeats[slot][attackPhase];
        assert.equal(selected.action,expected,uid+':'+slot);
        assert.equal(selected.frame,archive.frameForAction(uid,id,expected,-1));
        assert.equal(selected.frame,archive.frameForAction(uid,id,expected,1));
        assert.equal(selected.frame.file,expected==='idle'?file:sheet.file);
        return selected.frame.rect.join(',');
      });
      assert.equal(new Set(drawings).size,3,uid+':'+slot);
      signatures.add(drawings.join('/'));
    }
    assert.equal(signatures.size,10,uid);
    assert.equal(archive.optionFor(uid,id==='oc-adult'?'oc-young':'oc-adult'),null);
  }
  assert.deepEqual(calls,[]);
});

test('Separate sheets load before commit. P1, P2, Core and replay reservations stay independent',async()=>{
  for(const i of [0,1]){
    const row=fixture('core__fortune',i),{uid,id,file,sheet}=row;
    const {direct,choices,launch,calls,h}=game([row]);
    const f={uid,id:'fortune',combat:{moves:{}}};
    assert.equal((await direct.select(0,uid,id)).committed,true);
    assert.deepEqual(calls,[...new Set([file,sheet.file])]);
    assert.equal(launch.fighterFor(f,0).costume,id);
    assert.equal(launch.fighterFor(f,1).costume,undefined);
    assert.equal(launch.fighterFor(f,0,'original').costume,undefined);
    assert.equal(launch.fighterFor(f,1,id).costume,id);
    assert.equal(choices.chosen(1,uid),'original');
    assert.equal(launch.fighterFor({uid:'archive__other'},0,id).costume,undefined);
    assert.equal(f.costume,undefined);
    const others=uids.filter(u=>u!==uid).slice(0,3).map(uid=>({uid,combat:{moves:{}}}));
    const teams=h.CQC_P74_TEAM_UI,ids=[[others[0].uid,uid],[others[1].uid,others[2].uid]];
    const reserve=meta=>teams.resolve([f,...others],others.slice(0,2),ids,{reserveCostumes:teams.replayReserveCostumes(meta)})[0][1].costume;
    assert.equal(reserve({}),undefined);
    assert.equal(reserve({reserveCostumes:[id,'original']}),id);
    const state={fighters:[{id:'fortune'}],options:{costumes:[id]}};
    h.CQC_PASS17_CORE_COSTUMES.applyActors(state);
    assert.equal(state.fighters[0].costume,id);
  }
});

test('Withhold incomplete profiles, unknown actors, traversal, collisions and mismatched digest metadata',()=>{
  const f=fixture('core__fortune'),a=fixture('core__fortune',1);
  const patches=[null,{}, {sheet:undefined},{heightCm:0},{uid:'core__absent'},{id:'zombie-archive'},
    {origin:'official'},{family:'cyborg'},{file:'assets/ages/../file.png'},{file:'https://example.test/a.webp'},
    {previewDatumX:99},{previewStatureBounds:{left:0,top:4,right:30,bottom:4}},{pivot:[1,2]},
    {sheet:{...f.sheet,file:f.file}},{sheet:{...f.sheet,sha256:f.sha256}},
    {sheet:{...f.sheet,standingHeight:0}},{sheet:{...f.sheet,width:100}},
    {sheet:{...f.sheet,cells:{...f.sheet.cells,jump:{...f.sheet.cells.jump,x:812}}}},
    {sheet:{...f.sheet,cells:{...f.sheet.cells,guard:f.sheet.cells.ko}}},
    {sheet:{...f.sheet,cells:{...f.sheet.cells,ko:undefined}}}];
  const rows=patches.map((p,i)=>i<2?p:{...f,...p});
  const {archive,choices}=game(rows);
  assert.equal(archive.optionsFor(f.uid).length,0);
  assert.equal(archive.optionsFor('core__absent').length,0);
  assert.equal(choices.normalize(f.uid,f.id),'original');
  assert.equal(game([a],{CQC_NATIVE_WARDROBE_INDEX:{entries:[a]}}).archive.optionFor(a.uid,a.id),null);
});
const root='docs/cqc-reprise/2026-12-30/ages/';
const register=JSON.parse(readFileSync(root+'registre.json'));
const pages=JSON.parse(readFileSync(root+'planches.json'));
const ctx=createContext({});
new Script(readFileSync(dir+'cqc-ages-pages.js','utf8')).runInContext(ctx);
const {rows,notes}=plain(ctx.CQC_AGES);

test('Every eligible incarnation owns one original costume without merging separate actors or inventing a second Eli',()=>{
  const roster=new Map(register.map(v=>[v.uid,v]));
  const looks=new Map(rows.map(v=>[v.uid,v]));
  assert.deepEqual([...roster.keys()].sort(),[...uids].sort());
  assert.equal(roster.size,register.length);
  assert.equal(looks.size,rows.length);
  assert.equal(looks.size,228);
  assert.equal(rows.filter(r=>r.id==='oc-adult').length,12);
  for(const [a,b] of [['archive__eli','core__liquid'],['archive__tretij','core__mantis'],['core__ocelot','core__ocelot_mgs1']]){
    assert.ok(roster.get(a).related.includes(b));
    assert.ok(roster.get(b).related.includes(a));
  }
  for(const r of register){
    const row=looks.get(r.uid);
    for(const partner of r.related)assert.ok(partner!==r.uid&&roster.get(partner)?.related.includes(r.uid),r.uid);
    if(!['young','adult'].includes(r.category)){
      assert.equal(row,undefined,r.uid);
      assert.ok(r.reason);
      continue;
    }
    assert.ok(row,r.uid);
    assert.equal(r.related.length,0);
    assert.equal(r.tenue,'oc-'+r.category);
    assert.equal(row.id,r.tenue);
    assert.equal(row.file,r.planche);
    assert.equal(row.sheet?.file,r.gestes);
    assert.equal(row.heightCm,r.heightCm);
    assert.equal(row.family,'alternate');assert.equal(row.origin,'invented');
    assert.equal(row.label,(r.category==='adult'?'Âge adulte':'Jeune adulte')+' · '+r.nom);
    assert.equal(notes[r.uid],r.intention);
  }
});

test('All referenced age sheets have the exact expected dimensions and checksums, and each drawing belongs to a single incarnation',()=>{
  const used=new Map();
  for(const row of rows){
    for(const page of [row,row.sheet].filter(Boolean)){
      const users=used.get(page.file) || [];
      users.push(row);
      used.set(page.file,users);
    }
  }
  assert.equal(pages.length,used.size);
  assert.equal(new Set(pages.map(p=>p.sha256)).size,used.size);
  for(const page of pages){
    const owners=used.get(page.file);
    assert.ok(owners?.length,page.file);
    const bytes=readFileSync('public/cqc/'+page.file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),page.sha256);
    assert.equal(bytes.length,page.bytes);
    assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L');
    const size=bytes.readUInt32LE(21);
    assert.equal((size&16383)+1,page.width);
    assert.equal(((size>>>14)&16383)+1,page.height);
    if(owners[0].file===page.file){
      assert.equal(owners.length,4);
      let end=0;
      for(const row of owners){
        assert.equal(row.sha256,page.sha256);
        assert.ok(row.x>=end&&row.y>=0&&row.h>0&&row.w>0&&row.x+row.w<=page.width&&row.y+row.h<=page.height,row.uid);
        end=row.x+row.w;
      }
    }else{
      assert.equal(owners.length,1);
      const {sheet}=owners[0];
      assert.deepEqual([sheet.sha256,sheet.width,sheet.height],[page.sha256,page.width,page.height]);
      assert.deepEqual(Object.keys(sheet.cells).sort(),[...poses].sort());
    }
  }
});

test('The wardrobe offers completed looks only. Its walk has four real steps and each completed outfit keeps 13 distinct frames',()=>{
  const {archive,choices,render}=game(rows);
  for(const row of rows){
    const {uid,id,sheet}=row;
    const admitted=archive.optionFor(uid,id);
    if(!sheet){
      assert.equal(admitted,null,uid);
      assert.equal(choices.normalize(uid,id),'original',uid);
      continue;
    }
    assert.ok(admitted,uid);
    assert.equal(choices.normalize(uid,id),id);
    const sprite=admitted.sprite;
    const {walk}=sprite.actions;
    assert.equal(walk.frames.length,4);
    assert.deepEqual(plain(walk.frames.map(x=>x.rect)),poses.slice(0,4).map(n=>{
      const {x,y,w,h}=sheet.cells[n];return [x,y,w,h];
    }));
    const keys=new Set(Object.values(sprite.actions).flatMap(a=>a.frames.map(f=>f.file+'@'+f.rect.join())));
    assert.equal(keys.size,13,uid);
    for(const slot of slots){
      const selected=render.selectFrame(sprite,{moveKind:'melee',moveSlot:slot,attackPhase:'active',animationActive:true});
      assert.equal(selected.action,sprite.actionMap[slot]);
    }
  }
});

test('An age fitting is confined to the requested J1 incarnation and never saved when J2 changes outfit',()=>{
  const uid='core__fortune',id='oc-adult';
  const {choices,launch}=game([fixture(uid,1)]);
  assert.equal(choices.tryAge('unknown'),false);
  assert.equal(choices.select(0,uid,'original'),true);
  assert.equal(choices.tryAge(uid),true);
  assert.equal(choices.chosen(0,uid),id);
  assert.equal(choices.chosen(1,uid),'original');
  assert.equal(launch.fighterFor({uid},0).costume,id);
  assert.equal(launch.fighterFor({uid},0,'original').costume,undefined);
  assert.equal(choices.select(1,uid,id),true);
  assert.equal(choices.snapshot().slots[0][uid],'original');
  assert.equal(choices.snapshot().slots[1][uid],id);
  assert.equal(choices.select(0,uid,'original'),true);
  assert.equal(choices.chosen(0,uid),'original');
  assert.equal(choices.chosen(1,uid),id);
});

test('Disjoint diagonal cuts preserve a long weapon. Malformed or intersecting polygons cannot expose neighbouring drawings',()=>{
  const uid='core__fortune';
  function admitted(left,right){
    const row=fixture(uid,1);
    row.sheet.cells.attack={...row.sheet.cells.attack,w:86,clipPolygon:left};
    row.sheet.cells.follow={...row.sheet.cells.follow,clipPolygon:right};
    return game([row]).archive.optionFor(uid,row.id);
  }
  const left=[[0,0],[1,0],[.73,1],[0,1]];
  const right=[[.38,0],[1,0],[1,1],[0,1]];
  const option=admitted(left,right);
  assert.ok(option);
  assert.deepEqual(plain(option.sprite.actions.attack.frames[0].clipPolygon),left);
  assert.equal(admitted(left,undefined),null);
  for(const path of [null,[],[[0,0],[1,0],[1,.8],[.8,.5],[0,1]],
    [[0,0],[1,1],[1,0],[0,1]],[[0,-.1],[1,0],[1,1]],[[NaN,0],[1,0],[1,1]]]){
    assert.equal(admitted(path,right),null);
  }
});

test('Every gallery entry compares to the correct in-game source and exact episode',()=>{
  new Script(readFileSync(dir+'cqc-ages-references.js','utf8')).runInContext(ctx);
  const reference=new Map(plain(ctx.CQC_AGE_REFERENCES).map(d=>[d.uid,d]));
  const files=new Map();
  assert.equal(reference.size,rows.length);
  for(const row of register.filter(r=>r.tenue)){
    const ref=reference.get(row.uid);
    assert.equal(ref.name,row.nomPersonnage);
    assert.equal(ref.ep,row.jeu);
    const original=ref.original;
    assert.equal(original.file,row.modele.file);
    assert.equal(original.sha256,row.modele.sha256);
    assert.deepEqual(original.rect,row.modele.rect);
    if(!files.has(original.file))files.set(original.file,createHash('sha256').update(readFileSync('public/cqc/'+original.file)).digest('hex'));
    assert.equal(files.get(original.file),original.sha256,row.uid);
    if(row.tenue==='oc-adult')assert.ok(original.relativeHeight>0&&original.relativeHeight<=1);
  }
});

test('Adult projections keep the original simulation. Khamsin retains his rig size in both engines',()=>{
  const uid='core__khamsin',sunny='roster50__sunny_mgs4';
  const looks=[fixture(uid),fixture(sunny,1)];
  const {h,archive}=game(looks,{
    CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{[sunny]:{displayHeight:145}}},
    CQC_PASS18_MACHINE_DATA:{
      playable:{[uid]:['khamsin_1','khamsin_2']},
      states:{khamsin_1:{kind:'heavy_biped'},khamsin_2:{kind:'heavy_biped'}}
    }
  });
  new Script(readFileSync(dir+'cqc-pass19-world-scale.js','utf8')).runInContext(h);
  const world=h.CQC_PASS19_WORLD_SCALE;
  const rig={uid,costume:looks[0].id},adult={uid:sunny,costume:looks[1].id};
  assert.equal(archive.optionFor(uid,rig.costume).sprite.displayHeight,420);
  assert.equal(world.height(rig).pixels,world.height(uid).pixels);
  assert.equal(world.height(rig).pixels,420);
  assert.equal(world.simulationRatio(rig),world.simulationRatio(uid));
  assert.equal(world.height(adult).metres,looks[1].heightCm/100);
  assert.equal(world.simulationRatio(adult),world.simulationRatio(sunny));
});
