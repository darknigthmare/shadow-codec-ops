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
const amanda='core__amanda_pw';
const newPaintings=new Set(), complete=new Set();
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
        complete.add(story.uid);
      }else if(story.uid===amanda){
        const index=i+(phase==='intro'?1:4);
        assert.equal(set,'amanda'+index);
        assert.equal(tile,0);
        assert.equal(card.visual.fullScene,true);
        assert.equal(plate.fullScene,true);
        assert.equal(plate.cols*plate.rows,1);
        assert.equal(plate.file,'assets/chroniques-amanda/0'+index+'.png');
        const bytes=readFileSync(new URL(plate.file,root));
        assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
        assert.ok(bytes.readUInt32BE(16)>bytes.readUInt32BE(20),'landscape format');
        newPaintings.add(createHash('sha256').update(bytes).digest('hex'));
        complete.add(story.uid);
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
assert.equal(newPaintings.size,6,'six distinct illustrations for Amanda');
assert.equal(complete.size,82);
const totalArt=art+newPaintings.size;
assert.equal(data.counts.fullScenePaintings,totalArt);
assert.equal(data.counts.fullSceneUses,totalArt);
assert.equal(data.counts.fullyPaintedStories,complete.size);
assert.equal(data.counts.partiallyPaintedStories,0);
assert.equal(compositions,1632);
assert.equal(data.counts.composedScenes,compositions);
assert.equal(totalArt+compositions,2124);
assert.equal(data.counts.usedArtCells,final.size);
assert.equal(data.counts.paintedEnvironments,148);
assert.equal(newSets.size,18);
assert.ok(remapped>=312);
assert.equal(final.size,637);
const tower=data.stories.core__cunningham.outro[0];
assert.equal(tower.place,'Tour de transmission');
assert.equal(tower.visual.set+':'+tower.visual.tile,'resolutions58:4');
const reused=[...final].filter(x=>!initial.has(x)&&originalSets.has(x.split(':')[0]));
assert.ok(reused.length>=15);
assert.deepEqual([...data.stories.core__vamp_mgs4.intro,...data.stories.core__vamp_mgs4.outro].map(c=>c.visual.set),
  ['bassin1','bassin2','bassin3','bassin4','bassin5','bassin6']);
console.log(JSON.stringify({authoredStories:data.counts.stories,art:totalArt,historicalPaintings:art,
  amandaPaintings:newPaintings.size,fullyPainted:complete.size,compositions,remapped,storiesRevised:changedStories.size,
  newEnvironments:newSets.size,panelsWithNewEnvironments:premieres,reusedExistingCells:reused.length,usedCells:final.size}));
