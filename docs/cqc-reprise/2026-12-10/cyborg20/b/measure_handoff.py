"""Read-only PNG measurement and handoff writer; never modifies image pixels."""
from pathlib import Path
from PIL import Image
import hashlib
import json
import numpy as np

ROOT = Path('/workspace/shadow-codec-ops')
OUT = Path(__file__).parent
REL = OUT.relative_to(ROOT)
SELECTION = json.loads((OUT.parent/'input/selection.json').read_text())
ROWS = {r['uid']:r for r in SELECTION['rows'] if r['productionGroup']=='b'}
LEDGER = [json.loads(x) for x in (OUT/'GENERATION_LEDGER.jsonl').read_text().splitlines()]
BY_FILE = {r.get('file'):r for r in LEDGER if r.get('file')}
REFS = json.loads((OUT/'references/index.json').read_text())['referencesByUID']
# Human-body horizontal limits and hip-center projection are visual annotations,
# not the alpha centroid of weapons, knife banks or skates.
ANNOTATIONS = {
 'core__vamp': {'right':('vamp-right-01',596,218,943), 'left':('vamp-left-02',552,207,858)},
 'core__fatman': {'right':('fatman-right-02',540,33,1000), 'left':('fatman-left-03',565,76,1054)},
 'core__amanda_pw': {'right':('amanda-right-01',508,197,802), 'left':('amanda-left-01',484,182,780)},
 'core__snake_gz': {'right':('snake-gz-right-01',517,135,894), 'left':('snake-gz-left-03',460,144,819)},
 'core__jonathan_mpo': {'right':('jonathan-mpo-right-02',482,190,801), 'left':('jonathan-mpo-left-05',465,213,740)},
}

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()

def bbox(a,t):
 ys,xs=np.where(a>t)
 return [int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)] if len(xs) else None

def measure(uid,direction,spec):
 name,hipx,bodyx0,bodyx1=spec
 f='candidates/'+name+'.png';p=OUT/f;im=Image.open(p);arr=np.asarray(im);a=arr[:,:,3]
 h,w=a.shape;bb=bbox(a,8);rx=max(0,bb[0]-3);ry=max(0,bb[1]-3)
 ex=min(w,bb[2]+3);ey=min(h,bb[3]+3);rect=[rx,ry,ex-rx,ey-ry]
 contacts=[]
 for side,x0,x1 in [('screenLeftFoot',0,hipx),('screenRightFoot',hipx,w)]:
  y0=h-260;roi=a[y0:h,x0:x1];ys,xs=np.where(roi>128)
  yy=int(ys.max()+y0);xx=np.where(a[yy,x0:x1]>128)[0]+x0
  px=(int(xx.min())+int(xx.max()))/2
  # Browser Math.round differs from Python's ties-to-even. These two rows
  # have a non-solid midpoint neighbor; use the nearest actual solid pixel.
  if (uid,direction,side) in [('core__vamp','left','screenRightFoot'),('core__amanda_pw','left','screenLeftFoot')]:
   px=int(xx[np.argmin(np.abs(xx-px))])
  rounded=int(np.floor(px+0.5))
  contacts.append({'name':side,'kind':'visible-inline-wheel-alpha-tangent' if uid=='core__fatman' else 'visible-boot-sole-alpha-tangent','nativePoint':[px,yy],'pointInRect':[px-rx,yy-ry],'measuredAlphaAtRoundedPoint':int(a[yy,rounded]),'measuredRGBAAtRoundedPoint':arr[yy,rounded,:].tolist(),'nativeROI':[x0,y0,x1,h],'solidAlphaThresholdExclusive':128,'lowestSolidRow':yy,'xSpanAtRowInclusive':[int(xx.min()),int(xx.max())]})
 floor=max(c['nativePoint'][1] for c in contacts)
 # Cranial top from opaque upper body, excluding side equipment.
 headroi=a[:300,max(0,hipx-240):min(w,hipx+240)]
 headtop=int(np.where(headroi>128)[0].min())
 bodyh=floor-headtop
 pvt=[(hipx-rx)/rect[2],(floor-ry)/rect[3]]
 border=np.concatenate([a[0,:],a[-1,:],a[1:-1,0],a[1:-1,-1]])
 alpha={'mode':im.mode,'extrema':[int(a.min()),int(a.max())],'zeroPixels':int(np.count_nonzero(a==0)),'bboxesXYXYByThresholdExclusive':{str(t):bbox(a,t) for t in [0,8,32,128,250]},'nativeBorderPixelCountByThresholdExclusive':{str(t):int(np.count_nonzero(border>t)) for t in [0,8,32,128]},'geometryThresholdExclusive':8,'noNativePixelsChanged':True,'lowAlphaOutsideRectQualification':'Native alpha1..8 residuals remain byte-identical. Geometry excludes these residuals only; source alpha was never cleared or edited.'}
 rec=BY_FILE[f]
 assert sha(p)==rec['sha256']==sha(Path(rec['nativeSource']))
 return {'file':str(REL/f),'sha256':sha(p),'nativeSource':rec['nativeSource'],'nativeDimensions':[w,h],'dimensions':[w,h],'rect':rect,'pivot':pvt,'previewDatumX':hipx-rx,'previewStatureBounds':{'top':headtop-ry,'bottom':floor-ry},'bodyHeight':bodyh,'bodyBounds':[bodyx0-rx,headtop-ry,bodyx1-bodyx0,floor-headtop+1],'bodyBoundsNative':[bodyx0,headtop,bodyx1-bodyx0,floor-headtop+1],'bodyBoundsEncoding':'[x,y,width,height], relative to rect; native form also retained','bodyBoundsMethod':'Human silhouette AABB visually annotated in native source, excludes projecting weapons; stature top and ground independently read from alpha>128. Horizontal limits are annotations, not a claim of exact source mesh.','bodyGroundAnchorNative':[hipx,floor],'bodyGroundAnchorMethod':'Visual anatomical hip-center X projected to lower true foot/wheel tangent. Not an equipment alpha centroid; between-feet point need not itself be opaque.','contacts':contacts,'alpha':alpha,'displayHeight':ROWS[uid]['displayHeight'],'independentlyGenerated':True,'mirrored':False,'upscaled':False,'sourcePixelsEdited':False,'externalPixelEditing':False,'coverage':'static-pose','requestId':rec['requestId'],'direction':direction,'uid':uid}

