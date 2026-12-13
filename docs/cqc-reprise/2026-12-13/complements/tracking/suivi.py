"""Consolidate CQC costumes. Run with Python 3.10+ and XlsxWriter."""
from collections import Counter
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import runpy
from tempfile import NamedTemporaryFile

import xlsxwriter

HERE = Path(__file__).resolve().parent
LOT = HERE.parent
GAME = LOT.parents[3] / 'public/cqc'
PREVIOUS = LOT.parent / 'wardrobe/tracking/suivi.py'
OUTPUT = HERE / 'CQC-Vestiaire-complet-20261213.xlsx'
XOF = 'archive__xof_hospital_1984'
ORIGINALS = {
    ('npc53__malak_tpp','official--captive'): 'npc53__malak_tpp',
    ('npc53__viscount_tpp','official--captive'): 'npc53__viscount_tpp',
    ('npc53__mosquito_tpp','official--msf-mutineer'): 'npc53__mosquito_tpp',
    ('completion44__xof_trooper_44','official--hospital-raid'): XOF,
}
BEFORE, ADAPTED, DESIGNED, BASE, SEPARATE, MISSING = (
    'Déjà couvert', 'Adaptation', 'Création', 'Original', 'XOF séparé', 'Non résolu'
)
STATUSES = (BEFORE, ADAPTED, DESIGNED, BASE, SEPARATE, MISSING)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def verify_image(file, digest):
    assert file.startswith('assets/') and '..' not in Path(file).parts
    assert sha256((GAME/file).read_bytes()).hexdigest()==digest, file


def read_additions():
    """Join each entry to an explicit UID, a frame and an existing page."""
    sources = read(LOT/'sources.json')
    proof = read(LOT/'complement-proof.json')
    pages = {p['file']:p for p in proof['pages']}
    slices = {(r['uid'],r['id']):r for r in proof['poses']}
    assert len(sources)==len(slices)==proof['count']==len(proof['poses'])
    assert proof['unique']==len({r['rgba'] for r in slices.values()})
    for file,page in pages.items():
        verify_image(file,page['sha256'])
    for r in sources:
        verify_image(r['input'],r['inputSha256'])
        assert r['art'].startswith('art/') and '..' not in Path(r['art']).parts
        assert sha256((LOT/r['art']).read_bytes()).hexdigest()==r['sha256']
        a=slices.pop((r['uid'],r['id']))
        page=pages[a['file']]
        assert a['sha256']==page['sha256']
        assert all(a[f]==r[f] for f in ('label','family','origin'))
        assert a['x']>=0 and a['y']>=0 and a['w']>0 and a['h']>0
        assert a['x']+a['w']<=page['width'] and a['y']+a['h']<=page['height']
        assert not a.get('left') and a.get('facing','right')=='right'
        yield r,a


