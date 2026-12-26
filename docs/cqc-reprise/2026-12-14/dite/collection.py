"""Dité et châssis cybernétiques, par variante et par incarnation."""
import csv
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime
from itertools import combinations
from pathlib import Path
import openpyxl
import xlsxwriter

HERE = Path(__file__).resolve().parent
REG = HERE.parent / 'registre'
FAMILIES = {'survive':'Dité','cyborg':'Châssis cybernétique'}


def collect():
    book = openpyxl.load_workbook(REG / 'CQC-Animations-20261214.xlsx', read_only=True, data_only=True)
    def rows(name):
        return book[name].iter_rows(min_row=4, values_only=True)

    capture = json.loads((Path(sys.argv[1]) / 'pieces.json').read_text())
    assert not capture['errors']
    family = {(uid,skin):tag for uid,skin,tag,*_ in capture['families']
              if skin != 'original' and tag in FAMILIES}
    looks = {r[-2:]: r for r in rows('Tenues') if r[-2:] in family}
    assert looks.keys() == family.keys() and len(family) == 714
    assert all(r[8:10] == (6, 10) and r[11] == 'Oui' for r in looks.values())
    assert not any(r[4] in FAMILIES.values() for r in rows('À animer'))
    with (REG / 'repos-5d1cca12.csv').open(encoding='utf-8-sig') as f:
        originals = list(csv.DictReader(f))
        ids = {(r['UID'],r['Tenue']) for r in originals}
    assert len(originals) == 381 and len({(r['UID'],r['Tenue'],r['Sens']) for r in originals}) == 381
    assert Counter(r['Sens'] for r in originals) == {'D':370,'G':11}
    assert Counter(r[4] for r in looks.values()) == {'Droite + reflet':611,'Deux repos, actions en reflet':62,'D et G':41}
    assert len(ids) == 370 and ids < family.keys()
    assert Counter(Counter(uid for uid,_ in ids).values()) == {1:6,2:182}
    assert sum(looks[k][7] for k in ids) == 2220
    latest = next(name for name in ('Lot Dité','Dernier lot') if name in book.sheetnames)
    sheets = {r[-2:]: r for r in rows(latest)}
    assert sheets.keys() == ids and all(r[5] == 6 for r in sheets.values())
    assert len({r[26] for r in sheets.values()}) == 370
    def number(k):
        return int(Path(sheets[k][25]).stem.split('-')[-1])
    for tag, total, profiles, drawings, start, stop in [('survive',369,362,2965,2339,2527),
                                                        ('cyborg',345,343,3200,2527,2709)]:
        members = {k for k in looks if family[k] == tag}
        assert len(members) == total and len({k[0] for k in members}) == profiles
        assert sum(looks[k][5] for k in members) == drawings
        assert sorted(number(k) for k in members & ids) == list(range(start,stop))
        coverage = next(r for r in rows('Avancement') if r[:2] == ('Famille', FAMILIES[tag]))
        assert coverage[4:8] == (total, total, 1, 0)
    listing, grouped = [], defaultdict(list)
    def lead(k):
        return [*looks[k][:3],FAMILIES[family[k]]]
    for k in sorted(looks, key=lambda k: (k not in ids, looks[k][:2], family[k]!='survive', k)):
        r = looks[k]
        grouped[k[0]].append(k)
        listing.append([*lead(k), 'Nouvelles poses' if k in ids else 'Déjà animée',
                        r[5],r[7],r[8],r[9],r[11],r[4],r[12],*k])
    assert len(grouped) == 381
    pairs = []
    for uid, variants in sorted(grouped.items(),key=lambda g:looks[g[1][0]][:2]):
        for a,b in combinations(sorted(variants,key=lambda k:(family[k]!='survive',k)),2):
            assert looks[a][:2] == looks[b][:2]
            pair = 'Deux familles' if family[a]!=family[b] else 'Même famille'
            def item(k):
                return [FAMILIES[family[k]],looks[k][2],looks[k][5],number(k) if k in ids else 'Antérieure']
            pairs.append([*looks[a][:2],pair,*item(a),*item(b),uid,a[1],b[1]])
    assert Counter(r[2] for r in pairs) == {'Deux familles':332,'Même famille':9}
    assert len({r[-3] for r in pairs if r[2]=='Deux familles'}) == 324
    pages = []
    for name, cols in [('Commandes', range(6,16)), ('Rituels', range(4,14))]:
        sheet = book[name]
        header = next(sheet.iter_rows(min_row=3, values_only=True))
        records = {r[-2:]:r for r in rows(name) if r[-2:] in family}
        assert records.keys() == family.keys()
        pages.append((name,[header[i] for i in cols],[[*lead(k),*[r[i] for i in cols],*k] for k,r in records.items()]))
    origins = []
    for r in originals:
        k = (r['UID'],r['Tenue'])
        origins.append([*lead(k),'Droite' if r['Sens']=='D' else 'Gauche',
                        *[int(r[t]) for t in ('x','y','Largeur','Hauteur')],r['Fichier'],r['SHA-256'],*k])
    atlas = [[*lead(k),number(k),sheets[k][5],*sheets[k][25:27],*k] for k in sorted(ids,key=number)]
    book.close()
    return listing, pages, atlas, origins, pairs


