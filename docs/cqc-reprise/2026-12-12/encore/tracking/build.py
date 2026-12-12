"""Ajouter les victoires VEILBREAK et les contrôles du vestiaire aux 55 feuilles de terrain."""
import argparse
import csv
from collections import Counter, defaultdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import runpy
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import openpyxl
from PIL import Image

OUT = Path(__file__).resolve().parent
PASS = OUT.parent
FIELD = PASS.parent / 'field/tracking'
ROOT = PASS.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
PREVIOUS = FIELD / 'CQC-Veilbreak-terrain-20261212.xlsx'
BASE_SHA = 'bc23daef374d569c148b413d52e2dbf18937533b80c6d86e3632962cf839d51d'
OUTPUT = OUT / 'CQC-Veilbreak-victoires-20261212.xlsx'
TABS = ['Bilan des victoires', 'Tableaux de victoire', 'Mesures sonores', 'Poses du geste léger', 'Suivi des mécanismes',
        'Historique du dojo', 'Vestiaire CQC', 'Références des archives', 'PNG des archives']
MAIN, FINALE, SOUND, POSES, MACHINES, DOJO, MENU, ARCHIVE, PNG = TABS
PRIOR = 55
# Reprise de la charte du classeur, sans lancer les constructions antérieures.
field = runpy.run_path(str(FIELD/'build.py'))
sheet, strip, link, table, data, digest, cell = (
    field[k] for k in ('sheet', 'strip', 'link', 'table', 'data', 'digest', 'cell'))
GOLD, PAPER, INK, WHITE, TEAL, WARN = (field[k] for k in ('GOLD', 'PAPER', 'INK', 'WHITE', 'TEAL', 'WARN'))
DETAILS = field['style']['DETAILS']
TRANSIT = {
    'vb_boss_aerie_09':'Deux carénages orientables et trois anneaux mobiles. Le quatrième reste fixe.',
    'vb_boss_bellwether_vt6':'Deux rotors, jambes repliables et patins compensés à la cheville.',
    'vb_boss_rail_warden':'Quatre roues derrière les boîtes d’essieu et caisse suspendue sur bogies.',
    'vb_boss_rime_cask':'Deux brins de chenilles, sept galets, deux volants et citerne suspendue.',
}
SOURCES = ['audio/audit.json','finale/admission.json','dojo/report.json','small/contact.json',
           'industrial/probe.json','transit/probe.json','archive/wardrobe.json','archive/paths.json',
           'archive/headers.json','archive/campbell.json','archive/metadata.json',
           'archive/next.csv','archive/previews.json','finale/browser.json','poses/report.json',
           'archive/png/checks.json','archive/png/fight.json']


def fingerprints():
    paths = [PASS / p for p in SOURCES] + [INPUT, GAME/'battle-audio.js', GAME/'battle-finale.js',
             GAME/'battle-dojo.js', GAME/'battle-poses.js', CQC/'src/cqc-pass17-costumes.css', CQC/'src/cqc-wardrobe-focus-20261212.js']
    paths.extend(FIELD.parent/'archive'/p for p in ('matches.csv','sources.json'))
    paths.extend(GAME/(k+'-machines.js') for k in ('small','industrial','transit'))
    return {p.relative_to(ROOT).as_posix():digest(p) for p in paths if p.is_file()}


