// Find actual connected silhouettes rather than cutting at thirds. The x
// anchor is midway between the two soles, independently of the arm's reach.
export async function measure(url){
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas'),W=canvas.width=image.naturalWidth,H=canvas.height=image.naturalHeight;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,0,0);
  const rgba=c.getImageData(0,0,W,H).data,N=W*H;
  const labels=new Int32Array(N),todo=new Int32Array(N),parts=[];
  const solid=i=>rgba[4*i+3]>24;
  let component=0,clear=0,soft=0;
  for(let i=0;i<N;i++){
    if(!solid(i)){if(rgba[4*i+3]===0)clear++;else soft++;continue;}
    if(labels[i])continue;
    let x0=W,y0=H,x1=0,y1=0,count=1;
    todo[0]=i;labels[i]=++component;
    for(let k=0;k<count;k++){
      const n=todo[k],x=n%W,y=(n-x)/W;
      x0=Math.min(x,x0);x1=Math.max(x,x1);
      y0=Math.min(y,y0);y1=Math.max(y,y1);
      for(let j=Math.max(0,y-1);j<=Math.min(H-1,y+1);j++){
        for(let l=Math.max(0,x-1);l<=Math.min(W-1,x+1);l++){
          const idx=j*W+l;
          if(!labels[idx]&&solid(idx)){labels[idx]=component;todo[count++]=idx;}
        }
      }
    }
    if(count<N*.01)continue;
    const w=x1-x0+1,h=y1-y0+1;
    const soles=[];
    let edge=0;
    if(x0===0||x1===W-1||y0===0||y1===H-1){
      for(let k=0;k<count;k++){
        const n=todo[k],x=n%W;
        if((x===0||x===W-1||n<W||n>=N-W)&&rgba[4*n+3]>128)edge++;
      }
    }
    for(let y=y1-Math.floor(h*.062);y<=y1;y++)for(let x=x0;x<=x1;x++){
      const n=y*W+x;
      if(labels[n]===component&&rgba[4*n+3]>128)soles.push(x+.5);
    }
    let left=x0,right=x1;
    for(let k=0;k<8;k++){
      let a=0,b=0,na=0,nb=0;
      for(const x of soles)if(x<(left+right)/2){a+=x;na++;}else{b+=x;nb++;}
      if(!na||!nb)break;
      left=a/na;right=b/nb;
    }
    // Measure the forward edge above the waist, away from boots and toes.
    // This lets the receipt distinguish the extended palm from both rests.
    let front=x0;
    for(let k=0;k<count;k++){
      const n=todo[k],x=n%W,y=(n-x)/W;
      if(y<y0+h*.5&&rgba[4*n+3]>128)front=Math.max(x,front);
    }
    const center=(left+right)*.5;
    parts.push({bounds:[x0,y0,w,h],feet:[left,right].map(n=>Math.round(n*10)/10),
      center:Math.round(center),edge,spacing:Math.round((right-left)/h*1000)/1000,
      reach:Math.round((front-center)/h*1000)/1000,component});
  }
  for(const p of parts){
    const [x0,y0,w,h]=p.bounds;
    p.other=0;
    for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
      const id=labels[y*W+x];
      if(id>0&&id!==p.component&&parts.some(q=>q.component===id))p.other++;
    }
  }
  for(const p of parts)delete p.component;
  canvas.width=canvas.height=1;
  return {W,H,soft:Math.round(soft/N*1000)/1000,clear:Math.round(clear/N*1000)/1000,parts:parts.sort((a,b)=>a.center-b.center)};
}

const round=(n,d=4)=>Number(n.toFixed(d));
const midpoint=p=>(p.feet[0]+p.feet[1])/2;
const gap=p=>(p.feet[1]-p.feet[0])/p.bounds[3];
const range=a=>Math.max(...a)-Math.min(...a);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
export function geometry(costume,original,sheet){
  const {W,H,parts}=sheet;
  if(W<=H||W<1200||H<500)throw Error('Format de planche insuffisant');
  if(parts.length!==3)throw Error(parts.length+' silhouette(s) au lieu de trois');
  if(sheet.clear<.25||sheet.clear+sheet.soft<.32)throw Error('Fond résiduel');
  if(original.parts.length!==1)throw Error('Appui de référence ambigu');
  for(const p of parts){
    const [,y,w,h]=p.bounds;
    if(p.other)throw Error('Une silhouette empiète sur la découpe voisine');
    if(p.edge>3)throw Error('Silhouette rognée en bordure');
    if(h<H*.6||w>W*.44||y>H*.29||w<h*.28)throw Error('Proportions anormales');
    if(gap(p)<.2||gap(p)>.84)throw Error('Écartement des appuis incohérent');
  }
  if(range(parts.map(p=>p.bounds[3]))>.19*H)throw Error('Écart de taille excessif');
  const sole=original.parts[0],[x,,w,h]=costume.bounds;
  const offset=(midpoint(sole)-x-w*costume.pivot)/h;
  if(Math.abs(offset)>.08)throw Error('Appui de référence décalé');
  // Keep the spacing of the boots constant during a gesture whenever that
  // permits a natural height. The third pose returns to the neutral height.
  const steps=parts.map(gap);
  const target=clamp(.65*steps[2]+.35*gap(sole),Math.max(...steps)*.92,Math.min(...steps)*1.023);
  const cells=parts.map((p,i)=>[
    ...p.bounds,round(midpoint(p)-p.bounds[0],2),round(clamp(target/steps[i],.91,1.025))
  ]);
  if(range(cells.map((c,i)=>c[5]*steps[i]))*230>6)throw Error('Glissement entre les appuis');
  return [W,H,round(offset,6),cells];
}
