"""Rebuild the scale and wardrobe workbook from the checked-out game. No network access."""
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
SCALE = OUT.parent
ROOT = SCALE.parents[3]
CQC = ROOT / 'public/cqc'
VB = CQC / 'originals/veilbreak'
BASE = SCALE.parent / 'tracking/CQC_SUIVI_AMBIANCES_20261212.xlsx'
XLSX = OUT / 'CQC_SUIVI_ECHELLE_20261212.xlsx'
CATALOG = CQC / 'data/veilbreak-content.json'
PENDING = ROOT / 'docs/cqc-reprise/2026-12-10/cyborg20/tracking/reconciliation.json'
SHEETS = 28


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def ready(path):
    return path.is_file() and path.stat().st_size > 0


def relative(path):
    return path.relative_to(ROOT).as_posix()


def picture(path, alpha=False):
    with Image.open(path) as image:
        if alpha:
            opacity = image.getchannel('A')
            lo, hi = opacity.getextrema()
            assert lo == 0 and hi > 24, path
            l, t, r, b = opacity.point(lambda n: 255 if n > 24 else 0).getbbox()
            bounds = {'x': l, 'y': t, 'w': r-l, 'h': b-t}
        else:
            image.load()
            bounds = None
        return ('%d × %d' % image.size, digest(path.read_bytes()), bounds)


assert digest(BASE.read_bytes()) == 'f0c337b971c8043ca0da8c1e0da7cdaf432313ca407f59756a9cb4f35d6c64c3'
d = read(CATALOG)
previous = read(PENDING)
pending = previous['summary']['missingNativeArtRequestsAfterCyborg20']
actors = {actor['id']: actor for kind in ('fighters', 'enemies', 'bosses') for actor in d[kind]}
stages = {stage['id']: stage for stage in d['stages']}
assert [len(d[k]) for k in ('fighters','enemies','bosses')] == [10, 20, 20]
assert len(actors) == 50 and len(stages) == 20
sprites = {key: picture(CQC / a['sprite'], True) for key, a in actors.items()}

# Use the shipped geometry and layer selectors, including any per-stage ordering.
engine = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
  import fs from 'node:fs';
  import './public/cqc/originals/veilbreak/battle-space.js';
  import './public/cqc/originals/veilbreak/stage-layers.js';
  const d=JSON.parse(fs.readFileSync('public/cqc/data/veilbreak-content.json','utf8'));
  const bounds=JSON.parse(fs.readFileSync(0,'utf8'));
  const actors=[...d.fighters,...d.enemies,...d.bosses];
  const sizes=Object.fromEntries(actors.map(a=>[a.id,VeilbreakSpace.measure(a,bounds[a.id])]));
  const plans=Object.fromEntries(d.stages.map(s=>[s.id,VeilbreakLayers.plan(s)?.map(x=>x.id)||[]]));
  console.log(JSON.stringify({sizes,plans}));
