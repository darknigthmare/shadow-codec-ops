"""Regenerate the CQC P50 workbook. Requires Python 3.10+ and XlsxWriter."""
from collections import Counter, defaultdict
import csv
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
from urllib.parse import urlparse
import xlsxwriter

HERE = Path(__file__).resolve().parent
LOT = HERE.parent
PREVIOUS = LOT.parents[1] / '2026-12-12'
GAME = LOT.parents[3] / 'public/cqc'
BOOK = HERE / 'CQC-Vestiaire-20261213.xlsx'
GALA = {('core__snake', 'tuxedo'), ('core__snake_pw', 'tuxedo')}
R00 = ('core__raiden', 'mgr_r00_standard')
FAMILIES = {
    'cyborg':'Châssis cybernétique', 'furry':'Furry', 'metalgear':'Metal Gear',
    'nextgen':'Next Gen', 'retro':'Rétro', 'survive':'Dité', 'tuxedo':'Tenue de soirée',
    'zombie':'Zombie',
}
OLD, NEW, ALIAS, SPECIAL, MISS, HELD = (
    'Déjà lié', 'Pose du lot', 'Autre nom', 'Arsenal', 'Sans dessin', 'En réserve'
)
STATUSES = [OLD, NEW, ALIAS, SPECIAL, MISS, HELD]


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def key(r):
    # P50 records one OC per family and UID. Official costumes can share a family.
    return r['uid'], (r['family'] if r['origin']=='invented' else
                      r.get('costumeId') or r.get('p50Id') or r['id'])


def load():
    entries = read(GAME / 'data/costume-archives-p50-20261210.json')['entries']
    items = [e for e in entries if e['origin'] in ('official', 'invented')]
    catalog = {key(r):r for r in items}
    assert len(items) == len(catalog) == 2987
    oc = {key(r) for r in items if r['origin']=='invented'}
    assert len(oc)==2603
    modes, families = defaultdict(set), {}
    for mode, uid, rid, family, *_ in read(PREVIOUS / 'field/archive/catalogue.json')['keys']:
        modes[uid,rid].add(mode)
        if (uid,family) in oc and mode=='versus':
            assert (uid,family) not in families
            families[uid,family] = rid
    # Two separate OC drawings were excluded from the previous queue because
    # their characters already had a canonical tuxedo.
    zombie = {(r['uid'],'zombie') for r in read(PREVIOUS/'undead/art/proof.json')['poses']}
    dite = {(uid,'survive') for uid in read(LOT.parent/'dite/sources.json')}
    with (PREVIOUS/'undead/tracking/queue.csv').open(encoding='utf-8-sig',newline='') as f:
        old_queue = list(csv.DictReader(f))
    queue = {(r['uid'],r['family']) for r in old_queue} - dite
    assert len(old_queue)==1821 and len(queue)==1789
    assert len(families)==447 and len(zombie)==333 and len(dite)==32
    assert oc == set(families) | zombie | dite | queue | GALA
    for keys, rid in [(zombie,'zombie-archive'), (dite,'dite-archive')]:
        for ident in keys:
            uid = ident[0]
            families[ident]=rid
            modes[uid,rid]={'versus','core'} if uid.startswith('core__') else {'versus'}
    aliases = {(uid,pid):rid for uid, pairs in read(HERE/'equivalences.json').items()
               for pid,rid in pairs.items()}
    assert len(aliases)==42
    for ident,rid in aliases.items():
        assert ident in catalog and ident not in modes and (ident[0],rid) in modes
    link = (GAME/'src/cqc-pass31-r00-costume-link.js').read_text()
    assert all(s in link for s in R00) and 'ray_mgR' in link

    packed = {}
    for lot in ('oc','of','gala','atelier'):
        m = LOT / (lot+'.json')
        if not m.exists() and lot in ('gala','atelier'):
            continue
        source = read(m)
        proof = read(LOT/(lot+'-proof.json'))
        pages = {p['file']:p for p in proof['pages']}
        slices = {(r['uid'],r['id']):r for r in proof['poses']}
        assert len(slices)==len(source)==proof['count']
        assert proof['unique']==len({r['rgba'] for r in slices.values()})
        for path,page in pages.items():
            assert path.startswith('assets/wardrobe-archive/') and '..' not in path
            assert sha256((GAME/path).read_bytes()).hexdigest()==page['sha256'],path
        for r in source:
            k = key(r)
            e = catalog[k]
            assert r['origin']==e['origin'] and k not in packed and k not in families
            assert k not in modes and k not in aliases and k!=R00
            if e.get('source'):
                assert r['sha256']==e['source']['sha256'],k
            a = slices[r['uid'],r['id']]
            page = pages[a['file']]
            assert a['sha256']==page['sha256'] and a['label']==r['label']
            assert a['x']>=0 and a['y']>=0 and a['w']>0 and a['h']>0
            assert a['x']+a['w']<=page['width'] and a['y']+a['h']<=page['height']
            packed[k] = (lot,r,a)
    return catalog, modes, families, aliases, queue, packed


