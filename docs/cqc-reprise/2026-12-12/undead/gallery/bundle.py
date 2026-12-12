"""Bundle the checked-in sheets, the viewer and the unmodified workbook."""
from pathlib import Path
import hashlib, json, sys, zipfile
base=Path(__file__).resolve().parent
repo=base.parents[4]
public=repo/'public/cqc'
dest=Path(sys.argv[1])
sources=set()
for suffix in ['pages','core-pages','core-idles']:
    js=public/f'src/cqc-zombie-{suffix}.js'
    sources.add(js)
    rows=json.loads(js.read_text().split(' = ',1)[1].strip().rstrip(';'))
    for row in rows:
        for sprite in [row,row.get('left')]:
            if sprite:
                path=public/sprite['file']
                assert path.is_relative_to(public/'assets')
                assert hashlib.sha256(path.read_bytes()).hexdigest()==sprite['sha256']
                sources.add(path)
assert len(sources)==33
sources.add(base.parent/'tracking/CQC-Zombies-20261212.xlsx')
sources.add(base.parent/'tracking/queue.csv')
html=(base/'index.html').read_text().replace('../../../../../public/cqc/', 'public/cqc/')
with zipfile.ZipFile(dest,'x') as out:
    out.writestr('index.html',html)
    out.writestr('Lire.txt','Extraire le dossier complet et ouvrir index.html dans un navigateur moderne.\nLe classeur et la file restante se trouvent dans docs/cqc-reprise/2026-12-12/undead/tracking/.\nLes planches locales sont incluses. Les liens GitHub des sources historiques nécessitent une connexion.\n')
    for src in sorted(sources):
        out.write(src,src.relative_to(repo),compress_type=zipfile.ZIP_STORED if src.suffix=='.png' else zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(dest) as z:
    assert z.testzip() is None
    assert z.read('index.html')==html.encode()
    for src in sources:assert z.read(str(src.relative_to(repo)))==src.read_bytes()
    print(len(z.namelist()), dest.stat().st_size)