def victories(catalog, draft):
    agents = catalog['fighters']
    assert len(agents)==10 and all(len(f['neutralisations'])==3 for f in agents)
    receipt = PASS / 'finale/admission.json'
    assets = [] if draft and not receipt.exists() else data(receipt)['assets']
    browser=PASS/'finale/browser.json'
    proof=data(browser) if browser.is_file() else {}
    scenes={r['id']:r for r in proof.get('scenes',[])}
    if not draft and scenes:
        assert len(scenes)==30 and not proof['errors']
    by_id = {r['id']:r for r in assets}
    assert len(assets)==len(by_id)
    audio = data(PASS/'audio/audit.json')
    assert audio['sourceSHA256']==digest(GAME/'battle-audio.js'), 'Relancer encore/audio/test.mjs'
    assert audio['distinctBuffers']==180 and audio['live']['ending']['active']==0
    sounds = {(r['id'],r['index'],r['machine']):r for r in audio['rows']}
    assert len(sounds)==len({r['sha256Left'] for r in sounds.values()})==audio['uniqueSequences']==60
    images, measures, seen = [], [], set()
    for agent in agents:
        for i,action in enumerate(agent['neutralisations']):
            uid,aid = action['id'], agent['id']
            name=action['name']
            rel=action.get('imageAsset')
            if draft and (not rel or uid not in by_id):
                images.append([agent['name'],i+1,name,'En attente','','',2,uid,aid,'',''])
            else:
                r=by_id[uid]
                assert action['status']=='illustrated_victory_sequence' and rel==r['path'],uid
                assert (aid,i)==(r['actorId'],r['index']),uid
                path=CQC/rel
                assert path.resolve().is_relative_to((GAME/'assets').resolve()),rel
                sha=digest(path)
                assert sha==r['sha256'] and sha not in seen,uid
                seen.add(sha)
                with Image.open(path) as im:
                    im.load()
                    size=r.get('dimensions',r.get('dims',[r.get('width',r.get('w')),r.get('height',r.get('h'))]))
                    if isinstance(size,dict):
                        size=[size.get('width',size.get('w')),size.get('height',size.get('h'))]
                    if isinstance(size,str):
                        size=list(map(int,re.findall(r'\d+',size)))
                    assert tuple(size)==im.size,(uid,size,im.size)
                    dims=f'{im.width} × {im.height}'
                preview=scenes.get(uid)
                if preview:
                    assert preview['path']=='/cqc/'+rel and [preview['width'],preview['height']]==list(size),uid
                images.append([agent['name'],i+1,name,'Fichier et aperçu' if preview else 'Fichier vérifié',
                               dims,path.stat().st_size,2,uid,aid,rel,sha])
            for machine in (False,True):
                row=sounds[aid,i,machine]
                levels=row['beatRmsDBFS']
                assert row['name']==name and len(levels)==3
                assert -90 < row['rmsDBFS'] < row['peakDBFS'] < 0 and all(-90 < x < 0 for x in levels)
                measures.append([agent['name'],name,'Machine' if machine else 'Humain',*levels,
                                 row['rmsDBFS'],row['peakDBFS'],row['excerptAt']/1000 if row['excerptAt'] is not None else '',
                                 uid,row['sha256Left']])
    if not draft:
        assert len(seen)==len(assets)==30 and set(by_id)=={r[7] for r in images}
    assert len(images)==30 and len(measures)==60
    return images,measures


def poses(catalog,draft):
    receipt=PASS/'poses/report.json'
    report=data(receipt) if receipt.is_file() else {}
    records={r['id']:r for r in report.get('data',[])}
    checked={r['id']:r for r in report.get('checks',[])}
    arena=set(report.get('arena',[]))
    if not draft:
        assert report and not report['errors'] and report['outfits']==80,receipt
        assert report['admitted']==len(records) and report['poses']==3*len(records)
        assert set(checked)==set(records) and arena<=set(records)
    assert set(records)<={agent['id'] for agent in catalog['fighters']}
    phases=['Préparation','Action','Reprise']
    rows=[]
    for f in catalog['fighters']:
        uid=f['id']
        service=next(c for c in f['costumes'] if c['id']==uid+'_service')
        move=f['combat']['moves']['light']
        entry=records.get(uid)
        if entry:
            path=entry['path']
            assert path=='originals/veilbreak/assets/poses/'+uid+'.png'
            assert digest(CQC/path)==entry['sha256'] and (CQC/path).stat().st_size==entry['bytes']
            sheet_info=entry['sheet']
            with Image.open(CQC/path) as image:
                assert image.size==(sheet_info['W'],sheet_info['H']) and 'A' in image.getbands()
                image.verify()
            parts=sheet_info['parts']
            assert len(parts)==3
            if uid in checked:
                spans=checked[uid]['spans']
                assert len(spans)==3 and max(spans)-min(spans)<2
                assert checked[uid]['frames']==sum(move[key] for key in ('startup','active','recovery'))
        else:
            parts=[None]*3
        for label,part in zip(phases,parts):
            first=[f['name'],service['name'],move['name'],label]
            if not part:
                rows.append([*first,'À produire','','','','',uid,service['id'],'','',''])
                continue
            x,y,w,h=part['bounds']
            assert 0<=x<x+w<=sheet_info['W'] and 0<=y<y+h<=sheet_info['H']
            assert x<=part['center']<=x+w and part['spacing']>0
            rows.append([*first,'Contrôlée' if uid in checked else 'Mesurée',f'{w} × {h}',
                         part['center']-x,part['spacing'],'Oui' if uid in arena else 'Non relevé',
                         uid,service['id'],path,entry['sha256'],', '.join(map(str,part['bounds']))])
    assert len(rows)==30
    return rows


