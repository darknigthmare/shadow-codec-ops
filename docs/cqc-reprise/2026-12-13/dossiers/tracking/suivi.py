"""Extend the previous report without changing earlier workbooks. Python 3.10+, openpyxl 3.1."""
from collections import Counter
from copy import copy
from io import BytesIO
from pathlib import Path
import runpy
import tempfile
from urllib.parse import urlparse

from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

HERE = Path(__file__).resolve().parent
LOT = HERE.parent
EARLIER = LOT.parent/'restitution/tracking'
BASE = EARLIER/'CQC-Vestiaire-restauration-20261213.xlsx'
OUTPUT = HERE/'CQC-Vestiaire-dossiers-20261213.xlsx'
PORTRAITS = LOT.parent/'portraits'
VOLGIN = 'roster51__volgin_delta'
RED, BARE = 'official--red-combat-suit', 'official--shirtless-battle'
NOTES = {
    'old-snake-laughing':'Camouflage Laughing. La version adaptée reste disponible.',
    'old-snake-snake-camo':'Camouflage Snake. La version adaptée reste disponible.',
    'old-snake-digital-red':'Camouflage Digital Red. La version adaptée reste disponible.',
    'diamond-dogs-scout-tactical':'Équipement de l’éclaireur Diamond Dogs. La version adaptée reste disponible.',
    'snake-acid2-bandages':'Épilogue avec bandages. Le personnage est assis, conformément à la scène de convalescence.',
    'virgil-at9-deployed':'Configuration déployée. Le dessin présente le pod ouvert sur une pose fixe.',
    'survive-captain-tgs2017-female':'Avatar féminin présenté au TGS 2017 pour Survive.',
    'survive-captain-tgs2017-male':'Avatar masculin présenté au TGS 2017 pour Survive.',
    'mgs1-genome-light-infantry':'Vue radio du fantassin léger, d’après le manuel MGS1.',
    'mgo2-white-beret-black-uniform-preset':'Avatar MGO2 en uniforme noir avec béret blanc.',
    'mgo3-scout-patrol-cap-preset':'Éclaireur MGO3 avec casquette de patrouille.',
    'acid2-shield-guard':'Garde SaintLogic accroupi avec son bouclier. Le corps est présenté de trois quarts.',
    'volgin-delta-battle':'La combinaison rouge laisse les bras nus. Le torse reste couvert. La clé historique « torse nu » est incorrecte.',
}
# Reuse the previous report's post-processing and styles, without invoking its main().
helpers=runpy.run_path(str(EARLIER/'suivi.py'))
read,keyed,check_file=(helpers[k] for k in ('read','keyed','check_file'))
panel,table,style,go,stable_bytes=(helpers[k] for k in ('panel','table','style','go','stable_bytes'))
DARK,GREEN,AMBER=(helpers[k] for k in ('DARK','GREEN','AMBER'))


def poses(folder,proof_name):
    source=read(folder/'sources.json')
    proof=read(folder/proof_name)
    pages=keyed(proof['pages'],lambda r:r['file'])
    frames=keyed(proof['poses'],lambda r:(r['uid'],r['id']))
    assert len(source)==len(frames)==proof['count']==proof['unique']
    assert len({p['rgba'] for p in frames.values()})==len(source)
    for path,page in pages.items():
        check_file(path,page['sha256'])
    for r in source:
        a=frames.pop((r['uid'],r['id']))
        page=pages[a['file']]
        assert a['sha256']==page['sha256'] and a['label']==r['label']
        for x,w,d in [('x','w','width'),('y','h','height')]:
            assert a[x]>=0 and a[w]>0 and a[x]+a[w]<=page[d]
        yield r,a


def preserve(wb):
    # Retain the complete P52 view and all older evidence. Keep the same
    # historical keys in the updated view even if the runtime ID differs.
    wb['Bilan'].title='Bilan P52'
    wb['Bilan P52']['A1']='Archive  •  Bilan P51 et P52'
    wb['Bilan P52'].sheet_view.tabSelected=False
    wb['Catalogue'].title='Catalogue P52'
    previous=wb['Catalogue P52']
    previous['A1']='Archive  •  Catalogue P52'
    go(previous['D1'],'Bilan P52')
    go(wb['Bilan P52']['A4'],'Catalogue P52')
    current=wb.copy_worksheet(previous)
    current.title='Catalogue'
    current['A1']='CQC    /    Tenues actuelles'
    current['A2']='Chaque ligne correspond à une demande. Les variantes disponibles en plus sont détaillées dans Dossiers. Le mode cible indique le parcours prévu.'
    current['H3']='État P52'
    current.auto_filter.ref='A3:L2997'
    current.freeze_panes='D4'
    current.sheet_view.showGridLines=False
    current.sheet_view.zoomScale=85
    current.sheet_properties.tabColor=GREEN
    go(current['D1'],'Bilan')
    return current


