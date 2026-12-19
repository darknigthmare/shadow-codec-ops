"""Reconcile P50, Field, Élévation and the installed zombie pages without network access."""
import argparse
import csv
from collections import Counter
import datetime
import hashlib
from io import BytesIO, StringIO
import json
from pathlib import Path
import re

import openpyxl
import xlsxwriter


HERE = Path(__file__).resolve().parent
DAY = HERE.parents[1]
ROOT = DAY.parents[2]
CQC = ROOT / 'public/cqc'
ARCHIVE = CQC / 'data/costume-archives-p50-20261210.json'
QUEUE = DAY / 'kinetics/archive/queue.csv'
PRIOR = DAY / 'field/archive/catalogue.json'
PAGES = CQC / 'src/cqc-zombie-pages.js'
QA = HERE.parent / 'browser/report.json'
PROOF = HERE.parent / 'art/proof.json'
IDLES = CQC / 'src/cqc-zombie-core-idles.js'
CORE = CQC / 'src/cqc-zombie-core-pages.js'
BOOK = HERE / 'CQC-Zombies-20261212.xlsx'
REST = HERE / 'queue.csv'
REMOTE = 'https://github.com/darknigthmare/shadow-codec-ops/blob/codex/cqc-atmosphere-20261212/'
FAMILIES = {'furry': 'Furry', 'metalgear': 'Metal Gear', 'survive': 'Dité',
            'cyborg': 'Cyborg', 'tuxedo': 'Smoking', 'retro': 'Rétro'}
REVIEW = {'CHECK_RIGHT': 'Examiner la vue droite', 'CHECK_OPPOSITE': 'Contrôler la vue gauche',
          'CHECK_IDENTITY': 'Vérifier l’identité', 'HOLD_SOURCE': 'Retrouver la source',
          'HOLD_GUARD': 'Examiner la réserve', 'CHECK_OFFICIAL': 'Comparer la tenue officielle',
          'HOLD_HISTORY': 'Reprendre l’historique', 'HOLD_ART': 'Revoir la découpe'}
DARK, TEAL, PALE, OCHRE = '#142B34', '#056859', '#DAF2E9', '#825415'


def read(path):
    return json.loads(path.read_bytes())


def digest(data):
    return hashlib.sha256(data).hexdigest()


def inventory():
    raw = QUEUE.read_bytes()
    queue = list(csv.DictReader(StringIO(raw.decode('utf-8-sig'))))
    assert len(queue) == len({(r['uid'], r['family']) for r in queue}) == 2154
    src = raw.splitlines(keepends=True)
    assert len(src) == len(queue) + 1
    retain = [r for r in queue if r['family'] != 'zombie']
    residual = src[0] + b''.join(line for line, row in zip(src[1:], queue) if row['family'] != 'zombie')
    assert list(csv.DictReader(StringIO(residual.decode('utf-8-sig')))) == retain
    assert len(retain) == 1821 and {r['family'] for r in retain} == FAMILIES.keys()
    requests = {r['uid']: r for r in queue if r['family'] == 'zombie'}
    p50 = read(ARCHIVE)
    aliases = {r['uid'] for r in p50['aliasesCoveredByOriginal'] if r['family'] == 'zombie'}
    refs = {r['uid']: r for r in p50['entries'] if r['family'] == 'zombie'}
    assert len(aliases) == 8 and len(refs) == 373 and aliases.isdisjoint(refs)
    refs.update({r['uid']: r for r in p50['entries'] if r['uid'] in aliases and r['family'] == 'original'
                 and 'zombie' in r.get('coversFamilies', [])})
    assert len(refs) == 381
    prior = {mode: {k[1]: k for k in read(PRIOR)['keys'] if k[3] == 'zombie' and k[0] == mode}
             for mode in ('core', 'versus')}
    assert len(prior['core']) == 26 and len(prior['versus']) == 40
    assert prior['core'].keys() <= prior['versus'].keys()
    assert refs.keys() - prior['versus'].keys() - aliases == requests.keys()
    for uid, q in requests.items():
        entry = refs[uid]
        assert q['rightSHA256'] == entry['source']['sha256']
        assert json.loads(q['rect']) == entry['frame']['rect']
    assert len({q['rightSHA256'] for q in requests.values()}) == 330
    assert len({(q['rightSHA256'], q['rect']) for q in requests.values()}) == 332
    return residual, retain, requests, refs, aliases, prior


