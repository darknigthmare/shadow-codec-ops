// Display the real client drawing with one common camera per sequence.
// The second view zooms in on the supporting foot or pair of feet.
export async function proof({root,rows}){
  const db=await (await fetch(root+'data/veilbreak-content.json')).json();
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=1914;c.height=2168;
  const models=db.fighters.map((f,i)=>({f,o:f.costumes[[0,4,1,7,5,3,2,6,5,0][i]],slot:'low'}));
  const slide=db.fighters.find(f=>f.id==='vb_switchback');
  models.push({f:slide,o:slide.costumes[3],slot:'specialDown'});
  const marks=new Map(rows);
  const packs=await VeilbreakLow.load(models.map(({o})=>o.sprite),async path=>{
    const image=new Image();image.src=root+path;await image.decode();
    return {image};
  });
  const box=(x,y,w,h,tint)=>{g.fillStyle=tint;g.fillRect(x,y,w,h)};
  const text=(s,x,y,style,color,align='left')=>{
    g.font=style+' "Open Sans",sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y);
  };
  box(0,0,c.width,c.height,'#0c1919');
  text('VEILBREAK',33,60,'italic 800 43px','#fff4dc');
  text('COUPS BAS ET ESQUIVE',348,58,'700 31px','#ffc275');
  text('VUE ENTIÈRE ET DÉTAIL DES APPUIS',1880,55,'700 22px','#9fd9ca','right');
  ['Préparation','Extension','Retour'].forEach((s,i)=>text(s,524+544*i,118,'700 24px','#d7e3de','center'));
  for(const [i,{f,o,slot}] of models.entries()){
    const y=137+183*i;
    const [,,sw,sh]=o.bounds;
    text(f.name,31,y+79,'800 21px','#fcefd6');
    text(o.name,31,y+107,'500 18px','#b5d5ca');
    if(slot==='specialDown')text('Esquive basse',31,y+135,'700 17px','#ffc275');
    const {cells}=packs.get(o.sprite)[slot];
    const left=Math.min(...cells.map(p=>p.offset-p.sole*p.ratio/p.h));
    const right=Math.max(...cells.map(p=>p.offset+(p.w-p.sole)*p.ratio/p.h));
    const h=Math.min(151,252/(right-left)),centre=(left+right)*.5;
    for(const [j,cell] of cells.entries()){
      const x=254+544*j,foot=marks.get(o.sprite)[j+(slot==='low'?0:3)];
      const a=(foot[0]-foot[2])/1000;
      const b=foot.length===4?(foot[0]+foot[2])/1000:(foot[4]+foot[6])/1000;
      const render=(base,height,focus)=>{
        const w=height*sw/sh;
        g.save();g.beginPath();g.rect(base,y,266,173);g.clip();
        box(base,y,266,173,'#3b5055');
        box(base,y+135,266,38,'#92a7a5');
        g.translate(base+133-focus*height,y+157);
        if(VeilbreakGround.draw(g,o.sprite,cell,height)*4!==foot.length)throw Error(o.id+' '+cell.phase);
        g.translate(-o.pivot*w,-height);
        VeilbreakPoses.draw(g,cell,w,height,o.pivot);
        g.restore();
      };
      render(x,h,centre);
      render(x+268,Math.min(415,263/(b-a)),(a+b)*.5);
    }
  }
  return c.toDataURL('image/jpeg',.91).split(',')[1];
}
