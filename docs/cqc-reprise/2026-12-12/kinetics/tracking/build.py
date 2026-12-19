"""Étend le classeur de contrôle à 39 feuilles sans modifier leurs fichiers XML."""
import argparse
from collections import Counter
import csv
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import struct
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.hyperlink import Hyperlink
from openpyxl.worksheet.page import PageMargins


DEST = Path(__file__).resolve().parent
DOCS = DEST.parent
ROOT = DOCS.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
OUTPUT = DEST / 'CQC-Veilbreak-suivi-20261212.xlsx'
BASE_SHA = 'f2fe04447756ea339ffde6912991beb138d7843191027315a80e404a83946fa6'
MAIN, STORIES, MOTION, PARTS, MUSIC, SUMMARY, QUEUE = (
    'Bilan de production', 'Scènes illustrées', 'Mouvements des machines',
    'Pièces articulées', 'Musique et épilogue', 'Bilan des tenues', 'Tenues à examiner'
)
DARK, TEAL, GOLD, PAPER, INK, WHITE = '102C30', '165B55', 'FBC973', 'F2F7F6', '173C3F', 'FFFFFF'
PALE, WARN = 'D7EEE4', 'FFE3A9'
FAMILIES = {
    'cyborg': 'Châssis cybernétique', 'furry': 'Furry', 'metalgear': 'Metal Gear',
    'retro': 'Rétro', 'survive': 'Dité', 'tuxedo': 'Gala', 'zombie': 'Zombie',
}
ACTIONS = {
    'CHECK_RIGHT': 'Examiner la vue droite', 'CHECK_OPPOSITE': 'Vérifier la vue gauche',
    'CHECK_IDENTITY': 'Distinguer les identités', 'CHECK_OFFICIAL': 'Comparer les tenues officielles',
    'HOLD_ART': 'Dessin en attente', 'HOLD_GUARD': 'Demande suspendue',
    'HOLD_HISTORY': 'Correction antérieure refusée', 'HOLD_SOURCE': 'Source en attente',
}
RIGS = {
    'vb_boss_drydock_goliath': ('goliath', 'Quatre jambes télescopiques, grue, pince suspendue et contrepoids coulissant.'),
    'vb_boss_custodian_k8': ('custodian', 'Deux jambes articulées, treuil et bras à pince.'),
    'vb_boss_stilt_04': ('stilt', 'Jambes sur deux plans de profondeur, palonnier et mors distincts.'),
}
DETAILS = {
    'vb_boss_umbra_r1': ('industrial', 'Hélice arrière entre les montants.'),
    'vb_boss_cinder_pump': ('industrial', 'Bagues de guidage alternées sur les axes.'),
    'vb_boss_counterweight': ('industrial', 'Chariot vertical et manivelles couplées.'),
    'vb_boss_spanbreaker': ('industrial', 'Guide de câble et flasque derrière la rambarde.'),
    'vb_boss_aerie_09': ('transit', 'Deux soufflantes à cinq pales.'),
    'vb_boss_bellwether_vt6': ('transit', 'Deux rotors à quatre pales en perspective.'),
    'vb_boss_rail_warden': ('transit', 'Quatre roues sous les boîtes d’essieu.'),
    'vb_boss_rime_cask': ('transit', 'Deux chenilles, sept galets et deux volants.'),
    'vb_enemy_tripod_tug': ('small', 'Pas alternés sur trois appuis.'),
    'vb_enemy_ceiling_crawler': ('small', 'Pattes en diagonales alternées.'),
    'vb_enemy_hover_lens': ('small', 'Deux rotors en sens opposés.'),
    'vb_enemy_tracked_shield': ('small', 'Défilement des chenilles en fonction du déplacement.'),
    'vb_enemy_countermine_beetle': ('small', 'Une patte mobile pour deux appuis au sol.'),
    'vb_enemy_harpoon_drone': ('small', 'Patins rétractables et roues.'),
    'vb_enemy_fixed_sentry': ('small', 'Tête pivotante sur socle fixe.'),
    'vb_enemy_courier_scanner': ('small', 'Balayage du portique.'),
}


def data(path):
    return json.loads(path.read_bytes())


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def png_dimensions(path):
    with path.open('rb') as f:
        assert f.read(8) == bytes.fromhex('89504e470d0a1a0a'), path
        f.read(8)
        return struct.unpack('>II', f.read(8))