def machines(catalog,draft):
    actors = {f['id']:f for k in ('bosses','enemies') for f in catalog[k] if f['visual']['kind']=='machine'}
    sector = {s['id']:s['name'] for s in catalog['stages']}
    assert set(actors)==set(DETAILS)|set(field['style']['RIGS'])
    groups={'small':'Adversaire','industrial':'Industrie','transit':'Transport'}
    results=[]
    for group,domain in groups.items():
        path=PASS/group/('contact.json' if group=='small' else 'probe.json')
        proof=data(path) if path.is_file() or not draft else {}
        expected={k for k,(g,_) in DETAILS.items() if g==group}
        records=proof if group=='small' else {r['id']:r for r in proof.get('images',[])}
        if not draft:
            assert set(records)==expected and not proof.get('errors'),path
            if group=='transit':
                assert {(b['id'],b['side']) for b in proof['battle'] if b['rig'] and not b['errors']}=={
                    (actor,side) for actor in expected for side in (0,1)}
            if 'moduleSHA256' in proof:
                assert proof['moduleSHA256']==digest(GAME/(group+'-machines.js')),path
        for key in sorted(expected):
            f=actors[key]
            record=records.get(key,{})
            sha=digest(CQC/f['sprite'])
            if record.get('spriteSHA256'):
                assert sha==record['spriteSHA256'],key
            units,details,status='','','En attente'
            if record and group=='small':
                if not draft:
                    assert record['source']==sha and record['renderer']==digest(GAME/'small-machines.js'),key
                layers=record.get('rigidLayers')
                if layers is not None:
                    assert isinstance(layers,int) and layers>0
                    units=f'{layers} pièces'
                stable=all(record[k]==0 for k in ('reducedMotionDrift','defeatedDrift','outsideCanvasOrBelowFloor'))
                assert max(record['changedPixels'])>0
                detached=record.get('detached',0)
                detail='Aucun pixel isolé' if not detached else 'Un pixel isolé au maximum'
                details=f"{record.get('samples',0)} poses examinées. {detail} à échelle double."
                if 'broken' in record and record['broken']:
                    details+=' Vérifier les contours.'
                status='Mouvement réduit stable' if stable else 'Écart à examiner'
            elif record:
                checks=record['checks']
                if group=='industrial':
                    supports=record.get('legs')
                    if isinstance(supports,list):
                        supports=len(supports)
                    if isinstance(supports,int):
                        units=f'{supports} appuis'
                elif record.get('gamePixels'):
                    units=' × '.join(map(str,record['gamePixels']))+' px'
                status='Mesures disponibles'
                if 'reducedMotion' in checks and 'untouchedOnDefeat' in checks:
                    status='Mouvement réduit stable' if checks['reducedMotion']==checks['untouchedOnDefeat']==0 else 'Écart à examiner'
                details=TRANSIT.get(key,DETAILS[key][1])
                if group=='industrial':
                    if 'shapes' in record and 'frames' in checks:
                        details=f"{record['shapes']} masques sur {checks['frames']} rendus. "+details
                    if 'maxPinError' in checks and 'largestDetached' in checks:
                        status='Pivots contrôlés' if checks['maxPinError']<1e-4 and checks['largestDetached']<16 else 'Écart à examiner'
                if group=='transit':
                    geometry=record['geometry']
                    if geometry['maxDetachedPixels']==0:
                        details+=f" {geometry['sampled']} poses sans îlot."
            results.append([f['name'],domain,sector[f['stage_id']],f['loreHeightMeters'],units,status,details,key,
                            path.relative_to(PASS).as_posix(),sha,json.dumps(record.get('checks',record),ensure_ascii=False)[:2000]])
    assert len(results)==16
    return results


def dojo():
    doc=data(PASS/'dojo/report.json')
    assert not doc['errors'] and doc['outfits']==80 and len(doc['checks'])>=6
    rows=[['Historique','H ou Séquence','Les deux camps disposent d’un historique à 60 images par seconde.',
           '32 lignes et huit derniers gestes par camp.']]
    rows.extend(['Mesure',str(i),check,'Contrôle du dojo'] for i,check in enumerate(doc['checks'],1))
    for v in doc['views']:
        assert v['unobscured'] and v['fits']
        rows.append(['Affichage',f"{v['width']} × {v['height']}",'Contrôles visibles et fenêtre adaptée.','Chromium'])
    return rows


def menu():
    doc=data(PASS/'archive/wardrobe.json')
    assert doc['focus']==digest(CQC/'src/cqc-wardrobe-focus-20261212.js')
    assert doc['css']==digest(CQC/'src/cqc-pass17-costumes.css')
    prev={(r['path'],v['width'],v['height']):v for r in doc['before'] for v in r['runs']}
    rows=[]
    def visible(v):
        return 'Visible' if v else 'Masqué'
    for route in doc['after']:
        assert not route['errors'] and route['next']==route['start']['next']
        assert route['equipped'][0]==route['start']['id']
        for view in route['runs']:
            path,w,h=route['path'],view['width'],view['height']
            original=prev[path,w,h]
            assert view['selectedVisible'] and view['actionsVisible'] and view['previewVisible']
            assert view['selected']==view['focused'] and view['extraHeight']==view['extraWidth']==0
            rows.append(['Versus' if path.startswith('unified') else 'Classique',f'{w} × {h}',
                         visible(original['selectedVisible']),visible(view['selectedVisible']),
                         visible(original['actionsVisible']),visible(view['actionsVisible']),
                         view['minActionHeight'],visible(view['previewVisible']),path,view['selected'],view['focused']])
    assert len(rows)==len(prev)==12
    return rows