def roster_pages(requests):
    text = PAGES.read_text()
    raw = json.loads(text[text.index('['):text.rindex(']') + 1])
    pages = {r['uid']: r for r in raw}
    assert len(raw) == len(pages) == 333 and pages.keys() == requests.keys()
    files = {}
    for p in raw:
        path = p['file']
        assert re.fullmatch(r'assets/zombie-archive/[A-Za-z0-9_-]+\.png', path)
        if path not in files:
            blob = (CQC / path).read_bytes()
            assert blob[:8] == b'\x89PNG\r\n\x1a\n'
            files[path] = (digest(blob), int.from_bytes(blob[16:20], 'big'), int.from_bytes(blob[20:24], 'big'))
        sha, width, height = files[path]
        assert sha == p['sha256']
        assert 0 <= p['x'] < p['x'] + p['w'] <= width and 0 <= p['y'] < p['y'] + p['h'] <= height
        assert len(p['pivot']) == 2 and all(0 <= v <= 1 for v in p['pivot'])
    proof = read(PROOF)
    assert proof['count'] == len(pages)
    assert set(r['file'] for r in proof['pages']) == files.keys()
    assert len({r['rgba'] for r in proof['poses']}) == proof['unique'] == 332
    for p in proof['poses']:
        assert requests[p['uid']]['rightSHA256'] == p['source']
    return pages, files


def extra_poses(prior):
    cards = {}
    for path in (IDLES, CORE):
        text = path.read_text()
        rows = json.loads(text[text.index('['):text.rindex(']') + 1])
        for r in rows:
            assert r['uid'] not in cards and r['uid'] in prior['versus'] and r['uid'] not in prior['core']
            cards[r['uid']] = r
            for side in [r, r.get('left')]:
                if not side:
                    continue
                image = CQC / side['file']
                assert image.resolve().is_relative_to(CQC / 'assets')
                assert digest(image.read_bytes()) == side['sha256']
    assert len(cards) == 11 and sum('left' in f for f in cards.values()) == 5
    return cards


def browser_data(refs, aliases, prior, pages, extras):
    report = read(QA)
    for path, target in report['hashes'].items():
        assert digest((CQC / path).read_bytes()) == target, path
    assert set(report['originals']) == aliases
    modes = {}
    dual = {uid for uid, row in extras.items() if row.get('left')}
    for mode in ('versus', 'core'):
        run = report['sessions'][mode]
        assert not run['errors'] and not run['failed'] and run['slotsRestored']
        assert not run['edgeContact']
        assert set(run['older']) == prior[mode].keys()
        live = set(run['ids'])
        assert len(live) == run['roster']
        if mode == 'versus':
            # The dated workbook covers P50 only. Audit the later admission
            # independently before comparing every historical UID and pose.
            assert run['additions'] == [{'uid': 'archive__xof_hospital_1984', 'id': 'oc-zombie-atelier'}]
            later = {r['uid'] for r in run['additions']}
            assert later.isdisjoint(refs) and live == refs.keys() | later
            live -= later
        else:
            assert not run['additions']
        seen = {row[0] for row in run['views']}
        assert len(seen) == len(run['views'])
        assert seen == live - prior[mode].keys() - aliases
        assert len(run['combat']) == 2 and set(run['combat']) <= seen
        if mode == 'core':
            assert set(run['coreOnly']) == seen - pages.keys()
            assert set(run['coreOnly']) == extras.keys()
        states = {}
        for uid in refs:
            if uid not in live:
                state = 'Hors effectif'
            elif uid in aliases:
                state = 'Origine'
            elif uid in prior[mode]:
                state = 'Conservée'
            elif uid in pages:
                state = 'Pose testée'
            else:
                state = 'Deux vues' if uid in dual else 'Miroir'
            states[uid] = state
        modes[mode] = states
    return modes


