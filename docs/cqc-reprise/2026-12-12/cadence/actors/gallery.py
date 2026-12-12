"""Portable costume viewer. Keep all twenty sprite sheets at their native resolution."""
import json
from pathlib import Path
import sys
import zipfile

folder=Path(__file__).resolve().parent
cqc=folder.parents[4]/'public/cqc'
vb=cqc/'originals/veilbreak'
cast=json.loads((cqc/'data/veilbreak-content.json').read_text())['fighters']
info=[dict(name=f['name'],looks=[[a['name'],a['sprite']] for a in f['costumes']]) for f in cast]
sheets=json.loads((folder/'atlas.json').read_text())
scripts='\n'.join((vb/(name+'.js')).read_text() for name in ['battle-signs','battle-cadence','battle-poses'])
html=(folder/'gallery.html').read_text().replace('/*source*/',scripts).replace('/*agents*/',json.dumps(info,ensure_ascii=False))
out=Path(sys.argv[1])
if out.suffix=='.zip':
    with zipfile.ZipFile(out,'w') as archive:
        archive.writestr('index.html',html)
        for row in sheets:
            archive.write(cqc/row['path'],row['path'])
        archive.writestr('Lire.txt','Extraire le dossier entier, puis ouvrir index.html dans un navigateur. Les planches natives se trouvent dans originals/veilbreak/assets/cadence.\n')
    with zipfile.ZipFile(out) as archive:
        assert archive.testzip() is None and len(archive.namelist())==22
        for row in sheets:
            assert archive.read(row['path'])==(cqc/row['path']).read_bytes()
else:
    out.write_text(html)