def costumes(wb,current,inputs):
    info=read(HERE/'references-p61.json')
    assets=keyed(info['entries'],lambda r:r['sha256'])
    assert {r['id'] for r in assets.values()}==set(NOTES)
    assert Counter(r['pass'] for r in assets.values())=={60:2,61:5,64:2,67:3,69:1}
    catalogue={}
    for i,values in enumerate(current.iter_rows(min_row=4,values_only=True),4):
        k=(values[8] or values[5],values[9] or values[6])
        assert k not in catalogue
        catalogue[k]=(i,values)
        current.cell(i,8).value=values[0]
    plates=wb['Planches']
    assert len(catalogue)==2994 and plates.max_row==2078
    urls=[['Inventaire','Manifeste des sources','P'+str(m),'GitHub',
           'https://github.com/darknigthmare/shadow-codec-ops/blob/'+info['commit']+
           '/docs/cqc-reprise/pass'+str(m)+'/delivery-manifest.json']
          for m in sorted({r['manifest'] for r in assets.values()})]
    rows=[]
    for r,a in inputs:
        source=assets.pop(r['sha256'])
        uid=r['uid']
        assert source['gitBlobSha']==r['blob'] and source['workId']==r['workId']
        assert source['pass']==r['pass'] and source['path']==r['path']
        status='Archive P'+str(source['pass'])
        note=NOTES[source['id']]
        prior_id=r['p50Id']
        if prior_id is None:
            assert r['workId'].startswith('character:') and (uid,r['id']) not in catalogue
            role='Option hors P50'
            name,label,pid=r['name'],'—',r['workId']
        else:
            category,source_uid,pid=r['workId'].split(':')
            assert category=='costume' and uid==source_uid
            i,previous=catalogue[uid,prior_id]
            state,_,name,label,mode,_,rid,*_=previous
            if uid==VOLGIN:
                assert pid==BARE and state=='Déjà couvert' and prior_id==rid==RED
                assert catalogue[uid,BARE][1][0]=='Adaptation'
                role='Autre pose de la tenue rouge'
                current.cell(i,12).value='La tenue rouge a aussi une pose P61, bras nus. Voir Dossiers.'
                current.cell(catalogue[uid,BARE][0],12).value='Le torse nu reste une adaptation. La combinaison rouge P61 ne correspond pas à cette demande.'
            else:
                assert state=='Adaptation' and prior_id==rid==pid
                role='Pose documentaire'
                for j,value in [(1,status),(4,r['label']),(7,r['id']),(12,note)]:
                    current.cell(i,j).value=value
                style(current.cell(i,1),'D9EEE8',GREEN,True)
            current.row_dimensions[i].height=67
        rows.append([name,status,r['label'],role,label,note,uid,r['id'],prior_id or 'Hors P50',pid,r['sha256'],r['blob'],
                     'Droite' if r['facing']==1 else 'Gauche'])
        for link in source['referenceURLs']:
            urls.append([name,r['label'],status,urlparse(link).netloc,link])
        plates.append(['OF' if prior_id else 'Hors P50',name,r['label'],Path(a['file']).name,a['x'],a['y'],a['w'],a['h'],
                       uid,r['id'],a['rgba'],a['sha256'],r['sha256'],r['blob']])
        n=plates.max_row
        for c in range(1,15):
            plates.cell(n,c)._style=copy(plates.cell(n-2,c)._style)
        plates.row_dimensions[n].height=47
    assert not assets and len(rows)==13 and plates.max_row==2091
    plates.auto_filter.ref=f'A3:N{plates.max_row}'
    plates['A2']='Les 2 075 lignes antérieures restent visibles. Les treize poses retrouvées figurent à la suite. Les poses Original sont suivies séparément.'
    table(wb,'Dossiers',0,'Archives    /    Dossiers P60 à P69',
          'Six poses précisent des demandes existantes. La tenue rouge de Volgin reçoit une autre pose. Six options hors P50 restent séparées du décompte des demandes.',
          ['Personnage','Lot','Pose retrouvée','Rattachement','Tenue antérieure','Précision','UID','ID en jeu',
           'Dossier retenu','Clé du manifeste','SHA-256 source','Objet Git','Sens natif'],
          [33,20,46,32,45,63,43,52,46,46,81,54,18],rows)
    table(wb,'Sources P60 à P69',1,'Archives    /    Références',
          'Les liens proviennent des manifestes P61, P64, P67 et P69, y compris les deux poses P60 conservées dans P61. Ils ne prouvent pas la fidélité exacte du dessin.',
          ['Personnage','Pose','Lot','Site','Lien externe'],[35,46,21,42,24],urls,freeze='B4')


