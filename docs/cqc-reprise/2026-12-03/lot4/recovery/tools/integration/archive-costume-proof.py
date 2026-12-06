import json, hashlib, shutil
from pathlib import Path
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203');source=work/'integration';target=repo/'docs/cqc-reprise/2026-12-03/lot4/qa/costumes';target.mkdir(parents=True,exist_ok=True)
def clean(value):
 if isinstance(value,dict):return {k:clean(v)for k,v in value.items() if not(isinstance(v,str)and v.startswith(('/tmp/','/workspace/','/mnt/data/','http://127.0.0.1:')))}
 if isinstance(value,list):return [clean(v)for v in value if not(isinstance(v,str)and v.startswith(('/tmp/','/workspace/','/mnt/data/','http://127.0.0.1:')))]
 return value
reports=['root-art-review.json','peer-review-a-of-b.json','peer-review-b-of-a.json','peer-review-b-of-official.json','peer-review-a-of-b-pw.json','peer-review-a-of-b-raven-final.json','independent-original-art-review.json','armor-independent-peer-review.json','raven-independent-peer-review.json']
archives=[]
for name in reports:
 f=source/name
 if not f.exists():continue
 raw=f.read_bytes();data={'archivedSourceReportSHA256':hashlib.sha256(raw).hexdigest(),**clean(json.loads(raw))}
 (target/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');archives.append({'file':str((target/name).relative_to(repo)),'sourceSHA256':hashlib.sha256(raw).hexdigest()})
for group,names in {'official':['retry-results.json','blocked.json','handoff.json','validation.json'],'original-a':['handoff.json','blocked.json','checkpoint.json','native-and-frame-audit.json'],'original-b':['handoff.json','checkpoint.json','progress.json','quality-corrections.json','calibration-validation.json'],'original-c':['handoff.json','generation-ledger.json','quality-corrections.json','held-assets.json','remaining-assigned.json','freeze-checkpoint.json','freeze-validation.json','validation.json']}.items():
 dest=target/'producers'/group;dest.mkdir(parents=True,exist_ok=True)
 for name in names:
  f=work/group/name
  if f.exists(): (dest/name).write_text(json.dumps(clean(json.loads(f.read_text())),ensure_ascii=False,indent=2)+'\n')
checks=[];seen=set()
for offset in [0,20,40,60,80,100,108]:
 f=source/f'browser-{offset}.json'
 if not f.exists():continue
 data=json.loads(f.read_text());assert data['status']=='PASS'
 for row in data['costumes']:
  key=(row['uid'],row['id']);assert key not in seen;seen.add(key)
 checks.append({'offset':offset,'status':data['status'],'costumes':clean(data['costumes']),'runtimeExceptions':len(data['errors']),'networkFailures':len(data['failed']),'httpErrors':len(data['httpErrors'])})
shots=[]
validCombats={'combat-'+row['stage']+'.png'for row in json.loads((source/'costume-combats.json').read_text())['combats']}
for f in source.glob('*.png'):
 if not f.name.startswith(('select-','original-','combat-')):continue
 if f.name.startswith('combat-') and f.name not in validCombats:
  stale=target/'screenshots'/f.name
  if stale.exists():stale.unlink()
  continue
 dest=target/'screenshots'/f.name;dest.parent.mkdir(exist_ok=True);shutil.copyfile(f,dest)
 shots.append({'file':str(dest.relative_to(repo)),'sha256':hashlib.sha256(dest.read_bytes()).hexdigest()})
combats=json.loads((source/'costume-combats.json').read_text());assert combats['status']=='PASS'
actual=json.loads((source/'normalized-additions.json').read_text());expected={(r['uid'],r['option']['id'])for r in actual}
assert seen==expected,(len(seen),len(expected),expected-seen)
old=json.loads((source/'qa-input-108.json').read_text());new={(r['uid'],r['option']['id']):r for r in actual}
for r in old:
 n=new[(r['uid'],r['option']['id'])]
 for k in ['actions','oppositeActions','sourceFrameHeights','displayHeight','renderStyle']:
  assert r['option']['sprite'][k]==n['option']['sprite'][k],(r['uid'],r['option']['id'],k)
result={'schema':'cqc.lot4-source-costume-browser-proof/1','status':'PASS','reviewedCostumes':len(actual),'authoredViews':len(actual)*2,'selectionCases':checks,'combatCases':clean(combats['combats']),'screenshots':shots,'independentReviewArchives':archives,'qualification':'108 initial options verified in6isolated pages;20 final options verified after freeze. The source rectangles, native PNG hashes, stature and datum of the initial108 were rechecked as identical in the final registration. Both slots selected and native assets ready; six real Versus fights. Static poses, not animation or literal1:1/UHD certification.'}
(target/'browser-proof.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'status':'PASS','costumes':len(actual),'views':len(actual)*2,'screenshots':len(shots),'combats':len(combats['combats'])}))
