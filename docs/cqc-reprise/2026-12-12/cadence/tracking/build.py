"""Ajouter les attitudes et les résultats des manches aux 98 feuilles de Riptide."""
import argparse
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
PRIOR = 98
RIPTIDE = PASS.parent / 'riptide'
ROOT = PASS.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
PREVIOUS = RIPTIDE / 'tracking/CQC-Veilbreak-riptide-20261212.xlsx'
BASE_SHA = '0a9fee4cb719902aad6bbfc9e0b26bca4ebfc2f81028b226960689e3812bc8fa'
OUTPUT = OUT / 'CQC-Veilbreak-cadence-20261212.xlsx'
REVISION = 'codex/cqc-atmosphere-20261212'
TABS = ['Bilan Cadence','Attitudes par tenue','Découpes des attitudes','Signaux de manche',
        'Duels sonores','Décisions de manche','Scènes après victoire','Contrôles des écrans',
        'Gestes et commandes','Galerie Cadence']
MAIN, OUTFITS, POSES, SOUNDS, MATCHES, DRAWS, FINALE, SCREENS, ACTIONS, MEDIA = TABS
PRIOR_LINKS = ['Bilan Riptide','Bilan de défense','Tenues à examiner']
PHASES = ['Provocation','Victoire','Défaite']
GROUPS = {'actors':'Attitudes','audio':'Écoute','selection':'Salon','cards':'Annonces',
          'finale':'Finale','mobility':'Mobilité','draw':'Égalités'}
old=runpy.run_path(str(RIPTIDE/'tracking/build.py'))
sheet, strip, link, table, data, digest, cell, unique, external, looks = (
    old[k] for k in ('sheet','strip','link','table','data','digest','cell','unique','external','looks'))
GOLD, PAPER, INK, WHITE, TEAL = (old[k] for k in ('GOLD','PAPER','INK','WHITE','TEAL'))


def records(file):
    d=data(PASS/file)
    assert not d.get('errors'),(file,d.get('errors'))
    return d


def files():
    for folder in GROUPS:
        for path in sorted((PASS/folder).glob('*')):
            if path.suffix.lower() in ('.jpg','.jpeg','.png','.webp','.mp3'):
                yield path
    yield from sorted((GAME/'assets/cadence').glob('*.png'))


def sources():
    paths=[INPUT,RIPTIDE/'tracking/readback.json',PASS/'mobility/README.md',CQC/'src/cqc-pass8-combat-engine.js']
    paths.extend(files())
    paths.extend(p for folder in GROUPS for p in (PASS/folder).rglob('*.json'))
    paths.extend(GAME/file for file in ('battle-audio.js','battle-signs.js','battle-cadence.js',
        'battle-finale.js','battle-finale.css','battle-mobility.js','battle-cards.js','motion-room.js'))
    return {f.relative_to(ROOT).as_posix():digest(f) for f in paths if f.is_file()}


def looks_and_poses(catalog):
    atlas=data(PASS/'actors/atlas.json')
    selection=records('selection/attitudes.json')
    signed=(GAME/'battle-signs.js').read_text(encoding='utf-8')
    code=json.loads(signed.split('Object.freeze(',1)[1].rsplit(');',1)[0])
    roster=looks(catalog)
    sheets=unique(atlas,'path')
    assert len(sheets)==len({p['sha256'] for p in atlas})==20
    assert {CQC/path for path in sheets}==set((GAME/'assets/cadence').glob('*.png'))
    assert set(code)=={c['sprite'] for _,c in roster.values()}
    assert set(selection['actors'])==set(roster) and selection['poses']==240
    rows,poses=[],[]
    for agent in catalog['fighters']:
        for half in [1,2]:
            path=f"originals/veilbreak/assets/cadence/{agent['id']}_{half}.png"
            meta=sheets[path]
            native=CQC/path
            assert meta['sha256']==digest(native)
            w,h=meta['size']
            with Image.open(native) as image:
                assert image.size==(w,h) and image.mode=='RGBA'
                image.verify()
            costumes=agent['costumes'][(half-1)*4:half*4]
            assert [c['id'] for c in costumes]==meta['outfits'] and len(meta['cells'])==4
            for col,(look,rects) in enumerate(zip(costumes,meta['cells']),1):
                uid=look['id']
                assert code[look['sprite']]==[agent['id'],path,w,h,rects],uid
                visible=selection['actors'][uid]
                assert len(visible)==len(rects)==3 and min(visible)>500
                rows.append([agent['name'],look['name'],half,col,3,*visible,f'{w} × {h}',uid,agent['id'],path,meta['sha256']])
                for name,rect,pixels in zip(PHASES,rects,visible):
                    x,y,cw,ch,sole,ratio=rect
                    assert 0<x<x+cw<w and 0<y<y+ch<h and 0<=sole<cw and .5<=ratio<=1,uid
                    margin=min(x,y,w-x-cw,h-y-ch)
                    poses.append([agent['name'],look['name'],name,cw,ch,sole,round(100*ratio,2),pixels,margin,x,y,uid,path])
    assert len(rows)==len(roster)==80 and len(poses)==240
    return rows,poses