def rows():
    catalog, modes, families, aliases, queue, packed = load()
    shared=defaultdict(list)
    for k, (_,_,a) in packed.items():
        shared[a['rgba']].append(k[0])
    ledger, proofs, refs = [], [], []
    for k,e in sorted(catalog.items(),key=lambda kv:(kv[1]['character'], kv[1]['uid'],kv[1]['costume'])):
        uid, pid = e['uid'],e['costumeId']
        oc = e['origin']=='invented'
        kind = 'OC' if oc else 'OF'
        stage = ('File initiale' if k in queue else 'Gala hors file' if k in GALA else
                 'Lot antérieur' if oc else 'Inventaire OF')
        family = FAMILIES[e['family']] if oc else 'Officielle'
        note = ''
        name, variant = e['character'], e['costume']
        rid = families.get(k) if oc else aliases.get(k,pid)
        if k in packed:
            lot,r,a=packed[k]
            state, rid, variant = NEW, r['id'], r['label']
            if len(shared[a['rgba']])>1:
                note = 'Dessin commun avec ' + ', '.join(u for u in shared[a['rgba']] if u!=uid)
            elif k in GALA:
                note = 'Dessin OC distinct du smoking officiel.'
            elif not e.get('source'):
                note = 'Création du lot. Aucune pose dans P50.'
            elif r.get('scale',1)!=1:
                note = 'Posture adaptée. Échelle ' + str(r['scale']).replace('.',',')
            if e.get('frame') and any(r.get(f)!=e['frame'].get(f) for f in ('rect','pivot','clipPolygon')):
                note = (note+' Cadrage ou appui ajusté.').strip()
            proofs.append([kind, name, variant, Path(a['file']).name,a['x'],a['y'],a['w'],a['h'],
                           uid, rid, a['rgba'], a['sha256'], r.get('sha256',''), r.get('blob','')])
        elif k==R00:
            state, note = SPECIAL, 'Corps R-00 dans le combat RAY. Entrée Versus distincte.'
        elif rid and (uid,rid) in modes:
            state = ALIAS if k in aliases else OLD
            if state==ALIAS:
                note = 'Même incarnation, autre clé dans le vestiaire.'
        else:
            state = HELD if e.get('source') else MISS
            rid = ''
            note = 'Revoir la pose existante.' if state==HELD else 'Pose à dessiner pour cette incarnation.'
            if uid=='completion44__xof_trooper_44' and pid=='official--hospital-raid':
                note='Vérifier la période. Le raid de 1984 a sa propre entrée.'
        if state==NEW:
            route = 'Versus et Core' if uid.startswith('core__') else 'Versus'
        elif state==SPECIAL:
            route = 'Arsenal'
        elif not rid:
            route = '—'
        else:
            route = 'Versus et Core' if 'core' in modes[uid,rid] else 'Versus'
            assert 'versus' in modes[uid,rid]
        for ref in e.get('references',[]):
            url = ref['url']
            assert url.startswith(('https://','http://'))
            refs.append([name,e['costume'],urlparse(url).netloc,url,uid,pid,ref.get('scope','')])
        ledger.append([state,kind,name,variant,route,stage,uid,pid,rid,e['incarnation'],
                       len(e.get('references',[])),note,family])
    assert Counter(r[1] for r in ledger)=={'OC':2603,'OF':384}
    assert sum(r[0]==OLD and r[1]=='OF' for r in ledger)==65
    assert sum(r[0]==ALIAS for r in ledger)==42
    assert len({(r[6],r[8]) for r in ledger if r[8]})==sum(bool(r[8]) for r in ledger)
    return ledger, proofs, refs


