"""Export the official and adapted family using the live roster captured for the register."""
import json
import sys
from collections import Counter
import csv
from datetime import datetime
from pathlib import Path
import openpyxl
import xlsxwriter

HERE = Path(__file__).resolve().parent
REG = HERE.parent / 'registre'


def collect():
    book = openpyxl.load_workbook(REG / 'CQC-Animations-20261214.xlsx', read_only=True, data_only=True)
    def rows(name):
        return book[name].iter_rows(min_row=4, values_only=True)
    all_looks = {r[-2:]: r for r in rows('Tenues')}

    capture = json.loads((Path(sys.argv[1]) / 'pieces.json').read_text())
    assert not capture['errors']
    keys = {(uid,skin) for uid,skin,family,*_ in capture['families']
            if skin != 'original' and family == 'canonical'}
    family = {k: v for k, v in all_looks.items() if k in keys}
    assert family.keys() == keys and len(family) == 415
    assert len({k[0] for k in family}) == 80
    assert not any(r[4] == 'Officielle ou adaptée' for r in rows('À animer'))
    assert all(r[8:10] == (6, 10) and r[11] == 'Oui' for r in family.values())
    with (REG / 'repos-7264f42a.csv').open(encoding='utf8') as f:
        ids = {(r['UID'], r['Tenue']) for r in csv.DictReader(f)}
    assert len(ids) == 202 and ids < family.keys()
    assert len({uid for uid,_ in ids}) == 29
    latest = next(name for name in ('Lot Insigne', 'Dernier lot') if name in book.sheetnames)
    sheets = {r[-2:]: r for r in rows(latest)}
    assert sheets.keys() == ids and all(r[5] == 6 for r in sheets.values())
    assert len({r[26] for r in sheets.values()}) == 202
    coverage = next(r for r in rows('Avancement') if r[:2] == ('Famille', 'Officielle ou adaptée'))
    assert coverage[4:8] == (415, 415, 1, 0)
    listing = []
    for key in sorted(family, key=lambda k: (k not in ids, family[k][:2])):
        r = family[key]
        listing.append([*r[:3], 'Insigne' if key in ids else 'Déjà animée', r[5], r[7],
                        r[8], r[9], r[11], r[4], r[12], *key])
    pages = []
    for name, cols in [('Commandes', range(6,16)), ('Rituels', range(4,14))]:
        sheet = book[name]
        header = next(sheet.iter_rows(min_row=3, values_only=True))
        records = {r[-2:]: r for r in rows(name) if r[-2:] in family}
        assert records.keys() == family.keys()
        pages.append((name, [header[i] for i in cols], [[*r[:3], *[r[i] for i in cols], *k]
                                                        for k,r in records.items()]))
    book.close()
    return listing, pages, sheets


def export():
    listing, pages, sheets = collect()
    path = HERE / 'Insigne.xlsx'
    with xlsxwriter.Workbook(path, {'strings_to_urls':False}) as dest:
        dest.set_properties({'title':'CQC Versus · Tenues officielles ou adaptées', 'created':datetime(2026,12,26)})
        def fmt(bg, fg, size=10, bold=False):
            return dest.add_format(dict(font_name='Calibri', font_color=fg, bg_color=bg, font_size=size,
                                        bold=bold, valign='vcenter', text_wrap=True, indent=1))
        title = fmt('#102A29','#CBFF81',16,True)
        note = fmt('#E4F0EC','#163D34',11)
        head = fmt('#24554A','#FFFFFF',10,True)
        normal = [fmt(bg,'#102A29') for bg in ('#F1F7F5','#FFFFFF')]
        fresh = fmt('#FFE2A3','#174437',10,True)
        def table(name, heading, hint, labels, widths, data, height=28):
            s = dest.add_worksheet(name)
            s.hide_gridlines(2)
            s.set_zoom(85)
            s.set_tab_color('#BC8E38' if name == 'Insigne' else '#24554A')
            s.freeze_panes(3,2)
            for i,width in enumerate(widths):
                s.set_column(i,i,width)
            assert len(widths) == len(labels) and all(len(r) == len(labels) for r in data)
            span = min(7,len(labels)-1)
            s.merge_range(0,0,0,span,heading,title)
            s.merge_range(1,0,1,span,hint,note)
            for i,h in enumerate([36,34,32]):
                s.set_row(i,h)
            s.write_row(2,0,labels,head)
            for i,row in enumerate(data,3):
                s.set_row(i,height)
                for j,v in enumerate(row):
                    s.write(i,j,v,fresh if name=='Insigne' and j==3 and v=='Insigne' else normal[i%2])
            s.autofilter(2,0,2+len(data),len(labels)-1)
            s.repeat_rows(0,2)
            s.set_landscape()
            s.fit_to_pages(1,0)
        base = ['Personnage','Épisode','Tenue']
        ids = ['Profil','Identifiant de tenue']
        table('Insigne','CQC Versus    /    415 tenues officielles ou adaptées animées sur 415',
              'Filtrez la colonne Lot sur Insigne pour voir les 202 nouveautés. Les 213 autres tenues avaient déjà leurs gestes.',
              base+['Lot','Dessins','Hors repos','États sur 6','Coups sur 10','Rituels','Directions','Accès']+ids,
              [38,22,34,20,13,16,15,16,15,32,20,46,28], listing,35)
        for name, cols, records in pages:
            table(name, name+'    /    415 tenues', 'Chaque ligne conserve le personnage, son épisode et sa tenue. Les actions peuvent partager leurs poses.',
                  base+cols+ids,[38,22,34]+[35]*10+[46,28],records,52)
        table('Planches','Insigne    /    202 planches de six poses',
              'Les fichiers PNG sont classés par numéro de planche. Chaque image mesure 1 536 × 1 024 pixels.',
              base+['Planche','Dessins ajoutés','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,15,18,59,75,46,27],
              [[*r[:3],int(Path(r[25]).stem.split('-')[-1]),r[5],r[25],r[26],*r[-2:]]
               for r in sorted(sheets.values(),key=lambda v:v[25])],36)
    check = openpyxl.load_workbook(path, read_only=True)
    assert [s.max_row-3 for s in check] == [415,415,415,202]
    print(path, '·', sum(r[4] for r in listing), 'dessins', Counter(r[10] for r in listing))
    check.close()


if __name__ == '__main__':
    export()