def audio(catalog,draft):
    report=records('audio/audit.json')
    source=digest(GAME/'battle-audio.js')
    assert report['sourceSHA256']==source
    for folder in ('steps','plates','debris','low'):
        d=records('audio/'+folder+'/audit.json')
        assert d['sourceSHA256']==source
    assert len(report['rows'])==len({v['sha256'] for v in report['rows']})==67
    agents=unique(catalog['fighters'])
    labels={'intro':'Entrée','taunt':'Provocation','win':'Victoire','outro':'Sortie','draw':'Égalité'}
    rows=[]
    for r in report['rows']:
        uid,kind=r['id'],r['kind']
        agent='Tous' if uid is None else agents.get(uid,{}).get('name','Machines')
        if agent=='Machines':
            assert uid in unique(catalog['bosses'])
        audience='Ordinateur vainqueur' if r['cpu'] else 'Jeu local' if kind in ('win','outro') else 'Commune'
        assert r['windowRmsDBFS']<r['peakDBFS']<0
        if kind=='outro':
            assert r['durationMs']<35*1000/60
        rows.append([agent,labels[kind],audience,r['durationMs'],r['peakDBFS'],r['windowRmsDBFS'],
                     r['excerptMs']/1000 if 'excerptMs' in r else '',uid or '',r['sha256']])
    assert len({tuple(row[:3]) for row in rows})==67
    assert sorted(row[6] for row in rows if row[6]!='')==[i*9/10 for i in range(16)]
    duel=records('audio/duels.json')
    if not draft:
        assert all(digest(CQC/k)==h for k,h in duel['digests'].items())
    assert len(duel['matches'])==2
    matches=[]
    for fight in duel['matches']:
        assert fight['finished'] and len(fight['rounds'])==3
        assert fight['winner']==(fight['mode']=='cpu')
        assert [e['remaining'] for e in fight['events'] if e['phase']=='roundEnd']==[90,90,90,35]
        assert sum(fight['cadence'].values())==len(fight['events'])
        for r in fight['rounds']:
            a,b=r['life']
            verdict='Égalité' if r['draw'] else 'J1' if a>b else 'Ordinateur'
            assert (a==b)==r['draw']
            events=[e for e in fight['events'] if e['round']==r['round']]
            calls=[sum(e['phase']==phase for e in events) for phase in ('intro','fight','roundEnd')]
            result=[e['durationMs'] for e in events if e['phase']=='roundEnd']
            matches.append(['Local' if fight['mode']=='local' else 'Ordinateur',r['round'],verdict,a,b,*calls,
                            result[0],result[1] if len(result)>1 else '',len(events)])
    return rows,matches


