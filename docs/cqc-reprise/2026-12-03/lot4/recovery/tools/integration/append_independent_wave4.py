import json, hashlib
from pathlib import Path
from PIL import Image
work=Path('/tmp/cqc-lot4-20261203'); repo=Path('/workspace/shadow-codec-ops'); runtime=repo/'public/cqc'; report=work/'integration/independent-original-art-review.json'
sha=lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
physical={
('core__raiden','zombie'):{'notes':['Released R-01Raiden silver-haired head, LEFT patch and actual mechanical lower jaw retained. Necrotic upper-face cheek cavities, dead remaining RIGHT eye and brittle hair make the original zombie variant readable without inventing a human torso/legs.','Rest of body is corroded pointed black/silver armor, damaged synthetic drive bundles, attached actuator limbs and metal hands/feet. Both chest-facing views are FRONT3quarter; anatomical LEFT patch and LEFT hip sheath stay imageRIGHT in BOTH.','Complete attached limbs, mechanical feet and sheath remain in the native canvas with transparent margins. Damage shapes vary with independently drawn perspective; this is static noncanonical art, not proof of simulated metal destruction.']},
('core__raiden','metalgear'):{'notes':['True autonomous machine with faceted cockpit turret, red optical slit, two broad rigid silver cooling vanes, black/silver braced hull, gold bearings/fasteners, paired forearm blades and industrial grippers/piston legs. No hair, face, human eyes, flesh, literal cloth or sculpted biological muscles.','Rising identity codes remain in the black/silver/gold palette, chest architecture and blade equipment. Vanes are plainly rigid radiator structures rather than human hair; both blade tips, fingers, feet and turret are complete.','Two opposite FRONT3quarter native poses have matching paired machine architecture and grounded hard feet. Source alpha margin is intact; invisible RGB beneath alpha0 is not part of the production silhouette.']},
('core__raiden','furry'):{'notes':['Real silver-white canine upper muzzle/head, pointed ears, swept cranial fur and one sacral furred stabilizer tail; black/silver mechanical lower jaw/muzzle braces remain visible. Distinct from a human head with animal ears.','R-01 mechanical body is retained below the head: pointed black/silver armor, gold structural details, synthetic drive bundles, articulated metal paw-hands and digitigrade actuator feet. No biological human torso/legs or MGS4/R00 body substitution.','Both chest-facing figures are FRONT3quarter. Anatomical LEFT patch and LEFT hip sheath stay imageRIGHT in BOTH directions, RIGHT natural eye remains visible. Complete ears/tails are retained in crops but excluded from stature; both stances are grounded.']}
}
d=json.loads(report.read_text()); total=0
for producer,keyname in [('original-a','items'),('original-b','costumes')]:
 h=json.loads((work/producer/'handoff.json').read_text())
 for row in h[keyname]:
  key=(row['uid'],row['id'])
  if key not in physical: continue
  fs=row.get('frames') or [dict(v,direction=k) for k,v in row['directions'].items()]
  files={f['file'] for f in fs}; assert len(files)==1
  file=runtime/fs[0]['file']; digest=sha(file); assert all(f['sha256']==digest for f in fs)
  im=Image.open(file); assert im.mode=='RGBA'; alpha=im.getchannel('A'); assert alpha.getextrema()[0]==0
  assert list(im.size)==row['nativeDimensions']
  raw=row.get('rawGeneration',row.get('sourceImage')); assert raw and sha(raw)==digest
  geom=[]
  for f in fs:
   x,y,w,h=f['rect']; assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height
   a,b=f['pivot']; assert 0<=a<=1 and 0<=b<=1
   sb=f['previewStatureBounds']; assert 0<=sb['left']<sb['right']<=w and 0<=sb['top']<sb['bottom']<=h
   assert abs(f['previewDatumX']-a*w)<.001 and f['bodyHeight']==sb['bottom']-sb['top']
   geom.append({'direction':f['direction'],'rect':f['rect'],'datum':f['previewDatumX'],'stature':f['bodyHeight']})
  ar,br=[f['rect'] for f in fs];assert ar[0]+ar[2]<=br[0] or br[0]+br[2]<=ar[0]
  refs=[]
  for s in row['sources']:
   p=Path(s.get('savedFile','/nonexistent'))
   if not p.is_file():p=repo/s['url'].removeprefix('project://')
   assert p.is_file() and sha(p)==s['sha256']
   refs.append({'url':s.get('imageURL',s['url']),'fileName':p.name,'sha256':s['sha256'],'physicallyViewed':True})
  item={'uid':row['uid'],'id':row['id'],'file':'public/cqc/'+fs[0]['file'],'sha256':digest,'status':'accepted_closest','reviewer':'lot4_official_retry independent physical source/native-sheet review2026-12-03','reviewedAt':'2026-12-03','nativeDimensions':list(im.size),'checks':{'rgbaTransparent':True,'shaMatchesDirections':True,'sourceIdenticalToRawGeneration':True,'rectsInsideSource':True,'pivotsAndStatureValid':True,'disjointNativeDirections':True,'fullFiguresPhysicallyViewed':True,'anatomicalSidesPhysicallyViewed':True},'frames':geom,'refsSHAViewed':refs,'notes':physical[key]['notes'],'limits':['Original noncanonical CQC variant, not an attested released outfit.','Single native static pose per direction; no motion frame set, articulated rig or runtime/game-mode acceptance inferred.','Closest-supported 2D interpretation; no absolute1to1 or native4K certification.']+physical[key].get('extraLimits',[])}
  if row['family']=='retro':
   item['limits'].append('New retro visual interpretation; not an exact MSX16-color palette or hardware-grid certification.')
   item['pixelPresentationQualification']={'newDrawingVisuallyReviewed':True,'rawGenerationSHAEqualsPublic':True,'certifiedHistoricalHardwarePalette':False,'certifiedHardwarePixelGrid':False}
  d['items']=[r for r in d['items'] if (r['uid'],r['id'],r['sha256'])!=(item['uid'],item['id'],item['sha256'])]+[item]; total+=1
assert total==3
d['status']='in_progress';d['reviewedNativeSources']=len(d['items']);d['reviewedNativeViews']=len(d['items'])*2;d['blockingFindings']=[{'uid':r['uid'],'id':r['id'],'sha256':r['sha256'],'notes':r['notes']} for r in d['items'] if r['status']=='revision_required'];report.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print('Signed',total,'new reviews;',len(d['items']),'total native sheets,',len(d['blockingFindings']),'blocking findings')
