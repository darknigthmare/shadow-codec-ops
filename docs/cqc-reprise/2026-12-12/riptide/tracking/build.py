"""Ajouter les gestes bas et les phases des géantes aux 88 feuilles de défense."""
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
SURGE = PASS.parent / 'surge'
ROOT = PASS.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
PREVIOUS = SURGE / 'tracking/CQC-Veilbreak-defense-20261212.xlsx'
BASE_SHA = '8df7459b87495da2eaba1b48cbc0e00a713d808c874deeef0288a1be62d021c1'
PRIOR = 88
OUTPUT = OUT / 'CQC-Veilbreak-riptide-20261212.xlsx'
REVISION = 'codex/cqc-atmosphere-20261212'

TABS = ['Bilan Riptide','Gestes bas par tenue','Poses des gestes bas','Ombres des gestes bas',
        'Contacts bas','Salon des gestes bas','Sons des gestes bas','Phases des géantes',
        'Ouvertures des géantes','Galerie Riptide']
MAIN, OUTFITS, POSES, SHADOWS, FX, MENU, SOUNDS, ARENA, OPENINGS, MEDIA = TABS
PRIOR_LINKS = ['Bilan de défense','Bilan de marche','Tenues à examiner']
PHASES = ['Préparation','Action','Retour']
GROUPS = {'low':'Planches','ground':'Ombres','audio':'Écoute','menu':'Salon',
          'arena':'Arène','giants':'Géantes','effects':'Effets','qa':'Contrôle'}
# Styles only. No earlier release is executed or refreshed.
old = runpy.run_path(str(SURGE/'tracking/build.py'))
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
    paths=[INPUT,SURGE/'tracking/readback.json',SURGE/'audio/audit.json',
           SURGE/'audio/plates/audit.json',SURGE/'audio/steps/audit.json']
    paths.extend(files())
    paths.extend(PASS/file for file in ('low/report.json','low/qa.json','low/boundary.json','ground/contacts.json','effects/probe.json',
               'menu/proof.json','menu/portable.json','arena/arena.json','arena/collisions.json','arena/openings.json','arena/openings-reduced.json',
               'audio/audit.json','audio/steps/audit.json','audio/plates/audit.json','audio/debris/audit.json'))
    paths.extend(GAME/file for file in ('battle-low.js','battle-ground.js','battle-audio.js','battle-fx.js',
                                         'rig-panels.js','motion-room.js','battle.js','battle-machines.js'))
    return {f.relative_to(ROOT).as_posix():digest(f) for f in paths if f.is_file()}


def looks(catalog):
    outfits={}
    for f in catalog['fighters']:
        assert len(f['costumes'])==8
        for c in f['costumes']:
            assert c['id'] not in outfits
            outfits[c['id']]=(f,c)
    assert len(outfits)==80
    return outfits