def cell(sh, row, column, value, bg=WHITE, fg=INK, bold=False, size=10, center=False):
    c = sh.cell(row, column, value)
    c.font = Font(name='Calibri', color=fg, size=size, bold=bold)
    c.fill = PatternFill('solid', fgColor=bg)
    c.alignment = Alignment(horizontal='center' if center else 'left', vertical='center',
                            wrap_text=True, indent=0 if center else 1)
    return c


def strip(sh, row, first, last, value, bg=DARK, fg=WHITE, bold=True, size=11, center=False):
    if last > first:
        sh.merge_cells(start_row=row, end_row=row, start_column=first, end_column=last)
    return cell(sh, row, first, value, bg, fg, bold, size, center)


def link(sh, row, first, last, tab):
    c = strip(sh, row, first, last, tab, TEAL, WHITE, center=True)
    c.hyperlink = Hyperlink(ref=c.coordinate, location=f"'{tab}'!A1", display=tab)


def sheet(book, title, note, widths, layout=None, pin='B4', color=TEAL):
    sh = book.create_sheet(title)
    sh.sheet_properties.pageSetUpPr.fitToPage = True
    sh.sheet_properties.tabColor = color
    sh.sheet_view.showGridLines = False
    sh.sheet_view.zoomScale = 85
    sh.page_setup.orientation = 'landscape'
    sh.page_setup.paperSize = sh.PAPERSIZE_A3
    sh.page_setup.fitToWidth = 1
    sh.page_setup.fitToHeight = 0 if layout else 1
    sh.page_margins = PageMargins(left=.28, right=.28, top=.4, bottom=.4, header=.15, footer=.15)
    sh.oddFooter.left.text = 'CQC    /    VEILBREAK       12 déc. 2026'
    sh.oddFooter.right.text = '&P / &N'
    for i, width in enumerate(widths, 1):
        sh.column_dimensions[get_column_letter(i)].width = width
    n = len(widths)
    end = 7 if title == QUEUE else n
    strip(sh, 1, 1, end, 'CQC    /    ' + title.upper() + '                       12 DÉC. 2026', fg=GOLD, size=16)
    strip(sh, 2, 1, end, note, TEAL)
    sh.row_dimensions[1].height = 38
    sh.row_dimensions[2].height = 34
    if layout:
        assert n == len(layout)
        band(sh, 3, layout, 34, head=True)
        sh.freeze_panes = pin
        sh.print_title_rows = '1:3'
    return sh


def band(sh, row, values, height, strong=(), head=False):
    bg = DARK if head else PAPER if row % 2 == 0 else WHITE
    for j, v in enumerate(values, 1):
        cell(sh, row, j, v, bg, WHITE if head else INK, head or j in strong,
             center=head or isinstance(v, (int, float)))
    sh.row_dimensions[row].height = height


def close_table(sh, rows):
    assert sh.max_row == rows + 3
    sh.auto_filter.ref = f'A3:{get_column_letter(sh.max_column)}{rows+3}'


def overview(book, work, record):
    sh = sheet(book, MAIN, 'VEILBREAK · Les scènes, les mécanismes et la musique sont suivis séparément des tenues historiques de CQC.',
               [16] * 10, color=GOLD)
    for i, (n, kind) in enumerate([(record['storyPanels'], 'Scènes illustrées'),
                                    (len(record['articulated']), 'Machines articulées'),
                                    (sum(record['articulated'].values()), 'Pièces en PNG'),
                                    (len(record['secondaryMotion']), 'Animations partielles'),
                                    (record['score']['acts'], 'Arrangements')]):
        a = i * 2 + 1
        strip(sh, 4, a, a + 1, n, PAPER, TEAL, size=22, center=True)
        strip(sh, 5, a, a + 1, kind, PAPER, INK, center=True)
    sh.row_dimensions[4].height = 34
    sh.row_dimensions[5].height = 24
    strip(sh, 7, 1, 10, 'À poursuivre dans VEILBREAK', fg=GOLD)
    sh.row_dimensions[7].height = 26
    for i, note in enumerate(work, 8):
        strip(sh, i, 1, 1, i - 7, TEAL, WHITE, center=True)
        strip(sh, i, 2, 10, note, PAPER if i % 2 == 0 else WHITE, INK, bold=False)
        sh.row_dimensions[i].height = 31
    row = 9 + len(work)
    strip(sh, row, 1, 10, 'Tenues historiques de CQC', fg=GOLD)
    strip(sh, row+1, 1, 10, '2 154 demandes ouvertes. Le châssis d’origine de Fenrir couvre déjà sa variante cyborg. Cette vérification n’ajoute aucune option au vestiaire.', WARN, INK)
    strip(sh, row+2, 1, 10, 'Les 39 premières feuilles restent intactes. Pour le suivi actuel des variantes, consulter « Bilan des tenues » puis « Tenues à examiner ».', PAPER, INK, bold=False)
    for i in [row, row+1, row+2, row+4, row+5]:
        sh.row_dimensions[i].height = 31
    for k, tabs in enumerate([(STORIES, MOTION, PARTS, MUSIC), (SUMMARY, QUEUE, 'Bilan des combats', 'Bilan échelle')]):
        for (start, end), name in zip([(1, 2), (3, 5), (6, 8), (9, 10)], tabs):
            link(sh, row + 4 + k, start, end, name)