def archives(draft):
    sources=data(PASS/'archive/paths.json')
    headers={r['path']:r for r in data(PASS/'archive/headers.json')}
    loaded=data(PASS/'archive/campbell.json')
    assert not loaded['errors'] and loaded['state']['ready'] and len(loaded['assets'])==5
    assert {v['face'] for v in loaded['views'] if v['drawn'] and v['pixels']>0}=={-1,1}
    hashes={r['sha256'] for r in loaded['assets']}
    file=PASS/'archive/metadata.json'
    audit=data(file) if file.is_file() else {'results':[],'verified':0}
    metadata={r['pin']:r for r in audit['results']}
    assert set(metadata)<={r['sha256'] for r in sources['pinTable']}
    with (PASS/'archive/next.csv').open(encoding='utf-8-sig',newline='') as f:
        inventory={r['sha256']:r for r in csv.DictReader(f)}
    assert set(inventory)=={r['sha256'] for r in sources['pinTable']}
    previews=data(PASS/'archive/previews.json')
    verified={}
    assert not previews['errors']
    for test in previews['results']:
        if test['ok']:
            assert test['state']['ready'] and test['state']['published']
            assert {v['face'] for v in test['views'] if v['drawn'] and v['pixels']>0 and v['chosen']==test['id']}=={-1,1}
            verified.setdefault(test['pin'],set()).add((test['mode'],test['uid'],test['id']))
    assert sum(map(len,verified.values()))==previews['passed']
    rows=[]
    for r in sources['pinTable']:
        path=r['path']
        version=int(re.search(r'combat-costumes-pass(\d+)',path).group(1))
        actor,costume=r['modes'][0][1:]
        assert all(m[1:]==[actor,costume] for m in r['modes'])
        mode=' et '.join(m[0].capitalize() for m in r['modes'])
        sampled=path in headers
        if sampled:
            h=headers[path]
            assert h['status']==200 and h['sameLength'] and h['cors'] and h['bytes']==r['size']
        if r['sha256'] in hashes:
            assert [actor,costume]==[loaded['actor'],loaded['costume']]
        item=inventory[r['sha256']]
        assert (actor,costume)==(item['uid'],item['costume'])
        missing=int(item['missingFromGit'])
        assert missing+int(item['pngInGit'])==int(item['png'])
        rendered=verified.get(r['sha256'],set())
        target=set(map(tuple,r['modes']))
        assert rendered<=target
        if not draft and item['status'].startswith('PREVIEW_CONFIRMED'):
            assert rendered==target
        checked=metadata.get(r['sha256'])
        if checked and checked['ok']:
            assert checked['integrity'] and checked['sha256']==r['sha256'] and checked['bytes']==r['size']
            label='Vérifié'
        else:
            label='À revoir' if checked else 'Non mesuré'
        rows.append([actor,costume,version,mode,'Oui' if sampled else 'Non',
                     'Deux vues' if rendered==target else 'Partiel' if rendered else 'Non mesuré',label,
                     missing,r['size'],path,r['sha256'],r['gitBlob'],len(rendered),int(item['png'])])
    assert sum(r[6]=='Vérifié' for r in rows)==audit['verified']
    assert len(rows)==sources['metadata']==166 and len(headers)==sources['commits']==26
    assert sum(r[4]=='Oui' for r in rows)==len(headers)
    if not draft:
        assert sum(r[12] for r in rows)==previews['passed']
    return sorted(rows,key=lambda r:(r[2],r[0],r[1]))


