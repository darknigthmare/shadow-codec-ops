"""Ajouter le suivi de terrain VEILBREAK aux 46 feuilles cumulatives vérifiées."""
import argparse
from collections import Counter
import csv
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import runpy
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import openpyxl
from openpyxl.utils import get_column_letter
from PIL import Image

OUT = Path(__file__).resolve().parent
FIELD = OUT.parent
KINETICS = FIELD.parent / 'kinetics'
ROOT = FIELD.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
PREVIOUS = KINETICS / 'tracking/CQC-Veilbreak-suivi-20261212.xlsx'
BASE_SHA = 'bf42726c95caeddfd4483fcfb2260d92145fdc3bee8f8c487d312dfd3cedf574'
MATRIX = OUT / 'matrix.json'
MATRIX_SHA = 'b7f138fb800de40568d2acba61c231bfe5fa224a9d595be779d05bda8a1c7e10'
OUTPUT = OUT / 'CQC-Veilbreak-terrain-20261212.xlsx'
TABS = ['Bilan de terrain', 'Garde-robe des agents', 'Portraits de combat', 'Décors vivants',
        'Dojo et guide', 'Techniques de base', 'Équilibre au 750e310', 'Duels au 750e310', 'Archives de terrain']
MAIN, OUTFIT, PORTRAIT, PLACE, DOJO, MOVES, SCORE, DUEL, ARCHIVE = TABS
FAMILIES = ['service', 'extraction', 'after_contract', 'gala', 'chassis', 'retro', 'derive', 'revenant']
# Reuse the cumulative workbook's design, without executing its main() or editing it.
style = runpy.run_path(str(KINETICS / 'tracking/build.py'))
sheet, band, strip, link, close_table, data, digest, cell = (
    style[k] for k in ('sheet', 'band', 'strip', 'link', 'close_table', 'data', 'digest', 'cell'))
GOLD, PAPER, INK, WHITE, TEAL, WARN = (style[k] for k in ('GOLD', 'PAPER', 'INK', 'WHITE', 'TEAL', 'WARN'))


def table(book, title, note, widths, labels, rows, visible, height=39, pin='B4'):
    sh = sheet(book, title, note, widths, labels, pin)
    sh.row_dimensions[2].height = 48
    for i, row in enumerate(rows, 4):
        assert len(row) == len(labels), (title, row)
        band(sh, i, row, height, strong=(1,))
    close_table(sh, len(rows))
    if visible < len(labels):
        # Keep the header and note readable before expanding technical columns.
        last = get_column_letter(len(labels))
        for r in (1, 2):
            sh.unmerge_cells(f'A{r}:{last}{r}')
            sh.merge_cells(start_row=r, start_column=1, end_row=r, end_column=visible)
        for i in range(visible + 1, len(labels) + 1):
            dim = sh.column_dimensions[get_column_letter(i)]
            dim.outlineLevel = 1
            dim.hidden = True
        sh.print_area = f'A1:{get_column_letter(visible)}{sh.max_row}'
    return sh


def sources():
    paths = [MATRIX, KINETICS / 'archive/queue.csv', FIELD / 'archive/summary.json',
             FIELD / 'scenery/README.md', FIELD / 'scenery/probe.json', FIELD / 'scenery/battle.json',
             FIELD / 'dojo/probe.json', FIELD / 'guide/probe.json', FIELD / 'menu/menu-report.json']
    paths.extend(FIELD / folder / 'admission.json' for folder in FAMILIES[3:] + ['portraits'])
    paths.extend(GAME / p for p in ['battle-dojo.js', 'battle-guide.js', 'scenery-motion.js'])
    return {p.relative_to(ROOT).as_posix():digest(p) for p in paths if p.is_file()}


