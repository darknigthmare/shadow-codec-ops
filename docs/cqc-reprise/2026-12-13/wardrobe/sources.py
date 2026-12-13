"""Pin the P50 archive poses to their own incarnation and local option ID."""
from pathlib import Path
import json, csv
base = Path(__file__).parent
last = base.parents[1] / '2026-12-12/undead/tracking/queue.csv'
dite = json.loads((base.parent / 'dite/sources.json').read_text())
p50 = json.loads(Path('public/cqc/data/costume-archives-p50-20261210.json').read_text())['entries']
catalog = {(e['uid'],e['family']):e for e in p50 if e['origin']=='invented'}
patches = {(o['uid'],o['family']):o for o in json.loads((base/'oc-corrections.json').read_text())}
out = []
with last.open(encoding='utf-8-sig') as f:
    for r in csv.DictReader(f):
        uid,family = r['uid'],r['family']
        if family=='survive' and uid in dite:continue
        key = uid,family
        e = catalog[key]
        if not e.get('source'):continue
        src = e['source']
        assert r['rightSHA256']==src['sha256']
        blob = src.get('gitBlobOID') or 'cb3c00a505aadf25004d359c455fc6a5a0e13c29'
        assert src.get('gitBlobOID') or key==('core__fatman','tuxedo')
        row = {'uid':uid,'id':'oc-'+family+'-archive','family':family,'label':e['costume'],'origin':'invented',
               'name':e['character'],'era':e['incarnation'],'blob':blob,'sha256':src['sha256'],
               'rect':e['frame']['rect'],'pivot':e['frame']['pivot']}
        if key in patches:
            patch = patches.pop(key)
            assert patch['blob']==row['blob'] and patch['sha256']==row['sha256']
            row.update(patch)
        out.append(row)
assert len(out)==1785 and not patches
(base/'oc.json').write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in out)+'\n]\n')
