"""Read-only alpha/geometric measurements. No image writes or pixel changes."""
from pathlib import Path
from PIL import Image
import json
ROOT=Path(__file__).resolve().parent
specs={
'snake-right-01':dict(axisX=479,bodyX=[53,979],top=27,feet=[[40,1300,200,1536],[650,1300,940,1536]]),
'snake-left-02':dict(axisX=510,bodyX=[109,990],top=27,feet=[[80,1300,350,1536],[750,1300,940,1536]]),
'hawk-right-01':dict(axisX=488,bodyX=[185,878],top=55,headROI=[485,55,555,130],headCoreAnnotation='Manual crown of main cranial hair mass, excluding high free-standing windblown strands; ROI starts at the selected core crown.',feet=[[180,1300,370,1536],[500,1300,800,1536]]),
'hawk-left-02':dict(axisX=511,bodyX=[190,940],top=80,headROI=[475,80,575,175],headCoreAnnotation='Manual crown of main cranial hair mass, excluding high free-standing windblown strands; ROI starts at the selected core crown.',feet=[[210,1300,470,1536],[510,1300,800,1536]]),
'owl-right-01':dict(axisX=488,bodyX=[148,954],top=23,feet=[[180,1320,400,1536],[500,1320,800,1536]]),
'owl-left-02':dict(axisX=516,bodyX=[76,817],top=18,feet=[[200,1320,500,1536],[550,1320,800,1536]]),
'pyro-right-01':dict(axisX=474,bodyX=[75,810],top=269,headROI=[410,250,480,300],feet=[[65,1200,310,1478],[500,1200,850,1478]]),
'pyro-left-02':dict(axisX=649,bodyX=[190,994],top=134,headROI=[620,100,690,175],feet=[[160,1200,500,1426],[650,1200,1020,1426]]),
'viper-right-01':dict(axisX=493,bodyX=[191,812],top=36,feet=[[170,1300,370,1536],[540,1280,840,1536]]),
'viper-left-02':dict(axisX=438,bodyX=[130,684],top=23,feet=[[100,1450,420,1737],[440,1450,730,1737]])}
results={}
for name,s in specs.items():
 im=Image.open(ROOT/'candidates'/f'{name}.png');a=im.getchannel('A'); w,h=im.size
 bboxes={str(t):a.point(lambda p:255 if p>t else 0).getbbox() for t in [0,8,32,128,250]}
 b=bboxes['8']; rect=[max(0,b[0]-3),max(0,b[1]-3),min(w,b[2]+3)-max(0,b[0]-3),min(h,b[3]+3)-max(0,b[1]-3)]
 rx,ry,rw,rh=rect;contacts=[]
 for side,roi in zip(['screenLeftFoot','screenRightFoot'],s['feet']):
  x0,y0,x1,y1=roi;bb=a.crop(roi).point(lambda p:255 if p>128 else 0).getbbox(); y=y0+bb[3]-1
  xs=[x for x in range(x0,x1) if a.getpixel((x,y))>128]
  mid=(min(xs)+max(xs))/2
  x=float(min(xs,key=lambda q:abs(q-mid)))
  contacts.append(dict(name=side,kind='visible-boot-sole-alpha-tangent',nativePoint=[x,y],pointInRect=[x-rx,y-ry],nativeROI=roi,solidAlphaThresholdExclusive=128,lowestSolidRow=y,xSpanAtRowInclusive=[min(xs),max(xs)],measuredAlphaAtRoundedPoint=a.getpixel((round(x),y))))
 ground=max(c['nativePoint'][1] for c in contacts)
 top=s['top']
 if 'headROI' in s:
  hr=s['headROI']; hb=a.crop(hr).point(lambda p:255 if p>8 else 0).getbbox();top=hr[1]+hb[1]
 bodyNative=[s['bodyX'][0],top,s['bodyX'][1]-s['bodyX'][0],ground-top+1]
 border={str(t):sum(a.getpixel((x,0))>t for x in range(w))+sum(a.getpixel((x,h-1))>t for x in range(w))+sum(a.getpixel((0,y))>t for y in range(1,h-1))+sum(a.getpixel((w-1,y))>t for y in range(1,h-1)) for t in [0,8,32,128]}
 results[name]=dict(nativeDimensions=[w,h],dimensions=[w,h],rect=rect,pivot=[(s['axisX']-rx)/rw,(ground-ry)/rh],previewDatumX=s['axisX']-rx,previewStatureBounds=dict(top=top-ry,bottom=ground-ry),bodyHeight=ground-top,bodyBounds=[bodyNative[0]-rx,top-ry,bodyNative[2],bodyNative[3]],bodyBoundsNative=bodyNative,bodyBoundsEncoding='[x,y,width,height], relative to rect; native copy retained',bodyBoundsMethod='Visually annotated anatomical silhouette AABB, includes hair and rebuilt arms/legs, excludes firearm muzzle extents and backpack or separate bird. X bounds are conservative manual annotation; Y main cranial hair mass-to-boot tangent is measured/annotated separately (Hawk high flyaway strands excluded from stature but retained in full rect), never full weapon AABB height.',bodyGroundAnchorNative=[s['axisX'],ground],bodyGroundAnchorMethod='Projection of visually annotated anatomical pelvis center onto lower measured boot-sole baseline, not equipment alpha centroid. Anchor between feet is not asserted to be an opaque contact pixel.',contacts=contacts,alpha=dict(mode=im.mode,extrema=a.getextrema(),zeroPixels=a.histogram()[0],bboxesXYXYByThresholdExclusive=bboxes,nativeBorderPixelCountByThresholdExclusive=border,geometryThresholdExclusive=8,rectPaddingPixels=3,noNativePixelsChanged=True,lowAlphaOutsideRectQualification='Source-native alpha1..8 residuals may remain outside the alpha>8 rect; every source pixel and alpha value retained byte-identically.'),headMeasurementROI=s.get('headROI'),headCoreAnnotation=s.get('headCoreAnnotation'),noNativePixelsChanged=True)
(ROOT/'GEOMETRY_MEASUREMENTS.json').write_text(json.dumps(dict(schema='cqc.cyborg20.geometry/1',views=results,manualAnnotations=specs),indent=2)+'\n')
for k,v in results.items(): print(k,'rect',v['rect'],'pivot',v['pivot'],'bodyHeight',v['bodyHeight'],'bodyTopNative',v['bodyBoundsNative'][1],'contacts',[c['nativePoint'] for c in v['contacts']],'border>8',v['alpha']['nativeBorderPixelCountByThresholdExclusive']['8'])