def detail(uid, row, refs):
    notes = []
    if row['action'] == 'CHECK_IDENTITY':
        notes.append('Eguabon et le Général partagent une pose de Ghost Babel. Deux fiches conservées.')
    if row['action'] == 'CHECK_OPPOSITE':
        notes.append('La file historique demande une seconde vue dessinée.')
    if uid == 'core__fatman':
        notes.append('Ancienne réserve sur les contours. Vérification du cadre de la pose isolée.')
    if uid == 'archive__ddog':
        notes.append('L’angle supérieur gauche est masqué pour écarter le museau de la pose voisine.')
    if uid == 'roster51__mantis_tts':
        notes.append('Découpe étendue de six pixels au-dessus du crâne.')
    if refs[uid]['character'] != row['name']:
        notes.append('Ancien nom P50 conservé dans la colonne suivante.')
    return ' '.join(notes) or 'Pose droite d’archive.'


def build(refs, aliases, prior, pages, requests, retain, modes, extras):
    stream = BytesIO()
    book = xlsxwriter.Workbook(stream, {'in_memory': True, 'strings_to_urls': False, 'strings_to_formulas': False})
    book.set_properties({'title': 'CQC • Tenues zombies', 'author': 'CQC', 'created': datetime.datetime(2026, 12, 12)})
    sheets = {name: book.add_worksheet(name) for name in ('Synthèse', 'Vestiaire', 'Planches', 'Core', 'Suite')}

    def fmt(fill, fg, sz=11, bold=False, align='left', underline=False):
        return book.add_format({'font_name': 'Calibri', 'font_size': sz, 'bold': bold, 'underline': underline,
                                'text_wrap': True, 'valign': 'vcenter', 'bg_color': fill, 'font_color': fg,
                                'align': align, 'indent': int(align == 'left')})

    hero = fmt(DARK, '#FFFFFF', 17, True)
    strip = fmt('#ECF3F4', DARK)
    header = fmt(TEAL, '#FFFFFF', 11, True)
    note = fmt('#FFF3D9', OCHRE)
    link = fmt('#E7F5F1', TEAL, 11, True, 'center', True)
    count = fmt(PALE, TEAL, 21, True, 'center')
    rowfmt = [fmt(bg, DARK) for bg in ('#FFFFFF', '#F0F5F6')]
    keyfmt = [fmt(bg, TEAL, 11, True) for bg in ('#FFFFFF', '#F0F5F6')]
    numfmt = [fmt(bg, DARK, align='center') for bg in ('#FFFFFF', '#F0F5F6')]

    for sh in sheets.values():
        sh.hide_gridlines(2)
        sh.set_landscape()
        sh.set_zoom(90)
        sh.fit_to_pages(1, 0)
        sh.set_tab_color(TEAL if sh.name != 'Suite' else '#B77724')
        sh.set_footer('&LCQC     •     12.12.2026&R&P / &N')
        sh.set_row(0, 37)
        sh.set_row(1, 33)

    def start(name, title, caption, labels, widths, total):
        sh = sheets[name]
        for j, width in enumerate(widths):
            sh.set_column(j, j, width)
        sh.merge_range(0, 0, 0, 4, title, hero)
        sh.merge_range(1, 0, 1, 4, caption, strip)
        sh.write_url(2, 0, "internal:'Synthèse'!A1", link, '← Synthèse')
        sh.set_row(2, 24)
        sh.set_row(3, 33)
        sh.write_row(3, 0, labels, header)
        sh.freeze_panes(4, 2)
        sh.autofilter(3, 0, total + 3, len(labels) - 1)
        sh.repeat_rows(0, 3)
        return sh

    def write(sh, i, values, height=35):
        sh.set_row(i, height)
        for j, v in enumerate(values):
            style = keyfmt if j == 0 else numfmt if isinstance(v, (int, float)) else rowfmt
            sh.write(i, j, v, style[i % 2])

    def identity(uid):
        x = refs[uid]
        return (requests.get(uid, {}).get('name', x['character']),
                'Metal Gear Survive' if uid in aliases else x['incarnation'])

    ordered = sorted(refs, key=identity)
    sh = start('Vestiaire', '01     /     Vestiaire zombie',
               'Choisir une incarnation et filtrer le mode. « Origine » indique une créature dont l’apparence de base couvre déjà la famille zombie.',
               ['Personnage', 'Incarnation', 'Tenue', 'Versus', 'Core', 'Présentation', 'Identifiant', 'Référence P50'],
               [33, 30, 21, 17, 17, 47, 42, 21], 381)
    for i, uid in enumerate(ordered, 4):
        states = [modes[m][uid] for m in ('versus', 'core')]
        if uid in pages:
            label = 'Pose ajoutée'
            detail_text = 'Pose fixe. Droite en J1, reflet en J2 au départ.'
        elif uid in aliases:
            label, detail_text = 'Origine', 'Apparence d’origine de la créature.'
        else:
            label = 'Existante'
            detail_text = 'Tenue du vestiaire conservée.'
            if states[1] == 'Miroir':
                detail_text = 'Versus conservé. Core utilise une pose fixe et son reflet.'
            elif states[1] == 'Deux vues':
                detail_text = 'Versus conservé. Core dispose de deux vues fixes.'
            elif any(k[uid][8] for k in prior.values() if uid in k):
                detail_text = 'Conservée. Certaines images nécessitent une connexion.'
        write(sh, i, [*identity(uid), label, *states, detail_text, uid])
        sh.write_url(i, 7, refs[uid]['source']['immutableURL'], link, 'Source P50')

    sh = start('Planches', '02     /     Découpes des poses ajoutées',
               'Coordonnées en pixels, mesurées depuis le coin supérieur gauche. Pivot exprimé en fraction de la découpe. Les liens locaux supposent l’arborescence du dépôt.',
               ['Personnage', 'Incarnation', 'Planche locale', 'GitHub', 'Découpe  ·  x, y, l, h', 'Pivot  ·  x, y',
                'Point de contrôle', 'Nom P50', 'Identifiant', 'Empreinte SHA-256 de la planche'],
               [34, 29, 21, 16, 29, 24, 54, 35, 44, 71], 333)
    for i, uid in enumerate(sorted(pages, key=identity), 4):
        page, request = pages[uid], requests[uid]
        path = 'public/cqc/' + page['file']
        rect = ', '.join(str(page[k]) for k in ('x', 'y', 'w', 'h'))
        pivot = '  /  '.join(f'{v:.4f}'.replace('.', ',') for v in page['pivot'])
        write(sh, i, [*identity(uid), '', '', rect, pivot, detail(uid, request, refs), refs[uid]['character'],
                      uid, page['sha256']], 51)
        sh.write_url(i, 2, 'external:../../../../../' + path, link, Path(path).name)
        sh.write_url(i, 3, REMOTE + path, link, 'Ouvrir')

    sh = start('Core', '03     /     Onze transferts dans Core',
               'Ces tenues figuraient déjà dans Versus. Core utilise les deux vues fixes quand elles existent et un reflet sinon. Les liens ouvrent les planches dans GitHub.',
               ['Personnage', 'Incarnation', 'Vue droite', 'Vue gauche', 'Versus', 'Identifiant',
                'Découpe droite en pixels', 'Découpe gauche en pixels'],
               [31, 31, 21, 21, 20, 33, 30, 30], len(extras))
    for i, uid in enumerate(sorted(extras, key=identity), 4):
        pose = extras[uid]
        views = [pose, pose.get('left')]
        cuts = [', '.join(str(f[k]) for k in ('x', 'y', 'w', 'h')) if f else 'Reflet de la droite' for f in views]
        write(sh, i, [*identity(uid), '', 'Reflet', 'Conservée', uid, *cuts], 39)
        for j, view in enumerate(views, 2):
            if view:
                sh.write_url(i, j, REMOTE + 'public/cqc/' + view['file'], link, 'Ouvrir')

    sh = start('Suite', '04     /     Autres familles de tenues',
               'Le fichier queue.csv contient les 17 champs historiques de ces demandes dans l’ordre d’origine. Ce tableau en reprend les clés et le prochain contrôle.',
               ['Personnage', 'Incarnation', 'Famille', 'Prochain contrôle', 'Identifiant'],
               [34, 32, 19, 34, 46], len(retain))
    for i, row in enumerate(retain, 4):
        write(sh, i, [row['name'], row['incarnation'], FAMILIES[row['family']], REVIEW[row['action']], row['uid']])

    core = Counter(modes['core'].values())
    core_count = sum(core.values()) - core['Hors effectif']
    home = sheets['Synthèse']
    home.set_column('A:L', 11)
    home.merge_range('A1:L1', 'CQC     /     Tenues zombies                                      12 décembre 2026', hero)
    home.merge_range('A2:L2', 'Les 381 fiches de Versus incluent les huit créatures déjà infectées. Core possède son propre effectif. Les deux modes sont détaillés dans le vestiaire.', strip)
    home.set_row(3, 26)
    home.set_row(4, 41)
    cards = [('Incarnations', '=COUNTA(Vestiaire!A5:A385)', 381),
             ('Fiches complétées', '=COUNTIF(Vestiaire!C5:C385,"Pose ajoutée")', 333),
             ('Déjà équipées', '=COUNTIF(Vestiaire!C5:C385,"Existante")', 40),
             ('Origine infectée', '=COUNTIF(Vestiaire!C5:C385,"Origine")', 8)]
    for j, (caption, formula, result) in enumerate(cards):
        home.merge_range(3, 3*j, 3, 3*j+2, caption, header)
        home.merge_range(4, 3*j, 4, 3*j+2, '', count)
        home.write_formula(4, 3*j, formula, count, result)
    for j, key in enumerate(['Vestiaire', 'Planches', 'Core', 'Suite']):
        home.merge_range(6, 3*j, 6, 3*j+2, '', link)
        home.write_url(6, 3*j, f"internal:'{key}'!A1", link, key + '   →')
    home.set_row(6, 28)
    home.merge_range('A9:L9', 'Lecture des résultats', header)
    home.set_row(8, 24)
    notes = [
        '333 incarnations reçoivent 332 dessins distincts. Eguabon et le Général partagent une pose de Ghost Babel. Leurs fiches restent séparées.',
        'Les 333 poses de cette série utilisent un reflet pour faire face à gauche. Les animations et les secondes vues dessinées restent à produire.',
        f'Core compte {core_count} personnages. Il conserve {core["Conservée"]} choix et reçoit {core["Pose testée"]} poses de la série, plus {core["Deux vues"]} tenues à deux vues et {core["Miroir"]} avec reflet déjà disponibles dans Versus.',
        'Les 2 154 demandes historiques se répartissent entre ces 333 poses et 1 821 demandes pour six autres familles. Les archives antérieures restent intactes.',
    ]
    for n, line in enumerate(notes, 9):
        home.set_row(n, 32)
        home.merge_range(n, 0, n, 11, line, note if n == 10 else rowfmt[n % 2])
    home.merge_range('A15:L15', 'Suite du vestiaire   /   demandes de pose par famille', header)
    home.set_row(14, 25)
    totals = Counter(r['family'] for r in retain)
    for n, (family, label) in enumerate(FAMILIES.items()):
        home.merge_range(15, n*2, 15, n*2+1, label, header)
        home.merge_range(16, n*2, 16, n*2+1, '', count)
        home.write_formula(16, n*2, f'=COUNTIF(Suite!C5:C1825,"{label}")', count, totals[family])
    home.set_row(15, 23)
    home.set_row(16, 38)
    home.merge_range('A19:L19', 'Références   /   les liens GitHub nécessitent un accès au dépôt', strip)
    home.set_row(18, 24)
    for j, (name, path) in enumerate([('Suivi initial', QUEUE), ('Catalogue Field', PRIOR), ('Archive P50', ARCHIVE),
                                      ('Planches du jeu', PAGES)]):
        home.merge_range(19, j*3, 19, j*3+2, '', link)
        home.write_url(19, j*3, REMOTE + path.relative_to(ROOT).as_posix(), link, name)
    home.set_row(19, 27)
    home.merge_range('A22:L22',
                     'Portée des contrôles   /   J1 et J2 vérifiés à la sélection. Combats témoins uniquement.', strip)
    home.set_row(21, 24)
    for j, (name, path) in enumerate([('Essais Chromium', QA), ('Pixels des poses', PROOF), ('Demandes restantes', REST)]):
        home.merge_range(22, 4*j, 22, 4*j+3, '', link)
        home.write_url(22, 4*j, REMOTE + path.relative_to(ROOT).as_posix(), link, name)
    home.set_row(22, 27)
    home.activate()
    book.close()
    return stream.getvalue()


