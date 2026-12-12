"""Package original assets and a local comparison viewer, without resampling."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile

folder=Path(__file__).resolve().parent
root=folder.parents[4]/'public/cqc'
source=root/'originals/veilbreak'
data=json.loads((root/'data/veilbreak-content.json').read_text())
cast=[dict(name=f['name'],looks=[[a['name'],a['sprite']] for a in f['costumes']]) for f in data['fighters']]
stage=data['stages'][0]['backgroundAsset']
html=(folder/'studio.html').read_text().replace('/*library*/',(source/'battle-elevation.js').read_text())
html=html.replace('/*actors*/',json.dumps(cast,ensure_ascii=False)).replace('/*stage*/',json.dumps(stage))
out=Path(sys.argv[1])
if out.suffix=='.html':
    out.write_text(html)
else:
    assert out.suffix=='.zip'
    entries={}
    for name in ['atlas','impulse']:
        rows=json.loads((folder.parent/'actors'/(name+'.json')).read_text())
        assert len(rows)==20
        entries.update({r['path']:r['sha256'] for r in rows})
    assert len(entries)==40
    entries[stage]=hashlib.sha256((root/stage).read_bytes()).hexdigest()
    # Keep local spreadsheet links valid in the extracted folder.
    tracking=folder.parent/'tracking'
    receipt=json.loads((tracking/'readback.json').read_text())
    book=tracking/receipt['file']
    assert hashlib.sha256(book.read_bytes()).hexdigest()==receipt['sha256']
    bookPath=book.relative_to(root.parents[1]).as_posix()
    html=html.replace('<head>', '<head><base href="./public/cqc/">')
    prefix='public/cqc/'
    with zipfile.ZipFile(out,'x') as z:
        z.writestr('index.html',html)
        z.writestr('Lire.txt',
            'Extraire les dossiers docs et public à côté du fichier index.html, puis ouvrir cette page.\n'
            'Choisir les deux tenues et lancer le saut. Sprint se consulte en arrêt sur image. Le lecteur est muet.\n'
            'Le classeur se trouve dans '+bookPath+'.\n'
            'Les 40 nouvelles planches sont incluses. Les liens des lots antérieurs supposent les fichiers historiques du dépôt.\n')
        z.write(book,bookPath)
        for path in entries:
            assert path.startswith('originals/veilbreak/assets/') and '..' not in path
            z.write(root/path,prefix+path)
    with zipfile.ZipFile(out) as z:
        assert len(z.namelist())==44 and z.testzip() is None
        assert html==z.read('index.html').decode() and book.read_bytes()==z.read(bookPath)
        for path,digest in entries.items():
            assert hashlib.sha256(z.read(prefix+path)).hexdigest()==digest
    print(out.stat().st_size)
