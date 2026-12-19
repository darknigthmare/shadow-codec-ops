"""Append the CQC 12 December delivery to the untouched 25-sheet Excel package."""
import csv
import hashlib
import json
import re
import subprocess
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from openpyxl import load_workbook
from openpyxl.utils import get_column_letter
from PIL import Image

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[3]
BASE = ROOT / 'docs/cqc-reprise/2026-12-10/cyborg20/tracking/CQC_SUIVI_CYBORG20_20261210.xlsx'
XLSX = OUT / 'CQC_SUIVI_AMBIANCES_20261212.xlsx'
CSV = OUT / 'ajouts-20261212.csv'
CQC = ROOT / 'public/cqc'
VB = CQC / 'originals/veilbreak'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def relative(path):
    return path.relative_to(ROOT).as_posix()


def picture(path, expected=None, size=None):
    sha = digest(path.read_bytes())
    with Image.open(path) as image:
        if expected:
            assert sha == expected, path
        if size:
            assert image.size == size, path
        resolution = '%d × %d' % image.size
        image.verify()
    return resolution, sha


assert digest(BASE.read_bytes()) == 'eebe1de7221fc2dff71d4a51eaf2e5390dd891660d2b99486558b17449381af6'
data = read(CQC / 'data/veilbreak-content.json')
people = {x['id']: x for x in data['fighters']}
objects = {x['id']: x for x in data['projectiles']}
portraits = read(OUT.parent / 'portraits/admission.json')
flight = read(OUT.parent / 'projectiles/veilbreak-flight-effects.json')
assert portraits['source'] == flight['sourceCommit']
assert flight['counts']['unresolvedObjectConcepts'] == 3
assert {a['actorId'] for a in portraits['assets']} == set(people)
art, effects = [], []
for a in portraits['assets']:
    actor = people[a['actorId']]
    assert actor['portrait'] == a['path']
    size = a['width'], a['height']
    picture(ROOT / a['sourcePath'], a['nativeSHA256'], size)
    path = CQC / a['path']
    res, sha = picture(path, a['sha256'], size)
    art.append(['Portrait', actor['name'], 'En jeu', 'Sélection et interface de combat. WebP à la taille du PNG natif.',
                actor['id'], res, relative(path), sha, a['sourcePath'], a['nativeSHA256']])
for a in flight['assets']:
    obj = objects[a['id']]
    path = ROOT / a['path']
    assert CQC / obj['asset'] == path and obj['artStatus'] == 'generated_flight_effect'
    res, sha = picture(path, a['sha256'], (a['width'], a['height']))
    art.append(['Effet de vol', obj['name'], 'En jeu', 'Lueur fixe en déplacement. Le dessin de l’objet physique reste à produire.',
                a['id'], res, relative(path), sha, a['path'], sha])

train = CQC / 'src/cqc-train-20261212.js'
stage = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import './public/cqc/src/cqc-train-20261212.js'; console.log(JSON.stringify(CQC_STAGE_LAYER_DATA.stages[0]))"], cwd=ROOT))
assert stage['approved'] and not stage['review']['absolute1to1Certified']
effects.append(['Stage', 'AC!D 2 · Train de fret', 'En jeu', 'Adaptation latérale du parcours PSP. Trois plans défilants, six plans au total.',
                stage['id'], '1280 × 720', relative(train), ''])
labels = dict(skyline='Horizon portuaire', cutting='Tranchée', gantry='Portique',
              wagons='Convoi parallèle', container='Toit et sol de combat', fascia='Rebord du wagon')
for layer in stage['layers']:
    path = CQC / layer['file']
    res, sha = picture(path, layer['sha256'], (layer['width'], layer['height']))
    note = 'Parallaxe ' + str(layer['parallax']).replace('.', ',') + '. '
    note += 'Défilement animé.' if layer.get('railScroll') else 'Sans défilement autonome.'
    effects.append(['Plan du train', labels[layer['id']], 'En jeu', note, layer['id'], res, relative(path), sha])
for path in sorted((OUT.parent / 'train/reserve').glob('*.png')):
    res, sha = picture(path)
    effects.append(['Réserve', {'bay':'Baie de jour', 'railing':'Rambarde de jour'}[path.stem], 'Hors jeu',
                    'Variante diurne conservée hors des six plans jouables.', path.stem, res, relative(path), sha])

atmo = VB / 'stage-atmosphere.js'
scenes = dict(re.findall(r'(vb_stage_\w+)\(c, t\) \{(.*?)\n    \}', atmo.read_text(), re.S))
assert set(scenes) == {s['id'] for s in data['stages']}
weather = dict(glow='halos', shimmer='reflets', beacon='balises', vapor='vapeur', motes='particules', rain='pluie')
for scene in data['stages']:
    body = scenes[scene['id']]
    note = ', '.join(v for k, v in weather.items() if k+'(' in body)
    assert note
    effects.append(['Ambiance', scene['name'], 'En jeu', note.capitalize() + '.', scene['id'], 'Canvas', relative(atmo), ''])
