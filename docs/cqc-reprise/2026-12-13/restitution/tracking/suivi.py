"""Consolidate P51–P52 with the December 13 workbook. Python 3.10+, openpyxl 3.1."""
from collections import Counter
from copy import copy
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import tempfile
from urllib.parse import urlparse
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from openpyxl import load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.hyperlink import Hyperlink

HERE = Path(__file__).resolve().parent
LOT = HERE.parent
BASE = LOT.parent / 'complements/tracking/CQC-Vestiaire-complet-20261213.xlsx'
GAME = LOT.parents[3] / 'public/cqc'
OUTPUT = HERE / 'CQC-Vestiaire-restauration-20261213.xlsx'
ORIGINAL = {
    'core__quiet': 'À son arrivée à Mother Base, Quiet porte sa tenue d’origine. Le manteau drapé est une création libre.',
    'archive__snake_nes': 'Les lunettes ne changent pas la silhouette du personnage NES. La pose avec lunettes visibles est une création libre.',
    'core__snake_mg2': 'La bouteille ne donne pas de tenue distincte dans MG2. Le dessin avec bouteille visible est une création libre.',
}
LEFT = {('archive__paz','official--swimsuit'),('archive__paz','official--zeke-pilot'),
        ('archive__raiden_vr','official--x-raiden-substance')}
DARK, GREEN, AMBER, BLUE = '142F37','116653','954018','285381'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def check_file(path,digest):
    assert path.startswith('assets/') and '..' not in Path(path).parts
    assert sha256((GAME/path).read_bytes()).hexdigest()==digest,path


def keyed(rows,key):
    index={key(row):row for row in rows}
    assert len(index)==len(rows)
    return index


def load_sources():
    info=read(HERE/'references-p52.json')
    refs=keyed(info['entries'],lambda r:(r['uid'],r['p50Id']))
    sources=keyed(read(LOT/'sources.json'),lambda r:(r['uid'],r['p50Id']))
    proof=read(LOT/'restauration-proof.json')
    pages=keyed(proof['pages'],lambda r:r['file'])
    poses=keyed(proof['poses'],lambda r:(r['uid'],r['id']))
    assert len(sources)==len(poses)==proof['count']==proof['unique']==10
    assert len({a['rgba'] for a in poses.values()})==10
    for file,page in pages.items():
        check_file(file,page['sha256'])
    base=keyed(read(LOT.parent/'complements/sources.json'),lambda r:(r['uid'],r['id']))
    assert set(sources)=={k for k,v in refs.items() if v['evidence'] in ('P51','P52')}
    for k,ref in refs.items():
        uid,p50=k
        if ref['evidence']=='Original':
            assert uid in ORIGINAL and ref['p52Id']=='original'
            assert base[k]['inputSha256']==ref['sha256']
            check_file(base[k]['input'],ref['sha256'])
            continue
        source=sources[k]
        assert source['sha256']==ref['sha256'] and source['p52Id']==ref['p52Id']
        assert source['id']==p50+('-archives' if k in base else '')
        pose=poses[uid,source['id']]
        assert pose['label']==source['label'] and not pose.get('left')
        page=pages[pose['file']]
        assert page['sha256']==pose['sha256']
        for x,w,limit in [('x','w','width'),('y','h','height')]:
            assert pose[x]>=0 and pose[w]>0 and pose[x]+pose[w]<=page[limit]
    return refs,sources,poses,'https://github.com/darknigthmare/shadow-codec-ops/blob/'+info['commit']+'/'+info['path']


def style(cell,bg,fg=DARK,bold=False,size=11):
    cell.font=Font(name='Calibri',size=size,color=fg,bold=bold)
    cell.fill=PatternFill('solid',fgColor=bg)
    cell.alignment=Alignment(vertical='center',wrap_text=True,indent=1)


def go(cell,tab):
    cell.value=tab
    cell.hyperlink=Hyperlink(ref=cell.coordinate,location=f"'{tab}'!A1",display=tab)
    style(cell,'DBEDE8',GREEN,True)


def panel(s,i,start,end,body,fg=DARK,bg='E5F1EE',h=32,size=11):
    if start!=end:
        s.merge_cells(start_row=i,start_column=start,end_row=i,end_column=end)
    style(s.cell(i,start,body),bg,fg,fg=='FFFFFF',size)
    s.row_dimensions[i].height=h