def visuals(catalog, fixture):
    outfits, portraits, pending, evidence = [], [], [], {}
    for family in FAMILIES[3:] + ['portraits']:
        path = FIELD / family / 'admission.json'
        if path.is_file():
            doc = data(path)
            items = doc.get('assets',[]) if isinstance(doc,dict) else doc
            evidence[family] = {r['path']:r for r in items if isinstance(r,dict) and 'path' in r}
    seen = set()

    def asset(key, rel, family, bounds=None):
        if rel and not (fixture and family not in FAMILIES[:3]):
            path = CQC / rel
            assert path.resolve().is_relative_to((GAME / 'assets').resolve()), rel
            if path.is_file():
                sha = digest(path)
                if sha not in seen:
                    with Image.open(path) as image:
                        image.load()
                        if bounds is not None:
                            alpha = image.getchannel('A').point(lambda a: 255 if a > 24 else 0)
                            x, y, x1, y1 = alpha.getbbox()
                            assert [x,y,x1-x,y1-y] == bounds, (key, bounds, alpha.getbbox())
                        dims = f'{image.width} × {image.height}'
                    seen.add(sha)
                    entry = evidence.get(family,{}).get(rel,{})
                    if entry.get('sha256'):
                        assert entry['sha256']==sha,(key,'Empreinte de fichier différente du reçu')
                        if entry.get('costumeId'):
                            assert entry['costumeId']==key,(key,entry['costumeId'])
                        status = 'Fichier et empreinte du reçu'
                    else:
                        status = 'Fichier contrôlé'
                    return status, dims, rel, sha
        pending.append(key)
        return 'En attente', '', '', ''

    for f in catalog['fighters']:
        available = {c['id']:c for c in f['costumes']}
        assert len(available) == len(f['costumes'])
        if not fixture:
            assert set(available) == {f["id"]+'_'+fam for fam in FAMILIES}, (f['id'], list(available))
        for i, family in enumerate(FAMILIES):
            uid = f['id']+'_'+family
            costume = available.get(uid,{})
            status, dims, rel, sha = asset(uid, costume.get('sprite'), family, costume.get('bounds'))
            if sha:
                assert costume.get('mechanicalChange') is False and 0 < costume['pivot'] < 1
                assert len(costume['bounds']) == 4
            outfits.append([f['name'], i+1, costume.get('name', family), 'Antérieur' if i < 3 else 'Terrain',
                            status, dims, costume['pivot'] if sha else '', uid, family, rel, sha,
                            ', '.join(map(str,costume['bounds'])) if sha else ''])
    stages = {s['id']:s['name'] for s in catalog['stages']}
    for group, kind in [('fighters','Agent'), ('enemies','Adversaire'), ('bosses','Boss')]:
        for f in catalog[group]:
            status, dims, rel, sha = asset(f['id'], f.get('portrait'), 'portraits' if group!='fighters' else 'service')
            portraits.append([f['name'],kind,stages.get(f.get('stage_id'),'Tous les secteurs'),
                              'Antérieur' if group=='fighters' else 'Terrain',status,dims,f['id'],rel,sha])
    assert len(outfits)==80 and len(portraits)==50
    assert len(seen)+len(pending)==130
    if not fixture:
        assert not pending, f'Visuels manquants ou réutilisés : {pending}'
        total = catalog['production']['generatedArtCounts']
        assert total['portraits']==50 and total['alternativeCostumes']==70, total
    return outfits, portraits, pending


def scenery(catalog):
    probe = data(FIELD / 'scenery/probe.json')
    assert not probe['errors']
    for name, fingerprint in probe['sha256'].items():
        assert digest(GAME / name) == fingerprint, f'Relancer la sonde de décor après la modification de {name}'
    pc, touch = ({r['id']:r for r in probe[platform]} for platform in ['desktop','touch'])
    text = (FIELD / 'scenery/README.md').read_text(encoding='utf-8')
    items = re.findall(r'^\| (\d\d) · [^|]+\| ([^|]+?) \|', text, flags=re.M)
    assert [int(i) for i,_ in items]==list(range(1,21))
    rows = []
    for n,stage in enumerate(catalog['stages'],1):
        key=stage['id']
        a,b=pc[key],touch[key]
        for r in (a,b):
            assert r['changed']>0 and r['visible']>0 and r['repeat']==r['still']==r['floor']==0
        assert len(stage['layers'])==5
        for layer in stage['layers']:
            assert (CQC / layer['asset']).is_file()
        rows.append([n,stage['act'],stage['name'],items[n-1][1],len(stage['layers']),a['changed'],b['changed'],
                     'Stable',key,a['visible'],b['visible'],stage['boss_id'],stage['enemy_id']])
    assert len(rows)==len(pc)==len(touch)==20
    return rows


