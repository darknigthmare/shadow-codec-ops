/* Compile one right-facing neutral pose per adaptation. Read PNGs unmodified. */
const assert=require('node:assert/strict');
const {readFileSync,writeFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {PNG}=require('pngjs');
const root='public/cqc/';
const rows=[
  ['archive__paz','nage-pacifique','Date with Paz · Nage Pacifique · Adaptation'],
  ['archive__paz','pilote-zeke','Pilote de ZEKE · Adaptation'],
  ['archive__raiden_vr','x-raiden-vr','X Raiden · Évasion VR · Adaptation']
];
const assets=rows.map(([uid,slug,label])=>{
  const file='assets/wardrobe-archive/'+slug+'.png';
  const png=readFileSync(root+file);
  const {width:w,height:h,data}=PNG.sync.read(png);
  const lines=[];
  let left=w,right=0,top=h,bottom=0;
  for(let y=0;y<h;y++){
    const line=[];
    for(let x=0;x<w;x++){
      if(data[4*(y*w+x)+3]<64)continue;
      line.push(x+.5);
      left=Math.min(left,x);right=Math.max(right,x+1);
      top=Math.min(top,y);bottom=y+1;
    }
    if(line.length)lines.push([y,line[line.length>>1]]);
  }
  assert.ok(top>=4 && left>=4 && bottom<=h-4 && right<=w-4 && bottom-top>.85*h);
  const waist=lines.filter(([y])=>y>=top+.42*(bottom-top)&&y<=top+.56*(bottom-top))
    .map(([,x])=>x).sort((a,b)=>a-b);
  assert.ok(waist.length>100);
  const anchor=waist[waist.length>>1];
  return {uid,id:'official--'+slug+'-adaptation',label,origin:'official',family:'canonical',file,
    sha256:createHash('sha256').update(png).digest('hex'),x:0,y:0,w,h,facing:1,
    pivot:[anchor/w,bottom/h],previewDatumX:anchor,previewStatureBounds:{left,top,right,bottom}};
});
assert.equal(new Set(assets.map(r=>r.sha256)).size,rows.length);
const path=root+'src/cqc-adaptations-pages.js';
const output='/* Neutral poses only. See docs/cqc-reprise/2026-12-14/poses/catalogue.cjs */\n'+
  'window.CQC_ADAPTATIONS_PAGES = [\n  '+assets.map(row=>JSON.stringify(row)).join(',\n  ')+'\n];\n';
if(process.argv.includes('--write'))writeFileSync(path,output);
else assert.equal(readFileSync(path,'utf8'),output);