def draws():
    d=records('draw/draw.json')
    rows=[]
    winner={-1:'Égalité',0:'J1',1:'J2'}
    assert len(d['matches'])==26 and len(d['timeouts'])==2 and len(d['portal'])==4
    for m in d['matches']:
        steps=m['steps']
        seq=m['sequence']
        assert len(seq)==len(steps) and steps[-1]['decided'] and not any(p['decided'] for p in steps[:-1])
        assert seq.count('X')==m['drawn'] and all('ABX'[p['roundWinner']]==c for c,p in zip(seq,steps))
        scores=steps[-1]['score']
        assert scores==[seq.count('A'),seq.count('B')]
        rows.append(['Simulation','2v2' if m['duo'] else '1v1',m['rounds'],seq,*scores,m['drawn'],winner[m['winner']],m['frames'],''])
    browser=records('draw/browser.json')
    assert browser['timerSeconds']==1 and len(browser['sessions'])==2
    for s in browser['sessions']:
        assert not s['errors'] and not s['next'] and not s['replay'] and len(s['messages'])==1
        m=s['messages'][0]
        assert m['result']['winner']==-1 and m['cadence']['wins']==[0,0] and not m['finale']
        assert m['audio']==dict(intro=2,win=0,draw=2,taunt=0,outro=0)
        rows.append(['Navigateur','2v2' if s['duo'] else '1v1',2,'XX',0,0,2,'Égalité',m['result']['frames'],'Deux entrées et deux signaux d’égalité. Chronomètre de 1 s.'])
    for t in d['timeouts']:
        rows.append(['Chronomètre',t['mode'],'','',*t['score'],'',winner[t['winner']],t['frames'],'Fin du duel à durée normale.'])
    ko=d['doubleKO']
    rows.append(['Double K.-O.','1v1','','','','','',winner[ko['winner']],ko['frame'],'Deux impacts au même instant.'])
    labels={'local':'Local','cpu':'Ordinateur','campaign':'Campagne','bossrush':'Contrats'}
    for p in d['portal']:
        assert not p['next'] and not p['advanced']
        rows.append(['Résultat',labels[p['mode']],'','','','','',p['title'],'',p['detail']])
    return rows


def finale(catalog):
    d=records('finale/probe.json')
    assert d['moduleSHA256']==digest(GAME/'battle-finale.js')
    assert d['cssSHA256']==digest(GAME/'battle-finale.css')
    techniques={m['id']:(f,m) for f in catalog['fighters'] for m in f['neutralisations']}
    assert len(techniques)==30 and len(d['scenes'])==60
    assert {(r['id'],r['hardware']) for r in d['scenes']}=={(k,h) for k in techniques for h in (True,False)}
    rows=[]
    for s in d['scenes']:
        agent,move=techniques[s['id']]
        frames=s['frames']
        assert s['winner']==agent['id'] and (CQC/move['imageAsset']).is_file()
        assert [r['ms'] for r in frames]==[702,960,1120,2150,2436]
        assert [r['phase'] for r in frames]==['start','contact','contact','release','release']
        rows.append([agent['name'],move['name'],'Machine' if s['hardware'] else 'Agent',
                     *(f['lit'] for f in frames),s['summary'],s['id'],move['imageAsset'],*(f['digest'] for f in frames)])
    return rows


def screens():
    cards=records('cards/report.json')
    assert cards['sha256']==digest(GAME/'battle-cards.js')
    rows=[]
    for v in cards['viewports']:
        assert v['clear'] and v['top']>v['hud'] and v['caption']>v['bottom']
        rows.append(['Annonces',v['width'],v['height'],'Bandeau libre',v['top'],v['bottom'],v['top']-v['hud'],v['caption']-v['bottom'],''])
    for path,title in [('selection/attitudes.json','Salon'),('selection/checks.json','Sélection')]:
        for w,h in records(path)['layouts']:
            rows.append([title,w,h,'Disposition contrôlée','','','','',''])
    for v in records('actors/browser.json')['layouts']:
        assert not v['clipped'] and not v['overlap'] and v['horizontal']<=0
        rows.append(['Combat',v['width'],v['height'],'Commandes dégagées','','','','',''])
    for v in records('finale/probe.json')['layouts']:
        assert not v['clipped'] and not v['overlap']
        rows.append(['Finale',v['width'],v['height'],'Sans recouvrement','','','','',round(v['angularError'],6)])
    return rows


