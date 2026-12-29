import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const uid='oc__parallaxe';
const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const root=createContext({URL,console,setTimeout,clearTimeout});
root.window=root;
function install(name){runInContext(read('src/cqc-'+name+'.js'),root,{filename:name});}
for(const name of ['sprite-catalog','sprite-renderer','pass17-costumes','pass19-costume-request-data',
  'pass19-costumes','pass21-wardrobe-policy','pass19-native-origins','parallaxe-actions','parallaxe-maree',
  'parallaxe-static-costumes','parallaxe-ressac','original-fighters-reprise','pass19-roster-native'])install(name);
root.CQC_PASS21_WARDROBE_POLICY.install();
const renderer=root.CQC_COMBAT_SPRITES;
const actor=root.CQC_ORIGINAL_FIGHTERS.clone()[0];
const looks=['original',...root.CQC_PARALLAXE_STATIC_COSTUMES.ids,'ressac'];
for(const name of ['enchainement','enchainement-poses','meridien'])install(name);
const fx=root.CQC_MERIDIEN,book={profiles:{}};
assert.equal(fx.install(book,[actor]),true);
const profile=book.profiles[uid];
const select=(e,dir,pose)=>renderer.selectFrame(dir===e.facing?e:{...e,actions:e.oppositeActions},pose);
const key=({frame})=>[frame.file,frame.rect.join(',')].join(':');
function take(fin,a,side,t,options={},b=actor,rate=1){
  const scene={fin,duration:fin.duration*rate,frame:t*rate,winner:side};
  return fx.frame(scene,a,b,options);
}
const versus=read('modules/unified-versus-v055.html');
const archive=read('modules/finisher-archive-v053.html');
test('Méridien · the four routes belong to the optional profile only',()=>{
  const base={uid:'standard',family:'cqc',tone:'simulation',finishers:[]};
  const data={profiles:{standard:base}};
  const list=root.CQC_ORIGINAL_FIGHTERS.clone();
  const original=JSON.stringify(list);
  assert.equal(fx.install(data,[]),false);
  assert.equal(fx.install(data,[{...actor,source:'CORE'}]),false);
  assert.equal(fx.install(data,list),true);
  const old=data.profiles[uid];
  assert.equal(fx.install(data,list),false);
  assert.equal(data.profiles[uid],old);
  assert.equal(data.profiles.standard,base);
  assert.equal(data.fighterCount,2);assert.equal(data.finisherCount,4);
  assert.equal(JSON.stringify(list),original);
  assert.equal(profile.finishers.length,4);
  assert.deepEqual(Array.from(profile.finishers,f=>f.slot),['neutral','down','forward','back']);
  assert.equal(new Set(profile.finishers.map(f=>f.id)).size,4);
  for(const fin of profile.finishers){
    assert.equal(fin.canonical,false);
    assert.equal(fin.evidence,'original');
    assert.equal(fin.phases.length,4);
    assert.ok(Object.values(actor.combat.moves).some(m=>m.name===fin.sourceMoves[0]));
    assert.equal(fx.frame({fin:{...fin,id:'other'},duration:172,frame:13},actor,actor),null);
    assert.equal(fx.frame({fin,duration:fin.duration,frame:40},{uid:'standard'},actor),null);
  }
  assert.ok(versus.includes('if(originalModeReprise)window.CQC_MERIDIEN.install'));
  assert.ok(!versus.includes("finishSettings46.mode=originalModeReprise?'off'"));
  assert.ok(versus.includes("module:'finishers',query:{uid}"));
  const player=read('src/cqc-relecture.js');
  assert.ok(player.includes("module:own?'originalVersus':'unified'"));
  assert.ok(player.includes("query.get('uid')==='oc__parallaxe'"));
  assert.ok(archive.includes('src/cqc-relecture.js'));
  assert.equal(versus.split('src/cqc-meridien.js').length,2);
  assert.ok(read('index.html').includes("finishers:['uid']"));
  for(const html of [versus,archive]){
    for(const block of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(block[1]);
  }
});
function canvas(){
  const ink=[],stack=[];
  const c={globalAlpha:1,ink,save(){stack.push(this.globalAlpha);},
    restore(){assert.ok(stack.length);this.globalAlpha=stack.pop();},
    balanced(){assert.equal(stack.length,0);assert.equal(c.globalAlpha,1);}};
  for(const k of ['beginPath','stroke','fill','moveTo','lineTo','fillRect','ellipse','arc','createRadialGradient']){
    c[k]=(...a)=>{
      assert.ok(a.every(Number.isFinite));
      assert.ok(c.globalAlpha>=0&&c.globalAlpha<=1);
      ink.push([k,...a,c.globalAlpha]);
      if(k==='createRadialGradient')return {addColorStop(){}};
    };
  }
  return c;
}
test('Méridien · two facings and every outfit hold their weapon and release on the recorded tick',()=>{
  let steps=0;
  assert.equal(looks.length,9);
  for(const costume of looks)for(const side of [0,1]){
    const a={...actor,costume},dir=side?-1:1;
    const before=JSON.stringify(a),e=renderer.getPlayableEntry(uid,a);
    for(const fin of profile.finishers){
      const drawings=new Set(),poses=new Set();
      const labels=new Set();
      const snap=JSON.stringify(fin);
      const hit=[100,85,95,97][fin.index],land=[115,103,112,113][fin.index];
      for(let t=0;t<fin.duration;t++){
        const s=take(fin,a,side,t),p=select(e,dir,s.aPose),c=canvas();
        assert.equal(s.t,t);
        assert.equal(s.aPose.frame,t);assert.equal(s.vPose.frame,t);
        assert.equal(s.aPose.nativeSpriteMotion.worldX,s.ax);
        assert.equal(s.vPose.nativeSpriteMotion.worldX,s.vx);
        assert.notEqual(s.aPose.nativeSpriteMotion,s.vPose.nativeSpriteMotion);
        if(fin.index===2&&costume==='original'&&t>=89&&t<=96)
          assert.equal(key(p),key(select(e,dir,take(fin,a,side,86).aPose)));
        assert.equal(s.dir,dir);
        assert.ok((s.vx-s.ax)*dir>64);
        assert.equal(s.vy,568);
        assert.equal(s.land,land);
        assert.equal(s.age,t-hit);
        assert.equal(!!s.vPose.ko,t>=land);
        if(t===hit)assert.equal(s.vPose.hit,true);
        if(s.pad){
          assert.ok(s.pad.armed-s.pad.drop>=20);
          assert.equal(s.pad.contact,hit);
        }
        drawings.add(key(p));labels.add(s.label);
        poses.add(key(p)+'/'+s.ax);
        fx.behind(c,s);fx.draw(c,s);c.balanced();
        if(t===hit)assert.ok(c.ink.length>0);
        const quiet=take(fin,a,side,t,{reducedMotion:true},actor,1.18),muted=canvas();
        assert.equal(quiet.t,t);
        assert.equal(quiet.aPose.nativeSpriteMotion,undefined);
        assert.equal(quiet.vPose.nativeSpriteMotion,undefined);
        assert.equal(quiet.age,s.age);assert.equal(quiet.spray,false);
        fx.behind(muted,quiet);fx.draw(muted,quiet);muted.balanced();
        assert.equal(muted.ink.some(([name])=>name==='createRadialGradient'),false);
        if(fin.index===2){
          assert.ok(s.shot);
          assert.ok((s.shot.x-s.ax)*dir>90&&(s.contact-s.shot.x)*dir>0);
          assert.ok(s.shot.y>s.vy-270&&s.shot.y<s.vy-120);
          if(t===87){
            assert.equal(p.action,'shoot');
            assert.equal(s.shot.baked,costume==='original');
            if(s.shot.baked){
              assert.equal(p.index,2);
              for(const opt of [{reducedMotion:true},{noFlash:true}])
                assert.equal(select(e,dir,take(fin,a,side,t,opt).aPose).index,1);
            }else{
              const ref=e.nativeAttachments.sides[dir>0?'right':'left'].carbine;
              assert.equal(p.frame.sha256,ref.sourceSHA256);
              assert.deepEqual(p.frame.rect,ref.rect);
              const k=1.23*e.displayHeight/e.sourceFrameHeights[p.frame.file];
              assert.ok(Math.abs((s.shot.x-s.ax)/k/p.frame.rect[2]+p.frame.pivot[0]-ref.frameFraction[0])<1e-8);
              assert.ok(Math.abs((s.shot.y-s.vy)/k/p.frame.rect[3]+p.frame.pivot[1]-ref.frameFraction[1])<1e-8);
            }
          }
        }
        steps++;
      }
      assert.equal(labels.size,4);
      assert.ok(drawings.size>=11,costume+' '+fin.name+' '+drawings.size);
      assert.ok(poses.size>=11);
      assert.equal(JSON.stringify(fin),snap);
      for(const t of [land,hit,0,fin.duration-1,hit-1])
        assert.deepEqual(take(fin,a,side,t),take(fin,a,side,t,{},actor,1.18));
    }
    assert.equal(JSON.stringify(a),before);
  }
  assert.equal(steps,13104);
});
test('Méridien · the accents run once across multi-step paints in both timing modes',()=>{
  const text=read('src/cqc-bruitages.js');
  const hits=[100,85,95,97],falls=[115,103,112,113];
  for(const fin of profile.finishers)for(const winner of [0,1]){
    let baseline;
    for(const scale of [1,1.18])for(const step of [1,3,7,13]){
      const received=[],sc={winner,fin,duration:fin.duration*scale,frame:0};
      function hear(key,x,side,t,mode){
        assert.ok(text.includes(key+': [')||text.includes(key+':['),key);
        assert.equal(mode,'meridien');
        assert.equal(side,Number(x>640));
        received.push([key,t]);
      }
      let last=-1;
      for(let t=0;t<sc.duration;t+=step){
        sc.frame=t;last=fx.sound(sc,last,hear);
        assert.equal(fx.sound(sc,last,hear),last);
      }
      const times=received.map(row=>row[1]);
      assert.equal(times.length,new Set(times).size);
      assert.ok(times.includes(hits[fin.index])&&times.includes(falls[fin.index]));
      if(fin.index===2)assert.deepEqual(received.filter(r=>r[0]==='rifle'),[['rifle',87]]);
      if(!baseline)baseline=received;
      assert.deepEqual(received,baseline);
    }
    const silent=()=>assert.fail();
    assert.equal(fx.sound({fin:{...fin,id:'other'}},-1,silent),null);
    assert.equal(fx.sound({fin,frame:fin.duration,duration:fin.duration,winner},-1,silent),fin.duration-1);
  }
});