def pngs():
    # The old Git inventory is a historical observation. Validate it against
    # the distinct remote receipts without adding URLs to the local count.
    with (FIELD.parent/'archive/matches.csv').open(encoding='utf-8-sig',newline='') as f:
        local={r['sha256']:r for r in csv.DictReader(f)}
    report=data(PASS/'archive/png/checks.json')
    remote={r['pin']:r for r in report['results']}
    assert report['passed']==report['expected']==len(remote)==len(report['results'])==274
    assert len(local)==280 and not set(local).intersection(remote) and not report['providerStop']
    assert sum(r['bytes'] for r in remote.values())==report['verifiedBytes']==509508687
    assert sum(r['first'] for r in remote.values())==report['first']==51
    files,by_owner={},defaultdict(set)
    for mode,uid,option,path,sha,size in data(FIELD.parent/'archive/sources.json'):
        if not path.endswith('.png'):
            continue
        assert re.fullmatch(r'[0-9a-f]{40}/raw/'+sha+r'\.png',path)
        owners,source,length=files.setdefault(sha,(set(),path,size))
        assert source==path and length==size
        owners.add((mode,uid,option))
        by_owner[mode,uid,option].add(sha)
    assert set(files)==set(local)|set(remote)
    with (PASS/'archive/next.csv').open(encoding='utf-8-sig',newline='') as f:
        references={r['sha256']:r for r in csv.DictReader(f)}
    outside_meta,priority=set(),set()
    for item in data(PASS/'archive/paths.json')['pinTable']:
        pages=set().union(*(by_owner[tuple(owner)] for owner in item['modes']))
        ref=references[item['sha256']]
        assert len(pages)==int(ref['png']) and len(pages-set(local))==int(ref['missingFromGit'])
        outside_meta.update(pages)
        if int(ref['missingFromGit'])==1:
            priority.update(pages-set(local))
    assert len(outside_meta)==512 and len(outside_meta.intersection(remote))==232
    assert priority=={sha for sha,r in remote.items() if r['first']}
    fight=data(PASS/'archive/png/fight.json')
    assert fight['dimensionsChecked']==len(remote) and set(fight['sessions'])=={'core','versus'}
    played=defaultdict(set)
    for mode,session in fight['sessions'].items():
        match=session['match']
        assert not session['errors'] and match['phase']=='fight' and match['published']==[True,True]
        assert len(session['chosen'])==len(match['players'])==2
        for slot,chosen in enumerate(session['chosen']):
            uid,option=chosen['uid'],chosen['id']
            assert chosen['slot']==slot and chosen['committed']
            assert match['players'][slot]==[uid,option,-1 if slot else 1]
            assert by_owner[mode,uid,option]
            for sha in by_owner[mode,uid,option]:
                assert files[sha][1] in session['requests']
                played[sha].add(mode)
    rows=[]
    def names(group):
        return ' et '.join(sorted(m.capitalize() for m in group))
    for sha,(owners,path,size) in files.items():
        client=names({t[0] for t in owners})
        actor=' / '.join(sorted({t[1] for t in owners}))
        option=' / '.join(sorted({t[2] for t in owners}))
        metadata='Distant' if sha in outside_meta else 'Local'
        if sha in local:
            r=local[sha]
            assert int(r['bytes'])==size and re.fullmatch(r'[0-9a-f]{40}',r['gitBlob'])
            obj,web,dims,blob='Présent','Non testée','',r['gitBlob']
        else:
            r=remote[sha]
            assert r['ok'] and r['status']==200 and r['cors'] and r['decoded']
            assert r['path']==path and r['pin']==r['sha256']==sha and r['bytes']==r['expected']==size
            assert set(map(tuple,r['owners']))==owners
            assert r['mime'].split(';')[0]=='image/png' and min(r['width'],r['height'])>0
            obj,web,dims,blob='Hors copie','Vérifiée',f"{r['width']} × {r['height']}",''
        url='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+path
        rows.append([actor,option,client,obj,web,dims,size,metadata,names(played[sha]),
                     sha,url,blob,'Oui' if sha in priority else 'Non',json.dumps(sorted(owners),ensure_ascii=False)])
    return sorted(rows,key=lambda r:(r[4]!='Vérifiée',r[12]!='Oui',r[0],r[1],r[9]))


