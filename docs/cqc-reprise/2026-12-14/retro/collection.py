"""Export original retro costumes using the live roster captured for the register."""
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
            if skin != 'original' and family == 'retro'}
    family = {k: v for k, v in all_looks.items() if k in keys}
    assert family.keys() == keys and len(family) == 373
    assert len({k[0] for k in family}) == 373
    assert not any(r[4] == 'Rétro' for r in rows('À animer'))
    articulated = {k for k,r in family.items() if r[3]=='Pièces'}
    assert articulated == {('completion__mk2_mgs4','retro-msx'), ('completion__dwarf_gekko_mgs4','retro-msx')}
    assert all(r[8:10] == (6, 10) and r[11] == 'Oui' for k,r in family.items() if k not in articulated)
    parts = {r[-2:]: r for r in rows('Pièces') if r[-2:] in articulated}
    assert parts.keys() == articulated and all(r[4:6] == ('Oui', 10) for r in parts.values())
    with (REG / 'repos-d51b1202.csv').open(encoding='utf8') as f:
        originals = list(csv.DictReader(f))
        ids = {(r['UID'],r['Tenue']) for r in originals}
    assert len(originals) == 188 and len({(r['UID'],r['Tenue'],r['Sens']) for r in originals}) == 188
    assert Counter(r['Sens'] for r in originals) == {'D':187,'G':1}
    assert Counter(r[4] for r in family.values()) == {'Droite + reflet':265,'Deux repos, actions en reflet':11,'D et G':95,'—':2}
    assert sum(r[5] for r in family.values()) == 5510
    assert sum(r[7] for r in family.values() if r[-2:] in ids) == 1122
    assert len(ids) == 187 and ids < family.keys()
    assert len({uid for uid,_ in ids}) == 187
    assert {uid for uid,n in Counter(key[0] for key in ids).items() if n>1} == set()
    latest = next(name for name in ('Lot Rétro','Dernier lot') if name in book.sheetnames)
    sheets = {r[-2:]: r for r in rows(latest)}
    assert sheets.keys() == ids and all(r[5] == 6 for r in sheets.values())
    assert len({r[26] for r in sheets.values()}) == 187
    coverage = next(r for r in rows('Avancement') if r[:2] == ('Famille', 'Rétro'))
    assert coverage[4:8] == (373, 373, 1, 0)
    # A contemporary base sprite is not itself a nextgen variant.
    additional = {k for k in all_looks if k[1] in ('nextgen','mgs4-nextgen','oc-nextgen-collection')}
    current = {(uid, skin) for uid,skin,tag,*_ in capture['families']
               if skin != 'original' and (tag == 'nextgen' or (not tag and skin == 'nextgen'))}
    assert current == additional and len(current) == 23
    requested = {r[-2:] for r in rows('Catalogue P50')}
    assert len(current & requested) == 14
    assert {k for k in current if k not in requested} == {
        k for k in current if k[1] != 'nextgen'}
    retro = {uid:family[(uid,skin)][2] for uid,skin in family}
    assert len({uid for uid,_ in current} & retro.keys()) == 14
    assert {uid for uid,_ in current} | retro.keys() == {uid for uid,_ in all_looks}
    styles = capture['presentations']
    assert set(styles) == {uid for uid,_ in all_looks}
    assert Counter(styles.values()) == {'nextgen':371, 'retro':11}
    modern_by_uid = {uid:all_looks[(uid,skin)][2] for uid,skin in current}
    assert len(modern_by_uid) == 23
    assert {uid for uid,style in styles.items() if style == 'retro'} <= modern_by_uid.keys()
    assert {uid for uid,style in styles.items() if style == 'nextgen'} <= retro.keys()
    names = {'nextgen':'Moderne','retro':'Rétro'}
    pairings = []
    for uid in sorted(styles, key=lambda uid:(uid not in modern_by_uid,all_looks[(uid,'original')][:2])):
        item = all_looks[(uid,'original')]
        pairings.append([*item[:2], names[styles[uid]], retro.get(uid,'Origine'),
                         modern_by_uid.get(uid,'Origine'),uid])
    modern = []
    for k in sorted(current, key=lambda k:(k[0] in retro, all_looks[k][:2])):
        item = all_looks[k]
        assert item[8:10] == (6,10) and item[11] == 'Oui'
        modern.append([*item[:3], names[styles[k[0]]], 'P50' if k in requested else 'Hors P50',
                       retro.get(k[0], 'Sans variante distincte'), item[8], item[9], *k])
    listing = []
    for key in sorted(family, key=lambda k: (k not in ids, family[k][:2])):
        r = family[key]
        if key in articulated:
            listing.append([*r[:3], 'Déjà animée', 0, 0, 'Pièces', 'Pièces', 'Oui', 'Deux assemblages', r[12], *key])
            continue
        listing.append([*r[:3], 'Rétro' if key in ids else 'Déjà animée', r[5], r[7],
                        r[8], r[9], r[11], r[4], r[12], *key])
    pages = []
    for name, cols in [('Commandes', range(6,16)), ('Rituels', range(4,14))]:
        sheet = book[name]
        header = next(sheet.iter_rows(min_row=3, values_only=True))
        records = {r[-2:]: r for r in rows(name) if r[-2:] in family}
        if name == 'Rituels':
            assert records.keys() == family.keys()-articulated
            for k, r in parts.items():
                records[k] = (*r[:3], 'Pièces', *r[6:16], *k)
        else:
            assert records.keys() == family.keys()
        pages.append((name, [header[i] for i in cols], [[*r[:3], *[r[i] for i in cols], *k]
                                                        for k,r in records.items()]))
    origins = []
    for r in originals:
        key = (r['UID'],r['Tenue'])
        look = family[key]
        origins.append([*look[:3],'Droite' if r['Sens']=='D' else 'Gauche',
                        *[int(r[k]) for k in ('x','y','Largeur','Hauteur')],r['Fichier'],r['SHA-256'],*key])
    assert [int(Path(r[25]).stem.split('-')[-1]) for r in sorted(sheets.values(),key=lambda v:v[25])] == list(range(2152,2339))
    book.close()
    return listing, pages, sheets, origins, modern, pairings