def gestures(catalog,draft):
    report=records('low/report.json',draft)
    qa=records('low/qa.json',draft)
    shadow=records('ground/contacts.json',draft)
    viewer=records('menu/proof.json',draft)
    tested=unique(qa.get('checks',[]),'key')
    arena=set(qa.get('arena',[]))
    admitted=unique(report.get('data',[]),'key')
    salon={r['id']+'_'+r['slot']:r for r in viewer.get('actors',[])}
    atlas,marks={},{}
    if not draft:
        js=(GAME/'battle-low.js').read_text(encoding='utf-8')
        atlas=json.loads(re.search(r'const atlas=(\{.*?\n  \});',js,re.S)[1])
    if shadow:
        js=(GAME/'battle-ground.js').read_text(encoding='utf-8')
        block=js.split('// BEGIN LOW')[1].split('// END LOW')[0]
        marks=dict(json.loads('['+block+']'))
    sheets,poses,grounds=[],[],[]
    seen,hashes=set(),set()
    for uid,(agent,c) in looks(catalog).items():
        actor,sprite=agent['id'],c['sprite']
        sprite_sha=digest(CQC/sprite)
        slots=['low','specialDown'] if actor=='vb_switchback' else ['low']
        for slot in slots:
            move=agent['combat']['moves'][slot]
            key=uid+'_'+slot
            seen.add(key)
            row=admitted.get(key)
            label=[agent['name'],c['name'],move['name']]
            common=[key,uid,actor,slot,sprite,sprite_sha]
            if not row:
                sheets.append([*label,'En attente',0,'','','','','','','','','',*common])
                continue
            assert (row['fighter'],row['id'],row['sprite'],row['originalSha'],row['slot'])==(actor,uid,sprite,sprite_sha,slot),key
            path=row['path']
            assert path=='originals/veilbreak/assets/low/'+key+'.png',key
            file=CQC/path
            assert file.stat().st_size==row['bytes'] and digest(file)==row['sha256']
            assert row['sha256'] not in hashes
            hashes.add(row['sha256'])
            info=row['sheet']
            with Image.open(file) as im:
                assert im.size==(info['W'],info['H']) and 'A' in im.getbands(),key
                im.verify()
            assert info['clear']>=.25 and len(info['parts'])==len(row['cells'])==3,key
            if not draft:
                assert atlas[sprite][0]==actor
                assert [slot,path,info['W'],info['H'],row['cells'],row['contact']] in atlas[sprite][1:],key
                assert key in tested and key in arena and tested[key]['poses']==3,key
                assert qa['hashes'][key]==row['sha256'],key
                # The browser associates each verified pose with the exact
                # file AND its crop calibration. Either can change alone.
                geometry=json.dumps([row['cells'],row['contact']],separators=(',',':')).encode()
                assert qa['geometry'][key]==sha256(geometry).hexdigest(),key
                assert len({c[6] for c in row['cells']})==1,key
                assert (row['contact'] is None)==(slot=='specialDown'),key
                assert sprite in marks and len(marks[sprite])==3*len(slots),key
                assert salon[key]['frames']==salon[key]['unique']==3,key
            for j,phase in enumerate(PHASES):
                part=info['parts'][j]
                x,y,w,h,sole,ratio,offset=row['cells'][j]
                assert [x,y,w,h]==part['bounds'] and 0<=x<x+w<=info['W'] and 0<=y<y+h<=info['H'],key
                assert 0<=sole<=w and ratio>0 and not part['other'] and part['edge']<=4,key
                contact=row['contact'] if j==1 else None
                # Project the rear support at a 230-unit standing height, at
                # the arena limit. Only the two tightest cases were played.
                margin=round(112+230*(offset+(part['feet'][0]-sole)*ratio/h),2)
                assert margin>0,key
                poses.append([*label,phase,w,h,sole,round(100*ratio,2),offset,part['edge'],margin,x,y,*(contact or ['','']),key,slot])
                if sprite in marks:
                    points=marks[sprite][j+(3 if slot=='specialDown' else 0)]
                    assert len(points) in (4,8)
                    one,other=points[:4],points[4:] or ['']*4
                    grounds.append([*label,phase,len(points)//4,one[0],one[2],other[0],other[2],
                                    one[3],other[3],one[1],other[1],key,slot])
            sheets.append([*label,'Admise',3,'Oui' if key in tested else 'Non relevé','Oui' if key in arena else 'Non relevé',
                           salon.get(key,{}).get('frames',''),f"{info['W']} × {info['H']}",row['bytes'],info['clear'],
                           move['startup'],path,row['sha256'],*common])
    assert len(sheets)==88
    if not draft:
        assert set(admitted)==set(tested)==arena==set(salon)==seen
        assert report['outfits']==len(atlas)==len(marks)==80
        assert report['files']==len(hashes)==len(admitted)==shadow['files']
        assert not report['pending'] and report['poses']==len(poses)==3*len(admitted)
        assert shadow['poses']==len(grounds)==len(poses)
        assert shadow['drawChecks']==4*len(grounds)
        assert shadow['oneFoot']==sum(r[4]==1 for r in grounds)
        assert shadow['twoFeet']==sum(r[4]==2 for r in grounds)
        assert all(shadow[k]==sum(r[-1]==k for r in grounds) for k in ('low','specialDown'))
        tightest=sorted((r[10],r[-2],r[3]) for r in poses)[:2]
        assert [(margin,key) for margin,key,_ in tightest]==[(r['margin'],r['key']) for r in data(PASS/'low/boundary.json')]
        assert all(phase=='Retour' for _,_,phase in tightest)
    return sheets,poses,grounds