def story_table(book, actors):
    docs = [data(DOCS / f'story-{part}.json') for part in 'ABC']
    items = [item for section in docs for item in section['assets']]
    evidence = {item['id']: item for item in items}
    assert len(evidence) == len(items) == len({a['sha256'] for a in items}) == 60
    sh = sheet(book, STORIES, 'Chaque agent dispose de trois scènes d’ouverture et de trois scènes de fin distinctes. Les dimensions indiquent la résolution native de chaque dessin.',
               [21, 17, 8, 41, 58, 18, 30, 47, 42],
               ['Agent', 'Chapitre', 'Scène', 'Illustration contrôlée', 'Récit', 'Pixels', 'ID de scène', 'Fichier CQC', 'SHA-256'], 'D4')
    row = 4
    for a in actors:
        for phase, label in [('intro', 'Ouverture'), ('ending', 'Épilogue')]:
            scenes = a['story'][phase]
            assert len(scenes) == 3
            for number, s in enumerate(scenes, 1):
                e = evidence[s['id']]
                path = CQC / s['imageAsset']
                assert path.relative_to(ROOT).as_posix() == (e.get('file') or e['path'])
                assert path.stem == s['id'] and path.stem.startswith(a['id'] + '_')
                assert digest(path) == e['sha256'] and path.stat().st_size == e['bytes']
                w, h = png_dimensions(path)
                assert [w, h] == [e['width'], e['height']]
                band(sh, row, [a['name'], label, number, e.get('admission') or e['review'], s['text'],
                               f'{w} × {h}', s['id'], s['imageAsset'], e['sha256']], 90, (1, 4))
                sh.cell(row, 2).fill = PatternFill('solid', fgColor=PALE if phase == 'intro' else WARN)
                row += 1
    close_table(sh, 60)


def machines(book, catalog, record):
    ids = {x['id']: x for k in ('bosses', 'enemies') for x in catalog[k]}
    stages = {s['id']: s for s in catalog['stages']}
    assert set(RIGS) == set(record['articulated'])
    assert set(DETAILS) == set(record['secondaryMotion'])
    motions = sheet(book, MOTION, 'Les trois machines articulées utilisent 28 dessins indépendants. Les 16 autres modèles conservent leur silhouette de base avec des mécanismes mobiles.',
                    [10, 31, 26, 19, 11, 42, 26, 34],
                    ['Secteur', 'Décor', 'Machine', 'Type de rendu', 'PNG de pièces', 'Mouvement', 'Module du jeu', 'ID du modèle'], 'C4')
    parts = sheet(book, PARTS, 'Un fichier peut être monté plusieurs fois sur le même châssis. Le décompte porte sur les fichiers PNG distincts.',
                  [11, 26, 21, 13, 13, 17, 44, 44],
                  ['Secteur', 'Machine', 'Nom dans le jeu', 'Largeur (px)', 'Hauteur (px)', 'Octets', 'Fichier CQC', 'SHA-256'], 'C4')
    proof = data(DOCS / 'small/contact.json')
    probes = {'small': set(proof)}
    for group in ('industrial', 'transit'):
        probe = data(DOCS / group / 'probe.json')
        assert not probe['errors'] and probe['moduleSHA256'] == digest(GAME / f'{group}-machines.js')
        probes[group] = {x['id'] for x in probe['images']}
    seen = set()
    for i, key in enumerate([*RIGS, *DETAILS], 4):
        x = ids[key]
        stage = stages[x['stage_id']]
        zone = catalog['stages'].index(stage) + 1
        assert key in (stage['boss_id'], stage['enemy_id'])
        n = record['articulated'].get(key, 0)
        if key in RIGS:
            group, description = RIGS[key]
            module = f'{group}-rig.js'
            js = (GAME / module).read_text(encoding='utf-8')
            files = sorted((GAME / 'assets/rigs' / group).glob('*.png'))
            assert len(files) == n
            for path in files:
                rel = path.relative_to(CQC).as_posix()
                assert rel in js
                w, h = png_dimensions(path)
                sha = digest(path)
                seen.add(sha)
                band(parts, parts.max_row + 1, [zone, x['name'], path.stem, w, h,
                     path.stat().st_size, rel, sha], 40, (2, 3))
        else:
            group, description = DETAILS[key]
            module = f'{group}-machines.js'
            assert key in probes[group] and key in (GAME / module).read_text(encoding='utf-8')
        band(motions, i, [zone, stage['name'], x['name'], 'Articulé' if n else 'Détail mobile',
                          n, description, module, key], 44, (3, 5))
        motions.cell(i, 4).fill = PatternFill('solid', fgColor=PALE if n else WARN)
    assert len(seen) == 28
    close_table(motions, 19)
    close_table(parts, 28)


