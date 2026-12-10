#!/usr/bin/env python3
"""Read-only measurements. No PNG save, crop, resize, upscale or pixel writes."""
from pathlib import Path
from PIL import Image
import hashlib,json,math
R=Path('/workspace/shadow-codec-ops');T=R/'docs/cqc-reprise/2026-12-10/bb-nextgen/octopus'
SPECS={
'beast-right-01':{'humanBounds':[426,144,459,1367],'statureTop':144,'datumX':655.5,'feet':[[410,1320,590,1536],[620,1320,850,1536]],'uid':'core__laughing_octopus','direction':'right'},
'beast-left-01':{'humanBounds':[77,80,394,1398],'statureTop':80,'datumX':274,'feet':[[80,1290,285,1536],[320,1290,490,1536]],'uid':'core__laughing_octopus','direction':'left'},
'beauty-right-01':{'humanBounds':[322,11,408,1473],'statureTop':11,'datumX':526,'feet':[[300,1320,520,1536],[520,1320,750,1536]],'uid':'archive__laughing_beauty','direction':'right'},
'beauty-left-02':{'humanBounds':[298,17,391,1501],'statureTop':17,'datumX':493.5,'feet':[[285,1340,490,1536],[490,1340,705,1536]],'uid':'archive__laughing_beauty','direction':'left'}}

def measure(label,spec):
 path=T/'candidates'/f'{label}.png';result=json.loads((T/'calls'/f'{label}.result.json').read_text())
 raw=path.read_bytes();assert hashlib.sha256(raw).hexdigest()==result['sha256'];assert raw==Path(result['nativeSource']).read_bytes()
 im=Image.open(path);assert im.mode=='RGBA';a=im.getchannel('A');w,h=im.size
 # All masks remain in memory and are used only to measure native alpha.
 bboxes={str(t):a.point(lambda value:255 if value>t else 0).getbbox() for t in (0,8,32,128,250)}
 x0,y0,x1,y1=bboxes['8'];rect=[x0,y0,x1-x0,y1-y0];contacts=[]
 for name,roi in zip(('screenLeftFoot','screenRightFoot'),spec['feet']):
  u0,v0,u1,v1=roi;points=[(x,y) for y in range(v0,v1) for x in range(u0,u1) if a.getpixel((x,y))>128]
  bottom=max(y for x,y in points);xs=[x for x,y in points if y==bottom];px=(min(xs)+max(xs))/2;py=bottom
  rgba=list(im.getpixel((round(px),py)));assert rgba[3]>128
  contacts.append({'name':name,'kind':'visible-boot-sole-alpha-tangent','nativePoint':[px,py],'pointInRect':[px-x0,py-y0],'measuredAlphaAtRoundedPoint':rgba[3],'measuredRGBAAtRoundedPoint':rgba,'nativeROI':roi,'solidAlphaThresholdExclusive':128,'lowestSolidRow':py,'xSpanAtRowInclusive':[min(xs),max(xs)]})
 ground=max(c['nativePoint'][1] for c in contacts);datum=spec['datumX']-x0
 top=spec['statureTop']-y0;bottom=ground-y0;body_h=bottom-top
 pivot=[datum/rect[2],bottom/rect[3]];bx,by,bw,bh=spec['humanBounds']
 assert 0<=pivot[0]<=1 and 0<=pivot[1]<=1 and 0<=top<bottom<=rect[3]
 assert min(c['nativePoint'][0] for c in contacts)<=spec['datumX']<=max(c['nativePoint'][0] for c in contacts)
 border={}
 for t in (0,8,32,128):
  border[str(t)]=sum(a.getpixel((x,0))>t for x in range(w))+sum(a.getpixel((x,h-1))>t for x in range(w))+sum(a.getpixel((0,y))>t for y in range(h))+sum(a.getpixel((w-1,y))>t for y in range(h))
 assert border['8']==0
 return {'file':str(path.relative_to(R)),'sha256':result['sha256'],'nativeSource':result['nativeSource'],'nativeDimensions':[w,h],'dimensions':[w,h],'rect':rect,'pivot':pivot,'previewDatumX':datum,'previewStatureBounds':{'top':top,'bottom':bottom},'bodyHeight':body_h,'bodyBounds':[bx-x0,by-y0,bw,bh],'bodyBoundsNative':spec['humanBounds'],'bodyBoundsEncoding':'[x,y,width,height], relative to rect; native form also retained','bodyBoundsMethod':'Visually annotated anatomical AABB excluding four ribbons/yoke; hair/helmet top and boot alpha appuis checked in native source. Beauty uses whole human solid-alpha AABB. Not an equipment alpha centroid.','bodyGroundAnchorNative':[spec['datumX'],ground],'bodyGroundAnchorMethod':'Anatomical body-center projection between true foot contacts; Y is lower visible boot-sole tangent. Anchor between feet is not asserted as an actual opaque pixel.','contacts':contacts,'tentacleGroundContacts':[],'tentacleGroundContactReason':'All four appendages are held above boot-ground baseline; none is labeled as weight-bearing contact.' if spec['uid'].startswith('core__') else 'Beauty has no mechanical appendages.','alpha':{'mode':im.mode,'extrema':list(a.getextrema()),'zeroPixels':a.histogram()[0],'bboxesXYXYByThresholdExclusive':{k:list(v) for k,v in bboxes.items()},'nativeBorderPixelCountByThresholdExclusive':border,'geometryThresholdExclusive':8,'noNativePixelsChanged':True,'lowAlphaOutsideRectQualification':'Source-native alpha1..8 residuals may lie outside rect; geometry excludes only those residuals. No PNG pixels or alpha were removed.'},'displayHeight':230,'independentlyGenerated':True,'mirrored':False,'upscaled':False,'sourcePixelsEdited':False,'externalPixelEditing':False,'coverage':'static-pose','requestId':label,'direction':spec['direction'],'uid':spec['uid']}

if __name__=='__main__':
 rows={label:measure(label,spec) for label,spec in SPECS.items()}
 p=T/'GEOMETRY_MEASUREMENTS.json';assert not p.exists();p.write_text(json.dumps({'schema':'cqc.bb-nextgen.native-static-geometry/1','rows':rows,'measurementCodeSHA256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'nativePixelsEdited':False,'onlyJSONOutputsWritten':True},ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'geometry':str(p.relative_to(R)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'sources':len(rows),'nativePixelsEdited':False}))
