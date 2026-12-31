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
      const {x,y,w,h}=row.revisions?.[n]||sheet.cells[n];return [x,y,w,h];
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

for(const file of ['generations','memoire'])new Script(readFileSync(dir+'cqc-ages-'+file+'.js','utf8')).runInContext(ctx);
const generations=JSON.parse(readFileSync(root+'generations.json'));
const expansion=plain(ctx.CQC_GENERATIONS);
const memory=plain(ctx.CQC_GENERATION_REFERENCES);
const lookKey=r=>r.uid+':'+r.id;

test('Child and elder decisions cover the roster. A playable incarnation at a given age excludes its aliases at that age only',()=>{
  const roster=new Map(generations.map(v=>[v.uid,v]));
  const names=new Map(register.map(v=>[v.uid,v]));
  const looks=new Map(expansion.rows.map(v=>[lookKey(v),v]));
  assert.deepEqual([...roster.keys()].sort(),[...uids].sort());
  assert.equal(roster.size,generations.length);
  assert.equal(looks.size,expansion.rows.length);
  assert.deepEqual([...looks.keys()].sort(),Object.keys(memory.notes).sort());
  assert.equal(new Set(expansion.rows.map(v=>v.label)).size,looks.size);
  assert.equal(new Set(Object.values(memory.notes)).size,looks.size);
  assert.equal(roster.get('core__liquid').child.existing.includes('archive__eli'),true);
  assert.equal(roster.get('core__mantis').child.existing.includes('archive__tretij'),true);
  assert.equal(roster.get('core__ocelot').elder.existing.includes('core__liquid_ocelot'),true);
  assert.equal(roster.get('core__ocelot').child.eligible,true);
  assert.equal(roster.get('core__snake_mgs2').elder.eligible,false);
  assert.equal(generations.filter(v=>v.child.eligible&&v.elder.eligible).length,241);
  for(const [stage,label,count,known] of [['child','Enfance',304,17],['elder','Âge avancé',258,63]]){
    assert.equal(generations.filter(v=>v[stage].eligible).length,count);
    assert.equal(generations.filter(v=>v[stage].existing.length).length,known);
    for(const entry of generations){
      const {uid}=entry,{existing,eligible,reason,design}=entry[stage];
      const key=uid+':oc-'+stage,look=looks.get(key);
      assert.ok(reason,uid);
      for(const other of existing){
        assert.equal(roster.get(other)?.family,entry.family,key);
        assert.ok(roster.get(other)?.[stage].existing.includes(other),other);
      }
      if(!eligible||existing.length)assert.equal(design,undefined,key);
      if(eligible)assert.ok(design,key);
      if(!design){assert.equal(look,undefined,key);continue;}
      assert.ok(look,key);
      assert.equal(look.label,label+' · '+design.nom);
      assert.equal(look.origin,'invented');
      assert.equal(look.family,'alternate');
      assert.equal(look.file,design.portrait);
      assert.equal(look.sheet?.file,design.gestes);
      assert.equal(look.pilot?.file,design.pilote);
      assert.equal(look.id,design.tenue);
      assert.equal(memory.notes[key],design.texte);
      assert.equal(look.heightCm,design.tailleCm);
      assert.equal(look.bodyCm,design.hauteurAfficheeCm);
      assert.ok(memory.heightCm[uid]>0);
      if(look.pilot){
        assert.equal(look.id,'oc-child');
        assert.ok(['core__khamsin','core__bigboss_sr'].includes(uid));
        assert.equal(look.bodyCm,memory.heightCm[uid]);
      }
    }
  }
  assert.equal(looks.size,562);
  for(const uid of ['roster50__huey_pw','npc53__zero_2014_mgs4']){
    const child=looks.get(uid+':oc-child');
    assert.ok(child.bodyCm<child.heightCm&&child.bodyCm<memory.heightCm[uid],uid);
    assert.ok(child.bodyCm>100);
  }
  const sources=new Set(rows.map(r=>r.uid));
  for(const r of memory.actors){
    assert.equal(sources.has(r.uid),false);
    assert.equal(r.name,names.get(r.uid).nomPersonnage);
    assert.equal(r.ep,names.get(r.uid).jeu);
    sources.add(r.uid);
    assert.equal(createHash('sha256').update(readFileSync('public/cqc/'+r.original.file)).digest('hex'),r.original.sha256);
  }
  for(const r of expansion.rows)assert.ok(sources.has(r.uid));
});

test('Autres vies links existing incarnations by identity, keeping their own episode and playable UID',()=>{
  const roster=new Map(generations.map(v=>[v.uid,v]));
  const known=memory.known;
  let links=0,related=0;
  for(const entry of generations){
    const {uid,child,elder}=entry;
    const age=child.existing.includes(uid)?'Enfance':elder.existing.includes(uid)?'Âge avancé':'';
    const list=known[uid]?.ids||[];
    assert.equal(known[uid]?.age||'',age,uid);
    if(list.length)related++;
    assert.equal(new Set(list).size,list.length,uid);
    for(const id of list){
      assert.notEqual(id,uid);
      assert.equal(roster.get(id)?.family,entry.family,uid);
      assert.ok(known[id].ids.includes(uid),uid);
      assert.ok(memory.heightCm[id]>0&&memory.heightCm[uid]>0,uid);
      links++;
    }
    for(const id of [...child.existing,...elder.existing])if(id!==uid)assert.ok(list.includes(id),uid);
  }
  assert.equal(related,164);
  assert.equal(links,500);
  assert.ok(known.core__liquid.ids.includes('archive__eli'));
  assert.ok(!known.core__ocelot.ids.includes('archive__eli'));
  assert.ok(known.core__meryl_mgs1.ids.includes('core__meryl_mgs4'));
});

test('Chairs stay on their rear axle as the upper body moves',()=>{
  for(const [key,axles,distance] of [
    ['roster50__huey_pw:oc-child',[62,318,574,830,62,318,574,830,62,318,574,830],55],
    ['roster50__huey_pw:oc-elder',[54,311,566,823,65,315,570,826,56,313,573,845],66],
    ['npc53__zero_2014_mgs4:oc-child',[72,330,586,842,72,330,586,842,72,330,586,842],56],
    ['archive__chris_survive:oc-elder',[79,333,593,855,80,325,576,841,62,320,587,870],49]
  ]){
    const cells=expansion.rows.find(v=>lookKey(v)===key).sheet.cells;
    for(const [i,p] of Object.values(cells).entries()){
      assert.equal(p.x+Math.round(p.w*p.pivot[0])-axles[i],distance,key);
      assert.equal(p.x+p.previewDatumX-axles[i],distance,key);
    }
  }
});

test('New looks are separate lossless drawings. Each atlas, pilot and motion cell belongs to the right costume',()=>{
  const manifest=JSON.parse(readFileSync(root+'planches-generations.json'));
  const allSheets=new Map(manifest.map(p=>[p.file,p]));
  assert.equal(allSheets.size,manifest.length);
  assert.equal(new Set(manifest.map(p=>p.sha256)).size,manifest.length);
  const used=new Set(),cells=new Set();
  for(const p of manifest){
    const file=readFileSync('public/cqc/'+p.file);
    assert.equal(createHash('sha256').update(file).digest('hex'),p.sha256,p.file);
    assert.equal(file.length,p.bytes);
    assert.equal(file.toString('ascii',8,16),'WEBPVP8L');
    const size=file.readUInt32LE(21);
    assert.deepEqual([(size&16383)+1,((size>>>14)&16383)+1],[p.width,p.height]);
    assert.match(p.pngSha256,/^[a-f0-9]{64}$/);
  }
  const {archive,choices,wardrobe}=game(rows,{CQC_GENERATIONS:expansion});
  for(const r of expansion.rows){
    const {uid,id,sheet}=r;
    for(const p of [r,r.pilot,r.pilot?.sheet,sheet].filter(Boolean)){
      const page=allSheets.get(p.file);
      assert.equal(page.sha256,p.sha256);
      used.add(p.file);
      if(p.cells){
        assert.deepEqual([page.width,page.height],[p.width,p.height]);
        assert.deepEqual(Object.keys(p.cells).sort(),[...poses].sort());
      }
      for(const {x,y,w,h} of Object.values(p.cells||[p])){
        const key=[p.file,x,y,w,h].join();
        assert.equal(cells.has(key),false,key);
        cells.add(key);
        assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=page.width&&y+h<=page.height,key);
      }
    }
    const option=archive.optionFor(uid,id);
    if(!sheet){
      assert.equal(option,null,uid);
      assert.equal(choices.normalize(uid,id),'original',uid);
      continue;
    }
    assert.ok(option,lookKey(r));
    assert.equal(wardrobe.selectable(uid,id),true,lookKey(r));
    assert.equal(option.provenance.sourceUID,uid);
    assert.equal(option.provenance.canonicalAppearanceAttested,false);
    assert.equal(option.sprite.actions.walk.frames.length,4);
    const frames=Object.values(option.sprite.actions).flatMap(a=>a.frames);
    assert.equal(new Set(frames.filter(f=>f.file===sheet.file||f.file===r.file||Object.values(r.revisions||{}).some(v=>v.file===f.file)).map(f=>[f.file,...f.rect].join())).size,13,uid);
  }
  assert.equal(used.size,manifest.length);
});