def export():
    listing, pages, sheets, origins, modern, pairings = collect()
    path = HERE / 'Retro.xlsx'
    with xlsxwriter.Workbook(path, {'strings_to_urls':False}) as dest:
        dest.set_properties({'title':'CQC Versus · Rétro · Salle d’arcade', 'created':datetime(2026,12,26)})
        def fmt(bg, fg, size=10, bold=False):
            return dest.add_format(dict(font_name='Consolas' if size>12 else 'Calibri', font_color=fg, bg_color=bg, font_size=size,
                                        bold=bold, valign='vcenter', text_wrap=True, indent=1))
        title = fmt('#141436','#70F3F4',16,True)
        note = fmt('#D9ECFF','#2A3B54',11)
        head = fmt('#47487F','#FFFFFF',10,True)
        normal = [fmt(bg,'#141436') for bg in ('#EDEEFF','#FFFFFF')]
        fresh = fmt('#FFD5DF','#73324A',10,True)
        def table(name, heading, hint, labels, widths, data, height=28):
            s = dest.add_worksheet(name)
            s.hide_gridlines(2)
            s.set_zoom(85)
            s.set_tab_color('#E06185' if name == 'Rétro' else '#47487F')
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
                    s.write(i,j,v,fresh if name=='Rétro' and j==3 and v=='Rétro' else normal[i%2])
            s.autofilter(2,0,2+len(data),len(labels)-1)
            s.repeat_rows(0,2)
            s.set_landscape()
            s.fit_to_pages(1,0)
        base = ['Personnage','Épisode','Tenue']
        ids = ['Profil','Identifiant de tenue']
        table('Rétro','CQC Versus    /    Rétro    /    373 apparences animées    /    373 incarnations',
              'Filtrez la colonne Lot sur Rétro pour voir les 187 nouveautés. Chaque incarnation a sa propre tenue.',
              base+['Lot','Dessins','Hors repos','États sur 6','Coups sur 10','Rituels','Directions','Accès']+ids,
              [38,22,34,20,13,16,15,16,15,32,20,46,28], listing,35)
        table('Nouvelle génération','Nouvelle génération    /    23 variantes animées    /    14 profils avec les deux styles',
              '11 complètent une origine rétro. Les 12 autres proposent un autre dessin à des profils déjà modernes.',
              base+['Style d’origine','Catalogue','Variante Rétro','États sur 6','Coups sur 10']+ids,
              [38,30,44,17,16,31,15,16,46,29],modern,38)
        table('Deux styles','382 profils    /    371 origines modernes    /    11 origines rétro',
              'Origine indique que le style est fourni par la tenue de base. Les autres cellules donnent le nom à chercher dans le vestiaire.',
              ['Personnage','Épisode','Style d’origine','Rétro','Nouvelle génération','Profil'],
              [40,35,20,37,44,46],pairings,36)
        for name, cols, records in pages:
            table(name, name+'    /    373 apparences', ('P désigne un assemblage de pièces. Une même pose peut servir à plusieurs commandes.' if name=='Commandes' else 'Pour les assemblages, les fractions donnent le nombre d’images pilotées sur la durée du rituel.'),
                  base+cols+ids,[38,22,34]+[35]*10+[46,28],records,52)
        table('Planches','Rétro    /    187 planches de six poses    /    1 122 dessins ajoutés',
              'Les fichiers PNG sont classés par numéro de planche. Chaque image mesure 1 536 × 1 024 pixels.',
              base+['Planche','Dessins ajoutés','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,15,18,59,75,46,27],
              [[*r[:3],int(Path(r[25]).stem.split('-')[-1]),r[5],r[25],r[26],*r[-2:]]
               for r in sorted(sheets.values(),key=lambda v:v[25])],36)
        table('Repos','Rétro    /    188 vues de repos conservées',
              'Skulls — Mist conserve deux repos distincts. Les dimensions indiquent le rectangle source, en pixels, avant la mise à l’échelle.',
              base+['Direction','X','Y','Largeur','Hauteur','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,14,9,9,12,12,60,75,46,28], origins,38)
    check = openpyxl.load_workbook(path, read_only=True)
    assert [s.max_row-3 for s in check] == [373,23,382,373,373,187,188]
    expected = dict(Rétro=listing,Commandes=pages[0][2],Rituels=pages[1][2],Repos=origins)
    expected['Nouvelle génération'] = modern
    expected['Deux styles'] = pairings
    for name,rows in expected.items():
        assert list(check[name].iter_rows(min_row=4,values_only=True)) == [tuple(row) for row in rows]
    atlas = list(check['Planches'].iter_rows(min_row=4,values_only=True))
    assert [r[3] for r in atlas] == list(range(2152,2339)) and sum(r[4] for r in atlas) == 1122
    assert {r[-2:] for r in atlas} == {tuple(r[-2:]) for r in origins} == set(sheets)
    assert all(r[5:7] == sheets[r[-2:]][25:27] for r in atlas)
    print(path, '·', sum(r[4] for r in listing), 'dessins', Counter(r[10] for r in listing))
    check.close()


if __name__ == '__main__':
    export()
