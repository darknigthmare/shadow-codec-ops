from pathlib import Path
repo=Path('/workspace/shadow-codec-ops/public/cqc');names=['cqc-missing-cargo-dock-20261203.js','cqc-missing-canyon-m1-20261203.js','cqc-lot3-tower-hind-20261203.js','cqc-lot3-first-wolf-20261203.js']
import json
for handoff in sorted(Path('/tmp/cqc-lot4-20261203/stages').glob('*-handoff.json')):
 data=json.loads(handoff.read_text());n=Path(data['script']).name
 if (repo/'src'/n).exists() and n not in names:names.append(n)
for name in ['core-v032.html','unified-versus-v055.html','arsenal-files-v044.html','chronicles-v056.html','episode-archives-v052.html','support-network-v053.html']:
 p=repo/'modules'/name;s=p.read_text();marker='<script src="../src/cqc-stage-layers.js"></script>'
 assert s.count(marker)==1,name
 missing=['<script src="../src/'+n+'"></script>' for n in names if ('../src/'+n) not in s]
 if missing:s=s.replace(marker,'\n'.join(missing)+'\n'+marker);p.write_text(s)
 print(name,'new native stage includes',len(missing))