def overview(sh,rows,catalog):
    count=sum(bool(r[10]) for r in rows[FINALE])
    audio=rows[SOUND]
    metadata=sum(r[6]=='Vérifié' for r in rows[ARCHIVE])
    previews=sum(r[5]=='Deux vues' for r in rows[ARCHIVE])
    routes=sum(r[12] for r in rows[ARCHIVE])
    actions=sum(bool(r[12]) for r in rows[POSES])
    lines=[
        ('Victoires illustrées',count,'Trois choix par agent. Un tableau par geste, commun aux variantes humaine et mécanique.'),
        ('Variantes sonores',len(audio),'Dix signatures de trois notes. Chaque séquence dure 3,2 secondes en trois temps, soit 180 rendus sonores distincts.'),
        ('Crête maximale',f"{max(r[7] for r in audio):.2f}".replace('.',',')+' dBFS','Mesures stéréo dans Chromium au volume maximal. Les dix extraits sont regroupés dans audio/signatures.mp3.'),
        ('Poses d’action',actions,f'Trois phases du geste léger sur la tenue de service de {actions//3} agents. Les autres tenues gardent leur apparence habituelle.'),
        ('Machines suivies',len(rows[MACHINES]),'Huit adversaires et huit boss. Les masques de rendu sont distingués des pièces déjà exportées pour trois autres boss.'),
        ('Dojo',80,'Tenues couvertes par le contrôle de l’historique à 60 images par seconde. La touche H ouvre le panneau.'),
        ('Vestiaire CQC',len(rows[MENU]),'Deux interfaces dans six formats. Le choix actif est visible et retrouve le focus à l’ouverture.'),
        ('Archives CQC',metadata,f'Fichiers de métadonnées vérifiés sur 166 références. Deux vues contrôlées pour {previews} références et {routes} associations avec les clients.'),
        ('PNG distincts',len(rows[PNG]),'280 objets Git locaux et 274 URL GitHub vérifiées à distance. Deux tenues ont été chargées au début du combat dans Core et Versus.'),
        ('Demandes ouvertes',2154,'Aucune clôture de la liste historique. L’examen d’options déjà déclarées ne crée aucun nouveau choix de tenue.'),
    ]
    for row,(label,value,note) in enumerate(lines,4):
        bg=PAPER if row%2==0 else WHITE
        strip(sh,row,1,2,label,bg,INK)
        cell(sh,row,3,value,bg,TEAL,bold=True,center=True,size=12)
        strip(sh,row,4,10,note,bg,INK,bold=False)
        sh.row_dimensions[row].height=37
    strip(sh,14,1,10,'Accès direct aux feuilles',fg=GOLD)
    for i,tab in enumerate(TABS[1:]+['Bilan de terrain','Techniques de base','Bilan des tenues','Tenues à examiner']):
        row,col=15+i//2,1+5*(i%2)
        link(sh,row,col,col+4,tab)
        sh.row_dimensions[row].height=29
    strip(sh,21,1,10,'Périmètre et travaux ouverts',fg=GOLD)
    notes=['Les 55 feuilles antérieures conservent les états des passes précédentes. Les dimensions sont celles des fichiers du jeu.',
           'Les mesures de pixels et de son ne certifient ni la fidélité visuelle ni la qualité du mouvement sur tous les appareils.']
    notes.extend(catalog['production'].get('openWork',[]))
    for row,text in enumerate(notes,22):
        strip(sh,row,1,10,text,WARN if row==22 else PAPER if row%2==0 else WHITE,INK,bold=False)
        sh.row_dimensions[row].height=35


