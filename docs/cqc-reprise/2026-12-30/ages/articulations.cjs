/* Offline silhouette measurements, one pass per signed page. Requires sharp.
 * Run at the repository root. Read-only unless --write is supplied.
 * The decoder reads alpha values, never rewrites the game images. */
const sharp=require('sharp');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const root=resolve('public/cqc');
require(join(root,'src/cqc-ages-pages.js'));
require(join(root,'src/cqc-ages-generations.js'));
const rows=[...CQC_AGES.rows,...CQC_GENERATIONS.rows];
const work=new Map();
for(const [i,row] of rows.entries()){
  const {uid,id,sheet}=row;
  const poses={idle:row,...sheet.cells};
  for(const [pose,cell] of Object.entries(poses)){
    if(pose==='ko')continue;
    const c=row.revisions?.[pose]||cell;
    const {x,y,w,h,pivot,clipPolygon,previewDatumX}=c;
    const {file,sha256}=c.file?c:sheet;
    const measure={uid,id,i,pose,file,sha256,rect:[x,y,w,h],pivot,clipPolygon,previewDatumX};
    if(!work.has(file))work.set(file,[]);
    work.get(file).push(measure);
  }
}
function inside(x,y,poly){
  let on=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xa,ya]=poly[i],[xb,yb]=poly[j];
    if((ya>y)!==(yb>y)&&x<(xb-xa)*(y-ya)/(yb-ya)+xa)on=!on;
  }
  return on;
}
function edges(c,data,W){
  const [x0,y0,w,h]=c.rect;
  const scale=200/h;
  const spans=[];
  for(let k=0;k<200;k++){
    const y=Math.min(h-1,Math.floor((k+.5)/scale));
    const a=4*((y0+y)*W+x0)+3;
    let start=-1;
    const bars=[];
    for(let i=0;i<=w;i++){
      const ink=i<w&&data[a+4*i]>=48&&(!c.clipPolygon||inside((i+.5)/w,(y+.5)/h,c.clipPolygon));
      if(ink){
        if(start===-1)start=i;
      }else if(start>=0){
        const left=Math.round(100+(start-w/2)*scale),right=Math.round(100+(i-w/2)*scale);
        if(right>left){
          if(bars.length&&left-bars.at(-1)<=1)bars[bars.length-1]=right;
          else bars.push(left,right);
        }
        start=-1;
      }
    }
    spans.push(bars);
  }
  return spans;
}
// Work on one decoded page at a time even with the whole roster installed.
async function* cells(){
  let count=0;
  for(const [file,cuts] of work){
    const src=fs.readFileSync(join(root,file));
    const hash=createHash('sha256').update(src).digest('hex');
    const {data,info}=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.channels,4);
    for(const c of cuts){
      assert.equal(c.sha256,hash);
      const [x,y,w,h]=c.rect;
      assert.ok(x>=0&&y>=0&&x+w<=info.width&&y+h<=info.height);
      yield {...c,spans:edges(c,data,info.width)};
      count++;
    }
  }
  assert.equal(count,rows.length*12);
  console.log(work.size,'planches',count,'dessins');
}

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const mid=([l,r])=>(l+r)/2;
const len=([l,r])=>r-l;
function bands(c){
  return c.spans.map(row=>{
    const runs=[];
    for(let i=0;i<row.length;i+=2){
      if(row[i+1]-row[i]<2)continue;
      runs.push([row[i],row[i+1]]);
    }
    return runs;
  });
}
function occupied(b,x,margin=0){
  return b.some(([l,r])=>l-margin<=x&&x<=r+margin);
}
function profile(c){
  const child=c.id==='oc-child';
  const low=c.pose==='crouch';
  const standing=['idle','guard','walk','stride','passing','passingBack','windup','follow'].includes(c.pose);
  const walker=c.uid==='core__crying_wolf'&&!child;
  const metal=c.uid==='core__khamsin'||c.uid==='core__bigboss_sr'&&c.id!=='oc-young';
  const wheel=c.uid==='roster50__huey_pw';
  const tentacles=['core__screaming_mantis','core__laughing_octopus','core__raging_raven'].includes(c.uid)&&!child;
  const kind=walker?'walker':wheel?'wheel':metal?'metal':'roll';
  const height=walker?103:wheel?93:metal?97:low?99:(child?98:91);
  const center=100+((c.previewDatumX??c.pivot[0]*c.rect[2])-c.rect[2]/2)*200/c.rect[3];
  return {child,low,standing,walker,metal,wheel,kind,tentacles,height,center};
}
// Find the central continuous band through the pelvis. Weight continuity
// with adjacent rows to keep a stray mitten from winning over a narrow waist.
function belt(p,b){
  const h=p.height;
  const full=[];
  const weight=p.low||p.walker||p.metal?2:1.6;
  for(let y=h-14;y<=h+18;y++){
    const row=b[y];
    for(const run of row){
      if(len(run)<12)continue;
      const x=mid(run);
      let mass=0;
      for(let j=y-12;j<=y+11;j+=2){
        if(!occupied(b[j],x))mass+=10;
        if(!occupied(b[j],x-5))mass+=3;
        if(!occupied(b[j],x+5))mass+=3;
      }
      const w=len(run);
      const loss=Math.max(0,run[0]+5-p.center,p.center+5-run[1]);
      const cost=.45*Math.abs(x-p.center)+loss*weight+Math.abs(y-h)*.86+
        w*(p.walker?.07:.23)+Math.max(0,27-w)*1.2+.49*mass;
      full.push({cost,run,y});
    }
  }
  assert.ok(full.length);
  const {run:[l,r],y}=full.sort((a,b)=>a.cost-b.cost)[0];
  const x=Math.round(clamp(p.center,(l+r)*.5-6,(l+r)*.5+6));
  return {x,y,l,r};
}
// Trace each side of the seam outward through clear air. A holster, cuff
// or sword that crosses the belt belongs to the torso down to its tip.
function side(b,x0,y0,sign,end){
  const dx=sign*(end-x0);
  const plain=[[x0,y0],[end,y0]];
  if(dx<4)return {path:plain,bad:0};
  let crossing=false;
  for(let x=x0+sign*2;sign*(end-x)>0;x+=sign)
    if(occupied(b[y0],x)){crossing=true;break;}
  if(!crossing)return {path:plain,bad:0};
  const lo=Math.max(58,y0-11),hi=165,H=hi-lo+1;
  let costs=new Float64Array(H).fill(Infinity);
  costs[y0-lo]=0;
  const prev=new Int16Array((dx+1)*H);
  for(let t=1;t<=dx;t++){
    const x=x0+sign*t;
    const dest=new Float64Array(H).fill(Infinity),prices=new Float64Array(H);
    for(let i=0;i<H;i++){
      const y=i+lo;
      const price=occupied(b[y],x)?45:
        (occupied(b[y-1],x,.9)||occupied(b[y+1],x,.9))?2:
        (occupied(b[y-2],x,2)||occupied(b[y+2],x,2))?.5:0;
      const point=prices[i]=price+.007*Math.abs(y-y0);
      for(let j=Math.max(0,i-2);j<=Math.min(H-1,i+2);j++){
        const d=costs[j]+point+.13*Math.abs(j-i)+.19*(j!==i);
        if(d<dest[i]){dest[i]=d;prev[t*H+i]=j;}
      }
    }
    // The negative space between a hanging glove and a thigh can be
    // narrower than the glove's height. Walk vertically along that slit.
    for(const d of [1,-1]){
      for(let j=d===1?1:H-2;j>=0&&j<H;j+=d){
        const k=j-d;
        const relaxed=dest[k]+.32+prices[j];
        if(relaxed<dest[j]&&prices[j]<1&&prices[k]<1){
          dest[j]=relaxed;prev[t*H+j]=prev[t*H+k];
        }
      }
    }
    costs=dest;
  }
  let k=costs.indexOf(Math.min(...costs));
  let bad=0;
  const path=[];
  for(let t=dx;t>=0;t--){
    const x=x0+sign*t,y=k+lo;
    if(t>2&&occupied(b[y],x))bad++;
    path.push([x,y]);
    const q=prev[t*H+k];
    if(t>0&&Math.abs(q-k)>2)path.push([x,q+lo]);
    k=q;
  }
  if(bad>1)return {path:plain,bad};
  path.reverse();
  // Eliminate collinear samples. Keep every corner of a short bend.
  const short=[path[0]];
  for(let t=1;t<path.length-1;t++){
    if(path[t+1][1]+path[t-1][1]!==2*path[t][1]||path[t-1][0]===path[t][0]||path[t+1][0]===path[t][0])short.push(path[t]);
  }
  short.push(path.at(-1));
  return {path:short,bad};
}
// The head needs a closed interval with both edges in negative space from
// the top to the collar. Leave hair, helmets and long capes intact.
function collar(p,b,waist){
  if(p.walker||p.metal||p.tentacles)return;
  const target=p.low?51:p.child?42:34;
  const cap=waist.y-19;
  const rows=[];
  for(let y=target-12;y<=Math.min(cap,target+14);y++){
    for(const [l,r] of b[y]){
      const x=Math.round((l+r)/2),w=r-l;
      if(w<12||w>(p.low?67:p.child?50:44)||Math.abs(x-waist.x)>45)continue;
      if(!occupied(b[y+4],x)||!occupied(b[y-6],x))continue;
      let a=l,z=r,bulk=0,ink=0,top=0;
      for(let j=y-1;j>=0;j--){
        for(const [q,v] of b[j]){
          if(q>z+1||v<a-1)continue;
          a=Math.min(a,q);z=Math.max(z,v);
          bulk=Math.max(bulk,v-q);ink+=v-q;top=y-j;
        }
      }
      if(top<(p.child?32:25)||top>68||bulk<w*1.12||ink<top*w*.85||z-a>(p.low?100:83)||Math.abs(x-(a+z)*.5)>16)continue;
      let safe=true;
      for(let j=0;j<y;j++){
        if(occupied(b[j],a-2,1)||occupied(b[j],z+2,1)){safe=false;break;}
      }
      if(safe)rows.push({score:.47*Math.abs(y-target)+w+.1*(z-a),value:[x,y,a-2,z+2]});
    }
  }
  return rows.sort((a,b)=>a.score-b.score)[0]?.value;
}
// Only isolate a leading arm whose outer contour is clear both above and
// below it. A hand held against the chest follows the coat instead.
function forearm(p,b,waist,neck){
  if(p.walker||p.metal||p.wheel||p.tentacles)return;
  const begin=Math.max(waist.x+14,neck?neck[3]+3:waist.x+17);
  let best=Infinity,arm;
  for(let x=begin;x<waist.x+84;x+=2){
    let high=0,reach=0;
    const bottom=waist.y-5;
    for(let y=1;y<=bottom;y++){
      const row=b[y];
      const edge=row.at(-1)?.[1];
      if(edge>x-3){
        if(!high)high=y;
        reach=Math.max(reach,edge);continue;
      }
      if(!high)continue;
      const end=y-1;
      if(end-high<9||high<3||end-high>49||reach-x<17||y>bottom-3){high=0;reach=0;continue;}
      let a=end,z=high,n=0;
      for(let i=high;i<=end;i++){
        if(occupied(b[i],x)&&occupied(b[i],x-3)&&occupied(b[i],x+3)){a=Math.min(a,i);z=Math.max(z,i);n++;}
      }
      const open=[high-2,high-1,end+1,end+2,end+3].every(j=>!b[j]?.length||b[j].at(-1)[1]<x-3);
      if(open&&reach-x>=19&&reach-x<82&&y>=22&&n>=7&&z-a>=7&&z-a<=22&&n>=z-a-1&&high>=(neck?neck[1]-24:13)){
        const score=(z-a)+.09*(x-begin)+.04*(end-high)+.27*Math.max(0,27-reach+x);
        if(score<best){best=score;arm=[x,Math.round((a+z)/2),high-2,end+2];}
      }
      high=0;reach=0;
    }
  }
  return arm;
}