def gestures(catalog):
    source=(GAME/'battle-cadence.js').read_text(encoding='utf-8')
    block=source.split('const calls={',1)[1].split('};',1)[0]
    codes={'G':'Garde','P':'Préparation','L':'Flexion','R':'Reprise','T':'Défi'}
    actions={}
    for k,line in re.findall(r'(vb_\w+):\s*(\[\[.*?\]\])',block):
        assert k not in actions
        actions[k]=json.loads(line.replace("'",'"'))
    rows=[]
    for f in catalog['fighters']:
        uid=f['id']
        a=actions[uid]
        length=sum(n for _,n in a)
        challenge=sum(n for x,n in a if x=='T')
        assert length>challenge>0
        requirements=unique(f['assetRequirements'])
        for key in ('taunt','victory'):
            requirement=requirements[uid+'_'+key]
            assert requirement['status']=='illustrated'
            assert requirement['poses']=='battle-signs.js' and requirement['animation']=='battle-cadence.js'
        jump=requirements[uid+'_jump']
        assert jump['status']=='missing' and jump['motion']=='battle-mobility.js'
        names='  ·  '.join(codes[code]+' '+str(n) for code,n in a)
        rows.append([f['name'],len(f['costumes']),length,round(length/60,3),challenge,names,
                     'Illustrée','Illustrée','À dessiner',uid])
    assert len(rows)==len(actions)==10
    return rows


def gallery(book,catalog,revision):
    actors=unique(catalog['fighters'])
    captions={'cadence.mp3':'Appels de manche et provocations',
              'intro.jpg':'Entrée en arène','taunts.jpg':'Défi simultané des deux joueurs',
              'challenge-320.jpg':'Commandes de combat • 320 px',
              'challenge-568.jpg':'Commandes de combat • 568 px',
              'cadence.webp':'Effets des séquences de victoire',
              'showcase.jpg':'Annonces de duel',
              'portrait.jpg':'Verdict sur écran vertical',
              'motion.webp':'Sauts et ruées des dix agents',
              'arena.webp':'Mobilité en arène',
              'crew.jpg':'Sélection des agents',
              'crew-landscape.jpg':'Sélection au format paysage',
              'duo.jpg':'Composition des équipes',
              'duo-mobile.jpg':'Équipes sur petit écran'}
    def address(path):
        return 'https://github.com/darknigthmare/shadow-codec-ops/blob/'+quote(revision,safe='/')+'/'+quote(path)
    rows=[]
    for f in files():
        path=f.relative_to(ROOT).as_posix()
        category=GROUPS.get(f.parent.name,'Planches')
        if category=='Planches':
            actor,_,index=f.stem.rpartition('_')
            caption=actors[actor]['name']+' • Tenues '+('1 à 4' if index=='1' else '5 à 8')
        elif f.stem.startswith('attitudes-'):
            caption='Attitudes • '+f.stem.split('-')[-1]+' px'
        else:
            caption=captions.get(f.name,f.stem.replace('_',' ').replace('-',' ').capitalize())
        if f.suffix=='.mp3':
            size='14,4 s'
        else:
            with Image.open(f) as im:
                size=f'{im.width} × {im.height}'
                im.verify()
        rows.append([category,caption,f.name,size,'Fichier','GitHub',f.stat().st_size,digest(f),path,address(path)])
    assert sum(r[0]=='Planches' for r in rows)==20
    assert {'cadence.mp3','arena.webp','motion.webp','cadence.webp','showcase.jpg'}<={r[2] for r in rows}
    # Rebase historical links in a new gallery. Do not edit the older sheets.
    if 'Galerie Riptide' in book:
        for record in book['Galerie Riptide'].iter_rows(min_row=4,values_only=True):
            group,description,name,dimensions,_,_,size,sha,path,_=record
            p=ROOT/path
            assert p.is_relative_to(PASS.parent) and p.stat().st_size==size and digest(p)==sha,path
            caption=description if group=='Archives' else group+' • '+description
            rows.append(['Archives',caption,name,dimensions,'Fichier','GitHub',size,sha,path,address(path)])
    assert len({r[8] for r in rows})==len(rows)
    return rows