def guide(catalog):
    dojo=data(FIELD / 'dojo/probe.json')
    assert not dojo['errors'] and set(dojo['other'])=={'local','cpu'}
    assert {r['touch'] for r in dojo['training']}=={True,False}
    assert all(r['cleared'] and r['playback']['loops']>0 and r['recorded']['length']==r['playback']['length']
               for r in dojo['training'])
    assert dojo['reply']['loops']>0 and dojo['reply']['metrics']['block']>0
    guide_file = FIELD / 'guide/probe.json'
    proof = data(guide_file) if guide_file.is_file() else {}
    ready = bool(proof.get('layouts')) and not proof.get('errors')
    menu_file = FIELD / 'menu/menu-report.json'
    menu = data(menu_file) if menu_file.exists() else {}
    menu_ok = not menu.get('errors') and menu.get('outfits')=={f['id']:8 for f in catalog['fighters']} and (
        menu.get('enemiesPortraits')==menu.get('bossesPortraits')==20)
    arena_file = FIELD / 'scenery/battle.json'
    arena = data(arena_file) if arena_file.exists() else {}
    ids = {s['id'] for s in catalog['stages']}
    checked = not arena.get('errors') and all(set(arena.get(k,[]))==ids for k in ['desktop','touch'])
    rows = [
        ['Dojo','Séquence','M','Ouvrir le panneau pour choisir un délai ou relire le détail de la prise.','La simulation est suspendue dans le panneau.'],
        ['Dojo','Prise de J2','R','Les commandes de J1 pilotent le mannequin dès le premier geste. Les temps morts suivants sont conservés.','Une prise de 600 images maximum à 60 Hz.'],
        ['Dojo','Lecture','P','Une fois ou en boucle. Les directions suivent le regard du mannequin.','Délai de 0 à 2 s avant chaque passage.'],
        ['Dojo','Riposte','Dans Séquence','Après une garde ou un impact, le mannequin rejoue la prise dès qu’il peut agir. Un nouveau coup relance le délai.','Le moteur conserve les restrictions et ressources du personnage.'],
        ['Dojo','Réinitialiser','Bouton','Remettre les combattants en place conserve la dernière prise terminée.','Effacer ou quitter le dojo supprime la prise.'],
        ['Dojo','Commandes et positions','Clavier ou tactile','Les mêmes entrées peuvent donner un résultat différent si la situation initiale change.','Lecture déterministe vérifiée depuis le même état initial.'],
        ['Guide','Techniques','Pause','Le guide suit les deux combattants en jeu et le sens des commandes.','Les valeurs de base figurent dans la feuille suivante.'],
        ['Guide','Repère de pratique','Entraînement','Le compteur relève la technique retenue quand le moteur accepte son exécution.','La prise de J2 et le repère de J1 restent séparés.'],
        ['Guide','Neutralisations','Pause','Les descriptifs distinguent les adversaires humains et les machines.','Les séquences cinématiques restent à produire.'],
        ['Contrôle','Dojo','Chromium','Lecture, pause, riposte après blocage et effacement. Aucun panneau en duel local ou CPU.','field/dojo/probe.json'],
        ['Contrôle','Guide','Chromium','Relevé disponible' if ready else 'Contrôle en attente','field/guide/probe.json'],
        ['Contrôle','Secteurs en combat','Chromium','Vingt secteurs sur ordinateur et tactile simulé' if checked else 'Contrôle en combat à reprendre','field/scenery/battle.json'],
        ['Contrôle','Sélection','Chromium','Huit tenues par agent et quarante portraits supplémentaires' if menu_ok else 'Relevé de sélection à actualiser après intégration des illustrations.','field/menu/menu-report.json']
    ]
    techniques=[]
    for group, role in [('fighters','Agent'),('enemies','Adversaire'),('bosses','Boss')]:
        for actor in catalog[group]:
            resource=actor['combat']['resource']
            for slot,move in actor['combat']['moves'].items():
                techniques.append([actor['name'],role,move['name'],move['startup'],move['active'],move['recovery'],
                                   move['damage'],resource['label'],move.get('cost',0),move.get('meter',0),
                                   move.get('cooldown',0),actor['id'],slot])
    assert len(techniques)==len({tuple(r[-2:]) for r in techniques})==500
    return rows, techniques, ready, checked, menu_ok


