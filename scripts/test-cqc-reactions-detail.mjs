import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const host=createContext({URL,Image:class {
  set src(url){this.naturalWidth=2048;this.naturalHeight=2048;this.onload();}
}});
for(const file of ['gestes','cadence','cadence-reperes','cadence-repos','envol','envol-reperes',
  'cadence-machine','cadence-machine-data','cadence-machine-native','choc','appuis','sprite-renderer']){
  runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+file+'.js',import.meta.url),'utf8'),host);
}
const {CQC_CHOC:C,CQC_COMBAT_SPRITES:S}=host;
S.configure({schema:'cqc.combat-sprites/1',entries:{}},{baseURL:'http://127.0.0.1/'});

// Each tuple pins a source, its active facing(s), the effective display
// height of the cell and the travel speed sent by the simulation. The
// renderer gets the real single-frame clip and its own registered rig.
const cells=[
  ["npc53__end_parrot_mgs3:original","af0fc4062925fbad51d5f3ce5ca2fd95ef52969e4bedf418632b9fbdfcc4080a",[20,32,307,247],[0.539088,0.991903],"assets/combat-sprites-pass18/npc53__end_parrot_mgs3/right-v1.png",75.0,1.2,[1],"jump"],
  ["npc53__end_parrot_mgs3:original","2c407af6020fda0a96640679a53f81c2af2e69bae9c9e4ead7ac7d9ba21e0a8e",[45,48,253,226],[0.671937,0.99115],"assets/combat-sprites-pass18/npc53__end_parrot_mgs3/left-v1.png",75.0,1.2,[-1],"jump"],
  ["npc53__malak_tpp:official--captive","27024889a49c92601481e9fb69847af0a6ab107816fdbfe8121cb39208a7bf2e",[66,79,351,402],[0.4928774928774929,0.9875621890547264],"assets/wardrobe-archive/releve-actions-1391.png",147.74358974359,1.12,[1,-1],"walk"],
  ["npc53__bb_acid2:oc-tuxedo-archive","3cda3f19bcb340ba60531f2e39c923b198646a051603fd4e5396537f2b9f6108",[597,591,347,344],[0.47262247838616717,0.9854651162790697],"assets/wardrobe-archive/releve-actions-1808.png",182.912386706949,0.98,[1,-1],"hit"],
  ["core__raging_raven:retro","033426c31b8a2d35d54ab942af8442a34bb88cbf64220939ef5dff08a0441a89",[592,557,343,427],[0.6326530612244898,0.9882903981264637],"assets/wardrobe-archive/releve-actions-416.png",234.038031319911,1,[1,-1],"hit"],
  ["core__raging_raven:survive","e875b5c826b6533c9e4368850c1855f3df41bb2688d7c6063f089ad895ae93ca",[571,523,389,471],[0.6349614395886889,0.9893842887473461],"assets/wardrobe-archive/releve-actions-414.png",246.044776119403,1,[1,-1],"hit"],
  ["core__raging_raven:zombie","08bd9e2a07bf8a5a32003ab3dcd3b714cd6ba0eb144c837073fd99297ef627bd",[576,523,354,477],[0.6214689265536724,0.989517819706499],"assets/wardrobe-archive/releve-actions-415.png",252.408207343412,1,[1,-1],"hit"],
  ["archive__ddog:original","d15d8f4ac096c83e4d5643e52dd3bf89d385a3818d607c59d3acd118e277de47",[23,33,299,280],[0.481605,0.992857],"assets/combat-sprites-pass18/archive__ddog/right-v1.png",145.0,1.18,[1],"jump"],
  ["completion__little_gray_mgs4:original","c9a49a31a93c3de1d79a6549febd0cfe1be1209525cde229f47fbee69965289f",[65,62,193,266],[0.430052,0.992481],"assets/combat-sprites-pass18/completion__little_gray_mgs4/right-v1.png",90.0,1,[1],"jump"],
  ["completion__little_gray_mgs4:original","8b96efbdba115340fa3363a954802315225e6728a823f2516f58afc7057dfd43",[73,30,217,279],[0.375576,0.992832],"assets/combat-sprites-pass18/completion__little_gray_mgs4/left-v1.png",90.0,1,[-1],"jump"]
];
function paint(fighter,face,units,p){
  let a=1,b=0,c=0,d=1,e=0,f=0;
  const stack=[],out=[];
  const canvas={
    save(){stack.push([a,b,c,d,e,f]);},
    restore(){[a,b,c,d,e,f]=stack.pop();},
    getTransform(){return {a,b,c,d,e,f};},
    setTransform(m){({a,b,c,d,e,f}=m);},
    translate(x,y){e+=a*x+c*y;f+=b*x+d*y;},
    scale(x,y){a*=x;b*=x;c*=y;d*=y;},
    rotate(t){
      const x=Math.cos(t),y=Math.sin(t);
      [a,b,c,d]=[a*x+c*y,b*x+d*y,c*x-a*y,d*x-b*y];
    },
    rect(){},clip(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},arc(){},
    drawImage(image,sx,sy,sw,sh,x,y,w,h){out.push(e+a*x+c*y,f+b*x+d*y,a*w,b*w,c*h,d*h);}
  };
  assert.ok(S.draw(canvas,fighter,0,0,face,units,p));
  assert.equal(stack.length,0);
  assert.ok(out.length>=6&&out.every(Number.isFinite));
  return out;
}
function count(frames,resolution){
  const values=new Set();
  let hold=0,stuck=0,last;
  for(const sample of frames){
    const value=sample.map(v=>Math.round(v*resolution)).join(',');
    if(value===last)hold++;
    else hold=1;
    last=value;
    stuck=Math.max(stuck,hold);
    values.add(value);
  }
  return [values.size,stuck];
}
test('A tucked knee, a short neck and a single saddle do not stick for five frames',()=>{
  let airborne=0,launched=0;
  for(const [name,sha256,rect,pivot,file,height,speed,faces,action]of cells){
    const [uid,costume]=name.split(':');
    const f={uid,costume},frame=Object.freeze({sha256,rect,pivot,file});
    const clip={fps:10,loop:true,frames:[frame]};
    const entry={uid,displayHeight:height,facing:faces[0],mirror:true,actions:{idle:clip,[action]:clip}};
    host.CQC_ZOMBIE_ARCHIVE={optionFor:()=>({sprite:entry}),supplement:()=>entry};
    const walk=action==='walk',jump=action!=='hit';
    if(walk)assert.ok(S.hasStride(f,frame));
    const steps=jump?Array.from({length:33},(_,i)=>({jump:true,airSpeed:12.6,airVelocity:.72*(1+i)-12.6})):
      C.study('lift').frames;
    for(const face of faces)for(const d of walk?[0,1,-1]:[+jump]){
      const track=source=>steps.map((sample,i)=>{
        const motion={worldX:650,source,nativeWorldScale:1.12,velocityX:d*face*4.4*speed};
        const pose={...sample,nativeSpriteMotion:motion,frame:i,time:i/60,worldScaleApplied:true};
        if(sample.impact)pose.impact={...sample.impact,face,side:-1};
        return paint(f,face,1.12,pose);
      });
      const duel=track('engine-versus-owner');
      assert.deepEqual(duel,track('codex'));
      const [exact,hold]=count(duel,2048),[fine,still]=count(duel,16);
      const note=[name,face,d,exact,hold,fine,still].join(' ');
      assert.equal(exact,jump?19:16,note);
      assert.ok(fine>=(jump?18:16)&&still<=3&&hold<=3,note);
      if(jump)airborne++;else launched++;
    }
  }
  assert.equal(airborne,11);
  assert.equal(launched,8);
});