def sounds(catalog):
    audio=records('audio/audit.json')
    sha=digest(GAME/'battle-audio.js')
    for folder,path,field in [('steps','steps/audit.json','measures'),('plates','plates/audit.json','rows'),
                              ('debris','audit.json','rows')]:
        check=records('audio/'+folder+'/audit.json')
        assert check['sourceSHA256']==sha and check[field]==data(SURGE/'audio'/path)[field],folder
    assert audio['sourceSHA256']==sha and len({r['sha256'] for r in audio['rows']})==len(audio['rows'])==11
    mirror=audio['mirror']
    assert mirror['sources']==2 and mirror['sharedBuffer'] and len(set(mirror['frames']))==1
    actors=unique(catalog['fighters'])
    roster=looks(catalog)
    expected={(f,'low') for f in actors}|{('vb_switchback','specialDown')}
    assert {(r['id'],r['slot']) for r in audio['rows']}==expected
    rows=[]
    for i,r in enumerate(audio['rows']):
        actor=actors[r['id']]
        model,costume=roster[r['costume']]
        move=actor['combat']['moves'][r['slot']]
        assert actor['id']==model['id'] and move['name']==r['name'] and move['startup']==r['startup']
        assert r['startMs']==i*400 and r['windowRmsDBFS']<r['peakDBFS']<0
        assert r['sources']==1 and r['starts']==r['activations']+1 and r['pose']==r['slot']+'-anticipation'
        rows.append([actor['name'],r['name'],r['startMs']/1000,r['durationMs'],r['peakDBFS'],r['windowRmsDBFS'],
                     r['sources'],'Réduits' if r['reducedMotion'] else 'Normaux',costume['name'],r['frame'],
                     r['id'],r['slot'],r['sha256'],r['costume'],r['rate']])
    return rows


def salon(draft):
    report=records('menu/proof.json',draft)
    rows=[]
    modes={'walk':'Marche','light':'Geste léger','defense':'Défense','low':'Coup bas','specialDown':'Pas glissé'}
    for d in report.get('layouts',[]):
        if not draft:
            assert not d['issues'] and d['inside'] and d['horizontal']==d['vertical']==0
        key=d.get('mode','')
        rows.append([d['width'],d['height'],'Portrait' if d['height']>d['width'] else 'Paysage',
                     modes.get(key,key),round(d['canvas'][0],2),round(d['canvas'][1],2),
                     d['horizontal'],d['vertical'],len(d['issues']),'Oui' if d['inside'] else 'Non'])
    if not draft:
        assert len(rows)==40 and len({tuple(r[:2]) for r in rows})==8
        assert all(len({r[0] for r in rows if r[3]==mode})==8 for mode in modes.values())
        assert all((PASS/'menu'/s['file']).exists() for s in report['shots'])
        assert len(report['actors'])==88 and all(a['min']>500 for a in report['actors'])
    return rows


def effects(catalog,draft):
    report=records('effects/probe.json',draft)
    contacts=unique(report.get('arena',[]))
    roster=looks(catalog)
    actors=unique(catalog['fighters'])
    rows=[]
    for uid,r in contacts.items():
        actor,costume=roster[uid]
        assert actor['id']==r['fighter']
        for measurement,default in ((r,130),(r.get('near'),98)):
            if measurement is None:
                continue
            x,y=measurement['anchor']
            distance=measurement.get('distance',default)
            assert 'block' in measurement['events'] and r['ground']>measurement['bottom']>0
            rows.append([actor['name'],costume['name'],actors[r['rival']]['name'],r['side']+1,
                         round(x,2),round(y,2),measurement['overlapAttack'],measurement['overlapGuard'],
                         r['ground']-measurement['bottom'],distance,', '.join(r['poses']),
                         ', '.join(measurement['events']),uid,r['fighter'],r['rival'],*measurement['peak']])
    if not draft:
        assert report['moduleSHA256']==digest(GAME/'battle-fx.js')
        assert set(contacts)==set(roster) and not report['pending']
        assert Counter((r[12],r[9]) for r in rows)==Counter((uid,dist) for uid in roster for dist in (98,130))
        slides=unique(report['slides'])
        assert set(slides)=={uid for uid,(f,c) in roster.items() if f['id']=='vb_switchback'}
        assert all(r['phase']=='specialDown-active' and r['contacts']==0 for r in slides.values())
    return rows


