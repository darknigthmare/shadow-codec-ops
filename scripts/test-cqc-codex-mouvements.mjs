import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const asset=name=>readFileSync(new URL('../public/cqc/'+name,import.meta.url),'utf8');
const read=name=>asset('src/cqc-'+name+'.js');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,`${x} ≠ ${y}`);

// Observe the transform seen by drawFitted. Use the actual viewer and
// reaction timelines, replacing only the DOM and bitmap painters.
function viewer(calibrated=true){
  const media={matches:false};
  const stack=[],identity=[1,0,0,1,0,0];
  let matrix=identity,paint;
  const c={
    clearRect(){assert.equal(stack.length,0);},
    save(){stack.push(matrix);},restore(){matrix=stack.pop();},
    setTransform(...args){matrix=args;}
  };
  const element={getContext:()=>c,addEventListener(){},setAttribute(){},dataset:{},
    children:[],querySelector(){return this;},hidden:true};
  const document={getElementById:()=>({...element}),createElement:()=>({...element}),addEventListener(){}};
  const draw=(_c,_model,box,face,pose)=>{paint={matrix,box,face,pose};return true;};
  const r=vm.createContext({document,matchMedia:()=>media,
    CQC_COMBAT_SPRITES:{strideEnabled:()=>true,drawFitted:draw},
    CQC_PASS18_MACHINES:{drawFitted:draw},CQC_NATIVE_WARDROBE:{known:()=>false},
    CQC_CADENCE:{}
  });
  r.window=r;
  for(const name of ['gestes','garde','choc','codex-cadrages',...(calibrated?['codex-mouvements']:[])])
    vm.runInContext(read(name),r,{filename:name});
  const code=read('codex-tenues');
  const end=code.lastIndexOf('})();');
  assert.ok(end>0);
  vm.runInContext(code.slice(0,end)+`
    window.enter=(uid,costume,speed,machine)=>{
      runtime=window;ready=true;rig=machine;
      const strike={startup:5,active:3,recovery:7,kind:'melee'};
      fighter={uid,costume,speed,combat:{moves:{super:strike,specialBack:strike}}};
      fitStudy(uid,costume);
    };
    window.paint=(f,t,way,mode,frames,slot)=>{
      face=f;direction=way;flight=mode==='jump';studyAction=frames;move.value=slot;
      gait={ticks:36,articulated:mode==='stride'};
      heldTick=flight||mode==='walk'||mode==='stride'?0:null;
      render(t);
    };
  `+code.slice(end),r,{filename:'codex-tenues'});
  return {
    r,media,
    choose(key,speed=1,machine=false){
      const [uid,costume='original']=key.split(':');
      r.enter(uid,costume,speed,machine);
    },
    sample(face,t,direction,mode,frames=null,slot='idle'){
      paint=null;r.paint(face,t,direction,mode,frames,slot);
      assert.ok(paint);assert.equal(stack.length,0);assert.equal(matrix,identity);
      return paint;
    }
  };
}
function expected(sample,lens,dx=0,dy=0){
  const [k,x,y]=lens,[a,b,c,d,e,f]=sample.matrix;
  assert.equal(b,0);assert.equal(c,0);
  near(a,k);near(d,k);
  near(e,420*(1-k)+sample.face*x+dx);near(f,390*(1-k)+y+dy);
}
test('Both views use one stable frame for every trajectory of each calibrated silhouette',()=>{
  const v=viewer(),r=v.r,views=r.CQC_CODEX_MOUVEMENTS;
  const html=asset('modules/roster-command-v053.html');
  const include='src/cqc-codex-mouvements.js';
  assert.equal(html.split(include).length,2);
  assert.ok(html.indexOf(include)<html.indexOf('src/cqc-codex-tenues.js'));
  assert.deepEqual(Object.keys(views).filter(k=>!k.includes(':')).sort(),Object.keys(r.CQC_GESTES).sort());
  const frames=r.CQC_CHOC.study('power').frames;
  for(const [key,pair] of Object.entries(views)){
    const [uid]=key.split(':');assert.ok(r.CQC_GESTES[uid]);
    assert.equal(pair.length,2);
    for(const lens of pair){
      assert.equal(lens.length,3);assert.ok(lens.every(Number.isFinite));
      assert.ok(lens[0]>0&&lens[0]<2&&Math.abs(lens[1])<=105,key);
    }
    const [reaction,air]=pair;
    v.choose(key.includes(':')?key:key+':unlisted',1.35);
    for(const face of [-1,1]){
      expected(v.sample(face,2,0,'reaction',frames),reaction);
      for(const d of [-1,0,1])for(const t of [0,17,34]){
        const sample=v.sample(face,t,d,'jump',frames);
        const vx=face*d*4.4*1.2;
        expected(sample,air,(t-17)*vx*1.23,-.36*t*(34-t)*1.23);
        assert.equal(sample.pose.jump,t>0&&t<34);
        near(sample.pose.nativeSpriteMotion.worldX,420+t*vx);
      }
    }
  }
});
test('Switching tabs, changing side and reducing motion cannot move the reaction camera',()=>{
  const v=viewer(),r=v.r;
  const reels=['cover','brace','duck','break','high','low','power','blade','round','shock','lift','throw']
    .map(name=>r.CQC_CHOC.study(name).frames);
  for(const [key,machine] of [['roster50__boris_mgr:original',false],['roster50__courtney_mgr:original',false],['core__khamsin:original',true]]){
    const table=r.CQC_CODEX_MOUVEMENTS;
    const [reaction,air]=table[key]||table[key.split(':')[0]];
    v.choose(key,.5,machine);
    for(const quiet of [false,true])for(const face of [-1,1]){
      v.media.matches=quiet;
      for(const frames of reels)for(let t=frames.length-1;t>=0;t--){
        const p=v.sample(face,t,0,'reaction',frames);
        expected(p,reaction);
        if(quiet){assert.equal(p.pose.impact,undefined);assert.equal(p.pose.defense,undefined);}
      }
      for(const d of [-1,0,1])for(let t=34;t>=0;t--)
        expected(v.sample(face,t,d,'jump',reels[1]),air,(t-17)*face*d*4.4*.78*1.23,-.36*t*(34-t)*1.23);
      expected(v.sample(face,9,0,'walk',reels[1]),r.CQC_CODEX_CADRAGES[key]||[1,0,0]);
      expected(v.sample(face,9,0,'stride',reels[1]),[1,0,0]);
    }
  }
});
test('A missing camera list keeps the broad recoils visible and the original jump intact',()=>{
  const v=viewer(false),r=v.r,frames=r.CQC_CHOC.study('break').frames;
  // Uncropped alpha envelopes from both directions in the 840 x 780
  // viewer. Coordinates are relative to its centre, facing right.
  const bounds={
    'roster50__boris_mgr:original':[-420,-232,412,268],
    'roster50__courtney_mgr:original':[-364,-260,228,288],
    'completion44__gru_heavy_44:original':[-432,-180,312,288],
    'core__teliko:cyborg':[-384,-248,288,288],
    'core__fortune:cyborg':[-372,-252,352,276],
    'core__bigboss_mg1:oc-metalgear-archive':[-412,-276,268,288],
    'core__owl:original':[-308,-264,476,288],
    'pass19__stun_box_pw:oc-metalgear-archive':[-340,-280,284,288]
  };
  const model=viewer();
  for(const [key,[l,t,x,y]] of Object.entries(bounds)){
    v.choose(key);
    model.choose(key);
    for(const face of [-1,1]){
      for(const source of [v,model]){
        const {matrix:[k,,,s,dx,dy]}=source.sample(face,5,0,'reaction',frames);
        const shift=face*(dx-420*(1-k)),lift=dy-390*(1-s);
        const margin=Math.min(420+k*l+shift,420-k*x-shift,390+s*t+lift,390-s*y-lift);
        assert.ok(margin>=(source===model?42:24),key);
      }
      const [z,a,b]=r.CQC_CODEX_CADRAGES[key]||[1,0,0];
      expected(v.sample(face,17,1,'jump'),[.69*z,.69*a,.69*b+65],0,-.36*17*17*1.23);
    }
  }
});
test('The two independently shifted commands keep their own scale and reach',()=>{
  const v=viewer(),r=v.r;
  for(const [key,slot,shift] of [['completion__little_gray_mgs4:original','specialBack',38],['core__fox:official--visiere-ouverte','super',-20]]){
    v.choose(key);
    const [k,x,y]=r.CQC_CODEX_CADRAGES[key]||[1,0,0];
    for(const face of [-1,1])for(const t of [0,5,12])
      expected(v.sample(face,t,0,'action',null,slot),[k,x+shift,y]);
  }
});

