import {readFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const root = new URL('../../../../public/cqc/',import.meta.url);
const context = {window:{}};
function load(name) {
  const source = readFileSync(new URL('src/chronicles-'+name+'-v056.js',root),'utf8');
  runInNewContext(source,context);
}
load('data');load('plate-data');
const {CQC55_DATA:data,CQC56_PLATE_CATALOG:plates}=context.window;
const before=JSON.parse(JSON.stringify(data.stories));
const cells=()=>new Set(Object.values(data.stories).flatMap(s=>[...s.intro,...s.outro].map(c=>c.visual.set+':'+c.visual.tile)));
const initial=cells();
const originalSets=new Set(Object.keys(plates));
load('scene-links');
let remapped=0,art=0,compositions=0,premieres=0;
const series={
  core__amanda_pw:'amanda',
  completion44__xof_trooper_44:'quai',
  archive__snake_nes:'sentier',
  archive__virgil_at9:'virgil',
  npc53__malak_tpp:'carton',
  npc53__viscount_tpp:'registre',
  completion44__diamond_dogs_scout_44:'fenetre',
  archive__snake_tts:'cadre',
  npc53__mosquito_tpp:'ecusson',
  completion44__msf_soldier_44:'dojo',
  roster51__volgin_delta:'maquette',
  archive__naked_delta:'coutures',
  archive__paz:'mesure',
  core__campbell_mpo:'vehicule',
  archive__raiden_vr:'secondes'
};
const seriesCounts=Object.fromEntries(Object.values(series).map(name=>[name,0]));
const newPaintings=new Set(), complete=new Set(), composed=new Set();
const newSets=new Set(),changedStories=new Set();
const final=cells();
for (const story of Object.values(data.stories)) {
  const prior=before[story.uid];
  const folder=series[story.uid];
  const plain=JSON.parse(JSON.stringify(story));
  for (const phase of ['intro','outro']) {
    assert.equal(plain[phase].length,3,story.uid+' '+phase);
    for (const [i,card] of plain[phase].entries()){
      const previous=prior[phase][i].visual;
      const {set,tile}=card.visual;
      const plate=plates[set];
      assert.ok(plate && plate.cells[tile],story.uid+':'+phase+':'+i+' invalid cell');
      assert.ok(existsSync(new URL(plate.file,root)),plate.file);
      if(plates[previous.set].fullScene || previous.fullScene){
        assert.deepEqual(card.visual,previous);
        art++;
        complete.add(story.uid);
      }else if(folder){
        const index=i+(phase==='intro'?1:4);
        assert.equal(set,folder+index);
        assert.equal(tile,0);
        assert.equal(card.visual.fullScene,true);
        assert.equal(plate.fullScene,true);
        assert.equal(plate.cells[tile],card.title);
        assert.equal(card.visual.environment,card.title);
        assert.equal(plate.cols*plate.rows,1);
        assert.equal(plate.file,'assets/chroniques-'+folder+'/0'+index+'.png');
        seriesCounts[folder]++;
        const bytes=readFileSync(new URL(plate.file,root));
        assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
        const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
        assert.ok(width>=1672 && Math.abs(width*9/16-height)<=1,plate.file+' expected 16:9 landscape painting');
        newPaintings.add(createHash('sha256').update(bytes).digest('hex'));
        complete.add(story.uid);
      }else{
        assert.ok(!plate.fullScene && !card.visual.fullScene);
        compositions++;
        composed.add(story.uid);
        if(set!==previous.set||tile!==previous.tile){
          assert.equal(card.visual.environment,plate.cells[tile]);
          remapped++;
          changedStories.add(story.uid);
        }
        if(!originalSets.has(set)){
          newSets.add(set);
          premieres++;
        }
      }
      delete prior[phase][i].visual;
      delete card.visual;
    }
  }
  assert.deepEqual(plain,prior,story.uid+' changed beyond the art reference');
}
assert.equal(data.counts.stories,354);
assert.equal(art,486);
for(const [uid,folder] of Object.entries(series)){
  assert.equal(seriesCounts[folder],6,uid+' expected six scenes');
}
assert.equal(newPaintings.size,6*Object.keys(series).length,'no duplicate PNG across the illustrated stories');
assert.equal(complete.size,96);
assert.equal(composed.size,258);
assert.equal(complete.size+composed.size,data.counts.stories,'no partly illustrated stories');
const totalArt=art+newPaintings.size;
assert.equal(totalArt,576);
assert.equal(data.counts.fullScenePaintings,totalArt);
assert.equal(data.counts.fullSceneUses,totalArt);
assert.equal(data.counts.fullyPaintedStories,complete.size);
assert.equal(data.counts.partiallyPaintedStories,0);
assert.equal(compositions,1548);
assert.equal(data.counts.composedScenes,compositions);
assert.equal(totalArt+compositions,2124);
assert.equal(data.counts.usedArtCells,final.size);
assert.equal(data.counts.paintedEnvironments,148);
assert.equal(data.counts.availableArtCells,724);
assert.equal(newSets.size,18);
assert.equal(remapped,333);
assert.equal(changedStories.size,137);
assert.equal(premieres,157);
assert.equal(final.size,720);
const galleryOnly=Object.entries(plates).flatMap(([set,plate])=>plate.cells.map((_,tile)=>set+':'+tile))
  .filter(cell=>!final.has(cell)).sort();
assert.deepEqual(galleryOnly,['endings-desert58:3','endings-sea58:4','endings-war58:3','sea:4']);
const campbell=data.stories.core__campbell_mpo;
assert.equal(campbell.title,'Le premier véhicule');
assert.deepEqual([...campbell.intro,...campbell.outro].map(c=>c.title),
  ['La place près du volant','Les premières conditions','La route testée',
   'Le premier arrêt','Les passagers volontaires','La clé confiée']);
const pod=data.stories.npc53__mammal_pod_pw.outro[1];
assert.equal(pod.place,'Archive des enregistrements du pod');
assert.equal(pod.visual.set+':'+pod.visual.tile,'signals59:3');
const tower=data.stories.core__cunningham.outro[0];
assert.equal(tower.place,'Tour de transmission');
assert.equal(tower.visual.set+':'+tower.visual.tile,'resolutions58:4');
const reused=[...final].filter(x=>!initial.has(x)&&originalSets.has(x.split(':')[0]));
assert.ok(reused.length>=15);
assert.deepEqual([...data.stories.core__vamp_mgs4.intro,...data.stories.core__vamp_mgs4.outro].map(c=>c.visual.set),
  ['bassin1','bassin2','bassin3','bassin4','bassin5','bassin6']);
console.log(JSON.stringify({authoredStories:data.counts.stories,art:totalArt,historicalPaintings:art,
  seriesCounts,fullyPainted:complete.size,composedStories:composed.size,compositions,remapped,storiesRevised:changedStories.size,
  newEnvironments:newSets.size,panelsWithNewEnvironments:premieres,reusedExistingCells:reused.length,usedCells:final.size,galleryOnly}));
