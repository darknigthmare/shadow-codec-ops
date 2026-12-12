"""Reconcile pending requests by exact UID, family and file digest. No image downloads."""
import csv
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys

folder=Path(__file__).resolve().parent
day=folder.parents[1]
repo=day.parents[2]
queue=day/'kinetics/archive/queue.csv'
register=day/'field/archive/catalogue.json'
catalogue=repo/'public/cqc/data/costume-archives-p50-20261210.json'
manifest=repo/'public/cqc/runtime-manifest.json'
read=lambda f:json.loads(f.read_bytes())
with queue.open(encoding='utf-8-sig',newline='') as stream:
    requests=list(csv.DictReader(stream))
keys={(r['uid'],r['family']) for r in requests}
assert len(keys)==len(requests)==2154
entries=read(catalogue)['entries']
invented={(r['uid'],r['family']):r for r in entries if r['origin']=='invented'}
assert keys<=set(invented)
live=read(register)['keys']
assert not keys.intersection((r[1],r[3]) for r in live)
game=read(manifest)
local={r['sha256'] for r in game['files']}
external={r['sha256'] for r in game['externalReferences']['entries']}
sources=[]
reviews=[]
def summary(row):
    return dict(id=row['costumeId'],label=row['costume'],status=row['status'],
                facing=row.get('facing'),fileSHA256=(row.get('source') or {}).get('sha256'),
                crop=(row.get('frame') or {}).get('rect'))
for r in requests:
    candidate=invented[r['uid'],r['family']]
    item=summary(candidate)
    assert (item['fileSHA256'] or '')==r['rightSHA256']
    if item['fileSHA256']:
        assert item['facing']=='right'
        assert item['crop']==json.loads(r['rect'])
        assert candidate['frame']['pivot']==json.loads(r['pivot'])
        sources.append(item['fileSHA256'])
    if r['action']=='CHECK_OFFICIAL':
        official=[summary(x) for x in entries if x['uid']==r['uid'] and x['origin']=='official'
                  and x['costumeId'] in r['sameUIDOfficial'].split(',')]
        assert sorted(x['id'] for x in official)==sorted(r['sameUIDOfficial'].split(','))
        reviews.append(dict(uid=r['uid'],incarnation=r['incarnation'],requested=item,official=official,
                            registeredAlternates=[x[2] for x in live if x[1]==r['uid']]))
assert len(sources)==2150 and len(reviews)==3
report=dict(baseline='1d99bbe769225e1ee93a707a9924bbe6a1b195ba',
    files={p.relative_to(repo).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in (queue,register,catalogue,manifest)},
    requests=len(keys),uids=len({u for u,_ in keys}),families=Counter(r['family'] for r in requests),
    matchedRightMetadata=len(sources),distinctSourceDigests=len(set(sources)),
    missingRightMetadata=[dict(uid=r['uid'],family=r['family']) for r in requests if not r['rightSHA256']],
    matchedRegisteredPairs=0,localSourceMatches=sum(sha in local for sha in sources),
    externalSourceMatches=sum(sha in external for sha in sources),officialReview=reviews,closed=0)
out=folder/'audit.json'
encoded=json.dumps(report,indent=2,ensure_ascii=False)+'\n'
if '--write' in sys.argv:
    out.write_text(encoded)
else:
    assert out.read_text()==encoded
print(len(requests),len(sources),len(set(sources)),len(reviews))