def export():
    listing, pages, atlas, origins, pairs = collect()
    path = HERE / 'Dite.xlsx'
    with xlsxwriter.Workbook(path, {'strings_to_urls':False}) as dest:
        dest.set_properties({'title':'CQC Versus · Dité et châssis', 'created':datetime(2026,12,26)})
        def fmt(bg, fg, size=10, bold=False):
            return dest.add_format(dict(font_name='Consolas' if size>12 else 'Calibri', font_color=fg, bg_color=bg, font_size=size,
                                        bold=bold, valign='vcenter', text_wrap=True, indent=1))
        title = fmt('#101E28','#E7C084',16,True)
        note = fmt('#D7F0F1','#2A3B54',11)
        head = fmt('#245468','#FFFFFF',10,True)
        normal = [fmt(bg,'#101E28') for bg in ('#EEF5F4','#FFFFFF')]
        fresh = fmt('#F9E4BC','#67401C',10,True)
        def table(name, heading, hint, labels, widths, data, height=28):
            s = dest.add_worksheet(name)
            s.hide_gridlines(2)
            s.set_zoom(85)
            s.set_tab_color('#C88442' if name == 'Tenues' else '#245468')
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
                    s.write(i,j,v,fresh if name=='Tenues' and j==4 and v=='Nouvelles poses' else normal[i%2])
            s.autofilter(2,0,2+len(data),len(labels)-1)
            s.repeat_rows(0,2)
            s.set_landscape()
            s.fit_to_pages(1,0)
        base = ['Personnage','Épisode','Tenue','Famille']
        ids = ['Profil','Identifiant de tenue']
        table('Tenues','CQC Versus    /    369 tenues de Dité et 345 châssis    /    381 incarnations',
              'Filtrez le lot sur « Nouvelles poses » pour retrouver les 370 tenues qui ne disposaient que du repos.',
              base+['Lot','Dessins','Hors repos','États sur 6','Coups sur 10','Rituels','Directions','Accès']+ids,
              [38,22,34,25,20,13,16,15,16,15,32,20,46,28], listing,35)
        table('Comparaisons','341 comparaisons    /    332 entre familles et 9 au sein d’une famille',
              'Chaque paire correspond à la même incarnation. Une ligne par combinaison, y compris les huit profils à trois tenues.',
              ['Personnage','Épisode','Comparaison']+[field+' '+side for side in ('A','B') for field in ('Famille','Tenue','Dessins','Planche')]+
              ['Profil','Identifiant A','Identifiant B'],[36,22,20,24,36,13,14,24,36,13,14,46,30,30],pairs,44)
        for name, cols, records in pages:
            table(name, name+'    /    714 apparences',
                  'La même commande peut utiliser plusieurs dessins. Chaque variante conserve les gestes de son incarnation.',
                  base+cols+ids,[38,22,34,25]+[35]*10+[46,28],records,52)
        table('Planches','370 planches de six poses    /    2 220 dessins ajoutés',
              'Les planches de Dité vont de 2339 à 2526 et celles des châssis de 2527 à 2708. Les fichiers PNG mesurent 1 536 × 1 024 pixels.',
              base+['Planche','Dessins ajoutés','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,25,15,18,59,75,46,27],atlas,36)
        table('Repos','381 vues de repos conservées    /    370 à droite et 11 à gauche',
              'Onze tenues ont deux vues d’origine. Les dimensions indiquent le rectangle source, en pixels, avant la mise à l’échelle.',
              base+['Direction','X','Y','Largeur','Hauteur','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,25,14,9,9,12,12,60,75,46,28], origins,38)
    check = openpyxl.load_workbook(path, read_only=True)
    assert [s.max_row-3 for s in check] == [714,341,714,714,370,381]
    expected = dict(Tenues=listing,Comparaisons=pairs,Commandes=pages[0][2],Rituels=pages[1][2],Repos=origins,Planches=atlas)
    for name,rows in expected.items():
        assert list(check[name].iter_rows(min_row=4,values_only=True)) == [tuple(row) for row in rows]
    assert [r[4] for r in atlas] == list(range(2339,2709)) and sum(r[5] for r in atlas) == 2220
    assert {tuple(r[-2:]) for r in atlas} == {tuple(r[-2:]) for r in origins}
    print(path, '·', sum(r[5] for r in listing), 'dessins', Counter(r[11] for r in listing), len(pairs),'comparaisons')
    check.close()


if __name__ == '__main__':
    export()