test('The age parameter selects the exact outfit. A fitting with an absent period leaves both players and their saves intact',()=>{
  const uid='core__meryl_mgs1';
  const {choices,launch}=game(rows,{CQC_GENERATIONS:expansion});
  assert.equal(choices.select(0,uid,'original'),true);
  assert.equal(choices.select(1,uid,'oc-child'),true);
  assert.equal(choices.tryAge(uid,'oc-elder'),true);
  assert.equal(launch.fighterFor({uid},0).costume,'oc-elder');
  assert.equal(launch.fighterFor({uid},1).costume,'oc-child');
  assert.equal(choices.chosen(0,'core__meryl_mgs4'),'original');
  assert.equal(choices.tryAge(uid,'oc-adult'),false);
  assert.equal(choices.tryAge(uid,'original'),false);
  assert.equal(choices.chosen(0,uid),'oc-elder');
  assert.equal(choices.snapshot().slots[0][uid],'original');
  assert.equal(choices.snapshot().slots[1][uid],'oc-child');
  assert.equal(choices.tryAge('roster50__sunny_mgs4'),true);
  assert.equal(choices.chosen(0,'roster50__sunny_mgs4'),'oc-adult');
});

new Script(readFileSync(dir+'cqc-ages-tirs.js','utf8')).runInContext(ctx);
const shots=plain(ctx.CQC_AGE_SHOTS);
const launches=JSON.parse(readFileSync(root+'tirs.json'));
const dossier=new Map([...rows,...expansion.rows].map(r=>[lookKey(r),r]));

// A separating axis alone cannot verify the stepped edge between
// a boot and the next arm. Check the visible spans on every scanline.
function photoSpans(shot,floor){
  const {x,y,w,h,clipPolygon}=shot;
  if(floor<y||floor>=y+h)return [];
  if(!clipPolygon)return [[x,x+w]];
  const crossings=[];
  for(const [i,[a,b]] of clipPolygon.entries()){
    const [u,v]=clipPolygon[(i+1)%clipPolygon.length],r=(floor-y)/h;
    if((b>r)!==(v>r))crossings.push(x+w*(a+(u-a)*(r-b)/(v-b)));
  }
  crossings.sort((l,r)=>l-r);
  assert.equal(crossings.length%2,0);
  return crossings.flatMap((p,i)=>i%2?[]:[[p,crossings[i+1]]]);
}

function verifyPage(page,digests){
  const file=readFileSync('public/cqc/'+page.file);
  assert.equal(file.length,page.bytes);
  assert.equal(createHash('sha256').update(file).digest('hex'),page.sha256);
  assert.ok(!digests.has(page.sha256));
  digests.add(page.sha256);
  assert.equal(file.toString('ascii',8,16),'WEBPVP8L');
  assert.match(page.pngSha256,/^[a-f0-9]{64}$/);
  const size=file.readUInt32LE(21);
  assert.deepEqual([(size&16383)+1,((size>>>14)&16383)+1],[page.width,page.height]);
}
function verifyCuts(page,samples){
  for(let y=.5;y<page.height;y++){
    const spans=samples.flatMap(s=>photoSpans(s,y)).sort((a,b)=>a[0]-b[0]);
    for(let j=1;j<spans.length;j++){
      assert.ok(spans[j-1][1]-spans[j][0]<.001,page.file+' @ '+y);
    }
  }
}

test('Each launch drawing owns its pixels, its measured socket and the exact list of commands',()=>{
  const marked=new Map(),evidence=new Set(),digests=new Set();
  for(const page of launches){
    verifyPage(page,digests);
    const samples=[];
    for(const {uid,tenue,repere,commandes} of page.acteurs){
      const key=uid+':'+tenue;
      const shot=shots[uid].find(s=>s.id===tenue&&s.file===page.file);
      const outfit=dossier.get(key);
      assert.ok(shot&&outfit?.sheet,key);
      assert.equal(shot.uid,uid);
      assert.equal(shot.source,outfit.sha256,key);
      assert.deepEqual([shot.sha256,shot.width,shot.height],[page.sha256,page.width,page.height]);
      assert.deepEqual(shot.tip,repere);
      assert.deepEqual(Object.entries(shot.slots),commandes.map(c=>[c.slot,c.tag]));
      for(const {slot,tag,nom} of commandes){
        const id=key+':'+slot;
        assert.ok(!marked.has(id)&&nom?.length,id);
        marked.set(id,tag);
      }
      samples.push(shot);
      evidence.add(shot);
    }
    verifyCuts(page,samples);
  }
  assert.equal(evidence.size,Object.values(shots).flat().length);
  assert.equal(marked.size,1421);
});

test('Versus selects a drawn release only for its own costume, actor, command, phase and tag',()=>{
  const {archive,render}=game(rows,{CQC_GENERATIONS:expansion,CQC_AGE_SHOTS:shots});
  for(const [uid,bundle] of Object.entries(shots)){
    for(const shot of bundle){
      const entry=archive.optionFor(uid,shot.id).sprite;
      assert.equal(entry.ageLaunch?.id,shot.id,uid);
      const own=bundle.filter(r=>r.id===shot.id);
      for(const [slot,tag] of Object.entries(shot.slots)){
        const move={id:uid+'::'+slot,kind:'projectile',slot,tag,startup:12,active:1,recovery:30,count:2,interval:7};
        const pose={attack:true,animationActive:true,attackPhase:'active',phaseProgress:0,attackTime:.2,
          moveSlot:slot,moveKind:move.kind,moveTag:tag,versusMove:move};
        const get=extra=>render.selectFrame(entry,{...pose,...extra});
        const cell=get({});
        assert.equal(cell.action,own.indexOf(shot)?'launch':'shoot');
        assert.equal(cell.frame.file,shot.file);
        assert.equal(entry.sourceFrameHeights[shot.file],shot.standingHeight);
        assert.deepEqual(plain(cell.frame.muzzle),[shot.x+shot.tip[0],shot.y+shot.tip[1],shot.tip[2]]);
        assert.deepEqual(plain(cell.frame.rect),[shot.x,shot.y,shot.w,shot.h]);
        for(const extra of [{reducedMotion:true},{attackPhase:'startup',phaseProgress:.92},
          {attackPhase:'recovery',attackTime:22/60}]){
          assert.equal(get(extra).frame,cell.frame);
        }
        for(const extra of [{moveKind:'melee'},{moveTag:'unknown'},{hit:true},{jump:true},{ko:true},
          {attackPhase:'startup',phaseProgress:.4},{attackPhase:'recovery',attackTime:39/60},
          {attackPhase:'recovery',attackTime:14/60,reducedMotion:true},
          {versusMove:{...move,id:'other::'+slot}},{versusMove:null},{animationActive:false}]){
          assert.notEqual(get(extra).frame.file,shot.file,uid+' '+JSON.stringify(extra));
        }
      }
    }
  }
});

