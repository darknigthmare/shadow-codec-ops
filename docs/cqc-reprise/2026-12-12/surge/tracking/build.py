"""Ajouter les poses défensives et les contrôles des débris aux 79 feuilles du suivi de marche."""
import argparse
from collections import Counter
from hashlib import sha256
from io import BytesIO
from os.path import relpath
import json
from pathlib import Path
import re
import runpy
from urllib.parse import quote
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import openpyxl
from PIL import Image

OUT = Path(__file__).resolve().parent
PASS = OUT.parent
WALK = PASS.parent / 'breakwater'
ROOT = PASS.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
PREVIOUS = WALK / 'tracking/CQC-Veilbreak-marche-20261212.xlsx'
BASE_SHA = '2a0f5bab2e05135bc9cb7eaf4d3771020ac221b5aa81cd434723b316a03a1616'
PRIOR = 79
OUTPUT = OUT / 'CQC-Veilbreak-defense-20261212.xlsx'
REVISION = 'codex/cqc-atmosphere-20261212'
TABS = ['Bilan de défense','Défense par tenue','Poses de défense','Ombres de défense',
        'Salon de défense','Plaques en arène','Déviations en vol','Contacts sonores','Vues et sons']
MAIN, OUTFITS, POSES, SHADOWS, MENU, ARENA, CONTACTS, SOUNDS, MEDIA = TABS
PRIOR_LINKS = ['Bilan de marche','Chutes des plaques','Pas par secteur','Tenues à examiner']
PHASES = {'guard':'Garde haute','crouch':'Accroupissement','low-guard':'Garde basse','stagger':'Recul'}
GROUPS = {'defense':'Défense','ground':'Ombres','audio':'Écoute','menu':'Salon',
          'arena':'Arène','giants':'Géantes','effects':'Effets','qa':'Contrôle'}
FAMILIES = {'service':'Service','extraction':'Extraction','after_contract':'Après contrat',
            'gala':'Gala','chassis':'Châssis','retro':'Rétro','derive':'Dérive','revenant':'Revenant'}
# Styles only. No earlier release is executed or refreshed.
old = runpy.run_path(str(WALK/'tracking/build.py'))
sheet, strip, link, table, data, digest, cell, unique, external = (
    old[k] for k in ('sheet','strip','link','table','data','digest','cell','unique','external'))
GOLD, PAPER, INK, WHITE, TEAL = (old[k] for k in ('GOLD','PAPER','INK','WHITE','TEAL'))


def records(file,draft=False):
    path=PASS/file
    if draft and not path.exists():
        return {}
    doc=data(path)
    if not draft:
        assert not doc.get('errors'),(file,doc.get('errors'))
    return doc


def files():
    for folder in GROUPS:
        for path in sorted((PASS/folder).glob('*')):
            if path.suffix.lower() in ('.jpg','.jpeg','.png','.webp','.mp3'):
                yield path


def sources():
    paths=[INPUT,WALK/'tracking/readback.json',WALK/'steps/audio/audit.json',WALK/'steps/audit.json']
    paths.extend(files())
    paths.extend(PASS/file for file in ('defense/report.json','defense/qa.json','ground/contacts.json',
               'effects/probe.json','menu/proof.json','menu/portable.json','arena/arena.json','arena/collisions.json',
               'giants/report.json','audio/audit.json','audio/steps/audit.json','audio/plates/audit.json'))
    paths.extend(GAME/file for file in ('battle-defense.js','battle-ground.js','battle-audio.js','battle-fx.js','rig-panels.js',
                                         'motion-room.js','battle.js','battle-machines.js'))
    return {f.relative_to(ROOT).as_posix():digest(f) for f in paths if f.is_file()}


