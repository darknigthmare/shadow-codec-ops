"""Export original evening costumes using the live roster captured for the register."""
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
            if skin != 'original' and family == 'tuxedo'}
    family = {k: v for k, v in all_looks.items() if k in keys}
    assert family.keys() == keys and len(family) == 387
    assert len({k[0] for k in family}) == 382
    assert not any(r[4] == 'Tenue de soirée' for r in rows('À animer'))
    assert all(r[8:10] == (6, 10) and r[11] == 'Oui' for r in family.values())
    with (REG / 'repos-78cfc137.csv').open(encoding='utf8') as f:
        originals = list(csv.DictReader(f))
        ids = {(r['UID'],r['Tenue']) for r in originals}
    assert len(originals) == 193 and len({(r['UID'],r['Tenue'],r['Sens']) for r in originals}) == 193
    assert Counter(r['Sens'] for r in originals) == {'D':191,'G':2}
    assert Counter(r[4] for r in family.values()) == {'Droite + reflet':280,'Deux repos, actions en reflet':6,'D et G':101}
    assert sum(r[5] for r in family.values()) == 5202
    assert sum(r[7] for r in family.values() if r[-2:] in ids) == 1146
    assert len(ids) == 191 and ids < family.keys()
    assert len({uid for uid,_ in ids}) == 188
    assert {uid for uid,n in Counter(key[0] for key in ids).items() if n>1} == {'roster50__kaz_mgsv','archive__reeve','archive__virgil_at9'}
    latest = next(name for name in ('Lot Soirée','Lot Soiree','Dernier lot') if name in book.sheetnames)
    sheets = {r[-2:]: r for r in rows(latest)}
    assert sheets.keys() == ids and all(r[5] == 6 for r in sheets.values())
    assert len({r[26] for r in sheets.values()}) == 191
    coverage = next(r for r in rows('Avancement') if r[:2] == ('Famille', 'Tenue de soirée'))
    assert coverage[4:8] == (387, 387, 1, 0)
    listing = []
    for key in sorted(family, key=lambda k: (k not in ids, family[k][:2])):
        r = family[key]
        listing.append([*r[:3], 'Soirée' if key in ids else 'Déjà animée', r[5], r[7],
                        r[8], r[9], r[11], r[4], r[12], *key])
    pages = []
    for name, cols in [('Commandes', range(6,16)), ('Rituels', range(4,14))]:
        sheet = book[name]
        header = next(sheet.iter_rows(min_row=3, values_only=True))
        records = {r[-2:]: r for r in rows(name) if r[-2:] in family}
        assert records.keys() == family.keys()
        pages.append((name, [header[i] for i in cols], [[*r[:3], *[r[i] for i in cols], *k]
                                                        for k,r in records.items()]))
    origins = []
    for r in originals:
        key = (r['UID'],r['Tenue'])
        look = family[key]
        origins.append([*look[:3],'Droite' if r['Sens']=='D' else 'Gauche',
                        *[int(r[k]) for k in ('x','y','Largeur','Hauteur')],r['Fichier'],r['SHA-256'],*key])
    assert [int(Path(r[25]).stem.split('-')[-1]) for r in sorted(sheets.values(),key=lambda v:v[25])] == list(range(1772,1963))
    book.close()
    return listing, pages, sheets, origins


def export():
    listing, pages, sheets, origins = collect()
    path = HERE / 'Soiree.xlsx'
    with xlsxwriter.Workbook(path, {'strings_to_urls':False}) as dest:
        dest.set_properties({'title':'CQC Versus · Soirée · Tenues de gala', 'created':datetime(2026,12,26)})
        def fmt(bg, fg, size=10, bold=False):
            return dest.add_format(dict(font_name='Georgia' if size>12 else 'Calibri', font_color=fg, bg_color=bg, font_size=size,
                                        bold=bold, valign='vcenter', text_wrap=True, indent=1))
        title = fmt('#281820','#F3D69E',16,True)
        note = fmt('#F3E8D8','#3C2434',11)
        head = fmt('#63384B','#FFFFFF',10,True)
        normal = [fmt(bg,'#281820') for bg in ('#FBF6F2','#FFFFFF')]
        fresh = fmt('#F7E5BC','#5F341A',10,True)
        def table(name, heading, hint, labels, widths, data, height=28):
            s = dest.add_worksheet(name)
            s.hide_gridlines(2)
            s.set_zoom(85)
            s.set_tab_color('#C8A05A' if name == 'Soirée' else '#63384B')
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
                    s.write(i,j,v,fresh if name=='Soirée' and j==3 and v=='Soirée' else normal[i%2])
            s.autofilter(2,0,2+len(data),len(labels)-1)
            s.repeat_rows(0,2)
            s.set_landscape()
            s.fit_to_pages(1,0)
        base = ['Personnage','Épisode','Tenue']
        ids = ['Profil','Identifiant de tenue']
        table('Soirée','CQC Versus    /    Soirée    /    387 tenues de gala animées    /    382 incarnations',
              'Filtrez la colonne Lot sur Soirée pour voir les 191 nouveautés. Cinq incarnations disposent de deux tenues distinctes.',
              base+['Lot','Dessins','Hors repos','États sur 6','Coups sur 10','Rituels','Directions','Accès']+ids,
              [38,22,34,20,13,16,15,16,15,32,20,46,28], listing,35)
        for name, cols, records in pages:
            table(name, name+'    /    387 tenues de gala', 'Chaque ligne conserve le personnage, son épisode et sa tenue. Les actions peuvent partager leurs poses.',
                  base+cols+ids,[38,22,34]+[35]*10+[46,28],records,52)
        table('Planches','Soirée    /    191 planches de six poses    /    1 146 dessins ajoutés',
              'Les fichiers PNG sont classés par numéro de planche. Chaque image mesure 1 536 × 1 024 pixels.',
              base+['Planche','Dessins ajoutés','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,15,18,59,75,46,27],
              [[*r[:3],int(Path(r[25]).stem.split('-')[-1]),r[5],r[25],r[26],*r[-2:]]
               for r in sorted(sheets.values(),key=lambda v:v[25])],36)
        table('Repos','Soirée    /    193 vues de repos conservées',
              'Deux tenues ont un dessin distinct pour chaque direction. Les dimensions indiquent le rectangle source, en pixels, avant la mise à l’échelle.',
              base+['Direction','X','Y','Largeur','Hauteur','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,14,9,9,12,12,60,75,46,28], origins,38)
    check = openpyxl.load_workbook(path, read_only=True)
    assert [s.max_row-3 for s in check] == [387,387,387,191,193]
    expected = dict(Soirée=listing,Commandes=pages[0][2],Rituels=pages[1][2],Repos=origins)
    for name,rows in expected.items():
        assert list(check[name].iter_rows(min_row=4,values_only=True)) == [tuple(row) for row in rows]
    atlas = list(check['Planches'].iter_rows(min_row=4,values_only=True))
    assert [r[3] for r in atlas] == list(range(1772,1963)) and sum(r[4] for r in atlas) == 1146
    assert {r[-2:] for r in atlas} == {tuple(r[-2:]) for r in origins} == set(sheets)
    assert all(r[5:7] == sheets[r[-2:]][25:27] for r in atlas)
    print(path, '·', sum(r[4] for r in listing), 'dessins', Counter(r[10] for r in listing))
    check.close()


if __name__ == '__main__':
    export()