test('Bad or duplicate launch metadata never replaces a valid movement cycle',()=>{
  const shot=Object.values(shots)[0][0],{uid,id}=shot;
  const row=dossier.get(lookKey(shot));
  for(const update of [{uid:'not-owner'},{source:'0'.repeat(64)},{sha256:row.sha256},
    {slots:{heavy:'ballistic'}},{slots:{special:'invented'}},{tip:[shot.w+1,0,0]},
    {file:'assets/ages/../distance-01.webp'},{standingHeight:0},{clipPolygon:[[0,0],[0,2],[0,1]]},null]){
    const data=update?[{...shot,...update}]:[shot,{...shot}];
    const {archive}=game([row],{CQC_AGE_SHOTS:{[uid]:data}});
    const actor=archive.optionFor(uid,id).sprite;
    assert.equal(actor.ageLaunch,undefined);
    assert.equal(actor.actions.shoot,undefined);
    assert.equal(actor.actions.walk.frames.length,4);
  }
});

const repairs=JSON.parse(readFileSync(root+'reprises.json'));
test('Replacement poses use their own scale and the original owner. Every page loads once and stays inside its cut',()=>{
  const {archive}=game(rows,{CQC_GENERATIONS:expansion,CQC_AGE_SHOTS:shots});
  const seen=new Set(),people=new Set(),pages=new Set();
  for(const page of repairs){
    const file=readFileSync('public/cqc/'+page.file);
    assert.ok(!pages.has(page.sha256));
    pages.add(page.sha256);
    assert.equal(file.length,page.bytes);
    assert.equal(createHash('sha256').update(file).digest('hex'),page.sha256);
    assert.equal(file.toString('ascii',8,16),'WEBPVP8L');
    assert.match(page.pngSha256,/^[a-f0-9]{64}$/);
    const size=file.readUInt32LE(21);
    assert.deepEqual([(size&16383)+1,((size>>>14)&16383)+1],[page.width,page.height]);
    const samples=[];
    for(const {uid,tenue,pose,repere} of page.acteurs){
      const key=uid+':'+tenue;
      const owner=dossier.get(key),cell=owner.revisions[pose];
      const who=key+':'+pose;
      assert.ok(!seen.has(who)&&poses.includes(pose),who);
      assert.ok(owner.sheet.file.endsWith('/gestes-'+repere.split(':')[0]+'.webp'));
      assert.deepEqual([cell.file,cell.sha256,cell.width,cell.height],[page.file,page.sha256,page.width,page.height]);
      const actor=archive.optionFor(uid,tenue)?.sprite;
      assert.ok(actor,who);
      const n=poses.indexOf(pose);
      const actual=n<4?actor.actions.walk.frames[n]:actor.actions[pose].frames[0];
      assert.equal(actual.file,cell.file,who);
      assert.deepEqual(plain(actual.rect),[cell.x,cell.y,cell.w,cell.h]);
      assert.equal(actor.sourceFrameHeights[cell.file],cell.standingHeight);
      const files=Object.values(actor.actions).flatMap(a=>a.frames.map(f=>f.file));
      assert.deepEqual(plain(actor.agePages.map(v=>v.file)),[...new Set(files)]);
      samples.push(cell);seen.add(who);people.add(key);
    }
    for(let y=.5;y<page.height;y++){
      const spans=samples.flatMap(s=>photoSpans(s,y)).sort((a,b)=>a[0]-b[0]);
      for(let j=1;j<spans.length;j++){
        assert.ok(spans[j-1][1]-spans[j][0]<.001,page.file+' @ '+y);
      }
    }
  }
  assert.equal(people.size,98);
  assert.equal(seen.size,124);
  assert.equal(seen.size,[...dossier.values()].reduce((a,r)=>a+Object.keys(r.revisions||{}).length,0));
});

test('Corrupt replacement frames cannot hide a valid costume or leak a neighbouring image into the fight',()=>{
  const sample=expansion.rows.find(v=>v.revisions);
  const [pose,cell]=Object.entries(sample.revisions)[0];
  const other=poses.find(v=>v!==pose);
  const bad=[
    {idle:cell},{[pose]:null},{[pose]:{...cell,file:'assets/ages/../reprise-12.webp'}},
    {[pose]:{...cell,x:cell.width}},{[pose]:{...cell,standingHeight:0}},
    {[pose]:{...cell,previewDatumX:-1}},{[pose]:{...cell,sha256:sample.sheet.sha256}},
    {[pose]:cell,[other]:cell},{[pose]:cell,[other]:{...cell,x:cell.x+1,standingHeight:cell.standingHeight-1}}
  ];
  for(const revisions of bad){
    const {archive}=game(rows,{CQC_GENERATIONS:{rows:[{...sample,revisions}]}});
    assert.equal(archive.optionFor(sample.uid,sample.id),null);
    assert.ok(archive.optionFor(rows[0].uid,rows[0].id));
  }
});

new Script(readFileSync(dir+'cqc-ages-core.js','utf8')).runInContext(ctx);
const arcade=plain(ctx.CQC_AGE_CORE);
const coreProof=JSON.parse(readFileSync(root+'gestes-arcade.json'));

test('Arcade releases have disjoint silhouettes, signed sources and no silent duplicates',()=>{
  const marked=new Set(),digests=new Set(launches.map(p=>p.sha256));
  for(const page of coreProof.planches){
    verifyPage(page,digests);
    const samples=[];
    for(const {uid,tenue,objet,repere,nom,touche} of page.acteurs){
      const shot=arcade[uid].extra.find(s=>s.id===tenue&&s.kind===objet);
      assert.ok(shot&&shot.label&&shot.label===nom&&shot.input&&shot.input===touche);
      assert.equal(shot.uid,uid);
      assert.equal(shot.file,page.file);
      assert.equal(shot.source,dossier.get(uid+':'+tenue).sha256);
      assert.deepEqual([shot.sha256,shot.width,shot.height],[page.sha256,page.width,page.height]);
      assert.deepEqual(shot.tip,repere);
      assert.ok(!marked.has(shot));
      marked.add(shot);
      samples.push(shot);
    }
    verifyCuts(page,samples);
  }
  assert.equal(marked.size,Object.values(arcade).flatMap(p=>p.extra).length);
  assert.equal(marked.size,72);
});

test('The actual Arcade pose and the chosen card drive the release without changing the combatant',()=>{
  const {h,archive,render}=game(rows,{CQC_GENERATIONS:expansion,CQC_AGE_SHOTS:shots,CQC_AGE_CORE:arcade});
  new Script(readFileSync(dir+'cqc-pass16-core-sprites.js','utf8')).runInContext(h);
  const links=new Set(),seen=new Set(),moves=new Set();
  const c={save(){},restore(){}};
  let pose;
  h.CQC_COMBAT_SPRITES={...render,draw(ctx,f,x,y,face,scale,p){pose=p;}};
  for(const {uid,tenue:id,name,card,kind,from,tag} of coreProof.commandes){
    const desc=uid+' '+id+' '+name+' '+(card||'');
    assert.ok(!seen.has(desc));
    seen.add(desc);
    moves.add(uid+':'+name+':'+card);
    const entry=archive.optionFor(uid,id).sprite;
    assert.equal(entry.coreLaunch?.id,id,desc);
    const cue=entry.coreLaunch.commands.find(r=>r.move===name&&r.card===card);
    assert.equal(cue.kind,kind,desc);
    const sheet=from ? shots[uid].find(s=>s.id===id&&s.slots[from]===tag)
      : arcade[uid].extra.find(s=>s.id===id&&s.kind===kind);
    if(!from)links.add(sheet);
    assert.ok(sheet&&entry.agePages.some(p=>p.file===sheet.file));
    assert.equal(new Set(entry.agePages.map(p=>p.file)).size,entry.agePages.length);
    assert.equal(entry.sourceFrameHeights[sheet.file],sheet.standingHeight);
    const actor={id:uid.slice(6),costume:id,slot:0,attack:{name,t:10,cardKey:card},health:100,vigilance:100};
    const move={startup:10,active:1,recovery:35,acidCard:card,projectile:{kind,count:3,interval:6}};
    const before=plain({actor,move});
    pose=null;
    assert.ok(h.CQC_PASS17_CORE_COSTUMES.drawActor(c,actor,0,{phase:'fight'},{getMove:()=>move}),desc);
    assert.deepEqual({actor,move},before,desc);
    assert.ok(pose?.coreRelease,desc);
    const select=extra=>render.selectFrame(entry,{...pose,...extra});
    const cell=select();
    assert.equal(cell.action,cue.action,desc);
    assert.equal(cell.frame.file,sheet.file,desc);
    assert.deepEqual(plain(cell.frame.muzzle),[sheet.x+sheet.tip[0],sheet.y+sheet.tip[1],sheet.tip[2]]);
    assert.deepEqual(plain(cell.frame.rect),[sheet.x,sheet.y,sheet.w,sheet.h]);
    const release=pose.coreRelease;
    assert.equal(select({attackPhase:'recovery',coreRelease:{...release,t:25}}).frame,cell.frame);
    for(const extra of [{hit:true},{jump:true},{ko:true},{attackPhase:'startup',phaseProgress:.05},
      {attackPhase:'recovery',coreRelease:{...release,t:31}},
      {attackPhase:'recovery',reducedMotion:true},
      ...[{uid:'core__wrong'},{id:'original'},{name:'reload'},{move:{...move,acidCard:'other'}},
        {move:{...move,projectile:{kind:'unknown'}}}].map(m=>({coreRelease:{...release,...m}}))]){
      assert.notEqual(select(extra).frame,cell.frame,desc);
    }
  }
  assert.equal(seen.size,391);
  assert.equal(moves.size,156);
  assert.equal(links.size,72);
});

