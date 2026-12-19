// Audit the source pixels independently of the browser's crop and scaling.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
const {PNG}=createRequire(import.meta.url)('pngjs');

const load = path => readFileSync(new URL('../../../../public/cqc/'+path,import.meta.url));
const context={window:{}};
runInNewContext(load('src/cqc-releve-actions.js').toString(),context);
export function auditSheets(catalog,count){
  const rows=context.window[catalog];
  assert.equal(rows.length,count);
  let checked=0, visible=0, margin=Infinity;
  for(const {sheet,uid,id} of rows){
    const {data,width,height}=PNG.sync.read(load(sheet.file));
    assert.equal(width,sheet.width);
    assert.equal(height,sheet.height);
    const owner=new Uint8Array(width*height);
    for(const [name,cell] of Object.entries(sheet.cells)){
      const {x,y,w,h,pivot}=cell;
      const tag=uid+' '+id+' '+name;
      let bottom=-1,area=0,gutter=Infinity;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const p=(y+j)*width+x+i;
        if(owner[p]!==0)assert.fail('Découpes superposées '+tag);
        owner[p]=1;
        const a=data[4*p+3];
        if(a<64)continue;
        area++;
        bottom=j;
        gutter=Math.min(gutter,i,j,w-1-i,h-1-j);
      }
      assert.ok(area>1000,tag);
      assert.ok(gutter>=2,tag+' marge '+gutter);
      assert.ok(Math.abs(pivot[1]*h-bottom-1)<0.001,tag+' appui');
      assert.ok(pivot[0]>0 && pivot[0]<1,tag+' axe');
      margin=Math.min(margin,gutter);
      visible+=area;
      checked++;
    }
    for(let p=0;p<owner.length;p++)if(!owner[p]&&data[4*p+3]>=64)
      assert.fail('Pixel hors découpe '+sheet.file+' '+[p%width,Math.floor(p/width)]);
  }
  assert.equal(checked,count*6);
  console.log({sheets:rows.length,cells:checked,visiblePixels:visible,minimumMargin:margin});
}