def summary(book,catalog,rows):
    sh=sheet(book,MAIN,'VEILBREAK    /    Attitudes des agents, sons et résultats des manches',
             [20,15,12,16,15,19,17,17,15,16],color=GOLD)
    metrics=[
        ('Planches inédites',len({r[11] for r in rows[OUTFITS]}),'Deux planches par agent, quatre tenues par planche. Les 80 tenues étaient déjà jouables. Le catalogue passe de 789 à 809 images natives.'),
        ('Attitudes dessinées',len(rows[POSES]),'Chaque tenue dispose de trois poses distinctes. Les colonnes de découpe relient les huit tenues de chaque agent au dessin natif et aux mesures du salon.'),
        ('Gestes chronométrés',len(rows[ACTIONS]),'Les agents ont des provocations de durées différentes. Les sauts, les réceptions et les ruées réemploient les poses du jeu. Les dessins dédiés restent à faire.'),
        ('Appels sonores',len(rows[SOUNDS]),'Dix profils individuels et un profil commun aux machines. Chaque profil compte six sons. L’égalité a son propre signal. Ces mesures proviennent du mixeur.'),
        ('Manches sonorisées',len(rows[MATCHES]),'Deux parties à chronomètre court suivent chacune trois manches. Un essai séparé du client contrôle la pause, le clavier, le tactile et une manette simulée.'),
        ('Scénarios de résultat',len(rows[DRAWS]),'Les simulations de scores, échéances du chronomètre, résultats du portail et double K.-O. sont des essais de nature différente. La table précise le contexte.'),
        ('Lectures de victoire',len(rows[FINALE]),'Les trente illustrations existantes sont jouées contre un agent puis contre une machine. Les cinq mesures par lecture concernent les effets de mise en scène.'),
        ('Vues contrôlées',len(rows[SCREENS]),'Les formats sont comptés par écran testé. Un même format peut apparaître pour les annonces, le salon, la sélection, les commandes de combat ou la scène finale.'),
        ('Médias du lot',sum(r[0]!='Archives' for r in rows[MEDIA]),'La galerie ouvre les vingt planches PNG natives, les captures de contrôle et l’extrait d’écoute de 14,4 secondes.'),
        ('Médias historiques',sum(r[0]=='Archives' for r in rows[MEDIA]),'La rubrique Archives recalcule les liens locaux à partir du nouveau classeur. Les 98 feuilles précédentes conservent leurs données et leurs relations XML.')]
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
    strip(sh,24,1,10,'Les vingt demandes d’illustration de provocation et de victoire concernent les dix agents de VEILBREAK. Les 2 154 demandes historiques de costumes ne changent pas.',PAPER,INK,False)
    sh.row_dimensions[24].height=42
    strip(sh,25,1,10,'Les mesures du mixeur et du navigateur décrivent les conditions de ces essais. L’appréciation artistique et l’équilibrage entre joueurs restent à évaluer.',WHITE,INK,False)
    sh.row_dimensions[25].height=35
    strip(sh,26,1,10,'SUITE    /    Travaux encore ouverts dans le catalogue au moment du relevé')
    for i,item in enumerate(catalog['production']['openWork'],27):
        strip(sh,i,1,10,item,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=40
    sh.freeze_panes='A4'


def append(book,catalog,draft,revision):
    costumes,poses=looks_and_poses(catalog)
    sounds,matches=audio(catalog,draft)
    rows={OUTFITS:costumes,POSES:poses,SOUNDS:sounds,MATCHES:matches,DRAWS:draws(),
          FINALE:finale(catalog),SCREENS:screens(),ACTIONS:gestures(catalog),MEDIA:gallery(book,catalog,revision)}
    summary(book,catalog,rows)
    table(book,OUTFITS,'Les trois valeurs de visibilité comptent les pixels d’alpha supérieur à 80 dans les aperçus du salon. Les deux planches de chaque agent couvrent les tenues 1 à 4 et 5 à 8.',
          [21,29,12,12,11,18,16,16,20,45,24,59,76],
          ['Agent','Tenue','Planche','Colonne','Poses','Défi (px)','Victoire (px)','Défaite (px)','Format natif','ID tenue','ID agent','PNG','SHA-256'],
          costumes,9,pin='C4')
    table(book,POSES,'Dimensions et pivot horizontal en pixels de l’image native. Le pivot est relatif à la découpe. La hauteur est exprimée en pourcentage de la taille debout. La marge donne la plus petite distance entre la découpe et le bord de la planche.',
          [21,28,17,11,11,11,15,15,12,11,11,45,59],
          ['Agent','Tenue','Attitude','Largeur','Hauteur','Pivot X','Échelle (%)','Salon (px)','Marge','X','Y','ID tenue','PNG'],
          poses,9,height=32,pin='C4')
    table(book,SOUNDS,'Les variantes sonores sont sollicitées directement dans le mixeur, y compris les gestes non joués par les machines. Les niveaux sont mesurés après compression sur 900 ms. Un repère vide indique un son absent de l’extrait.',
          [22,18,29,17,18,18,19,34,75],
          ['Profil','Signal','Version','Durée (ms)','Crête (dBFS)','RMS (dBFS)','Extrait (s)','ID de mesure','SHA-256 du son'],
          sounds,7)
    table(book,MATCHES,'Deux duels de Blind Ledger avec des commandes scriptées dans le moteur. Chaque manche dure au plus cinq secondes avant le verdict. Les PV sont relevés à l’arrêt du chronomètre. La seconde voix de verdict est le signal de sortie.',
          [18,11,17,12,12,13,13,14,15,15,13],
          ['Mode','Manche','Gagnant','PV J1','PV J2','Entrées','Défis','Verdicts','Signal (ms)','Sortie (ms)','Voix'],
          matches,11)
    table(book,DRAWS,'A et B indiquent une manche pour J1 ou J2. X indique une égalité. Les simulations condensent la durée d’une manche. La colonne Images donne la durée simulée, ou l’image de l’impact pour le double K.-O.',
          [20,17,15,16,10,10,12,14,12,41],
          ['Essai','Mode','Objectif','Séquence','J1','J2','Nuls','Issue','Images','Observation'],
          rows[DRAWS],10,height=44)
    table(book,FINALE,'Les cinq colonnes de temps indiquent le nombre de points échantillonnés dont l’alpha dépasse 64 aux instants indiqués. Le relevé du canevas suit uniquement les effets. Les colonnes groupées donnent les empreintes des mêmes images.',
          [21,29,13,11,11,12,12,12,36,65,56,17,17,17,17,17],
          ['Agent','Séquence','Adversaire','702 ms','960 ms','1 120 ms','2 150 ms','2 436 ms','Verdict','ID','Illustration','Début','Contact 1','Contact 2','Sortie 1','Sortie 2'],
          rows[FINALE],9,height=43,pin='C4')
    table(book,SCREENS,'Dimensions du navigateur en pixels. Les deux marges des annonces séparent le bandeau des informations de combat et de la légende. Les cellules vides correspondent à une mesure non effectuée sur cet écran.',
          [20,14,14,29,15,15,17,17,19],
          ['Écran','Largeur','Hauteur','Contrôle','Haut','Bas','Marge haute','Marge basse','Écart angulaire'],
          rows[SCREENS],9)
    table(book,ACTIONS,'Chaque durée est exprimée en images de simulation à 60 Hz. La durée du défi cumule les intervalles pendant lesquels la pose spécifique est prévue. Les deux dernières colonnes distinguent les poses de victoire des dessins de saut encore attendus.',
          [20,10,11,14,13,47,15,14,15,28],
          ['Agent','Tenues','Durée','Durée (s)','Défi','Déroulé et durées','Provocation','Victoire','Saut dédié','ID'],
          rows[ACTIONS],9,height=58)
    sh=table(book,MEDIA,'Les liens Fichier suivent la structure du dépôt. Les liens GitHub ciblent la révision '+revision+'. La publication du classeur ne garantit pas la disponibilité de ces adresses.',
             [15,45,43,20,13,13,16,73,89,126],
             ['Rubrique','Vue','Nom','Format','Local','En ligne','Octets','SHA-256','Chemin','Adresse'],
             rows[MEDIA],6,height=34)
    for i,r in enumerate(rows[MEDIA],4):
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
    assert check['Gestes bas par tenue'].max_row==91 and check['Poses des gestes bas'].max_row==267
    assert check[MAIN]['C4'].value*12==check[MAIN]['C5'].value==len(rows[POSES])
    assert check[MAIN]['C13'].value==163
    assert check[MAIN]['C12'].value+check[MAIN]['C13'].value==len(rows[MEDIA])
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
    prior=data(RIPTIDE/'tracking/readback.json')
    production=catalog['production']
    art=production['generatedArtCounts']
    summary=production['reconciliationCadence']
    assert summary['attitudeSheets']==art['attitudeSheets']==len({r[11] for r in rows[OUTFITS]})==20
    assert summary['outfits']==len(rows[OUTFITS]) and summary['attitudePoses']==len(rows[POSES])
    assert summary['finales']==len({r[9] for r in rows[FINALE]}) and summary['finaleVariants']==len(rows[FINALE])
    assert summary['previousNativeImages']==production['reconciliationRiptide']['currentNativeImages']==789
    assert art['total']==summary['currentNativeImages']==789+summary['attitudeSheets']==809
    assert art['total']==sum(v for k,v in art.items() if k!='total')
    controls=records('audio/controls.json')['checks']
    assert controls['keyboard']['taunts']==[0,0] and controls['pose']['poses']==['taunt','taunt']
    assert controls['paused']['paused'] and controls['keyboard']['frame']==controls['paused']['frame']
    assert controls['touch']['voices']['taunt']==3 and controls['gamepad']['voices']['taunt']==4
    assert controls['held']['taunts']==[None,None] and not controls['muted']['enabled']
    assert controls['muted']['voices']['taunt']==4 and controls['muted']['taunts']==[0,None]
    selection=records('selection/checks.json')
    assert selection['reduced'] and selection['lateImage'] and selection['keyboardCancel']
    assert set(selection['match']['outfits'].values())<={r[9] for r in rows[OUTFITS]}
    audio=records('audio/audit.json')
    cards=records('cards/report.json')
    draws=records('draw/draw.json')
    views=rows[MEDIA]
    return {**summary,'illustratedAgentRequirements':len(rows[ACTIONS])*2,
            'pendingJumpDrawings':len(rows[ACTIONS]),'salonPoses':records('selection/attitudes.json')['poses'],
            'gestureMinTicks':min(r[2] for r in rows[ACTIONS]),'gestureMaxTicks':max(r[2] for r in rows[ACTIONS]),
            'audioCues':len(rows[SOUNDS]),'peakDBFS':audio['peakDBFS'],'voiceCounts':audio['live']['cadence'],
            'soundSampleMs':audio['excerptMs'],'soundRounds':len(rows[MATCHES]),'soundChecks':len(controls),
            'cardSamples':cards['samples'],'cardMinTextGap':cards['minTextGap'],'cardReduced':cards['reduced'],
            'scoreSimulations':len(draws['matches']),'browserDraws':len(records('draw/browser.json')['sessions']),
            'timeouts':len(draws['timeouts']),'portalResults':len(draws['portal']),
            'sceneSamples':sum(len(f['frames']) for f in records('finale/probe.json')['scenes']),
            'screenTests':{k:sum(r[0]==k for r in rows[SCREENS]) for k in sorted({r[0] for r in rows[SCREENS]})},
            'mediaFiles':sum(r[0]!='Archives' for r in views),'previousMediaFiles':sum(r[0]=='Archives' for r in views),
            'externalLinks':2*len(views),'remainingRequests':prior['remainingRequests'],'historicalClosures':0}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--draft',action='store_true',help='Tester en mémoire avant la dernière mesure des sons de duel.')
    mode.add_argument('--write',action='store_true',help='Écrire le classeur et le reçu après relecture complète.')
    parser.add_argument('--revision',default=REVISION,help='Branche ou révision à utiliser pour les liens GitHub.')
    args=parser.parse_args()
    if not __debug__:
        parser.error('Conserver les contrôles Python actifs.')
    if '..' in args.revision or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9./_-]*',args.revision):
        parser.error('Révision non valide.')
    assert digest(PREVIOUS)==BASE_SHA==data(RIPTIDE/'tracking/readback.json')['sha256']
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