test('Invalid Arcade sheets leave Versus throws and the complete walk intact',()=>{
  const uid='core__snake_acid2',id='oc-child';
  for(const change of [data=>{data.extra[0].source='';},data=>{data.commands.push(data.commands[0]);},
      data=>{data.extra[0].tip[0]=-1;},data=>{data.commands[0].card=null;}]){
    const data=plain(arcade[uid]);
    change(data);
    const {archive}=game(rows,{CQC_GENERATIONS:expansion,CQC_AGE_SHOTS:shots,CQC_AGE_CORE:{[uid]:data}});
    const actor=archive.optionFor(uid,id).sprite;
    assert.ok(actor.ageLaunch);
    assert.equal(actor.coreLaunch,undefined);
    assert.equal(actor.actions.walk.frames.length,4);
    assert.equal(actor.actions.arcade0,undefined);
  }
});

for(const file of ['objets','accessoires'])new Script(readFileSync(dir+'cqc-ages-'+file+'.js','utf8')).runInContext(ctx);
const propReport=JSON.parse(readFileSync(root+'accessoires.json'));
const props=ctx.CQC_AGE_PROPS;
const items=plain(ctx.CQC_AGE_TOYS);
const child='oc-child';

test('Each toy matches the child drawing in both engines, even with separate cards for the same pocket',()=>{
  const marked=new Set(),shown=new Set();
  function drawing(shot){
    const row=propReport.dessins.find(r=>r.planche===shot.file&&r.uid===shot.uid&&r.x===shot.x&&r.y===shot.y);
    assert.ok(row);
    assert.equal(row.source,shot.sha256);
    assert.ok(row.couleurs.length===2&&row.couleurs.every(c=>/^#[0-9a-f]{6}$/i.test(c)));
    marked.add(row);
    return [row.forme,...row.couleurs];
  }
  let matches=0,n=0;
  for(const [uid,bundle] of Object.entries(shots)){
    for(const shot of bundle.filter(s=>s.id===child)){
      const sample=drawing(shot);
      for(const [slot,tag] of Object.entries(shot.slots)){
        const cue=items[uid].versus[slot];
        assert.deepEqual(cue,[tag,...sample]);
        const def={id:uid+'::'+slot,kind:'projectile',slot,tag};
        const f={uid,costume:child,combat:{moves:{[slot]:def}}},owner={slot:0,f};
        const q={def,owner:0};
        const other={slot:1,f:{...f,costume:'original'}};
        const eq=(state,who,what)=>assert.deepEqual(plain(props.versusItem(what,who,state)),cue);
        eq({},owner,q);
        const reflected={...q,owner:1,reflections:1};
        eq({a:owner,b:other},other,reflected);
        eq({teams:[{members:[{f:{uid:'other'}},owner]}]},other,reflected);
        assert.equal(props.versusItem(reflected,other,{a:other}),undefined);
        assert.equal(props.versusItem({...q,def:{...def}},owner),undefined);
        assert.equal(props.versusItem(q,other),undefined);
        assert.equal(props.versusItem(q,{...owner,f:{...f,costume:'oc-elder'}}),undefined);
        assert.equal(props.versusItem(q,{...owner,f:{...f,uid:'wrong'}}),undefined);
        shown.add(cue[1]);matches++;
      }
    }
  }
  for(const {uid,tenue,name,card,kind,from,tag} of coreProof.commandes){
    if(tenue!==child)continue;
    const shot=from?shots[uid].find(s=>s.id===child&&s.slots[from]===tag):
      arcade[uid].extra.find(s=>s.id===child&&s.kind===kind);
    const p={move:name,m:{acidCard:card},kind},owner={id:uid.slice(6),costume:child};
    const item=plain(props.arcadeItem(p,owner));
    assert.deepEqual(item,[kind,...drawing(shot)]);
    for(const patch of [{move:'reload'},{kind:'other'},{m:{acidCard:'other'}},{hit:true},{exploding:1}]){
      assert.equal(props.arcadeItem({...p,...patch},owner),undefined);
    }
    assert.equal(props.arcadeItem(p,{...owner,costume:'original'}),undefined);
    shown.add(item[1]);n++;
  }
  assert.equal(matches,567);
  assert.equal(matches,propReport.versus);
  assert.equal(n,154);
  assert.equal(n,propReport.arcade);
  assert.equal(marked.size,379);
  assert.equal(marked.size,propReport.dessins.length);
  assert.deepEqual([...shown].sort(),Object.keys(propReport.formes).sort());
});

test('Flight effects respect reduced motion, countdowns and the canvas transform',()=>{
  function brush(){
    let depth=0;
    const painted=[];
    const c=new Proxy({save(){++depth;},restore(){assert.ok(--depth>=0);}},{
      get(obj,k){return obj[k]??((...args)=>{
        assert.ok(args.every(Number.isFinite));
        painted.push([k,...args]);
      });}
    });
    return {c,report(){assert.equal(depth,0);return painted;}};
  }
  const seen=new Set();
  for(const [uid,data] of Object.entries(items)){
    for(const [key,item] of Object.entries(data.arcade)){
      const [move,card]=key.split(':'),[kind,shape]=item;
      const owner={id:uid.slice(6),costume:child};
      const p=Object.freeze({x:50,y:18,vx:12,vy:1,age:8,size:9,move,m:{acidCard:card},kind});
      const run=(age,options)=>{
        const pen=brush();
        assert.equal(props.core(pen.c,{...p,age},owner,options),true);
        return pen.report();
      };
      assert.deepEqual(run(1,{reducedMotion:true}),run(11,{reducedMotion:true}));
      assert.ok(run(4,{noFlash:true}).some(a=>a[0]==='fill'||a[0]==='stroke'));
      assert.equal(props.core(brush().c,{...p,hot:true},owner),false);
      assert.equal(props.core(brush().c,{...p,coldActive:true},owner),false);
      seen.add(shape);
    }
    for(const [slot,[tag,shape]] of Object.entries(data.versus)){
      const def={slot,kind:'projectile',id:uid+'::'+slot,tag};
      const owner={slot:1,f:{uid,costume:child,combat:{moves:{[slot]:def}}}};
      const q=Object.freeze({age:7,owner:1,vx:-12,vy:-2,def});
      const run=(age,options)=>{
        const pen=brush();
        assert.equal(props.versus(pen.c,{...q,age},owner,.85,options),true);
        return pen.report();
      };
      assert.deepEqual(run(2,{reducedMotion:true}),run(12,{reducedMotion:true}));
      assert.ok(run(7,{spray:false}).some(a=>a[0]==='fill'||a[0]==='stroke'));
      for(const patch of [{delay:1},{dead:true},{age:0},{life:0},{vy:Infinity}]){
        const pen=brush();
        assert.equal(props.versus(pen.c,{...q,...patch},owner,1),false);
        assert.equal(pen.report().length,0);
      }
      seen.add(shape);
    }
  }
  assert.equal(seen.size,51);
});

test('Age comparisons retain the projection scale and the collision profile of each fighter',()=>{
  const sizes=JSON.parse(readFileSync(root+'gabarits.json'));
  assert.equal(sizes.length,dossier.size);
  assert.equal(new Set(sizes.map(v=>v.uid+':'+v.costume)).size,dossier.size);
  for(const row of sizes){
    const look=dossier.get(row.uid+':'+row.costume);
    assert.equal(look.heightCm,row.taille);
    assert.equal(row.collision,row.collisionOrigine);
    const cm=row.costume==='oc-young'?row.origine:look.bodyCm||look.heightCm;
    assert.ok(Math.abs(cm-row.visuel)<.02,row.uid+' '+row.costume+' '+cm+'/'+row.visuel);
  }
});

test('Frame links in the workbook follow the same shot order as the gallery and the active Arcade card',()=>{
  const sequence=new Map(),shapes=new Map();
  function next(mode,row){
    const k=mode+':'+row.uid+':'+row.tenue;
    const i=sequence.get(k)||0;
    sequence.set(k,i+1);
    return i;
  }
  for(const page of launches)for(const record of page.acteurs){
    const {uid,tenue,commandes}=record;
    const frame=shots[uid].filter(r=>r.id===tenue)[next('versus',record)];
    assert.equal(frame.file,page.file);
    assert.deepEqual(frame.slots,Object.fromEntries(commandes.map(m=>[m.slot,m.tag])));
    assert.ok(frame.label&&frame.label.trim()===frame.label);
    if(tenue==='oc-child'){
      const shape=items[uid].versus[commandes[0].slot][1];
      if(shapes.has(shape))assert.equal(shapes.get(shape),frame.label);
      shapes.set(shape,frame.label);
    }else assert.equal(frame.label,commandes[0].nom.replace(/ — adaptation$/,''));
  }
  for(const page of coreProof.planches)for(const record of page.acteurs){
    const {uid,tenue,objet}=record;
    const frame=arcade[uid].extra.filter(r=>r.id===tenue)[next('arcade',record)];
    assert.equal(frame.file,page.file);
    assert.equal(frame.kind,objet);
  }
  const slots={special:'D',super:'Super',specialBack:'Arrière + D',specialDown:'Bas + D'};
  const cards={pistol:'SOCOM',precision:'PSG-1',tranq:'MK22',burst:'Rafale',grenade:'Grenade'};
  for(const {uid,name,kind,card,from,slot} of coreProof.commandes){
    if(!from)continue;
    const cue=arcade[uid].commands.find(c=>c.move===name&&c.kind===kind&&c.card===card&&c.from===from);
    assert.ok(cue&&slots[slot]&&(!card||cards[card]),uid+' '+name);
    assert.equal(cue.input,(card?'Bas + D pour choisir '+cards[card]+', puis ':'')+slots[slot]);
  }
});

for(const part of ['ages-commandes','ages-mains','ages-depart','ages-suivi','ages-lancer','pass18-vfx-catalog',
  'pass19-new-vfx-catalog','pass18-vfx-bridge','projectile-flight','ages-vol']){
  new Script(readFileSync(dir+'cqc-'+part+'.js','utf8')).runInContext(ctx);
}
const preview=ctx.CQC_AGE_FLIGHT_PREVIEW,release=ctx.CQC_AGE_RELEASE;
const flight=ctx.CQC_PROJECTILE_FLIGHT,fx=ctx.CQC_PASS18_VFX_CATALOG.effects;
const gestures=[...Object.values(shots).flat(),...Object.values(arcade).flatMap(f=>f.extra||[])];
const handKey=s=>s.file+'#'+[s.x,s.y,s.w,s.h].join();

function releaseCanvas(){
  const ink=[];
  let depth=0;
  const gradient={addColorStop(n,color){assert.ok(n>=0&&n<=1&&typeof color==='string');}};
  const c=new Proxy({globalAlpha:1,save(){depth++;},restore(){assert.ok(--depth>=0);}},{
    get(o,k){
      return o[k]??((...args)=>{
        if(k==='drawImage')assert.ok(args.shift());
        assert.ok(args.every(a=>a==='evenodd'||Number.isFinite(a)),[k,...args].join(' '));
        ink.push([k,...args]);
        if(k.startsWith('create'))return gradient;
      });
    }
  });
  return {c,report(){assert.equal(depth,0);return ink;}};
}

test('Each release opens the matching hand only. Objects that stay in the hand keep their original pixels',()=>{
  const keys=new Set(),actors=new Set(),retained=[];
  const childKeys=Object.keys(ctx.CQC_AGE_GRIPS),heldKeys=Object.keys(ctx.CQC_AGE_HELD);
  let changes=0,children=0;
  for(const s of gestures){
    const key=handKey(s);
    assert.ok(!keys.has(key),key);
    keys.add(key);
    const {uid,id}=s,{frame,gear,toy,tag,atlas}=preview.inspect(s);
    actors.add(uid);
    assert.equal([gear,toy,atlas].filter(Boolean).length,1,key);
    const item=toy||[tag,'release','#cfe6dc'];
    const r=(id===child?ctx.CQC_AGE_GRIPS:ctx.CQC_AGE_HELD)[key];
    if(id===child){
      assert.ok(toy&&r,key);
      children++;
    }
    const cut=!!r?.[1].length;
    if(r){
      assert.equal(r[0],uid);
      assert.equal(r[4]||child,id);
      const [,points,hands,style]=r;
      assert.ok(style&&points.length%2===0&&points.every(Number.isFinite));
      if(cut)assert.ok(points.length>=6);
      else retained.push(uid);
      for(const [x,y,a,w,palette] of hands){
        assert.ok([x,y,a,w].every(Number.isFinite)&&x>=0&&x<=s.w&&y>=0&&y<=s.h&&w>0&&palette.length,key);
      }
    }
    const cue={uid,costume:id,tick:0,item,still:false,line:[92,-37]};
    const paint=(x,scale,apply=cut)=>{
      const pen=releaseCanvas();
      assert.equal(release.paint(pen.c,{},frame,.75,x,scale),apply,key);
      const ink=pen.report();
      if(apply){
        const draws=ink.filter(a=>a[0]==='drawImage');
        assert.equal(draws.length,1);
        assert.deepEqual(draws[0].slice(1,5),plain(frame.rect));
        assert.ok(ink.some(a=>a[0]==='clip'&&a[1]==='evenodd'));
      }else assert.equal(ink.length,0);
    };
    paint(cue,1);
    paint({...cue,tick:3,still:true,line:null},-1);
    paint({...cue,uid:uid+'_'},1,false);
    paint({...cue,tick:-1},1,false);
    paint({...cue,costume:'original'},1,false);
    if(cut)changes++;
  }
  assert.deepEqual(retained.sort(),['core__snake_mg2','core__venom']);
  assert.deepEqual([keys.size,children,changes],[946,379,607]);
  assert.equal(actors.size,221);
  assert.deepEqual([childKeys.length,heldKeys.length],[379,230]);
  assert.ok([...childKeys,...heldKeys].every(k=>keys.has(k)));
});

test('Post-release drawings, unready pages and devices keep the exact launcher, provenance and scale',()=>{
  const proofs=JSON.parse(readFileSync(root+'accompagnements.json')),groups=new Map(),seen=new Set();
  let total=0,linked=0,devices=0;
  function collect(cell){
    const {file,x,y,w,h,sha256,width,height}=cell;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,file);
    assert.equal(proofs[file].packed,sha256,file);
    if(!groups.has(file)){
      verifyPage({...cell,bytes:proofs[file].bytes,pngSha256:proofs[file].original},seen);
      groups.set(file,[]);
    }
    groups.get(file).push(cell);
  }
  for(const s of gestures){
    const {uid,id}=s,{frame,gear,poses}=preview.inspect(s);
    if(gear){
      const [x,y,w,h]=gear.rect;
      assert.equal(props.devicePage(uid,id),gear.page);
      collect({...gear.page,x,y,w,h});
      devices++;
    }
    const link=release.follow(frame);
    if(!link){assert.equal(poses.length,0);continue;}
    linked++;
    assert.equal(link.uid,uid);
    assert.equal(link.id,id);
    assert.equal(link.base,s.standingHeight);
    assert.equal(link.poses,poses);
    assert.equal(release.follow({...frame,sha256:'bad'}),undefined);
    assert.equal(release.follow({...frame,muzzleLocal:false}),undefined);
    const cue={uid,costume:id,tick:5};
    for(const bad of [{tick:1},{still:true},{uid:uid+'_'},{costume:'original'}])
      assert.equal(release.after(frame,{...cue,...bad}),undefined);
    for(const [n,p] of poses.entries()){
      total++;
      collect(p);
      const q={...cue,tick:n?5:2};
      assert.equal(release.after(frame,q),p);
      for(const state of ['loading','failed','wrong-size','ready']){
        const pen=releaseCanvas(),image={naturalWidth:p.width,naturalHeight:p.height};
        if(state==='wrong-size')image.naturalHeight--;
        const ok=release.paint(pen.c,{},frame,.54,q,-1,()=>({state:state==='wrong-size'?'ready':state,image}));
        const ink=pen.report(),draw=ink.find(a=>a[0]==='drawImage');
        assert.equal(ok,true);
        const native=state==='ready';
        assert.deepEqual(draw.slice(1,5),native?[p.x,p.y,p.w,p.h]:plain(frame.rect));
        const scale=ink.find(a=>a[0]==='scale');
        assert.equal(scale[1],native ? .54*link.base/p.standingHeight : .54);
      }
    }
  }
  assert.deepEqual([groups.size,linked,total,devices],[15,56,112,6]);
  assert.equal(linked,Object.keys(ctx.CQC_AGE_FOLLOW).length);
  assert.equal(groups.size,Object.keys(proofs).length);
  for(const [file,cells] of groups){
    assert.equal(cells.length,file.includes('appuis-')?6:8);
    verifyCuts(cells[0],cells);
  }
});

test('The cue follows the actual burst, projectile owner and chosen card in both engines',()=>{
  let v=0,a=0;
  for(const s of gestures)for(const [slot,tag] of Object.entries(s.slots||{})){
    const {uid,costume=s.id}=s;
    const def=Object.freeze({id:uid+'::'+slot,slot,tag,kind:'projectile',startup:12});
    const p={f:{uid,costume,combat:{moves:{[slot]:def}}},x:50,y:110,actorId:7,slot:1};
    const q={x:93,y:43,age:1,ownerActorId:7,burstId:29,owner:1,def};
    const fire=(t,change={},opts={},scale=1.5)=>release.versus({projectiles:[{...q,...change}]},
      {...p,attack:{t,id:29,def}},scale,opts);
    assert.equal(fire(11),undefined);
    assert.equal(fire(12,{}, {},-1),undefined);
    const cue=fire(18);
    assert.deepEqual(plain(cue.line),[64.5,-100.5]);
    assert.deepEqual([cue.uid,cue.costume,cue.item[0],cue.tick],[uid,costume,tag,0]);
    for(const change of [{burstId:11},{owner:0},{ownerActorId:6},{reflections:1},{dead:true},{delay:1},{def:{...def}}]){
      assert.equal(fire(18,change).line,null);
      assert.equal(fire(18,change).tick,6);
    }
    for(const opts of [{noFlash:true},{spray:false},{quality:2},{reducedMotion:true},{motion:false}])
      assert.equal(fire(18,{},opts).line,null);
    assert.equal(fire(18,{},{motion:false}).still,true);
    v++;
  }
  for(const row of coreProof.commandes){
    const {uid,tenue,name,kind,card}=row;
    const f={id:uid.slice(6),costume:tenue,x:130,y:5,slot:0};
    const move={projectile:{kind},startup:15,acidCard:card};
    const p=Object.freeze({move:name,kind,m:{acidCard:card},age:1,x:213,y:133,owner:0,resourceOwner:0});
    const emit=(t,change={},opts={})=>release.core({...f,attack:{name,t}},{projectiles:[{...p,...change}]},move,opts);
    assert.equal(emit(14),undefined);
    const cue=emit(16);
    assert.ok(cue,JSON.stringify(row));
    assert.deepEqual([cue.uid,cue.costume,cue.item[0],cue.tick,cue.line[0]],[uid,tenue,kind,0,83]);
    assert.equal(emit(16,{}, {preview:true}),undefined);
    for(const change of [{resourceOwner:1},{hit:true},{exploding:1},{returning:true},{hot:true},{coldActive:true},{m:{acidCard:'other'}}]){
      assert.equal(emit(16,change).line,null);
      assert.equal(emit(16,change).tick,1);
    }
    const calm=emit(16,{},{reducedMotion:true});
    assert.ok(calm.still&&!calm.line);
    a++;
  }
  assert.deepEqual([v,a],[1421,391]);
});

test('Device handoff starts at the right wrist, stops before arming and never alters a timer or hitbox',()=>{
  let count=0;
  const previous=ctx.CQC_COMBAT_SPRITES;
  try{
    for(const s of gestures){
      const {gear,frame}=preview.inspect(s);
      if(!gear)continue;
      const {uid,id:costume,kind}=s;
      const command=arcade[uid].commands.find(c=>c.kind===kind);
      const {move}=command;
      const {page}=gear;
      const e={uid,displayHeight:250,facing:1,coreLaunch:{id:costume,commands:[{...command,action:'drop'}]},
        sourceFrameHeights:{[s.file]:s.standingHeight},actions:{drop:{frames:[frame]}}};
      ctx.CQC_COMBAT_SPRITES={getPlayableEntry(k,f){return k===uid&&f.costume===costume?e:undefined;}};
      const ready={state:'ready',image:{naturalWidth:page.width,naturalHeight:page.height}};
      for(const facing of [1,-1]){
        const a=Object.freeze({x:460,y:0,id:uid.slice(6),slot:0,costume,attack:{name:move},facing});
        const p=Object.freeze({x:460+facing*(kind==='charge'?60:200),age:1,kind,move,owner:0,resourceOwner:0,arming:33,fuse:49});
        function run(changes,settings,expected=true){
          const pen=releaseCanvas();
          assert.equal(props.core(pen.c,Object.freeze({...p,...changes}),a,settings),expected);
          const ops=pen.report();
          if(!expected){assert.equal(ops.length,0);return;}
          assert.deepEqual(ops.find(v=>v[0]==='drawImage').slice(1,5),plain(gear.rect));
          return ops.filter(v=>v[0]==='translate').reduce((n,t)=>n+t[1],0);
        }
        props.prepare(uid,costume,()=>({state:'loading'}));
        run({}, {},false);
        props.prepare(uid,costume,()=>({...ready,image:{naturalWidth:128,naturalHeight:128}}));
        run({}, {},false);
        props.prepare(uid,costume,source=>{assert.equal(source,page);return ready;});
        const from=a.x+facing*(s.tip[0]-s.w*s.pivot[0])*250/s.standingHeight;
        let delta=Infinity;
        for(let age=1;age<=10;age++){
          const x=run({age});
          if(age===1)assert.ok(Math.abs(from-x)<1e-5);
          assert.ok(Math.abs(p.x-x)<=delta);
          delta=Math.abs(p.x-x);
        }
        assert.equal(delta,0);
        assert.equal(run({},{reducedMotion:true}),p.x);
        assert.equal(run({},{motion:false}),p.x);
        for(const patch of [{owner:1},{resourceOwner:1},{hot:true},{coldActive:true},{reflections:1},{exploding:true},{delay:1},{age:0},{move:'other'}])
          run(patch,{},false);
        count++;
      }
    }
  }finally{ctx.CQC_COMBAT_SPRITES=previous;}
  assert.equal(count,12);
});

test('All release previews fit their measured reference, with and without a loaded follow-through',async()=>{
  let n=0,follows=0;
  const load=async file=>({file,naturalWidth:1536,naturalHeight:1024});
  for(const s of gestures){
    const c={...s,stature:s.standingHeight,shot:preview.inspect(s)};
    const {head,left,right}=preview.margins(c);
    assert.ok([head,left,right].every(x=>x>0&&x<4),handKey(s));
    const key=handKey(s),h=(s.id===child?ctx.CQC_AGE_GRIPS:ctx.CQC_AGE_HELD)[key];
    for(const tick of [0,2,5,8]){
      const detail=await preview.prepare(c,tick,load);
      const {u,v,angle,zoom}=detail;
      assert.ok([u,v,angle,zoom].every(Number.isFinite));
      assert.ok(v>=-head*c.stature+c.h*c.pivot[1]-.1&&v<=c.h*c.pivot[1]+.1,key);
      const pen=releaseCanvas();
      assert.equal(preview.illustrate(pen.c,c,{},detail),!!h?.[1].length,key);
      preview.fly(pen.c,c,detail);
      const ink=pen.report();
      assert.ok(ink.some(v=>v[0]==='drawImage'||v[0]==='fill'||v[0]==='stroke'),key);
      if(detail.follow){
        follows++;
        const missing=releaseCanvas();
        assert.equal(preview.illustrate(missing.c,c,{},{...detail,image:null}),true);
        assert.ok(missing.report().some(v=>v[0]==='clip'&&v[1]==='evenodd'));
      }
      n++;
    }
  }
  assert.deepEqual([n,follows],[3784,168]);
});

test('Shared effect boundaries use complementary cuts and planted devices stop at the ground',()=>{
  let masks=0;
  for(const e of Object.values(fx))for(const [i,raw] of e.frames.entries()){
    const src=flight.cell(e,i,false)||raw;
    const [x,y,w,h]=src.rect;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=e.width&&y+h<=e.height,e.id);
    assert.ok(src.pivot.every(Number.isFinite),e.id);
    if(!src.masks)continue;
    const b=releaseCanvas();
    flight.clipCell(b.c,src,.43);
    assert.equal(b.report().filter(a=>a[0]==='clip').length,src.masks.length);
    masks+=src.masks.length;
  }
  assert.equal(masks,18);
  for(const [a,b,n] of [['acid-card','hornet-swarm',1],['hornet-swarm','hawk-dive',0],
      ['mantis-doll','ground-fissure',2],['parasite-mist','parasite-crystal',0]]){
    const seam=id=>{
      const c=flight.cell(fx[id],n,false),[x,y,w,h]=c.rect;
      return c.masks.map(r=>r.slice(2,-2).map(([u,v])=>[Math.round(x+w*c.pivot[0]+u),Math.round(y+h*c.pivot[1]+v)]));
    };
    assert.ok(seam(a).some(s=>seam(b).some(t=>JSON.stringify(s)===JSON.stringify(t))),a);
  }
  for(const [id,kind] of [['plastic-charge','charge'],['plastic-charge','ohPlastic'],['claymore-mine','zgMine'],['ground-fissure','fissure']]){
    const b=releaseCanvas();
    flight.seat(b.c,fx[id],1,1,{},Object.freeze({kind,y:18}));
    assert.deepEqual(b.report(),[['translate',0,18]]);
  }
});