test('Comparable outfits keep a common baseline and both ages retain their stature',()=>{
  const {CQC_CODEX_MOUVEMENTS:table}=viewer().r;
  const pair=key=>table[key]||table[key.split(':')[0]];
  for(const [uid,looks] of [
    ['core__meryl_mgs4',['original','official--wedding-dress','retro','tuxedo']],
    ['core__raiden',['original','mgr-combat-visor-closed','white-armor']]
  ]){
    const base=pair(uid+':original');
    for(const id of looks)for(const mode of [0,1]){
      const [k,,y]=pair(uid+':'+id)[mode];
      assert.equal(k,base[mode][0]);assert.equal(y,base[mode][2]);
    }
  }
  // Standing heights from previewGeometry, followed by the world scale.
  for(const [young,older] of [
    [['roster50__sunny_mgs4',524.12,145],['roster50__sunny_mgr',541.32,178.90]],
    [['core__meryl_mgs1',525.55,211.54],['core__meryl_mgs4',372.90,230]]
  ]){
    for(const mode of [0,1]){
      const displayed=([uid,h])=>pair(uid+':original')[mode][0]*h;
      const ratio=displayed(older)/displayed(young);
      assert.ok(ratio>1&&Math.abs(ratio-older[2]/young[2])<.025,older[0]);
    }
  }
});

