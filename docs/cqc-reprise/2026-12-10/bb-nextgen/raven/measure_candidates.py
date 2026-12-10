"""Read-only native PNG geometry; never rewrites delivery bitmaps."""
from pathlib import Path
from PIL import Image
import numpy as np
import json,hashlib
BASE=Path(__file__).resolve().parent
REPO=BASE.parents[4]
SPECS=[
 ('core__raging_raven','right','raven-armor-right-v1.png',245,31,1348,699,[(590,670,1100,1367),(760,850,1100,1367)],[507,31,491,1317]),
 ('core__raging_raven','left','raven-armor-left-v1.png',245,32,1350,472,[(260,340,1100,1367),(430,525,1100,1367)],[248,32,376,1318]),
 ('archive__raging_beauty','right','raven-beauty-right-v3.png',225,52,1520,508,[(270,440,1380,1536),(500,750,1380,1536)],[274,52,460,1468]),
 ('archive__raging_beauty','left','raven-beauty-left-v2.png',225,46,1520,507,[(230,450,1380,1536),(590,740,1380,1536)],[260,46,478,1474]),
]
rows=[]
for uid,direction,name,dh,top,bottom,datum,regions,body in SPECS:
 p=BASE/'candidates'/name;im=Image.open(p);a=np.array(im.getchannel('A'));h,w=a.shape
 ys,xs=np.where(a>8); x=max(0,int(xs.min())-2);y=max(0,int(ys.min())-2);xx=min(w,int(xs.max())+3);yy=min(h,int(ys.max())+3);rw=xx-x;rh=yy-y
 contacts=[]
 for x0,x1,y0,y1 in regions:
  yy2,xx2=np.where(a[y0:y1,x0:x1]>128);last=int(yy2.max()+y0);vals=xx2[yy2>=yy2.max()-2]+x0;cx=float(np.median(vals))
  contacts.append(dict(kind='virtual-projected-tip' if 'raven' in uid else 'sole',source=[cx,last],relativeToRect=[cx-x,last-y],normalizedInRect=[(cx-x)/rw,(last-y)/rh]))
 borders=np.r_[a[0],a[-1],a[:,0],a[:,-1]]
 row=dict(uid=uid,direction=direction,file=str(p.relative_to(REPO)),sha256=hashlib.sha256(p.read_bytes()).hexdigest(),bytes=p.stat().st_size,nativeDimensions=[w,h],rect=[x,y,rw,rh],pivot=[(datum-x)/rw,(bottom-y)/rh],previewDatumX=datum-x,previewStatureBounds=dict(top=top-y,bottom=bottom-y),bodyHeight=bottom-top,bodyBounds=[body[0]-x,body[1]-y,body[2],body[3]],displayHeight=dh,sourceDatumX=datum,sourceStatureBounds=dict(top=top,bottom=bottom),contacts=contacts,opaqueBorderPixels=int((borders>128).sum()),nonzeroAlphaBounds=[int(np.where(a>0)[1].min()),int(np.where(a>0)[0].min()),int(np.where(a>0)[1].max()+1),int(np.where(a>0)[0].max()+1)],lowAlphaPixelCount=int(((a>0)&(a<=8)).sum()),rectMethod='alpha>8 bounds with2px safety padding; native pixels preserved',statureMethod='Physical visual cranial dome to lowest complete mechanical tip/sole; exclude upper hose, wings, missile pylons and elevated ponytail loop.',datumMethod='Visually measured projected pelvis/body column; not wing alpha centroid. Armor idle is hovering: virtual ground anchor, no claim of biomechanical standing balance.',anatomicalSideMethod='Each direction separately image_gen authored. Armored right trigger hand and left support hand retained; opposite side occlusion reconstructed, no mirror.')
 rows.append(row)
(BASE/'geometry.json').write_text(json.dumps(dict(schema='cqc-native-static-geometry-v1',bitmapEdits=False,upscaled=False,rows=rows),ensure_ascii=False,indent=2))
for r in rows:print(r['uid'],r['direction'],r['rect'],r['pivot'],'opaqueBorder',r['opaqueBorderPixels'],'bodyHeight',r['bodyHeight'])
