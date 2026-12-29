import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const host=createContext({});
for(const file of ['gestes','cadence','cadence-reperes','cadence-repos','envol','envol-reperes',
  'cadence-machine','cadence-machine-data','cadence-machine-native','pass35-pw-box-articulation','choc']){
  runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+file+'.js',import.meta.url),'utf8'),host);
}
const {CQC_CHOC:impact,CQC_CADENCE:cadence,CQC_ENVOL:air,CQC_PASS35_PW_BOX_ARTICULATION:boxes}=host;

// Inputs include a planted cane, a free hull, a lens, the pressure under
// two cartons, an air cell without a neck and an ordinary cloth belt.
const witnesses=[
  ["roster50__naomi_mgs1","jump","76b05a22a984dd11a24653a7178d7812dccb1165202d8b4d8b8494244e4123ea",[61,435,180,254],[0.50833333,0.99212598],"assets/combat-costumes-pass21/roster50__naomi_mgs1/tuxedo/right-v1.png"],
  ["npc53__mammal_pod_pw","hit","86101287a5b51322cc8124f2832611d89c9ad894ecfa67d639e599f256994439",[540,515,444,459],[0.509009009009009,0.9869281045751634],"assets/wardrobe-archive/releve-actions-1142.png"],
  ["pass19__box_tank_stun_pw","hit","438ec76283d18e490f9178814d8d0ac5134b3ddc2ceaee4d607fd68160281219",[882,38,603,489],[0.451078,0.99591],"assets/combat-sprites-pass20-boxes/box-tank-pw/right-recovery-v1.png"],
  ["pass19__assassin_box_pw","hit","e1d11c273ab0b2fa5fb7c803cdfc9da4ae01a3d251b0c64af4237b3a071d2b9d",[361,852,319,247],[0.590909,0.991903],"assets/combat-sprites-pass19-boxes/pass19__assassin_box_pw/right-v1.png"],
  ["pass19__slider_mgr","hit","b030ba74a04f14cab54e07c04dfbd8446bbdc0791ea878beca996bb7dfc01279",[546,622,442,303],[0.5,0.9834983498349835],"assets/wardrobe-archive/releve-actions-1119.png"],
  ["pass19__hammerhead_mgr","hit","46b4ce209ef3f20a7a634147c89742fa0393abfafc34f45e018cd67397c1a5c4",[539,580,449,304],[0.5011135857461024,0.9802631578947368],"assets/wardrobe-archive/releve-actions-1116.png"],
  ["roster50__kaz_mgsv","hit","e0703dd4db7d0aae99eb03794f1dbe7cdd481244fc5ab6f09baca5e0c632a684",[560,579,399,385],[0.6140350877192983,0.987012987012987],"assets/wardrobe-archive/releve-actions-1979.png"],
  ["core__volgin","hit","edcbca3ae907bdebd2d95f5dcf37d9452834bd67c28ffb192c36128ca18e301e",[371,997,221,247],[0.64027149,0.99190283],"assets/combat-costumes-pass21/core__volgin/tuxedo/right-v1.png"],
  ["core__blade_wolf","jump","8cbfa7eacc3abfb8dc6d8989b5071b7ba25968b9c3337c14d8d9b266b2555e53",[363,782,285,284],[0.5754385964912281,0.9788732394366197],"assets/combat-sprites/core__blade_wolf/b-right-v1.png"],
  ["core__solidus","jump","f0234ea8236b382486954e089764f77764153083cfcb77196181eb1bc1cf8e61",[776,695,407,253],[0.4360430606436995,0.9802371541501976],"assets/combat-sprites/core__solidus/a-right-v1.png"]
];
function longest(values){
  let run=0,n=0,last;
  for(const item of values){
    n=item===last?n+1:1;
    run=Math.max(run,n);
    last=item;
  }
  return run;
}
function handle(uid,frame,pose,kind){
  const marks=[];
  let stack=0;
  const c={
    save(){stack++;},restore(){stack--;},
    translate(x,y){marks.push(x,y);},rotate(r){marks.push(r);},
    clip(){},arc(){},beginPath(){},closePath(){},rect(){},moveTo(){},lineTo(){},scale(){},
    drawImage(){marks.push(901);}
  };
  if(kind==='jump'){
    const sample=air.sample(uid,pose,1);
    assert.ok(air.paint(c,frame,{},1,pose,sample));
  }else if(boxes.owns(uid,frame)){
    assert.ok(boxes.drawSourceParts(c,{entry:{uid},image:{},frame,pose,factor:1,requested:'hit',cadence}));
    assert.equal(boxes.weaponPoint(uid,frame,pose),null);
  }else if(pose.impact.age>0){
    assert.ok(cadence.draw(c,{uid,facing:1},{frame},{},1,pose));
  }
  assert.equal(stack,0);
  assert.ok(marks.every(Number.isFinite));
  return marks.map(x=>Math.round(x*2048)).join(',');
}

test('Joint stops retain their peaks and admit a distinct stroke before and after the peak',()=>{
  for(const [limit,peak]of [[4.5,6.1],[7,10.4],[.012,.07],[.021,.12],[5,4.9]]){
    for(const dir of [-1,1]){
      const z=Array.from({length:151},(_,i)=>dir*impact.cushion(dir*peak*i/150,peak,limit));
      assert.ok(z.every((n,i)=>n>=0&&n<=limit&&(!i||n>z[i-1])));
      assert.ok(Math.abs(z.at(-1)-Math.min(limit,peak))<1e-8);
      assert.equal(impact.cushion(dir*limit/2,peak,limit),dir*limit/2);
    }
  }
});

test('Single drawings never freeze at the top or during sustained knockback',()=>{
  for(const [uid,action,sha256,rect,pivot,file]of witnesses){
    const frame=Object.freeze({sha256,rect,pivot,file});
    const cases=action==='jump'?[-4.5,0,4.5]:['power','lift','high','break','round'];
    for(const item of cases){
      const samples=action==='jump'?
        Array.from({length:33},(_,i)=>({jump:true,airSpeed:12.6,airVelocity:.72*(1+i)-12.6})):
        impact.study(item).frames;
      const path=source=>samples.map(p=>handle(uid,frame,Object.freeze({...p,
        nativeSpriteMotion:{source,velocityX:action==='jump'?item:0}}),action));
      const motions=path('engine-versus-owner');
      assert.deepEqual(motions,path('codex'));
      const run=longest(motions);
      assert.ok(run<=4,uid+' / '+item+' / '+run);
      if(action==='jump')assert.equal(new Set(motions).size,19);
      else assert.ok(new Set(motions).size>=10);
    }
  }
});

test('Core clocks and locked frames retain their source response',()=>{
  for(const [uid]of witnesses){
    const actor=cadence.actor(uid);
    for(const q of impact.study('power').frames){
      const pose={...q,nativeSpriteMotion:{source:'engine-core-owner'}};
      assert.deepEqual(cadence.score(uid,pose,null,'roll'),impact.score(actor,q.impact,'roll'));
      for(const quiet of [{ko:true},{getup:true},{motion:false},{reducedMotion:true}]){
        assert.equal(cadence.score(uid,{...pose,...quiet}),null);
      }
    }
  }
});
