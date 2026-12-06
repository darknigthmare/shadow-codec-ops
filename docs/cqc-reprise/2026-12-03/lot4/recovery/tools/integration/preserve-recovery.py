import json,gzip,hashlib,shutil
from pathlib import Path
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203');dest=repo/'docs/cqc-reprise/2026-12-03/lot4/recovery';dest.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
files=[]
for group,patterns in {'integration':['*.py','*.mjs'],'inventory':['*.py','*.mjs'],'stages':['*.py','*.mjs'],'machines':['*.py','*.mjs'],'original-c':['freeze-audit.py']}.items():
 for pattern in patterns:
  for p in (work/group).glob(pattern):
   t=dest/'tools'/group/p.name;t.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,t);files.append({'file':str(t.relative_to(repo)),'sha256':sha(t),'kind':'session-tool'})
for group,names in {'inventory':['baseline-runtime.json','baseline-optin-parallaxe.json','runtime-costume-catalog.json','base-runtime-manifest.json','runtime-requests.json','missing-original-families.json','original-a-reserved.json','original-b-reserved.json','original-c-reserved.json','world-reconciliation.json','official-reconciliation.json','cahier-reconciliation.json','final-default-runtime.json','final-optin-runtime.json','final-costume-catalog.json','final-request-data.json','final-world-data.json','final-system-evidence.json','final-chronicles-data.json','final-native-bodies.json','final-evidence.json'],'integration':['normalized-additions.json','normalized-handoffs.json','root-art-review.json','qa-input-108.json']}.items():
 for name in names:
  p=work/group/name
  if not p.exists():continue
  t=dest/'snapshots'/group/(name+'.gz');t.parent.mkdir(parents=True,exist_ok=True)
  with t.open('wb') as out:
   with gzip.GzipFile(filename='',mode='wb',fileobj=out,mtime=0) as compressed:compressed.write(p.read_bytes())
  files.append({'file':str(t.relative_to(repo)),'sha256':sha(t),'uncompressedSHA256':sha(p),'kind':'snapshot'})
# Preserve superseded native generator outputs when they still exist, without
# duplicating bytes already present as current game art or archived references.
known=set()
for folder in [repo/'public/cqc/assets/lot4-20261203',repo/'docs/cqc-reprise/2026-12-03/lot4/references']:
 for p in folder.rglob('*'):
  if p.is_file():known.add(sha(p))
images={}
def visit(value,key=''):
 if isinstance(value,dict):
  for k,v in value.items():visit(v,k)
 elif isinstance(value,list):
  for v in value:visit(v,key)
 elif isinstance(value,str) and value.startswith('/') and value.lower().endswith('.png') and any(x in key.lower()for x in ['source','raw','generation']):
  p=Path(value)
  if p.is_file():
   digest=sha(p)
   if digest not in known:images.setdefault(digest,p)
for group in ['official','original-a','original-b','original-c','integration']:
 for p in (work/group).glob('*.json'):
  try:visit(json.loads(p.read_text()))
  except (ValueError,UnicodeDecodeError):pass
native=[]
for digest,p in sorted(images.items()):
 t=dest/'superseded-native'/f'{digest}.png';t.parent.mkdir(exist_ok=True);shutil.copyfile(p,t);assert sha(t)==digest
 native.append({'file':str(t.relative_to(repo)),'sha256':digest,'sourceName':p.name,'role':'historical-evidence-not-registered-in-runtime','bytes':t.stat().st_size})
index={'schema':'cqc.lot4-recovery-bundle/1','sourceBaseCommit':'af9c87ebe5e3f83af48df00c4331a4f1560cff80','currentRuntimeCostumes':128,'files':files,'historicalImages':native,'qualification':'Session tools preserve original path assumptions and must be configured/restored before execution. Compressed snapshots retain historical metadata; current approved PNGs are in public/cqc/assets/lot4-20261203. Historical images are byte-preserved evidence, never runtime art or additional delivered costumes.'}
(dest/'index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
(dest/'README.md').write_text('''Ce dossier conserve les outils de la passe LOT4, les inventaires avant/après et les sorties natives corrigées encore disponibles. Les PNG utilisés par le jeu restent dans `public/cqc/assets/lot4-20261203/` ; les images de `superseded-native/` sont des preuves historiques exclues du manifeste et ne constituent pas des costumes supplémentaires validés. Chaque fichier porte son SHA dans `index.json`.

Les instantanés JSON compressés se lisent avec `gzip` ou Python. `normalized-additions.json.gz` contient les128 options retenues, avec leurs deux cadres, orientations, pivots, stature et références. Les réservations des groupes A/B/C et les cellules originales manquantes sont préservées pour poursuivre le suivi. L’état courant lisible est également dans le classeur et le JSON global du dossier parent.

Les outils sont conservés comme sources de session. Ils utilisent les emplacements de travail de cette passe et ne sont pas des commandes à lancer aveuglément : restaurer leurs instantanés et adapter leurs racines au dépôt présent. Les audits d’origine mentionnent parfois d’anciens chemins de génération ; les images historiques conservées se retrouvent désormais par leur SHA. Les contrôles courants du dépôt sont exposés par les scripts `cqc:*:check` de package.json. Aucun secret d’authentification n’est inclus.
''')
print(json.dumps({'toolsAndSnapshots':len(files),'historicalNativeImages':len(native),'historicalBytes':sum(r['bytes']for r in native),'recoveryBytes':sum(p.stat().st_size for p in dest.rglob('*')if p.is_file())}))