def balance(catalog):
    assert digest(MATRIX)==MATRIX_SHA
    matrix = data(MATRIX)
    assert matrix['head']=='750e310e93582190db0c1a6689191f3e3da47e08' and matrix['priorResultsIdentical']
    actors = {f['id']:f['name'] for k in ('fighters','enemies','bosses') for f in catalog[k]}
    stage_by_actor = {s[k]:[s['act'],s['name']] for s in catalog['stages'] for k in ['enemy_id','boss_id']}
    result, pairs = [], []
    for entry in matrix['agents']:
        agent=entry['agent']
        rivals=entry['opponents']
        assert len(rivals)==40 and {r['opponent'] for r in rivals}==set(stage_by_actor)
        assert sum(r['wins'] for r in rivals)==entry['wins']
        wins=entry['wins']
        result.append([actors[agent],120,wins,120-wins,wins/120,sum(r['rounds'] for r in rivals),
                       sum(r['timeouts'] for r in rivals),sum(r['wins']==3 for r in rivals),
                       sum(r['wins']==0 for r in rivals),agent])
        for r in rivals:
            other=r['opponent']
            assert 0<=r['wins']<=3
            pairs.append([actors[agent],actors[other],*stage_by_actor[other],r['wins'],3-r['wins'],r['rounds'],
                          r['timeouts'],agent,other])
    assert len(result)==10 and len({tuple(r[-2:])for r in pairs})==400
    assert sum(r[1] for r in result)==matrix['games']==1200
    assert sum(r[2] for r in result)==761 and sum(r[5] for r in result)==matrix['rounds']==2849
    assert sum(r[6] for r in result)==matrix['timeouts']==0 and matrix['noDamage']==0
    return result,pairs


def archive():
    with (KINETICS/'archive/queue.csv').open(encoding='utf-8-sig',newline='') as stream:
        requests=list(csv.DictReader(stream))
    summary=data(FIELD/'archive/summary.json')
    assert data(KINETICS/'tracking/readback.json')['queueSHA256']==summary['input']['queueSHA256']==digest(KINETICS/'archive/queue.csv')
    keys={(r['uid'],r['family'])for r in requests}
    missing=summary['missing']
    assert len(requests)==len(keys)==missing['requests']==2154
    assert not missing['exactUIDFamilyHits']
    counts=Counter(r['family'] for r in requests)
    rows=[]
    for key,name in style['FAMILIES'].items():
        known=sum(1 for r in requests if r['family']==key and r['rightGitBlob'])
        held=sum(1 for r in requests if r['family']==key and r['action'].startswith('HOLD_'))
        rows.append([name,counts[key],known,counts[key]-known,held,'Aucune clôture par les tenues originales de VEILBREAK.',key])
    assert sum(r[2] for r in rows)==missing['rightRecords']==2150
    return rows,summary


def overview(sh, outfits, portraits, pending, proof, results, production):
    admitted=sum(bool(r[10]) for r in outfits)
    face_count=sum(bool(r[8]) for r in portraits)
    lines=[
        ('Agents',10,'Chaque agent a huit emplacements. Les cinq collections supplémentaires sont propres à VEILBREAK.'),
        ('Tenues présentes',admitted,f'{admitted-30} nouvelles poses et 30 poses antérieures. Seuls les fichiers distincts et reliés au catalogue sont comptés.'),
        ('Portraits présents',face_count,f'{face_count-10} nouveaux portraits de boss et d’adversaires en plus des 10 agents.'),
        ('Secteurs animés',20,'Cent plans répartis sur quatre actes. Les éléments animés sont rattachés au plan qui les porte.'),
        ('Techniques de base',500,'Dix commandes par profil. Le guide de pause tient compte des changements liés à la phase d’un boss.'),
        ('Dojo', '10 s','Prise du mannequin à 60 Hz. Lecture simple, en boucle ou après garde et impact. Une prise par séance.'),
        ('Duels CPU',1200,'Mesures du commit 750e310. Même bilan que la série antérieure, sans cumul des mêmes confrontations.'),
        ('Victoires des agents',sum(r[2] for r in results),'2 849 manches. Aucune fin au temps. Les essais humains restent nécessaires.'),
        ('Demandes CQC',proof['missing']['requests'],'Demandes antérieures en attente, dont 2 150 avec référence de pose droite. Les variantes VEILBREAK restent séparées.'),
    ]
    for row,(label,value,note) in enumerate(lines,4):
        bg=PAPER if row%2==0 else WHITE
        strip(sh,row,1,2,label,bg,INK)
        cell(sh,row,3,value,bg,TEAL,bold=True,center=True,size=13)
        strip(sh,row,4,10,note,bg,INK,bold=False)
        sh.row_dimensions[row].height=36
    strip(sh,14,1,10,'Accès direct aux feuilles',fg=GOLD)
    for i,tab in enumerate(TABS[1:]+['Bilan de production','Tenues à examiner']):
        row,col=15+i//2,1+5*(i%2)
        link(sh,row,col,col+4,tab)
        sh.row_dimensions[row].height=28
    strip(sh,21,1,10,'Périmètre et travaux ouverts',fg=GOLD)
    notes=['Les visuels originaux sont des poses statiques. Les dimensions indiquées sont celles des fichiers du jeu. Aucune certification UHD ou de fidélité absolue.',
           'Les mesures d’équilibrage précèdent les ajouts de terrain. Les résultats précédents et les demandes CQC sont conservés dans les 46 premières feuilles.']
    if pending:
        notes.insert(0,f'Simulation de structure. {len(pending)} emplacements restent à contrôler.')
    notes.extend(production.get('openWork',[]))
    for row,text in enumerate(notes,22):
        strip(sh,row,1,10,text,WARN if row==22 else PAPER if row%2==0 else WHITE,INK,bold=False)
        sh.row_dimensions[row].height=32