def defense(catalog,draft):
    report=records('defense/report.json',draft)
    qa=records('defense/qa.json',draft)
    shadow=records('ground/contacts.json',draft)
    viewer=records('menu/proof.json',draft)
    effects=records('effects/probe.json',draft)
    markers={(r['id'],m['phase']):m for r in effects.get('contacts',[]) for m in r['markers']}
    tested=unique(qa.get('checks',[]))
    arena=set(qa.get('arena',[]))
    admitted=unique(report.get('data',[]))
    agents=unique(catalog['fighters'])
    salon=unique(viewer.get('actors',[]))
    atlas,marks={},{}
    if not draft:
        js=(GAME/'battle-defense.js').read_text(encoding='utf-8')
        atlas=json.loads(re.search(r'const atlas=(\{.*?\n  \});',js,re.S)[1])
    if shadow:
        js=(GAME/'battle-ground.js').read_text(encoding='utf-8')
        block=js.split('// BEGIN DEFENSE')[1].split('// END DEFENSE')[0]
        marks=dict(json.loads('['+block+']'))
    assert len(agents)==10
    outfits,poses,grounds=[],[],[]
    seen,hashes=set(),set()
    for agent in agents.values():
        actor=agent['id']
        assert len(agent['costumes'])==8
        for c in agent['costumes']:
            uid,sprite=c['id'],c['sprite']
            family=uid.removeprefix(actor+'_')
            assert family in FAMILIES and uid not in seen
            seen.add(uid)
            row=admitted.get(uid)
            key=[agent['name'],c['name']]
            sprite_sha=digest(CQC/sprite)
            if not row:
                outfits.append([*key,'En attente',0,'','','','','','','','','','','',uid,actor,sprite,sprite_sha])
                continue
            assert (row['fighter'],row['sprite'],row['originalSha'])==(actor,sprite,sprite_sha),uid
            path=row['path']
            assert path=='originals/veilbreak/assets/defense/'+uid+'.png'
            file=CQC/path
            assert file.stat().st_size==row['bytes'] and digest(file)==row['sha256']
            assert row['sha256'] not in hashes
            hashes.add(row['sha256'])
            info=row['sheet']
            with Image.open(file) as im:
                assert im.size==(info['W'],info['H']) and 'A' in im.getbands(),uid
                im.verify()
            assert info['clear']>=.25 and len(info['parts'])==len(row['cells'])==4,uid
            if not draft:
                assert [actor,path,info['W'],info['H'],row['cells']]==atlas[sprite],uid
                assert uid in tested and uid in arena and tested[uid]['poses']==4,uid
                if 'hashes' in qa:
                    assert qa['hashes'][uid]==row['sha256'],uid
                assert sprite in marks and len(marks[sprite])==4,uid
                assert salon[uid]['defense']==salon[uid]['frames']==salon[uid]['unique']==4,uid
            ratios=[]
            for j,(phase,desc) in enumerate(PHASES.items()):
                part=info['parts'][j]
                x,y,w,h,sole,ratio=row['cells'][j]
                a,b=part['feet']
                assert [x,y,w,h]==part['bounds'] and 0<=x<x+w<=info['W'] and 0<=y<y+h<=info['H'],uid
                assert 0<=a<b<w and sole==(a+b+1)/2 and 0<ratio<=1.01,uid
                assert part['edge']<=4 and part['other']==0,uid
                ratios.append(round(ratio*100,1))
                effect=markers.get((uid,phase),{})
                poses.append([*key,desc,w,h,sole,b-a,ratios[-1],part['edge'],part['other'],effect.get('overlap',''),
                              x,y,a,b,uid,phase,effect.get('front',''),effect.get('offset',''),effect.get('bottom','')])
                if sprite in marks:
                    points=marks[sprite][j]
                    assert len(points) in (4,8)
                    n=len(points)//4
                    one,other=points[:4],points[4:] or ['']*4
                    grounds.append([*key,desc,n,one[0],one[2],one[3],other[0],other[2],other[3],one[1],other[1],uid,phase])
            outfits.append([*key,'Admise',4,'Oui' if uid in tested else 'Non relevé','Oui' if uid in arena else 'Non relevé',
                            salon.get(uid,{}).get('defense',''),ratios[1],ratios[2],ratios[3],
                            f"{info['W']} × {info['H']}",row['bytes'],info['clear'],path,row['sha256'],uid,actor,sprite,sprite_sha])
    assert len(outfits)==80
    if not draft:
        assert set(admitted)==set(tested)==arena==set(salon)==seen
        assert report['outfits']==report['files']==len(atlas)==len(hashes)==len(admitted)
        assert not report['pending'] and report['poses']==len(poses)==4*len(admitted)
        assert effects['moduleSHA256']==digest(GAME/'battle-fx.js')
        assert len(effects['scenes'])==3
        assert all(r['visible'] and r['static'] and r['expired'] and r['frames']==r['unique'] for r in effects['scenes'])
        assert set(markers)=={(k,mode) for k in admitted if k.endswith(('_derive','_revenant')) for mode in ('guard','low-guard')}
        assert all(m['overlap']>0 for m in markers.values())
        assert shadow['defense']==len(grounds)==len(poses)
        assert shadow['outfits']==len(marks)==len(admitted)
        assert shadow['drawChecks']==4*len(grounds)
        assert all(shadow[k]==sum(r[-1]==k for r in grounds) for k in PHASES)
        assert shadow['oneFoot']==sum(r[3]==1 for r in grounds)
        assert shadow['twoFeet']==sum(r[3]==2 for r in grounds)
    return outfits,poses,grounds


