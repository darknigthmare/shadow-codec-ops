"""Bundle the byte-identical workbook and the local links of Galerie Cadence."""
from hashlib import sha256
import json
from pathlib import Path
import sys
from urllib.parse import unquote
from xml.etree import ElementTree
from zipfile import ZipFile

folder = Path(__file__).resolve().parent
repo = folder.parents[4]
receipt = json.loads((folder / 'readback.json').read_text())
book = folder / receipt['file']
assert sha256(book.read_bytes()).hexdigest() == receipt['sha256']
archive = Path(sys.argv[1])
assert archive.suffix == '.zip'
with ZipFile(book) as xlsx:
    sheet = receipt['sheets']
    xml = xlsx.read(f'xl/worksheets/_rels/sheet{sheet}.xml.rels')
    urls = [e.attrib['Target'] for e in ElementTree.fromstring(xml)]
assert len(urls) == receipt['externalLinks']
files = {}
for url in urls:
    if url.startswith('https://github.com/'):
        continue
    media = (folder / unquote(url)).resolve()
    name = media.relative_to(repo).as_posix()
    assert media.suffix.lower() in {'.png', '.webp', '.mp3', '.jpeg', '.jpg'}
    assert name.startswith(('docs/cqc-reprise/2026-12-12/', 'public/cqc/originals/veilbreak/assets/cadence/'))
    assert name not in files
    files[name] = media
assert len(files) == receipt['mediaFiles'] + receipt['previousMediaFiles'] == len(urls) // 2
book_path = book.relative_to(repo).as_posix()
intro = (f'Extraire les dossiers docs et public au même endroit.\nOuvrir {book_path}\n'
         'Dans Galerie Cadence, la colonne Fichier contient les liens hors ligne.\n'
         'Les médias des anciens lots se trouvent dans la rubrique Archives de cette feuille.\n'
         'Les liens GitHub nécessitent un accès au dépôt.\n')
files[book_path] = book
with ZipFile(archive, 'x') as out:
    out.writestr('Lire.txt', intro)
    for name, file in files.items():
        out.write(file, name)
with ZipFile(archive) as check:
    assert check.testzip() is None
    for name, file in files.items():
        assert check.read(name) == file.read_bytes(), name
print(f'{len(files)-1} médias et classeur vérifiés ({archive.stat().st_size} octets).')
