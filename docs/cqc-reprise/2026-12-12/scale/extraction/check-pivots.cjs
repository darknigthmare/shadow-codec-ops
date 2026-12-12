// Run from the repository root with pngjs installed.
const { PNG } = require('pngjs'), fs=require('node:fs'), crypto=require('node:crypto');
const sha = data=>crypto.createHash('sha256').update(data).digest('hex');
function audit(path) {
  const bytes=fs.readFileSync(path), {width:w, height:h, data}=PNG.sync.read(bytes);
  let left=w, top=h, right=-1, bottom=-1, edgeAlphaPeak=0;
  const lowestOpaque = new Int32Array(w).fill(-1);
  for (let row=0; row<h; row++) {
    for (let col=0; col<w; col++) {
      const alpha=data[4*(row*w+col)+3];
      if (!row || !col || row===h-1 || col===w-1) edgeAlphaPeak=Math.max(edgeAlphaPeak,alpha);
      if (alpha>128) lowestOpaque[col]=row;
      if (alpha<=24) continue;
      left=Math.min(left,col); top=Math.min(top,row);
      right=Math.max(right,col); bottom=Math.max(bottom,row);
    }
  }
  const spans=[], width=right-left+1, height=bottom-top+1;
  for (let col=0; col<w; col++) {
    if (lowestOpaque[col]<bottom+1-Math.ceil(height*.04)) continue;
    if (!spans.length || col-spans.at(-1).end>9) spans.push({start:col,end:col});
    spans.at(-1).end=col;
  }
  const centers=spans.filter(s=>s.end-s.start>=20).map(s=>(s.start+s.end+1)/2);
  if (centers.length!==2) throw Error(path+' '+JSON.stringify(spans));
  return {
    sha256:sha(bytes), bytes:bytes.length, width:w, height:h,
    metrics:{
      alphaBounds24:[left,top,width,height],
      feetCenterPixelsX:centers,
      pivotXInBounds:+(((centers[0]+centers[1])/2-left)/width).toFixed(7),
      floorBottomExclusive:bottom+1,
      edgeAlphaPeak
    }
  };
}
module.exports = audit;
if (require.main===module) {
  const assert = require('node:assert/strict');
  const { assets } = require('./admission.json');
  assert.equal(assets.length,10);
  for (const row of assets) {
    const source=audit('public/cqc/'+row.reference);
    assert.equal(source.sha256,row.referenceSha256);
    assert.deepEqual(source.metrics,row.referenceMetrics);
    const target=audit('public/cqc/'+row.path);
    assert.equal(target.sha256,row.sha256);
    assert.equal(target.sha256,row.nativeSHA256);
    assert.deepEqual(target.metrics,row.metrics);
    assert.ok(target.metrics.edgeAlphaPeak<=24);
    console.log(row.id,target.metrics.pivotXInBounds);
  }
}