def sounds(catalog):
    audio=records('audio/audit.json')
    steps=records('audio/steps/audit.json')
    panels=records('audio/plates/audit.json')
    assert audio['sourceSHA256']==steps['sourceSHA256']==panels['sourceSHA256']==digest(GAME/'battle-audio.js')
    assert steps['measures']==data(WALK/'steps/audit.json')['measures'] and steps['distinct']==400
    assert panels['rows']==data(WALK/'steps/audio/audit.json')['rows']
    assert panels['live']['panelCues']==audio['live']['debrisCues']==12
    assert audio['live']['panelCues']==panels['live']['debrisCues']==0
    bosses=unique(catalog['bosses'])
    pairs={(r['id'],r['index']) for r in panels['rows']}
    assert len(pairs)==6 and len({r['sha256'] for r in audio['rows']})==12
    assert {(r['id'],r['index'],r['guarded']) for r in audio['rows']}=={(*p,g) for p in pairs for g in (False,True)}
    rows=[]
    for i,r in enumerate(audio['rows']):
        assert r['startMs']==i*350 and r['windowRmsDBFS']<r['peakDBFS']<0
        rows.append([bosses[r['id']]['name'],r['index']+1,'Garde' if r['guarded'] else 'Contact libre',
                     r['startMs']/1000,r['durationMs'],r['peakDBFS'],r['windowRmsDBFS'],r['differenceRatio'],
                     r['sha256'],r['id'],r['index']])
    for first,second in zip(rows[::2],rows[1::2]):
        assert first[:2]==second[:2] and first[7]<second[7] and abs(first[6]-second[6])<1.5
    return rows


def salon(draft):
    report=records('menu/proof.json',draft)
    rows=[]
    modes={'walk':'Marche','light':'Geste léger','defense':'Défense'}
    for d in report.get('layouts',[]):
        if not draft:
            assert not d['issues'] and d['inside'] and d['horizontal']==d['vertical']==0
        key=d.get('mode','')
        rows.append([d['width'],d['height'],'Portrait' if d['height']>d['width'] else 'Paysage',
                     modes.get(key,key),round(d['canvas'][0],2),round(d['canvas'][1],2),
                     d['horizontal'],d['vertical'],len(d['issues']),'Oui' if d['inside'] else 'Non'])
    if not draft:
        assert len(rows)==24 and len({tuple(r[:2]) for r in rows})==8
        assert all(len({r[0] for r in rows if r[3]==mode})==8 for mode in modes.values())
        assert all((PASS/'menu'/s['file']).exists() for s in report['shots'])
        assert len(report['actors'])==80
    return rows