// A straight gap must stay clear between the two soles. Reject a dangling
// sleeve or coat that would be cut into a second leg by this separation.
function supports(c,p,b,waist,body){
  if(p.kind!=='roll'||p.tentacles||['walk','passing','stride','passingBack'].includes(c.pose))return;
  const jump=c.pose==='jump';
  // Some poses contain extra transparent pixels below a raised heel.
  // Leave the entire sole, not just the bottom row, in the fixed part.
  const ay=jump?200:Math.min(178,b.findLastIndex(row=>row.some(r=>len(r)>4))-12);
  const scans=b.map(row=>row.filter(s=>len(s)>=3));
  const first=Math.max(waist.y+14,Math.max(...body[3].filter((_,j)=>j%2))+5,107);
  const last=jump?159:Math.min(143,ay-30);
  for(let cut=first;cut<=last;cut++){
    if(scans[cut].length!==2)continue;
    const [back,front]=scans[cut];
    if(front[0]-back[1]<7||Math.min(len(back),len(front))<10||Math.max(len(back),len(front))>53)continue;
    const fork=Math.round((front[0]+back[1])/2);
    const x0=Math.round(mid(back)),x1=Math.round(mid(front));
    if(Math.abs(fork-waist.x)>48)continue;
    if(!jump&&scans[ay].length!==2)continue;
    const y0=Math.floor((cut+Math.min(185,ay))*.5);
    const knees=scans[y0];
    if(knees.length!==2||knees.some(r=>len(r)<7))continue;
    const k0=Math.round(mid(knees[0])),k1=Math.round(mid(knees[1]));
    if(Math.max(Math.abs(x0-k0),Math.abs(x1-k1))>34)continue;
    const a=jump?knees:scans[ay];
    if(a.some(r=>len(r)<6)||a[1][0]-a[0][1]<8)continue;
    const a0=Math.round(mid(a[0])),a1=Math.round(mid(a[1]));
    if(!jump&&(Math.max(Math.abs(a0-k0),Math.abs(a1-k1))>31||
      (a0-x0)*(y0-cut+6)===(k0-x0)*(ay-cut+6)||(a1-x1)*(y0-cut+6)===(k1-x1)*(ay-cut+6)))continue;
    const y2=jump?y0:ay,m=((a[0][1]+a[1][0])*.5-fork)/(y2-cut);
    const test=jump?[m,0,.5*m,-.18,.18,.4,-.4]:[m,.75*m,.5*m,.33*m,0];
    for(const n of test){
      const end=Math.round(fork+n*(ay-cut)),slope=(end-fork)/(ay-cut);
      if(Math.abs(slope)>.92||(!jump&&!(a0<end&&end<a1)))continue;
      let ok=true;
      for(let y=cut;y<=Math.min(199,ay);y++){
        const s=scans[y];
        if(s.length>2||!jump&&s.length!==2||occupied(b[y],fork+slope*(y-cut),2)){ok=false;break;}
        if(!jump&&(s[0][1]>fork+slope*(y-cut)||s[1][0]<fork+slope*(y-cut))){ok=false;break;}
      }
      if(!ok)continue;
      const bounds=[cut,fork,end,ay,x0,k0,y0,a0,x1,k1,y0,a1];
      // A sword point, backpack or hose close above a thigh would also
      // turn with the shin at the far end of an oblique cut. Sample the
      // two thigh widths on this same row and keep the rest on the belt.
      if(!jump){
        const limits=[back[0]-2,back[1]+2,front[0]-2,front[1]+2];
        const overlap=scans.slice(cut-13,cut).some(row=>row.some(([l,r])=>
          r+2<limits[0]||l-2>limits[3]));
        if(overlap)bounds.push(...limits);
      }
      return bounds;
    }
  }
}

