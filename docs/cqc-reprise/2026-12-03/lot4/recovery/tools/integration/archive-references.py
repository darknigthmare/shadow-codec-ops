from pathlib import Path
import hashlib,json,shutil
from urllib.parse import urlparse,unquote
from PIL import Image
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203');dest=repo/'docs/cqc-reprise/2026-12-03/lot4/references/costumes';dest.mkdir(parents=True,exist_ok=True)
old={}
for lot in ['lot2','lot3']:
 p=repo/('docs/cqc-reprise/2026-12-03/'+lot+'/references/costumes/index.json')
 if p.exists():
  for r in json.loads(p.read_text())['files']:old[r['sha256']]=repo/r['file']
records={};missing=[]
for group in ['official','original-a','original-b','original-c']:
 hand=work/group/'handoff.json'
 if not hand.exists():continue
 data=json.loads(hand.read_text());candidates={}
 for p in (work/group).rglob('*'):
  if p.is_file() and p.suffix.lower() in ['.png','.jpg','.jpeg','.gif','.webp']:
   candidates.setdefault(hashlib.sha256(p.read_bytes()).hexdigest(),p)
 for row in data.get('costumes',data.get('items',[])):
  for source in row.get('sources',[]):
   url=source.get('imageURL',source.get('url',''));digest=source.get('sha256');declared=source.get('localPath',source.get('savedFile',''))
   if not url.startswith('http') or not digest:continue
   if declared and Path(declared).suffix.lower() in ['.html','.pdf','.txt']:continue
   p=None
   if declared:
    q=Path(declared)
    if q.is_file() and q.suffix.lower() in ['.png','.jpg','.jpeg','.gif','.webp'] and hashlib.sha256(q.read_bytes()).hexdigest()==digest:p=q
   if p is None:p=candidates.get(digest,old.get(digest))
   if p is None:
    missing.append({'uid':row['uid'],'id':row.get('id',row.get('family')),'url':url,'sha256':digest});continue
   if digest not in records:
    target=dest/(digest[:12]+'-'+p.name);shutil.copyfile(p,target)
    with Image.open(target) as im:dimensions=list(im.size)
    records[digest]={'file':target.relative_to(repo).as_posix(),'sha256':digest,'bytes':target.stat().st_size,'dimensions':dimensions,'references':[]}
   ref={'uid':row['uid'],'costume':row.get('id',row.get('family')),'url':url,'scope':source.get('scope','')}
   if ref not in records[digest]['references']:records[digest]['references'].append(ref)
assert not missing,missing
index={'schema':'cqc.saved-costume-references/1','scope':'Image references actually used in progressive LOT4 handoffs; source scope and fidelity limits retained.','files':list(records.values())}
(dest/'index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
print('Preserved',len(records),'image references;SHA verified')