test('The register follows the same Versus and Arcade indexes as the game, including alternate cards',()=>{
  const list=JSON.parse(readFileSync(root+'detail-lancers.json'));
  const ordinals=new Map();
  const annotated=gestures.map(s=>{
    const {uid,id,label}=s,route=uid+':'+id+(s.slots?':versus':':arcade');
    const n=ordinals.get(route)||0;
    ordinals.set(route,n+1);
    const geste=s.slots?['shoot','launch'][n]:'arcade'+n;
    const r=(id===child?ctx.CQC_AGE_GRIPS:ctx.CQC_AGE_HELD)[handKey(s)];
    const {poses,gear}=preview.inspect(s);
    return {uid,tenue:id,geste,nom:label,objet:gear?'pose':r?.[1].length?'lâcher':'conservé',dessins:poses.map(p=>p.file)};
  });
  assert.deepEqual(list,plain(annotated));
  const drops=list.filter(r=>r.geste.startsWith('arcade')&&r.objet!=='conservé');
  assert.equal(drops.length,45);
  assert.ok(drops.every(r=>r.dessins.length===2));
});

test('The gallery selects the exact mode, card and controller slot for every workbook link, even when poses are shared',()=>{
  let duel=0,dojo=0,otherDuel=0,otherDojo=0;
  const differences=new Set();
  const names=new Map(launches.flatMap(page=>page.acteurs.flatMap(a=>a.commandes.map(c=>
    [a.uid+'::'+c.slot,c.nom.replace(/ — adaptation$/,'')]))));
  assert.equal(names.size,579);
  const commands=new Map(coreProof.commandes.map(c=>
    [[c.uid,c.tenue,c.name,c.card].join(':'),c]));
  assert.equal(commands.size,391);
  for(const s of gestures){
    const {uid,id}=s,choices=preview.orders(s);
    const fallback=preview.inspect(s);
    assert.ok(choices.length);
    assert.equal(preview.inspect(s,'invalid'),fallback);
    assert.equal(preview.inspect(s,'__proto__'),fallback);
    assert.equal(new Set(choices.map(c=>c.code)).size,choices.length);
    for(const choice of choices){
      const shot=preview.inspect(s,choice.code);
      assert.equal(shot.order,choice);
      const {slot,cmd}=choice;
      let expected,prop;
      if(slot){
        duel++;
        const tag=s.slots[slot];
        assert.equal(choice.code,'vs.'+slot);
        assert.equal(choice.title,names.get(uid+'::'+slot));
        const owner=uid==='archive__xof_hospital_1984'?'npc53__mosquito_tpp':uid;
        expected=ctx.CQC_PASS18_VFX.versusEffect({def:{kind:'projectile',tag,id:owner+'::'+slot},x:50,y:18});
        prop=items[uid]?.versus?.[slot];
      }else{
        dojo++;
        const key=[uid,id,cmd.move,cmd.card].join(':'),row=commands.get(key);
        assert.ok(row&&commands.delete(key),key);
        assert.equal(choice.code,'dojo.'+row.name+(row.card?'.'+row.card:''));
        assert.equal(choice.button,row.slot);
        assert.ok(choice.input);
        if(row.from)assert.equal(s.slots[row.from],row.tag);
        else assert.equal(s.kind,row.kind);
        expected=ctx.CQC_PASS18_VFX.coreEffect({kind:row.kind,move:row.name,m:{acidCard:row.card},x:50,y:18},{id:uid.slice(6)});
        prop=items[uid]?.arcade?.[row.name+':'+(row.card||'')];
      }
      if(id===child){
        assert.ok(prop);
        assert.deepEqual(plain(shot.toy),prop);
        assert.equal(shot.label,s.label);
      }else{
        assert.equal(shot.effect,expected);
        assert.ok(shot.gear||shot.atlas?.file);
        assert.ok(shot.label);
      }
      if(shot.effect!==fallback.effect||shot.toy?.[1]!==fallback.toy?.[1]){
        differences.add(uid);
        if(slot)otherDuel++;else otherDojo++;
      }
    }
  }
  assert.deepEqual([duel,dojo,commands.size],[1421,391,0]);
  assert.deepEqual([otherDuel,otherDojo,differences.size],[40,29,32]);
});