def render(ledger,proofs,refs):
    temp=BOOK.with_suffix('.tmp')
    wb=xlsxwriter.Workbook(temp, {'strings_to_urls':False,'strings_to_formulas':False})
    wb.set_properties({'title':'CQC • Contrôle du vestiaire', 'author':'CQC',
                       'created':datetime(2026,12,13)})
    ink, mint, amber = '#142F37','#116653','#954018'

    def fmt(**kw):
        return wb.add_format({'font_name':'Calibri','font_size':11,'font_color':ink,
                              'valign':'vcenter',**kw})

    hero = fmt(bg_color=ink,font_color='#EBFAF7',bold=True,font_size=16,indent=1)
    sub = fmt(bg_color='#DCEDE8',font_color='#155444',indent=1,text_wrap=True)
    heading = fmt(font_color='white',bg_color=mint,bold=True,indent=1)
    nav = fmt(font_color='#155444',bg_color='#DCEDE8',bold=True,underline=True,align='center')
    cells = [fmt(bg_color=bg,indent=1) for bg in ['#FFFFFF','#F0F5F6']]
    text=[fmt(bg_color=bg,text_wrap=True,indent=1) for bg in ['#FFFFFF','#F0F5F6']]
    links=[fmt(bg_color=bg,font_color='#005F88',underline=True,indent=1)
           for bg in ['#FFFFFF','#F0F5F6']]
    action=fmt(bg_color='#FCE9D5',font_color=amber,bold=True,indent=1)
    added=fmt(bg_color='#DDF3E8',font_color=mint,bold=True,indent=1)
    styles={NEW:added,MISS:action,HELD:action}

    def sheet(title,color):
        ws=wb.add_worksheet(title)
        ws.hide_gridlines(2)
        ws.set_zoom(90)
        ws.set_tab_color(color)
        ws.set_landscape()
        ws.set_paper(9)
        ws.fit_to_pages(1,0)
        ws.set_footer('&LCQC    /    '+title+'&R&P   /   &N')
        return ws

    overview=sheet('Bilan',ink)

    def table(title,caption,description,labels,widths,data,freeze=3,wrap=(),color=mint):
        ws=sheet(title,color)
        for i,width in enumerate(widths):
            ws.set_column(i,i,width)
        ws.merge_range(0,0,0,2,caption,hero)
        ws.set_row(0,33)
        ws.write_url(0,3,"internal:'Bilan'!A1",nav,'Bilan')
        ws.merge_range(1,0,1,min(5,len(labels)-1),description,sub)
        ws.set_row(1,36)
        ws.write_row(2,0,labels,heading)
        ws.set_row(2,25)
        ws.freeze_panes(3,freeze)
        ws.repeat_rows(0,2)
        if data:
            ws.autofilter(2,0,len(data)+2,len(labels)-1)
        for n,row in enumerate(data,3):
            assert len(row)==len(widths)==len(labels)
            stripe=n%2
            lines=1
            for i,v in enumerate(row):
                if title=='Références' and i==3:
                    ws.write_url(n,i,v,links[stripe],'Ouvrir la source')
                    continue
                style = cells[stripe]
                if i in wrap:
                    style=text[stripe]
                    lines=max(lines,1+len(v)//max(1,int(widths[i]*.8)-2))
                if i==0:
                    style=styles.get(v,style)
                ws.write(n,i,v,style)
            ws.set_row(n, max(23,lines*14+6))
        return ws

    missing=[r for r in ledger if r[0] in (MISS,HELD)]
    labels=['État','Type','Personnage','Tenue','Mode cible','Périmètre','UID','ID P50',
            'ID du jeu','Incarnation','Références','Précision','Famille']
    widths=[18,10,36,43,21,19,41,44,44,58,16,53,28]
    table('À finir','01    /    Tenues en attente',
          'Les variantes sans dessin nécessitent une pose propre à cette incarnation. Les réserves ont déjà une source à revoir.',
          labels,widths,missing,wrap=(2,3,9,11),color=amber)
    table('Catalogue','02    /    Inventaire P50',
          'OC désigne une création du projet. OF désigne une tenue recensée comme officielle. Les identifiants du jeu isolent chaque incarnation.',
          labels,widths,ledger,wrap=(2,3,9,11))
    equivalents=[[r[i] for i in (2,3,4,6,7,8)] for r in ledger if r[0]==ALIAS]
    table('Équivalences','03    /    Noms différents',
          'Une seule tenue sur le même personnage. Chaque clé P50 renvoie à une option déjà présente dans le vestiaire.',
          ['Personnage','Tenue P50','Modes','UID','ID P50','ID du jeu'],
          [35,43,22,33,47,44],equivalents,freeze=1,wrap=(0,1))
    table('Références','04    /    Sources OF',
          'Liens cités par P50. Les précisions de source sont conservées dans la langue du dossier. Ces liens ne certifient pas la fidélité du dessin.',
          ['Personnage','Tenue P50','Site','Lien externe','UID','ID P50','Objet de la référence'],
          [34,42,34,23,40,47,76],refs,freeze=1,wrap=(0,1,6))
    table('Planches','05    /    Poses du lot',
          'Dans public/cqc/assets/wardrobe-archive, les coordonnées en pixels partent du coin supérieur gauche. Chaque ligne correspond à une pose droite.',
          ['Type','Personnage','Tenue','Planche','X','Y','Largeur','Hauteur','UID','ID du jeu',
           'Pose · SHA-256 RGBA','Planche · SHA-256','Source · SHA-256','Objet Git de la source'],
          [11,35,45,24,11,11,12,12,43,46,79,79,79,54],proofs,freeze=2,wrap=(1,2))

    ws=overview
    for i,w in enumerate([30,16,16,16,16,16,16,16]):
        ws.set_column(i,i,w)
    ws.merge_range('A1:H1','CQC    /    Suivi du vestiaire     •     13 décembre 2026',hero)
    ws.set_row(0,39)
    ws.merge_range('A2:H2','P50 réunit les tenues par incarnation. Les apparences de départ et les tenues absentes de P50 restent hors du décompte.',sub)
    ws.set_row(1,31)
    for i,(tab,last) in enumerate([('À finir',0),('Catalogue',1),('Équivalences',3),('Références',5),('Planches',7)]):
        first = (0,1,2,4,6)[i]
        if last>first:
            ws.merge_range(3,first,3,last,'',nav)
        ws.write_url(3,first,f"internal:'{tab}'!A1",nav,tab)
    ws.set_row(3,27)
    cols = ['Périmètre','Total',*STATUSES]
    ws.write_row(5,0,cols,heading)
    ws.set_row(5,24)
    ws.merge_range('A11:H11','Créations originales par famille',heading)
    ws.set_row(10,23)
    ws.write_row(11,0,cols,heading)
    ws.set_row(11,24)

    def subtotal(i,label,field=None,value=None):
        group=[r for r in ledger if field is None or r[field]==value]
        ws.write(i,0,label,heading if i==8 else cells[i%2])
        ws.set_row(i,23)
        ws.write_formula(i,1,f'=SUM(C{i+1}:H{i+1})',cells[i%2],len(group))
        total=len(ledger)+3
        for c,status in enumerate(STATUSES,2):
            count=sum(r[0]==status for r in group)
            criteria=f"Catalogue!$A$4:$A${total},{chr(65+c)}$6"
            if field is not None:
                letter=chr(65+field)
                criteria+=f',Catalogue!${letter}$4:${letter}${total},"{value}"'
            ws.write_formula(i,c,f'=COUNTIFS({criteria})',
                             styles.get(status,cells[i%2]) if count else cells[i%2],count)

    subtotal(6,'Créations originales · OC',1,'OC')
    subtotal(7,'Tenues officielles · OF',1,'OF')
    subtotal(8,'Toutes les tenues')
    for i,label in enumerate(FAMILIES.values(),12):
        subtotal(i,label,12,label)
    ws.merge_range('A22:H22','Comment lire le suivi',heading)
    ws.set_row(21,24)
    notes=[
        ('File OC', 'Les 1 789 dossiers restants excluent les 32 Dité du lot précédent. Deux tenues Gala distinctes des smokings officiels ont été retrouvées hors de la file.'),
        ('Dessin et orientation', f'{len(proofs):,} entrées du lot correspondent à {len({p[10] for p in proofs}):,} dessins distincts. Une pose droite fournit la vue gauche par reflet. Aucun reflet ne compte pour un second dessin.'.replace(',',' ')),
        ('Équivalences', 'Les clés différentes sont rapprochées uniquement à incarnation identique. Le R-00 conserve son entrée dédiée dans le combat RAY de l’Arsenal.'),
        ('Fidélité', f'{sum(r[1]=="OF" and not r[10] for r in ledger)} tenues OF n’ont pas de référence liée dans P50. Une pose disponible ne garantit ni la fidélité exacte au modèle ni des animations propres.'),
        ('Contrôle', 'Les empreintes des planches sont vérifiées à la création du classeur. Les modes cibles indiquent le routage prévu. Les tests en jeu sont consignés séparément.'),
    ]
    for i,(label,body) in enumerate(notes,22):
        ws.write(i,0,label,cells[i%2])
        ws.merge_range(i,1,i,7,body,text[i%2])
        ws.set_row(i,36)
    ws.fit_to_pages(1,1)
    wb.close()
    temp.replace(BOOK)
    print(BOOK.name,BOOK.stat().st_size,'bytes',len(proofs),'entries',len(refs),'references')
    print(dict(Counter((r[1],r[0]) for r in ledger)))


if __name__=='__main__':
    render(*rows())