test('Twin views and different ages keep a common unit and a stable floor',()=>{
  const {CQC_CODEX_MOUVEMENTS:table}=viewer().r;
  // [uid, standingHeight, floor, staturePixels] from previewGeometry.
  // Some releases have very broad silhouettes despite a similar stature.
  const families=[
    [['core__raven',483.0751,676.9487,253.8462],['roster51__raven_tts',339.9968,678.3465,253.8462]],
    [['core__boss',524.221,670.9755,220],['roster51__boss_delta',304.758,671.8352,220]],
    [['core__old_snake',536.4742,674.2777,217.5824],['npc53__old_snake_mpo_plus',344.8801,679.8268,217.5824]],
    [['core__raiden',475.5488,673.4481,220],['core__raiden_mgs4',476.6597,676.5556,230]],
    [['archive__chico_pw',548.8372,676.7674,150],['npc53__chico_gz',548.8372,676.7674,165]]
  ];
  for(const duo of families)for(const mode of [0,1]){
    const [a,b]=duo.map(([uid,h,floor,pixels])=>{
      const [k,,y]=(table[uid+':original']||table[uid])[mode];
      return {unit:k*h/pixels,ground:390+(floor-390)*k+y};
    });
    assert.ok(Math.abs(a.unit/b.unit-1)<.005,duo[0][0]);
    assert.ok(Math.abs(a.ground-b.ground)<1.6,duo[0][0]);
  }
});

test('The rotor and raised axe cannot change apparent stature when the view is flipped',()=>{
  const v=viewer(),r=v.r;
  const rigs=r.CQC_PASS18_MACHINES;
  rigs.physical=(_,face)=>face;
  const frames=r.CQC_CHOC.study('break').frames;
  // Neutral widths and heights of the two supplied assemblies.
  for(const [uid,right,left] of [
    ['core__khamsin',[692.11745,462.47632],[751.11152,429.53495]],
    ['pass19__hammerhead_mgr',[628.8,293.72],[520.56,312.52]]
  ]){
    const bounds=face=>face>0?right:left;
    rigs.bounds=face=>({width:bounds(face)[0],height:bounds(face)[1]});
    v.choose(uid,1,true);
    const expectedHeight=712*Math.min(right[1]/right[0],left[1]/left[0]);
    for(const mode of ['reaction','jump']){
      for(const face of [-1,1]){
        const {box}=v.sample(face,2,0,mode,frames);
        const [w,h]=bounds(face),pad=2*box.padding;
        near(box.y+box.height/2,390);
        near(Math.min((box.width-pad)/w,(box.height-pad)/h)*h,expectedHeight);
      }
    }
    for(const face of [-1,1]){
      const {box}=v.sample(face,5,0,'action',null,'super');
      assert.equal(box.y,0);assert.equal(box.height,780);
    }
  }
});

test('Double Tripod lands on its original support in the trench coat',()=>{
  const uid='pass19__dwarf_gekko_humanoid_mgr';
  for(const calibrated of [false,true]){
    const v=viewer(calibrated);
    for(const key of [uid+':trenchcoat',uid+':original','core__snake:trenchcoat']){
      v.choose(key);
      for(const face of [-1,1])for(const d of [-1,0,1])for(let t=34;t>=0;t--){
        const {pose}=v.sample(face,t,d,'jump');
        const landing=t===34&&key===uid+':trenchcoat';
        near(pose.actionTime,landing?0:t/60);
        near(pose.time,t/60);
        assert.equal(pose.frame,t);
        assert.equal(pose.action,t===0||t===34?'idle':'jump');
        near(pose.nativeSpriteMotion.worldX,420+t*face*d*4.4);
      }
    }
  }
});
