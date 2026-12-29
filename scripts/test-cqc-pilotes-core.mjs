import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import test from 'node:test';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html');
const part=(source,from,to)=>{
  const a=source.indexOf(from),b=source.indexOf(to,a+1);
  assert.ok(a>=0&&b>a,from);
  return source.slice(a,b);
};
const acid=part(core,'<script id="acid31-script">','</script>');
const mgr=part(core,'<script id="mgr32-script">','</script>');

function bench(section){
  const media={matches:false};
  const h=createContext({URL,matchMedia:()=>media});
  h.window=h;
  // Real registrations and both directional atlases. Only pixel access is stubbed.
  for(const name of ['pass16-sprite-catalog','pass18-sprite-catalog','sprite-renderer',
    'pass27-arsenal-player-catalog','pass31-raiden-r00','arsenal-gestes','pass27-arsenal-native-player']){
    runInContext(read('src/cqc-'+name+'.js'),h,{filename:name+'.js'});
  }
  const renderer=h.CQC_COMBAT_SPRITES;
  const stack=[],samples=[];
  const ctx={angle:0,ratio:1,globalAlpha:1,
    save(){stack.push([this.angle,this.ratio,this.globalAlpha]);},
    restore(){assert.ok(stack.length);[this.angle,this.ratio,this.globalAlpha]=stack.pop();},
    clip(){},beginPath(){},rect(...a){assert.ok(a.every(Number.isFinite));},
    closePath(){},lineTo(){},moveTo(){},translate(...a){assert.ok(a.every(Number.isFinite));},
    scale(x,y){assert.ok(x>0);assert.equal(x,y);this.ratio*=x;},
    rotate(a){assert.ok(Number.isFinite(a));this.angle+=a;}};
  renderer.previewGeometry=()=>({scale:1,standingHeight:200,x:100,bodyX:100,y:200,floor:200});
  renderer.status=()=>({ready:true});
  renderer.draw=(c,f,x,y,face,scale,pose)=>{
    const entry=renderer.getEntry(f.uid,f);
    const directional=face===entry.facing?entry:{...entry,actions:entry.oppositeActions};
    const {action,frame,index}=renderer.selectFrame(directional,pose);
    samples.push({action,index,file:frame.file,uid:f.uid,costume:f.costume,x,y,face,
      scale:c.ratio*scale,alpha:c.globalAlpha,turn:c.angle});
    return true;
  };
  Object.assign(h,{ctx,running:true,CQC_MACHINES_ALERTES:{reduced:()=>media.matches},
    bossTarget:()=>({x:900}),bossPoint:()=>({x:930})});
  if(section===acid){
    runInContext(part(acid,'const defs=','let selectedBoss')+
      part(acid,'const pilot=','function drawBackground()'),h);
  }else{
    runInContext(part(mgr,'window.CQC_PASS31_RAIDEN_R00?.install();','function retainNativePilot(')+
      part(mgr,'function nativePilotPose()','function nativePilotStatus()')+
      part(mgr,'function drawPlayer()','function draw(){'),h);
  }
  function draw(s,t,quiet=false){
    h.selectedBoss=s.boss;h.state=s;s.t=s.startedAt-t/60;media.matches=quiet;samples.length=0;
    const before=JSON.stringify(s);
    h.drawPlayer();
    assert.equal(JSON.stringify(s),before);
    assert.deepEqual([stack.length,ctx.angle,ctx.ratio,ctx.globalAlpha],[0,0,1,1]);
    assert.ok(samples.length);
    return samples.slice();
  }
  return draw;
}