def music(book, catalog, record):
    report = data(DOCS / 'music/probe.json')
    assert not report['errors'] and report['moduleSHA256'] == digest(GAME / 'battle-music.js')
    assert report['excerptSHA256'] == digest(DOCS / 'music/ligne-de-flottaison.mp3')
    ending = data(DOCS / 'music/ending/probe.json')
    assert not ending['errors'] and ending['moduleSHA256'] == digest(GAME / 'story-music.js')
    assert ending['render']['mp3SHA256'] == digest(DOCS / 'music/ending/ressac.mp3')
    assert ending['render']['bars'] == 24
    score = record['score']
    assert score['epilogue'] == 'Ressac'
    renders = {track['id']: track for track in report['render']}
    assert len(renders) == score['acts'] == 4 and score['intensities'] == 3
    sh = sheet(book, MUSIC, f"« {score['name']} » · Chaque acte partage le même arrangement entre cinq secteurs. Le niveau du boss ajoute trois paliers au thème courant.",
               [10, 11, 36, 27, 24, 10, 15, 15, 15, 15],
               ['Secteur', 'Acte', 'Décor', 'Boss', 'Arrangement', 'BPM', 'Courant (dBFS)', 'Phase 1 (dBFS)', 'Phase 2 (dBFS)', 'Phase 3 (dBFS)'], 'C4')
    bosses = {x['id']: x['name'] for x in catalog['bosses']}
    for i, s in enumerate(catalog['stages'], 1):
        a = renders[s['act']]
        assert s['musicTrack'] == a['title'] and s['audioStatus'] == 'original_interactive_act_score'
        assert len(a['rmsDBFSByIntensity']) == score['intensities'] + 1
        band(sh, i+3, [i, s['act'], s['name'], bosses[s['boss_id']], a['title'], a['bpm'],
                       *a['rmsDBFSByIntensity']], 31, (3, 5))
        for j in range(7, 11):
            sh.cell(i+3, j).number_format = '0.00'
    assert Counter(s['act'] for s in catalog['stages']) == {a: 5 for a in range(1, 5)}
    close_table(sh, score['stages'])
    strip(sh, 25, 1, 10, 'Lecture des mesures', fg=GOLD)
    for r, text in enumerate([
        'Niveaux efficaces en dBFS mesurés hors ligne à 48 kHz, volumes à 100 %. Les valeurs sont celles de l’arrangement commun à chaque acte.',
        'Les boss ajoutent successivement des frappes métalliques, un contrechant et des doubles à l’octave avec roulements.',
        f"Épilogue · « {score['epilogue']} » joue à la demande sur 24 mesures à trois temps. La réponse musicale varie selon l’agent. L’extrait de Latch dure environ {round(ending['render']['seconds'])} s."
    ], 26):
        strip(sh, r, 1, 10, text, PAPER if r % 2 == 0 else WHITE, INK, bold=False)
        sh.row_dimensions[r].height = 30
    sh.page_setup.fitToHeight = 1