def completed(file,draft):
    report=records(file,draft)
    sessions=unique(report.get('sessions',[]))
    for uid,row in list(sessions.items()):
        if row.get('failure') or not (row.get('qa') and row.get('final')):
            assert draft,(file,uid,'Relevé de combat incomplet',row.get('failure'))
            del sessions[uid]
    return report,sessions


def arena(catalog,draft):
    bosses=unique(catalog['bosses'])
    stages=unique(catalog['stages'])
    phases,openings=[],[]
    for file,label in [('arena/arena.json','Normaux'),('arena/collisions.json','Réduits'),('arena/openings.json','Normaux'),('arena/openings-reduced.json','Réduits')]:
        report,sessions=completed(file,draft)
        trial='openings' in file
        if not draft:
            assert set(sessions)==set(catalog['production']['reconciliationRiptide']['giants'])
            assert bool(report['openings'])==trial and report['reduced']==(label=='Réduits')
            for module in ('battle-audio.js','rig-panels.js','battle-low.js'):
                if module in report['digests']:
                    assert report['digests'][module]==digest(GAME/module),(file,'Relevé à actualiser',module)
        for uid in sorted(sessions):
            s=sessions[uid]
            boss=bosses[uid]['name']
            stage=stages[s['stage']]['name']
            qa=s['qa']
            if not draft:
                assert not s['errors'] and not qa['issues'],uid
                if trial:
                    assert qa['complete']['hits']==s['final']['weakContacts']==3
                else:
                    assert qa['finished'] and len(qa['rounds'])==2
            for r in qa['rounds']:
                assert [p['phase'] for p in r['phases']]==[0,1,2],uid
                impacts=[i for g in r['groups'] for i in g['impacts']]
                for p in r['phases']:
                    index=p['phase']
                    if trial:
                        hit,probe=p['strike'],p['probe']
                        prev,after=hit['before'],hit['after']
                        assert prev['open'] and after['hits']==prev['hits']+1
                        marker=p.get('marker',{})
                        if not draft:
                            assert marker['count']>0 and marker['maxError']<.001 and marker['frame']==p['visible']['frame']
                        openings.append([boss,label,index+1,p['hp'],probe['inWindow'],prev['bonus'],hit['cost'],hit['frame'],
                                         hit['hp'],prev['hits'],after['hits'],marker.get('count',''),
                                         marker.get('maxError',''),marker.get('frame',''),marker.get('x',''),
                                         marker.get('y',''),hit['combo'],p['frame'],stage,uid,
                                         p['weak']['action'],p['weak']['label'],
                                         {'low':'Coup bas','light':'Geste léger'}.get(hit['slot'],hit['slot'])])
                    else:
                        selected=[e for e in impacts if e['phaseBefore']==index]
                        assert all(e['amount']==e['lost'] for e in selected)
                        phases.append([boss,label,r['round'],index+1,p['frame'],p['hp'],round(100*p['hp']/p['max'],2),
                                       len(selected),sum(e['slot']=='low' for e in selected),
                                       sum(e['lost'] for e in selected),p.get('hud',{}).get('name',''),stage,uid,index])
    if not draft:
        assert len(phases)==36 and len(openings)==18
        # The two renders need not draw the same number of frames. Match
        # the simulated window and the observed life loss by giant and phase.
        normal={(r[19],r[2]):r[4:7]+r[20:] for r in openings if r[1]=='Normaux'}
        reduced={(r[19],r[2]):r[4:7]+r[20:] for r in openings if r[1]=='Réduits'}
        assert len(normal)==9 and normal==reduced
    return phases,openings