def append(book,catalog,draft):
    images,audio=victories(catalog,draft)
    rows={FINALE:images,SOUND:audio,POSES:poses(catalog,draft),MACHINES:machines(catalog,draft),DOJO:dojo(),MENU:menu(),ARCHIVE:archives(draft),PNG:pngs()}
    main=sheet(book,MAIN,'VEILBREAK · Séquences de fin de combat, mécanismes et contrôles du dojo. Le vestiaire CQC conserve son propre suivi.',
               [17,17,18,15,15,15,15,15,15,15],color=GOLD)
    overview(main,rows,catalog)
    table(book,FINALE,'Une ligne par geste. Le fichier du catalogue a été comparé au reçu de production de chaque illustration. Déplier H à K pour les identifiants, les chemins et les empreintes.',
          [26,12,35,20,20,20,16,53,34,65,68],
          ['Agent','Choix','Neutralisation','Illustration','Pixels','Octets','Variantes de son','Identifiant du geste','Identifiant agent','Fichier dans public/cqc','SHA-256'],
          images,7,37)
    sh=table(book,SOUND,'Niveaux efficaces en dBFS par temps et sur 3,2 s. Les crêtes sont mesurées avant encodage. La position dans le MP3 est indiquée pour les dix extraits. Déplier J et K pour les références.',
             [23,32,17,15,15,15,15,15,15,55,68],
             ['Agent','Geste','Adversaire','Départ','Contact','Sortie','Ensemble','Crête','Extrait (s)','Identifiant du geste','SHA-256 du canal gauche'],
             audio,9,38)
    for col in 'DEFGHI':
        for c in sh[col][3:]:
            c.number_format='0.0' if col=='I' else '0.00'
    sh=table(book,POSES,'Le centre des appuis est mesuré depuis le bord gauche du cadre. L’écart entre les appuis est exprimé en pourcentage de la hauteur. La colonne Arène distingue les essais dans le jeu. Déplier J à N pour les sources.',
             [22,24,28,17,17,17,14,13,16,30,38,53,68,24],
             ['Agent','Tenue','Geste léger','Phase','Pose','Pixels','Centre X','Écart','Arène','Identifiant','Tenue du catalogue','Fichier dans public/cqc','SHA-256','Cadre x, y, l, h'],
             rows[POSES],9,49)
    for c in sh['H'][3:]:
        c.number_format='0.0%'
    sh=table(book,MACHINES,'Les unités concernent les pièces logiques, les appuis ou les dimensions à l’écran, selon le groupe. Déplier H à K pour les relevés. Un contrôle de stabilité porte sur les états mesurés.',
             [28,17,30,12,19,24,46,38,38,68,70],
             ['Machine','Groupe','Secteur','Taille (m)','Relevé','État du contrôle','Observation','Identifiant','Preuve dans encore','SHA-256 du sprite','Mesures techniques'],
             rows[MACHINES],7,60)
    for c in sh['D'][3:]:
        c.number_format='0.00'
    table(book,DOJO,'Chronologie des gestes dans le mode entraînement. Les contrôles de taille reproduisent des fenêtres Chromium en pixels CSS.',
          [23,21,80,40],['Volet','Repère','Mesure ou comportement','Périmètre'],rows[DOJO],4,56)
    table(book,MENU,'Comparaison du vestiaire ouvert sur la même tenue dans les deux clients CQC. La hauteur minimale des boutons est mesurée en pixels CSS. Déplier I à K pour les routes et les choix contrôlés.',
          [20,19,18,18,18,18,17,16,46,27,27],
          ['Client','Fenêtre','Choix avant','Choix après','Actions avant','Actions après','Hauteur min.','Aperçu','Module','Sélection','Focus'],
          rows[MENU],8,39)
    table(book,ARCHIVE,'Une ligne par JSON. Le rendu désigne les aperçus sur les images Git locales. Les PNG hors de la copie Git ont été vérifiés à distance. La feuille suivante détaille les URL et les essais de combat.',
          [37,29,10,22,14,18,17,15,16,80,69,55,16,17],
          ['Identifiant CQC','Tenue existante','Passe','Client','En-tête testé','Rendu','JSON','PNG hors Git','Octets','Chemin épinglé','SHA-256','Objet Git','Clients vérifiés','PNG attendus'],
          rows[ARCHIVE],8,38)
    table(book,PNG,'Une ligne par SHA-256. Les dimensions viennent du décodage distant. Combat signale les fichiers demandés pour les deux tenues contrôlées dans le jeu. Déplier J à N pour les sources.',
          [35,24,19,15,16,16,15,13,19,69,85,47,19,65],
          ['Identifiant CQC','Tenue','Client','Objet Git','URL','Pixels','Octets','JSON','Combat','SHA-256','Adresse du PNG','Empreinte Git','Prioritaire','Associations du catalogue'],
          rows[PNG],9,41)
    return rows


def pack(book):
    assert len(book.sheetnames)==PRIOR+len(TABS)
    book.active=PRIOR
    book.views[0].firstSheet=PRIOR
    raw,output=BytesIO(),BytesIO()
    book.save(raw)
    with ZipFile(PREVIOUS) as old, ZipFile(raw) as new, ZipFile(output,'w') as destination:
        preserve={p for p in old.namelist() if p.startswith('xl/worksheets/')}|{'docProps/core.xml'}
        assert sum(bool(re.fullmatch(r'xl/worksheets/sheet[0-9]+\.xml',p)) for p in preserve)==PRIOR
        assert preserve.issubset(new.namelist())
        for path in new.namelist():
            entry=ZipInfo(path,date_time=(2026,12,12,0,0,0))
            entry.create_system=3
            destination.writestr(entry,(old if path in preserve else new).read(path),ZIP_DEFLATED)
    with ZipFile(PREVIOUS) as old,ZipFile(output) as final:
        assert final.testzip() is None
        assert all(old.read(p)==final.read(p) for p in preserve)
    output.seek(0)
    return output,sum(p.endswith('.rels') for p in preserve)