def arena(catalog,draft):
    bosses=unique(catalog['bosses'])
    stages=unique(catalog['stages'])
    giants=records('giants/report.json',draft)
    controls=unique(giants.get('machines',[]))
    plates,events=[],[]
    for file,reduced in [('arena/arena.json',False),('arena/collisions.json',True)]:
        report=records(file,draft)
        sessions=unique(report.get('sessions',[]))
        label='Réduits' if reduced else 'Normaux'
        if not draft:
            assert report['reduced']==reduced and set(sessions)==set(controls) and len(controls)==3
            for module in ('battle-audio.js','rig-panels.js','battle-defense.js'):
                assert report['digests'][module]==digest(GAME/module),(file,'Relevé à actualiser',module)
        for uid in sorted(sessions):
            s=sessions[uid]
            boss=bosses[uid]['name']
            stage=stages[s['stage']]['name']
            qa=s['qa']
            if not draft:
                assert not s['errors'] and not qa['issues'] and qa['finished'],uid
                assert len(qa['rounds'])==2 and s['final']['audio']==8
                assert qa['pause']['resumed'] and qa['pause']['checks']>=12,uid
                rig=controls[uid]
                assert rig['pivotsVerified'] and rig['reset'] and rig['reducedMotion']
                assert rig['plates']==rig['detachments']==2
            count=0
            for r in qa['rounds']:
                assert sorted(p['index'] for p in r['panels'])==[0,1]
                for p in r['panels']:
                    a,b,c=(p[k]['frame'] for k in ('release','contact','rest'))
                    assert a<b<=c and p['id']==uid
                    assert p['rest']['supports']==p['reduced']['supports']==2
                    assert p['maxDrift']==p['reducedDrift']==0
                    touches=p['touches']
                    assert len(touches)<=1
                    status='Aucun' if not touches else 'Garde' if touches[0]['guarded'] else 'Libre'
                    key=[boss,label,r['round'],p['index']+1,status]
                    plates.append([*key,a,b,c,b-a,p['rest']['supports'],p['maxDrift'],p['reducedDrift'],
                                   stage,uid,p['index'],controls[uid].get('detail','')])
                    for t in touches:
                        count+=1
                        body=t['body']
                        assert bool(body['block'] or body['blockstun']>0)==t['guarded'] and body['life']>0
                        assert a<t['frame']<b and body['actorId']==t['actorId']
                        events.append([*key,t['frame'],t['frame']-a,b-t['frame'],body['life'],body['guard'],
                                       round(t['x'],2),round(t['y'],2),round(t['vx'],3),round(t['vy'],3),
                                       body['hit'],body['blockstun'],t['actorId'],uid,p['index']])
            if not draft:
                assert s['final']['debrisCues']==count,(uid,count)
    if not draft:
        assert len(plates)==24
        assert {e[4] for e in events}=={'Libre','Garde'}
        contacts=Counter((e[17],e[18],e[4],e[1]) for e in events)
        for machine,plate,kind,_ in contacts:
            assert contacts[machine,plate,kind,'Normaux']==contacts[machine,plate,kind,'Réduits']
    return plates,events


def media(book,catalog,revision,draft):
    bosses=unique(catalog['bosses'])
    titles={'effectif':'Effectif','marche':'Marche','geste':'Geste léger','defense':'Défense','salon':'Salon d’essayage'}
    rows=[]
    for p in files():
        folder=p.parent.name
        path=p.relative_to(ROOT).as_posix()
        url='https://github.com/darknigthmare/shadow-codec-ops/blob/'+quote(revision,safe='/')+'/'+quote(path)
        key=p.stem
        if p.suffix=='.mp3':
            size='4,2 s'
        else:
            with Image.open(p) as im:
                size=f'{im.width} × {im.height}'
                im.verify()
        caption=key.replace('_',' ').replace('-',' · ').capitalize()
        if folder=='defense':
            caption='Tenues • '+FAMILIES.get(key,key)
        elif folder=='menu':
            kind,_,width=key.partition('-')
            caption=titles.get(kind,kind.capitalize())+(' • '+width+' px' if width.isdigit() else '')
        elif folder=='ground':
            caption='Ombres de contact des poses défensives'
        elif folder=='effects':
            caption='Garde haute, garde basse et rupture basse'
        elif folder=='audio':
            caption='Contacts libres et gardés des six plaques'
        elif folder=='giants':
            caption='Détachement des plaques des trois géantes'
        elif key=='stilt-contact':
            caption='Déviation contre STILT-04'
        elif folder=='arena' and key in bosses:
            caption=bosses[key]['name']
        rows.append([GROUPS[folder],caption,p.name,size,'Fichier','GitHub',p.stat().st_size,digest(p),path,url])
    if not draft:
        assert {'contacts.mp3','sequence.jpg','contacts.jpg'}<={r[2] for r in rows}
        assert {f+'.jpg' for f in FAMILIES}<={r[2] for r in rows if r[0]=='Défense'}
    # The unmodified historical .rels keep relative paths from a different
    # directory. Also offer rebased local links to the old evidence here.
    if 'Planches et extraits' in book:
        for record in book['Planches et extraits'].iter_rows(min_row=4,values_only=True):
            group,description,name,dimensions,_,_,size,sha,path,_=record
            p=ROOT/path
            assert p.is_relative_to(WALK) and p.stat().st_size==size and digest(p)==sha,path
            url='https://github.com/darknigthmare/shadow-codec-ops/blob/'+quote(revision,safe='/')+'/'+quote(path)
            rows.append(['Archives',group+' • '+description,name,dimensions,'Fichier','GitHub',size,sha,path,url])
    return rows


