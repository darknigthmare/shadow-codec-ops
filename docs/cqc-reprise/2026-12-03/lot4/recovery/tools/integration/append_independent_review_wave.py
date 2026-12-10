"""Append only manually physically reviewed exact-SHA images; never edit producer data/art.
Usage: python append_independent_review_wave.py /path/to/physical-review-wave.json
The input must name each producer, uid/id, expected source and reference SHAs, notes.
"""
import json, hashlib, sys
from pathlib import Path
from PIL import Image
work=Path('/tmp/cqc-lot4-20261203');repo=Path('/workspace/shadow-codec-ops');runtime=repo/'public/cqc';report=work/'integration/independent-original-art-review.json'
sha=lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
spec=json.loads(Path(sys.argv[1]).read_text());d=json.loads(report.read_text())
for physical in spec['physicallyReviewedItems']:
 producer=physical['producer'];assert producer in ('original-a','original-b','original-c')
 h=json.loads((work/producer/'handoff.json').read_text());rows=h.get('items',h.get('costumes'));assert rows is not None
 row=next(r for r in rows if (r['uid'],r['id'])==(physical['uid'],physical['id']))
 fs=row.get('frames') or [dict(v,direction=k) for k,v in row['directions'].items()]
 assert len(fs)==2 and {f['direction'] for f in fs}=={'left','right'}
 assert len({f['file'] for f in fs})==1
 file=runtime/fs[0]['file'];digest=sha(file);assert digest==physical['sha256'] and all(f['sha256']==digest for f in fs)
 im=Image.open(file);assert im.mode=='RGBA' and im.getchannel('A').getextrema()[0]==0
 assert list(im.size)==row['nativeDimensions']
 raw=row.get('rawGeneration',row.get('sourceImage'));assert raw and sha(raw)==digest
 geom=[]
 for f in fs:
  x,y,w,h=f['rect'];assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height
  a,b=f['pivot'];assert 0<=a<=1 and 0<=b<=1
  sb=f['previewStatureBounds'];assert 0<=sb['left']<sb['right']<=w and 0<=sb['top']<sb['bottom']<=h
  assert abs(f['previewDatumX']-a*w)<.001 and f['bodyHeight']==sb['bottom']-sb['top']
  geom.append({'direction':f['direction'],'rect':f['rect'],'datum':f['previewDatumX'],'stature':f['bodyHeight']})
 ar,br=[f['rect'] for f in fs];assert ar[0]+ar[2]<=br[0] or br[0]+br[2]<=ar[0]
 refs=[]
 for s in row['sources']:
  p=Path(s.get('savedFile','/nonexistent'))
  if not p.is_file():p=repo/s['url'].removeprefix('project://')
  assert p.is_file() and sha(p)==s['sha256'] and s['sha256'] in physical['physicallyViewedReferenceSHAs']
  refs.append({'url':s.get('imageURL',s['url']),'fileName':p.name,'sha256':s['sha256'],'physicallyViewed':True})
 item={'uid':row['uid'],'id':row['id'],'file':'public/cqc/'+fs[0]['file'],'sha256':digest,'status':physical.get('status','accepted_closest'),'reviewer':'lot4_official_retry independent physical source/native-sheet review2026-12-03','reviewedAt':'2026-12-03','nativeDimensions':list(im.size),'reviewedNativeSource':raw,'checks':{'rgbaTransparent':True,'shaMatchesDirections':True,'sourceIdenticalToRawGeneration':True,'rectsInsideSource':True,'pivotsAndStatureValid':True,'disjointNativeDirections':True,'fullFiguresPhysicallyViewed':True,'anatomicalSidesPhysicallyViewed':True},'frames':geom,'refsSHAViewed':refs,'notes':physical['notes'],'limits':['Original noncanonical CQC variant, not an attested released outfit.','Single native static pose per direction; no motion frame set, articulated rig or runtime/game-mode acceptance inferred.','Closest-supported 2D interpretation; no absolute1to1 or native4K certification.']+physical.get('extraLimits',[])}
 assert item['status'] in ('accepted_closest','revision_required')
 if row['family']=='retro':
  item['limits'].append('New retro visual interpretation; not an exact MSX16-color palette or hardware-grid certification.')
  item['pixelPresentationQualification']={'newDrawingVisuallyReviewed':True,'rawGenerationSHAEqualsPublic':True,'certifiedHistoricalHardwarePalette':False,'certifiedHardwarePixelGrid':False}

 for previous in d['items']:
  if (previous['uid'],previous['id'])==(item['uid'],item['id']) and previous['sha256']!=item['sha256'] and previous['status']=='revision_required' and item['status']=='accepted_closest':
   previous['supersededByAcceptedSHA256']=item['sha256']
 d['items']=[r for r in d['items'] if (r['uid'],r['id'],r['sha256'])!=(item['uid'],item['id'],item['sha256'])]+[item]
d['acceptedNativeSources']=sum(r['status']=='accepted_closest' for r in d['items']);d['revisionRequiredNativeSources']=sum(r['status']=='revision_required' and not r.get('supersededByAcceptedSHA256') for r in d['items']);d['supersededRejectedSources']=sum(bool(r.get('supersededByAcceptedSHA256')) for r in d['items']);d['status']='in_progress';d['reviewedNativeSources']=len(d['items']);d['reviewedNativeViews']=len(d['items'])*2;d['blockingFindings']=[{'uid':r['uid'],'id':r['id'],'sha256':r['sha256'],'notes':r['notes']} for r in d['items'] if r['status']=='revision_required' and not r.get('supersededByAcceptedSHA256')];report.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print('Signed',len(spec['physicallyReviewedItems']),'new physical reviews;',len(d['items']),'total native sheets,',len(d['blockingFindings']),'blocking findings')