def verify(stream,names,rows):
    check=openpyxl.load_workbook(stream)
    assert check.sheetnames==names+TABS and check.active.title==MAIN and check.views[0].firstSheet==PRIOR
    links=[c.hyperlink.location for row in check[MAIN] for c in row if c.hyperlink]
    assert len(links)==12 and all(a in {f"'{s}'!A1" for s in check.sheetnames} for a in links)
    assert check['Bilan des tenues']['D12'].value==2154 and check['Tenues à examiner'].max_row==2157
    assert check['Garde-robe des agents'].max_row==83 and check['Techniques de base'].max_row==503
    for name,expected in rows.items():
        sh=check[name]
        assert sh.auto_filter.ref.endswith(str(len(expected)+3)) and sh.max_row==len(expected)+3
        for i,row in enumerate(expected,4):
            for j,value in enumerate(row,1):
                actual=sh.cell(i,j).value
                if isinstance(value,float):
                    assert isinstance(actual,(int,float)) and abs(actual-value)<1e-10
                else:
                    assert actual==(None if value=='' else value),(name,i,j,actual,value)
    return len(links)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--draft',action='store_true',help='Tester en mémoire sans attendre tous les visuels.')
    mode.add_argument('--write',action='store_true',help='Écrire le classeur et le reçu après relecture complète.')
    args=parser.parse_args()
    if not __debug__:
        parser.error('Conserver les contrôles Python actifs.')
    assert digest(PREVIOUS)==BASE_SHA==data(FIELD/'readback.json')['sha256']
    book=openpyxl.load_workbook(PREVIOUS)
    names=book.sheetnames[:]
    assert len(names)==PRIOR
    sources=fingerprints()
    catalog=data(INPUT)
    rows=append(book,catalog,args.draft)
    raw,relationships=pack(book)
    count=verify(raw,names,rows)
    if not args.write:
        print('Relecture en mémoire réussie.',len(book.sheetnames),'feuilles dont',PRIOR,'XML historiques intacts. Aucune écriture.')
        print('Illustrations vérifiées',sum(bool(r[10]) for r in rows[FINALE]))
        return
    assert fingerprints()==sources, 'Une source a changé pendant la relecture. Relancer le script.'
    report={
        'file':OUTPUT.name,'sha256':sha256(raw.getvalue()).hexdigest(),'baseSHA256':BASE_SHA,
        'catalogSHA256':digest(INPUT),'retainedXML':PRIOR,'preservedRelationships':relationships,
        'sheets':len(book.sheetnames),'active':MAIN,'links':count,'newSheets':TABS,
        'rows':{k:len(v) for k,v in rows.items()},'illustrations':len(rows[FINALE]),
        'poses':sum(bool(r[12]) for r in rows[POSES]),
        'poseSheets':len({r[12] for r in rows[POSES] if r[12]}),
        'agentsWithPoseBattle':sorted({r[9] for r in rows[POSES] if r[8]=='Oui'}),
        'audioVariants':len(rows[SOUND]),'audioBuffers':data(PASS/'audio/audit.json')['distinctBuffers'],
        'peakDBFS':max(r[7] for r in rows[SOUND]),'machines':dict(Counter(r[1] for r in rows[MACHINES])),
        'smallMachineParts':sum(r['rigidLayers'] for r in data(PASS/'small/contact.json').values()),
        'smallMachineSamples':sum(r['samples'] for r in data(PASS/'small/contact.json').values()),
        'transitSamples':sum(r['geometry']['sampled'] for r in data(PASS/'transit/probe.json')['images']),
        'dojoOutfits':data(PASS/'dojo/report.json')['outfits'],'wardrobeSizes':len(rows[MENU]),
        'archiveMetadataVerified':sum(r[6]=='Vérifié' for r in rows[ARCHIVE]),
        'archivePreviewsVerified':sum(r[5]=='Deux vues' for r in rows[ARCHIVE]),
        'archiveClientsVerified':sum(r[12] for r in rows[ARCHIVE]),
        'archiveViewsVerified':sum(r[12] for r in rows[ARCHIVE])*2,
        'archivePairsVerified':len({tuple(r[:2]) for r in rows[ARCHIVE] if r[5]=='Deux vues'}),
        'archiveActorsVerified':len({r[0] for r in rows[ARCHIVE] if r[5]=='Deux vues'}),
        'archiveWithoutAllGitPNGs':sum(r[7]>0 for r in rows[ARCHIVE]),
        'archiveDistinctPNGs':len(rows[PNG]),
        'archiveLocalGitPNGs':sum(r[3]=='Présent' for r in rows[PNG]),
        'archiveRemotePNGsVerified':sum(r[4]=='Vérifiée' for r in rows[PNG]),
        'archiveRemotePNGBytes':sum(r[6] for r in rows[PNG] if r[4]=='Vérifiée'),
        'archiveRemotePNGsByMetadata':dict(Counter(r[7] for r in rows[PNG] if r[4]=='Vérifiée')),
        'archivePriorityPNGs':sum(r[12]=='Oui' for r in rows[PNG]),
        'archiveCombatPNGFiles':sum(bool(r[8]) for r in rows[PNG]),
        'browserScenes':sum(r[3]=='Fichier et aperçu' for r in rows[FINALE]),
        'remainingRequests':2154,'historicalClosures':0,'sources':sources}
    OUTPUT.write_bytes(raw.getvalue())
    assert digest(OUTPUT)==report['sha256']
    (OUT/'readback.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('Relecture réussie.',OUTPUT.name,report['sha256'])


if __name__=='__main__':
    main()