def originals(wb):
    rows=[]
    for r,a in poses(PORTRAITS,'portraits-proof.json'):
        assert r['workId']=='original' and r['id']!='original'
        source_url='https://github.com/darknigthmare/shadow-codec-ops/blob/'+r['sourceCommit']+'/'+r['path']
        rows.append([r['name'],r['label'],'Original',r['uid'],r['id'],source_url,Path(a['file']).name,
                     a['x'],a['y'],a['w'],a['h'],a['rgba'],a['sha256'],r['sha256'],r['blob']])
    assert len(rows)==len({r[3] for r in rows})==5
    table(wb,'Originaux',1,'Archives    /    Tenues de base',
          'Ces cinq poses ont leur propre option. Elles illustrent des incarnations déjà présentes et ne créent aucune demande de tenue officielle ou originale supplémentaire.',
          ['Personnage','Choix dans le jeu','Origine','UID','ID en jeu','Source','Planche','X','Y','Largeur',
           'Hauteur','SHA-256 pose RGBA','SHA-256 planche','SHA-256 source','Objet Git'],
          [36,51,19,41,40,22,27,10,10,12,12,81,81,81,54],rows,freeze='B4')


def collection(wb,current):
    # P54 includes a superseded OC-010. The P53 deck study is unrelated to OC-002.
    # Verify both the selected digest and the actor, keeping all P50 totals fixed.
    source=read(HERE/'references-collection.json')
    index=keyed(source['entries'],lambda r:r['code'])
    deck='p53-original--quart-de-pluie-passerelle'
    assert set(index)-{deck}=={f'OC-{n:03d}' for n in range(1,21) if n!=2}
    missing=source['missing']
    assert (missing['code'],missing['uid'])==('OC-002','core__raven')
    families={'survive':'Dité','cyborg':'Châssis cybernétique','metalgear':'Metal Gear',
              'retro':'Rétro','nextgen':'Next Gen','tuxedo':'Tenue de soirée'}
    choices={(r[5],r[6]) for r in current.iter_rows(min_row=4,values_only=True)}
    images={r[10] for r in wb['Planches'].iter_rows(min_row=4,values_only=True)}
    images.update(r[11] for r in wb['Originaux'].iter_rows(min_row=4,values_only=True))
    rows=[]
    root='https://github.com/darknigthmare/shadow-codec-ops/blob/'+source['commit']+'/'
    new_raven=False
    for r,a in poses(LOT.parent/'collection','collection-proof.json'):
        code=r['workId']
        assert r['origin']=='invented'
        assert (r['uid'],r['id']) not in choices and a['rgba'] not in images
        images.add(a['rgba'])
        if code=='OC-002':
            assert not new_raven and r['uid']==missing['uid'] and r['family']==missing['family']
            assert r['sha256']!=missing['sha256'] and r['id']=='oc-survive-collection'
            assert r['recreated'] and r['referenceFile'].startswith('public/cqc/assets/')
            check_file(r['referenceFile'].removeprefix('public/cqc/'),r['sourceReference']['sha256'])
            new_raven=True
            batch='Nouvelle pose'
            family=families[r['family']]
            title=missing['title']
            image=root+r['referenceFile']
            provenance=root+source['sourceCatalog']
        else:
            ref=index.pop(code)
            assert ref['uid']==r['uid'] and ref['sha256']==r['sha256']
            assert r['sourceCommit']==source['commit']
            batch='P53' if code==deck else 'P54'
            if batch=='P54':
                assert r['family']==ref['family']
            else:
                assert r['blob']=='99817ff29be38d01bc8f7b3ed879d4b40a87ce0f'
                assert r['family']=='alternate'
            provenance=root+source['source'+batch]
            family='Étude originale' if code==deck else families[r['family']]
            title,image=ref['title'],ref['url']
        rows.append(['Hors série' if code==deck else code,r['name'],r['label'],batch,family,title,
                     r['uid'],r['id'],image,provenance,Path(a['file']).name,
                     a['x'],a['y'],a['w'],a['h'],a['rgba'],a['sha256'],r['sha256'],r.get('blob','')])
    assert len(rows)==20+int(new_raven) and not index
    caption=('Les 20 codes OC sont représentés. OC-002 est une nouvelle interprétation d’Expédition polaire. L’étude Quart de pluie de P53 reste hors série.' if new_raven else
             'Les 19 costumes P54 et l’étude hors série Quart de pluie constituent 20 choix distincts. OC-002 désigne Expédition polaire de Vulcan Raven, dont le dessin P53 reste à retrouver.')
    ws=table(wb,'Collection OC',1,'Collection    /    Créations originales',
          caption,
          ['Code','Personnage','Choix dans le jeu','Lot','Famille en jeu','Titre d’origine','UID','ID du jeu',
           'Référence du dessin','Inventaire','Planche','X','Y','Largeur','Hauteur','SHA-256 pose RGBA',
           'SHA-256 planche','SHA-256 source','Objet Git'],
          [19,39,49,18,30,46,45,38,26,24,27,10,10,12,12,81,81,81,54],
          sorted(rows,key=lambda r:(r[3]=='P53',r[0])),freeze='C4')
    panel(ws,26,1,5,'Archive historique distincte du vestiaire actuel','FFFFFF',AMBER,26)
    panel(ws,27,1,5,'OC-002    /    Vulcan Raven · Expédition polaire. Le dossier P53 conserve la fiche et l’empreinte du PNG perdu. La tenue Dité de P50 et Quart de pluie restent distinctes.',DARK,h=42)
    for i,(title,path) in enumerate([('Fiche OC-002','sourceCatalog'),('Rapport de récupération','sourceLost')],1):
        c=ws.cell(28,i,title)
        c.hyperlink=root+source[path]
        style(c,'DDEFE9',GREEN,True)
    panel(ws,28,3,5,'SHA-256 recherché    '+missing['sha256'],DARK,h=32)