fx = VB / 'battle-fx.js'
battle = (VB / 'battle.js').read_text()
for key, label, note in [
    ('behind', 'Esquive et dispositifs', 'Poussière au sol et signaux des objets actifs.'),
    ('attack', 'Gestes de combat', 'Effet aligné sur la zone active du moteur.'),
    ('trail', 'Traînées et câbles', 'Affichage à partir du mouvement réel.'),
    ('impacts', 'Contacts et garde', 'Éclats, chocs, souffle et indication de garde.')]:
    assert f'fx.{key}(' in battle and f'function {key}(' in fx.read_text()
    effects.append(['Rendu de combat', label, 'En jeu', note, key, 'Canvas', relative(fx), ''])
audio = VB / 'battle-audio.js'
sounds = {
    'leap':'Saut', 'land':'Réception', 'dash':'Esquive', 'swipe':'Geste léger', 'swing':'Geste puissant',
    'hit':'Impact léger', 'crush':'Impact lourd', 'guard':'Garde', 'deflect':'Parade', 'break':'Rupture',
    'pulse':'Impulsion', 'snap':'Claquement', 'hook':'Grappin', 'hiss':'Sifflement', 'thrust':'Propulsion',
    'blast':'Déflagration', 'latch':'Verrouillage', 'scan':'Détection', 'restore':'Récupération', 'denied':'Action refusée',
    'assist':'Soutien', 'relay':'Relais', 'charge':'Charge spéciale', 'engage':'Début de manche', 'round':'Fin de manche',
    'final':'Manche décisive'}
assert set(sounds) == set(re.findall(r'^    (\w+): +\[', audio.read_text(), re.M))
for key, label in sounds.items():
    effects.append(['Son', label, 'En jeu', 'Synthèse originale, mixage et sourdine partagés.', key, 'Web Audio', relative(audio), ''])
counts = Counter(x[0] for x in art + effects)
assert counts == {'Portrait':10, 'Effet de vol':3, 'Stage':1, 'Plan du train':6, 'Réserve':2, 'Ambiance':20, 'Rendu de combat':4, 'Son':26}

summary = [
    ['CQC · 12 décembre 2026', 'Quantité', 'Périmètre et limites'],
    ['Nouvelle arène', 1, 'AC!D 2, Train de fret. Six plans peints, dont trois défilent. Deux variantes de jour restent en réserve.'],
    ['Ambiances VEILBREAK', 20, 'Lumières et météo sur les vingt décors existants. La séparation en plans natifs reste ouverte.'],
    ['Portraits VEILBREAK', 10, 'Les dix agents ont un portrait dédié. Les PNG sources sont conservés avec les WebP de même taille.'],
    ['Effets de vol', 3, 'Trois images statiques originales. Les trois concepts physiques et leur historique de refus restent ouverts.'],
    ['Rendu du combat', 4, 'Quatre groupes fonctionnels pour les gestes, les dispositifs, les traînées et les contacts.'],
    ['Motifs sonores', 26, 'Synthèse Web Audio après interaction. Le volume CQC et la sourdine sont respectés.'],
    ['Costumes ajoutés', 0, 'Suivi précédent conservé. 562 options standard, 569 avec Parallaxe et 2 159 demandes de dessins natifs encore ouvertes.'],
    ['Fidélité', 'Partielle', 'Le train adapte les références PSP. VEILBREAK est une création originale. Aucune certification 1:1 ou UHD.'],
    ['Historique', 25, 'Les vingt-cinq premières feuilles restent intactes. Les nouveaux détails figurent dans les deux feuilles suivantes.']
]
headers = ['Catégorie', 'Élément', 'Statut', 'Usage et limites', 'Identifiant', 'Taille ou moteur', 'Fichier du projet', 'SHA-256 du visuel']
tables = [
    ('Bilan du 12 décembre', summary, [30, 15, 76]),
    ('Illustrations VEILBREAK', [headers + ['Source native', 'SHA-256 de la source']] + art, [21, 31, 14, 47, 33, 20, 53, 38, 53, 38]),
    ('Décors et effets', [headers] + effects, [23, 35, 14, 46, 36, 20, 53, 38])
]
with CSV.open('w', encoding='utf-8-sig', newline='') as stream:
    writer = csv.writer(stream, delimiter=';', lineterminator='\n')
    writer.writerow(tables[1][1][0])
    writer.writerows(art)
    writer.writerows(row + ['', ''] for row in effects)

NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
ET.register_namespace('', NS)
ET.register_namespace('r', REL)
sub = ET.SubElement


def sheet(rows, widths, first):
    # Reuse the original dark green title and wrapped cell styles.
    last = get_column_letter(len(widths)) + str(len(rows))
    sheet = ET.Element('worksheet', xmlns=NS)
    sub(sub(sheet, 'sheetPr'), 'tabColor', rgb='FF185949' if first else 'FF268C83')
    sub(sheet, 'dimension', ref='A1:' + last)
    view = sub(sub(sheet, 'sheetViews'), 'sheetView', workbookViewId='0', showGridLines='1', zoomScale='90')
    sub(view, 'pane', ySplit='1', topLeftCell='A2', activePane='bottomLeft', state='frozen')
    sub(view, 'selection', pane='bottomLeft', activeCell='A2', sqref='A2')
    cols = sub(sheet, 'cols')
    for n, width in enumerate(widths, 1):
        sub(cols, 'col', min=str(n), max=str(n), width=str(width), customWidth='1')
    body = sub(sheet, 'sheetData')
    for y, row in enumerate(rows, 1):
        item = sub(body, 'row', r=str(y), ht='27' if y == 1 else '47', customHeight='1')
        for x, val in enumerate(row, 1):
            if val == '':
                continue
            num = isinstance(val, int)
            cell = sub(item, 'c', r=get_column_letter(x) + str(y), s='1' if y == 1 else '2', t='n' if num else 'inlineStr')
            if num:
                sub(cell, 'v').text = str(val)
            else:
                sub(sub(cell, 'is'), 't').text = val
    if not first:
        sub(sheet, 'autoFilter', ref='A1:' + last)
    return sheet


def put(archive, key, xml):
    entry = ZipInfo(key, (2026, 12, 12, 0, 0, 0))
    archive.writestr(entry, ET.tostring(xml, encoding='utf-8', xml_declaration=True), compress_type=ZIP_DEFLATED)


with ZipFile(BASE) as old, ZipFile(XLSX, 'w') as new:
    edits = {key: ET.fromstring(old.read(key)) for key in ('xl/workbook.xml', 'xl/_rels/workbook.xml.rels', '[Content_Types].xml')}
    for entry in old.infolist():
        if entry.filename not in edits:
            new.writestr(entry, old.read(entry.filename))
    wb, rels, types = edits.values()
    wb.find('.//{*}workbookView').attrib.update(activeTab='25', firstSheet='25')
    for i, (name, rows, widths) in enumerate(tables, 26):
        rid = 'rIdAmbiances' + str(i)
        target = f'worksheets/sheet{i}.xml'
        sub(wb.find('{*}sheets'), '{%s}sheet' % NS, {'{%s}id' % REL:rid}, name=name, sheetId=str(i), state='visible')
        sub(rels, rels[0].tag, Id=rid, Target=target, Type=REL+'/worksheet')
        sub(types, types[-1].tag, PartName='/xl/'+target, ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml')
        put(new, 'xl/'+target, sheet(rows, widths, i == 26))
    for key, tree in edits.items():
        put(new, key, tree)

with ZipFile(BASE) as old, ZipFile(XLSX) as new:
    assert new.testzip() is None
    archived = [n for n in old.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', n)]
    assert len(archived) == 25
    assert all(new.read(n) == old.read(n) for n in old.namelist() if n not in edits)
    hashes = {n:digest(old.read(n)) for n in archived}
previous = load_workbook(BASE, read_only=True)
current = load_workbook(XLSX, read_only=True)
assert current.sheetnames == previous.sheetnames + [t[0] for t in tables]
assert current.active.title == tables[0][0]
for name, rows, _ in tables:
    assert [[v if v is not None else '' for v in row] for row in current[name].values] == rows
with CSV.open(encoding='utf-8-sig', newline='') as stream:
    assert list(csv.reader(stream, delimiter=';')) == tables[1][1] + [r+['',''] for r in effects]
result = dict(source=portraits['source'], original=relative(BASE), originalSHA256=digest(BASE.read_bytes()),
              workbook=XLSX.name, workbookSHA256=digest(XLSX.read_bytes()), csv=CSV.name, csvSHA256=digest(CSV.read_bytes()),
              historicalXMLPreserved=hashes, sheetCount=len(current.sheetnames), activeSheet=current.active.title,
              newSheets={n:len(r)-1 for n,r,_ in tables}, csvRecords=len(art+effects), recordsByType=counts,
              unresolvedPhysicalConcepts=3, nativeCostumeRequestsCarriedForward=2159, absolute1to1Certified=False,
              nativeUHDCertified=False, globalWorkComplete=False, status='PASS')
(OUT / 'readback.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
print(result['status'], result['newSheets'], result['csvRecords'], result['workbookSHA256'])