def table(book,name,pos,title,caption,headers,widths,rows,freeze='D4'):
    s=book.create_sheet(name,pos)
    s.sheet_view.showGridLines=False
    s.sheet_view.zoomScale=85
    s.sheet_properties.pageSetUpPr.fitToPage=True
    s.sheet_properties.tabColor=GREEN
    s.page_setup.orientation='landscape'
    s.page_setup.fitToWidth=1
    s.page_setup.fitToHeight=0
    s.print_title_rows='1:3'
    s.freeze_panes=freeze
    panel(s,1,1,3,title,'FFFFFF',DARK,35,15)
    go(s['D1'],'Bilan')
    panel(s,2,1,min(len(headers),6),caption,GREEN,h=37)
    for c,(label,w) in enumerate(zip(headers,widths,strict=True),1):
        s.column_dimensions[get_column_letter(c)].width=w
        style(s.cell(3,c,label),GREEN,'FFFFFF',True)
    s.row_dimensions[3].height=26
    for i,row in enumerate(rows,4):
        lines=2
        for j,(v,w) in enumerate(zip(row,widths,strict=True),1):
            cell=s.cell(i,j,v)
            style(cell,('F0F6F6','FFFFFF')[i%2])
            if isinstance(v,str) and v.startswith('https://'):
                cell.value='Voir la source'
                cell.hyperlink=v
                cell.font=Font(name='Calibri',size=11,color=BLUE,underline='single')
            elif v:
                lines=max(lines,1+len(str(v))//max(1,int(w*.8)-2))
        s.row_dimensions[i].height=16*lines+7
    s.auto_filter.ref=f'A3:{get_column_letter(len(headers))}{len(rows)+3}'
    return s


def archive(book):
    # The previous totals are intentional snapshots. Use cached values when
    # opening that file so later changes cannot alter old counts.
    previous={'Bilan','À finir','Catalogue','Compléments'}
    for name in previous:
        s=book[name]
        s.title='Avant · '+name
        s['A1']='Archive  •  '+name
        s.sheet_properties.tabColor='82939D'
        s.sheet_view.tabSelected=False
    for c in book['Avant · Bilan'][4]:
        if c.value in previous:
            go(c,'Avant · '+c.value)
            c.value=c.value.removeprefix('Avant · ')
    for s in book:
        if s['D1'].hyperlink:
            go(s['D1'],'Bilan')
    current=book.copy_worksheet(book['Avant · Catalogue'])
    current.title='Catalogue'
    book.move_sheet(current,offset=1-book.index(current))
    current['A1']='CQC    /    Catalogue actuel'
    current['A2']='Les 2 994 demandes conservent leurs identifiants historiques. Le mode et la tenue du jeu indiquent où retrouver chaque apparence.'
    current['H3']='État avant'
    current.column_dimensions['H'].width=23
    current.auto_filter.ref='A3:L2997'
    current.freeze_panes='D4'
    current.sheet_view.showGridLines=False
    current.sheet_view.zoomScale=85
    current.sheet_properties.tabColor=GREEN
    current.column_dimensions['A'].width=23
    current.column_dimensions['L'].width=64
    go(current['D1'],'Bilan')
    return current


def restore(book,refs,sources,poses,url):
    current=archive(book)
    sheets=book['Planches']
    assert sheets.max_row==2068
    changes,links,missing,used=[],[],[],set()
    for i,row in enumerate(current.iter_rows(min_row=4),4):
        state,kind,name,label,mode,uid,rid,_,puid,p50,family,note=[c.value for c in row]
        current.cell(i,8).value=state
        k=(puid,p50)
        if k in refs:
            ref=refs[k]
            assert uid==puid and kind=='OF'
            used.add(k)
            previous=state
            if uid in ORIGINAL:
                assert previous=='Adaptation'
                state='Original'
                newlabel=ref['label']
                newrid='original'
                note=ORIGINAL[uid]
                preserved='Création libre'
            else:
                r=sources[k]
                state='Archive '+ref['evidence']
                newlabel,newrid=r['label'],r['id']
                mode='Versus et Core' if uid.startswith('core__') else 'Versus'
                if previous=='Adaptation':
                    note='L’archive documente cette tenue. L’adaptation reste disponible séparément.'
                    preserved='Adaptation conservée'
                elif previous=='Original' and uid=='npc53__mosquito_tpp':
                    note='Le mutin MSF provient de l’Original corrigé P51. Le sélectionner comme tenue distincte. Original conserve la tenue de recrutement.'
                    preserved='Tenue de recrutement'
                elif previous=='Original' and uid=='npc53__malak_tpp':
                    note='La tenue de captif est une pose distincte de la tenue de base de Malak.'
                    preserved='Tenue de base'
                else:
                    assert previous=='Non résolu' and p50=='official--link-battle-color-b'
                    note='La couleur B de Link Battle est retrouvée dans P52 pour cette incarnation.'
                    preserved='Aucune pose antérieure'
                a=poses[uid,newrid]
                sheets.append([kind,name,newlabel,Path(a['file']).name,a['x'],a['y'],a['w'],a['h'],
                               uid,newrid,a['rgba'],a['sha256'],r['sha256'],r['blob']])
                n=sheets.max_row
                for c in range(1,15):
                    sheets.cell(n,c)._style=copy(sheets.cell(n-2,c)._style)
                sheets.row_dimensions[n].height=43
            changes.append([name,state,newlabel,previous,label,preserved,note,uid,p50,newrid,rid,ref['sha256']])
            for address in ref['refs']:
                links.append([name,newlabel,ref['evidence'],urlparse(address).netloc,address,uid,p50])
            for j,v in [(1,state),(4,newlabel),(5,mode),(7,newrid),(12,note)]:
                current.cell(i,j).value=v
            style(current.cell(i,1),'D9EEE8',GREEN,True)
            current.row_dimensions[i].height=70
        if state=='Non résolu':
            missing.append([name,label,mode,uid,p50,note])
    assert used==set(refs)
    assert {(r[3],r[4]) for r in missing}==LEFT
    assert sheets.max_row==2078
    sheets.auto_filter.ref=f'A3:N{sheets.max_row}'
    sheets['A1']='CQC    /    Toutes les poses'
    sheets['A2']='Les 2 065 entrées précédentes sont conservées. Les dix poses rétablies apparaissent à la suite, avec leurs empreintes. Les reflets ne comptent pas pour un second dessin.'
    table(book,'Corrections',0,'P51 et P52    /    Corrections',
          'Les archives et les tenues de base indiquent la correspondance documentaire. Les adaptations et les créations libres restent dans le vestiaire sans augmenter le décompte des demandes.',
          ['Personnage','État actuel','Tenue documentée','État avant','Libellé précédent','Autre version','Motif','UID','ID P50','ID du jeu','Ancien ID','SHA-256 de la source'],
          [33,21,43,20,44,29,61,40,45,48,46,80],changes)
    table(book,'À finir',1,'CQC    /    Demandes sans pose',
          'Ces trois demandes restent distinctes des archives et des adaptations disponibles.',
          ['Personnage','Tenue','Mode','UID','ID P50','Précision'],[37,46,20,38,46,57],missing,freeze='B4')
    links.insert(0,['Inventaire public','Les 13 corrections','P52','GitHub',url,'',''])
    table(book,'Sources P52',2,'CQC    /    Pièces de référence',
          'Les liens proviennent de l’inventaire public des tenues officielles P52. Ils servent à retrouver les références et ne certifient pas la fidélité du dessin.',
          ['Personnage','Tenue','Dossier','Site','Lien','UID','ID P50'],[36,48,17,35,23,43,46],links,freeze='B4')
    book.move_sheet(current,offset=3-book.index(current))
    return current


def summary(book,current):
    s=book.create_sheet('Bilan',0)
    book.active=0
    s.sheet_view.tabSelected=True
    s.sheet_view.showGridLines=False
    s.sheet_view.zoomScale=90
    s.sheet_properties.tabColor=GREEN
    s.sheet_properties.pageSetUpPr.fitToPage=True
    s.page_setup.orientation='landscape'
    s.page_setup.fitToHeight=1
    s.page_setup.fitToWidth=1
    for i,w in enumerate((26,20,20,23,23,20,21),1):
        s.column_dimensions[get_column_letter(i)].width=w
    panel(s,1,1,7,'CQC    /    Tenues retrouvées dans les archives P51 et P52','FFFFFF',DARK,38,17)
    panel(s,2,1,7,'Suivi du 13 décembre 2026     •     Les archives remplacent certaines correspondances dans le suivi. Les poses précédentes restent disponibles.',GREEN)
    for i,tab in enumerate(['Catalogue','Corrections','À finir','Sources P52','Planches','Avant · Bilan','Historique'],1):
        go(s.cell(4,i),tab)
    s.row_dimensions[4].height=29
    counts=Counter((r[1],r[0]) for r in current.iter_rows(min_row=4,values_only=True))
    assert counts=={('OC','Déjà couvert'):2603,('OC','Création'):7,('OF','Déjà couvert'):356,
                    ('OF','Original'):4,('OF','XOF séparé'):1,('OF','Adaptation'):10,
                    ('OF','Archive P51'):6,('OF','Archive P52'):4,('OF','Non résolu'):3}
    groups=[('Déjà couvert',),('Archive P51','Archive P52'),('Original','XOF séparé'),
            ('Adaptation','Création'),('Non résolu',)]
    for j,text in enumerate(['Périmètre','Déjà couvert','Archives','Original ou XOF','Adaptation ou OC','Sans pose','Total'],1):
        style(s.cell(6,j,text),GREEN,'FFFFFF',True)
    s.row_dimensions[6].height=31
    for i,(title,types) in enumerate([('Créations · OC',['OC']),('Tenues · OF',['OF']),('Ensemble',['OC','OF'])],7):
        values=[sum(counts[t,k] for t in types for k in g) for g in groups]
        for j,value in enumerate([title,*values,sum(values)],1):
            bg,fg=('EFF6F6',DARK) if i!=9 else (DARK,'FFFFFF')
            if i==8 and j==6:
                bg,fg='FBE8D6',AMBER
            style(s.cell(i,j,value),bg,fg,i==9 or j in (1,6,7))
        s.row_dimensions[i].height=26
    panel(s,11,1,7,'Ce qui change pour les 384 tenues officielles','FFFFFF',GREEN,25)
    lines=[
        ('10 poses retrouvées','Deux couleurs B de Link Battle sont désormais documentées. Six dessins d’archives complètent une adaptation existante. Malak et Mosquito ont chacun une pose plus précise.'),
        ('3 créations libres','Le manteau de Quiet, les lunettes visibles de Snake sur NES et la bouteille visible de Snake dans MG2 restent des créations libres. Pour l’apparence documentée, choisir Original.'),
        ('3 tenues sans pose','Paz attend son maillot et sa tenue de pilote de ZEKE. La version X Raiden des missions VR reste également à illustrer.'),
        ('Lecture du bilan','Les 381 demandes OF avec une correspondance comprennent dix adaptations sans archive distincte. Les sept créations OC du profil XOF de 1984 complètent les 2 603 OC antérieurs.'),
        ('Fidélité visuelle','Une archive atteste la présence du dessin dans le projet. Elle ne certifie pas une reproduction exacte du jeu source. Une pose droite et son reflet comptent comme un seul dessin.'),
        ('Historique','Les onglets « Avant » conservent les résultats précédents. L’onglet Historique garde les 2 987 entrées initiales. Les 2 075 entrées des planches incluent les poses partagées.'),
    ]
    for i,(heading,body) in enumerate(lines,12):
        panel(s,i,1,1,heading,GREEN,'DDEFE9',44)
        panel(s,i,2,7,body,DARK,('F0F5F6','FFFFFF')[i%2],44)
    return dict(counts)


def stable_bytes(book):
    # Keep the date of this fixed report stable across repeated exports.
    raw,result=BytesIO(),BytesIO()
    old=tempfile.tempdir
    if Path('/dev/shm').is_dir():
        tempfile.tempdir='/dev/shm'
    try:
        book.save(raw)
    finally:
        tempfile.tempdir=old
    with ZipFile(raw) as src, ZipFile(result,'w') as dst:
        for name in src.namelist():
            part=src.read(name)
            if name=='docProps/core.xml':
                part=re.sub(rb'(<dcterms:modified[^>]*>).*?(</dcterms:modified>)',
                            rb'\g<1>2026-12-13T00:00:00Z\g<2>',part)
            dst.writestr(ZipInfo(name,(2026,12,13,0,0,0)),part,compress_type=ZIP_DEFLATED)
    return result.getvalue()


def main():
    refs,sources,poses,url=load_sources()
    previous=BASE.read_bytes()
    book=load_workbook(BytesIO(previous),data_only=True)
    current=restore(book,refs,sources,poses,url)
    report=summary(book,current)
    result=stable_bytes(book)
    assert BASE.read_bytes()==previous
    with tempfile.NamedTemporaryFile(dir=HERE,suffix='.tmp',delete=False) as handle:
        temp=Path(handle.name)
    try:
        temp.write_bytes(result)
        temp.replace(OUTPUT)
    finally:
        temp.unlink(missing_ok=True)
    print(OUTPUT.name,len(result),sha256(result).hexdigest())
    print(report)


if __name__=='__main__':
    main()