def summary(book,catalog,rows):
    sh=sheet(book,MAIN,'VEILBREAK    /    Défense des agents, appuis au sol et déviation des plaques',
             [20,15,12,16,15,19,17,17,15,16],color=GOLD)
    outfits,poses,grounds=rows[OUTFITS],rows[POSES],rows[SHADOWS]
    events=Counter(r[4] for r in rows[CONTACTS])
    boards=sum(r[2]=='Admise' for r in outfits)
    portable=records('menu/portable.json',True)
    menu_note='La marche, le geste léger et la défense sont examinés en portrait et en paysage.'
    if portable and portable.get('defense')==len(poses) and not portable.get('errors'):
        menu_note+=f" Le salon portable présente {portable['defense']} poses sur {portable['stages']} décors."
    observed=sum(r[8]>0 for r in rows[SOUNDS])
    metrics=[
        ('Tenues illustrées',boards,f"Sur {len(outfits)} tenues. Chaque planche regroupe la garde haute, l’accroupissement, la garde basse et le recul."),
        ('Poses de défense',len(poses),'La hauteur est mesurée par rapport à celle du personnage debout. Le centre des appuis sert de pivot horizontal.'),
        ('Tenues vues en arène',sum(r[5]=='Oui' for r in outfits),'Les colonnes Moteur, Arène et Salon séparent les contrôles des poses et des vignettes dans le navigateur.'),
        ('Ombres mesurées',len(grounds),'Une ligne par pose. Chaque empreinte au sol est contrôlée dans les deux orientations et à deux hauteurs de personnage.'),
        ('Vues du salon',len(rows[MENU]),menu_note),
        ('Chutes observées',len(rows[ARENA]),'Chaque géante est suivie sur deux manches, avec les mouvements normaux puis réduits. Les colonnes de temps décrivent la simulation.'),
        ('Déviations observées',len(rows[CONTACTS]),f"{events['Garde']} par la garde et {events['Libre']} par contact libre. Le mouvement de la plaque change, sans perte de points de vie liée au débris."),
        ('Sons de contact',len(rows[SOUNDS]),f"Deux sons par plaque sont mesurés dans le mixeur. Les duels ont déclenché {observed} sons distincts. L’extrait de 4,2 secondes présente toutes les paires."),
        ('Fichiers liés',len(rows[MEDIA]),'Les liens locaux suivent les dossiers du dépôt. La rubrique Archives reprend les fichiers de marche avec les chemins corrigés pour ce classeur.')]
    for i,(label,n,note) in enumerate(metrics,4):
        strip(sh,i,1,2,label,TEAL,WHITE)
        cell(sh,i,3,n,GOLD,INK,True,13,True)
        strip(sh,i,4,10,note,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=37
    strip(sh,14,1,10,'ACCÈS DIRECT    /    Les quatre derniers liens ouvrent les relevés historiques.')
    for i,name in enumerate(TABS[1:]+PRIOR_LINKS):
        row=15+i//2
        first=1+5*(i%2)
        link(sh,row,first,first+4,name)
        sh.row_dimensions[row].height=28
    strip(sh,22,1,10,'PÉRIMÈTRE    /    Création originale VEILBREAK')
    strip(sh,23,1,10,'Cette passe conserve les 79 feuilles précédentes. Aucune demande de costume historique n’est clôturée par les nouvelles poses. Les essais techniques ne remplacent ni l’appréciation artistique ni les parties entre joueurs.',PAPER,INK,False)
    sh.row_dimensions[23].height=44
    strip(sh,24,1,10,'Les douze sons de chute et de détachement ainsi que les mesures de niveau des pas sur les vingt secteurs sont inchangés. Ils restent séparés des nouveaux sons de déviation.',WHITE,INK,False)
    sh.row_dimensions[24].height=38
    strip(sh,25,1,10,'SUITE    /    Travaux encore ouverts dans le catalogue au moment du relevé')
    for i,item in enumerate(catalog['production']['openWork'],26):
        strip(sh,i,1,10,item,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=40
    sh.freeze_panes='A4'


def append(book,catalog,draft,revision):
    outfits,poses,grounds=defense(catalog,draft)
    screens=salon(draft)
    plates,events=arena(catalog,draft)
    audio=sounds(catalog)
    played=Counter((e[17],e[18],e[4]) for e in events)
    for r in audio:
        r.insert(8,played[r[9],r[10],'Garde' if r[2]=='Garde' else 'Libre'])
    views=media(book,catalog,revision,draft)
    rows={OUTFITS:outfits,POSES:poses,SHADOWS:grounds,MENU:screens,ARENA:plates,
          CONTACTS:events,SOUNDS:audio,MEDIA:views}
    summary(book,catalog,rows)
    table(book,OUTFITS,'Une planche par tenue. Les pourcentages indiquent la hauteur rendue par rapport au personnage debout. Le salon indique le nombre de dessins de défense vus dans le sélecteur.',
          [22,30,16,12,13,12,12,15,14,13,17,15,15,72,72,37,29,69,72],
          ['Agent','Tenue','État','Dessins','Moteur','Arène','Salon','Accroupi (%)','Garde basse (%)','Recul (%)',
           'Format (px)','Octets','Part vide','Chemin','SHA-256','ID tenue','ID agent','Source','SHA-256 source'],
          outfits,10,pin='C4')
    table(book,POSES,'Dimensions et pivots en pixels natifs. La colonne Effet indique le nombre de pixels communs à l’effet et à la silhouette au rendu, mesuré pour les gardes hautes et basses Dérive et Revenant. Une case vide indique une pose hors de cet essai.',
          [22,29,21,11,11,12,13,13,11,12,11,12,12,12,12,40,18,14,14,14],
          ['Agent','Tenue','Pose','Largeur','Hauteur','Pivot X','Écart pieds','Hauteur (%)','Bord (px)','Chevauch.','Effet (px)','X','Y','Pied G','Pied D','ID tenue','Code','Avant (px)','Écart (px)','Bas (px)'],
          poses,11,height=32,pin='C4')
    table(book,SHADOWS,'Les positions horizontales et les rayons sont exprimés en millièmes de la hauteur debout. Les opacités sont en pourcentage. Les profondeurs figurent dans les colonnes groupées.',
          [22,30,23,11,13,13,14,13,13,14,13,13,40,18],
          ['Agent','Tenue','Pose','Appuis','X 1','Rayon 1','Opacité 1','X 2','Rayon 2','Opacité 2','Prof. 1','Prof. 2','ID tenue','Code'],
          grounds,10,height=32,pin='C4')
    table(book,MENU,'Salon d’essayage tactile. Les mesures en pixels CSS portent sur le cadre de prévisualisation, les dépassements horizontaux et verticaux ainsi que les commandes.',
          [12,12,16,19,17,17,15,15,15,16],
          ['Largeur','Hauteur','Orientation','Mode','Cadre (l.)','Cadre (h.)','Excès X','Excès Y','Anomalies','Dans la vue'],
          screens,10,pin='C4')
    table(book,ARENA,'Les temps correspondent au numéro de l’image dans la simulation. Les mouvements réduits conservent les contacts physiques, même lorsque la plaque est présentée directement au sol.',
          [24,14,11,11,13,11,11,11,11,12,13,13,38,33,12,47],
          ['Géante','Mouvements','Manche','Plaque','Contact','Départ','Sol','Repos','Vol (im.)','Appuis','Dérive (px)','Réduit (px)','Secteur','ID','Index','Éléments'],
          plates,12)
    table(book,CONTACTS,'Déviations pendant le vol. Les durées sont exprimées en images. Les points de vie et la garde décrivent l’état du combattant au contact, qui reste inchangé pendant la mise à jour des débris.',
          [25,16,11,11,13,12,14,14,12,12,14,14,13,13,13,14,24,34,11],
          ['Géante','Mouvements','Manche','Plaque','Déviation','Image','Depuis départ','Avant sol','PV','Garde','X','Y','Vitesse X','Vitesse Y','Recul','Blocage','Cible','ID géante','Index'],
          events,10)
    table(book,SOUNDS,'Le début est le repère dans l’extrait. Les niveaux sont mesurés après mixage. La variation entre échantillons donne une indication de brillance. La dernière colonne compte les contacts correspondants dans les six duels.',
          [25,11,18,14,16,16,17,15,15,73,34,10],
          ['Géante','Plaque','Contact','Début (s)','Durée (ms)','Crête (dBFS)','RMS (dBFS)','Variation','En arène','SHA-256 du son','ID','Index'],
          audio,9)
    sh=table(book,MEDIA,'Les liens Fichier suivent la structure du dépôt. Les liens GitHub ciblent la révision '+revision+'. La publication du classeur ne garantit pas la disponibilité de ces adresses.',
             [15,45,43,20,13,13,16,73,89,126],
             ['Rubrique','Vue','Nom','Format','Local','En ligne','Octets','SHA-256','Chemin','Adresse'],
             views,6,height=34)
    for i,r in enumerate(views,4):
        external(sh.cell(i,5),Path(relpath(ROOT/r[8],OUT)).as_posix())
        external(sh.cell(i,6),r[9])
    return rows


def pack(book):
    assert len(book.sheetnames)==PRIOR+len(TABS)
    book.active=PRIOR
    book.views[0].firstSheet=PRIOR
    raw,output=BytesIO(),BytesIO()
    book.save(raw)
    with ZipFile(PREVIOUS) as old,ZipFile(raw) as new,ZipFile(output,'w') as destination:
        preserve={p for p in old.namelist() if p.startswith('xl/worksheets/')}|{'docProps/core.xml'}
        assert sum(bool(re.fullmatch(r'xl/worksheets/sheet[0-9]+\.xml',p)) for p in preserve)==PRIOR
        assert preserve.issubset(new.namelist())
        for path in new.namelist():
            info=ZipInfo(path,date_time=(2026,12,12,0,0,0))
            info.create_system=3
            destination.writestr(info,(old if path in preserve else new).read(path),ZIP_DEFLATED)
    with ZipFile(PREVIOUS) as old,ZipFile(output) as final:
        assert final.testzip() is None
        assert all(old.read(p)==final.read(p) for p in preserve)
    output.seek(0)
    return output,sum(p.endswith('.rels') for p in preserve)


def verify(stream,names,rows,draft=False):
    check=openpyxl.load_workbook(stream)
    assert check.sheetnames==names+TABS and check.active.title==MAIN and check.views[0].firstSheet==PRIOR
    links=[c.hyperlink.location for row in check[MAIN] for c in row if c.hyperlink]
    assert set(links)=={f"'{s}'!A1" for s in TABS[1:]+PRIOR_LINKS} and len(links)==12
    assert set(PRIOR_LINKS)<=set(names)
    assert check['Bilan des tenues']['D12'].value==2154 and check['Tenues à examiner'].max_row==2157
    assert check['PNG des archives'].max_row==557 and check['Phases par tenue'].max_row==213
    assert check['Marche par tenue'].max_row==83 and check['Planches de marche'].max_row==93
    assert check[MAIN]['C4'].value*4==check[MAIN]['C5'].value==len(rows[POSES])
    assert check[MAIN]['C12'].value==len(rows[MEDIA])
    for name,expected in rows.items():
        sh=check[name]
        assert sh.auto_filter.ref.endswith(str(len(expected)+3)) and sh.max_row==len(expected)+3
        for i,row in enumerate(expected,4):
            for j,value in enumerate(row,1):
                actual=sh.cell(i,j).value
                if isinstance(value,float):
                    assert isinstance(actual,(float,int)) and abs(actual-value)<1e-8
                else:
                    assert actual==(None if value=='' else value),(name,i,j,actual,value)
            if name==MEDIA:
                target=(OUT/sh.cell(i,5).hyperlink.target).resolve()
                assert target==ROOT/row[8],(target,row[8])
                if digest(target)!=row[7]:
                    assert draft,('Le média a changé pendant la relecture. Relancer le script.',row[8])
                    print('Aperçu en mémoire antérieur à la mise à jour de',row[8])
                assert sh.cell(i,6).hyperlink.target==row[9]
    return len(links)


def audit(catalog,rows,draft):
    prior=data(WALK/'tracking/readback.json')
    report=records('defense/report.json',draft)
    ground=records('ground/contacts.json',draft)
    cinema=records('giants/report.json',draft)
    audio=records('audio/audit.json')
    portable=records('menu/portable.json',True)
    events=Counter(r[4] for r in rows[CONTACTS])
    sessions=[s for f in ('arena/arena.json','arena/collisions.json') for s in records(f,draft).get('sessions',[])]
    poses=len(rows[POSES])
    admitted=sum(r[2]=='Admise' for r in rows[OUTFITS])
    if not draft:
        production=catalog['production']
        art=production['generatedArtCounts']
        inventory=production['reconciliationSurge']
        assert art['defenseSheets']==report['files']==admitted==inventory['outfits']
        assert inventory['defensivePoses']==report['poses']==poses
        assert list(PHASES)==inventory['states']
        assert inventory['deflectionSounds']==len(rows[SOUNDS])==2*inventory['detachablePanels']
        assert art['total']==inventory['currentNativeImages']==inventory['previousNativeImages']+admitted
        assert art['total']==sum(v for k,v in art.items() if k!='total')
        assert len(rows[CONTACTS])==sum(s['final']['debrisCues'] for s in sessions)==sum(r[8] for r in rows[SOUNDS])
        assert cinema['sources']['rig-panels']==digest(GAME/'rig-panels.js')
        if portable:
            assert not portable['errors'] and portable['defense']==poses
            assert portable['agents']==len(catalog['fighters']) and portable['stages']==len(catalog['stages'])
    return {'outfits':len(rows[OUTFITS]),'defenseSheets':admitted,'defensivePoses':poses,
            'pending':[r[15] for r in rows[OUTFITS] if r[2]=='En attente'],
            'engineChecks':sum(r[4]=='Oui' for r in rows[OUTFITS]),'arenaChecks':sum(r[5]=='Oui' for r in rows[OUTFITS]),
            'menuOutfits':sum(r[6]==4 for r in rows[OUTFITS]),'menuLayouts':len(rows[MENU]),'ground':ground,
            'guardMarkers':sum(bool(r[10]) for r in rows[POSES]),'guardSequences':len(records('effects/probe.json',draft).get('scenes',[])),
            'portablePoses':portable.get('defense'),'portableStages':portable.get('stages'),
            'flightPauses':sum(bool(s['qa'].get('pause',{}).get('resumed')) for s in sessions),
            'panelCues':sum(s['final']['audio'] for s in sessions),
            'giantSamples':sum(m['samples'] for m in cinema.get('machines',[])),
            'matches':len(sessions),'arenaRounds':sum(len(s['qa']['rounds']) for s in sessions),
            'landings':len(rows[ARENA]),'contacts':len(rows[CONTACTS]),'guarded':events['Garde'],'unguarded':events['Libre'],
            'distinctArenaCues':sum(r[8]>0 for r in rows[SOUNDS]),
            'advances':sum(s['qa']['advances'] for s in sessions),
            'drawCalls':sum(s['qa']['drawCalls'] for s in sessions),
            'combatImpacts':sum(len(g['impacts']) for s in sessions for r in s['qa']['rounds'] for g in r['groups']),
            'debrisCues':sum(s['final']['debrisCues'] for s in sessions),
            'deflectionSounds':len(rows[SOUNDS]),'soundChecks':len(audio['checks']),'peakDBFS':audio['peakDBFS'],
            'panelSounds':len(records('audio/plates/audit.json')['rows']),'stepSounds':records('audio/steps/audit.json')['distinct'],
            'mediaFiles':sum(r[0]!='Archives' for r in rows[MEDIA]),
            'previousMediaFiles':sum(r[0]=='Archives' for r in rows[MEDIA]),'externalLinks':2*len(rows[MEDIA]),
            'remainingRequests':prior['remainingRequests'],'historicalClosures':0}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--draft',action='store_true',help='Tester en mémoire sans attendre tous les reçus.')
    mode.add_argument('--write',action='store_true',help='Écrire le classeur et le reçu après relecture complète.')
    parser.add_argument('--revision',default=REVISION,help='Branche ou révision à utiliser pour les liens GitHub.')
    args=parser.parse_args()
    if not __debug__:
        parser.error('Conserver les contrôles Python actifs.')
    if '..' in args.revision or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9./_-]*',args.revision):
        parser.error('Révision non valide.')
    assert digest(PREVIOUS)==BASE_SHA==data(WALK/'tracking/readback.json')['sha256']
    before=sources()
    catalog=data(INPUT)
    book=openpyxl.load_workbook(PREVIOUS)
    names=book.sheetnames[:]
    assert len(names)==PRIOR
    rows=append(book,catalog,args.draft,args.revision)
    counts=audit(catalog,rows,args.draft)
    raw,relationships=pack(book)
    count=verify(raw,names,rows,args.draft)
    if not args.draft:
        assert sources()==before,'Une source a changé pendant la relecture. Relancer le script.'
    print({k:v for k,v in counts.items() if k!='pending'})
    if not args.write:
        print('Relecture en mémoire réussie.',len(book.sheetnames),'feuilles dont',PRIOR,'XML historiques intacts. Aucune écriture.')
        return
    report={'file':OUTPUT.name,'sha256':sha256(raw.getvalue()).hexdigest(),'baseSHA256':BASE_SHA,
            'catalogSHA256':digest(INPUT),'retainedXML':PRIOR,'preservedRelationships':relationships,
            'sheets':len(book.sheetnames),'active':MAIN,'links':count,'githubRevision':args.revision,'newSheets':TABS,
            'rows':{k:len(v) for k,v in rows.items()},**counts,'sources':before}
    OUTPUT.write_bytes(raw.getvalue())
    assert digest(OUTPUT)==report['sha256']
    (OUT/'readback.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('Relecture réussie.',OUTPUT.name,report['sha256'])


if __name__=='__main__':
    main()