def media(book,catalog,revision,draft):
    bosses=unique(catalog['bosses'])
    actors=unique(catalog['fighters'])
    titles={'effectif':'Effectif','marche':'Marche','geste':'Geste léger','defense':'Défense',
            'salon':'Salon d’essayage','low':'Coup bas','specialDown':'Pas glissé','bas':'Coup bas','glisse':'Pas glissé'}
    rows=[]
    for p in files():
        folder=p.parent.name
        path=p.relative_to(ROOT).as_posix()
        url='https://github.com/darknigthmare/shadow-codec-ops/blob/'+quote(revision,safe='/')+'/'+quote(path)
        key=p.stem
        if p.suffix=='.mp3':
            size='4,4 s'
        else:
            with Image.open(p) as im:
                size=f'{im.width} × {im.height}'
                im.verify()
        caption=key.replace('_',' ').replace('-',' · ').capitalize()
        if folder=='low':
            actor,_,slot=key.rpartition('_')
            if actor in actors:
                f=actors[actor]
                caption=f['name']+' • '+f['combat']['moves'][slot]['name']
            elif key=='boundary':
                caption='Appuis en bord d’arène'
        elif folder=='menu':
            kind,_,width=key.partition('-')
            caption=titles.get(kind,kind.capitalize())+(' • '+width+' px' if width.isdigit() else '')
        elif folder=='ground':
            caption='Appuis au sol des gestes bas'
        elif folder=='effects':
            caption='Contacts au sol • '+key.split('-')[-1]
        elif folder=='audio':
            caption='Dix coups bas et un pas glissé'
        elif folder=='giants':
            caption='Déplacement et appuis des géantes'
        elif key=='stilt-contact':
            caption='Déviation contre STILT-04'
        elif key=='stilt-window':
            caption='Ouverture de STILT-04'
        elif key=='stilt-low':
            caption='Blind Ledger • Coup bas contre STILT-04'
        elif folder=='arena' and key.endswith('-window') and key.removesuffix('-window') in bosses:
            caption=bosses[key.removesuffix('-window')]['name']+' • Ouverture'
        elif folder=='arena' and key in bosses:
            caption=bosses[key]['name']
        rows.append([GROUPS[folder],caption,p.name,size,'Fichier','GitHub',p.stat().st_size,digest(p),path,url])
    if not draft:
        assert {'gestures.mp3','contacts.jpg'}<={r[2] for r in rows}
        assert {actor+'_low.jpg' for actor in actors}|{'vb_switchback_specialDown.jpg'} <= {r[2] for r in rows if r[0]=='Planches'}
    # Links from prior releases have relative paths anchored at their old
    # workbook. Rebase all of them here without changing historical XML.
    if 'Vues et sons' in book:
        for record in book['Vues et sons'].iter_rows(min_row=4,values_only=True):
            group,description,name,dimensions,_,_,size,sha,path,_=record
            p=ROOT/path
            assert p.is_relative_to(PASS.parent) and p.stat().st_size==size and digest(p)==sha,path
            url='https://github.com/darknigthmare/shadow-codec-ops/blob/'+quote(revision,safe='/')+'/'+quote(path)
            caption=description if group=='Archives' else group+' • '+description
            rows.append(['Archives',caption,name,dimensions,'Fichier','GitHub',size,sha,path,url])
    return rows