def wardrobe(book):
    archive = DOCS / 'archive'
    info = data(archive / 'summary.json')
    with (archive / 'queue.csv').open(encoding='utf-8-sig', newline='') as f:
        rows = list(csv.DictReader(f))
    previous = DOCS.parent / 'scale/archive/queue.csv'
    with previous.open(encoding='utf-8-sig', newline='') as f:
        was = {(x['uid'], x['family']) for x in csv.DictReader(f)}
    now = {(x['uid'], x['family']) for x in rows}
    covered = data(archive / 'covered.json')
    assert was - now == {(covered['uid'], covered['family'])} == {('pass19__fenrir_mgr', 'cyborg')}
    assert len(was) == info['before'] == 2155
    assert len(now) == len(rows) == info['remaining'] == 2154 and now.issubset(was)
    assert Counter(r['action'] for r in rows) == info['actions']
    assert Counter(r['family'] for r in rows) == info['remainingByFamily']
    by_family = sheet(book, SUMMARY, 'Historique CQC · Le châssis d’origine de Fenrir couvre déjà la demande cyborg. Les incarnations et les familles restent séparées.',
                      [29, 15, 15, 17, 18, 19, 19, 18], color=GOLD)
    band(by_family, 4, ['Famille', 'Avant', 'Clôtures', 'À examiner', 'Vue droite repérée', 'Vue droite à retrouver', 'À contrôler', 'En attente'], 35, head=True)
    total = [0]*7
    for i, (k, name) in enumerate(FAMILIES.items(), 5):
        requests = [r for r in rows if r['family'] == k]
        n = len(requests)
        before = sum(fam == k for _, fam in was)
        right = sum(bool(r['rightGitBlob']) for r in requests)
        hold = sum(r['action'].startswith('HOLD_') for r in requests)
        values = [before, before-n, n, right, n-right, n-hold, hold]
        band(by_family, i, [name, *values], 29, (1, 4))
        total = [a+b for a, b in zip(total, values)]
    assert total == [2155, 1, 2154, info['rightRecordedAfter'], 4, 2138, 16]
    band(by_family, 12, ['Ensemble', *total], 32, head=True)
    strip(by_family, 14, 1, 8, 'Étapes de vérification', fg=GOLD)
    for i, (code, label) in enumerate(ACTIONS.items(), 15):
        bg = PAPER if i % 2 else WHITE
        strip(by_family, i, 1, 3, label, bg, INK)
        cell(by_family, i, 4, info['actions'][code], bg, TEAL, bold=True, center=True)
        strip(by_family, i, 5, 8, code, bg, INK, bold=False)
        by_family.row_dimensions[i].height = 24
    strip(by_family, 24, 1, 8, 'Une référence de pose droite dans les archives ne garantit ni la qualité du dessin ni l’existence de la vue opposée.', WARN, INK)
    by_family.row_dimensions[24].height = 32
    link(by_family, 26, 1, 4, MAIN)
    link(by_family, 26, 5, 8, QUEUE)
    by_family.row_dimensions[26].height = 30
    sh = sheet(book, QUEUE, 'Liste active de CQC · Filtrer par famille, incarnation ou étape. Le statut de la source décrit l’archive. Chaque ligne reste ouverte.',
               [30, 25, 23, 31, 17, 51, 42, 17, 21, 19, 17, 25, 40, 43, 26, 31, 12, 39, 39, 58],
               ['Personnage', 'Incarnation', 'Famille', 'Étape', 'Vue droite repérée', 'Note d’origine', 'Identifiant',
                'Code famille', 'Code étape', 'Étape passée', 'État source', 'Type de source', 'SHA-256 source',
                'Objet Git', 'Cadre', 'Pivot', 'Sommets', 'Zone partagée', 'Officiel lié', 'Référence source'], 'D4')
    for i, r in enumerate(rows, 4):
        values = [r['name'], r['incarnation'], FAMILIES[r['family']], ACTIONS[r['action']],
                  'Oui' if r['rightGitBlob'] else 'Non', r['note']]
        values.extend(r[key] for key in ['uid', 'family', 'action', 'previousAction', 'status', 'sourceKind',
                                          'rightSHA256', 'rightGitBlob', 'rect', 'pivot', 'clipVertices',
                                          'sharedWith', 'sameUIDOfficial', 'sourceURL'])
        band(sh, i, values, 55, (1, 4))
        if r['action'].startswith('HOLD_'):
            sh.cell(i, 4).fill = PatternFill('solid', fgColor=WARN)
    for index in range(8, 21):
        dim = sh.column_dimensions[get_column_letter(index)]
        dim.outlineLevel = 1
        dim.hidden = True
    sh.print_area = 'A1:G2157'
    close_table(sh, len(rows))
    return rows


