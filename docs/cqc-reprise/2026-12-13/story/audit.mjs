import {readFileSync, existsSync} from 'node:fs';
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
const newSets=new Set(),changedStories=new Set();
const final=cells();
for (const story of Object.values(data.stories)) {
  const prior=before[story.uid];
  const plain=JSON.parse(JSON.stringify(story));
  for (const phase of ['intro','outro']) {
    for (const [i,card] of plain[phase].entries()){
      const previous=prior[phase][i].visual;
      const {set,tile}=card.visual;
      const plate=plates[set];
      assert.ok(plate && plate.cells[tile],story.uid+':'+phase+':'+i+' invalid cell');
      assert.ok(existsSync(new URL(plate.file,root)),plate.file);
      if(plates[previous.set].fullScene || previous.fullScene){
        assert.deepEqual(card.visual,previous);
        art++;
      }else{
        assert.ok(!plate.fullScene && !card.visual.fullScene);
        compositions++;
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
assert.equal(compositions,1638);
assert.equal(data.counts.usedArtCells,final.size);
assert.equal(data.counts.paintedEnvironments,148);
assert.equal(newSets.size,18);
assert.ok(remapped>=300);
const reused=[...final].filter(x=>!initial.has(x)&&originalSets.has(x.split(':')[0]));
assert.ok(reused.length>=15);
assert.deepEqual([...data.stories.core__vamp_mgs4.intro,...data.stories.core__vamp_mgs4.outro].map(c=>c.visual.set),
  ['bassin1','bassin2','bassin3','bassin4','bassin5','bassin6']);
console.log(JSON.stringify({authoredStories:data.counts.stories,art,compositions,remapped,storiesRevised:changedStories.size,
  newEnvironments:newSets.size,panelsWithNewEnvironments:premieres,reusedExistingCells:reused.length,usedCells:final.size}));