function measure(c){
  const p=profile(c),b=bands(c);
  const waist=belt(p,b);
  // Raised thigh in front of the hip. The belt is the second span
  // (after the trailing glove), not the large knee in the foreground.
  if(c.uid==='core__vamp_mgs4'&&c.id==='oc-young'&&c.pose==='jump')
    Object.assign(waist,{x:94,y:93,l:78,r:173});
  const edge=Math.ceil(c.rect[2]*100/c.rect[3])+2;
  const {x,y,l,r}=waist;
  const left=side(b,l,y,-1,100-edge);
  const right=side(b,r,y,1,100+edge);
  const seam=left.path.reverse().concat([[x,y]],right.path).flat();
  const bad=left.bad+right.bad;
  // If a weapon and sleeve join the coat without a clear gap, keep a
  // broad overlap. A narrow, speculative cut would break the contour.
  const inside=b[y].filter(run=>len(run)>1);
  const reach=Math.max(x-l,r-x,bad?Math.max(x-inside[0][0],inside.at(-1)[1]-x):0);
  const neck=collar(p,b,waist);
  const arm=/__raven(_tts)?$/.test(c.uid)||c.pose==='crouch'?undefined:forearm(p,b,waist,neck);
  const plain=p.kind!=='roll'?55:p.tentacles?56:p.low?57:p.child?89:84;
  const gain=clamp(Math.round(plain*Math.min(1,40/Math.max(1,reach))-Math.min(26,bad*2)),18,94);
  const body=[x,y,reach,seam,gain];
  // Follow the narrow channel between the carbine and the thigh.
  // Keep the entire left fist and barrel on the moving upper piece.
  if(c.uid==='completion44__diamond_dogs_scout_44'&&c.id==='oc-young'&&c.pose==='jump'){
    body[2]=24;
    body[3]=[100-edge,118,69,118,71,111,72,103,74,97,77,93,78,89,80,89,x,y,...right.path.flat()];
  }
  // The sleeve is only a single antialiased pixel away from the seam.
  if(c.uid==='completion__ronald_lensen'&&c.id==='oc-young'&&c.pose==='windup')
    body[3]=[100-edge,97,49,97,55,91,x,y,121,91,129,94,133,98,100+edge,98];
  const legs=supports(c,p,b,waist,body);
  return {body,neck,arm,legs,kind:p.kind,bad};
}