def append(book,catalog,fixture):
    outfits,portraits,pending=visuals(catalog,fixture)
    stages=scenery(catalog)
    guide_rows,moves,checked_guide,checked_battle,checked_menu=guide(catalog)
    results,duels=balance(catalog)
    history,proof=archive()
    main=sheet(book,MAIN,'VEILBREAK · Dossiers de terrain, entraînement et bilans de référence. Les feuilles vertes conduisent aux contrôles de cette passe.',
               [17,17,14,15,15,15,15,15,15,15],color=GOLD)
    overview(main,outfits,portraits,pending,proof,results,catalog['production'])
    sh=table(book,OUTFIT,'Huit poses par agent. Le pivot horizontal est une fraction de la largeur visible, mesurée depuis la gauche. Déplier H à L pour les identifiants, fichiers, empreintes et contours.',
             [24,10,30,15,29,18,17,35,20,60,67,26],
             ['Agent','Choix','Tenue','Passe','Contrôle','Pixels','Pivot X','Identifiant','Famille','Fichier dans public/cqc','SHA-256','Cadre x, y, l, h'],
             outfits,7,37)
    for c in sh['G'][3:]:
        c.number_format='0.0000000'
    table(book,PORTRAIT,'Les dix agents sont repris pour comparaison. Les quarante autres entrées réunissent les adversaires et les boss. Déplier G à I pour les sources.',
          [27,18,40,14,29,18,37,64,67],
          ['Identité','Rôle','Secteur','Passe','Contrôle','Pixels','Identifiant','Fichier dans public/cqc','SHA-256'],
          portraits,6,40)
    table(book,PLACE,'Pixels modifiés sur l’image 1280 × 720 entre les instants 117 et 305. Le plancher, la répétition de la même image et le rendu à mouvement réduit restent identiques. Déplier I à M pour les références.',
          [9,9,36,55,10,14,14,15,38,16,16,34,37],
          ['N°','Acte','Secteur','Animation','Plans','Ordinateur','Tactile','Sol','Identifiant','Visibles PC','Visibles tactile','Boss','Adversaire'],
          stages,8,48,'C4')
    table(book,DOJO,'Le dojo utilise les commandes de J1 pour piloter J2 pendant la prise. La lecture rend J1 au joueur. Les essais tactiles sont effectués dans Chromium.',
          [17,26,23,54,49],['Domaine','Fonction','Accès','Comportement','Limite ou preuve'],guide_rows,5,55)
    table(book,MOVES,'Valeurs de départ du catalogue, exprimées en images à 60 Hz. Les phases peuvent modifier les données en combat. Déplier L et M pour les identifiants.',
          [26,16,30,13,12,15,11,22,10,10,14,37,21],
          ['Personnage','Rôle','Technique','Préparation','Activité','Récupération','Dégâts','Ressource','Coût','Jauge','Recharge','Identifiant','Commande'],
          moves,11,36)
    sh=table(book,SCORE,'Version 750e310 · Trois duels au niveau normal contre chaque adversaire. Les deux dernières colonnes visibles indiquent les séries entièrement gagnées ou perdues.',
             [26,14,15,15,16,15,14,15,15,36],
             ['Agent','Duels','Victoires','Défaites','Taux de victoire','Manches','Au temps','Séries 3/3','Séries 0/3','Identifiant'],
             results,9,34)
    for c in sh['E'][3:]:
        c.number_format='0.0%'
    strip(sh,15,1,9,'Référence des simulations',fg=GOLD)
    for i,note in enumerate([
        '1 200 duels sur 400 paires. Les résultats du même échantillon étaient identiques sur ada904a. Le bilan conserve une seule série.',
        'Les agents ont gagné 761 duels sur 1 200. Une simulation CPU ne remplace pas un essai à deux joueurs.',
        'Version mesurée sur '+data(MATRIX)['head'],
        'La feuille suivante donne le détail par adversaire. Le relevé complet accompagne le classeur dans matrix.json.'],16):
        strip(sh,i,1,9,note,PAPER if i%2==0 else WHITE,INK,bold=False)
        sh.row_dimensions[i].height=31
    sh.print_area='A1:I19'
    table(book,DUEL,'Version 750e310 · Une ligne par confrontation, trois duels par ligne. Les simulations restent distinctes des parties jouées en entraînement.',
          [24,28,10,38,13,13,13,13,33,36],
          ['Agent','Adversaire','Acte','Secteur','Victoires','Défaites','Manches','Au temps','Identifiant agent','Identifiant opposant'],
          duels,8,38)
    finish_archive(book,history,proof)
    return {
        'pending':pending, 'outfits':outfits, 'portraits':portraits, 'stages':stages, 'guide':checked_guide,
        'battle':checked_battle,'menu':checked_menu,'moves':moves,'results':results,'duels':duels,'history':history}