def summary(book,catalog,rows):
    sh=sheet(book,MAIN,'VEILBREAK    /    Gestes bas, glissade de Switchback et phases des géantes',
             [20,15,12,16,15,19,17,17,15,16],color=GOLD)
    sheets,poses,grounds=rows[OUTFITS],rows[POSES],rows[SHADOWS]
    slides=sum(r[4] for r in sheets if r[17]=='specialDown')
    poses_low=sum(r[-1]=='low' for r in poses)
    overlap=sum(r[6]>0 and r[7]>0 for r in rows[FX])
    metrics=[
        ('Planches admises',sum(r[3]=='Admise' for r in sheets),'Chaque tenue reçoit le coup bas de son agent. Le pas glissé de Switchback possède une planche distincte pour chacune de ses huit tenues.'),
        ('Dessins des gestes',len(poses),f"{poses_low} dessins de coups bas et {slides} de glissade. Préparation, action et retour sont vérifiés séparément."),
        ('Gestes vus en arène',sum(r[6]=='Oui' for r in sheets),'Les colonnes Moteur, Arène et Salon distinguent les contrôles de programmation et les essais dans le navigateur.'),
        ('Ombres mesurées',len(grounds),'Une ligne par pose. Chaque empreinte au sol est contrôlée dans les deux orientations et à deux hauteurs de personnage.'),
        ('Contacts visibles',overlap,f"Sur {len(rows[FX])} observations, ce nombre indique les premiers dessins où l’effet de garde recouvre les deux silhouettes. Les essais distinguent deux distances."),
        ('Vues du salon',len(rows[MENU]),'Cinq modes sont examinés en portrait et en paysage, dont la glissade et le coup bas.'),
        ('Sons des gestes',len(rows[SOUNDS]),'Chaque geste possède un seul bruit de départ dans le dojo. La lecture commence à la pose de préparation. L’extrait réunit les onze départs.'),
        ('Phases observées',len(rows[ARENA]),'Trois géantes, deux manches et trois phases. Le même essai est reproduit avec les mouvements normaux et réduits.'),
        ('Ouvertures mesurées',len(rows[OPENINGS]),'Les neuf ouvertures sont mesurées en mouvements normaux puis réduits. Ces six séquences complémentaires sont comptées séparément des duels.'),
        ('Fichiers liés',len(rows[MEDIA]),'Les liens locaux suivent les dossiers du dépôt. La rubrique Archives reprend les fichiers antérieurs avec les chemins corrigés pour ce classeur.')]
    for i,(label,n,note) in enumerate(metrics,4):
        strip(sh,i,1,2,label,TEAL,WHITE)
        cell(sh,i,3,n,GOLD,INK,True,13,True)
        strip(sh,i,4,10,note,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=37
    strip(sh,15,1,10,'ACCÈS DIRECT    /    Les trois derniers liens ouvrent les relevés historiques.')
    for i,name in enumerate(TABS[1:]+PRIOR_LINKS):
        row=16+i//2
        first=1+5*(i%2)
        link(sh,row,first,first+4,name)
        sh.row_dimensions[row].height=28
    strip(sh,23,1,10,'PÉRIMÈTRE    /    Création originale VEILBREAK')
    strip(sh,24,1,10,'Cette passe conserve les 88 feuilles précédentes. Les nouveaux gestes ne clôturent aucune demande de costume historique. Les contrôles techniques ne remplacent ni l’appréciation artistique ni les parties entre joueurs.',PAPER,INK,False)
    sh.row_dimensions[24].height=44
    strip(sh,25,1,10,'Les niveaux des pas et les mesures des sons des plaques sont inchangés. Le corpus audio reste distinct du nombre de gestes vus en combat.',WHITE,INK,False)
    sh.row_dimensions[25].height=37
    strip(sh,26,1,10,'SUITE    /    Travaux encore ouverts dans le catalogue au moment du relevé')
    for i,item in enumerate(catalog['production']['openWork'],27):
        strip(sh,i,1,10,item,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=40
    sh.freeze_panes='A4'


def append(book,catalog,draft,revision):
    sheets,poses,grounds=gestures(catalog,draft)
    screens=salon(draft)
    phases,openings=arena(catalog,draft)
    audio=sounds(catalog)
    markers=effects(catalog,draft)
    views=media(book,catalog,revision,draft)
    rows={OUTFITS:sheets,POSES:poses,SHADOWS:grounds,FX:markers,MENU:screens,SOUNDS:audio,
          ARENA:phases,OPENINGS:openings,MEDIA:views}
    summary(book,catalog,rows)
    table(book,OUTFITS,'Une planche par geste et par tenue. Le salon indique le nombre de dessins de ce geste dans le sélecteur. Les colonnes groupées donnent les chemins, les empreintes et les identifiants.',
          [21,29,25,15,12,14,13,12,17,15,15,14,72,72,54,37,29,20,69,72],
          ['Agent','Tenue','Geste','État','Dessins','Moteur','Arène','Salon','Format (px)','Octets','Part vide','Début (im.)',
           'Chemin','SHA-256','ID planche','ID tenue','ID agent','Commande','Source','SHA-256 source'],
          sheets,9,pin='C4')
    table(book,POSES,'Dimensions et pivots en pixels natifs. Le décalage se mesure en fraction de la hauteur debout. La marge au talon est calculée en unités de jeu au bord de l’arène. Les deux plus faibles ont été rejouées en combat.',
          [21,26,23,16,11,11,12,13,13,11,14,12,12,12,12,48,18],
          ['Agent','Tenue','Geste','Phase','Largeur','Hauteur','Pivot X','Hauteur (%)','Décalage','Bord (px)','Marge talon','X','Y','Contact X','Contact Y','ID planche','Commande'],
          poses,11,height=32,pin='C4')
    table(book,SHADOWS,'Positions horizontales et rayons en millièmes de la hauteur debout. Les opacités et les profondeurs figurent dans les colonnes groupées. Une pose en appui simple laisse les cases du second pied vides.',
          [21,27,24,16,11,13,13,13,13,14,14,13,13,51,18],
          ['Agent','Tenue','Geste','Phase','Appuis','X 1','Rayon 1','X 2','Rayon 2','Opacité 1','Opacité 2','Prof. 1','Prof. 2','ID planche','Commande'],
          grounds,9,height=32,pin='C4')
    table(book,FX,'Pour chaque coup bas, les recouvrements indiquent le nombre de pixels communs à l’effet et à la silhouette au premier dessin. La marge donne l’écart au sol en pixels. La distance sépare les combattants dans le monde du jeu.',
          [21,27,21,10,12,12,14,14,12,13,39,42,38,28,28,14,14],
          ['Agent','Tenue','Adversaire','Joueur','Ancre X','Ancre Y','Attaque (px)','Garde (px)','Marge (px)','Distance','Poses','Événements','ID tenue','ID agent','ID rival','Attaque suivante','Garde suivante'],
          markers,10)
    table(book,MENU,'Salon d’essayage tactile. Les mesures en pixels CSS portent sur le cadre de prévisualisation, les dépassements horizontaux et verticaux ainsi que les commandes.',
          [12,12,16,19,17,17,15,15,15,16],
          ['Largeur','Hauteur','Orientation','Mode','Cadre (l.)','Cadre (h.)','Excès X','Excès Y','Anomalies','Dans la vue'],
          screens,10,pin='C4')
    table(book,SOUNDS,'Les repères dans l’extrait de 4,4 secondes sont en secondes. Les niveaux sont mesurés après mixage. La colonne Sources compte les sons effectivement lancés pour le geste dans le dojo.',
          [21,27,12,14,14,14,12,15,28,13,29,18,73,40,13],
          ['Agent','Geste','Début','Durée (ms)','Crête (dBFS)','RMS (dBFS)','Sources','Mouvements','Tenue','Image','ID agent','Commande','SHA-256 du son','ID tenue','Vitesse'],
          audio,9)
    table(book,ARENA,'Un impact est attribué à la phase active juste avant le contact. Les points de vie et le pourcentage indiqués sont ceux du début de la phase. Les mouvements réduits portent sur le rendu.',
          [24,14,11,11,13,13,13,13,13,13,37,38,34,11],
          ['Géante','Mouvements','Manche','Phase','Image','PV','PV (%)','Impacts','Coups bas','Perte PV','Indication','Secteur','ID','Index'],
          phases,10)
    table(book,OPENINGS,'Deux essais par géante. Avant et Après suivent le compteur de contacts. Repères compte les tracés du témoin et son écart maximal est en pixels. Les colonnes groupées détaillent l’action, le repère et le geste de Blind Ledger.',
          [23,15,9,12,12,11,11,12,12,10,10,11,14,13,13,13,11,13,37,35,29,39,19],
          ['Géante','Mouvements','Phase','PV initiaux','Durée (im.)','Bonus (%)','Perte PV','Image du test','PV restants','Avant','Après','Repères','Écart max.','Image HUD','X écran','Y écran','Série','Début','Secteur','ID','Action de la géante','Repère en jeu','Riposte'],
          openings,13)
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
    assert check['Défense par tenue'].max_row==83 and check['Poses de défense'].max_row==323
    assert check[MAIN]['C4'].value*3==check[MAIN]['C5'].value==len(rows[POSES])
    assert check[MAIN]['C13'].value==len(rows[MEDIA])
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
    prior=data(SURGE/'tracking/readback.json')
    report=records('low/report.json',draft)
    ground=records('ground/contacts.json',draft)
    portable=records('menu/portable.json',draft)
    audio=records('audio/audit.json')
    slide_tests=records('effects/probe.json',draft).get('slides',[])
    sessions=[s for f in ('arena/arena.json','arena/collisions.json') for s in completed(f,draft)[1].values()]
    trials=[s for f in ('arena/openings.json','arena/openings-reduced.json') for s in completed(f,draft)[1].values()]
    opportunities=len({(r[19],r[2]) for r in rows[OPENINGS]})
    sheets=rows[OUTFITS]
    admitted=sum(r[3]=='Admise' for r in sheets)
    slides=sum(r[3]=='Admise' and r[17]=='specialDown' for r in sheets)
    poses=len(rows[POSES])
    if not draft:
        production=catalog['production']
        art=production['generatedArtCounts']
        inventory=production['reconciliationRiptide']
        assert art['lowSheets']==report['files']==admitted==inventory['lowSheets']
        assert inventory['lowPoses']==report['poses']==poses
        assert inventory['lowOutfits']==report['outfits']==admitted-slides
        assert inventory['gestureSounds']==len(rows[SOUNDS])
        assert inventory['slides']==slides and inventory['openings']==opportunities
        assert inventory['previousNativeImages']==production['reconciliationSurge']['currentNativeImages']
        assert art['total']==inventory['currentNativeImages']==inventory['previousNativeImages']+admitted
        assert art['total']==sum(v for k,v in art.items() if k!='total')
        assert portable['images']==portable['stages']+admitted
        assert not portable['errors'] and portable['low']+portable['slides']==poses
        assert portable['slides']==slides*3 and portable['low']==3*(admitted-slides)
        assert portable['agents']==len(catalog['fighters']) and portable['stages']==len(catalog['stages'])
    return {'outfits':len({r[15] for r in sheets}),'lowSheets':admitted,'slides':slides,'lowPoses':poses,
            'lowOutfits':admitted-slides,'pending':[r[14] for r in sheets if r[3]=='En attente'],
            'engineChecks':sum(r[5]=='Oui' for r in sheets),'arenaChecks':sum(r[6]=='Oui' for r in sheets),
            'menuActions':sum(r[7]==3 for r in sheets),'menuLayouts':len(rows[MENU]),'ground':ground,
            'tightestHeelMargins':sorted(r[10] for r in rows[POSES])[:2],
            'slidesWithoutContact':sum(r['contacts']==0 for r in slide_tests),
            'contactOutfits':len({r[12] for r in rows[FX]}),'contactTests':len(rows[FX]),'overlapBoth':sum(r[6]>0 and r[7]>0 for r in rows[FX]),
            'portableLow':portable.get('low'),'portableSlides':portable.get('slides'),'portableStages':portable.get('stages'),
            'matches':len(sessions),'arenaRounds':sum(len(s['qa']['rounds']) for s in sessions),
            'phases':len(rows[ARENA]),'impacts':sum(r[7] for r in rows[ARENA]),'openingTrials':len(trials),
            'markerDraws':sum(r[11] or 0 for r in rows[OPENINGS]),
            'markerMaxError':max((r[12] or 0 for r in rows[OPENINGS]),default=None),
            'lowDraws':sum(v['draws'] for s in sessions for v in s['qa'].get('low',{}).values()),
            'openings':opportunities,'openingChecks':len(rows[OPENINGS]),'lowCuesInMatches':sum(s['final']['lowCues'] for s in sessions),
            'gestureSounds':len(rows[SOUNDS]),'peakDBFS':audio['peakDBFS'],'mirrorMatch':audio.get('mirror'),
            'stepSounds':records('audio/steps/audit.json')['distinct'],
            'panelSounds':len(records('audio/plates/audit.json')['rows']),
            'debrisSounds':len(records('audio/debris/audit.json')['rows']),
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
    assert digest(PREVIOUS)==BASE_SHA==data(SURGE/'tracking/readback.json')['sha256']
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