// Use the same signed cells that Versus and the Dojo load. Count the
// registrations before resolving them, so an accidental duplicate cannot
// silently replace a cell in one of the maps.
const motionLab=createContext({});
for(const part of ['gestes','cadence','cadence-marche','transfert','retombees','envol','ages-appuis','ages-coups','ages-etude']){
  const file=dir+'cqc-'+part+'.js';
  new Script(readFileSync(file,'utf8'),{filename:file}).runInContext(motionLab);
}
const {CQC_CADENCE:breathing,CQC_AGE_STUDY:studio}=motionLab;
function ageFrame(row,key){
  const c=row.revisions?.[key]||(key==='idle'?row:row.sheet.cells[key]);
  return {sha256:c.sha256||row.sheet.sha256,file:c.file||row.sheet.file,
    rect:[c.x,c.y,c.w,c.h],pivot:c.pivot,clipPolygon:c.clipPolygon};
}

test('Joint registrations match each retained drawing and exclude fallen poses and unrelated clips',()=>{
  const keys=new Set(),legs=new Set(),air=new Set();
  const captures={
    CQC_CADENCE:{register(defs){
      for(const [sha,sign,kind,...cells] of defs){
        assert.equal(sign,1);
        assert.ok(['metal','walker','wheel','roll'].includes(kind));
        for(const [x,y,w,h,body,neck,arm] of cells){
          const key=sha+'/'+[x,y,w,h];
          assert.ok(!keys.has(key));keys.add(key);
          const [u,v,r,edge,gain]=body;
          assert.ok(Math.abs(u-100)<w*100/h&&v>=50&&v<=140&&r>0);
          assert.ok(edge.length>=6&&edge.length%2===0&&gain>0&&gain<=100);
          assert.ok([u,v,r,...edge,...neck||[],...arm||[]].every(Number.isFinite));
          if(neck)assert.ok(neck[2]<neck[0]&&neck[0]<neck[3]&&neck[1]<v);
          if(arm)assert.ok(arm[2]<arm[1]&&arm[1]<arm[3]);
        }
      }
    }},
    CQC_TRANSFERT:{register(defs){
      for(const [sha,...rows] of defs)for(const item of rows){
        const [x,y,w,h,cut,,,ay,,,,a0,,,,a1]=item;
        assert.ok([16,20].includes(item.length)&&item.every(Number.isFinite));
        assert.ok(ay-cut>26&&ay<=182&&a0<a1);
        const id=sha+'/'+[x,y,w,h];
        assert.ok(keys.has(id)&&!legs.has(id));legs.add(id);
      }
    }},
    CQC_RETOMBEES:{register(defs){
      for(const [sha,...rows] of defs)for(const item of rows){
        assert.ok(item.length===14&&item.every(Number.isFinite));
        const id=sha+'/'+item.slice(0,4);
        assert.ok(keys.has(id)&&!legs.has(id)&&!air.has(id));air.add(id);
      }
    }}
  };
  new Script(readFileSync(dir+'cqc-ages-appuis.js','utf8')).runInNewContext(captures);
  assert.equal(keys.size,9480);
  assert.equal(air.size,34);
  assert.ok(legs.size>=2500);
  const proof={roll:0,metal:0,walker:0,wheel:0};
  for(const a of dossier.values()){
    const atRest=ageFrame(a,'idle');
    assert.equal(breathing.lookup(ageFrame(a,'ko')),null);
    assert.equal(breathing.lookup({...atRest,sha256:'0000'}),null);
    const rest={restFrame:48,nativeSpriteMotion:{source:'engine-versus-owner'}};
    assert.ok(breathing.score(a.uid,rest,{},'roll'));
    for(const override of [{ko:true},{getup:true},{motion:false},{reducedMotion:true}]){
      assert.equal(breathing.score(a.uid,{...rest,...override},{},'roll'),null);
    }
    for(const name of ['idle',...poses.filter(k=>k!=='ko')]){
      const f=ageFrame(a,name);
      const id=f.sha256+'/'+f.rect;
      assert.ok(keys.delete(id),[a.uid,a.id,name].join(' '));
      const rig=breathing.lookup(f);
      assert.ok(rig);
      proof[rig.kind]++;
      if(legs.has(id)){
        assert.ok(!['walk','passing','stride','passingBack','jump'].includes(name));
        const block=motionLab.CQC_TRANSFERT.prepare;
        for(const pose of [{ko:true},{jump:true},{motion:false},{reducedMotion:true}])
          assert.equal(block(f,rig,{tilt:1},.02,.9,pose),undefined);
      }
      if(air.has(id)){
        assert.equal(name,'jump');
        assert.equal(typeof motionLab.CQC_RETOMBEES.prepare(f,rig,{}).paint,'function');
      }
    }
  }
  assert.equal(keys.size,0);
  assert.deepEqual(proof,{roll:9372,metal:60,walker:24,wheel:24});
});

