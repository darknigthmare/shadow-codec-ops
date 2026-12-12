import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_CHROMIUM||'/usr/bin/chromium',
    args:['--disable-dev-shm-usage','--disk-cache-size=1048576']});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'originals/veilbreak/veilbreak.css');
  for(const name of ['../../src/cqc-p74-tag-team','battle-space','../../src/cqc-pass8-combat-engine',
      'battle-outfit-poses','battle-poses','battle-walk','battle-defense','battle-low','battle-ground','battle-mobility']){
    await page.addScriptTag({url:new URL(name+'.js',base+'originals/veilbreak/').href});
  }
  const {webp,rows}=await page.evaluate(async base=>{
    const db=await (await fetch(base+'data/veilbreak-content.json')).json();
    const engine=globalThis.CQCCombat048Pass8;
    const c=document.createElement('canvas'),g=c.getContext('2d');
    c.width=1740;c.height=2065;
    const rows=[];
    const masks=[0,4,1,7,5,3,2,6,5,0];
    const headers=['Impulsion','Genou levé','Sommet','Descente','Extension','Contact','Reprise','Départ','Foulée','Freinage'];
    const frames=[3,10,16,24,31,34,38,43,47,51];
    const ink=(t,x,y,font,color,align='left')=>{
      g.font=font+'px sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y);
    };
    const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    rect(0,0,c.width,c.height,'#0b1c21');
    ink('VEILBREAK',18,38,'italic 900 25','#edf4ed');
    for(const [text,start,end] of [['SAUT',0,5],['RÉCEPTION',5,7],['RUÉE',7,10]]){
      const x=185+start*154;
      ink(text,x+7,36,'bold 21','#ffd79a');
      rect(x+7,47,(end-start)*154-14,2,'#aa8d64');
    }
    headers.forEach((s,i)=>ink(s,262+i*154,77,'bold 17','#d8e6e2','center'));
    for(const [i,f] of db.fighters.entries()){
      const o=f.costumes[masks[i]];
      const {sprite,bounds:[x,y,w,h],pivot}=o,art={path:sprite};
      const state=engine.create(f,f,{training:true,veilbreakBounds:{['0:'+f.id]:{x,y,w,h,pivot}}});
      const p=state.a,shape=VeilbreakSpace.shape(p);
      const packs={};
      for(const [key,api] of Object.entries({walk:VeilbreakWalk,defense:VeilbreakDefense,low:VeilbreakLow,poses:VeilbreakPoses})){
        packs[key]=await api.load([sprite],async src=>{
          const image=new Image();image.src=base+src;await image.decode();return {image};
        });
      }
      const y0=95+i*196;
      ink(f.name,18,y0+89,'bold 17','#e7f2ee');
      ink(o.name,18,y0+113,'15','#a1bcb5');
      const phases=[],seen=[];
      const update=()=>{
        const present=engine.onField(state);
        VeilbreakWalk.advance(state,present);VeilbreakMobility.advance(state,present);
      };
      update();
      for(let tick=0;tick<58;tick++){
        engine.step(state,[{...engine.empty(),jump:tick===0,dash:tick===42},engine.empty()]);update();
        const cell=VeilbreakMobility.pose(p,art,packs);
        if(VeilbreakMobility.pose(p,art,packs,true)!==null)throw Error('reduced');
        if(cell&&phases.at(-1)!==cell.mobility)phases.push(cell.mobility);
        const j=frames.indexOf(tick);
        if(j<0)continue;
        if(!cell)throw Error(f.id+' missing '+tick);
        const x0=185+j*154;
        rect(x0+2,y0,150,192,j<5?'#384d56':j<7?'#3e5b5f':'#474c51');
        rect(x0+2,y0+177,150,15,'#8ea59f');
        g.save();
        g.translate(x0+77,y0+177);g.scale(.49,.49);
        g.translate(0,p.y-engine.FLOOR-cell.tuck*shape.h);
        if(p.onGround&&!VeilbreakGround.draw(g,sprite,cell,shape.h))throw Error('Missing floor');
        g.translate(-shape.pivot*shape.w,-shape.h);
        VeilbreakPoses.draw(g,cell,shape.w,shape.h,shape.pivot);
        g.restore();
        seen.push(cell.mobility+' '+cell.phase);
      }
      rows.push({id:o.id,phases,seen});
    }
    return {webp:c.toDataURL('image/webp',.91).split(',')[1],rows};
  },base);
  assert.deepEqual(errors,[]);
  assert.equal(rows.length,10);
  for(const {phases,seen} of rows){
    assert.deepEqual(phases,['rise','apex','fall','land','dash']);
    assert.equal(new Set(seen).size,10);
  }
  if(process.argv.includes('--write')){
    await writeFile(new URL('motion.webp',import.meta.url),Buffer.from(webp,'base64'));
  }
  console.log('Chromium '+browser.version()+' · '+rows.length+' agents · 100 poses · 0 erreurs');
}finally{
  await browser?.close();
  server.close();
}
