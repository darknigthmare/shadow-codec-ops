import {measure} from '../../breakwater/walk/measure.mjs';

// Each boot is measured on its own alpha edge. The overlap test comes
// from the walking sheets. We never cut an image into arbitrary thirds.
export async function supports({url,parts}){
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas'),W=canvas.width=image.naturalWidth,H=canvas.height=image.naturalHeight;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,0,0);
  const rgba=c.getImageData(0,0,W,H).data;
  for(const p of parts){
    const [x0,y0,w,h]=p.bounds;
    const solid=(x,y)=>rgba[4*((y+y0)*W+x+x0)+3]>127;
    const floor=new Uint32Array(w);
    let area=0,toe=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!solid(x,y))continue;
      area++;
      if(y>.947*h)floor[x]++;
      if(y>.595*h)toe=Math.max(toe,x);
    }
    const boots=[];
    for(let x=0;x<w;x++){
      if(floor[x]<3)continue;
      const prev=boots.at(-1);
      if(!prev||x-prev[1]>.017*h)boots.push([x,x]);
      else prev[1]=x;
    }
    const feet=boots.filter(([a,b])=>b-a>.025*h);
    if(!feet.length)throw Error('No support foot');
    const [l,r]=feet[0];
    const sole=.5*(l+Math.min(r,l+Math.floor(.21*h))+1);
    // Median scanline of the front of the extended shoe, on solid pixels.
    const tip=[];
    for(let y=Math.ceil(h*.595);y<h;y++)for(let x=toe;x>=Math.max(0,toe-.042*h);x--){
      if(solid(x,y))tip.push(y);
    }
    p.boots=feet;p.sole=sole;p.area=area;
    p.toe=[toe,tip[Math.floor(tip.length/2)]];
  }
  canvas.width=canvas.height=1;
  return parts;
}

export async function analyze(page,url){
  const sheet=await page.evaluate(measure,url);
  if(sheet.parts.length===3){
    sheet.parts=await page.evaluate(supports,{url,parts:sheet.parts});
  }
  return sheet;
}
export {measure};