costumes=[]
for uid,views in ANNOTATIONS.items():
 row=ROWS[uid]
 limits=['Original invented full replacement chassis, not a canonical or official alternate outfit.','One authored static guard pose per direction; no new animation or original-game mesh/texture reproduction.','Each PNG is a native image_gen output copied byte-identically; no mirroring, upscaling, pixel compositing, alpha cleanup or recolor.','Material microdetail and hidden mechanics are invented; exact facial mesh, every seam and calibrated source color are not certified.','Original atlas is continuity only. displayHeight is exactly the selection value; anatomy and ground metadata are supplied separately for runtime calibration.']
 if uid=='core__vamp': limits+=['Official coat artwork supports MGS2 face/hair identity only; coat excluded. Original pool-boss scars/abdomen asymmetry follow selection capture descriptions, not newly re-fetched pool-game frames.']
 if uid=='core__fatman': limits+=['Five wheels per skate retained. Anatomical LEFT weapon hand is a consistent design choice; its canonical handedness is not certified by the archived publisher concept.']
 if uid=='core__snake_gz': limits+=['GZ right eyepatch and original Big Boss age/hair are reference-backed. Suppressed pistol is an authored reconstruction; exact WU integral barrel topology is not certified by the selected official screenshots.']
 if uid=='core__jonathan_mpo': limits+=['LPArchive first-recruit portrait/cutscene supports dark full balaclava and Jonathan recruitment identity, not hidden palette, knit pattern, PSP hardware fidelity or rifle microgeometry.','AK47 is slung on anatomical RIGHT shoulder to LEFT hip in the invented static guard; receiver mostly occluded behind body. Prior in-hand attempts remain archived and rejected.']
 refs=[r for r in REFS[uid] if '37-POpsU5031' not in r['file']]
 c={'uid':uid,'id':'cyborg','costumeId':'cyborg','family':'cyborg','kind':'original-design','label':'Châssis cybernétique','coverage':'static-pose','displayHeight':row['displayHeight'],'officialAlternateCostume':False,'originalAppearancePreserved':True,'incarnation':row['baseOriginal']['incarnation'],'right':measure(uid,'right',views['right']),'left':measure(uid,'left',views['left']),'references':refs,'limits':limits,'fidelityStatus':'closest_supported','absolute1to1Certified':False,'qaStatus':'independent-pair-review-pending-final-geometry'}
 costumes.append(c)

selected={v[0] for views in ANNOTATIONS.values() for v in views.values()}
rejected=[{'requestId':r['requestId'],'file':str(REL/r['file']),'reason':r.get('reason') or r.get('concern') or 'Superseded after independent pair review for anatomy, orientation or five-wheel skate continuity; native PNG retained unchanged.'} for r in LEDGER if r.get('file') and Path(r['file']).stem not in selected]
handoff={'schema':'cqc.cyborg20-costume-handoff/1','group':'b','costumes':costumes,'geometryEncoding':{'rect':'[x,y,width,height] native PNG pixels with3px margin around alpha>8 bbox','pivot':'normalized anatomical hip-center X and lower visible real sole/wheel floor Y, relative to rect','previewDatumX':'anatomical hip-center X relative to rect; equals pivot[0]*rect[2]','previewStatureBounds':'top cranial opaque silhouette and lower foot/wheel floor Y, relative to rect','bodyHeight':'previewStatureBounds.bottom-top','bodyBounds':'[x,y,width,height] visual human-body AABB relative to rect, excluding projecting weapon equipment','contacts':'individual source alpha>128 tangent rows for screen-side boot or rollerwheel contacts','transparentGeometryThresholdExclusive':8},'references':str(REL/'references/index.json'),'generationLedger':str(REL/'GENERATION_LEDGER.jsonl'),'geometryReport':str(REL/'GEOMETRY_MEASUREMENTS.json'),'refusals':[r for r in LEDGER if r.get('status')=='refused'],'rejectedAttempts':rejected,'nativePixelsEdited':False,'publicAssetsWritten':False,'runtimeRegistryCatalogChanges':False,'fidelityStatus':'closest_supported','absolute1to1Certified':False}
(OUT/'handoff.json').write_text(json.dumps(handoff,ensure_ascii=False,indent=2)+'\n')
(OUT/'GEOMETRY_MEASUREMENTS.json').write_text(json.dumps({'schema':'cqc.cyborg20-native-geometry/1','group':'b','views':[{k:v for k,v in c[d].items()} for c in costumes for d in ['right','left']],'sourceBytesPreserved':True,'geometryOnlyNoPixelChanges':True},ensure_ascii=False,indent=2)+'\n')
print(json.dumps([{'uid':c['uid'],'displayHeight':c['displayHeight'],'right':{'native':c['right']['nativeDimensions'],'rect':c['right']['rect'],'bodyHeight':c['right']['bodyHeight'],'pivot':c['right']['pivot']},'left':{'native':c['left']['nativeDimensions'],'rect':c['left']['rect'],'bodyHeight':c['left']['bodyHeight'],'pivot':c['left']['pivot']}} for c in costumes],indent=2))