test('The ten Versus inputs stay attached to their own fighter and their first active tick in both motion settings',()=>{
  const inputNames=new Set();
  const report=JSON.parse(readFileSync(root+'techniques.json'));
  let active=0,flight=0,ticks=0,exposures=0;
  for(const a of dossier.values()){
    const {uid,id}=a;
    const commands=studio.choices(uid);
    const names=commands.map(c=>c.slot);
    const shotsFor=(shots[uid]||[]).filter(s=>s.id===id).flatMap(s=>Object.keys(s.slots));
    flight+=shotsFor.length;
    assert.deepEqual([...names,...shotsFor].sort(),[...slots].sort());
    for(const {code,slot,move,title} of commands){
      inputNames.add(uid+'.'+slot);
      const lengths=[move.startup,move.active,move.recovery];
      const times=lengths.reduce((x,y)=>x+y,0);
      assert.ok(lengths.every(t=>Number.isInteger(t)&&t>0));
      for(const still of [false,true]){
        const steps=studio.command(uid,code,still).slice(1,-1);
        let holds=0;
        for(const [name,ms,,,samples] of steps){
          assert.ok(ms>0&&breathing.lookup(ageFrame(a,name)));
          if(still)assert.equal(samples.length,0);
          else{
            assert.equal(samples[0].at,0);
            let last=-1;
            for(const {at,pose} of samples){
              assert.ok(at>last&&at<ms);last=at;
              assert.ok(breathing.timing(pose));
              assert.equal(pose.moveSlot,slot);
            }
          }
          holds+=samples.length;
        }
        const when=steps.findIndex(c=>c[5]==='active');
        assert.equal(Math.round(steps.slice(0,when).reduce((n,c)=>n+c[1],0)*.06),move.startup);
        assert.equal(Math.round(steps[when][1]*.06),move.active);
        assert.equal(Math.round(steps.reduce((n,c)=>n+c[1],0)*.06),times);
        if(still){
          assert.equal(steps.length,3);
          assert.equal(steps[when][0],report.techniques[uid][slot][7]);
        }else{
          assert.deepEqual(report.techniques[uid][slot],[title,move.kind,move.tag,...lengths,when+2,steps[when][0],holds]);
          active++;ticks+=times;exposures+=holds;
        }
      }
    }
  }
  assert.deepEqual({active,ticks,flight,exposures},{active:6479,ticks:310596,flight:1421,exposures:91980});
  assert.equal(inputNames.size,2631);
  assert.equal(studio.command('core__meryl_mgs1','vs.__proto__'),undefined);
  assert.equal(studio.command('unknown','vs.light'),undefined);
});

test('The study clock follows each entrance, gait and air sample. Walking does not change the supplied track',()=>{
  const periods=new Set();
  const walking=['walk','passing','stride','passingBack'].map(k=>[k,101]);
  const jump=[['jump',800]];
  for(const uid of new Set([...dossier.values()].map(s=>s.uid))){
    const breath=studio.study(uid,'breath',null,null,false);
    const length=breath.reduce((sum,c)=>sum+c[1],0);
    assert.equal(Math.round(length*.06),breathing.restTicks(uid));
    periods.add(breathing.restTicks(uid));
    const steps=studio.study(uid,'walk',walking);
    assert.equal(steps.flatMap(c=>c[4]).length,12);
    assert.equal(studio.study(uid,'walk',walking,'',true),walking);
    const flight=studio.study(uid,'jump',jump)[0];
    assert.equal(Math.round(flight[1]*.06),34);
    const samples=flight[4];
    assert.ok(samples.length>=12&&samples[0].at===0);
    assert.ok(samples.every(x=>x.rise>0&&x.rise<=1&&x.air&&x.at<flight[1]));
  }
  assert.ok(periods.size>=5);
  assert.ok(walking.every(c=>c[1]===101&&c.length===2));
});