def finish_archive(book,history,proof):
    sh=table(book,ARCHIVE,'Suivi CQC antérieur à VEILBREAK. Les demandes suspendues sont incluses dans les demandes ouvertes. La présence d’une pose ne valide pas les deux vues.',
             [29,14,20,20,18,47,19],['Famille','Ouvertes','Pose repérée','Pose absente','Suspendues','Décision','Code'],
             history,6,44)
    strip(sh,12,1,6,'Contrôle des sources historiques',fg=GOLD)
    external=proof['external']
    missing=proof['missing']
    lines=[
        f"{missing['pages']} planches de référence distinctes. {missing['trackedPages']} dans le dépôt et {missing['cachedPages']} dans le cache de la passe.",
        f"{missing['cachedRightRequests']} demandes correspondent à une planche du cache. Les associations par incarnation restent à vérifier.",
        f"{external['trackedExact']} empreintes externes sur {external['distinctHashes']} retrouvées dans le dépôt. Ces correspondances ne suffisent pas à publier une tenue.",
        'Aucune clôture nouvelle. Les clés des 2 154 demandes sont conservées dans la feuille Tenues à examiner.',
        'Sources de contrôle dans field/archive/summary.json et kinetics/archive/queue.csv.']
    for i,line in enumerate(lines,13):
        strip(sh,i,1,6,line,PAPER if i%2==0 else WHITE,INK,bold=False)
        sh.row_dimensions[i].height=34
    link(sh,19,1,3,MAIN)
    link(sh,19,4,6,'Tenues à examiner')
    sh.row_dimensions[19].height=29
    sh.print_area='A1:F19'


def pack(book):
    before=book.sheetnames[:46]
    assert book.sheetnames==before+TABS and len(before)==46
    book.active=46
    book.views[0].firstSheet=46
    raw,output=BytesIO(),BytesIO()
    book.save(raw)
    with ZipFile(PREVIOUS) as old, ZipFile(raw) as new, ZipFile(output,'w') as destination:
        preserve={p for p in old.namelist() if p.startswith('xl/worksheets/')}|{'docProps/core.xml'}
        assert sum(bool(re.fullmatch('xl/worksheets/sheet[0-9]+.xml',p))for p in preserve)==46
        assert preserve.issubset(new.namelist())
        for path in new.namelist():
            entry=ZipInfo(path,date_time=(2026,12,12,0,0,0))
            entry.create_system=3
            destination.writestr(entry,(old if path in preserve else new).read(path),ZIP_DEFLATED)
    with ZipFile(PREVIOUS) as old,ZipFile(output) as final:
        assert final.testzip() is None
        assert all(old.read(p)==final.read(p) for p in preserve)
    output.seek(0)
    return output,len(preserve)-47


