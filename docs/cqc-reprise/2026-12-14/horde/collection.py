"""Export the playable Zombie family only, with the two special cases kept separate."""
from collections import Counter
import csv
from datetime import datetime
from pathlib import Path
import openpyxl
import xlsxwriter

HERE = Path(__file__).resolve().parent
REG = HERE.parent / 'registre'
IDS = {'zombie', 'zombie-archive', 'oc-zombie-atelier'}
INFECTED = {
    'completion44__armored_wanderer_44', 'completion44__wanderer_bomber_44',
    'pass19__big_mouth_survive', 'pass19__crawler_survive', 'pass19__frostbite_survive',
    'pass19__mortar_survive', 'pass19__tracker_survive', 'pass19__wanderer_survive',
}
MAKEUP = ('archive__captain', 'official--zombie-facepaint')


def collect():
    book = openpyxl.load_workbook(REG / 'CQC-Animations-20261214.xlsx', read_only=True, data_only=True)
    def rows(name):
        return book[name].iter_rows(min_row=4, values_only=True)
    all_looks = {r[-2:]: r for r in rows('Tenues')}
    family = {k: v for k, v in all_looks.items() if k[1] in IDS}
    assert len({k[0] for k in family}) == len(family) == 374
    assert {uid for uid, _ in all_looks} - {k[0] for k in family} == INFECTED
    assert {r[-1] for r in rows('Par profil') if r[15] == '1 / 1'} == {k[0] for k in family}
    assert not any(r[4] == 'Zombie' for r in rows('À animer'))
    special = [all_looks[k] for k in sorted([(u, 'original') for u in INFECTED] + [MAKEUP])]
    assert all(r[8:10] == (6, 10) and r[11] == 'Oui' for r in [*family.values(), *special])
    with (REG / 'repos-219211f4.csv').open(encoding='utf8') as f:
        ids = {(r['UID'], r['Tenue']) for r in csv.DictReader(f)}
    assert len(ids) == 190 and ids < family.keys()
    assert Counter(k[1] for k in ids) == {'zombie': 4, 'zombie-archive': 185, 'oc-zombie-atelier': 1}
    latest = next(name for name in ('Lot Horde', 'Dernier lot') if name in book.sheetnames)
    sheets = {r[-2:]: r for r in rows(latest)}
    assert sheets.keys() == ids and all(r[5] == 6 for r in sheets.values())
    assert len({r[26] for r in sheets.values()}) == 190
    coverage = next(r for r in rows('Avancement') if r[:2] == ('Famille', 'Zombie'))
    assert coverage[4:8] == (374, 374, 1, 0)
    listing = []
    for key in sorted(family, key=lambda k: (k not in ids, family[k][:2])):
        r = family[key]
        listing.append([*r[:3], 'Horde' if key in ids else 'Déjà animée', r[5], r[7],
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
    return listing, pages, special, sheets


def export():
    listing, pages, special, sheets = collect()
    path = HERE / 'Zombie.xlsx'
    with xlsxwriter.Workbook(path, {'strings_to_urls':False}) as dest:
        dest.set_properties({'title':'CQC Versus · Collection Zombie', 'created':datetime(2026,12,26)})
        def fmt(bg, fg, size=10, bold=False):
            return dest.add_format(dict(font_name='Calibri', font_color=fg, bg_color=bg, font_size=size,
                                        bold=bold, valign='vcenter', text_wrap=True, indent=1))
        title = fmt('#102A29','#CBFF81',16,True)
        note = fmt('#E4F0EC','#163D34',11)
        head = fmt('#24554A','#FFFFFF',10,True)
        normal = [fmt(bg,'#102A29') for bg in ('#F1F7F5','#FFFFFF')]
        fresh = fmt('#DDF8BC','#174437',10,True)
        def table(name, heading, hint, labels, widths, data, height=28):
            s = dest.add_worksheet(name)
            s.hide_gridlines(2)
            s.set_zoom(85)
            s.set_tab_color('#5E8B39' if name == 'Zombie' else '#24554A')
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
                    s.write(i,j,v,fresh if name=='Zombie' and j==3 and v=='Horde' else normal[i%2])
            s.autofilter(2,0,2+len(data),len(labels)-1)
            s.repeat_rows(0,2)
            s.set_landscape()
            s.fit_to_pages(1,0)
        base = ['Personnage','Épisode','Tenue']
        ids = ['Profil','Identifiant de tenue']
        table('Zombie','CQC Versus    /    374 tenues Zombie animées sur 374',
              'Filtrez la colonne Lot sur Horde pour voir les 190 nouveautés. Les 184 autres tenues avaient déjà leurs gestes.',
              base+['Lot','Dessins','Hors repos','États sur 6','Coups sur 10','Rituels','Directions','Accès']+ids,
              [38,22,34,20,13,16,15,16,15,32,20,46,28], listing,35)
        for name, cols, records in pages:
            table(name, name+'    /    374 tenues', 'Chaque ligne conserve le personnage, son épisode et sa tenue. Les actions peuvent partager leurs poses.',
                  base+cols+ids,[38,22,34]+[35]*10+[46,28],records,52)
        table('Planches','Horde    /    190 planches de six poses',
              'Les fichiers PNG sont classés par numéro de planche. Chaque image mesure 1 536 × 1 024 pixels.',
              base+['Planche','Dessins ajoutés','Fichier dans public/cqc','Empreinte SHA-256']+ids,
              [38,22,34,15,18,59,75,46,27],
              [[*r[:3],int(Path(r[25]).stem.split('-')[-1]),r[5],r[25],r[26],*r[-2:]]
               for r in sorted(sheets.values(),key=lambda v:v[25])],36)
        table('Cas distincts','Hors décompte    /    8 infectés et 1 maquillage',
              'Les huit créatures de Survive sont déjà infectées. Captain possède aussi une tenue Zombie comptée dans la première feuille.',
              base+['Catégorie','Dessins','États sur 6','Coups sur 10','Rituels']+ids,[38,22,34,29,14,16,16,16,46,35],
              [[*r[:3],'Maquillage officiel' if r[-2:]==MAKEUP else 'Infecté d’origine',r[5],*r[8:10],r[11],*r[-2:]] for r in special],36)
    check = openpyxl.load_workbook(path, read_only=True)
    assert [s.max_row-3 for s in check] == [374,374,374,190,9]
    print(path, '·', sum(r[4] for r in listing), 'dessins Zombie', Counter(r[10] for r in listing))
    check.close()


if __name__ == '__main__':
    export()
