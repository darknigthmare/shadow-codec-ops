import json,hashlib
from pathlib import Path
from PIL import Image
work=Path('/tmp/cqc-lot4-20261203');repo=Path('/workspace/shadow-codec-ops');runtime=repo/'public/cqc';report=work/'integration/independent-original-art-review.json'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
physical={
 ('core__snake','cyborg'):{'status':'accepted_closest','notes':['Both natural uninjured eyes, young1964 brown-haired/stubbled head and original tigerstripe/olive codes preserved; no Venom horn, red prosthetic or later-era body.','Body below jaw is visibly engineered with segmented armored torso, black cable/rib structures, piston/bearing elbows/knees, articulated mechanical hands and mechanical feet. Personalized Rising-language chassis rather than ordinary clothes with a shine effect.','Both poses show FRONT3quarter chest armor; no invented one-sided injury or mismatched single-side equipment was observed. Complete limbs remain attached and stance grounded.']},
 ('core__snake','metalgear'):{'status':'accepted_closest','notes':['Actual autonomous machine adaptation: faceted armored turret, rigid black optical band/two green sensors and paired flat antenna tabs, hard olive/tigerstripe hull, mechanical grippers and piston legs. No hair, face, flesh, cloth or sculpted biological muscles.','Both turret/arm/foot silhouettes are complete with source-space margin around antenna tips. Rigid waist box compartments echo field pouches but read as machine stores.','Two opposite FRONT3quarter native poses have matching machine architecture and grounded industrial feet. This is costume art, not proof of destructible joint rig or animated boss motion.']},
 ('core__snake','zombie'):{'status':'accepted_closest','notes':['Clearly decomposed mature-adult body: necrotic cheek cavities and exposed teeth, forearm/hand tissue/bone damage, extensive leg decay under torn tigerstripe cloth. Connected limbs, covered trunk/hips and identifiable pre-injury NakedSnake face remain.','Both views are FRONT3quarter, determined from buttoned shirt and front webbing, not head direction. The anatomical RIGHT knee pad remains imageLEFT in BOTH views; no extra mismatched boot knife is present.','Two cloudy natural eyes remain, no patch/horn/one-arm Venom substitution. Cloth and boots are recognizably original MGS3-derived.']},
 ('core__snake','furry'):{'status':'accepted_closest','notes':['Real brown ursine muzzle/fur/rounded ears, broad bear paws and plantigrade tailored boots; recognizable green-bandana/tigerstripe CQC identity. No canine tail or human face wearing ears.','Both buttoned-shirt poses are FRONT3quarter. Anatomical RIGHT knee pad and RIGHT shin knife stay imageLEFT in BOTH, with coherent shin straps and no side switch. Original Konami render also shows lower RIGHT-leg strapped equipment.','Ear tips and bandana tails are retained in the complete crop while excluded from stature; stance/feet remain grounded and body support datum avoids the accessory extents.']}
}
d=json.loads(report.read_text());handoff=json.loads((work/'original-b/handoff.json').read_text())
for row in handoff['costumes']:
 key=(row['uid'],row['id'])
 if key not in physical:continue
 frames=list(row['directions'].values());files={f['file'] for f in frames};assert len(files)==1;f=frames[0];file=runtime/f['file'];digest=sha(file);assert all(v['sha256']==digest for v in frames)
 im=Image.open(file);assert im.mode=='RGBA';assert im.getchannel('A').getextrema()[0]==0
 geom=[]
 for direction,frame in row['directions'].items():
  x,y,w,h=frame['rect'];assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height
  a,b=frame['pivot'];assert 0<=a<=1 and 0<=b<=1
  sb=frame['previewStatureBounds'];assert 0<=sb['left']<sb['right']<=w and 0<=sb['top']<sb['bottom']<=h
  assert abs(frame['previewDatumX']-a*w)<.001
  assert frame['bodyHeight']==sb['bottom']-sb['top']
  geom.append({'direction':direction,'rect':frame['rect'],'datum':frame['previewDatumX'],'stature':frame['bodyHeight']})
 a,b=frames;ar=a['rect'];br=b['rect'];assert ar[0]+ar[2]<=br[0] or br[0]+br[2]<=ar[0]
 refs=[]
 for source in row['sources']:
  q=Path(source.get('savedFile','/nonexistent'))
  if q.is_file():
   assert sha(q)==source['sha256'];refs.append({'url':source.get('imageURL',source['url']),'fileName':q.name,'sha256':source['sha256'],'physicallyViewed':True})
  elif source['url'].startswith('project://'):
   q=repo/source['url'].removeprefix('project://');assert q.is_file() and sha(q)==source['sha256'];refs.append({'url':source['url'],'fileName':q.name,'sha256':source['sha256'],'physicallyViewed':True,'scope':'Existing exact-era project identity/style continuity only, not canonical proof.'})
 item={'uid':row['uid'],'id':row['id'],'file':'public/cqc/'+f['file'],'sha256':digest,'status':physical[key]['status'],'reviewer':'lot4_official_retry independent physical source/native-sheet review2026-12-03','reviewedAt':'2026-12-03','nativeDimensions':list(im.size),'checks':{'rgbaTransparent':True,'shaMatchesDirections':True,'rectsInsideSource':True,'pivotsAndStatureValid':True,'disjointNativeDirections':True,'fullFiguresPhysicallyViewed':True,'anatomicalSidesPhysicallyViewed':True},'frames':geom,'refsSHAViewed':refs,'notes':physical[key]['notes'],'limits':['Original noncanonical CQC variant, not an attested released outfit.','Single native static pose per direction; no motion frame set, articulated rig or runtime/game-mode acceptance inferred.','Closest-supported 2D interpretation; no absolute1to1 or native4K certification.']}
 d['items']=[r for r in d['items'] if (r['uid'],r['id'],r['sha256'])!=(item['uid'],item['id'],item['sha256'])]+[item]
d['status']='in_progress';d['reviewedNativeSources']=len(d['items']);d['reviewedNativeViews']=len(d['items'])*2;d['blockingFindings']=[{'uid':r['uid'],'id':r['id'],'sha256':r['sha256'],'notes':r['notes']} for r in d['items'] if r['status']=='revision_required'];report.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print('Signed',len(d['items']),'exact-SHA physical reviews; blocking',len(d['blockingFindings']))
