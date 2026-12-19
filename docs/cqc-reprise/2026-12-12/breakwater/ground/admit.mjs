// Run from any directory. --write updates just the delimited data and receipt.
// Measure native alpha once, in the same decoder as the client (including WebP).
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {sheet} from './sheet.mjs';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
const writing=process.argv.includes('--write');
const game=resolve(import.meta.dirname,'../../../../../public/cqc/originals/veilbreak');
const filename=resolve(game,'battle-ground.js');
const receipt=resolve(import.meta.dirname,'contacts.json');
const current=await readFile(filename,'utf8');
const tags=['    // BEGIN MEASUREMENTS','    // END MEASUREMENTS'];
assert(current.includes(tags[0])&&current.includes(tags[1]));
let browser;
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const root='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({
    ...(process.env.CQC_BROWSER_PATH?{executablePath:process.env.CQC_BROWSER_PATH}:{}),
    args:['--disable-dev-shm-usage','--disable-gpu']
  });
  const page=await browser.newPage();
  await page.goto(root+'originals/veilbreak/veilbreak.css');
  for(const name of ['battle-outfit-poses','battle-poses','battle-walk'])
    await page.addScriptTag({url:root+'originals/veilbreak/'+name+'.js'});
  const data=await page.evaluate(async root=>{
    const db=await (await fetch(root+'data/veilbreak-content.json')).json();
    const sheet=document.createElement('canvas');
    const g=sheet.getContext('2d',{willReadFrequently:true});
    const rows=[],summary={outfits:0,walkSets:0,guards:0,light:0,walk:0,oneFoot:0,twoFeet:0};
    async function load(path){
      const image=new Image();
      image.src=root+path;
      await image.decode();
      return {image};
    }
    function measure(name,cell){
      const {x,y,w,h,sole,ratio,offset,image}=cell;
      if(!(x>=0&&y>=0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight))
        throw Error('Invalid sprite bounds '+name);
      // A 2.7% strip on walks (4.5% for feet staggered in depth) excludes
      // the swinging boot. Bridge fine gaps in a tread, never a full stride.
      const strip=Math.ceil((cell.phase?.startsWith('walk-') ? .027 : .045)*h);
      sheet.width=w;sheet.height=strip;
      g.drawImage(image,x,y+h-strip,w,strip,0,0,w,strip);
      const alpha=g.getImageData(0,0,w,strip).data;
      const spans=[];
      for(let u=0;u<w;u++){
        for(let v=strip-1;v>=0;v--){
          if(alpha[4*(v*w+u)+3]<100)continue;
          if(!spans.length||u-spans.at(-1).end>.045*h)
            spans.push({start:u,end:u,lowest:v});
          const span=spans.at(-1);
          span.end=u;
          span.lowest=Math.max(span.lowest,v);
          break;
        }
      }
      const feet=spans.filter(s=>s.end-s.start>.006*h);
      if(!feet.length||feet.length>2)
        throw Error('Unexpected support count '+name+' '+JSON.stringify(feet));
      summary[feet.length===2?'twoFeet':'oneFoot']++;
      return feet.flatMap(({start,end,lowest})=>{
        const scale=ratio/h;
        const centre=offset+((start+end+1)/2-sole)*scale;
        const radius=Math.min(.215,Math.max(.085,(end-start+1)*scale*.95+.034));
        const depth=cell.phase?.startsWith('walk-') ? 0 : (1+lowest-strip)*scale;
        const alpha=90-55*(1-lowest/strip);
        return [Math.round(centre*1000),Math.round(depth*1000),Math.round(radius*1000),Math.round(alpha)];
      });
    }
    for(const f of db.fighters){
      const paths=f.costumes.map(o=>o.sprite),errors=[];
      const fetchSheet=async path=>{try{return await load(path)}catch{errors.push(path);return null}};
      const poses=await VeilbreakPoses.load(paths,fetchSheet);
      const walks=await VeilbreakWalk.load(paths,fetchSheet);
      if(errors.length)throw Error('Cannot load '+errors.join(', '));
      for(const o of f.costumes){
        const {sprite,bounds:[x,y,w,h],pivot}=o;
        const {image}=await load(sprite);
        const row=[measure(o.id+' guard',{x,y,w,h,sole:pivot*w,ratio:1,offset:0,image})];
        summary.outfits++;summary.guards++;
        const pose=poses.get(sprite);
        if(pose?.id!==f.id||pose.cells.length!==3)throw Error('Missing light '+o.id);
        for(const cell of pose.cells){
          row.push(measure(o.id+' '+cell.phase,cell));summary.light++;
        }
        const walk=walks.get(sprite);
        if(walk){
          if(walk.id!==f.id)throw Error('Walk fighter mismatch '+o.id);
          const cells=[...new Set(walk.cells)];
          if(![4,8].includes(cells.length))throw Error('Walk count '+o.id);
          for(const cell of cells){
            const slot=Number(cell.phase.split('-')[1])+3;
            row[slot]=measure(o.id+' '+cell.phase,cell);summary.walk++;
          }
          summary.walkSets++;
        }
        rows.push([sprite,row]);
      }
    }
    return {rows,summary};
  },root);
  const {rows,summary}=data;
  const walkReport=JSON.parse(await readFile(resolve(import.meta.dirname,'../walk/report.json'),'utf8'));
  assert.equal(summary.walkSets,walkReport.outfits,'Missing walk sheets or changed roster during measurement');
  assert.equal(summary.walk,walkReport.poses,'Incomplete walk cycle');
  assert.equal(summary.outfits,80);
  assert.equal(summary.light,240);
  assert.equal(summary.oneFoot+summary.twoFeet,summary.guards+summary.light+summary.walk);
  const table=rows.map(row=>'    '+JSON.stringify(row)).join(',\n');
  const next=current.split(tags[0])[0]+tags[0]+'\n'+table+'\n'+tags[1]+current.split(tags[1])[1];
  await page.addScriptTag({content:next});
  // Check effective drawn opacity at the measured locations under both facing
  // transforms. Simulate mobile and desktop scale without reading the game atlas.
  const checks=await page.evaluate(rows=>{
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=48;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const phases=['idle','anticipation','active','recovery',...Array.from({length:8},(_,i)=>'walk-'+(i+1))];
    let count=0;
    for(const [sprite,row] of rows){
      for(const [i,marks] of row.entries()){
        if(!marks)continue;
        for(const direction of [1,-1])for(const h of [104,230]){
          ctx.clearRect(0,0,640,48);
          ctx.save();ctx.translate(320,24);ctx.scale(direction,1);
          const n=VeilbreakGround.draw(ctx,sprite,i?{phase:phases[i]}:null,h);
          ctx.restore();
          if(n*4!==marks.length)throw Error('Contact count '+sprite+' '+phases[i]);
          for(let j=0;j<marks.length;j+=4){
            const cx=Math.floor(320+direction*h*marks[j]/1000);
            const cy=Math.floor(24+h*marks[j+1]/1000);
            if(!(ctx.getImageData(cx,cy,1,1).data[3]>55))throw Error('Missed sole '+sprite+' '+phases[i]);
          }
          count++;
        }
      }
    }
    return count;
  },rows);
  const record=JSON.stringify({...summary,drawChecks:checks},null,2)+'\n';
  if(writing){
    const jpeg=Buffer.from(await page.evaluate(sheet,root),'base64');
    await writeFile(filename,next);
    await writeFile(receipt,record);
    await writeFile(resolve(import.meta.dirname,'contacts.jpg'),jpeg);
  }else{
    assert.ok(current===next,'Stale contact geometry. Run admit.mjs --write.');
    assert.equal(await readFile(receipt,'utf8'),record);
  }
  console.log(record.trim());
}finally{await browser?.close();server.close()}
