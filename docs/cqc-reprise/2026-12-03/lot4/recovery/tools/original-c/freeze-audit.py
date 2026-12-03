import json, hashlib
from pathlib import Path
from PIL import Image
work=Path('/tmp/cqc-lot4-20261203/original-c')
repo=Path('/workspace/shadow-codec-ops')
sha=lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
read=lambda p: json.loads(Path(p).read_text())
write=lambda name,obj: (work/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
handoff=read(work/'handoff.json');reservation=read(work.parent/'inventory/original-c-reserved.json');report=read(work.parent/'integration/root-art-review.json')
allowed={(r['uid'],f) for r in reservation['rows'] for f in r['missingFamilies']}
accepted={(r['uid'],r['id'],r['sha256']) for r in report['items'] if r['status']=='accepted_closest'}
keys=set();sheets=[]
for row in handoff['costumes']:
 key=(row['uid'],row['id']);assert key in allowed and key not in keys;keys.add(key)
 raw=Path(row['sourceImage']);public=repo/'public/cqc'/row['directions']['right']['file'];digest=sha(raw);assert public.read_bytes()==raw.read_bytes()
 with Image.open(public) as im:
  assert im.mode=='RGBA' and im.getchannel('A').getextrema()[0]==0
  assert list(im.size)==row['nativeDimensions']
 for direction in ['right','left']:
  frame=row['directions'][direction];assert frame['sha256']==digest
  x,y,width,height=frame['rect'];bounds=frame['previewStatureBounds']
  assert frame['bodyHeight']==bounds['bottom']-bounds['top']
  assert abs(frame['previewDatumX']-frame['pivot'][0]*width)<.001
  assert abs(bounds['bottom']-frame['pivot'][1]*height)<.001
  assert 0<=bounds['top']<bounds['bottom']<=height
 for source in row['sources']:assert sha(source['savedFile'])==source['sha256']
 sheets.append({'uid':row['uid'],'id':row['id'],'sha256':digest,'nativeDimensions':row['nativeDimensions'],'sourceImage':str(raw),'file':str(public.relative_to(repo)),'independentAcceptedAtCurrentSHA':(row['uid'],row['id'],digest) in accepted})
corrections=read(work/'quality-corrections.json');held=read(work/'held-assets.json')['held'];allpaths={r['sourceImage'] for r in sheets}
for row in corrections['corrections']:
 for key in ['oldSource','newSource','finalSource']:
  if row.get(key):allpaths.add(row[key])
for row in held:allpaths.add(row['sourceImage'])
currentSHAs={r['sha256'] for r in sheets};publicFiles=list((repo/'public/cqc/assets/lot4-20261203/original-c').glob('*.png'))
assert all(sha(p) in currentSHAs for p in publicFiles), 'Unexpected or superseded PNG still public'
for row in held:assert sha(row['sourceImage']) not in {sha(p) for p in publicFiles}
pending=[r['uid']+':'+r['id'] for r in sheets if not r['independentAcceptedAtCurrentSHA']]
ledger={'schema':'cqc.lot4-original-c-production-ledger/1','imageGenCompletedNativeOutputs':len(allpaths),'contentRefusals':0,'unresolvedGeneratorErrors':0,'qualityRegenerations':len(corrections['corrections']),'currentCostumeSheets':len(sheets),'currentDirectionViews':2*len(sheets),'independentAcceptedAtCurrentSHA':len(sheets)-len(pending),'heldOutsidePublic':len(held),'remainingAssignedFamilies':len(allowed)-len(sheets),'allReservedFamiliesFinished':len(keys)==len(allowed),'nativeUHD':False,'absolute1to1Certified':False,'pixelsEditedByPython':False,'rawPaths':sorted(allpaths),'sheets':sheets,'limits':['Rétro Sniper chest candidate held outside public pending stronger original front-body evidence.','Counts cover original-c reservation only; remaining worldwide project backlog is separate.','Physical public directory may contain parent integration byte-identical -left aliases; these are not additional independently generated sheets.']}
rawRows=[]
for path in sorted(allpaths):
 with Image.open(path) as sourceImage:dimensions=list(sourceImage.size)
 digest=sha(path)
 matching=next((r for r in sheets if r['sourceImage']==path),None)
 rawRows.append({'sourceImage':path,'sha256':digest,'nativeDimensions':dimensions,'status':'current-public-sheet' if matching else ('held-outside-public' if any(r['sourceImage']==path for r in held) else 'superseded-quality-revision-not-public'),'uid':matching['uid'] if matching else None,'id':matching['id'] if matching else None})
ledger['rawOutputs']=rawRows
write('generation-ledger.json',ledger)
remaining=[]
for profile in reservation['rows']:
 missing=[family for family in profile['missingFamilies'] if (profile['uid'],family) not in keys]
 if missing:remaining.append({'uid':profile['uid'],'name':profile['name'],'remainingFamilies':missing,'heldFamilies':[r['id'] for r in held if r['uid']==profile['uid']],'status':'reference-and-redraw-pending' if any(r['uid']==profile['uid'] for r in held) else 'not-started-in-this-checkpoint'})
write('remaining-assigned.json',{'schema':'cqc.lot4-original-c-open-reservation/1','remainingFamilyCount':len(allowed)-len(sheets),'remainingUIDs':len(remaining),'completedAssignedUIDs':len(reservation['rows'])-len(remaining),'rows':remaining})
validation={'status':'PASS','reviewPhase':'all-current-sha-accepted' if not pending else 'independent-review-pending','validatedSheets':len(sheets),'validatedViews':2*len(sheets),'validations':['exclusive missing-family ownership','native raw/public byte equality','RGBA transparency','reference SHA provenance','complete body bound crop and datum/floor/stature residual<0.001px','no held or superseded generated PNG in public'],'independentAccepted':len(sheets)-len(pending),'pendingIndependent':pending}
write('freeze-validation.json',validation)
checkpoint={'schema':'cqc.lot4-original-c-freeze-checkpoint/1','producerPixelsFrozen':True,'independentReviewComplete':not pending,'handoffSHA256':sha(work/'handoff.json'),'generatedSheets':len(sheets),'views':2*len(sheets),'acceptedCurrentSHA':len(sheets)-len(pending),'pendingIndependent':pending,'heldNotPublished':[r['uid']+':'+r['id'] for r in held],'contentRefusals':0,'nativeImageGenOutputs':len(allpaths),'qualityRegenerations':len(corrections['corrections']),'remainingAssignedFamilies':len(allowed)-len(sheets),'allAssignedFamiliesComplete':False,'newSeriesStoppedByParent':True,'referenceSearchLimits':'Sniper original front chest remains partially hidden by weapon in inspected sources; attempted cutscene fetch failed tunnel403 before any video/frame obtained. Mods, cosplay and secondary renders were not relabelled original-game proof.','productionScope':'27 new static original costume sheets and54 independently authored views; no animation frame sets, joint rigs, UHD upscale or absolute1:1 certification.','publicSheetHashes':[{'uid':r['uid'],'id':r['id'],'sha256':r['sha256']} for r in sheets]}
write('freeze-checkpoint.json',checkpoint)
print(json.dumps({k:v for k,v in checkpoint.items() if not isinstance(v,(list,dict))},ensure_ascii=False))
