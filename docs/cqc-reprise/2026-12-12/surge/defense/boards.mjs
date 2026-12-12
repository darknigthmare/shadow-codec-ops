import {join} from 'node:path';
export async function boards(browser,base,fighters,outfits){
  const page=await browser.newPage();
  await page.goto(base+'data/veilbreak-content.json');
  for(const script of ['battle-poses.js','battle-defense.js']){
    await page.addScriptTag({url:base+'originals/veilbreak/'+script});
  }
  for(const c of fighters[0].costumes){
    const family=c.id.slice(fighters[0].id.length+1);
    const list=fighters.flatMap(f=>{
      const costume=f.costumes.find(v=>v.id===f.id+'_'+family);
      return outfits.some(o=>o.id===costume.id)?[{...costume,name:f.name}]:[];
    });
    if(!list.length)continue;
    await page.setViewportSize({width:1720,height:Math.ceil(list.length/2)*278+48});
    await page.evaluate(async list=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      document.body.replaceChildren(canvas);
      document.body.style.margin=0;
      canvas.width=innerWidth;canvas.height=innerHeight;
      ctx.fillStyle='#102229';ctx.fillRect(0,0,canvas.width,canvas.height);
      const load=async path=>{const image=new Image();image.src='/'+path;await image.decode();return {image};};
      const packs=await VeilbreakDefense.load(list.map(f=>f.sprite),load);
      const labels=['Garde haute','Accroupi','Garde basse','Recul'];
      ctx.fillStyle='#e3c991';ctx.font='bold 14px monospace';ctx.textAlign='center';
      for(let j=0;j<8;j++)ctx.fillText(labels[j%4],107+j*215,30);
      for(const [i,f] of list.entries()){
        const [,,sw,sh]=f.bounds,h=220,w=h*sw/sh,pivot=f.pivot;
        const pack=packs.get(f.sprite);
        const x=i%2*860,y=Math.floor(i/2)*278+306;
        ctx.fillStyle=i%2?'#203840':'#142e37';ctx.fillRect(x+4,y-258,852,274);
        ctx.fillStyle='#b9e8d9';ctx.font='bold 14px monospace';ctx.textAlign='left';ctx.fillText(f.name,x+16,y-237);
        ctx.fillStyle='#a5d6cd88';ctx.fillRect(x+4,y,852,1);
        for(const [j,cell] of pack.cells.entries()){
          ctx.save();
          ctx.translate(x+107+j*215-w*pivot,y-h);
          VeilbreakPoses.draw(ctx,cell,w,h,pivot);
          ctx.restore();
        }
      }
    },list);
    await page.screenshot({path:join(import.meta.dirname,family+'.jpg'),quality:83});
  }
  await page.close();
}
