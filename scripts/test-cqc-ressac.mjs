import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const uid='oc__parallaxe',id='ressac';
const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url));
const root=createContext({URL,console,setTimeout,clearTimeout});
function install(name){runInContext(read('src/cqc-'+name+'.js').toString(),root,{filename:name});}
for(const name of ['sprite-catalog','sprite-renderer','pass17-costumes','pass19-costume-request-data',
  'pass19-costumes','pass21-wardrobe-policy','pass19-native-origins','parallaxe-static-costumes'])install(name);
root.CQC_PASS21_WARDROBE_POLICY.install();
const renderer=root.CQC_COMBAT_SPRITES,plain=renderer.getEntry(uid);
install('parallaxe-ressac');
const f={uid,costume:id},entry=renderer.getEntry(uid,f);
test('The sea trials suit registers once in both games and keeps the original fighter intact',()=>{
  install('parallaxe-ressac');
  for(const name of ['unified-versus-v055','core-v032']){
    const html=read('modules/'+name+'.html').toString();
    assert.equal(html.split('src/cqc-parallaxe-ressac.js').length,2);
  }
  assert.equal(root.CQC_PASS19_COSTUMES.selectable(uid,id),true);
  assert.equal(root.CQC_PASS19_COSTUMES.selectable('core__snake',id),false);
  assert.equal(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.length,9);
  assert.equal(renderer.getEntry(uid),plain);
  assert.equal(entry.coverage,'action-frames');assert.equal(entry.mirror,false);
  assert.equal(entry.displayHeight,230);
  assert.equal(renderer.validateCostumeEntry(uid,entry),true);
});
test('Every unique authored cell has an independent rectangle in a verified transparent PNG',()=>{
  const files=new Map(),seen=new Set();
  for(const region of entry.nativeDirectionRegions.regions){
    const {file,sha256,rect:[x,y,w,h]}=region;
    if(!files.has(file)){
      const buffer=read(file);
      assert.equal(createHash('sha256').update(buffer).digest('hex'),sha256);
      assert.equal(buffer[25],6);
      files.set(file,[buffer.readUInt32BE(16),buffer.readUInt32BE(20)]);
    }
    const [width,height]=files.get(file);
    assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,file);
    const key=[file,x,y].join('/');
    assert.ok(!seen.has(key));seen.add(key);
  }
  assert.equal(seen.size,38);
});
test('Ten moves per side use the intended contact, aim and instrument cells',()=>{
  for(const [face,actions] of [[1,entry.actions],[-1,entry.oppositeActions]]){
    assert.equal(Object.keys(entry.actionMap).length,10);
    for(const [slot,action] of Object.entries(entry.actionMap)){
      for(const [tick,phase] of ['startup','active','recovery'].entries()){
        const selection=renderer.selectFrame({...entry,actions},{attackPhase:phase,animationActive:true,moveSlot:slot});
        assert.deepEqual(selection.frame.rect,actions[action].frames[tick].rect,slot+' '+phase);
      }
    }
    const m={slot:'specialForward',kind:'projectile',tag:'ballistic'};
    const origin=root.CQC_PASS19_NATIVE_ORIGINS.projectile({f,face},m);
    assert.equal(origin.sourceFile,'assets/ressac/balise.png');
    assert.ok(Math.abs(origin.forward-(face===1?219:218)*230/495)<.001);
    assert.ok(Math.abs(origin.height-397.5*230/495)<.001);
    assert.equal(origin.worldScaleApplied,false);
    assert.equal(root.CQC_PASS19_NATIVE_ORIGINS.projectile({f,face},{slot:'special',kind:'trap'}),null);
  }
});
