import json,hashlib
from pathlib import Path
w=Path('/tmp/cqc-lot4-20261203/integration');repo=Path('/workspace/shadow-codec-ops');target=w/'root-art-review.json';d=json.loads(target.read_text());d.setdefault('history',[])
for name in ['peer-review-a-of-b.json','peer-review-b-of-a.json','peer-review-b-of-official.json','independent-original-art-review.json','armor-independent-peer-review.json','raven-independent-peer-review.json','peer-review-a-of-b-pw.json','peer-review-a-of-b-raven-final.json']:
 p=w/name
 if not p.exists():continue
 proof=p.read_bytes();s=json.loads(proof)
 for r in s.get('costumes',s.get('rows',s.get('items',[]))):
  if r.get('verdict',r.get('status'))!='accepted_closest':continue
  q=repo/r['file']
  if not q.exists() or hashlib.sha256(q.read_bytes()).hexdigest()!=r['sha256']:continue
  key=(r['uid'],r['id']);old=next((x for x in d['items'] if (x['uid'],x['id'])==key),None)
  if old and old['sha256']!=r['sha256']:
   hist={**old,'supersededBySHA256':r['sha256']}
   if hist not in d['history']:d['history'].append(hist)
  d['items']=[x for x in d['items'] if (x['uid'],x['id'])!=key]
  d['items'].append({**r,'status':'accepted_closest','reviewer':s.get('reviewer',r.get('reviewer','independent physical reviewer')),'peerReport':name,'peerReportSHA256':hashlib.sha256(proof).hexdigest()})
for note in d['openObservations']:
 if note.get('uid')=='core__olga_mgs2' and all(any(r['uid']=='core__olga_mgs2' and r['id']==family and r['status']=='accepted_closest' for r in d['items']) for family in ['survive','zombie','furry']):note['state']='resolved-by-corrected-native-sources-and-independent-review'
target.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print('Accepted current native source hashes:',sum(r['status']=='accepted_closest' for r in d['items']))
