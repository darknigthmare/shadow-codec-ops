import json,collections,hashlib
from pathlib import Path
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203');dest=repo/'docs/cqc-reprise/2026-12-03/lot4';report_path=work/'inventory/final-tracking-review.json';read=lambda p:json.loads(Path(p).read_text());sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
r=read(report_path);x=read(dest/'etat-lot4.json');co=read(work/'integration/normalized-additions.json');keys={v['uid']+':'+v['option']['id']for v in co};N=len(keys)
def check(name,passed,detail=None):
 r['checks'].append({'name':name,'passed':bool(passed),'detail':detail})
 if not passed:r['findings'].append({'severity':'blocking','name':name,'detail':detail})
for base_name,final_name,before,after in [('baseline-runtime.json','final-default-runtime.json',389,517),('baseline-optin-parallaxe.json','final-optin-runtime.json',396,524)]:
 b=read(work/'inventory'/base_name);f=read(work/'inventory'/final_name);bs={v['uid']+':'+v['id']for v in b['variants']};fs={v['uid']+':'+v['id']for v in f['variants']}
 check('exact pair delta '+final_name,len(bs)==before and len(fs)==after and bs<=fs and fs-bs==keys,{'before':len(bs),'after':len(fs),'removed':len(bs-fs),'added':len(fs-bs)})
 check('real registry admission '+final_name,f['lot4Registry']['accepted']==N and set(f['lot4Registry']['keys'])==keys and f['lot4Registry']['pending']==[])
proof=read(dest/'qa/costumes/browser-proof.json');observed=[]
for batch in proof['selectionCases']:
 check('selection batch clean '+str(batch['offset']),batch['status']=='PASS' and not batch['runtimeExceptions'] and not batch['networkFailures'] and not batch['httpErrors'])
 for c in batch['costumes']:
  key=c['uid']+':'+c['id'];observed.append(key);s=c['state'];art=s['art']
  check('per-key actual source readiness '+key,s['selected']==[c['id'],c['id']] and art['uid']==c['uid']and art['ready']is True and art['coverage']=='static-pose'and art['actions']==['idle']and art['oppositeActions']==['idle'])
check('source browser128unique keys and256views',len(observed)==N==128 and len(set(observed))==N and set(observed)==keys and proof['reviewedCostumes']==128 and proof['authoredViews']==256)
for i,c in enumerate(proof['combatCases']):check('representative costume combat '+str(i),c['phase']=='fight'and c['frame']>150 and c['a']+':'+c['costumeA']in keys and c['b']+':'+c['costumeB']in keys)
ledger=x['retryLedger'];counts=ledger['counts'];events=counts['ownedOfficialCurrentPassModelRefusalEvents']+counts['currentPassOriginalAModelRefusalEvents']+counts['currentPassOriginalBModelRefusalEvents']+counts['currentPassOriginalCModelRefusalEvents']
check('all8current model refusal events resolved',events==counts['currentPassKnownModelRefusalEventsIncludingOneUnattributedBatch']==8 and counts['unresolvedKnownCurrentPassModelRefusals']==0 and counts['unresolvedOwnedOfficialModelRefusals']==0)
batch=ledger['parallelRaidenBatchEvent'];check('unattributed refusal remains one batch event',batch['countAsIndividualRefusals']is False and batch['individualRefusalAttributionKnown']is False and len(batch['scope'])==3 and batch['activeModelRefusal']is False)
images={c['uid']+':'+c['id']:{im['sha256']for im in c['images']}for c in x['costumes']}
for section in ['retries','crossProducerCurrentPassModelRefusals']:
 for e in ledger[section]:
  resolution=e.get('resolution',e);uid=resolution.get('uid',e.get('uid','core__snake'));ident=resolution.get('id',e['id']);key=uid+':'+ident
  check('retry resolved into final admitted source '+key,e['activeModelRefusal']is False and key in keys)
  if resolution.get('sha256'):check('retry source SHA '+key,resolution['sha256']in images[key])
for e in batch['successfulSources']:
 key=e['uid']+':'+e['id'];check('batch retry successful SHA '+key,key in keys and e['sha256']in images[key]and e['registeredInCurrentModule']is True)
check('historical Venom retained separately',len(ledger['historicalVenomAlreadyResolved'])==3 and all(e['currentStatus']=='already-resolved-in-LOT3-not-regenerated-for-this-retry-pass'for e in ledger['historicalVenomAlreadyResolved']))
manifest_path=repo/'public/cqc/runtime-manifest.json';manifest=read(manifest_path);base=read(work/'inventory/base-runtime-manifest.json');present={f['path']:f for f in manifest['files']};oldimages=[f for f in base['files']if Path(f['path']).suffix.lower()in['.png','.jpg','.jpeg','.gif','.webp','.svg']]
check('final manifest3186and reportedSHA',len(manifest['files'])==x['verification']['manifest']['files']==3186 and sha(manifest_path)==x['verification']['manifest']['sha256'])
check('all prior native image entries retained unchanged',all(f['path']in present and f['sha256']==present[f['path']]['sha256']for f in oldimages),{'baseImageEntries':len(oldimages)})
check('external reference policy retained',manifest['externalReferences']==base['externalReferences'])
for name,file in x['verification']['proofs'].items():check('public proof artifact exists '+name,(repo/file).is_file())
phase=read(repo/x['verification']['proofs']['machinePhases']);academy=read(repo/x['verification']['proofs']['academyHammerhead']);check('phase report passes',phase['status']=='PASS');check('Academy Hammerhead report passes',academy['status']=='PASS')
r['checksPassed']=sum(v['passed']for v in r['checks']);r['checksFailed']=sum(not v['passed']for v in r['checks']);r['status']='PASS'if not r['findings']else'FINDINGS';r['qualifiedRuntimeCoverage']={'sourceSelectionCases':128,'nativeStaticViews':256,'representativeCostumeCombats':len(proof['combatCases']),'fullAllCostumesCombatCoverageAsserted':False,'currentPassModelRefusalEventsResolved':8,'oldVenomRetriesResolvedEarlier':3,'historicalSnowGaKoRefusalIds':4};report_path.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items()if k not in['checks','publicFileSHA256']},ensure_ascii=False,indent=2))