def verify(stream,names,rows):
    check=openpyxl.load_workbook(stream)
    assert check.sheetnames==names+TABS and check.active.title==MAIN and check.views[0].firstSheet==46
    links=[c.hyperlink.location for sh in (check[MAIN],check[ARCHIVE]) for row in sh for c in row if c.hyperlink]
    assert len(links)==12 and all(a in {f"'{s}'!A1" for s in check.sheetnames} for a in links)
    assert check['Bilan des tenues']['D12'].value==2154 and check['Tenues à examiner'].max_row==2157
    assert check['Duels simulés'].max_row==1203
    assert sum(check['Bilan des combats'].cell(i,3).value for i in range(8,18))==761
    for name,key in [(OUTFIT,'outfits'),(PORTRAIT,'portraits'),(PLACE,'stages'),(MOVES,'moves'),
                     (SCORE,'results'),(DUEL,'duels'),(ARCHIVE,'history')]:
        sh=check[name]
        expected=rows[key]
        assert sh.auto_filter.ref.endswith(str(len(expected)+3))
        for i,row in enumerate(expected,4):
            for j,value in enumerate(row,1):
                actual=sh.cell(i,j).value
                if isinstance(value,float):
                    assert isinstance(actual,(int,float)) and abs(actual-value)<1e-10
                else:
                    assert actual==(None if value=='' else value),(name,i,j,actual,value)
    assert check[DOJO].max_row==16
    assert sum(c.value for c in check[PLACE]['E'][3:])==100
    with (KINETICS / 'archive/queue.csv').open(encoding='utf-8-sig',newline='') as f:
        for i,r in enumerate(csv.DictReader(f),4):
            assert [check['Tenues à examiner'].cell(i,j).value or '' for j in (7,8,9,14)]==[
                r[k] for k in ('uid','family','action','rightGitBlob')]
    return len(links)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fixture',type=Path,help='Exercice de structure en mémoire. Aucun fichier livré.')
    args=parser.parse_args()
    if not __debug__:
        parser.error('Conserver les contrôles Python actifs.')
    assert digest(PREVIOUS)==BASE_SHA
    book=openpyxl.load_workbook(PREVIOUS)
    names=book.sheetnames[:]
    assert len(names)==46
    fixture=bool(args.fixture)
    input_path=args.fixture or INPUT
    catalog=data(input_path)
    catalog_sha=digest(input_path)
    rows=append(book,catalog,fixture)
    raw,relationships=pack(book)
    count=verify(raw,names,rows)
    assert digest(input_path)==catalog_sha
    if fixture:
        print('Structure vérifiée en mémoire. 55 feuilles, 46 fichiers XML historiques intacts.',
              len(rows['pending']),'visuels de terrain exclus de la simulation. Aucune écriture.')
        return
    assert not rows['pending']
    report={
        'file':OUTPUT.name,'sha256':sha256(raw.getvalue()).hexdigest(),'baseSHA256':BASE_SHA,
        'catalogSHA256':catalog_sha,'retainedXML':46,'preservedRelationships':relationships,
        'sheets':len(book.sheetnames),'active':MAIN,'links':count,'newSheets':TABS,
        'outfits':len(rows['outfits']),'newOutfits':sum(r[3]=='Terrain' for r in rows['outfits']),
        'families':dict(Counter(r[8] for r in rows['outfits'])),
        'portraits':len(rows['portraits']),'newPortraits':sum(r[3]=='Terrain' for r in rows['portraits']),
        'sectors':len(rows['stages']),'planes':sum(r[4] for r in rows['stages']),
        'battleSceneryProbe':rows['battle'],'guideProbe':rows['guide'],'dojoProbe':True,'menuProbe':rows['menu'],
        'baseMoves':len(rows['moves']),'referenceCommit':data(MATRIX)['head'],'pairs':len(rows['duels']),
        'duels':sum(r[1] for r in rows['results']),'wins':sum(r[2] for r in rows['results']),
        'rounds':sum(r[5] for r in rows['results']),'timeouts':sum(r[6] for r in rows['results']),
        'remainingRequests':sum(r[1] for r in rows['history']),'historicalClosures':0,
        'rightPoseReferences':sum(r[2] for r in rows['history']),
        'openWork':catalog['production'].get('openWork',[]),'sources':sources()}
    OUTPUT.write_bytes(raw.getvalue())
    assert digest(OUTPUT)==report['sha256']
    (OUT/'readback.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('Relecture réussie.',OUTPUT.name,report['sha256'])
    print('Contrôles du guide, des secteurs et du menu',rows['guide'],rows['battle'],rows['menu'])


if __name__=='__main__':
    main()