def save(book, base, names, catalog, rows):
    raw, output = BytesIO(), BytesIO()
    book.active = 39
    book.views[0].firstSheet = 39
    book.save(raw)
    with ZipFile(base) as old, ZipFile(raw) as new, ZipFile(output, 'w') as destination:
        preserve = {p for p in old.namelist() if p.startswith('xl/worksheets/')} | {'docProps/core.xml'}
        assert len([p for p in preserve if re.fullmatch('xl/worksheets/sheet[0-9]+.xml', p)]) == 39
        assert preserve.issubset(new.namelist())
        for path in new.namelist():
            entry = ZipInfo(path, date_time=(2026, 12, 12, 0, 0, 0))
            entry.create_system = 3
            destination.writestr(entry, (old if path in preserve else new).read(path), ZIP_DEFLATED)
    with ZipFile(base) as old, ZipFile(output) as new:
        assert new.testzip() is None
        assert all(old.read(p) == new.read(p) for p in preserve)
    output.seek(0)
    check = openpyxl.load_workbook(output)
    assert check.sheetnames == names + [MAIN, STORIES, MOTION, PARTS, MUSIC, SUMMARY, QUEUE]
    assert check.active.title == MAIN and check.views[0].firstSheet == 39
    links = [c.hyperlink.location for sh in (check[MAIN], check[SUMMARY]) for row in sh for c in row if c.hyperlink]
    assert len(links) == 10 and all(link in {f"'{tab}'!A1" for tab in check.sheetnames} for link in links)
    assert check['Duels simulés'].max_row == 1203
    assert sum(check['Bilan des combats'].cell(i, 3).value for i in range(8, 18)) == 761
    assert check[STORIES].max_row == 63 and len({c.value for c in check[STORIES]['I'][3:]}) == 60
    assert Counter(c.value for c in check[MOTION]['E'][3:]) == {0:16, 7:2, 14:1}
    assert len({c.value for c in check[PARTS]['H'][3:]}) == 28
    assert len({c.value for c in check[MUSIC]['E'][3:23]}) == 4
    assert check[SUMMARY]['D12'].value == 2154 and check[QUEUE].max_row == 2157
    for i, r in enumerate(rows, 4):
        assert [check[QUEUE].cell(i, j).value or '' for j in (7, 8, 9, 14)] == [
            r[k] for k in ('uid', 'family', 'action', 'rightGitBlob')]
    OUTPUT.write_bytes(output.getvalue())
    report = dict(file=OUTPUT.name, sha256=digest(OUTPUT), baseSHA256=digest(base),
                  retainedXML=39, preservedRelationships=len(preserve)-40, sheets=len(check.sheetnames),
                  active=MAIN, links=len(links), historicalDuels=1200, illustratedScenes=60,
                  uniquePanels=60, articulatedMachines=3, distinctParts=28, secondaryMotion=16,
                  arrangements=4, stages=20, bossIntensities=3, epilogue='Ressac', remainingRequests=len(rows),
                  rightPoseReferences=2150, queueSHA256=digest(DOCS / 'archive/queue.csv'),
                  openWork=catalog['production']['openWork'])
    (DEST / 'readback.json').write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
    print(report)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True, type=Path, help='Classeur de départ à 39 feuilles')
    base = parser.parse_args().base.resolve()
    if not __debug__:
        parser.error('Exécuter sans optimisation Python pour conserver les contrôles.')
    if digest(base) != BASE_SHA:
        parser.error('Le classeur fourni diffère du fichier de départ à 39 feuilles.')
    book = openpyxl.load_workbook(base)
    before = book.sheetnames[:]
    assert len(before) == 39
    catalog = data(INPUT)
    production = catalog['production']
    record = production['reconciliationKinetics']
    overview(book, production['openWork'], record)
    story_table(book, catalog['fighters'])
    machines(book, catalog, record)
    music(book, catalog, record)
    rows = wardrobe(book)
    save(book, base, before, catalog, rows)


if __name__ == '__main__':
    main()