def overview(wb,current):
    wb.move_sheet(current,offset=-wb.index(current))
    s=wb.create_sheet('Bilan',0)
    wb.active=0
    s.sheet_view.tabSelected=True
    s.sheet_view.showGridLines=False
    s.sheet_view.zoomScale=90
    s.sheet_properties.tabColor=GREEN
    s.sheet_properties.pageSetUpPr.fitToPage=True
    s.page_setup.orientation='landscape'
    s.page_setup.fitToHeight=1
    s.page_setup.fitToWidth=1
    for j,width in enumerate([25,21,23,20,20,20,20,18],1):
        s.column_dimensions[get_column_letter(j)].width=width
    panel(s,1,1,8,'CQC     /     Vestiaire et collections P53 à P69','FFFFFF',DARK,39,17)
    panel(s,2,1,8,'13 décembre 2026    •    Six dossiers précisés par des archives. Les options supplémentaires et les tenues de base restent hors du décompte des demandes.',GREEN)
    go(s['A3'],'Collection OC')
    description=('Les 20 codes OC et l’étude hors série Quart de pluie sont disponibles. OC-002 réinterprète la tenue historique de Vulcan Raven.' if wb['Collection OC']['A24'].value else
                 'Vingt dessins hors décompte sont disponibles. Le PNG historique d’Expédition polaire de Vulcan Raven reste à retrouver.')
    panel(s,3,2,8,description,GREEN,h=29)
    for i,tab in enumerate(['Catalogue','Dossiers','Originaux','À finir','Sources P60 à P69','Planches','Bilan P52','Historique'],1):
        go(s.cell(4,i),tab)
    s.row_dimensions[4].height=28
    counts=Counter((r[1],r[0]) for r in current.iter_rows(min_row=4,values_only=True))
    assert counts=={('OC','Déjà couvert'):2603,('OC','Création'):7,('OF','Déjà couvert'):356,
                    ('OF','Original'):4,('OF','XOF séparé'):1,('OF','Adaptation'):4,
                    ('OF','Archive P51'):6,('OF','Archive P52'):4,('OF','Archive P60'):2,
                    ('OF','Archive P61'):4,('OF','Non résolu'):3}
    groups=[('Déjà couvert',),('Archive P51','Archive P52'),('Archive P60','Archive P61'),
            ('Original','XOF séparé'),('Adaptation','Création'),('Non résolu',)]
    for i,val in enumerate(['Périmètre','Déjà couvert','Archives P51 et P52','Archives P60 et P61',
                            'Original ou XOF','Adaptation ou OC','Sans pose','Total'],1):
        style(s.cell(6,i,val),GREEN,'FFFFFF',True)
    s.row_dimensions[6].height=36
    for i,(label,types) in enumerate([('Créations · OC',['OC']),('Tenues · OF',['OF']),('Ensemble',['OC','OF'])],7):
        numbers=[sum(counts[t,k] for t in types for k in g) for g in groups]
        for j,val in enumerate([label,*numbers,sum(numbers)],1):
            bg,fg=('EFF6F6',DARK) if i!=9 else (DARK,'FFFFFF')
            if j==7 and i==8:
                bg,fg='FBE8D6',AMBER
            style(s.cell(i,j,val),bg,fg,i==9 or j in (1,7,8))
        s.row_dimensions[i].height=26
    panel(s,11,1,8,'Les tenues à vérifier','FFFFFF',GREEN,25)
    pending=[r[2] for r in current.iter_rows(min_row=4,values_only=True) if r[0]=='Adaptation']
    assert Counter(pending)==Counter(['AMANDA VALENCIANO LIBRE','KAZUHIRA MILLER — MSF','MISTRAL','VOLGIN — DELTA'])
    notes=[
        ('Six dossiers','Trois OctoCamo d’Old Snake, l’éclaireur Diamond Dogs, la pose assise de Snake AC!D 2 et le pod déployé de Virgil bénéficient de sources d’archives.'),
        ('Quatre adaptations','Amanda en convalescence, Kaz en maillot, Mistral à deux bras et Volgin Delta torse nu conservent une interprétation non certifiée.'),
        ('Volgin Delta','Les bras sont découverts, mais la combinaison rouge couvre le torse. Cette pose complète la tenue rouge existante sans résoudre la demande « torse nu ».'),
        ('Trois sans pose','Les demandes de Paz en maillot et en tenue de pilote de ZEKE ainsi que de X Raiden VR restent à illustrer.'),
        ('Six options hors P50','Deux avatars Captain du TGS 2017, le soldat Genome à la radio, deux avatars MGO et le garde SaintLogic accroupi apparaissent dans Dossiers.'),
        ('Cinq originaux','Sunny MGS4, Teliko, Snake AC!D, Gekko et Seth ont chacun une vue d’archive de leur apparence de base. Ces poses ne modifient pas le nombre de demandes.'),
        ('Portée du suivi','Une archive confirme la provenance du dessin, sans garantir sa fidélité exacte. Les reflets et les versions supplémentaires ne sont jamais comptés comme de nouvelles demandes.'),
    ]
    for i,(a,b) in enumerate(notes,12):
        panel(s,i,1,1,a,GREEN,'DDEFE9',40)
        panel(s,i,2,8,b,DARK,('F0F5F6','FFFFFF')[i%2],40)
    return dict(counts)


def main():
    data=BASE.read_bytes()
    wb=load_workbook(BytesIO(data),data_only=True)
    current=preserve(wb)
    costumes(wb,current,poses(LOT,'dossiers-proof.json'))
    originals(wb)
    collection(wb,current)
    counts=overview(wb,current)
    result=stable_bytes(wb)
    assert BASE.read_bytes()==data
    with tempfile.NamedTemporaryFile(dir=HERE,suffix='.tmp',delete=False) as handle:
        temp=Path(handle.name)
    try:
        temp.write_bytes(result)
        temp.replace(OUTPUT)
    finally:
        temp.unlink(missing_ok=True)
    print(OUTPUT.name,len(result))
    print(counts)


if __name__=='__main__':
    main()
