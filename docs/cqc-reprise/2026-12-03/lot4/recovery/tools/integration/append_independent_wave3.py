import json, hashlib
from pathlib import Path
from PIL import Image
work=Path('/tmp/cqc-lot4-20261203'); repo=Path('/workspace/shadow-codec-ops'); runtime=repo/'public/cqc'; report=work/'integration/independent-original-art-review.json'
sha=lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
physical={
('core__solid','zombie'):{'notes':['Original1998 MGS1 young clean-shaven SolidSnake identity retained: brown swept short mullet, navy bandana, high collar, lightgrey sleeves/cargo legs and dark padded torso/waist pouches; no OldSnake moustache, BigBoss eyepatch, Venom horn or red prosthesis.','Visible necrosis, cheek cavities/teeth, cloudy eyes, exposed forearm/hand and leg damage make the zombie family readable. Two connected arms/two legs, covered trunk/hips and complete grounded boots in two opposing FRONT3quarter poses.','Perspective-inconsistent extra thigh holsters from the earlier draft are absent on the current accepted SHA; no asymmetric canonical equipment is switched.']},
('core__solid','furry'):{'notes':['Actual grey-white husky/wolf muzzle, pointed ears, furred hands/feet and one sacral tail per figure; brown swept cranial fur, navy bandana and original MGS1 high-collar padded grey/navy suit retain the exact-era identity codes.','Both figures show the front chest/waist suit, facing opposite directions with attached complete limbs and grounded armored wolf feet. No extra thigh holsters, patch, horn or red prosthetic limb.','Body stature excludes pointed ears/tail, while the full-source crop preserves those appendages. Native width is1535 pixels; no padding or artificial upscaling was inferred.']},
('core__raiden','survive'):{'notes':['Released Revengeance R-01Raiden silver-haired face, LEFT patch, mechanical lower jaw and fully mechanical limbs/actuator feet retained; no human MGS2 or MGS4/R00 body substitution. Original source screenshot shows the same LEFT patch/sheath topology.','Both views show FRONT chest armor. Anatomical LEFT patch and LEFT hip sheath stay imageRIGHT in BOTH orientations. Opposite pose is not a mirrored whole sprite; asymmetrical survival pack and rope placement read coherently.','Patched olive poncho, collar rebreather/filter, rope/pouches and backpack canister are original Dite additions over a visibly mechanical Rising body; no new biological arms/legs. Complete stance supported by the mechanical feet, with narrow source hair margin and no opaque edge clipping.']},
('core__snake_mgs2','retro'):{'notes':['Fresh deliberate stepped-outline/block-cluster drawing of the original MGS2 adult SolidSnake: brown mullet/stubble, bluegrey bandana and high-collar sneaking suit, chest webbing, pouches, gloves, knee/elbow pads and boots match the era-specific Konami illustration.','Both chest-facing figures are FRONT3quarter. Anatomical RIGHT thigh holster remains imageLEFT in BOTH orientations, with attached straps and complete opposite-direction poses. No MGS1/OldSnake/NakedSnake fusion.','Pixel presentation is visible fresh art, not merely removed/blurred pixels from the existing HD atlas. The exact raw ImageGen bytes match the public PNG; no post-generation downscale/filter was applied.']},
('core__meryl_mgs4','retro'):{'notes':['Fresh block-cluster/stepped-outline drawing of adult MGS4 Meryl with short red bob/dark headband, green high collar and elbow sleeves, tan carrier/pouches, beige cargo, pale knee protection and tan boots. No MGS1 outfit or age substitution.','Source and both FRONT3quarter poses agree: diagonal strap runs anatomical LEFT shoulder=imageRIGHT to RIGHT hip=imageLEFT; RIGHT thigh holster remains imageLEFT in BOTH. This follows the physical Konami source regardless of the older producer prompt wording.','Two attached complete figures are grounded. Visible gold ear ornaments are a small stylized, unattested detail in this saved full-body source; retain an explicit closest-match limitation rather than certify their exact size/shape. No blocking identity or silhouette error was established.','Native public PNG bytes match its raw ImageGen generation; fresh retro art is admitted visually, not as an exact historical hardware palette/grid.'],'extraLimits':['Meryl gold ear jewelry is not resolved by the saved primary full-body render; exact ornament shape/size remains unverified.']},
('core__vamp_mgs4','furry'):{'notes':['Actual black-panther muzzle/fangs, charcoal rosetted fur, ears and one long sacral tail per figure, with long black cranial fur/LEFT forelock and goatee-like tuft. Mature MGS4 Vamp silhouette, dog tags, cross straps, dark asymmetric trousers and shin/foot armor remain recognizable.','Both chest-facing views are FRONT3quarter. Anatomical LEFT olive sleeve/long forelock remain imageRIGHT; RIGHT exposed furry arm and RIGHT-thigh sheathed blade remain imageLEFT in BOTH. No side switch inferred from head direction.','Tail curves remain complete with margin and join behind the pelvis; ears/tail are excluded from stature/foot-support datum. Attached limbs and plated feet make coherent grounded stances.']}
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
assert total==6
d['status']='in_progress';d['reviewedNativeSources']=len(d['items']);d['reviewedNativeViews']=len(d['items'])*2;d['blockingFindings']=[{'uid':r['uid'],'id':r['id'],'sha256':r['sha256'],'notes':r['notes']} for r in d['items'] if r['status']=='revision_required'];report.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print('Signed',total,'new reviews;',len(d['items']),'total native sheets,',len(d['blockingFindings']),'blocking findings')