def verify(raw, refs, aliases, pages, modes, retain, extras):
    check = openpyxl.load_workbook(BytesIO(raw), data_only=True)
    assert check.sheetnames == ['Synthèse', 'Vestiaire', 'Planches', 'Core', 'Suite']
    assert check.active.title == 'Synthèse'
    assert [check.active[k].value for k in ('A5', 'D5', 'G5', 'J5')] == [381, 333, 40, 8]
    assert sum(check.active.cell(17, 1 + 2 * n).value for n in range(6)) == len(retain)
    for sheet, count in zip(check.worksheets[1:], [381, 333, len(extras), len(retain)]):
        assert sheet.freeze_panes == 'C5' and sheet.max_row == count + 4
        assert sheet.auto_filter.ref.endswith(str(count + 4))
    wardrobe = {}
    for cells in check['Vestiaire'].iter_rows(min_row=5):
        uid = cells[6].value
        wardrobe[uid] = cells[2].value
        assert cells[3].value == modes['versus'][uid] and cells[4].value == modes['core'][uid]
        assert cells[7].hyperlink.target == refs[uid]['source']['immutableURL']
    assert wardrobe.keys() == refs.keys()
    assert {u for u, s in wardrobe.items() if s == 'Origine'} == aliases
    assert {u for u, s in wardrobe.items() if s == 'Pose ajoutée'} == pages.keys()
    for cells in check['Planches'].iter_rows(min_row=5):
        info = pages[cells[8].value]
        target = (HERE / cells[2].hyperlink.target.replace('\\', '/')).resolve()
        assert target == CQC / info['file'] and target.is_file()
        assert cells[3].hyperlink.target == REMOTE + 'public/cqc/' + info['file']
        assert cells[4].value == ', '.join(str(info[k]) for k in ('x', 'y', 'w', 'h'))
        assert cells[9].value == info['sha256']
    for cells in check['Core'].iter_rows(min_row=5):
        pose = extras[cells[5].value]
        assert cells[2].hyperlink.target == REMOTE + 'public/cqc/' + pose['file']
        if 'left' in pose:
            assert cells[3].hyperlink.target == REMOTE + 'public/cqc/' + pose['left']['file']
        else:
            assert cells[3].value == 'Reflet' and not cells[3].hyperlink
    for ix, row in enumerate(retain, 5):
        assert check['Suite'].cell(ix, 5).value == row['uid']
        assert check['Suite'].cell(ix, 3).value == FAMILIES[row['family']]
    check.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Write only the dedicated report and filtered queue')
    args = parser.parse_args()
    rest, retain, requests, refs, aliases, prior = inventory()
    pages, files = roster_pages(requests)
    extras = extra_poses(prior)
    modes = browser_data(refs, aliases, prior, pages, extras)
    raw = build(refs, aliases, prior, pages, requests, retain, modes, extras)
    verify(raw, refs, aliases, pages, modes, retain, extras)
    if args.write:
        BOOK.write_bytes(raw)
        REST.write_bytes(rest)
    assert rest == REST.read_bytes()
    verify(BOOK.read_bytes(), refs, aliases, pages, modes, retain, extras)
    print(json.dumps({'book': BOOK.name, 'sha256': digest(BOOK.read_bytes()),
                      'sheets': 5, 'transfers': len(extras), 'characters': len(refs), 'poses': len(pages), 'files': len(files),
                      'existing': len(prior['versus']), 'originals': len(aliases),
                      'modes': {k: Counter(v.values()) for k, v in modes.items()},
                      'remaining': len(retain), 'csvSHA256': digest(rest)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