"""], cwd=ROOT, input=json.dumps({k:v[2] for k,v in sprites.items()}).encode()))
heights = []
for group, kind in [('fighters','Agent'), ('enemies','Ennemi'), ('bosses','Boss')]:
    for actor in d[group]:
        uid = actor['id']
        size = engine['sizes'][uid]
        authored = actor.get('loreHeightMeters')
        assert size['meters'] == (authored or 1.78)
        assert abs(size['h'] - size['meters'] * 230 / 1.78) < .001
        assert group == 'fighters' or authored
        heights.append([kind, actor['name'], size['meters'], 'Fiche' if authored else 'Référence commune',
                        round(size['meters']/1.78, 4), round(size['h'], 3), round(size['w'], 3),
                        size['lift'], 'Machine' if size['machine'] else 'Humanoïde',
                        stages.get(actor.get('stage_id'), {}).get('name', ''), uid, actor['sprite'], sprites[uid][1]])

admissions = [SCALE / folder / 'admission.json' for folder in ('extraction', 'slot3')]
costume_proofs = {a['id']:a for path in admissions if ready(path) for a in read(path)['assets']}
ref_proofs = {a['actorId']:a for a in costume_proofs.values()}
wardrobe = []
alternatives = []
for f in d['fighters']:
    for i, look in enumerate(f['costumes']):
        art = look.get('sprite')
        source = art or ''
        verdict, res, sha = 'À illustrer', '', ''
        pivot, native = '', ''
        if art:
            if art == f['sprite']:
                res, sha, _ = sprites[f['id']]
                verdict = 'Service' if not i else 'Réemploi'
                if f['id'] in ref_proofs:
                    ref = ref_proofs[f['id']]
                    assert ref['referenceSha256'] == sha
                    pivot = ref['referenceMetrics']['pivotXInBounds']
            else:
                assert look['mechanicalChange'] is False
                res, sha, bounds = picture(CQC / art, True)
                alternatives.append(sha)
                verdict = 'Pose distincte'
                if look['id'] in costume_proofs:
                    proof = costume_proofs[look['id']]
                    assert proof['actorId'] == f['id'] and proof['sha256'] == sha
                    assert proof['metrics']['alphaBounds24'] == list(bounds.values())
                    pivot = proof['metrics']['pivotXInBounds']
                    native = proof['sourcePath']
                    assert digest((ROOT/native).read_bytes()) == proof['nativeSHA256']
        wardrobe.append([f['name'], i + 1, look['name'], verdict, res, pivot, look['id'], source, sha, f['id'], native])
assert len(set(alternatives)) == len(alternatives)
missing = sum(row[3] == 'À illustrer' for row in wardrobe)
planes, layer_hashes = [], []
roles = {'far':'Horizon', 'back':'Arrière-plan', 'mid':'Plan médian', 'floor':'Sol', 'front':'Premier plan'}
for scene in stages.values():
    plan = engine['plans'][scene['id']]
    for layer in scene['layers']:
        file = layer.get('asset') or ''
        order, res, sha, travel = '', '', '', ''
        verdict = 'À illustrer'
        if file:
            res, sha, _ = picture(CQC / file)
            layer_hashes.append(sha)
            verdict = 'Plan isolé'
            if layer['id'] in plan:
                order = plan.index(layer['id']) + 1
                verdict = 'Plan relié'
                travel = layer['render'].get('travel', '')
        planes.append([scene['name'], roles.get(layer['role'], layer['role']), verdict, order, travel, res, layer['id'], file, sha])
complete = {uid for uid, plan in engine['plans'].items() if plan}
linked_planes = sum(r[2] == 'Plan relié' for r in planes)
emblems = []
evidence = {x['id']:x for x in read(SCALE / 'emblems/emblems.json')['assets']}
for obj in d['projectiles'] + d['props']:
    crest = obj.get('dossierEmblem')
    if not crest or not crest.get('asset'):
        continue
    path = CQC / crest['asset']
    res, sha, _ = picture(path, True)
    source = evidence.get(obj['id'])
    if source:
        assert source['sha256'] == sha and ROOT / source['path'] == path
    assert obj.get('asset') != crest['asset']
    emblems.append([crest['title'], obj['name'], 'Ornement de dossier', res, obj['id'], crest['asset'], sha, crest['alt']])

# Keep the CQC archive and the original VEILBREAK collection as separate inventories.
restorations = []
confirmed = set()
archive = SCALE / 'archive'
p21 = SCALE / 'p21'
cells = {(r['uid'], r['family']):r for r in previous['originalCells']}
probe_file = p21 / 'probe.json' if ready(p21 / 'probe.json') else archive / 'machines-final.json'
p21_probe = read(probe_file) if ready(probe_file) else {}
p21_browser = read(p21 / 'browser.json') if ready(p21 / 'browser.json') else {}
for path in sorted((CQC / 'data/pass21-machine-costumes').glob('*-parts-v2.json')):
    item = read(path)
    uid = item['uid']
    cell = cells[uid, item['option']['family']]
    exposed = []
    for module, record in p21_probe.items():
        compares = [c for c in record.get('comparisons', []) if c['uid'] == uid]
        pins = [pin for pin in record['pins']['descriptors'] if pin['uid'] == uid]
        if (record.get('phase') == 'ready' and record.get('publiclySelectable') and
                len(pins) == 1 and pins[0]['sha256'] == digest(path.read_bytes()) and
                {c['face'] for c in compares} == {-1,1} and all(c['exposed'] and not c['changes'] for c in compares)):
            exposed.append('Core' if 'core-v' in module else 'Versus')
    note = f"{item['physicalPartCount']} pièces rétro, {item['retainedSourcePartCount']} attaches d’origine."
    scope = ', '.join(exposed) or 'Descripteur seul'
    receipt = relative(probe_file) if exposed else ''
    if p21_browser.get('status') == 'passed':
        routes = p21_browser['routes']
        drawn = {r['module'] for r in routes if not r['errors'] and
                 {v['face'] for v in r['draws'] if v['uid']==uid and v['poses']} == {-1,1}}
        played = any(a['uid']==uid and a['costume']==item['option']['id'] and a['frames']>0
                     for r in routes if r.get('match') for a in r['match']['after']['actors'])
        if {'core-v032','unified-versus-v055'} <= drawn and played and set(exposed) == {'Core','Versus'}:
            scope = 'Core et Versus · combat Versus'
            receipt = relative(p21 / 'browser.json')
            confirmed.add((uid, item['option']['family']))
    restorations.append(['P21',cell['name'],item['option']['label'],scope,
                         note,uid,cell['reconciledState'],relative(path),digest(path.read_bytes()),receipt])

p48 = read(archive / 'source-P48_ETAT_REEL_PUBLIC_V9.json')
p48_log = archive / 'zombies-runtime.json'
p48_browser = read(p48_log) if ready(p48_log) else {}
p48_adapter = CQC / 'src/cqc-p48-zombies-20261212.js'
versus = (CQC / 'modules/unified-versus-v055.html').read_text()
for entry in p48['rows']:
    uid, family = entry['uid'], entry['famille']
    if not entry['candidateRuntime5']:
        continue
    folder = CQC / 'assets/combat-costumes-pass48' / uid / family
    path = folder / 'metadata-v1.json'
    if not path.exists():
        continue
    assert entry['runtimeMetadataSHA256'] == digest(path.read_bytes())
    cell = cells[uid, family]
    drawings = sorted(folder.glob('*.png'))
    assert len(drawings)==2 and all(any(face in p.name for p in drawings) for face in ('left','right'))
    assert any(digest(p.read_bytes()) in cell['archiveSourceSHA256'] for p in drawings)
    linked = p48_adapter.name in versus and p48_adapter.exists() and uid in p48_adapter.read_text()
    scope = 'Versus · script relié' if linked else 'Fichiers seuls'
    receipt = ''
    if linked and p48_browser.get('status') == 'PASS':
        rounds = p48_browser['rounds']
        views = [s for r in rounds for s in r['selections'] if s['uid']==uid and s['chosen']==family]
        assert {v['slot'] for v in views} == {0,1}
        assert all(not v['mirror'] and v['status']=='approved' and
                   digest((CQC/v['file']).read_bytes())==v['sha256'] for v in views)
        assert all(any(a['uid']==uid and a['costume']==family and a['ready'] and a['owned']
                       for a in r['combat']['players']) for r in rounds)
        if {390,1440} <= {r['width'] for r in rounds}:
            scope = 'Versus · combat sur ordinateur et mobile'
            receipt = relative(p48_log)
            confirmed.add((uid,family))
    restorations.append(['P48',cell['name'],family.capitalize(),scope,
                         'Deux vues historiques retrouvées. La vue droite figurait déjà dans les archives.',
                         uid,cell['reconciledState'],relative(path),digest(path.read_bytes()),receipt])

# Reuse the exact three open states of the châssis audit. Only unique keys
# whose views and on-screen appearance were verified above may leave this set.
reasons = {
    'archived_right_pose_requires_review_and_authored_opposite_view':'Vérifier la pose droite et documenter la vue opposée.',
    'historical_generation_guard_requires_explicit_disposition':'Réexaminer le refus historique.',
    'historical_original_composite_coverage_requires_current_confirmation':'Vérifier la couverture par la version d’origine.'
}
names = {'retro':'Rétro', 'zombie':'Zombie', 'cyborg':'Châssis cybernétique', 'survive':'Dité',
         'metalgear':'Metal Gear', 'tuxedo':'Smoking', 'furry':'Furry'}
unconfirmed = {key for key, cell in cells.items() if cell['reconciledState'] in reasons}
assert len(cells) == len(previous['originalCells']) and len(unconfirmed) == pending
assert confirmed <= unconfirmed and all(not cells[key]['historicalGuardCount'] for key in confirmed)
verified = set()
for record in read(archive / 'admissions.json'):
    key = record['uid'],record['family']
    assert key in unconfirmed and key not in verified
    assert record['historicalState'] == cells[key]['reconciledState']
    assert record['historicalRightSHA256'] in cells[key]['archiveSourceSHA256']
    assert ready(archive / record['proof']) and set(record['views']) == {'left','right'}
    for view in record['views'].values():
        for asset in view if isinstance(view,list) else [view]:
            assert digest((CQC/asset['file']).read_bytes()) == asset['sha256']
    if record.get('descriptor'):
        for pin in (record['descriptor'],record['contract']):
            assert digest((CQC/pin['path']).read_bytes()) == pin['sha256']
    verified.add(key)
assert confirmed == verified, 'Browser observations and archive receipts disagree'
remaining = unconfirmed - confirmed
before = Counter(k[1] for k in unconfirmed)
after = Counter(k[1] for k in remaining)
with_source = Counter(k[1] for k in remaining if cells[k]['archiveSourceSHA256'])
guards = Counter(k[1] for k in remaining if cells[k]['historicalGuardCount'])
with (archive/'queue.csv').open(encoding='utf-8-sig', newline='') as stream:
    queue = list(csv.DictReader(stream))
assert len(queue) == len(remaining) and {(r['uid'], r['family']) for r in queue} == remaining
audit = read(archive / 'summary.json')
assert audit['before'] == pending and audit['admitted'] == len(confirmed)
assert audit['remaining'] == len(remaining) and audit['remainingByFamily'] == dict(after)
assert audit['rightRecordedAfter'] == sum(with_source.values())
assert audit['pendingGuards'] == sum(guards.values())
families = [[names[k],before[k],before[k]-after[k],after[k],with_source[k],guards[k],k] for k in sorted(before)]
requests = []
for key in sorted(remaining, key=lambda k:(k[1],cells[k]['name'],k[0])):
    cell = cells[key]
    requests.append([names[key[1]],cell['name'],reasons[cell['reconciledState']],key[0],key[1],
                     cell['historicalGuardCount'],', '.join(cell['archiveSourceSHA256'])])

sources = [CATALOG, VB/'battle-space.js', VB/'stage-layers.js', PENDING, SCALE/'emblems/emblems.json',
           archive/'source-P48_ETAT_REEL_PUBLIC_V9.json']
for path in [*admissions,p21/'browser.json', p21/'probe.json', archive/'machines-final.json', archive/'zombies-runtime.json',
             archive/'admissions.json',archive/'summary.json',archive/'queue.csv']:
    if ready(path):
        sources.append(path)

counts = dict(
    agents=len(d['fighters']), enemies=len(d['enemies']), bosses=len(d['bosses']),
    alternativeCostumes=len(alternatives), unillustratedSlots=missing,
    linkedLayers=linked_planes, fullStages=len(complete), dossierEmblems=len(emblems),
    archivedPairs=dict(Counter(r[0] for r in restorations)))
report = d['production'].get('reconciliationScale', {})
differences = {}
for key, actual in [('additionalCostumes',len(alternatives)), ('layers',linked_planes),
                    ('dossierEmblems',len(emblems)), ('stages',sorted(complete))]:
    declared = report.get(key)
    if actual != (sorted(declared) if key == 'stages' and declared else declared):
        differences[key] = dict(declared=declared, measured=actual)

summary = [
    ['CQC · Échelle et tenues', 'Quantité', 'Portée et limites'],
    ['Agents VEILBREAK', len(d['fighters']), 'Référence de 1,78 m pour les agents sans taille déclarée. Le moteur utilise 230 unités pour cette hauteur avant le zoom.'],
    ['Ennemis et boss mesurés', len(d['enemies'])+len(d['bosses']), 'Les hauteurs viennent des fiches de jeu. La caméra applique un zoom commun aux deux équipes.'],
    ['Tenues alternatives',len(alternatives),'Dessins statiques distincts en plus des tenues de service. Les emplacements VEILBREAK sont suivis séparément du catalogue principal.'],
    ['Tenues sans image',missing,'Seuls les emplacements des agents VEILBREAK sont concernés. Les animations restent à produire.'],
    ['Décors à cinq plans',len(complete),f'{len(stages)-len(complete)} décors conservent leur fond composite. Les ambiances du lot précédent restent distinctes.'],
    ['Plans reliés',linked_planes,f'{len(planes)-linked_planes} plans prévus restent à relier. Chaque sol est fixe.'],
    ['Blasons',len(emblems),'Ornements de dossier. Les trois concepts physiques précédemment refusés restent sans dessin dédié.'],
    ['Archives P48 et P21', len(restorations), 'Paires historiques retrouvées ou rétablies. Voir la feuille de reprise pour les périmètres et les références.'],
    ['Demandes du bilan châssis',pending,'Valeur historique conservée. Les dessins originaux de VEILBREAK sont suivis hors de ce périmètre.'],
    ['Demandes rapprochées',len(confirmed),'Paires du catalogue principal confirmées par identifiant et famille, vérifiées dans les deux sens et en combat.'],
    ['Demandes encore ouvertes',len(remaining),f'{sum(with_source.values())} avec source droite et {sum(guards.values())} sous réserve historique. Ces catégories se recoupent. Voir les deux dernières feuilles.'],
    ['Historique conservé',SHEETS,'Les feuilles précédentes sont intactes. Les adaptations originales ne sont pas certifiées 1:1 ou UHD.']
]
tables = [
    ('Bilan échelle',summary,[32,15,80]),
    ('Tailles VEILBREAK',[['Groupe','Nom','Taille (m)','Provenance','Rapport à 1,78 m','Hauteur avant zoom','Largeur avant zoom','Décalage vertical','Type','Décor associé','ID','Sprite de référence','SHA-256']]+heights,
     [14,33,12,23,14,16,16,17,17,40,40,58,39]),
    ('Tenues VEILBREAK',[['Agent','Case','Tenue','État du dessin','Définition','Pivot X mesuré','ID de tenue','Fichier CQC','SHA-256','ID agent','Source native de la variante']]+wardrobe,
     [22,10,27,22,18,17,40,55,38,28,58]),
    ('Plans VEILBREAK',[['Décor','Plan','État','Ordre','Amplitude','Définition','ID du plan','Fichier CQC','SHA-256']]+planes,
     [38,20,20,10,13,18,44,55,38]),
    ('Blasons VEILBREAK',[['Titre','Fiche','Usage','Définition','ID de fiche','Fichier CQC','SHA-256','Description']]+emblems,
     [28,32,28,18,35,55,38,55]),
    ('Reprises P48 et P21',[['Source','Personnage','Famille','Périmètre observé','Contenu conservé','ID','État châssis historique','Source du projet','SHA-256','Preuve de relecture']]+restorations,
     [12,30,18,34,58,37,48,59,38,53]),
    ('Demandes par famille',[['Famille','Bilan châssis','Rétablies','Ouvertes','Dont source droite','Dont réserves','Clé']]+families,
     [27,18,16,16,22,18,21]),
    ('Demandes ouvertes',[['Famille','Combattant','Travail à poursuivre','ID de l’incarnation','Clé','Réserves','SHA-256 de la source droite']]+requests,
     [26,35,48,44,17,13,39])
]
exports = {}
for (title,rows,_), filename in zip(tables[1:], ['tailles.csv','tenues.csv','plans.csv','blasons.csv','reprises.csv','familles.csv','demandes.csv'], strict=True):
    path = OUT / filename
    with path.open('w', encoding='utf-8-sig', newline='') as stream:
        csv.writer(stream, delimiter=';', lineterminator='\n').writerows(rows)
    with path.open(encoding='utf-8-sig', newline='') as stream:
        assert list(csv.reader(stream, delimiter=';')) == [list(map(str,row)) for row in rows]
    exports[filename] = dict(sheet=title, rows=len(rows)-1, sha256=digest(path.read_bytes()))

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
        item = sub(body, 'row', r=str(y), ht='32' if y == 1 else '51', customHeight='1')
        for x, val in enumerate(row, 1):
            if val == '':
                continue
            num = isinstance(val, (int, float))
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
    wb.find('.//{*}workbookView').attrib.update(activeTab=str(SHEETS), firstSheet=str(SHEETS))
    for i, (name, rows, widths) in enumerate(tables, SHEETS+1):
        rid = 'rIdScale' + str(i)
        target = f'worksheets/sheet{i}.xml'
        sub(wb.find('{*}sheets'), '{%s}sheet' % NS, {'{%s}id' % REL:rid}, name=name, sheetId=str(i), state='visible')
        sub(rels, rels[0].tag, Id=rid, Target=target, Type=REL+'/worksheet')
        sub(types, types[-1].tag, PartName='/xl/'+target, ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml')
        put(new, 'xl/'+target, sheet(rows, widths, i == SHEETS+1))
    for key, tree in edits.items():
        put(new, key, tree)

with ZipFile(BASE) as old, ZipFile(XLSX) as new:
    assert new.testzip() is None
    archived = [n for n in old.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', n)]
    assert len(archived) == SHEETS
    assert all(new.read(n) == old.read(n) for n in old.namelist() if n not in edits)
    hashes = {n:digest(old.read(n)) for n in archived}
previous = load_workbook(BASE, read_only=True)
current = load_workbook(XLSX, read_only=True)
assert current.sheetnames == previous.sheetnames + [t[0] for t in tables]
assert current.active.title == tables[0][0]
for name, rows, _ in tables:
    assert [[v if v is not None else '' for v in row] for row in current[name].values] == rows
result = dict(schema='cqc.tracking.scale/1', status='PASS' if not differences else 'CHECK_CATALOGUE',
              original=relative(BASE), originalSHA256=digest(BASE.read_bytes()), workbook=XLSX.name,
              workbookSHA256=digest(XLSX.read_bytes()), historicalXMLPreserved=hashes,
              sheetCount=len(current.sheetnames), activeSheet=current.active.title,
              newSheets={n:len(r)-1 for n,r,_ in tables}, exports=exports,
              counts=counts, reconciliationScaleDifferences=differences,
              sources={relative(path):digest(path.read_bytes()) for path in sources},
              historicalNativeCostumeRequests=pending, restoredKeys=sorted(confirmed),
              remainingNativeCostumeRequests=len(remaining), remainingByFamily=dict(sorted(after.items())),
              remainingWithArchivedSource=sum(with_source.values()), remainingWithHistoricalGuard=sum(guards.values()),
              absolute1to1Certified=False, nativeUHDCertified=False, globalWorkComplete=False)
(OUT / 'readback.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
print(result['status'], counts, differences, result['workbookSHA256'])