def collect():
    # Keep the exact previous rows, mode mappings and page checks without
    # rewriting the historical report or reading transient handoff files.
    prior = runpy.run_path(str(PREVIOUS))
    archive, sheets, refs = prior['rows']()
    assert (len(archive),len(sheets),len(refs))==(2987,2039,849)
    previous = {(r[6],r[7]):r for r in archive}
    waiting = {k for k,r in previous.items() if r[0] in (prior['MISS'],prior['HELD'])}
    assert len(previous)==2987 and len(waiting)==28 and ORIGINALS.keys()<=waiting
    originals = {e['uid']:e for e in read(GAME/'data/costume-archives-p50-20261210.json')['entries']
                 if e['origin']=='original'}
    # State, origin, character, label, destination, profile, ID, earlier
    # state, earlier profile, earlier ID, family, notes.
    current = {k:[MISSING if k in waiting else BEFORE,r[1],r[2],r[3],r[4],r[6],
                  r[8],r[0],r[6],r[7],r[12],r[11]] for k,r in previous.items()}
    changes=[]
    for k,uid in ORIGINALS.items():
        source=originals[uid]
        meta,rect=source['source'],source['frame']['rect']
        if uid==XOF:
            assert rect==[268,43,567,1459]
            assert meta['sha256']=='325d1f22246b7ca211762b413fac0196bf40be9bd463de523e2238eba4f56e8f'
            file='assets/combat-sprites-xof-1984/right.png'
            entry=(GAME/'src/cqc-xof-1984.js').read_text(encoding='utf-8')
            assert all(value in entry for value in (uid,file,meta['sha256']))
            note='Choisir le profil Hôpital 1984. Le soldat XOF de 1975 conserve ses propres tenues.'
        else:
            file=f'assets/combat-sprites-pass18/{uid}/right-v1.png'
            note='Tenue déjà portée par cette incarnation. Choisir Original.'
        verify_image(file,meta['sha256'])
        row=current[k]
        row[0]=SEPARATE if uid==XOF else BASE
        row[2]=source['character']
        row[4:7]=['Versus',uid,'original']
        row[-1]=note
        changes.append(row[:7]+[note,file,*rect,meta['sha256'],file,meta['sha256'],''])
    extras=set()
    for r,a in read_additions():
        uid,rid=r['uid'],r['id']
        if r['origin']=='invented':
            assert uid==XOF and r['family'] not in extras
            extras.add(r['family'])
            key=(uid,rid)
            assert key not in current
            row=[DESIGNED,'OC',r['name'],r['label'],'Versus',uid,rid,'Hors P50','','',
                 prior['FAMILIES'][r['family']],'Création pour le profil Hôpital 1984.']
            current[key]=row
        else:
            assert r['origin']=='official'
            key=(uid,r.get('p50Id') or r.get('costumeId') or rid)
            row=current[key]
            assert row[:2]==[MISSING,'OF'] and key in waiting,key
            row[0]=ADAPTED
            row[3:7]=[r['label'],'Versus et Core' if uid.startswith('core__') else 'Versus',uid,rid]
            row[-1]='Adaptation des dessins fournis. Fidélité au modèle officiel à vérifier.'
        sheets.append([row[1],row[2],row[3],Path(a['file']).name,a['x'],a['y'],a['w'],a['h'],
                       uid,rid,a['rgba'],a['sha256'],r.get('sha256',''),r.get('blob','')])
        changes.append(row[:7]+[row[-1],a['file'],a['x'],a['y'],a['w'],a['h'],a['sha256'],
                                r['input'],r['inputSha256'],r['art']])
    assert extras=={'cyborg','retro','survive','metalgear','tuxedo','furry','zombie'}
    records=sorted(current.values(),key=lambda r:(r[2],r[5],r[3]))
    assert len(records)==2994 and Counter(r[1] for r in records)=={'OC':2610,'OF':384}
    assert len({(r[5],r[6]) for r in records if r[6]})==sum(bool(r[6]) for r in records)
    assert len(changes)+sum(r[0]==MISSING for r in records)==35
    return records,changes,archive,sheets,refs


