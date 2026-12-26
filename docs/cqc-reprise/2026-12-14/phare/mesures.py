"""Reconcile the two Versus portrait passes with the playable wardrobe."""
import csv
import json
import sys
from datetime import datetime
from io import BytesIO
from pathlib import Path

import xlsxwriter
from openpyxl import load_workbook

HERE = Path(__file__).resolve().parent
REGISTRY = HERE.parent / 'registre'
# Preserve both earlier invocations and the corresponding worksheet names.
batches = {
    '--phare': ('Phare', '67e7df92', 66),
    '--essor': ('Essor', '6913eaea', 50),
    '--essaim': ('Essaim', '00674e5d', 126),
    '--escale': ('Escale', '1f9f4465', 48),
    '--binome': ('Binôme', '8dda7013', 18),
    '--relais': ('Relais', '2b65bb75', 32),
    '--bastion': ('Bastion', '0493bc77', 27),
    '--envol': ('Envol', 'e89aadf2', 105),
}
SERIES, REFERENCE, COUNT = batches[sys.argv[3] if len(sys.argv) > 3 else '--phare']


def read_measurements(path, expected):
    measurements = json.loads(Path(path).read_text())['rows']
    assert len(measurements) == expected * 2
    result = {}
    for row in measurements:
        side = row['face']
        assert side in (-1, 1)
        assert (row['width'], row['height']) == (401, 531)
        assert row['pixels'] and 0 < row['top'] <= row['bottom'] < 530
        assert 0 < row['left'] <= row['right'] < 400
        assert abs(row['bottom'] + 1 - row['height'] * .944) <= 8
        views = result.setdefault((row['uid'], row['costume']), {})
        assert side not in views
        views[side] = row
    assert len(result) == expected
    return result


def entries(local, deferred):
    with (REGISTRY / f'repos-{REFERENCE}.csv').open(encoding='utf-8-sig') as source:
        lot = {(r['UID'], r['Tenue']) for r in csv.DictReader(source)}
    assert len(lot) == COUNT
    # Four appearances can be selected before the library has published them.
    shared = local.keys() & deferred.keys()
    assert len(shared) == 4
    for key in shared:
        for face in (1, -1):
            a, b = local[key][face], deferred[key][face]
            assert (a['h'], a['w'], a['bottom']) == (b['h'], b['w'], b['bottom']), key
    remaining = local | deferred
    book = load_workbook(REGISTRY / 'CQC-Animations-20261214.xlsx', read_only=True, data_only=True)
    records = []
    for row in book['Tenues'].iter_rows(min_row=4, values_only=True):
        uid, costume = key = row[13:15]
        views = remaining.pop(key)
        a, b = views[1], views[-1]
        assert a['machine'] == b['machine']
        if not a['machine']:
            assert abs(a['standing'] - b['standing']) <= 1, key
        records.append([*row[:3], a['h'], b['h'], abs(a['h'] - b['h']),
                        a['w'], b['w'], a['bottom'] + 1, b['bottom'] + 1,
                        a.get('standing'), b.get('standing'), row[12],
                        'Oui' if key in lot else '', uid, costume])
    book.close()
    assert not remaining and len(records) == 3440
    assert sum(bool(row[13]) for row in records) == COUNT
    return records


def export(records):
    output = BytesIO()
    with xlsxwriter.Workbook(output, {'in_memory': True}) as book:
        book.set_properties({'title': 'CQC Versus · Cadrage des combattants',
                             'created': datetime(2026, 12, 20)})
        def style(bg, ink, **opts):
            return book.add_format(dict(bg_color=bg, font_color=ink, font_name='Calibri',
                                        valign='vcenter', **opts))
        title = style('#0D211E', '#D6F1DF', bold=True, font_size=16, indent=1)
        note = style('#19372F', '#D6F1DF', font_size=11, indent=1)
        heading = style('#326557', '#FFFFFF', bold=True, text_wrap=True, indent=1)
        accent = style('#F4DFAB', '#553F0F', bold=True)
        formats = []
        for bg, green in [('#F3F7F5', '#D9EFE7'), ('#FFFFFF', '#ECF8F1')]:
            formats.append([style(green if i in (3, 4) else bg, '#173C32',
                                  num_format='0.00' if i in (10, 11) else 'General',
                                  bold=i in (3, 4), text_wrap=i < 3, indent=1) for i in range(16)])

        labels = ['Combattant', 'Épisode', 'Tenue', 'Hauteur J1', 'Hauteur J2', 'Écart visible',
                  'Largeur J1', 'Largeur J2', 'Sol J1', 'Sol J2', 'Stature J1', 'Stature J2',
                  'Accès', SERIES, 'Identifiant du combattant', 'Identifiant de la tenue']
        for name, subtitle, subset in [
            (SERIES, f'{COUNT} tenues du lot {SERIES}', [r for r in records if r[13]]),
            ('Origine', '382 profils au repos', [r for r in records if r[15] == 'original']),
            ('Catalogue', '3 440 apparences au repos', records)
        ]:
            sheet = book.add_worksheet(name)
            sheet.hide_gridlines(2)
            sheet.set_tab_color('#B59149' if name == SERIES else '#326557')
            sheet.set_zoom(85)
            sheet.freeze_panes(4, 3)
            for i, size in enumerate([36, 20, 43, 12, 12, 13, 12, 12, 10, 10, 12, 12, 16, 11, 51, 61]):
                sheet.set_column(i, i, size)
            sheet.merge_range('A1:P1', 'CQC VERSUS     /     ' + subtitle.upper(), title)
            sheet.merge_range('A2:P2', 'Portraits au repos dans un cadre de 401 × 531 px à 1 440 × 900. Le sol indique le bas du dessin, en pixels depuis le haut du cadre.', note)
            sheet.merge_range('A3:P3', 'Hauteur visible et stature de cadrage peuvent différer selon la pose et les accessoires. La stature reste vide pour les modèles articulés.', note)
            for i, height in enumerate([36, 23, 23, 34]):
                sheet.set_row(i, height)
            sheet.write_row(3, 0, labels, heading)
            for j, row in enumerate(subset, 4):
                sheet.set_row(j, 39 if any(len(row[i]) > n for i, n in enumerate((26, 14, 33))) else 20)
                for col, value in enumerate(row):
                    sheet.write(j, col, value, formats[j % 2][col])
            sheet.autofilter(3, 0, len(subset) + 3, 15)
            sheet.conditional_format(4, 5, len(subset) + 3, 5,
                                     {'type': 'cell', 'criteria': '>', 'value': 8, 'format': accent})
    book = load_workbook(BytesIO(output.getvalue()), read_only=True)
    assert [s.max_row - 4 for s in book] == [COUNT, 382, 3440]
    book.close()
    (HERE.parent / SERIES.lower().replace('ô','o') / 'Cadrage.xlsx').write_bytes(output.getvalue())


if __name__ == '__main__':
    data = entries(read_measurements(sys.argv[1], 3122), read_measurements(sys.argv[2], 322))
    export(data)
    print(len(data), 'apparences vérifiées, dont', sum(r[5] > 8 for r in data),
          'avec plus de huit pixels de différence de contour.')
