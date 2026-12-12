// Independent visual regression for the height and size of VEILBREAK contacts.
import { readFile,writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
const here=file=>new URL(file,import.meta.url);
const root=here('../../../../../public/cqc/');
const source=path=>readFile(new URL(path,root));
const vb='originals/veilbreak/';
const host=vm.createContext({});
for(const p of ['src/cqc-p74-tag-team',vb+'battle-space','src/cqc-pass8-combat-engine',vb+'battle-fx']){
  vm.runInContext((await source(p+'.js')).toString(),host,{filename:p});
}
const E=host.CQCCombat048Pass8,F=host.VeilbreakFX;
const {fighters}=JSON.parse(await source('data/veilbreak-content.json'));
const moduleSHA256=createHash('sha256').update(await source(vb+'battle-fx.js')).digest('hex');
const update=process.argv.includes('--write');

function exercise(E,F,s,low,breakGuard=false,reverse=false){
  E.reset(s);
  s.a.x=reverse?695:585;
  s.b.x=reverse?585:695;
  if(breakGuard)s.b.guard=4;
  const slot=low?'low':'light';
  function step(input){
    const was=E.onField(s);
    E.step(s,[{...E.empty(),slot:input},{...E.empty(),guard:true,down:low}]);
    F.recordContacts(s,was);
  }
  step(null);
  for(let t=0;t<s.a.f.combat.moves[slot].startup;t++)step(t===0?slot:null);
  const marker=s.fx.findLast(f=>f.kind==='guard');
  if(!marker)throw Error('No guard contact');
  const translations=[];
  const ctx=new Proxy({
    translate:(x,y)=>translations.push([x,y]),
    createRadialGradient:()=>({addColorStop(){}})
  },{get:(obj,key)=>obj[key]||(()=>{})});
  F.impacts(ctx,{a:null,b:null,fx:[marker]});
  return {marker,anchor:translations[0],step};
}
test('the raised guard and folded knee use different anchors on either side',()=>{
  for(const defender of fighters){
    const s=E.create(fighters[0],defender,{training:true});
    for(const reverse of [false,true]){
      const high=exercise(E,F,s,false,false,reverse).anchor;
      assert.equal(high[1],s.b.y-E.box(s.b).h*.8);
      for(const broken of [false,true]){
        const {anchor:[x,y]}=exercise(E,F,s,true,broken,reverse);
        const box=E.box(s.b);
        assert.equal(y,box.y+box.h*.55);
        assert.ok(y>high[1]+100);
        assert.ok(Math.abs(x-s.b.x)<60);
        assert.equal(Math.sign(x-s.b.x),reverse?1:-1);
        assert.equal(s.events.some(e=>e.frame===s.frame&&e.type==='guardBreak'),broken);
      }
    }
  }
});

if(update||process.env.CQC_BROWSER_PATH)test('all low guard and break cels remain above the ground in Chromium',async()=>{
  const {chromium,server}=await import('../../scale/archive/local-browser.mjs');
  const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error'&&msg.location()?.url!==origin+'/favicon.ico')errors.push([msg.location()?.url,msg.text()])});
    await page.addInitScript(()=>{
      const schedule=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>{
        if(cb.name!=='loop')return schedule(cb);
        window.paintBattle=cb;
        return 1;
      };
      Object.defineProperty(window,'CQCCombat048Pass8',{configurable:true,set(engine){
        delete window.CQCCombat048Pass8;
        window.CQCCombat048Pass8=engine;
        const create=engine.create;
        engine.create=(...args)=>window.duel=create(...args);
      }});
    });
    const query='mode=training&fighterId=vb_latch&costume=vb_latch_derive&opponentId=vb_breakwater&opponentCostume=vb_breakwater_revenant&stageId=vb_stage_customs_causeway';
    await page.goto(origin+'/'+vb+'battle.html?'+query);
    await page.waitForFunction(()=>window.duel&&window.paintBattle&&!VeilbreakBattle.snapshot().loading,null,{timeout:30000});
    await page.evaluate('window.makeGuard='+exercise.toString());
    const report=await page.evaluate(async({fighters,update})=>{
      const E=CQCCombat048Pass8,F=VeilbreakFX,s=duel;
      const game=document.getElementById('arena');
      const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};
      const board=canvas(4*340,3*300),view=canvas(300,300);
      const scenes=[];
      function render(marker){
        view.clearRect(0,0,300,300);
        view.save();
        view.translate(-500,-290);
        F.impacts(view,{a:null,b:null,fx:[marker]});view.restore();
        const pixels=view.getImageData(0,0,300,300).data;
        let bottom=-1,hash=1;
        for(let i=3;i<pixels.length;i+=4){
          if(pixels[i]<8)continue;
          hash=(Math.imul(hash,31)+i+pixels[i-1])|0;
          bottom=290+Math.floor((i>>2)/300);
        }
        return {hash,bottom};
      }
      function reduced(active){
        const key='cqc-v044-profile';
        if(active)localStorage.setItem(key,JSON.stringify({settings:{reducedMotion:true}}));
        else localStorage.removeItem(key);
        window.dispatchEvent(new StorageEvent('storage',{key}));
      }
      for(const [row,label] of ['Garde haute','Garde basse','Rupture basse'].entries()){
        const {marker,anchor,step}=makeGuard(E,F,s,row>0,row===2);
        const frames=row===2?8:6;
        const hashes=new Set(),fixed=new Set(),bottoms=[];
        const visual=VeilbreakBattle.snapshot();
        const poses=visual.actors.map(x=>x.pose);
        const events=s.events.filter(e=>e.frame===s.frame).map(e=>e.type);
        for(let i=0;i<frames*2;i++){
          reduced(true);
          fixed.add(render(marker).hash);
          reduced(false);
          const {hash,bottom}=render(marker);
          hashes.add(hash);bottoms.push(bottom);
          if(i<8&&i%2===0){
            paintBattle(0);
            const left=i/2*340,top=row*300;
            board.drawImage(game,470,290,340,300,left,top,340,300);
            board.fillStyle='#061117eb';board.fillRect(left,top,340,24);
            board.font='bold 13px monospace';board.fillStyle='#f0e2bd';
            board.fillText(label+'  /  +'+i,left+8,top+17);
          }
          step(null);
        }
        scenes.push({label,poses,events,anchor,frames,unique:hashes.size,
          ground:E.FLOOR,bottom:Math.max(...bottoms),visible:bottoms.every(v=>v>0),
          static:fixed.size===1&&!fixed.has(1),expired:render(marker).bottom===-1});
      }
      // Test all twenty costumes via the arena's loader, frame selection and
      // foot transform. Count the solid front edge within five pixels of the
      // contact row, excluding the rival and all game overlays.
      const contacts=[];
      const D=VeilbreakDefense,P=VeilbreakPoses,S=VeilbreakSpace;
      for(const fighter of fighters){
        for(const suffix of ['_derive','_revenant']){
          const costume=fighter.costumes.find(c=>c.id.endsWith(suffix));
          const path=costume.sprite;
          const packs=await D.load([path],async file=>{
            const image=new Image();image.src='/'+file;
            await image.decode();return {image};
          });
          const state=E.create(fighters[0],fighter,{training:true});
          const markers=[];
          for(const low of [false,true]){
            const {anchor:[cx,cy],marker}=makeGuard(E,F,state,low);
            const p=state.b,shape=S.shape(p),pose=D.frame(packs,p,{path});
            if(!pose)throw Error('Missing defensive pose for '+costume.id);
            view.clearRect(0,0,300,300);
            view.save();view.translate(p.x-500,p.y-290);
            view.scale(p.face,1);view.translate(-shape.pivot*shape.w,-shape.h);
            P.draw(view,pose,shape.w,shape.h,shape.pivot);view.restore();
            const rgba=view.getImageData(0,0,300,300).data;
            render(marker);
            const ink=view.getImageData(0,0,300,300).data;
            let front=Infinity,bottom=-1,overlap=0;
            for(let i=3;i<rgba.length;i+=4){
              if(rgba[i]<90)continue;
              if(ink[i]>160)overlap++;
              const x=500+(i>>2)%300,y=290+Math.floor((i>>2)/300);
              bottom=Math.max(bottom,y);
              if(Math.abs(y-cy)<=5)front=Math.min(front,x);
            }
            markers.push({phase:pose.phase,front,offset:Math.round(cx-front),overlap,bottom});
          }
          contacts.push({id:costume.id,markers});
        }
      }
      const actual=VeilbreakBattle.snapshot();
      return {scene:actual.config.stageId,actors:actual.actors.map(x=>x.sprite),
        scenes,contacts,errors:actual.errors,
        sheet:update?board.canvas.toDataURL('image/webp',.94):null};
    },{fighters,update});
    const {sheet,...result}=report;
    result.moduleSHA256=moduleSHA256;
    result.chromium=browser.version();
    result.errors.push(...errors);
    console.log(JSON.stringify(result.contacts.map(r=>[r.id,...r.markers.map(m=>m.overlap)])));
    assert.deepEqual(result.errors,[]);
    for(const scene of result.scenes){
      assert.ok(scene.static&&scene.visible&&scene.expired);
      assert.equal(scene.unique,scene.frames);
      assert.ok(scene.bottom<scene.ground,JSON.stringify(scene));
    }
    assert.deepEqual(result.scenes[0].poses,['active','guard']);
    assert.deepEqual(result.scenes[1].poses,['low-active','low-guard']);
    assert.ok(result.scenes[2].events.includes('guardBreak'));
    assert.equal(result.contacts.length,20);
    for(const {id,markers} of result.contacts){
      assert.deepEqual(markers.map(p=>p.phase),['guard','low-guard'],id);
      for(const mark of markers){
        assert.ok(Number.isFinite(mark.offset)&&mark.overlap>0,id+JSON.stringify(mark));
        assert.ok(Math.abs(mark.bottom-(E.FLOOR-1))<3,id+JSON.stringify(mark));
      }
    }
    if(update){
      await writeFile(here('probe.json'),JSON.stringify(result,null,2)+'\n');
      await writeFile(here('guard.webp'),Buffer.from(sheet.split(',')[1],'base64'));
    }
  }finally{await browser.close();server.close()}
});