def render(out,records,changes,archive,sheets,refs):
    wb=xlsxwriter.Workbook(out,{'in_memory':True,'strings_to_formulas':False,'strings_to_urls':False})
    wb.set_properties({'title':'CQC • Vestiaire consolidé','author':'CQC','created':datetime(2026,12,13)})
    ink,green,rust='#122D37','#116957','#9B4417'

    def fmt(**attrs):
        return wb.add_format({'font_name':'Calibri','font_size':11,'font_color':ink,
                              'valign':'vcenter','indent':1,**attrs})

    hero=fmt(bg_color=ink,font_color='#EDFAF8',bold=True,font_size=16)
    sub=fmt(bg_color='#DEEEE9',font_color='#155444',text_wrap=True)
    header=fmt(font_color='#FFFFFF',bg_color=green,bold=True)
    nav=fmt(font_color=ink,bg_color='#DEEEE9',bold=True,underline=True,align='center',indent=0)
    stripe=['#FFFFFF','#F0F5F6']
    basic=[fmt(bg_color=bg) for bg in stripe]
    wrap=[fmt(bg_color=bg,text_wrap=True) for bg in stripe]
    links=[fmt(bg_color=bg,font_color='#005F88',underline=True) for bg in stripe]
    flag={ADAPTED:fmt(bg_color='#DFF3E9',font_color=green,bold=True),
          DESIGNED:fmt(bg_color='#E2F0FA',font_color='#2C5972',bold=True),
          BASE:fmt(bg_color='#EEEBF6',font_color='#4F436A',bold=True),
          MISSING:fmt(bg_color='#FCE9D5',font_color=rust,bold=True),
          SEPARATE:fmt(bg_color='#DFEBF7',font_color=ink,bold=True)}

    def page(name,color):
        ws=wb.add_worksheet(name)
        ws.set_tab_color(color)
        ws.set_zoom(90)
        ws.hide_gridlines(2)
        ws.set_landscape()
        ws.set_paper(9)
        ws.set_footer('&LCQC    /    '+name+'&R&P    /    &N')
        ws.fit_to_pages(1,0)
        return ws

    main=page('Bilan',ink)

    def table(name,title,description,columns,widths,rows,*,freeze=3,multiline=(),color=green):
        ws=page(name,color)
        for i,w in enumerate(widths):
            ws.set_column(i,i,w)
        ws.set_row(0,33)
        ws.merge_range(0,0,0,2,title,hero)
        ws.write_url(0,3,"internal:'Bilan'!A1",nav,'Bilan')
        ws.merge_range(1,0,1,min(5,len(columns)-1),description,sub)
        ws.set_row(1,36)
        ws.write_row(2,0,columns,header)
        ws.set_row(2,25)
        ws.freeze_panes(3,freeze)
        ws.repeat_rows(0,2)
        if rows:
            ws.autofilter(2,0,len(rows)+2,len(columns)-1)
        for i,row in enumerate(rows,3):
            assert len(row)==len(widths)==len(columns)
            lines=1
            for j,v in enumerate(row):
                if name=='Références' and j==3:
                    ws.write_url(i,j,v,links[i%2],'Ouvrir la source')
                    continue
                style=basic[i%2]
                if j in multiline:
                    style=wrap[i%2]
                    lines=max(lines,1+len(v)//max(1,int(widths[j]*.8)-2))
                ws.write(i,j,v,flag.get(v,style) if j==0 else style)
            ws.set_row(i,max(23,lines*14+6))

    cols=['État','Type','Personnage','Tenue','Mode cible','UID du jeu','ID du jeu',
          'État antérieur','UID P50','ID P50','Famille','Précision']
    widths=[20,10,37,43,21,42,45,21,41,44,27,57]
    missing=[r for r in records if r[0]==MISSING]
    table('Compléments','01    /    Compléments',
          'Original et XOF séparé désignent la tenue de base. Une adaptation OF ou une création OC utilise une pose droite avec reflet à gauche.',
          cols[:7]+['Précision','Fichier sous public/cqc','X','Y','Largeur','Hauteur','SHA-256 du fichier',
                    'Dessin fourni sous public/cqc','SHA-256 du dessin fourni','Planche source du lot'],
          widths[:7]+[60,76,11,11,13,13,79,76,79,28],changes,multiline=(2,3,7))
    table('À finir','02    /    Poses manquantes',
          'Ces lignes attendent encore une pose pour leur incarnation.' if missing else
          'Toutes les lignes suivies ont une pose ou une correspondance. Les adaptations officielles restent à comparer aux références.',
          cols,widths,missing,multiline=(2,3,11),color=rust)
    table('Catalogue','03    /    Vestiaire actuel',
          'Chaque ligne reprend une demande. Le profil du jeu peut différer du profil historique pour l’assaut XOF de 1984. Les sept créations de ce profil sont hors P50.',
          cols,widths,records,multiline=(2,3,11))
    table('Historique','04    /    Inventaire antérieur',
          'État des 2 987 dossiers avant les compléments. Les 28 lignes encore sans dessin à cette date sont reprises dans le bilan actuel.',
          ['État antérieur','Type','Personnage','Tenue','Mode cible','Périmètre','UID','ID P50',
           'ID du jeu','Incarnation','Références','Précision','Famille'],
          [20,10,37,43,21,19,41,44,44,58,16,53,28],archive,multiline=(2,3,9,11),color=ink)
    table('Équivalences','05    /    Noms différents',
          'Même incarnation et même tenue dans le vestiaire antérieur. Les deux identifiants correspondent à une seule option.',
          ['Personnage','Tenue P50','Modes','UID','ID P50','ID du jeu'],
          [35,43,22,33,47,44],[[r[i] for i in (2,3,4,6,7,8)] for r in archive if r[0]=='Autre nom'],
          freeze=1,multiline=(0,1),color=ink)
    table('Références','06    /    Sources OF',
          'Liens cités par P50, dans la langue du dossier. Leur présence ne certifie pas la fidélité des adaptations.',
          ['Personnage','Tenue P50','Site','Lien externe','UID','ID P50','Objet de la référence'],
          [34,42,34,23,40,47,76],refs,freeze=1,multiline=(0,1,6),color=ink)
    table('Planches','07    /    Poses et empreintes',
          'La première série couvre les 2 039 ajouts antérieurs. Les nouvelles poses suivent. Les coordonnées sont en pixels depuis le coin supérieur gauche.',
          ['Type','Personnage','Tenue','Planche','X','Y','Largeur','Hauteur','UID','ID du jeu',
           'Pose · SHA-256 RGBA','Planche · SHA-256','Source · SHA-256','Objet Git de la source'],
          [11,35,45,26,11,11,12,12,43,46,79,79,79,54],sheets,freeze=2,multiline=(1,2),color=ink)

    ws=main
    for i,w in enumerate([29,16,18,16,16,16,18,17]):
        ws.set_column(i,i,w)
    ws.merge_range('A1:H1','CQC    /    Vestiaire consolidé     •     13 décembre 2026',hero)
    ws.set_row(0,38)
    ws.merge_range('A2:H2','Le bilan conserve les 2 987 demandes de P50 et ajoute sept créations pour le profil XOF de 1984. Chaque tenue est comptée une fois.',sub)
    ws.set_row(1,31)
    for i,tab in enumerate(['Compléments','À finir','Catalogue','Historique','Équivalences','Références','Planches']):
        if tab=='Planches':
            ws.merge_range(3,i,3,i+1,'',nav)
        ws.write_url(3,i,f"internal:'{tab}'!A1",nav,tab)
    ws.set_row(3,27)
    labels=['Périmètre','Total',*STATUSES]
    ws.write_row(5,0,labels,header)
    ws.set_row(5,24)
    ws.merge_range('A11:H11','Créations originales par famille',header)
    ws.set_row(10,23)
    ws.write_row(11,0,labels,header)
    ws.set_row(11,24)

    def subtotal(i,label,field=None,value=None):
        group=[r for r in records if field is None or r[field]==value]
        ws.write(i,0,label,header if i==8 else basic[i%2])
        ws.set_row(i,23)
        ws.write_formula(i,1,f'=SUM(C{i+1}:H{i+1})',basic[i%2],len(group))
        end=len(records)+3
        for col,status in enumerate(STATUSES,2):
            count=sum(r[0]==status for r in group)
            criteria=f'Catalogue!$A$4:$A${end},{chr(65+col)}$6'
            if field is not None:
                letter=chr(65+field)
                criteria+=f',Catalogue!${letter}$4:${letter}${end},"{value}"'
            style=flag.get(status,basic[i%2]) if count else basic[i%2]
            ws.write_formula(i,col,f'=COUNTIFS({criteria})',style,count)

    subtotal(6,'Créations originales · OC',1,'OC')
    subtotal(7,'Tenues officielles · OF',1,'OF')
    subtotal(8,'Toutes les demandes')
    families=sorted({r[10] for r in records if r[1]=='OC'})
    assert len(families)==8
    for i,label in enumerate(families,12):
        subtotal(i,label,10,label)
    ws.merge_range('A22:H22','Repères de lecture',header)
    ws.set_row(21,24)
    added_of=sum(r[0]==ADAPTED and r[1]=='OF' for r in changes)
    remaining={0:'Toutes ont une pose ou une correspondance.', 1:'Une demande reste sans pose.'}.get(len(missing),f'{len(missing)} demandes restent sans pose.')
    checks=[
        ('Tenues officielles',f'Sur les 28 demandes en attente, {added_of} reçoivent un dessin adapté, trois utilisent la tenue Original et une relève du profil XOF de 1984. {remaining}'),
        ('Profils séparés', 'Malak, le Viscount et Mosquito conservent leur apparence de base. Pour l’assaut de l’hôpital, sélectionner XOF 1984. Les tenues de 1975 restent sur leur profil.'),
        ('Créations originales','Les sept créations XOF concernent uniquement le soldat de l’hôpital. Elles s’ajoutent aux 2 603 tenues OC de l’inventaire précédent.'),
        ('Orientation',f'Les {len(sheets)} entrées des planches correspondent à {len({p[10] for p in sheets})} dessins distincts. La pose gauche est un reflet de la pose droite. Une déclinaison animée reste un travail distinct.'),
        ('Fidélité', 'OF désigne le modèle visé. Les compléments adaptent les dessins fournis et leur fidélité exacte reste à vérifier. Les empreintes attestent uniquement l’intégrité des fichiers.'),
    ]
    for i,(label,detail) in enumerate(checks,22):
        ws.write(i,0,label,basic[i%2])
        ws.merge_range(i,1,i,7,detail,wrap[i%2])
        ws.set_row(i,39)
    ws.fit_to_pages(1,1)
    wb.close()


def main():
    data=collect()
    with NamedTemporaryFile(dir=HERE,suffix='.tmp',delete=False) as f:
        temp=Path(f.name)
    try:
        render(temp,*data)
        temp.replace(OUTPUT)
    finally:
        temp.unlink(missing_ok=True)
    print(OUTPUT.name,OUTPUT.stat().st_size,sha256(OUTPUT.read_bytes()).hexdigest())
    print(dict(Counter((r[1],r[0]) for r in data[0])))


if __name__=='__main__':
    main()