async function report(){
  const totals={},types={},cadence={},shift={},leap={};
  for await(const c of cells()){
    const m=measure(c);
    const {sha256,rect,pose}=c;
    const {body,neck,arm,legs,kind,bad}=m;
    const index=sha256+kind;
    const group=cadence[index]??=[sha256,1,kind];
    const row=[...rect,body];
    if(neck||arm)row.push(neck||null);
    if(arm)row.push(arm);
    group.push(row);
    const r=totals[pose]??={all:0,neck:0,arm:0,legs:0,light:0,unsafe:0};
    r.all++;
    if(neck)r.neck++;
    if(arm)r.arm++;
    if(legs){
      r.legs++;
      if(pose==='jump'){
        const [cut,fork,end,,x0,k0,y0,,x1,k1,y1]=legs;
        (leap[sha256]??=[sha256]).push([...rect,cut,fork,end,x0,k0,y0,x1,k1,y1,57]);
      }else (shift[sha256]??=[sha256]).push([...rect,...legs]);
    }
    if(body[4]<45)r.light++;
    if(bad>0)r.unsafe++;
    types[kind]=(types[kind]||0)+1;
  }
  const print=obj=>Object.keys(obj).sort().map(key=>JSON.stringify(obj[key])).join(',\n');
  const js=`/* Autres vies · pivots measured on the exact costume cells. Heights are
 * normalized to 200 per cell. Do not copy a hinge between incarnations. */
globalThis.CQC_CADENCE.register([
${print(cadence)}
]);
globalThis.CQC_TRANSFERT.register([
${print(shift)}
]);
globalThis.CQC_RETOMBEES.register([
${print(leap)}
]);\n`;
  const path=join(root,'src/cqc-ages-appuis.js');
  const digest=data=>createHash('sha256').update(data).digest('hex');
  if(process.argv.includes('--write'))fs.writeFileSync(path,js);
  else assert.equal(digest(fs.readFileSync(path)),digest(js),'Les cellules enregistrées diffèrent');
  console.log(types,digest(js));
  console.table(totals);
}
report().catch(error=>{console.error(error);process.exitCode=1;});
