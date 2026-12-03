import json
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203/machines');models=json.loads((work/'native-models.json').read_text());records={}
for m in models:
 for p in m['parts']:
  s=next(s for s in m['sources'] if s['id']==p['source']);im=Image.open(repo/'public/cqc'/s['file']);x,y,w,h=p['rect'];alpha=im.getchannel('A').crop((x,y,x+w,y+h));poly=p.get('sourceClipPolygonNativeXY')
  if poly:
   mask=Image.new('L',(w,h));ImageDraw.Draw(mask).polygon([(a-x,b-y) for a,b in poly],fill=255);alpha=ImageChops.multiply(alpha,mask)
  raw=alpha.tobytes();active=[i for i,a in enumerate(raw) if a>=16];assert active,(m['id'],p['id']);xs=[i%w for i in active];ys=[i//w for i in active]
  key=s['sha256']+'|'+','.join(map(str,p['rect']))+'|'+json.dumps(poly,separators=(',',':'))
  records[key]={'bounds':[x+min(xs),y+min(ys),x+max(xs)+1,y+max(ys)+1],'center':[round(x+sum(xs)/len(xs),4),round(y+sum(ys)/len(ys),4)],'opaquePixels':len(active)}
(work/'native-ink.json').write_text(json.dumps(records,separators=(',',':'))+'\n');print('Measured',len(records),'native alpha16 component regions without modifying source pixels')
