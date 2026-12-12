import {join} from 'node:path';
export async function boards(browser,base,fighters,outfits){
  const page=await browser.newPage();
  await page.goto(base+'data/veilbreak-content.json');
  for(const script of ['battle-poses.js','battle-walk.js']){
    await page.addScriptTag({url:base+'originals/veilbreak/'+script});
  }
  for(const c of fighters[0].costumes){
    const family=c.id.slice(fighters[0].id.length+1),full=family==='service';
    const list=fighters.flatMap(f=>{
      const costume=f.costumes.find(v=>v.id===f.id+'_'+family);
      return outfits.some(o=>o.id===costume.id)?[{...costume,name:f.name}]:[];
    });
    if(!list.length)continue;
    const rows=Math.ceil(list.length/(full?1:2));
    await page.setViewportSize({width:1648,height:rows*240+48});
    await page.evaluate(async ({list,full})=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      document.body.replaceChildren(canvas);
      document.body.style.margin=0;
      canvas.width=innerWidth;canvas.height=innerHeight;
      ctx.fillStyle='#102229';ctx.fillRect(0,0,canvas.width,canvas.height);
      const load=async path=>{const image=new Image();image.src='/'+path;await image.decode();return {image};};
      const packs=await VeilbreakWalk.load(list.map(f=>f.sprite),load);
      const labels=['Contact A','Flexion','Passage','Poussée','Contact B','Flexion','Passage','Poussée'];
      ctx.fillStyle='#e3c991';ctx.font='bold 14px monospace';ctx.textAlign='center';
      for(let j=0;j<8;j++)ctx.fillText(labels[full?j:j*2%8],103+j*206,30);
      for(const [i,f] of list.entries()){
        const [,,sw,sh]=f.bounds,h=190,w=h*sw/sh,pivot=f.pivot;
        const pack=packs.get(f.sprite);
        const x=full?0:i%2*824,y=(full?i:Math.floor(i/2))*240+273;
        ctx.fillStyle=i%2?'#203840':'#142e37';ctx.fillRect(x+4,y-225,(full?1648:824)-8,236);
        ctx.fillStyle='#b9e8d9';ctx.font='bold 14px monospace';ctx.textAlign='left';ctx.fillText(f.name,x+16,y-205);
        ctx.fillStyle='#a5d6cd88';ctx.fillRect(x+4,y,(full?1648:824)-8,1);
        for(const [j,cell] of [...new Set(pack.cells)].entries()){
          ctx.save();
          ctx.translate(x+103+j*206-w*pivot,y-h);
          VeilbreakPoses.draw(ctx,cell,w,h,pivot);
          ctx.restore();
        }
      }
    },{list,full});
    await page.screenshot({path:join(import.meta.dirname,family+'.jpg'),quality:83});
  }
  await page.close();
}