test('Core charge les opérateurs avant les deux panneaux et attend les dessins avant le départ',()=>{
  let end=-1;
  for(const id of ['cqc-pass27-arsenal-player-catalog.js','cqc-arsenal-gestes.js',
    'cqc-pass27-arsenal-native-player.js','id="acid31-script"','id="mgr32-script"']){
    const i=core.indexOf(id);
    assert.ok(i>end,id);
    assert.equal(i,core.lastIndexOf(id),id);
    end=i;
  }
  const layers=['acid31-root','mgr32-root'].map(id=>Number(core.split('#'+id+'{')[1].match(/z-index:(\d+)/)[1]));
  for(const name of ['pass18-vfx-bridge','pass27-arsenal-native-player','pass18-machine-bridge']){
    const z=Number(read('src/cqc-'+name+'.js').match(/z-index:(\d+)/)[1]);
    assert.ok(layers.every(n=>n<z),'dialogue inaccessible '+name);
  }
  assert.match(part(mgr,'function start(id=selectedBoss){','function stop(){'),/selectedBoss=id;[\s\S]*deferNativePilotLaunch/);
  const start=part(acid,'function start(){','function stop(){');
  assert.match(start,/deferLaunch\([\s\S]*resetState\(\)[\s\S]*panel.start\(state\)/);
  assert.match(start,/chaioth'\?'snake_acid2':'snake_acid'/);
  assert.doesNotMatch(part(acid,'function drawPlayer(){','function drawBackground()'),/fillRect|strokeRect/);
});

test('Les deux Snake suivent le déplacement et le vrai tir, puis chaque dépense de carte',()=>{
  const draw=bench(acid);
  for(const [boss,uid]of [['kodoque','core__snake_acid'],['chaioth','core__snake_acid2']]){
    const p={x:156,y:590,h:82,hp:7400,ammo:7,sub:2,rations:2,vy:0,crouch:false,action:0,inv:0};
    const s={boss,player:p,projectiles:[],shots:0,startedAt:210};
    const check=(age,action,face)=>{
      const cells=draw(s,age);
      assert.deepEqual(draw(s,age),cells,'pause');
      for(const row of cells){
        assert.equal(row.uid,uid);
        assert.equal(row.costume,'original');
        assert.equal(row.action,action);
        assert.equal(row.face,face);
        assert.ok(row.file.endsWith('/'+uid+'/'+(face<0?'left':'right')+'-v1.png'));
        assert.deepEqual([row.x,row.y,row.scale],[p.x,p.y,.41]);
      }
      return cells;
    };
    p.grounded=true;p.vy=25;check(0,'idle',1);
    p.x-=4;check(1,'walk',-1);
    p.crouch=true;check(2,'crouch',-1);
    p.crouch=false;p.grounded=false;p.vy=-540;check(3,'jump',-1);
    p.grounded=true;p.vy=0;s.shots++;p.ammo--;p.action=.42;s.projectiles.push({side:'player',vx:150});
    assert.equal(check(4,'shoot',1).length,1);
    assert.ok(check(7,'shoot',1).length>1);
    p.action=0;check(31,'idle',1);
    p.action=1.05;p.ammo=7;check(32,'reload',1);
    p.action=.3;p.sub--;check(97,'deploy',1);
    p.action=.7;p.rations--;check(116,'recover',1);
    p.inv=.65;check(117,'hit',1);
    p.inv=.29;check(139,'recover',1);
    p.action=0;p.inv=0;check(161,'idle',1);
    s.shots++;p.ammo--;p.action=.42;s.projectiles.push({side:'player',vx:-120});
    check(170,'shoot',-1);
    p.action=0;check(203,'idle',-1);
    assert.equal(draw(s,204,true).length,1);
    p.hp=0;check(205,'ko',-1);
  }
});

test('RAY emploie le corps standard, GRAD et EXCELSUS le corps custom avec leur calibration',()=>{
  const draw=bench(mgr);
  for(const boss of ['ray','grad','excelsus']){
    const p={x:310,y:590,hp:6800,inv:0,onGround:true,parryT:0,bladeModeT:0};
    const s={boss,player:p,startedAt:180,slashes:[],stats:{shots:0}};
    draw(s,0);
    const idle=draw(s,13);
    assert.ok(idle.length>1);
    const costume=boss==='ray'?'mgr_r00_standard':'original';
    for(const row of idle)assert.deepEqual([row.uid,row.costume,row.scale],['core__raiden',costume,.51]);
    p.x-=5;
    assert.equal(draw(s,14)[0].face,-1);
    p.attackT=.26;s.stats.shots++;
    assert.equal(draw(s,15)[0].face,1);
    p.attackHit=true;p.attackT=.13;
    assert.equal(draw(s,22)[0].index,1);
    p.attackT=0;p.parryT=.25;
    assert.ok(draw(s,32).length>1);
    p.inv=.4;
    const quiet=draw(s,33,true);
    assert.equal(quiet.length,1);
    assert.equal(quiet[0].alpha,.66);
  }
});
